"use strict";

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
const INTERVALS = {
  title: "Corrida intervalada",
  detail: [
    "3 vezes, corre 1 minuto e caminha 3",
    "2 vezes, corre 1 minuto e caminha 2",
    "2 vezes, corre 1 minuto e caminha 1",
    v("Corrida num ritmo que você aguenta por 1 minuto", "PwQ8mX_OdEM"),
  ],
};
const ARMS = {
  title: "Braços",
  detail: [
    "3 rounds",
    v("10 flexões com as mãos no sofá", "5mKAQdphXJs"),
    v("10 mergulhos de tríceps no sofá", "gAvstToO_hg"),
  ],
  timer: REST,
};

// Os 5 treinos de casa, na ordem da semana. Eles ocupam os dias sem personal.
const WORKOUTS = {
  A: { name: "Pernas e corrida", home: 0, notice: "Pernas, abdômen e corrida intervalada.", steps: [
    WARMUP,
    { title: "Pernas e panturrilha", detail: [
      "4 rounds",
      v("20 agachamentos levantando do sofá", "-XhTQV3P2G4"),
      v("20 plank up and down", "6iWGwv0TccI"),
      v("20 subidas na ponta do pé", "fymX9oQ8IRM"),
    ], timer: REST },
    { title: "Abdominal", detail: [
      v("60 abdominais sit-up com travesseiro na lombar, no seu ritmo", "NKb7inQj3m0"),
    ] },
    INTERVALS,
    ARMS,
  ] },
  B: { name: "Glúteo e caminhada", home: 1, notice: "Glúteo, prancha e caminhada forte.", steps: [
    WARMUP,
    { title: "Glúteo e abdômen", detail: [
      "4 rounds",
      v("20 heel touch", "d7QL4P3cVAo"),
      v("10 elevações pélvicas", "FsJDM2QjKeM"),
    ], timer: REST },
    { title: "Prancha", detail: [
      v("2 minutos no total, pode dividir em partes", "O2iNl4-nftQ"),
    ] },
    { title: "Caminhada forte", detail: [
      v("30 a 35 minutos, quase um trote", "DoPDU149KvU"),
      "Pequenas pausas de caminhada leve quando precisar",
    ] },
    { title: "Costas", detail: [
      "3 rounds",
      v("12 superman", "jQbyjhC0HjY"),
      v("10 perdigueiros para cada lado", "p6czwaejDY8"),
    ], timer: REST },
  ] },
  C: { name: "Isometria e corrida", home: 3, notice: "Isometria, mini workout e corrida intervalada.", steps: [
    WARMUP,
    { title: "Glúteo e panturrilha", detail: [
      "4 rounds, alternando os dois",
      v("8 elevações pélvicas com uma perna no sofá, para cada perna", "sCskYelUmTU"),
      v("40 panturrilhas em pé", "fymX9oQ8IRM"),
    ], timer: REST },
    { title: "Isometria", detail: [
      v("20 segundos de prancha lateral para cada lado", "A0RGKVDnUok"),
      v("3 vezes 20 segundos de agachamento parado, bem fundo", "9SykC08Be-I"),
    ] },
    { title: "Mini workout", detail: [
      "6 minutos sem parar, repetindo",
      v("20 polichinelos", "l-60Ky-FJf4"),
      v("10 passadas para trás", "c8cQBUxHrt8"),
      v("10 abdominais", "w08qG9nQZ_Q"),
    ], timer: { label: "Cronômetro de 6 minutos", seconds: 360 } },
    INTERVALS,
    ARMS,
  ] },
  D: { name: "Força e caminhada", home: 5, notice: "Força e 35 minutos de caminhada forte.", steps: [
    WARMUP,
    { title: "Força", detail: [
      "2 rounds",
      v("30 sentar e levantar da cadeira", "Ow_BScDOP_o"),
      v("20 abdominais sit-up", "NKb7inQj3m0"),
      v("20 subidas no sofá", "aan-IIyLiKA"),
    ], timer: REST },
    { title: "Caminhada forte", detail: [
      v("35 minutos, quase um trote", "DoPDU149KvU"),
    ] },
    { title: "Core no Fitness+", detail: ["Um treino de Core de 10 a 20 minutos"] },
  ] },
  E: { name: "Recuperação ativa", home: 6, notice: "Caminhada leve e yoga ou pilates.", steps: [
    { title: "Caminhada leve", detail: [v("45 a 60 minutos", "DoPDU149KvU")] },
    { title: "Yoga ou Pilates no Fitness+", detail: ["20 a 30 minutos"] },
  ] },
};
const ORDER = ["A", "B", "C", "D", "E"];

