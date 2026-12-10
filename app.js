"use strict";

const SUBSCRIBE_URL = "https://wjnmqiuozgxlkrccfumq.supabase.co/functions/v1/treino-subscribe";

const REST = { label: "Descanso de 1 minuto", seconds: 60 };

// Linha com vídeo de exemplo: v("texto", "busca no YouTube")
const v = (text, q) => ({ text, q });

const WARMUP = { title: "Aquecimento", detail: [
  "5 minutos, alternando os dois",
  v("Marcha no lugar", "marcha estacionária exercício iniciante"),
  v("Polichinelo leve", "polichinelo como fazer iniciante"),
] };
const INTERVALS = {
  title: "Corrida intervalada",
  detail: [
    "3 vezes, corre 1 minuto e caminha 3",
    "2 vezes, corre 1 minuto e caminha 2",
    "2 vezes, corre 1 minuto e caminha 1",
    v("Corrida num ritmo que você aguenta por 1 minuto", "corrida intervalada com caminhada iniciante"),
  ],
};
const ARMS = {
  title: "Braços",
  detail: [
    "3 rounds",
    v("10 flexões com as mãos no sofá", "flexão inclinada no sofá iniciante"),
    v("10 mergulhos de tríceps no sofá", "mergulho de tríceps no sofá iniciante"),
  ],
  timer: REST,
};
const PERSONAL_DAY = [
  { title: "Treino com o personal", detail: ["Segue o que ele passar"] },
  { title: "Caminhada leve", detail: ["20 a 30 minutos, se sobrar energia"] },
];

const DAYS = [
  { key: "seg", name: "Segunda", short: "seg", summary: "Pernas, abdômen, corrida intervalada e braços.", steps: [
    WARMUP,
    { title: "Pernas e panturrilha", detail: [
      "4 rounds",
      v("20 agachamentos levantando do sofá", "agachamento sentar e levantar do sofá iniciante"),
      v("20 plank up and down", "prancha sobe e desce plank up and down iniciante"),
      v("20 subidas na ponta do pé", "elevação de panturrilha em pé iniciante"),
    ], timer: REST },
    { title: "Abdominal", detail: [
      v("60 abdominais sit-up com travesseiro na lombar, no seu ritmo", "abdominal sit up como fazer iniciante"),
    ] },
    INTERVALS,
    ARMS,
  ] },
  { key: "ter", name: "Terça", short: "ter", summary: "Glúteo, prancha, caminhada forte e costas.", steps: [
    WARMUP,
    { title: "Glúteo e abdômen", detail: [
      "4 rounds",
      v("20 heel touch", "abdominal heel touch toque no calcanhar iniciante"),
      v("10 elevações pélvicas", "elevação pélvica no chão iniciante"),
    ], timer: REST },
    { title: "Prancha", detail: [
      v("2 minutos no total, pode dividir em partes", "prancha abdominal como fazer iniciante"),
    ] },
    { title: "Caminhada forte", detail: [
      v("30 a 35 minutos, quase um trote", "caminhada rápida técnica iniciante"),
      "Pequenas pausas de caminhada leve quando precisar",
    ] },
    { title: "Costas", detail: [
      "3 rounds",
      v("12 superman", "exercício superman lombar iniciante"),
      v("10 perdigueiros para cada lado", "exercício perdigueiro bird dog iniciante"),
    ], timer: REST },
  ] },
  { key: "qua", name: "Quarta", short: "qua", summary: "Dia de treino com o personal.", steps: PERSONAL_DAY },
  { key: "qui", name: "Quinta", short: "qui", summary: "Glúteo, isometria, mini workout, corrida e braços.", steps: [
    WARMUP,
    { title: "Glúteo e panturrilha", detail: [
      "4 rounds, alternando os dois",
      v("8 elevações pélvicas com uma perna no sofá, para cada perna", "elevação pélvica unilateral no sofá iniciante"),
      v("40 panturrilhas em pé", "elevação de panturrilha em pé iniciante"),
    ], timer: REST },
    { title: "Isometria", detail: [
      v("20 segundos de prancha lateral para cada lado", "prancha lateral com cotovelo iniciante"),
      v("3 vezes 20 segundos de agachamento parado, bem fundo", "agachamento isométrico squat hold iniciante"),
    ] },
    { title: "Mini workout", detail: [
      "6 minutos sem parar, repetindo",
      v("20 polichinelos", "polichinelo como fazer iniciante"),
      v("10 passadas para trás", "afundo reverso passada para trás iniciante"),
      v("10 abdominais", "abdominal simples como fazer iniciante"),
    ], timer: { label: "Cronômetro de 6 minutos", seconds: 360 } },
    INTERVALS,
    ARMS,
  ] },
  { key: "sex", name: "Sexta", short: "sex", summary: "Dia de treino com o personal.", steps: PERSONAL_DAY },
  { key: "sab", name: "Sábado", short: "sáb", summary: "Força, caminhada forte e core.", steps: [
    WARMUP,
    { title: "Força", detail: [
      "2 rounds",
      v("30 sentar e levantar da cadeira", "sentar e levantar da cadeira exercício iniciante"),
      v("20 abdominais sit-up", "abdominal sit up como fazer iniciante"),
      v("20 subidas no sofá", "subida no banco step up iniciante"),
    ], timer: REST },
    { title: "Caminhada forte", detail: [
      v("35 minutos, quase um trote", "caminhada rápida técnica iniciante"),
    ] },
    { title: "Core no Fitness+", detail: ["Um treino de Core de 10 a 20 minutos"] },
  ] },
  { key: "dom", name: "Domingo", short: "dom", summary: "Recuperação ativa. Leve de propósito.", steps: [
    { title: "Caminhada leve", detail: ["45 a 60 minutos"] },
    { title: "Yoga ou Pilates no Fitness+", detail: ["20 a 30 minutos"] },
  ] },
];

