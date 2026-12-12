// Chamada pelo pg_cron a cada 15 minutos. Cada aparelho tem o seu horário de lembrete (notify_time,
// horário de Brasília) e recebe um aviso por dia, na primeira chamada depois desse horário.
// Usa a mesma lógica da fila do app (plan.js) para saber o treino do dia.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendPush, type VapidKeys } from "./webpush.ts";
import { noticeFor, weekdayOf, DAY_KEYS } from "./plan.js";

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

Deno.serve(async (req) => {
  const { data: cfg } = await db.from("treino_config").select("key, value");
  const map = Object.fromEntries((cfg ?? []).map((r) => [r.key, r.value]));

  if (!map.cron_secret || req.headers.get("x-treino-secret") !== map.cron_secret) {
    return new Response("forbidden", { status: 403 });
  }
  if (!map.vapid_public || !map.vapid_private_jwk) {
    return Response.json({ sent: 0, reason: "no_vapid_keys" });
  }
  const keys: VapidKeys = { publicKey: map.vapid_public, privateJwk: JSON.parse(map.vapid_private_jwk) };

  let today = brazilDate();
  let force = false;
  try {
    const body = await req.json();
    if (typeof body?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)) today = body.date; // teste manual
    force = body?.force === true;
  } catch { /* corpo vazio */ }
  const now = brazilMinutes();

  const { data: subs } = await db.from("treino_push_subscriptions")
    .select("endpoint, p256dh, auth, schedule, notify_time, last_sent_at");
  const results = [];
  for (const sub of subs ?? []) {
    const start = toMinutes(sub.notify_time);
    const inWindow = now >= start && now < start + WINDOW;
    const sentToday = sub.last_sent_at && brazilDate(new Date(sub.last_sent_at)) === today;
    if (!force && (!inWindow || sentToday)) continue;
    const st = sub.schedule;
    const text = st?.start && st.start <= today
      ? noticeFor(st, today)
      : "Hora do treino. Abra o app para ver o de hoje.";
    if (!text) {
      results.push({ skipped: "personal_presencial" });
      continue;
    }
    try {
      const res = await sendPush(sub, {
        title: "the rise of the warrior",
        body: text,
        url: `${APP_URL}?dia=${DAY_KEYS[weekdayOf(today)]}`,
      }, keys, APP_URL);
      const errText = res.ok ? undefined : (await res.text()).slice(0, 200);
      const invalid = res.status === 404 || res.status === 410 ||
        (res.status === 400 && errText?.includes("BadWebPushToken"));
      if (invalid) {
        await db.from("treino_push_subscriptions").delete().eq("endpoint", sub.endpoint);
      } else if (res.ok) {
        await db.from("treino_push_subscriptions").update({ last_sent_at: new Date().toISOString() }).eq("endpoint", sub.endpoint);
      }
      results.push({ text, status: res.status, body: errText, removed: invalid || undefined });
    } catch (e) {
      results.push({ error: String(e) });
    }
  }
  return Response.json({ today, results });
});
