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
//   completed: { "AAAA-MM-DD": k | "box" }   posição da fila (ou o box) concluída naquele dia
// }
// O app guarda também box (o que foi treinado no box), que o servidor ignora.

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

// title é o título da notificação do dia. Caminhada e corrida são sempre na rua.
export const META = {
  A: { name: "Força pernas e glúteo", kind: "forca", title: "Dia de força em casa" },
  B: { name: "Corrida intervalada", kind: "cardio", title: "Dia de corrida intervalada" },
  C: { name: "Caminhada forte", kind: "cardio", title: "Dia de caminhada forte" },
  D: { name: "Força pernas e braços", kind: "forca", title: "Dia de força em casa" },
  E: { name: "Caminhada longa", kind: "cardio", title: "Dia de caminhada longa" },
  F: { name: "Força corpo todo", kind: "forca", title: "Dia de força em casa" },
  G: { name: "EMOM corpo todo", kind: "forca", title: "Dia de EMOM em casa" },
  H: { name: "AMRAP corpo todo", kind: "forca", title: "Dia de AMRAP em casa" },
  I: { name: "Escada corpo todo", kind: "forca", title: "Dia de escada em casa" },
  T1: { name: "Glúteo, isometria e mini workout", kind: "forca", title: "Dia de força em casa" },
};

// Uma frase sorteada vai no corpo de cada notificação.
export const PHRASES = [
  "Feito é melhor que perfeito.",
  "Um dia de cada vez.",
  "Constância vence intensidade.",
  "Começa pelos primeiros 5 minutos.",
  "Ninguém se arrepende de ter treinado.",
  "Pequeno hoje, grande daqui a um mês.",
  "Quem aparece todo dia chega.",
  "Bota o tênis. O resto vem.",
  "Hoje conta.",
  "Vai no seu ritmo, mas vai.",
  "Cada passo soma.",
  "Respira fundo e começa.",
  "Melhor meia sessão do que nenhuma.",
  "O guerreiro acorda e vai.",
  "Força não se ganha sentado.",
  "Seu eu de março agradece.",
  "Não precisa de vontade, só de começar.",
  "Mais um tijolo na parede.",
  "Devagar também é para a frente.",
  "Disciplina é lembrar o que você quer.",
];
const phrase = () => PHRASES[Math.floor(Math.random() * PHRASES.length)];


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

// Notificação do horário escolhido: { title, body }, ou null em dia de box (não avisa).
export function noticeFor(state, today) {
  const entry = walk(state, today, today).find((e) => e.date === today);
  if (!entry || entry.box) return null;
  const meta = META[entry.item.id];
  if (!meta) return null;
  return { title: meta.title, body: phrase() };
}

// Notificação das 18h: { title, body }, ou null quando o treino do dia já foi marcado como feito.
export function eveningNoticeFor(state, today) {
  const entry = walk(state, today, today).find((e) => e.date === today);
  if (!entry || entry.done) return null;
  if (entry.box) return { title: "Foi ao box hoje?", body: "Marque no app o que vocês treinaram." };
  const meta = META[entry.item.id];
  if (!meta) return null;
  return { title: `Hoje ainda tem ${meta.name.toLowerCase()}`, body: phrase() };
}