const PERSONAL = { name: "Treino com o personal", steps: [
  { title: "Treino com o personal", detail: ["Segue o que ele passar"] },
  { title: "Caminhada leve", detail: [v("20 a 30 minutos, se sobrar energia", "DoPDU149KvU")] },
] };
const FREE = { name: "Dia livre", steps: [
  { title: "Caminhada leve", detail: [v("20 a 30 minutos, se quiser", "DoPDU149KvU")] },
] };

const DAYS = [
  { key: "seg", name: "Segunda", short: "seg" },
  { key: "ter", name: "Terça", short: "ter" },
  { key: "qua", name: "Quarta", short: "qua" },
  { key: "qui", name: "Quinta", short: "qui" },
  { key: "sex", name: "Sexta", short: "sex" },
  { key: "sab", name: "Sábado", short: "sáb" },
  { key: "dom", name: "Domingo", short: "dom" },
];
const DEFAULT_PERSONAL = [2, 4];

// ---------- datas ----------

function realTodayIndex() {
  return (new Date().getDay() + 6) % 7; // 0 = segunda
}

function todayIndex() {
  if (DEMO) {
    const saved = Number(read("demo-today", realTodayIndex()));
    if (saved >= 0 && saved <= 6) return saved;
  }
  return realTodayIndex();
}

function iso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dateOf(index) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - realTodayIndex() + index);
  return iso(d);
}

const weekStart = () => dateOf(0);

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

function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch { /* nada */ }
}

const overrides = () => read(`week:${weekStart()}`, {});

// Ordem da fila nesta semana. Muda quando você troca o treino de um dia por outro.
function weekOrder() {
  const o = read(`order:${weekStart()}`, null);
  const valid = Array.isArray(o) && o.length === ORDER.length && ORDER.every((id) => o.includes(id));
  return valid ? o : [...ORDER];
}

// ---------- plano da semana ----------

function defaultType(i) {
  return DEFAULT_PERSONAL.includes(i) ? "personal" : "home";
}

function dayType(i, ov = overrides()) {
  return ov[i] || defaultType(i);
}

// Distribui a fila de treinos de casa pelos dias sem personal.
function weekPlan(ov = overrides(), order = weekOrder()) {
  const queue = [...order];
  const days = DAYS.map((_, i) => {
    if (dayType(i, ov) === "personal") return { type: "personal" };
    const w = queue.shift();
    return w ? { type: "home", workout: w } : { type: "free" };
  });
  return { days, leftover: queue };
}

function dayContent(entry) {
  if (entry.type === "personal") return { id: "P", ...PERSONAL };
  if (entry.type === "free") return { id: "F", ...FREE };
  return { id: entry.workout, ...WORKOUTS[entry.workout] };
}

function setDayType(i, type) {
  const ov = { ...overrides() };
  if (type === defaultType(i)) delete ov[i];
  else ov[i] = type;
  write(`week:${weekStart()}`, ov);
  syncSchedule();
}

// Troca dois treinos de lugar na fila da semana.
function swapWorkouts(a, b) {
  const order = weekOrder();
  const ia = order.indexOf(a);
  const ib = order.indexOf(b);
  [order[ia], order[ib]] = [order[ib], order[ia]];
  write(`order:${weekStart()}`, order);
  syncSchedule();
}

// Texto curto do que mudou de lugar depois de uma troca.
function describeShift(before, after) {
  const moves = [];
  for (const id of ORDER) {
    const from = before.days.findIndex((d) => d.workout === id);
    const to = after.days.findIndex((d) => d.workout === id);
    if (from !== to && to >= 0) moves.push(`${WORKOUTS[id].name} foi para ${DAYS[to].name.toLowerCase()}.`);
    if (from >= 0 && to < 0) moves.push(`${WORKOUTS[id].name} ficou de fora desta semana.`);
  }
  return moves.join(" ");
}

// ---------- progresso ----------

function doneKey(i, id) {
  return `done:${dateOf(i)}:${id}`;
}

const readDone = (i, id) => read(doneKey(i, id), []);
const writeDone = (i, id, done) => write(doneKey(i, id), done);

