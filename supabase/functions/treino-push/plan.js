// Lógica da fila de treinos. É o mesmo arquivo no app e no servidor (Supabase),
// para os dois sempre concordarem sobre qual é o treino do dia.
//
// Regras:
// 1. O box é fixo no calendário (quarta e sexta). Ele não anda quando um treino de casa atrasa.
// 2. Os treinos de casa formam uma fila contínua nos outros dias. Cada dia de casa mostra
//    o próximo treino ainda não feito. Se não for feito, aparece de novo no próximo dia de casa.
//
// Estado (guardado no aparelho e enviado ao servidor):
// {
//   start: "AAAA-MM-DD",          primeiro dia
//   swaps: { "k": "A" },          trocas de treino por posição da fila de casa
//   overrides: { "AAAA-MM-DD": "personal" | "skip" },
//                                 personal: treinou no box num dia de casa (o treino de casa passa para o próximo dia de casa)
//                                 skip: não foi ao box num dia de box (o dia vira dia de casa)
//   completed: { "AAAA-MM-DD": k | "box" }   o que foi concluído naquele dia
// }
// O app guarda também box (o que foi treinado no box) e adapt (trocas automáticas).
// O servidor ignora esses dois.

// Semana base por dia da semana (0 = segunda). P = box com o personal. S = força em casa, que
// alterna de estrutura a cada semana (STRENGTH_ROTATION). O resto é treino de casa.
// A semana atual vale a partir de `from`. Antes disso vale a anterior, para o histórico não mudar.
export const TEMPLATES = [
  { from: "2026-12-14", days: ["S", "C", "P", "C", "P", "E", "B"] },
  { from: "0000-01-01", days: ["A", "B", "P", "C", "P", "D", "E"] },
];

// Na troca de semana, o que sobrou da semana antiga sai da fila e a semana nova começa do zero.
export const RESET = "2026-12-14";

// Força em casa, uma estrutura por semana: blocos com descanso, EMOM, AMRAP e escada.
export const STRENGTH_ROTATION = ["F", "G", "H", "I"];

// Treinos de casa com data marcada. Ocupam a posição da fila prevista para aquela data.
export const FIXED = {
  "2026-12-11": "T1",
};

export const META = {
  A: { name: "Força pernas e glúteo", kind: "forca", notice: "Em casa. Força, pernas, glúteo e prancha." },
  B: { name: "Corrida intervalada", kind: "cardio", notice: "Em casa. Cardio, corrida intervalada." },
  C: { name: "Caminhada forte", kind: "cardio", notice: "Em casa. Cardio, 40 minutos de caminhada forte." },
  D: { name: "Força pernas e braços", kind: "forca", notice: "Em casa. Força, pernas, braços e prancha lateral." },
  E: { name: "Caminhada longa", kind: "cardio", notice: "Em casa. Cardio, 45 minutos de caminhada." },
  F: { name: "Força corpo todo", kind: "forca", notice: "Em casa. Força corpo todo, 30 minutos." },
  G: { name: "EMOM corpo todo", kind: "forca", notice: "Em casa. Força, EMOM de 16 minutos." },
  H: { name: "AMRAP corpo todo", kind: "forca", notice: "Em casa. Força, dois AMRAPs." },
  I: { name: "Escada corpo todo", kind: "forca", notice: "Em casa. Força, escada de repetições." },
  T1: { name: "Glúteo, isometria e mini workout", kind: "forca", notice: "Em casa. Força, glúteo, isometria e mini workout." },
};

export const DAY_NAMES = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
export const DAY_KEYS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];

