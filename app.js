import { walk, itemAt, noticeFor, addDays, weekdayOf, DAY_NAMES, DAY_KEYS } from "./plan.js?v=14";

const SUBSCRIBE_URL = "https://wjnmqiuozgxlkrccfumq.supabase.co/functions/v1/treino-subscribe";

// ---------- modo demo ----------

const DEMO = new URLSearchParams(location.search).has("demo");
const PREFIX = DEMO ? "warrior-demo:" : "warrior:";

// ---------- treinos ----------

const REST = { label: "Descanso de 1 minuto", seconds: 60 };

// Linha com vídeo de exemplo: v("texto", "id do vídeo no YouTube")
const v = (text, id) => ({ text, id });

const WARMUP = { title: "Aquecimento", detail: [
  "5 minutos, alternando os dois",
  v("Marcha no lugar", "Co1F2qhsZe4"),
  v("Polichinelo leve", "l-60Ky-FJf4"),
] };
const WALK_VIDEO = "DoPDU149KvU";

// Os 5 treinos de casa, na ordem da semana. Eles ocupam os dias sem personal.
// kind separa força, core e HIIT de caminhada e corrida. Nunca os dois no mesmo treino.
const WORKOUTS = {
  A: { name: "Força pernas e glúteo", kind: "forca", minutes: "30 min",
    notice: "Força. Pernas, glúteo e prancha.", steps: [
      { ...WARMUP, time: "5 min" },
      { title: "Pernas", time: "8 min", detail: [
        "3 rounds, com 1 minuto de descanso entre eles",
        v("15 agachamentos levantando do sofá", "-XhTQV3P2G4"),
        v("15 subidas na ponta do pé", "fymX9oQ8IRM"),
      ], timer: REST },
      { title: "Glúteo", time: "8 min", detail: [
        "3 rounds, com 1 minuto de descanso entre eles",
        v("12 elevações pélvicas", "FsJDM2QjKeM"),
        v("20 heel touch", "d7QL4P3cVAo"),
      ], timer: REST },
      { title: "Prancha", time: "3 min", detail: [
        v("3 vezes 30 segundos, com 30 segundos de descanso", "O2iNl4-nftQ"),
      ] },
    ] },
  B: { name: "Corrida intervalada", kind: "cardio", minutes: "35 min",
    notice: "Cardio. Corrida intervalada.", steps: [
      { title: "Caminhada leve", time: "5 min", detail: [v("5 minutos para aquecer", WALK_VIDEO)], timer: { label: "Cronômetro de 5 minutos", seconds: 300 } },
      { title: "Intervalos", time: "22 min", detail: [
        "3 vezes, corre 1 minuto e caminha 3",
        "2 vezes, corre 1 minuto e caminha 2",
        "2 vezes, corre 1 minuto e caminha 1",
        v("Corrida num ritmo que você aguenta por 1 minuto", "PwQ8mX_OdEM"),
      ] },
      { title: "Caminhada para desacelerar", time: "5 a 10 min", detail: [v("5 a 10 minutos em ritmo moderado", WALK_VIDEO)] },
    ] },
  C: { name: "Caminhada forte", kind: "cardio", minutes: "40 min",
    notice: "Cardio. 40 minutos de caminhada forte.", steps: [
      { title: "Caminhada leve", time: "5 min", detail: [v("5 minutos para aquecer", WALK_VIDEO)], timer: { label: "Cronômetro de 5 minutos", seconds: 300 } },
      { title: "Caminhada forte", time: "30 min", detail: [
        v("30 minutos, quase um trote", WALK_VIDEO),
        "Falar dá, mas com dificuldade. Pequenas pausas de caminhada leve quando precisar",
      ], timer: { label: "Cronômetro de 30 minutos", seconds: 1800 } },
      { title: "Caminhada para desacelerar", time: "5 min", detail: ["5 minutos em ritmo leve"] },
    ] },
  D: { name: "Força pernas e braços", kind: "forca", minutes: "30 min",
    notice: "Força. Pernas, braços e prancha lateral.", steps: [
      { ...WARMUP, time: "5 min" },
      { title: "Pernas", time: "10 min", detail: [
        "3 rounds, com 1 minuto de descanso entre eles",
        v("15 sentar e levantar da cadeira", "Ow_BScDOP_o"),
        v("10 subidas no sofá para cada perna", "aan-IIyLiKA"),
      ], timer: REST },
      { title: "Braços", time: "7 min", detail: [
        "3 rounds, com 1 minuto de descanso entre eles",
        v("8 a 10 flexões com as mãos no sofá", "5mKAQdphXJs"),
        v("10 mergulhos de tríceps no sofá", "gAvstToO_hg"),
      ], timer: REST },
      { title: "Prancha lateral", time: "3 min", detail: [
        v("2 vezes 20 segundos de cada lado", "A0RGKVDnUok"),
      ] },
    ] },
  E: { name: "Caminhada longa", kind: "cardio", minutes: "45 min",
    notice: "Cardio. 45 minutos de caminhada.", steps: [
      { title: "Caminhada longa", time: "45 min", detail: [
        v("45 minutos em ritmo confortável", WALK_VIDEO),
        "Dá para conversar. Se sobrar fôlego, acelera nos últimos 10 minutos",
      ], timer: { label: "Cronômetro de 45 minutos", seconds: 2700 } },
    ] },
  // Treinos de casa com data marcada. A data fica em FIXED, no plan.js.
  T1: { name: "Glúteo, isometria e mini workout", kind: "forca", minutes: "20 min",
    notice: "Força. Glúteo, isometria e mini workout.", steps: [
      { title: "Glúteo e panturrilha", time: "12 min", detail: [
        "4 séries, alternando os dois exercícios",
        v("8 elevações pélvicas com uma perna no sofá, para cada perna", "sCskYelUmTU"),
        v("40 panturrilhas em pé, subindo na ponta do pé e voltando", "fymX9oQ8IRM"),
      ], timer: REST },
      { title: "Isometria", time: "3 min", detail: [
        v("Prancha lateral com o cotovelo no chão, 20 segundos de cada lado", "A0RGKVDnUok"),
        v("Agachamento fundo parado, 3 vezes de 20 segundos", "9SykC08Be-I"),
      ] },
      { title: "Mini workout", time: "6 min", detail: [
        "6 minutos sem parar, repetindo o circuito",
        v("20 polichinelos", "l-60Ky-FJf4"),
        v("10 passadas para trás", "c8cQBUxHrt8"),
        v("10 abdominais simples", "w08qG9nQZ_Q"),
      ], timer: { label: "Cronômetro de 6 minutos", seconds: 360 } },
    ] },
};