// ---------- tela ----------

let selected = todayIndex();
let timer = null;
let flash = "";
let expanded = new Set(); // etapas abertas para olhar antes da hora
let picking = false; // lista de troca de treino aberta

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

function renderDays(plan) {
  const list = $("days");
  list.replaceChildren();
  DAYS.forEach((day, i) => {
    const content = dayContent(plan.days[i]);
    const complete = readDone(i, content.id).length === content.steps.length;
    const personal = plan.days[i].type === "personal";
    const cls = [
      i === todayIndex() ? "is-today" : "",
      complete ? "is-complete" : "",
      personal ? "is-personal" : "",
    ].join(" ").trim();
    const label = `${day.name}${i === todayIndex() ? ", hoje" : ""}${personal ? ", personal" : ""}${complete ? ", feito" : ""}`;
    list.append(el("li", {}, el("button", {
      class: cls,
      type: "button",
      "aria-pressed": String(i === selected),
      "aria-label": label,
      onclick: () => selectDay(i),
    }, [el("span", { text: day.short }), el("span", { class: "mark", "aria-hidden": "true" })])));
  });

  const left = $("leftover");
  left.textContent = plan.leftover.length
    ? `Fora desta semana: ${plan.leftover.map((id) => WORKOUTS[id].name).join(", ")}.`
    : "";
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

function summaryFor(i, entry) {
  if (entry.type === "personal") return "Dia de treino com o personal.";
  if (entry.type === "free") return "Nada previsto. Se quiser, uma caminhada leve.";
  const w = WORKOUTS[entry.workout];
  const moved = w.home !== i ? ` Era o treino de ${DAYS[w.home].name.toLowerCase()}.` : "";
  return `${w.name}.${moved}`;
}

function changeControl(i, entry) {
  if (i < todayIndex()) return null;
  const isToday = i === todayIndex();
  const box = el("div", { class: "swap" });

  const apply = (type) => {
    picking = false;
    const before = weekPlan();
    setDayType(i, type);
    const after = weekPlan();
    flash = describeShift(before, after);
    renderSteps();
  };

  if (entry.type === "personal") {
    const extra = overrides()[i] === "personal";
    box.append(el("button", {
      class: "btn btn-quiet",
      type: "button",
      text: extra ? "Desfazer, sem personal neste dia" : (isToday ? "Hoje não teve personal" : "Não vai ter personal neste dia"),
      onclick: () => apply("home"),
    }));
  } else {
    box.append(el("button", {
      class: "btn btn-quiet",
      type: "button",
      text: isToday ? "Treinei com o personal hoje" : "Vou treinar com o personal neste dia",
      onclick: () => apply("personal"),
    }));
  }
  if (entry.type === "home") box.append(...swapControl(i, entry));
  if (flash) box.append(el("p", { class: "flash", role: "status", text: flash }));
  return box;
}

function swapControl(i, entry) {
  if (!picking) {
    return [el("button", {
      class: "btn btn-quiet",
      type: "button",
      text: "Trocar treino",
      onclick: () => {
        picking = true;
        renderSteps();
      },
    })];
  }

  const plan = weekPlan();
  const options = [];
  plan.days.forEach((d, j) => {
    if (d.type === "home" && j !== i && j >= todayIndex()) {
      options.push({ id: d.workout, where: j === todayIndex() ? "Previsto para hoje." : `Previsto para ${DAYS[j].name.toLowerCase()}.` });
    }
  });
  plan.leftover.forEach((id) => options.push({ id, where: "Fora desta semana." }));

  const list = el("div", { class: "picker", role: "group", "aria-label": "Escolha o treino para este dia" }, [
    el("p", { class: "picker-title", text: `Trocar ${WORKOUTS[entry.workout].name} por` }),
  ]);
  if (!options.length) list.append(el("p", { class: "flash", text: "Não sobrou outro treino nesta semana para trocar." }));
  options.forEach((o) => list.append(el("button", {
    class: "pick",
    type: "button",
    onclick: () => {
      const before = weekPlan();
      swapWorkouts(entry.workout, o.id);
      const after = weekPlan();
      picking = false;
      expanded = new Set();
      flash = describeShift(before, after);
      renderSteps();
    },
  }, [el("strong", { text: WORKOUTS[o.id].name }), el("span", { text: `${WORKOUTS[o.id].notice} ${o.where}` })])));
  list.append(el("button", {
    class: "btn btn-quiet",
    type: "button",
    text: "Cancelar",
    onclick: () => {
      picking = false;
      renderSteps();
    },
  }));
  return [list];
}

function renderSteps() {
  stopTimer();
  const plan = weekPlan();
  const entry = plan.days[selected];
  const content = dayContent(entry);
  const done = readDone(selected, content.id);
  const current = content.steps.findIndex((_, i) => !done.includes(i));

  $("day-name").textContent = DAYS[selected].name;
  $("day-summary").textContent = `${summaryFor(selected, entry)} ${done.length} de ${content.steps.length} feitas.`;
  $("progress").style.width = `${(done.length / content.steps.length) * 100}%`;

  const swap = $("swap");
  swap.replaceChildren();
  const control = changeControl(selected, entry);
  if (control) swap.append(control);
  flash = "";

  const list = $("steps");
  list.replaceChildren();
  content.steps.forEach((step, i) => {
    const isDone = done.includes(i);
    const isCurrent = i === current;
    const state = isDone ? "is-done" : isCurrent ? "is-current" : "is-upcoming";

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
        el("ul", { class: "detail" }, step.detail.map(detailItem)),
      ]),
    ];

    if (isCurrent) {
      const actions = el("div", { class: "actions" });
      if (step.timer) actions.append(timerButton(step.timer));
      actions.append(el("button", {
        class: "btn btn-primary",
        type: "button",
        text: "Feito",
        onclick: () => markDone(content.id, i),
      }));
      body.push(actions);
    }
    if (isDone) {
      body.push(el("button", { class: "undo", type: "button", text: "Desfazer", onclick: () => undo(content.id, i) }));
    }

    list.append(el("li", { class: `step ${state}${open ? " is-open" : ""}`, "aria-current": isCurrent ? "step" : null }, body));
  });

  const fin = $("finished");
  fin.replaceChildren();
  if (current === -1) {
    fin.append(el("div", { class: "finished" }, [
      el("h3", { text: `${DAYS[selected].name} concluída.` }),
      el("p", { text: "Tudo feito. Bebe água e descansa." }),
    ]));
  }
  renderDays(plan);
}