export function addDays(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function weekdayOf(iso) {
  return (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;
}

const templateFor = (iso) => TEMPLATES.find((t) => iso >= t.from).days;

// Dia de box pelo calendário (sem contar as mudanças que a pessoa marcou).
export function isBoxPlanned(iso) {
  return !FIXED[iso] && templateFor(iso)[weekdayOf(iso)] === "P";
}

// Datas previstas de cada posição da fila de casa, a partir de start.
const slotCache = new Map();
function slotDate(start, k) {
  let list = slotCache.get(start);
  if (!list) slotCache.set(start, (list = []));
  let d = list.length ? addDays(list[list.length - 1], 1) : start;
  while (list.length <= k) {
    if (!isBoxPlanned(d)) list.push(d);
    d = addDays(d, 1);
  }
  return list[k];
}

function firstSlotFrom(start, iso) {
  let k = 0;
  while (slotDate(start, k) < iso) k++;
  return k;
}

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

function planFor(iso) {
  const id = templateFor(iso)[weekdayOf(iso)];
  if (id !== "S") return id;
  const week = Math.floor(daysBetween(RESET, iso) / 7);
  return STRENGTH_ROTATION[((week % STRENGTH_ROTATION.length) + STRENGTH_ROTATION.length) % STRENGTH_ROTATION.length];
}

// Treino de casa na posição k da fila.
export function itemAt(state, k) {
  const planned = slotDate(state.start, k);
  const id = (state.swaps && state.swaps[k]) || FIXED[planned] || planFor(planned);
  return { k, id, planned };
}

const kindOf = (id) => (META[id] ? META[id].kind : "forca");

// Percorre os dias de state.start até `until` e diz o que cai em cada um.
// Dia de box: { box: true }. Dia de casa: { item } com um treino da fila.
//
// A fila de casa é uma lista de posições (k). Normalmente cada dia pega a primeira posição ainda
// não usada. Dias passados: a posição só é usada se o dia foi concluído (completed guarda qual).
// Hoje e futuro: projeção, supondo que cada treino será feito no dia em que aparece.
//
// Duas regras podem fazer o dia pegar uma posição mais à frente, de outro tipo. A primeira posição
// livre continua esperando o próximo dia:
// - Colado no box (item.prebox): o box conta como dia forte. Na véspera de um box, ou no dia
//   seguinte a um box feito, um treino de força dá lugar ao próximo treino leve da fila.
// - Descansado (item.rested): se os dois dias de casa anteriores a hoje ficaram sem treino e o
//   de hoje seria leve, entra o próximo treino de força.
export function walk(state, today, until) {
  const days = [];
  const overrides = state.overrides || {};
  const completed = state.completed || {};
  const isBox = (d) => overrides[d] === "personal" || (overrides[d] !== "skip" && isBoxPlanned(d));
  const used = new Set();
  const free = (k) => {
    while (used.has(k)) k++;
    return k;
  };
  let q = 0;
  for (let d = state.start; d <= until; d = addDays(d, 1)) {
    if (d === RESET && state.start < RESET) {
      const first = firstSlotFrom(state.start, RESET);
      for (let k = 0; k < first; k++) used.add(k);
    }
    q = free(q);
    const when = d < today ? "past" : d === today ? "today" : "future";
    if (isBox(d)) {
      days.push({ date: d, when, box: true, item: null, done: completed[d] === "box" || completed[d] === "extra" });
      continue;
    }

    if (when === "past") {
      const c = completed[d];
      if (Number.isInteger(c) && c >= q && !used.has(c)) {
        used.add(c);
        days.push({ date: d, when, box: false, item: itemAt(state, c), done: true });
      } else {
        days.push({ date: d, when, box: false, item: itemAt(state, q), done: false });
      }
      continue;
    }

    let item = itemAt(state, q);
    const last = days[days.length - 1];
    const afterBox = Boolean(last && last.box && (last.when !== "past" || last.done));
    const [a, b] = days.slice(-2);
    const rested = when === "today" && a && b && !a.box && !b.box && !a.done && !b.done
      && kindOf(item.id) === "cardio" && !isBox(addDays(d, 1));
    const prebox = kindOf(item.id) === "forca" && (isBox(addDays(d, 1)) || afterBox);
    if (rested || prebox) {
      const want = rested ? "forca" : "cardio";
      for (let j = q + 1; j <= q + 10; j++) {
        if (used.has(j)) continue;
        const other = itemAt(state, j);
        if (kindOf(other.id) === want) {
          item = { ...other, [rested ? "rested" : "prebox"]: { from: item.id, after: afterBox } };
          break;
        }
      }
    }
    used.add(item.k);
    days.push({ date: d, when, box: false, item, done: completed[d] === item.k });
  }
  return days;
}

// Texto do lembrete do dia, ou null quando não deve avisar (dia de box).
export function noticeFor(state, today) {
  const entry = walk(state, today, today).find((e) => e.date === today);
  if (!entry || entry.box) return null;
  const text = META[entry.item.id] && META[entry.item.id].notice;
  if (!text) return null;
  return `${DAY_NAMES[weekdayOf(today)]}. ${text}`;
}

// Texto do aviso das 18h, ou null quando o treino do dia já foi marcado como feito.
export function eveningNoticeFor(state, today) {
  const entry = walk(state, today, today).find((e) => e.date === today);
  if (!entry || entry.done) return null;
  if (entry.box) return "Foi ao box hoje? Marque no app o que vocês treinaram.";
  const meta = META[entry.item.id];
  if (!meta) return null;
  return `O treino de hoje ainda não foi marcado como feito. ${meta.name}.`;
}