const PERSONAL = { name: "Treino no box", steps: [
  { title: "Treino no box", detail: ["Com o personal, no box de CrossFit."] },
] };


// ---------- datas ----------

function localISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const realToday = () => localISO();

function today() {
  if (DEMO) {
    const d = read("demo-today", null);
    if (typeof d === "string" && d >= state().start) return d;
  }
  return realToday();
}

const weekStart = () => addDays(today(), -weekdayOf(today()));
const weekDates = () => DAY_KEYS.map((_, i) => addDays(weekStart(), i));

function shortDate(iso) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function dayName(iso) {
  return DAY_NAMES[weekdayOf(iso)];
}

function onDay(iso) {
  // "na terça", "no sábado"
  return `${weekdayOf(iso) >= 5 ? "no" : "na"} ${dayName(iso).toLowerCase()}`;
}

// ---------- armazenamento ----------

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch { /* armazenamento indisponível */ }
}

// Estado da fila. Na primeira vez, a fila começa no dia em que o app foi aberto.
function state() {
  const s = read("state", null);
  if (s && typeof s.start === "string") return { swaps: {}, overrides: {}, completed: {}, ...s };
  const fresh = { start: realToday(), swaps: {}, overrides: {}, completed: {} };
  write("state", fresh);
  return fresh;
}

function saveState(s) {
  write("state", s);
  syncSchedule();
}

// ---------- plano ----------