function markDone(id, i) {
  const done = readDone(selected, id);
  if (!done.includes(i)) done.push(i);
  writeDone(selected, id, done);
  renderSteps();
  const next = document.querySelector(".step.is-current");
  if (next) next.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
}

function undo(id, i) {
  writeDone(selected, id, readDone(selected, id).filter((x) => x !== i));
  renderSteps();
}

function selectDay(i) {
  selected = i;
  flash = "";
  picking = false;
  expanded = new Set();
  renderSteps();
  const url = new URL(location.href);
  url.searchParams.set("dia", DAYS[i].key);
  history.replaceState(null, "", url);
}

function dayFromUrl() {
  const key = new URLSearchParams(location.search).get("dia");
  const i = DAYS.findIndex((d) => d.key === key);
  return i >= 0 ? i : todayIndex();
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

const currentSchedule = () => ({ week: weekStart(), overrides: overrides(), order: weekOrder() });

async function currentSubscription() {
  if (DEMO || !pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

// Mantém o servidor sabendo quais dias viraram personal, para os lembretes certos.
async function syncSchedule() {
  try {
    const sub = await currentSubscription();
    if (sub) await post({ action: "schedule", endpoint: sub.endpoint, schedule: currentSchedule() });
  } catch (e) {
    console.error(e);
  }
}

async function enableReminders() {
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
    await post({ subscription: sub.toJSON(), schedule: currentSchedule() });
    const t = await post({ action: "test", endpoint: sub.endpoint });
    if (!t.ok) throw new Error("test");
    setStatus("Pronto. Chegou uma notificação de teste agora.");
    renderReminders();
  } catch (e) {
    console.error(e);
    setStatus("Não consegui ativar. Confira a internet e tente de novo.");
  }
}

async function renderReminders() {
  const box = $("rem-body");
  box.replaceChildren();

  if (DEMO) {
    box.append(el("p", { text: "No modo demo os lembretes de verdade ficam de fora. Use Simular notificação, lá em cima." }));
    return;
  }
  if (isIOS() && !isStandalone()) {
    box.append(
      el("p", { text: "Para receber os lembretes às 7h, o app precisa estar na tela de início." }),
      el("ol", {}, [
        el("li", { text: "Toque em Compartilhar no Safari" }),
        el("li", { text: "Escolha Adicionar à Tela de Início" }),
        el("li", { text: "Abra pelo ícone e volte aqui" }),
      ]),
    );
    return;
  }
  if (!pushSupported()) {
    box.append(el("p", { text: "Este navegador não recebe notificações. No iPhone, abra pelo ícone da tela de início." }));
    return;
  }

  const sub = await currentSubscription();
  if (sub && Notification.permission === "granted") {
    post({ subscription: sub.toJSON(), schedule: currentSchedule() }).catch(() => {});
    box.append(
      el("p", { text: "Ativos. Às 7h nos dias de treino em casa, com o treino do dia. Dias de personal ficam sem aviso." }),
      el("button", {
        class: "btn btn-quiet",
        type: "button",
        text: "Enviar notificação de teste",
        onclick: async () => {
          setStatus("Enviando...");
          try {
            const t = await post({ action: "test", endpoint: sub.endpoint });
            setStatus(t.ok ? "Enviada." : "Não consegui enviar. Tente ativar de novo.");
          } catch {
            setStatus("Não consegui enviar. Tente ativar de novo.");
          }
        },
      }),
    );
    return;
  }

  box.append(
    el("p", { text: "Um aviso às 7h nos dias de treino em casa. Tocar no aviso abre o treino do dia." }),
    el("button", { class: "btn btn-primary", type: "button", text: "Ativar lembretes", onclick: enableReminders }),
  );
}

// ---------- painel do modo demo ----------

function renderDemoBar() {
  const bar = $("demo");
  if (!DEMO) {
    bar.hidden = true;
    $("demo-link").hidden = false;
    return;
  }
  $("demo-link").hidden = true;
  bar.hidden = false;
  bar.replaceChildren();

  const exit = new URL(location.href);
  exit.searchParams.delete("demo");
  exit.searchParams.delete("dia");

  const select = el("select", { id: "demo-day", "aria-label": "Simular que hoje é" },
    DAYS.map((d, i) => el("option", { value: String(i), text: d.name, selected: i === todayIndex() ? "selected" : null })));
  select.addEventListener("change", () => {
    write("demo-today", Number(select.value));
    $("demo-notice").replaceChildren();
    selectDay(todayIndex());
  });

  bar.append(
    el("p", { class: "demo-title", text: "Modo demo. Nada aqui mexe nos seus treinos de verdade." }),
    el("label", { class: "demo-row", for: "demo-day" }, [el("span", { text: "Simular que hoje é" }), select]),
    el("div", { class: "demo-actions" }, [
      el("button", { class: "btn btn-quiet", type: "button", text: "Simular notificação das 7h", onclick: simulateNotice }),
      el("button", {
        class: "btn btn-quiet",
        type: "button",
        text: "Zerar demo",
        onclick: () => {
          Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
          $("demo-notice").replaceChildren();
          renderDemoBar();
          selectDay(todayIndex());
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
  const i = todayIndex();
  const entry = weekPlan().days[i];
  if (entry.type !== "home") {
    box.append(el("p", { class: "flash", text: `Hoje às 7h não chega notificação, porque ${DAYS[i].name.toLowerCase()} está como ${entry.type === "personal" ? "dia de personal" : "dia livre"}.` }));
    return;
  }
  box.append(el("button", {
    class: "fake-push",
    type: "button",
    onclick: () => {
      box.replaceChildren();
      selectDay(i);
      $("day-name").scrollIntoView({ block: "start" });
    },
  }, [
    el("img", { src: "icons/icon-192.png", alt: "", width: "38", height: "38" }),
    el("span", {}, [
      el("strong", { text: "the rise of the warrior" }),
      el("span", { text: `${DAYS[i].name}. ${WORKOUTS[entry.workout].notice}` }),
      el("small", { text: "Toque para abrir o treino" }),
    ]),
  ]));
}

// ---------- início ----------

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type === "open-day") {
      const i = DAYS.findIndex((d) => d.key === event.data.dia);
      if (i >= 0) selectDay(i);
    }
  });
}

document.addEventListener("visibilitychange", () => {
  // se o app ficou aberto de um dia para o outro, volta para o dia certo
  if (document.visibilityState === "visible") renderSteps();
});

renderDemoBar();
selected = dayFromUrl();
renderSteps();
renderReminders();
