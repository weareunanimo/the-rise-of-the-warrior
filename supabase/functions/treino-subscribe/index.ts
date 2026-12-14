// Inscrição do iPhone para receber os lembretes de treino.
// GET  devolve a chave pública VAPID (gera na primeira vez).
// POST { subscription, schedule? } salva a inscrição. POST { action: "test", endpoint } manda um push de teste.
// POST { action: "schedule", endpoint, schedule } guarda a fila de treinos do app, para o lembrete.
// POST { action: "time", endpoint, time: "HH:MM" } muda o horário do lembrete.
// POST { action: "unsubscribe", endpoint } cancela os lembretes desse aparelho.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { generateVapidKeys, sendPush, type VapidKeys } from "./webpush.ts";

const APP_URL = "https://weareunanimo.github.io/the-rise-of-the-warrior/";
const ALLOWED_PUSH_HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
};

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

async function getVapid(): Promise<VapidKeys> {
  const { data } = await db.from("treino_config").select("key, value").in("key", ["vapid_public", "vapid_private_jwk"]);
  const map = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  if (map.vapid_public && map.vapid_private_jwk) {
    return { publicKey: map.vapid_public, privateJwk: JSON.parse(map.vapid_private_jwk) };
  }
  const keys = await generateVapidKeys();
  // ignoreDuplicates evita sobrescrever se duas chamadas gerarem ao mesmo tempo
  await db.from("treino_config").upsert(
    [
      { key: "vapid_public", value: keys.publicKey },
      { key: "vapid_private_jwk", value: JSON.stringify(keys.privateJwk) },
    ],
    { onConflict: "key", ignoreDuplicates: true },
  );
  return getVapid();
}

function validEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && ALLOWED_PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

// schedule = estado da fila do app (ver plan.js):
// { start, swaps: { "k": "A".."E" | "T1".. }, overrides: { "AAAA-MM-DD": "personal" | "skip" }, completed: { "AAAA-MM-DD": k | "extra" } }
const ISO = /^\d{4}-\d{2}-\d{2}$/;
function cleanSchedule(raw: any) {
  if (!raw || typeof raw.start !== "string" || !ISO.test(raw.start)) return null;
  const swaps: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw.swaps ?? {})) {
    if (/^\d{1,5}$/.test(k) && typeof v === "string" && /^([A-F]|T\d{1,3})$/.test(v)) swaps[k] = v;
  }
  const overrides: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw.overrides ?? {})) {
    if (ISO.test(k) && (v === "personal" || v === "skip")) overrides[k] = v;
  }
  const completed: Record<string, number | string> = {};
  for (const [k, v] of Object.entries(raw.completed ?? {})) {
    if (ISO.test(k) && ((Number.isInteger(v) && (v as number) >= 0) || v === "extra" || v === "box")) completed[k] = v as number | string;
  }
  if (Object.keys(swaps).length > 2000 || Object.keys(overrides).length > 2000 || Object.keys(completed).length > 4000) return null;
  return { start: raw.start, swaps, overrides, completed };
}

const cleanTime = (t: unknown) => (typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : null);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    if (req.method === "GET") {
      const keys = await getVapid();
      return json({ publicKey: keys.publicKey });
    }

    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await req.json();

    if (body?.action === "schedule") {
      if (!validEndpoint(body.endpoint)) return json({ error: "endpoint" }, 400);
      const schedule = cleanSchedule(body.schedule);
      if (!schedule) return json({ error: "schedule" }, 400);
      const { error } = await db.from("treino_push_subscriptions").update({ schedule }).eq("endpoint", body.endpoint);
      if (error) throw error;
      return json({ ok: true });
    }

    if (body?.action === "time") {
      const time = cleanTime(body.time);
      if (!validEndpoint(body.endpoint) || !time) return json({ error: "time" }, 400);
      const { error } = await db.from("treino_push_subscriptions").update({ notify_time: time }).eq("endpoint", body.endpoint);
      if (error) throw error;
      return json({ ok: true });
    }

    if (body?.action === "unsubscribe") {
      if (!validEndpoint(body.endpoint)) return json({ error: "endpoint" }, 400);
      const { error } = await db.from("treino_push_subscriptions").delete().eq("endpoint", body.endpoint);
      if (error) throw error;
      return json({ ok: true });
    }

    if (body?.action === "test") {
      if (!validEndpoint(body.endpoint)) return json({ error: "endpoint" }, 400);
      const { data: sub } = await db.from("treino_push_subscriptions").select("endpoint, p256dh, auth").eq(
        "endpoint",
        body.endpoint,
      ).maybeSingle();
      if (!sub) return json({ error: "not_subscribed" }, 404);
      const res = await sendPush(sub, {
        title: "the rise of the warrior",
        body: "Lembretes ativados.",
        url: APP_URL,
      }, await getVapid(), APP_URL);
      return json({ ok: res.ok, status: res.status });
    }

    const sub = body?.subscription;
    if (!validEndpoint(sub?.endpoint) || typeof sub?.keys?.p256dh !== "string" || typeof sub?.keys?.auth !== "string") {
      return json({ error: "subscription" }, 400);
    }
    const { error } = await db.from("treino_push_subscriptions").upsert({
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh.slice(0, 200),
      auth: sub.keys.auth.slice(0, 100),
      user_agent: (req.headers.get("user-agent") ?? "").slice(0, 300),
      ...(cleanSchedule(body?.schedule) ? { schedule: cleanSchedule(body.schedule) } : {}),
      ...(cleanTime(body?.time) ? { notify_time: cleanTime(body.time) } : {}),
    }, { onConflict: "endpoint" });
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "server" }, 500);
  }
});