function weekEntries() {
  const st = state();
  const dates = weekDates();
  const until = dates[6] < st.start ? st.start : dates[6];
  const all = walk(st, today(), until);
  const byDate = Object.fromEntries(all.map((e) => [e.date, e]));
  return dates.map((d) => byDate[d] || { date: d, when: d < today() ? "past" : "future", before: true });
}

function entryFor(date) {
  return weekEntries().find((e) => e.date === date);
}

// O que mostrar num dia: passos, nome e chave de progresso.
function contentFor(entry) {
  if (entry.before) return { key: null, name: "Antes de começar", steps: [] };
  if (entry.extra) return { key: `x:${entry.date}`, ...PERSONAL };
  const { id, k } = entry.item;
  if (id === "P") return { key: `q:${k}`, ...PERSONAL };
  return { key: `q:${k}`, ...WORKOUTS[id] };
}

const readProgress = (key) => (key ? read(`prog:${key}`, []) : []);
const writeProgress = (key, done) => write(`prog:${key}`, done);

const isPersonal = (entry) => !entry.before && (entry.extra || entry.item.id === "P");

// Quando todas as etapas de hoje estão feitas, o treino sai da fila.
function updateCompletion(entry, content) {
  const st = state();
  const complete = readProgress(content.key).length === content.steps.length;
  const mark = entry.extra ? "extra" : entry.item.k;
  if (complete) st.completed[entry.date] = mark;
  else if (st.completed[entry.date] === mark) delete st.completed[entry.date];
  saveState(st);
}

// Lista o que mudou de dia entre dois planos (da data de hoje em diante), na ordem dos dias.
function describeShift(before, after) {
  const nameOf = (e) => (e.before ? "" : contentFor(e).name);
  const prev = Object.fromEntries(before.map((e) => [e.date, nameOf(e)]));
  const moves = [];
  for (const e of after) {
    if (e.date < today() || e.before) continue;
    const name = nameOf(e);
    if (prev[e.date] !== undefined && prev[e.date] !== name) {
      moves.push(`${e.date === today() ? "Hoje" : dayName(e.date)}, ${name}.`);
    }
  }
  return moves.length ? `Ficou assim. ${moves.slice(0, 5).join(" ")}` : "";
}

function setOverride(date, value) {
  const st = state();
  if (value) st.overrides[date] = value;
  else delete st.overrides[date];
  saveState(st);
}

// Com quem trocar: o próximo treino de casa do tipo oposto (força por cardio e vice-versa).
function swapTarget(entry) {
  const st = state();
  const kind = WORKOUTS[entry.item.id].kind;
  const options = [];
  for (let j = entry.item.k + 1; j <= entry.item.k + 14; j++) {
    const it = itemAt(st, j);
    if (it.id !== "P") options.push(it);
  }
  return options.find((it) => WORKOUTS[it.id].kind !== kind) || options[0] || null;
}

function doSwap(entry, target) {
  const st = state();
  st.swaps[entry.item.k] = target.id;
  st.swaps[target.k] = entry.item.id;
  saveState(st);
}

// ---------- tela ----------

let selected = today();
let timer = null;
let flash = "";
let expanded = new Set(); // etapas abertas para olhar antes da hora

const $ = (id) => document.getElementById(id);

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, val] of Object.entries(attrs)) {
    if (val === null || val === undefined || val === false) continue;
    if (k === "class") node.className = val;
    else if (k === "text") node.textContent = val;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), val);
    else node.setAttribute(k, val);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

function renderDays(entries) {
  const list = $("days");
  list.replaceChildren();
  entries.forEach((entry) => {
    const name = dayName(entry.date);
    const isToday = entry.date === today();
    const personal = isPersonal(entry);
    const cls = [isToday ? "is-today" : "", entry.done ? "is-complete" : "", personal ? "is-personal" : ""].join(" ").trim();
    const label = `${name}${isToday ? ", hoje" : ""}${personal ? ", treino no box" : ""}${entry.done ? ", feito" : ""}`;
    list.append(el("li", {}, el("button", {
      class: cls,
      type: "button",
      "aria-pressed": String(entry.date === selected),
      "aria-label": label,
      onclick: () => selectDay(entry.date),
    }, [el("span", { text: DAY_KEYS[weekdayOf(entry.date)] === "sab" ? "sáb" : DAY_KEYS[weekdayOf(entry.date)] }),
      el("span", { class: "mark", "aria-hidden": "true" })])));
  });
}

