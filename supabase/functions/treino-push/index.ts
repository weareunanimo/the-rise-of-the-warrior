// Chamada pelo pg_cron às 7h (horário de Brasília) em seg, ter, qui, sáb e dom.
// Manda o lembrete do treino do dia para todos os aparelhos inscritos.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendPush, type VapidKeys } from "./webpush.ts";

const APP_URL = "https://weareunanimo.github.io/the-rise-of-the-warrior/";

const MESSAGES: Record<string, string> = {
  seg: "Segunda. Pernas, abdômen e corrida intervalada.",
  ter: "Terça. Glúteo, prancha e caminhada forte.",
  qui: "Quinta. Isometria, mini workout e corrida intervalada.",
  sab: "Sábado. Força e 35 minutos de caminhada forte.",
  dom: "Domingo. Caminhada leve e yoga ou pilates.",
};
const DAY_KEYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

function todayKeyInBrazil(): string {
  const wd = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short" }).format(new Date());
  return DAY_KEYS[["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd)];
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

  let day = todayKeyInBrazil();
  try {
    const body = await req.json();
    if (typeof body?.dia === "string" && body.dia in MESSAGES) day = body.dia; // para teste manual
  } catch { /* corpo vazio */ }

  const text = MESSAGES[day];
  if (!text) return Response.json({ sent: 0, reason: "rest_day", day });

  const { data: subs } = await db.from("treino_push_subscriptions").select("endpoint, p256dh, auth");
  const results = [];
  for (const sub of subs ?? []) {
    try {
      const res = await sendPush(sub, { title: "the rise of the warrior", body: text, url: `${APP_URL}?dia=${day}` }, keys, APP_URL);
      const errText = res.ok ? undefined : (await res.text()).slice(0, 200);
      const invalid = res.status === 404 || res.status === 410 ||
        (res.status === 400 && errText?.includes("BadWebPushToken"));
      if (invalid) {
        await db.from("treino_push_subscriptions").delete().eq("endpoint", sub.endpoint);
      } else if (res.ok) {
        await db.from("treino_push_subscriptions").update({ last_sent_at: new Date().toISOString() }).eq("endpoint", sub.endpoint);
      }
      results.push({ status: res.status, body: errText, removed: invalid || undefined });
    } catch (e) {
      results.push({ error: String(e) });
    }
  }
  return Response.json({ day, sent: results.length, results });
});
