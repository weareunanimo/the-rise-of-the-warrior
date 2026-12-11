// Chamada pelo pg_cron todo dia às 7h (horário de Brasília).
// Monta a semana de cada aparelho (com os dias que viraram personal) e só avisa nos dias de treino em casa.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendPush, type VapidKeys } from "./webpush.ts";

const APP_URL = "https://weareunanimo.github.io/the-rise-of-the-warrior/";

// Mesma fila do app: 5 treinos de casa que ocupam os dias sem personal.
// A ordem pode mudar na semana quando você troca o treino de um dia.
const WORKOUTS: Record<string, string> = {
  A: "Pernas, abdômen e corrida intervalada.",
  B: "Glúteo, prancha e caminhada forte.",
  C: "Isometria, mini workout e corrida intervalada.",
  D: "Força e 35 minutos de caminhada forte.",
  E: "Caminhada leve e yoga ou pilates.",
};
const ORDER = ["A", "B", "C", "D", "E"];
const DEFAULT_PERSONAL = [2, 4]; // quarta e sexta
const DAY_KEYS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];
const DAY_NAMES = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

// Hoje em Brasília: índice (0 = segunda) e a data da segunda da semana.
function brazilToday() {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const [y, m, d] = ymd.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  const index = (base.getUTCDay() + 6) % 7;
  const monday = new Date(base.getTime() - index * 86400000).toISOString().slice(0, 10);
  return { index, monday };
}

function planFor(overrides: Record<string, string>, order: string[]) {
  const queue = [...order];
  return DAY_KEYS.map((_, i) => {
    const type = overrides[String(i)] ?? (DEFAULT_PERSONAL.includes(i) ? "personal" : "home");
    if (type === "personal") return null;
    return queue.shift() ?? null;
  });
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
  const keys: VapidKeys = { publicKey: map.vapid_public, privateJwk: JSON.parse(map.vapid_private_jwk) };

  const today = brazilToday();
  let dayIndex = today.index;
  try {
    const body = await req.json();
    const forced = DAY_KEYS.indexOf(body?.dia); // para teste manual
    if (forced >= 0) dayIndex = forced;
  } catch { /* corpo vazio */ }

  const { data: subs } = await db.from("treino_push_subscriptions").select("endpoint, p256dh, auth, schedule");
  const results = [];
  for (const sub of subs ?? []) {
    const thisWeek = sub.schedule?.week === today.monday;
    const overrides = thisWeek ? (sub.schedule.overrides ?? {}) : {};
    const order = thisWeek && Array.isArray(sub.schedule.order) && sub.schedule.order.length === ORDER.length
      ? sub.schedule.order
      : ORDER;
    const workout = planFor(overrides, order)[dayIndex];
    if (!workout) {
      results.push({ skipped: "personal_or_free" });
      continue;
    }
    try {
      const res = await sendPush(sub, {
        title: "the rise of the warrior",
        body: `${DAY_NAMES[dayIndex]}. ${WORKOUTS[workout]}`,
        url: `${APP_URL}?dia=${DAY_KEYS[dayIndex]}`,
      }, keys, APP_URL);
      const errText = res.ok ? undefined : (await res.text()).slice(0, 200);
      const invalid = res.status === 404 || res.status === 410 ||
        (res.status === 400 && errText?.includes("BadWebPushToken"));
      if (invalid) {
        await db.from("treino_push_subscriptions").delete().eq("endpoint", sub.endpoint);
      } else if (res.ok) {
        await db.from("treino_push_subscriptions").update({ last_sent_at: new Date().toISOString() }).eq("endpoint", sub.endpoint);
      }
      results.push({ workout, status: res.status, body: errText, removed: invalid || undefined });
    } catch (e) {
      results.push({ error: String(e) });
    }
  }
  return Response.json({ day: DAY_KEYS[dayIndex], week: today.monday, results });
});