function stopTimer() {
  if (timer) clearInterval(timer.id);
  timer = null;
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
  } catch { /* sem áudio */ }
}

function fmt(sec) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

function timerButton(cfg) {
  const btn = el("button", { class: "btn btn-quiet", type: "button", text: cfg.label });
  btn.addEventListener("click", () => {
    if (timer && timer.btn === btn) {
      stopTimer();
      btn.classList.remove("is-running");
      btn.textContent = cfg.label;
      return;
    }
    stopTimer();
    const end = Date.now() + cfg.seconds * 1000;
    btn.classList.add("is-running");
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      btn.textContent = left > 0 ? `${fmt(left)}  toque para parar` : "Acabou";
      if (left <= 0) {
        stopTimer();
        beep();
        setTimeout(() => {
          btn.classList.remove("is-running");
          btn.textContent = cfg.label;
        }, 2500);
      }
    };
    timer = { btn, id: setInterval(tick, 250) };
    tick();
  });
  return btn;
}

// Abre direto no app do YouTube. Fora do iPhone, abre no navegador.
function videoHref(id) {
  return isIOS() ? `youtube://www.youtube.com/watch?v=${id}` : `https://www.youtube.com/watch?v=${id}`;
}

function detailItem(d) {
  if (typeof d === "string") return el("li", { text: d });
  return el("li", {}, [
    el("span", { text: d.text }),
    el("a", {
      class: "video",
      href: videoHref(d.id),
      target: isIOS() ? null : "_blank",
      rel: "noopener",
      "aria-label": `Ver vídeo de ${d.text} no YouTube`,
      text: "ver vídeo",
    }),
  ]);
}

function summaryFor(entry, content) {
  if (entry.before) return "";
  const time = content.minutes ? `, ${content.minutes}` : "";
  const box = entry.extra || entry.item.id === "P";
  let text = box ? "Treino no box, com o personal." : `Em casa. ${content.name}${time}.`;
  if (entry.when === "past") return entry.done ? `${text} Feito.` : "";
  return text;
}

function controlsFor(entry) {
  if (entry.before || entry.when === "past") return null;
  const isToday = entry.when === "today";
  const ov = state().overrides[entry.date];
  const box = el("div", { class: "swap" });

  const horizon = () => walk(state(), today(), addDays(today(), 13));
  const apply = (fn) => {
    const before = horizon();
    fn();
    const after = horizon();
    expanded = new Set();
    flash = describeShift(before, after);
    renderSteps();
  };

  if (entry.extra || ov === "personal") {
    box.append(el("button", {
      class: "btn btn-quiet", type: "button", text: "Desfazer, não treinei no box",
      onclick: () => apply(() => setOverride(entry.date, null)),
    }));
  } else if (entry.item.id === "P") {
    box.append(el("button", {
      class: "btn btn-quiet", type: "button",
      text: isToday ? "Hoje não fui ao box" : "Neste dia não vou ao box",
      onclick: () => apply(() => setOverride(entry.date, "skip")),
    }));
  } else {
    if (ov === "skip") {
      box.append(el("button", {
        class: "btn btn-quiet", type: "button", text: "Desfazer, o box volta para este dia",
        onclick: () => apply(() => setOverride(entry.date, null)),
      }));
    } else {
      box.append(el("button", {
        class: "btn btn-quiet", type: "button",
        text: isToday ? "Hoje treinei no box" : "Neste dia vou treinar no box",
        onclick: () => apply(() => setOverride(entry.date, "personal")),
      }));
    }
    const target = swapTarget(entry);
    if (target) {
      box.append(el("button", {
        class: "btn btn-quiet", type: "button", text: "Trocar por outro treino",
        onclick: () => apply(() => doSwap(entry, target)),
      }));
    }
  }
  if (flash) box.append(el("p", { class: "flash", role: "status", text: flash }));
  return box;
}