// ---------- datas e progresso ----------

function todayIndex() {
  // getDay: 0 = domingo. A lista começa na segunda.
  return (new Date().getDay() + 6) % 7;
}

function dateOfWeekday(index) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - todayIndex() + index);
  return d.toISOString().slice(0, 10);
}

function storeKey(index) {
  return `warrior:done:${DAYS[index].key}:${dateOfWeekday(index)}`;
}

function readDone(index) {
  try {
    return JSON.parse(localStorage.getItem(storeKey(index)) || "[]");
  } catch {
    return [];
  }
}

function writeDone(index, done) {
  try {
    localStorage.setItem(storeKey(index), JSON.stringify(done));
  } catch { /* armazenamento indisponível */ }
}

// ---------- tela ----------

let selected = todayIndex();
let timer = null;

const $ = (id) => document.getElementById(id);

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

function renderDays() {
  const list = $("days");
  list.replaceChildren();
  DAYS.forEach((day, i) => {
    const complete = readDone(i).length === day.steps.length;
    const cls = [i === todayIndex() ? "is-today" : "", complete ? "is-complete" : ""].join(" ").trim();
    const label = `${day.name}${i === todayIndex() ? ", hoje" : ""}${complete ? ", feito" : ""}`;
    list.append(el("li", {}, el("button", {
      class: cls,
      "aria-pressed": String(i === selected),
      "aria-label": label,
      onclick: () => selectDay(i),
    }, [el("span", { text: day.short }), el("span", { class: "mark", "aria-hidden": "true" })])));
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
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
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

const YT = "https://www.youtube.com/results?search_query=";

function detailItem(d) {
  if (typeof d === "string") return el("li", { text: d });
  return el("li", {}, [
    el("span", { text: d.text }),
    el("a", {
      class: "video",
      href: YT + encodeURIComponent(d.q),
      target: "_blank",
      rel: "noopener",
      "aria-label": `Ver vídeo de ${d.text} no YouTube`,
      text: "ver vídeo",
    }),
  ]);
}

function renderSteps() {
  stopTimer();
  const day = DAYS[selected];
  const done = readDone(selected);
  const current = day.steps.findIndex((_, i) => !done.includes(i));

  $("day-name").textContent = day.name;
  $("day-summary").textContent = `${day.summary} ${done.length} de ${day.steps.length} feitas.`;
  $("progress").style.width = `${(done.length / day.steps.length) * 100}%`;

  const list = $("steps");
  list.replaceChildren();
  day.steps.forEach((step, i) => {
    const isDone = done.includes(i);
    const isCurrent = i === current;
    const state = isDone ? "is-done" : isCurrent ? "is-current" : "is-upcoming";

    const body = [
      el("span", { class: "n", text: String(i + 1), "aria-hidden": "true" }),
      el("div", {}, [
        el("h3", { text: step.title }),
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
        onclick: () => markDone(i),
      }));
      body.push(actions);
    }
    if (isDone) {
      body.push(el("button", { class: "undo", type: "button", text: "Desfazer", onclick: () => undo(i) }));
    }

    list.append(el("li", { class: `step ${state}`, "aria-current": isCurrent ? "step" : null }, body));
  });

  const fin = $("finished");
  fin.replaceChildren();
  if (current === -1) {
    fin.append(el("div", { class: "finished" }, [
      el("h3", { text: `${day.name} concluída.` }),
      el("p", { text: "Tudo feito. Bebe água e descansa." }),
    ]));
  }
  renderDays();
}

function markDone(i) {
  const done = readDone(selected);
  if (!done.includes(i)) done.push(i);
  writeDone(selected, done);
  renderSteps();
  const next = document.querySelector(".step.is-current");
  if (next) next.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
}

function undo(i) {
  writeDone(selected, readDone(selected).filter((x) => x !== i));
  renderSteps();
}

function selectDay(i) {
  selected = i;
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

async function saveSubscription(sub) {
  const res = await fetch(SUBSCRIBE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subscription: sub.toJSON() }),
  });
  if (!res.ok) throw new Error(`save ${res.status}`);
}

async function sendTest(sub) {
  const res = await fetch(SUBSCRIBE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "test", endpoint: sub.endpoint }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(`test ${res.status}`);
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
    const keyRes = await fetch(SUBSCRIBE_URL);
    const { publicKey } = await keyRes.json();
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(publicKey) });
    await saveSubscription(sub);
    await sendTest(sub);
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

  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();

  if (sub && Notification.permission === "granted") {
    saveSubscription(sub).catch(() => {}); // mantém a inscrição atualizada no servidor
    box.append(
      el("p", { text: "Ativos. Às 7h de segunda, terça, quinta, sábado e domingo, com o treino do dia." }),
      el("button", {
        class: "btn btn-quiet",
        type: "button",
        text: "Enviar notificação de teste",
        onclick: async () => {
          setStatus("Enviando...");
          try {
            await sendTest(sub);
            setStatus("Enviada.");
          } catch {
            setStatus("Não consegui enviar. Tente ativar de novo.");
          }
        },
      }),
    );
    return;
  }

  box.append(
    el("p", { text: "Um aviso às 7h de segunda, terça, quinta, sábado e domingo. Tocar no aviso abre o treino do dia." }),
    el("button", { class: "btn btn-primary", type: "button", text: "Ativar lembretes", onclick: enableReminders }),
  );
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

selected = dayFromUrl();
renderSteps();
renderReminders();
