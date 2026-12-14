import { walk, itemAt, noticeFor, eveningNoticeFor, addDays, weekdayOf, DAY_NAMES, DAY_KEYS } from "./plan.js?v=20";

const SUBSCRIBE_URL = "https://wjnmqiuozgxlkrccfumq.supabase.co/functions/v1/treino-subscribe";

// ---------- modo demo ----------

const DEMO = new URLSearchParams(location.search).has("demo");
// ?demo=coach: demonstração para mostrar o app, já com 5 dias de uso de exemplo.
const COACH = new URLSearchParams(location.search).get("demo") === "coach";
const PREFIX = COACH ? "warrior-coach:" : DEMO ? "warrior-demo:" : "warrior:";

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

// Treinos de casa. A semana fica em TEMPLATES, no plan.js. A e D são da semana antiga
// e continuam aqui para o histórico e para as trocas.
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
  F: { name: "Força corpo todo", kind: "forca", minutes: "30 min",
    notice: "Força. Corpo todo.", steps: [
      { ...WARMUP, time: "5 min" },
      { title: "Pernas e glúteo", time: "9 min", detail: [
        "3 rounds, com 1 minuto de descanso entre eles",
        v("15 agachamentos levantando do sofá", "-XhTQV3P2G4"),
        v("12 elevações pélvicas", "FsJDM2QjKeM"),
      ], timer: REST },
      { title: "Peito e braços", time: "8 min", detail: [
        "3 rounds, com 1 minuto de descanso entre eles",
        v("8 a 10 flexões com as mãos no sofá", "5mKAQdphXJs"),
        v("10 mergulhos de tríceps no sofá", "gAvstToO_hg"),
      ], timer: REST },
      { title: "Core", time: "4 min", detail: [
        v("Prancha, 3 vezes 30 segundos, com 30 segundos de descanso", "O2iNl4-nftQ"),
        v("20 heel touch", "d7QL4P3cVAo"),
      ] },
    ] },
  G: { name: "EMOM corpo todo", kind: "forca", minutes: "25 min",
    notice: "Força. EMOM.", steps: [
      { ...WARMUP, time: "5 min" },
      { title: "EMOM", time: "16 min", detail: [
        "A cada minuto, faça o exercício daquele minuto e descanse o que sobrar. São 4 voltas.",
        v("Minuto 1: 12 agachamentos levantando do sofá", "-XhTQV3P2G4"),
        v("Minuto 2: 8 flexões com as mãos no sofá", "5mKAQdphXJs"),
        v("Minuto 3: 12 elevações pélvicas", "FsJDM2QjKeM"),
        v("Minuto 4: prancha, 30 segundos", "O2iNl4-nftQ"),
      ], timer: { label: "EMOM de 16 minutos, bipe a cada minuto", seconds: 960, every: 60 } },
      { title: "Fechamento", time: "4 min", detail: [
        "2 vezes, sem pressa",
        v("20 heel touch", "d7QL4P3cVAo"),
        v("10 abdominais simples", "w08qG9nQZ_Q"),
      ] },
    ] },
  H: { name: "AMRAP corpo todo", kind: "forca", minutes: "25 min",
    notice: "Força. Dois AMRAPs.", steps: [
      { ...WARMUP, time: "5 min" },
      { title: "AMRAP de 12 minutos", time: "12 min", detail: [
        "O máximo de voltas em 12 minutos, no seu ritmo. Anote quantas voltas fez para tentar passar da próxima vez.",
        v("10 sentar e levantar da cadeira", "Ow_BScDOP_o"),
        v("8 mergulhos de tríceps no sofá", "gAvstToO_hg"),
        v("10 passadas para trás", "c8cQBUxHrt8"),
        v("20 heel touch", "d7QL4P3cVAo"),
      ], timer: { label: "Cronômetro de 12 minutos", seconds: 720 } },
      { title: "Descanso", time: "2 min", detail: ["Ande pela casa e beba água."],
        timer: { label: "Descanso de 2 minutos", seconds: 120 } },
      { title: "AMRAP de 6 minutos", time: "6 min", detail: [
        "Mesma ideia, mais curto",
        v("6 subidas no sofá para cada perna", "aan-IIyLiKA"),
        v("10 abdominais simples", "w08qG9nQZ_Q"),
      ], timer: { label: "Cronômetro de 6 minutos", seconds: 360 } },
    ] },
  I: { name: "Escada corpo todo", kind: "forca", minutes: "25 min",
    notice: "Força. Escada de repetições.", steps: [
      { ...WARMUP, time: "5 min" },
      { title: "Escada", time: "12 min", detail: [
        "Faça 2 de cada exercício, depois 4, 6, 8 e 10. Descanse quando precisar. Se chegar no 10 antes dos 12 minutos, volte descendo: 8, 6, 4.",
        v("Agachamentos levantando do sofá", "-XhTQV3P2G4"),
        v("Flexões com as mãos no sofá", "5mKAQdphXJs"),
        v("Elevações pélvicas", "FsJDM2QjKeM"),
      ], timer: { label: "Cronômetro de 12 minutos", seconds: 720 } },
      { title: "Isometria", time: "4 min", detail: [
        "2 vezes",
        v("Agachamento fundo parado, 20 segundos", "9SykC08Be-I"),
        v("Prancha lateral com o cotovelo no chão, 20 segundos de cada lado", "A0RGKVDnUok"),
      ] },
      { title: "Finalizador", time: "4 min", detail: [
        "4 rodadas: 40 segundos de polichinelo e 20 de descanso. O bipe marca cada minuto.",
        v("Polichinelo", "l-60Ky-FJf4"),
      ], timer: { label: "4 minutos, bipe a cada minuto", seconds: 240, every: 60 } },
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

// O que dá para marcar que foi treinado no box.
const BOX_TAGS = [
  ["pernas", "Pernas e glúteo"],
  ["bracos", "Braços e ombros"],
  ["peito", "Peito e costas"],
  ["core", "Abdômen e core"],
  ["cardio", "Cardio intenso"],
];

// O que cada treino de casa cansa. Caminhada não entra: é leve e ajuda a recuperar.
const LOADS = {
  A: ["pernas", "core"],
  B: ["pernas", "cardio"],
  C: [],
  D: ["pernas", "bracos", "peito", "core"],
  E: [],
  F: ["pernas", "bracos", "peito", "core"],
  G: ["pernas", "peito", "bracos", "core"],
  H: ["pernas", "bracos", "core"],
  I: ["pernas", "peito", "bracos", "core"],
  T1: ["pernas", "core"],
};

// Grupos que o treino de casa repetiria logo depois do box. Core aguenta dias seguidos e fica de fora.
const clash = (id, tags) => (LOADS[id] || ["pernas"]).filter((t) => t !== "core" && tags.includes(t));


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
// Dados de exemplo da demonstração: 3 dias feitos, 1 parcial e ontem sem treino.
// Versão dos dados de exemplo. Ao mudar a lógica do app, subir o número para quem já abriu
// a demonstração receber dados novos em vez dos antigos.
const SEED_VERSION = 2;

// Demonstração para o coach: 6 dias de uso. Box feito e com o que foi treinado marcado,
// treinos de casa feitos, um parcial e um dia sem treino.
function seedCoach() {
  const st = { start: addDays(realToday(), -6), swaps: {}, overrides: {}, completed: {}, box: {}, adapt: {} };
  const homePlan = ["done", "done", "partial", "done", "miss"];
  const boxTags = [["pernas", "core"], ["bracos", "peito", "cardio"]];
  let home = 0;
  let boxes = 0;
  for (let i = 0; i < 6; i++) {
    const d = addDays(st.start, i);
    const entry = walk(st, d, d).find((e) => e.date === d);
    const content = contentFor(entry);
    const action = entry.box ? "done" : homePlan[home++ % homePlan.length];
    if (action === "done") {
      write(`prog:${d}:${content.key}`, content.steps.map((_, n) => n));
      st.completed[d] = entry.box ? "box" : entry.item.k;
      if (entry.box) st.box[d] = boxTags[boxes++ % boxTags.length];
    } else if (action === "partial") {
      write(`prog:${d}:${content.key}`, content.steps.length > 2 ? [0, 1] : [0]);
    }
  }
  write("state", st);
  return st;
}

// Dados de demo de uma versão antiga do app são apagados.
if (DEMO && read("seed", 0) !== SEED_VERSION) {
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
  write("seed", SEED_VERSION);
}

function state() {
  const s = read("state", null);
  if (s && typeof s.start === "string") return { swaps: {}, overrides: {}, completed: {}, box: {}, adapt: {}, ...s };
  if (COACH) return seedCoach();
  const fresh = { start: realToday(), swaps: {}, overrides: {}, completed: {}, box: {}, adapt: {} };
  write("state", fresh);
  return fresh;
}

function saveState(s) {
  write("state", s);
  syncSchedule();
}

// ---------- plano ----------

// Barra de dias: semana passada, esta e a próxima (21 dias, com rolagem lateral).
const stripDates = () => Array.from({ length: 21 }, (_, i) => addDays(weekStart(), i - 7));

function weekEntries() {
  const st = state();
  const dates = stripDates();
  const last = dates[dates.length - 1];
  const until = last < st.start ? st.start : last;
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
  if (entry.box) return { key: `b:${entry.date}`, ...PERSONAL };
  return { key: `q:${entry.item.k}`, ...WORKOUTS[entry.item.id] };
}

// Progresso das etapas é por dia: um treino que fica para o dia seguinte começa do zero lá.
function readProgress(entry, content) {
  if (!content.key) return [];
  const v = read(`prog:${entry.date}:${content.key}`, null);
  if (v) return v;
  return entry.date === realToday() ? read(`prog:${content.key}`, []) : []; // versão antiga do app
}
const writeProgress = (entry, content, done) => write(`prog:${entry.date}:${content.key}`, done);

const isPersonal = (entry) => !entry.before && entry.box;

// Quando todas as etapas de hoje estão feitas, o treino sai da fila.
function updateCompletion(entry, content) {
  const st = state();
  const complete = readProgress(entry, content).length === content.steps.length;
  const mark = entry.box ? "box" : entry.item.k;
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
  // Treino de força que entrou porque a pessoa ficou dois dias parada: trocar volta ao leve.
  if (entry.item.rested) return { k: entry.item.k, id: entry.item.rested.from, rested: true };
  const kind = WORKOUTS[entry.item.id].kind;
  const options = [];
  for (let j = entry.item.k + 1; j <= entry.item.k + 14; j++) options.push(itemAt(st, j));
  return options.find((it) => WORKOUTS[it.id].kind !== kind) || options[0] || null;
}

function doSwap(entry, target) {
  const st = state();
  if (target.rested) {
    st.swaps[entry.item.k] = target.id;
    return saveState(st);
  }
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

let stripScrolled = false;

function renderDays(entries) {
  const list = $("days");
  list.replaceChildren();
  entries.forEach((entry) => {
    const name = dayName(entry.date);
    const isToday = entry.date === today();
    const personal = isPersonal(entry);
    const cls = [isToday ? "is-today" : "", entry.done ? "is-complete" : "", personal ? "is-personal" : ""].join(" ").trim();
    const label = `${name}, ${shortDate(entry.date)}${isToday ? ", hoje" : ""}${personal ? ", treino no box" : ""}${entry.done ? ", feito" : ""}`;
    const key = DAY_KEYS[weekdayOf(entry.date)];
    list.append(el("li", {}, el("button", {
      class: cls,
      type: "button",
      "data-date": entry.date,
      "aria-pressed": String(entry.date === selected),
      "aria-label": label,
      onclick: () => selectDay(entry.date),
    }, [
      el("span", { class: "d-name", text: key === "sab" ? "sáb" : key }),
      el("span", { class: "d-date", text: shortDate(entry.date) }),
      el("span", { class: "mark", "aria-hidden": "true" }),
    ])));
  });
  if (!stripScrolled) {
    stripScrolled = true;
    const btn = list.querySelector(`[data-date="${selected}"]`);
    if (btn) list.scrollLeft = btn.offsetLeft - (list.clientWidth - btn.offsetWidth) / 2;
  }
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
    let lap = 0;
    btn.classList.add("is-running");
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      if (cfg.every && left > 0) {
        const now = Math.floor((cfg.seconds - left) / cfg.every);
        if (now > lap) beep();
        lap = now;
      }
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

// Linha pequena embaixo do nome do treino.
function metaFor(entry, content, done) {
  const where = entry.box ? "No box, com o personal" : "Em casa";
  const time = content.minutes ? `, ${content.minutes}` : "";
  if (entry.box && entry.when === "past" && !entry.done) return "Sem registro. Se você foi, marque abaixo o que treinou.";
  if (entry.when === "past") {
    if (entry.done) return `${where}. Feito.`;
    return `Parcial, ${done.length} de ${content.steps.length} etapas. Passou para o dia seguinte.`;
  }
  return `${where}${time}`;
}

function controlsFor(entry) {
  if (entry.before || entry.when === "past") return null;
  const isToday = entry.when === "today";
  const ov = state().overrides[entry.date];
  const box = el("div", { class: "workout-actions" });

  const horizon = () => walk(state(), today(), addDays(today(), 13));
  const apply = (fn) => {
    const before = horizon();
    fn();
    const after = horizon();
    expanded = new Set();
    flash = describeShift(before, after);
    renderSteps();
  };
  const link = (text, fn) => el("button", { class: "btn-link", type: "button", text, onclick: () => apply(fn) });

  if (ov === "personal") {
    box.append(link("Desfazer, não treinei no box", () => setOverride(entry.date, null)));
  } else if (entry.box) {
    box.append(link(isToday ? "Hoje não fui ao box" : "Neste dia não vou ao box", () => setOverride(entry.date, "skip")));
  } else {
    const target = swapTarget(entry);
    if (target) {
      box.append(el("button", {
        class: "btn btn-quiet", type: "button", text: "Trocar por outro treino",
        onclick: () => apply(() => doSwap(entry, target)),
      }));
      if (entry.item.rested && !entry.done) {
        box.append(el("p", { class: "hint", text: "Você ficou dois dias sem treinar, então hoje entrou um treino de força." }));
      }
      // Treino pesado na véspera do box: o box tem prioridade.
      const next = horizon().find((e) => e.date === addDays(entry.date, 1));
      if (!entry.done && ov !== "skip" && next && next.box && clash(entry.item.id, ["pernas", "bracos", "peito", "cardio"]).length) {
        box.append(el("p", { class: "hint", text: "Amanhã tem box. Se quiser chegar descansado, troque por outro treino." }));
      }
    }
    box.append(ov === "skip"
      ? link("Desfazer, o box volta para este dia", () => setOverride(entry.date, null))
      : link(isToday ? "Hoje treinei no box" : "Neste dia vou treinar no box", () => setOverride(entry.date, "personal")));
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
  const done = readProgress(entry, content);
  const editable = entry.when === "today" && !entry.before;
  const current = editable ? content.steps.findIndex((_, i) => !done.includes(i)) : -2;
  const missed = entry.when === "past" && !entry.done && !entry.before && !entry.box && done.length === 0;
  const shareable = !entry.before && !missed && !entry.box;

  $("day-name").textContent = dayName(entry.date);

  const head = $("workout-head");
  head.replaceChildren();
  if (entry.before) {
    head.append(
      el("h3", { class: "workout-name", text: "Antes de começar" }),
      el("p", { class: "workout-meta", text: "O app começou a contar a partir do primeiro dia em que você abriu ele." }),
    );
  } else if (missed) {
    head.append(
      el("h3", { class: "workout-name", text: "Não teve treino" }),
      el("p", { class: "workout-meta", text: `${content.name} passou para o dia seguinte.` }),
    );
  } else {
    head.append(
      el("div", { class: "head-row" }, [
        el("h3", { class: "workout-name", text: content.name }),
        shareable ? el("button", {
          class: "share", type: "button", "aria-label": "Compartilhar este treino em PDF",
          onclick: () => shareWorkout(entry, content),
        }, shareIcon()) : null,
      ]),
      el("p", { class: "workout-meta", text: metaFor(entry, content, done) }),
      el("div", { id: "share-note", "aria-live": "polite" }),
    );
  }
  $("workout").classList.toggle("is-rest", entry.before || missed);

  const list = $("steps");
  list.replaceChildren();
  (missed || entry.before ? [] : content.steps).forEach((step, i) => {
    const isDone = done.includes(i);
    const isCurrent = i === current;
    const stepState = isDone ? "is-done" : isCurrent ? "is-current" : "is-upcoming";
    const open = !isCurrent && expanded.has(i);
    const title = isCurrent
      ? el("h4", { text: step.title })
      : el("h4", {}, el("button", {
        class: "step-toggle",
        type: "button",
        "aria-expanded": String(open),
        "aria-label": `${step.title}, ${open ? "esconder detalhes" : "ver detalhes"}`,
        onclick: () => {
          if (expanded.has(i)) expanded.delete(i);
          else expanded.add(i);
          renderSteps();
        },
      }, [el("span", { text: step.title }), el("span", { class: "details-icon", "aria-hidden": "true" })]));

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
  if (entry.box && entry.when !== "future") fin.append(boxTagsBlock(entry, content));
  if (editable && content.steps.length && current === -1) {
    fin.append(el("div", { class: "finished" }, [
      el("h3", { text: "Treino de hoje concluído." }),
      el("p", { text: "Tudo feito. Bebe água e descansa." }),
    ]));
  }

  const swap = $("swap");
  swap.replaceChildren();
  const control = controlsFor(entry);
  if (control) swap.append(control);
  flash = "";

  renderDays(entries);
}

// ---------- o que foi treinado no box ----------

let boxFlash = "";

function boxTagsBlock(entry, content) {
  const tags = state().box[entry.date] || [];
  const block = el("fieldset", { class: "box-tags" }, [
    el("legend", { text: "O que vocês treinaram?" }),
    el("p", { class: "box-tags-help", text: "O app usa isso para ajustar o treino do dia seguinte." }),
    el("div", { class: "chips" }, BOX_TAGS.map(([tag, label]) => el("button", {
      class: "chip", type: "button", "aria-pressed": String(tags.includes(tag)), text: label,
      onclick: () => toggleBoxTag(entry, content, tag),
    }))),
  ]);
  if (boxFlash) block.append(el("p", { class: "flash", role: "status", text: boxFlash }));
  boxFlash = "";
  return block;
}

function toggleBoxTag(entry, content, tag) {
  const st = state();
  const tags = new Set(st.box[entry.date] || []);
  if (tags.has(tag)) tags.delete(tag);
  else tags.add(tag);
  if (tags.size) st.box[entry.date] = BOX_TAGS.map(([t]) => t).filter((t) => tags.has(t));
  else delete st.box[entry.date];
  write("state", st);
  // Marcar o que treinou já conta como box feito.
  if (tags.size && !entry.done) {
    writeProgress(entry, content, content.steps.map((_, n) => n));
    updateCompletion(entry, content);
  }
  boxFlash = adaptAfterBox(entry.date);
  renderSteps();
}

// Se o treino de casa do dia seguinte repete o que foi feito no box, troca por um treino leve
// da fila e o treino original anda para a frente. A troca fica anotada para poder ser desfeita.
function adaptAfterBox(date) {
  const st = state();
  const had = st.adapt[date];
  if (had) {
    for (const [k, val] of had.restore) {
      if (val === null) delete st.swaps[k];
      else st.swaps[k] = val;
    }
    delete st.adapt[date];
  }
  const tags = st.box[date] || [];
  const nextDay = addDays(date, 1);
  const next = walk(st, today(), nextDay).find((e) => e.date === nextDay);
  let msg = had ? "Desfiz a troca do dia seguinte." : "";

  const fresh = next && !next.box && next.when !== "past" && !next.done
    && readProgress(next, contentFor(next)).length === 0;
  if (fresh && clash(next.item.id, tags).length) {
    let target = null;
    for (let j = next.item.k + 1; j <= next.item.k + 14 && !target; j++) {
      const it = itemAt(st, j);
      if (clash(it.id, tags).length === 0) target = it;
    }
    if (target) {
      const k = next.item.k;
      st.adapt[date] = { restore: [[k, st.swaps[k] ?? null], [target.k, st.swaps[target.k] ?? null]] };
      st.swaps[k] = target.id;
      st.swaps[target.k] = next.item.id;
      const moved = walk(st, today(), addDays(nextDay, 30)).find((e) => !e.box && e.item.k === target.k);
      const was = WORKOUTS[next.item.id].name;
      const when = nextDay === today() ? "Hoje" : nextDay === addDays(today(), 1) ? "Amanhã" : dayName(nextDay);
      msg = `${when} seria ${was}. Para não repetir o mesmo músculo em seguida, troquei por ${WORKOUTS[target.id].name}.`
        + (moved ? ` ${was} passou para ${dayName(moved.date).toLowerCase()}, ${shortDate(moved.date)}.` : "");
    }
  }
  saveState(st);
  return msg;
}

// ---------- compartilhar em PDF ----------

const SVG_NS = "http://www.w3.org/2000/svg";

function shareIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const d of ["M12 3v12", "M7.5 7.5 12 3l4.5 4.5", "M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"]) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

let pdfMod = null;

async function pdfModule() {
  if (!pdfMod) pdfMod = await import("./share.js?v=20");
  await pdfMod.load();
  return pdfMod;
}

// Deixa o PDF pronto em segundo plano, para o toque abrir o compartilhamento na hora.
function preparePdf() {
  setTimeout(() => pdfModule().catch(() => {}), 1500);
}

const strip = (d) => (typeof d === "string" ? d : d.text);

function pdfData(entry, content) {
  const st = state();
  const all = walk(st, today(), addDays(entry.date, 14));
  const byDate = Object.fromEntries(all.map((e) => [e.date, e]));
  const nameOf = (e) => (!e ? "" : e.box ? "Box, com o personal" : WORKOUTS[e.item.id].name);
  const labelOf = (tags) => tags.map((t) => BOX_TAGS.find(([x]) => x === t)[1].toLowerCase()).join(", ");

  const context = [];
  for (let i = 1; i <= 3; i++) {
    const d = addDays(entry.date, -i);
    const e = byDate[d];
    if (e && e.box) {
      const tags = st.box[d] || [];
      const when = i === 1 ? "Ontem" : `${dayName(d)}, ${shortDate(d)}`;
      context.push(tags.length ? `${when} teve box. Treinou ${labelOf(tags)}.` : `${when} teve box.`);
      break;
    }
  }
  for (let i = 1; i <= 7; i++) {
    const d = addDays(entry.date, i);
    if (byDate[d] && byDate[d].box) {
      context.push(i === 1 ? "Amanhã tem box." : `Próximo box: ${dayName(d).toLowerCase()}, ${shortDate(d)}.`);
      break;
    }
  }

  const monday = addDays(entry.date, -weekdayOf(entry.date));
  const week = DAY_KEYS.map((key, i) => {
    const d = addDays(monday, i);
    const e = byDate[d];
    return {
      label: `${key === "sab" ? "sáb" : key} ${shortDate(d)}`,
      name: nameOf(e) || "Antes de começar",
      box: Boolean(e && e.box),
      current: d === entry.date,
    };
  });

  return {
    dayLabel: `${dayName(entry.date)}, ${shortDate(entry.date)}`,
    name: content.name,
    meta: `Em casa, ${content.minutes}`,
    steps: content.steps.map((s) => ({
      title: s.title,
      time: s.time,
      detail: s.detail.map(strip),
    })),
    context,
    week,
    footer: `Gerado no app the rise of the warrior em ${shortDate(realToday())}/${realToday().slice(0, 4)}.`,
  };
}

function shareNote(children) {
  const box = $("share-note");
  if (box) box.replaceChildren(...[].concat(children));
}

async function sendFile(file, title) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      shareNote([]);
    } catch (e) {
      if (e.name === "AbortError") return shareNote([]);
      // O iPhone às vezes exige um toque novo depois de gerar o arquivo.
      shareNote(el("button", { class: "btn btn-quiet", type: "button", text: "Compartilhar o PDF", onclick: () => sendFile(file, title) }));
    }
    return;
  }
  const url = URL.createObjectURL(file);
  const a = el("a", { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  shareNote(el("p", { class: "flash", text: "PDF baixado." }));
}

async function shareWorkout(entry, content) {
  try {
    let mod = pdfMod && pdfMod.isReady() ? pdfMod : null;
    if (!mod) {
      shareNote(el("p", { class: "flash", text: "Preparando o PDF..." }));
      mod = await pdfModule();
    }
    const data = pdfData(entry, content);
    const blob = mod.buildPdf(data);
    const file = new File([blob], `Treino ${shortDate(entry.date).replace("/", "-")}.pdf`, { type: "application/pdf" });
    await sendFile(file, `${data.name}, ${data.dayLabel}`);
  } catch (e) {
    console.error(e);
    shareNote(el("p", { class: "flash", text: "Não consegui gerar o PDF. Confira a internet e tente de novo." }));
  }
}

function markDone(entry, content, i) {
  const done = readProgress(entry, content);
  if (!done.includes(i)) done.push(i);
  writeProgress(entry, content, done);
  updateCompletion(entry, content);
  renderSteps();
  const next = document.querySelector(".step.is-current");
  if (next) next.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
}

function undo(entry, content, i) {
  writeProgress(entry, content, readProgress(entry, content).filter((x) => x !== i));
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

const remindersText = () => "Um aviso por dia no horário abaixo, com o treino do dia. Dia de box fica sem esse aviso. "
  + "Se o horário for antes das 18h, às 18h chega outro, só se o treino ainda não estiver marcado como feito.";

function remindersOn(on) {
  $("rem-dot").classList.toggle("is-on", on);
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
      el("p", { text: remindersText() }),
      timeField(),
      el("div", { class: "rem-actions" }, [
        el("button", { class: "btn btn-primary", type: "button", text: "Salvar horário", onclick: () => saveTime(sub) }),
        el("button", { class: "btn-link", type: "button", text: "Cancelar lembretes", onclick: () => cancelReminders(sub) }),
      ]),
    );
    return;
  }

  remindersOn(false);
  box.append(
    el("p", { text: remindersText() }),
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
  if (COACH && bar.parentElement.lastElementChild !== bar) {
    bar.parentElement.append(bar); // na demonstração, o painel fica no fim da tela
    bar.classList.add("is-coach");
  }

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

  const todayEntry = walk(state(), today(), today()).find((e) => e.date === today());
  const tip = todayEntry && todayEntry.box
    ? "Para testar o registro do box, marque hoje o que foi treinado. Se o treino de amanhã repetir o mesmo músculo, o app troca por um leve."
    : "Para testar o registro do box, toque em Hoje treinei no box e marque o que foi treinado. Se o treino de amanhã repetir o mesmo músculo, o app troca por um leve.";
  bar.append(
    el("p", { class: "demo-title", text: COACH
      ? "Demonstração com 6 dias de uso de exemplo. Pode tocar em tudo, nada é salvo de verdade."
      : "Modo demo. Nada aqui mexe nos seus treinos de verdade." }),
    el("p", { class: "demo-row", text: `Hoje no demo é ${dayName(today()).toLowerCase()}, ${shortDate(today())}.` }),
    COACH ? el("p", { class: "demo-row", text: tip }) : null,
    el("div", { class: COACH ? "demo-actions is-coach" : "demo-actions" }, [
      el("button", { class: "btn btn-quiet", type: "button", text: "Avançar um dia", onclick: () => moveDay(1) }),
      COACH ? null : el("button", { class: "btn btn-quiet", type: "button", text: "Voltar um dia", disabled: today() <= state().start ? "disabled" : null, onclick: () => moveDay(-1) }),
      el("button", { class: "btn btn-quiet", type: "button", text: "Simular notificação das 7h", onclick: () => simulateNotice("morning") }),
      el("button", { class: "btn btn-quiet", type: "button", text: "Simular notificação das 18h", onclick: () => simulateNotice("evening") }),
      el("button", {
        class: "btn btn-quiet", type: "button", text: COACH ? "Recomeçar demonstração" : "Zerar demo",
        onclick: () => {
          Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
          write("seed", SEED_VERSION);
          $("demo-notice").replaceChildren();
          renderDemoBar();
          selectDay(today());
        },
      }),
      COACH ? null : el("a", { class: "btn btn-quiet demo-exit", href: exit.pathname + exit.search, text: "Sair do demo" }),
    ]),
    el("div", { id: "demo-notice", "aria-live": "polite" }),
  );
}

function simulateNotice(kind) {
  const box = $("demo-notice");
  box.replaceChildren();
  const text = kind === "evening" ? eveningNoticeFor(state(), today()) : noticeFor(state(), today());
  if (!text) {
    box.append(el("p", { class: "flash", text: kind === "evening"
      ? "Hoje às 18h não chega notificação, porque o treino do dia já está marcado como feito."
      : "Hoje às 7h não chega notificação, porque é dia de treino no box." }));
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
preparePdf();