function renderSteps() {
  stopTimer();
  const entries = weekEntries();
  if (!entries.some((e) => e.date === selected)) selected = today();
  const entry = entries.find((e) => e.date === selected);
  const content = contentFor(entry);
  const done = readProgress(content.key);
  const editable = entry.when === "today" && !entry.before;
  const current = editable ? content.steps.findIndex((_, i) => !done.includes(i)) : -2;

  $("day-name").textContent = dayName(entry.date);
  const count = content.steps.length
    ? ` ${done.length} de ${content.steps.length} ${content.steps.length === 1 ? "feita" : "feitas"}.`
    : "";
  $("day-summary").textContent = `${shortDate(entry.date)}. ${summaryFor(entry, content)}${entry.when === "today" ? count : ""}`.trim();
  $("progress").style.width = content.steps.length ? `${(done.length / content.steps.length) * 100}%` : "0";

  const swap = $("swap");
  swap.replaceChildren();
  const control = controlsFor(entry);
  if (control) swap.append(control);
  flash = "";

  const list = $("steps");
  list.replaceChildren();
  const missed = entry.when === "past" && !entry.done && !entry.before;
  if (missed || entry.before) {
    list.append(el("li", { class: "step is-rest" }, [
      el("div", {}, [
        el("h3", { text: entry.before ? "Antes de começar" : "Não teve treino" }),
        el("p", { class: "rest-note", text: entry.before
          ? "O app começou a contar a partir do primeiro dia em que você abriu ele."
          : `${content.name} passou para o dia seguinte.` }),
      ]),
    ]));
  }
  (missed || entry.before ? [] : content.steps).forEach((step, i) => {
    const isDone = done.includes(i);
    const isCurrent = i === current;
    const stepState = isDone ? "is-done" : isCurrent ? "is-current" : "is-upcoming";
    const open = !isCurrent && expanded.has(i);
    const title = isCurrent
      ? el("h3", { text: step.title })
      : el("h3", {}, el("button", {
        class: "step-toggle",
        type: "button",
        "aria-expanded": String(open),
        onclick: () => {
          if (expanded.has(i)) expanded.delete(i);
          else expanded.add(i);
          renderSteps();
        },
      }, step.title));

    const body = [
      el("span", { class: "n", text: String(i + 1), "aria-hidden": "true" }),
      el("div", {}, [
        title,
        step.time && !isDone ? el("p", { class: "step-time", text: `cerca de ${step.time}` }) : null,
        el("ul", { class: "detail" }, step.detail.map(detailItem)),
      ]),
    ];

    if (isCurrent) {
      const actions = el("div", { class: "actions" });
      if (step.timer) actions.append(timerButton(step.timer));
      actions.append(el("button", {
        class: "btn btn-primary", type: "button", text: "Feito",
        onclick: () => markDone(entry, content, i),
      }));
      body.push(actions);
    }
    if (isDone && editable) {
      body.push(el("button", { class: "undo", type: "button", text: "Desfazer", onclick: () => undo(entry, content, i) }));
    }
    list.append(el("li", { class: `step ${stepState}${open ? " is-open" : ""}`, "aria-current": isCurrent ? "step" : null }, body));
  });

  const fin = $("finished");
  fin.replaceChildren();
  if (editable && content.steps.length && current === -1) {
    fin.append(el("div", { class: "finished" }, [
      el("h3", { text: "Treino de hoje concluído." }),
      el("p", { text: "Tudo feito. Bebe água e descansa." }),
    ]));
  }
  renderDays(entries);
}

function markDone(entry, content, i) {
  const done = readProgress(content.key);
  if (!done.includes(i)) done.push(i);
  writeProgress(content.key, done);
  updateCompletion(entry, content);
  renderSteps();
  const next = document.querySelector(".step.is-current");
  if (next) next.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
}

function undo(entry, content, i) {
  writeProgress(content.key, readProgress(content.key).filter((x) => x !== i));
  updateCompletion(entry, content);
  renderSteps();
}

