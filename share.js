// PDF do treino para mandar ao personal. Usa jsPDF e a fonte Anybody, as duas guardadas em vendor/.
// Carrega tudo antes do toque (load), para o PDF sair na hora e o iPhone aceitar abrir o compartilhamento.

const C = {
  night: "#1E2338",
  dusk: "#262C4A",
  line: "#394066",
  bone: "#EFEBE2",
  mist: "#A7ABC4",
  sun: "#F4A940",
};

const FONTS = {
  Regular: "vendor/Anybody-Regular.ttf",
  Bold: "vendor/Anybody-Bold.ttf",
  Display: "vendor/Anybody-Display.ttf",
};

let fonts = null;
let loading = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.jspdf) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("jspdf"));
    document.head.append(s);
  });
}

async function toBase64(url) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function load() {
  if (!loading) {
    loading = (async () => {
      await loadScript("vendor/jspdf.umd.min.js");
      const entries = await Promise.all(Object.entries(FONTS).map(async ([k, url]) => [k, await toBase64(url)]));
      fonts = Object.fromEntries(entries);
    })().catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

export const isReady = () => Boolean(fonts && window.jspdf);

const W = 400; // largura da página em pontos, pensada para ler no celular
const M = 28; // margem
const PAD = 18; // respiro dentro do cartão

function newDoc(height) {
  const doc = new window.jspdf.jsPDF({ unit: "pt", format: [W, height], compress: true });
  for (const [k, b64] of Object.entries(fonts)) {
    doc.addFileToVFS(`Anybody-${k}.ttf`, b64);
    doc.addFont(`Anybody-${k}.ttf`, `Anybody${k}`, "normal");
  }
  return doc;
}

// Desenha a página e devolve onde terminou. Na primeira passada (draw = false) só mede.
function layout(doc, data, draw, card) {
  const text = (str, x, y, font, size, color, opts = {}) => {
    doc.setFont(`Anybody${font}`, "normal");
    doc.setFontSize(size);
    doc.setTextColor(color);
    const lines = doc.splitTextToSize(str, opts.width || W - 2 * M);
    const lh = size * (opts.lh || 1.3);
    if (draw) lines.forEach((l, i) => doc.text(l, x, y + i * lh, { baseline: "top" }));
    return y + lines.length * lh;
  };
  const rule = (y, x1 = M + PAD, x2 = W - M - PAD) => {
    if (!draw) return;
    doc.setDrawColor(C.line);
    doc.setLineWidth(1);
    doc.line(x1, y, x2, y);
  };

  if (draw) {
    doc.setFillColor(C.night);
    doc.rect(0, 0, W, doc.internal.pageSize.getHeight(), "F");
  }

  let y = M;
  y = text("the rise of the warrior", M, y, "Regular", 9.5, C.mist);
  y += 14;
  y = text(data.dayLabel, M, y, "Display", 30, C.bone, { lh: 1.05 });
  y += 16;

  // cartão do treino
  const cardTop = y;
  if (draw && card) {
    doc.setFillColor(C.dusk);
    doc.setDrawColor(C.line);
    doc.setLineWidth(1);
    doc.roundedRect(M, cardTop, W - 2 * M, card.bottom - cardTop, 12, 12, "FD");
  }
  const inner = W - 2 * M - 2 * PAD;
  const x = M + PAD;
  y += PAD;
  y = text(data.name, x, y, "Bold", 18, C.bone, { width: inner, lh: 1.2 });
  y += 3;
  y = text(data.meta, x, y, "Regular", 11, C.mist, { width: inner });

  data.steps.forEach((step, i) => {
    y += 12;
    rule(y);
    y += 12;
    const numW = 22;
    text(String(i + 1), x, y, "Bold", 15, C.sun);
    let sy = text(step.title, x + numW, y + 1, "Bold", 13, C.bone, { width: inner - numW });
    if (step.time) sy = text(`cerca de ${step.time}`, x + numW, sy + 1, "Regular", 10.5, C.sun, { width: inner - numW });
    sy += 4;
    step.detail.forEach((line) => {
      sy = text(line, x + numW, sy + 2, "Regular", 11, C.bone, { width: inner - numW, lh: 1.32 });
    });
    y = sy;
  });
  y += PAD;
  const cardBottom = y;
  y += 22;

  // contexto da semana, para o personal julgar o treino
  if (data.context.length) {
    y = text("Contexto", M, y, "Bold", 13, C.bone);
    y += 4;
    data.context.forEach((line) => {
      y = text(line, M, y + 2, "Regular", 11, C.mist);
    });
    y += 18;
  }

  y = text("A semana", M, y, "Bold", 13, C.bone);
  y += 6;
  data.week.forEach((d) => {
    const color = d.current ? C.sun : d.box ? C.bone : C.mist;
    const font = d.current ? "Bold" : "Regular";
    text(d.label, M, y, font, 11, color, { width: 84 });
    y = text(d.name, M + 84, y, font, 11, color, { width: W - 2 * M - 84 });
    y += 3;
  });

  y += 20;
  rule(y, M, W - M);
  y += 10;
  y = text(data.footer, M, y, "Regular", 9, C.mist);
  return { cardTop, bottom: cardBottom, end: y + M };
}

// data: { dayLabel, name, meta, steps: [{ title, time, detail: [texto] }], context: [texto],
//         week: [{ label, name, box, current }], footer }
export function buildPdf(data) {
  const probe = newDoc(4000);
  const m = layout(probe, data, false);
  const doc = newDoc(Math.ceil(m.end));
  layout(doc, data, true, m);
  doc.setProperties({ title: `${data.name}, ${data.dayLabel}`, creator: "the rise of the warrior" });
  return doc.output("blob");
}
