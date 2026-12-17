// Chamada pelo pg_cron a cada 15 minutos. Cada aparelho tem o seu horário de lembrete (notify_time,
// horário de Brasília) e recebe um aviso por dia, na primeira chamada depois desse horário.
// Quem escolheu um horário antes das 18h recebe um segundo aviso às 18h, só se o treino
// do dia ainda não foi marcado como feito. Quem escolheu 18h ou depois recebe só um.
// Usa a mesma lógica da fila do app (plan.js) para saber o treino do dia.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendPush, type VapidKeys } from "./webpush.ts";
import { noticeFor, eveningNoticeFor, weekdayOf, DAY_KEYS } from "./plan.js";

const APP_URL = "https://weareunanimo.github.io/the-rise-of-the-warrior/";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const TZ = "America/Sao_Paulo";
const brazilDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
function brazilMinutes(d = new Date()) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(d).split(":").map(Number);
  return h * 60 + m;
}
function toMinutes(hhmm: string) {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : 7 * 60;
}
const WINDOW = 30; // minutos depois do horário em que ainda vale mandar
const EVENING = 18 * 60;

type Sub = { endpoint: string; p256dh: string; auth: string };
let keys: VapidKeys;
let today = "";
let dry = false;

type Msg = { title: string; body: string };

async function deliver(sub: Sub, msg: Msg, mark: "last_sent_at" | "last_evening_at") {
  if (dry) return { ...msg, dry: true };
  try {
    const res = await sendPush(sub, {
      title: msg.title,
      body: msg.body,
      url: `${APP_URL}?dia=${DAY_KEYS[weekdayOf(today)]}`,
    }, keys, APP_URL);
    const errText = res.ok ? undefined : (await res.text()).slice(0, 200);
    const invalid = res.status === 404 || res.status === 410 ||
      (res.status === 400 && errText?.includes("BadWebPushToken"));
    if (invalid) {
      await db.from("treino_push_subscriptions").delete().eq("endpoint", sub.endpoint);
    } else if (res.ok) {
      await db.from("treino_push_subscriptions").update({ [mark]: new Date().toISOString() }).eq("endpoint", sub.endpoint);
    }
    return { ...msg, status: res.status, error: errText, removed: invalid || undefined };
  } catch (e) {
    return { error: String(e) };
  }
}

Deno.serve(async (req) => {
  const { data: cfg } = await db.from("treino_config").select("key, value");
  const map = Object.fromEntries((cfg ?? []).map((r) => [r.key, r.value]));

  if (!map.cron_secret || req.headers.get("x-treino-secret") !== map.cron_secret) {
    return new Response("forbidden", { status: 403 });
  }
  if (!map.vapid_public || !map.vapid_private_jwk) {
    return Response.json({ sent: 0, reason: "no_vapid_keys" });
  }
  keys = { publicKey: map.vapid_public, privateJwk: JSON.parse(map.vapid_private_jwk) };

  today = brazilDate();
  dry = false;
  let force = false; // teste manual: ignora o horário
  let only: "morning" | "evening" | null = null; // teste manual: só um dos avisos
  try {
    const body = await req.json();
    if (typeof body?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)) today = body.date;
    force = body?.force === true;
    if (body?.only === "morning" || body?.only === "evening") only = body.only;
    dry = body?.dry === true; // calcula o texto sem mandar
  } catch { /* corpo vazio */ }
  const now = brazilMinutes();

  const { data: subs } = await db.from("treino_push_subscriptions")
    .select("endpoint, p256dh, auth, schedule, notify_time, last_sent_at, last_evening_at");
  const results = [];
  const sentOn = (ts: string | null) => Boolean(ts) && brazilDate(new Date(ts!)) === today;
  const inWindow = (start: number) => now >= start && now < start + WINDOW;

  for (const sub of subs ?? []) {
    const st = sub.schedule;
    const hasState = Boolean(st?.start && st.start <= today);
    const chosen = toMinutes(sub.notify_time);

    // aviso no horário escolhido
    if (only !== "evening" && (force || (inWindow(chosen) && !sentOn(sub.last_sent_at)))) {
      const msg = hasState ? noticeFor(st, today) : { title: "Hora do treino", body: "Abra o app para ver o treino de hoje." };
      if (!msg) results.push({ kind: "morning", skipped: "box" });
      else results.push({ kind: "morning", ...(await deliver(sub, msg, "last_sent_at")) });
    }

    // aviso das 18h: só para quem escolheu um horário antes das 18h e ainda não marcou o treino
    if (only !== "morning" && hasState && chosen < EVENING
      && (force || (inWindow(EVENING) && !sentOn(sub.last_evening_at)))) {
      const msg = eveningNoticeFor(st, today);
      if (!msg) results.push({ kind: "evening", skipped: "done" });
      else results.push({ kind: "evening", ...(await deliver(sub, msg, "last_evening_at")) });
    }
  }
  return Response.json({ today, results });
});