function selectDay(date) {
  selected = date;
  flash = "";
  expanded = new Set();
  renderSteps();
  const url = new URL(location.href);
  url.searchParams.set("dia", DAY_KEYS[weekdayOf(date)]);
  history.replaceState(null, "", url);
}

function dayFromUrl() {
  const key = new URLSearchParams(location.search).get("dia");
  const i = DAY_KEYS.indexOf(key);
  return i >= 0 ? addDays(weekStart(), i) : today();
}

// ---------- lembretes ----------

const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function b64uToBytes(str) {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function setStatus(text) {
  $("rem-status").textContent = text;
}

async function post(body) {
  const res = await fetch(SUBSCRIBE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${body.action || "save"} ${res.status}`);
  return data;
}

async function currentSubscription() {
  if (DEMO || !pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

// Manda a fila para o servidor, para o lembrete das 7h saber o treino certo.
async function syncSchedule() {
  try {
    const sub = await currentSubscription();
    if (sub) await post({ action: "schedule", endpoint: sub.endpoint, schedule: state() });
  } catch (e) {
    console.error(e);
  }
}

const reminderTime = () => read("notify-time", "07:00");

function remindersOn(on) {
  $("rem-dot").hidden = !on;
  $("rem-btn").setAttribute("aria-label", on ? `Lembretes ativos às ${reminderTime()}` : "Lembretes desligados");
}

function timeField() {
  return el("label", { class: "rem-time" }, [
    el("span", { text: "Horário do lembrete" }),
    el("input", { type: "time", id: "rem-time", value: reminderTime(), step: "900" }),
  ]);
}

async function enableReminders() {
  const time = $("rem-time").value || "07:00";
  setStatus("Pedindo permissão...");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    setStatus("Sem permissão. Libere em Ajustes, Notificações, the rise of the warrior.");
    return;
  }
  try {
    setStatus("Ativando...");
    const reg = await navigator.serviceWorker.ready;
    const { publicKey } = await (await fetch(SUBSCRIBE_URL)).json();
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(publicKey) });
    await post({ subscription: sub.toJSON(), schedule: state(), time });
    write("notify-time", time);
    setStatus("");
    renderReminders();
  } catch (e) {
    console.error(e);
    setStatus("Não consegui ativar. Confira a internet e tente de novo.");
  }
}

async function saveTime(sub) {
  const time = $("rem-time").value;
  if (!time) return;
  try {
    await post({ action: "time", endpoint: sub.endpoint, time });
    write("notify-time", time);
    setStatus(`Horário salvo. Próximo lembrete às ${time}.`);
    remindersOn(true);
  } catch {
    setStatus("Não consegui salvar. Confira a internet e tente de novo.");
  }
}

async function cancelReminders(sub) {
  try {
    await post({ action: "unsubscribe", endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe();
    setStatus("Lembretes cancelados.");
    renderReminders();
  } catch {
    setStatus("Não consegui cancelar. Tente de novo.");
  }
}

async function renderReminders() {
  const box = $("rem-body");
  box.replaceChildren();

  if (DEMO) {
    remindersOn(false);
    box.append(el("p", { text: "No modo demo os lembretes ficam desligados." }));
    return;
  }
  if (isIOS() && !isStandalone()) {
    remindersOn(false);
    box.append(
      el("p", { text: "Para receber lembretes, o app precisa estar na tela de início." }),
      el("ol", {}, [
        el("li", { text: "Toque em Compartilhar no Safari" }),
        el("li", { text: "Escolha Adicionar à Tela de Início" }),
        el("li", { text: "Abra pelo ícone" }),
      ]),
    );
    return;
  }
  if (!pushSupported()) {
    remindersOn(false);
    box.append(el("p", { text: "Este navegador não recebe notificações." }));
    return;
  }

  const sub = await currentSubscription();
  if (sub && Notification.permission === "granted") {
    remindersOn(true);
    post({ subscription: sub.toJSON(), schedule: state(), time: reminderTime() }).catch(() => {});
    box.append(
      el("p", { text: "Todo dia, no horário abaixo, com o treino do dia. Dia de box fica sem aviso." }),
      timeField(),
      el("div", { class: "rem-actions" }, [
        el("button", { class: "btn btn-primary", type: "button", text: "Salvar horário", onclick: () => saveTime(sub) }),
        el("button", { class: "btn btn-quiet", type: "button", text: "Cancelar lembretes", onclick: () => cancelReminders(sub) }),
      ]),
    );
    return;
  }

  remindersOn(false);
  box.append(
    el("p", { text: "Um aviso por dia com o treino do dia. Dia de box fica sem aviso." }),
    timeField(),
    el("div", { class: "rem-actions" }, [
      el("button", { class: "btn btn-primary", type: "button", text: "Ativar lembretes", onclick: enableReminders }),
    ]),
  );
}

// ---------- painel do modo demo ----------

function renderDemoBar() {
  const bar = $("demo");
  if (!DEMO) {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;
  bar.replaceChildren();

  const exit = new URL(location.href);
  exit.searchParams.delete("demo");
  exit.searchParams.delete("dia");

  const moveDay = (n) => {
    const next = addDays(today(), n);
    if (next < state().start) return;
    write("demo-today", next);
    $("demo-notice").replaceChildren();
    renderDemoBar();
    selectDay(today());
  };

  bar.append(
    el("p", { class: "demo-title", text: "Modo demo. Nada aqui mexe nos seus treinos de verdade." }),
    el("p", { class: "demo-row", text: `Hoje no demo é ${dayName(today()).toLowerCase()}, ${shortDate(today())}.` }),
    el("div", { class: "demo-actions" }, [
      el("button", { class: "btn btn-quiet", type: "button", text: "Avançar um dia", onclick: () => moveDay(1) }),
      el("button", { class: "btn btn-quiet", type: "button", text: "Voltar um dia", disabled: today() <= state().start ? "disabled" : null, onclick: () => moveDay(-1) }),
      el("button", { class: "btn btn-quiet", type: "button", text: "Simular notificação das 7h", onclick: simulateNotice }),
      el("button", {
        class: "btn btn-quiet", type: "button", text: "Zerar demo",
        onclick: () => {
          Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
          $("demo-notice").replaceChildren();
          renderDemoBar();
          selectDay(today());
        },
      }),
      el("a", { class: "btn btn-quiet demo-exit", href: exit.pathname + exit.search, text: "Sair do demo" }),
    ]),
    el("div", { id: "demo-notice", "aria-live": "polite" }),
  );
}

function simulateNotice() {
  const box = $("demo-notice");
  box.replaceChildren();
  const text = noticeFor(state(), today());
  if (!text) {
    box.append(el("p", { class: "flash", text: "Hoje às 7h não chega notificação, porque é dia de treino no box." }));
    return;
  }
  box.append(el("button", {
    class: "fake-push", type: "button",
    onclick: () => {
      box.replaceChildren();
      selectDay(today());
      $("day-name").scrollIntoView({ block: "start" });
    },
  }, [
    el("img", { src: "icons/icon-192.png", alt: "", width: "38", height: "38" }),
    el("span", {}, [
      el("strong", { text: "the rise of the warrior" }),
      el("span", { text }),
      el("small", { text: "Toque para abrir o treino" }),
    ]),
  ]));
}

// ---------- início ----------

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type === "open-day") {
      const i = DAY_KEYS.indexOf(event.data.dia);
      if (i >= 0) selectDay(addDays(weekStart(), i));
    }
  });
}

document.addEventListener("visibilitychange", () => {
  // se o app ficou aberto de um dia para o outro, volta para o dia certo
  if (document.visibilityState === "visible") renderSteps();
});

$("rem-btn").addEventListener("click", () => {
  setStatus("");
  renderReminders();
  $("rem-dialog").showModal();
});
$("rem-close").addEventListener("click", () => $("rem-dialog").close());
$("rem-dialog").addEventListener("click", (e) => {
  if (e.target === $("rem-dialog")) $("rem-dialog").close(); // toque fora fecha
});

renderDemoBar();
selected = dayFromUrl();
renderSteps();
renderReminders();
