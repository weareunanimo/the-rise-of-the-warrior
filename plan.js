// Lógica da fila de treinos. É o mesmo arquivo no app e no servidor (Supabase),
// para os dois sempre concordarem sobre qual é o treino do dia.
//
// Regra: os treinos formam uma fila contínua. Cada dia mostra o próximo treino ainda não feito.
// Se o treino do dia não for feito, ele aparece de novo no dia seguinte e tudo depois anda um dia.
//
// Estado (guardado no aparelho e enviado ao servidor):
// {
//   start: "AAAA-MM-DD",          primeiro dia da fila
//   swaps: { "k": "A" },          trocas de treino por posição da fila (A a E ou T1, T2...)
//   overrides: { "AAAA-MM-DD": "personal" | "skip" },
//                                 personal: treinou com o personal neste dia (o treino previsto passa para o dia seguinte)
//                                 skip: não teve o personal previsto, a fila pula o personal
//   completed: { "AAAA-MM-DD": k } posição da fila concluída naquele dia
// }

// Ordem base por dia da semana (0 = segunda). P = treino com o personal, no box. O resto é treino de casa.
export const TEMPLATE = ["A", "B", "P", "C", "P", "D", "E"];

// Treinos de casa com data marcada.
// Ocupam a posição da fila prevista para aquela data, no lugar do treino da ordem base.
export const FIXED = {
  "2026-12-11": "T1",
};

export const META = {
  A: { name: "Força pernas e glúteo", kind: "forca", notice: "Em casa. Força, pernas, glúteo e prancha." },
  B: { name: "Corrida intervalada", kind: "cardio", notice: "Em casa. Cardio, corrida intervalada." },
  C: { name: "Caminhada forte", kind: "cardio", notice: "Em casa. Cardio, 40 minutos de caminhada forte." },
  D: { name: "Força pernas e braços", kind: "forca", notice: "Em casa. Força, pernas, braços e prancha lateral." },
  E: { name: "Caminhada longa", kind: "cardio", notice: "Em casa. Cardio, 45 minutos de caminhada." },
  T1: { name: "Glúteo, isometria e mini workout", kind: "forca", notice: "Em casa. Força, glúteo, isometria e mini workout." },
  P: { name: "Treino no box", kind: "personal", notice: null },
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

export function itemAt(state, k) {
  const planned = addDays(state.start, k);
  const id = (state.swaps && state.swaps[k]) || FIXED[planned] || TEMPLATE[weekdayOf(planned)];
  return { k, id, planned };
}

// Percorre os dias de state.start até `until` e diz o que cai em cada um.
// Dias passados: o treino só sai da fila se foi concluído. Hoje e futuro: projeção,
// supondo que cada treino será feito no dia em que aparece.
// Personal num dia de treino de casa: puxa o próximo personal da fila para este dia
// (até 7 posições à frente) e o treino de casa passa para o dia seguinte.
// Se não houver personal à frente, vira um personal extra.
export function walk(state, today, until) {
  const days = [];
  const overrides = state.overrides || {};
  const completed = state.completed || {};
  const taken = new Set(); // posições feitas fora de ordem
  let q = 0;
  const advance = () => {
    while (taken.has(q)) q++;
  };
  for (let d = state.start; d <= until; d = addDays(d, 1)) {
    advance();
    const ov = overrides[d];
    if (ov === "skip" && itemAt(state, q).id === "P") {
      q++;
      advance();
    }
    let item = itemAt(state, q);
    let pulled = null;
    let extra = false;
    if (ov === "personal" && item.id !== "P") {
      for (let t = q + 1; t <= q + 7; t++) {
        if (!taken.has(t) && itemAt(state, t).id === "P") {
          pulled = t;
          break;
        }
      }
      if (pulled === null) extra = true;
      else item = itemAt(state, pulled);
    }
    const when = d < today ? "past" : d === today ? "today" : "future";
    const entry = { date: d, when, extra, item: extra ? null : item, done: false };
    if (extra) {
      entry.done = completed[d] === "extra";
    } else if (pulled !== null) {
      entry.done = completed[d] === pulled;
      if (when !== "past" || entry.done) taken.add(pulled);
    } else {
      entry.done = completed[d] === q;
      if (when !== "past" || entry.done) q++;
    }
    days.push(entry);
  }
  return days;
}

// Texto do lembrete das 7h para o dia, ou null quando não deve avisar
// (dia de personal no box).
export function noticeFor(state, today) {
  const entry = walk(state, today, today).find((e) => e.date === today);
  if (!entry || entry.extra) return null;
  const { id, planned } = entry.item;
  const text = META[id] && META[id].notice;
  if (!text) return null;
  const rolled = planned < today ? " Ficou de um dia anterior." : "";
  return `${DAY_NAMES[weekdayOf(today)]}. ${text}${rolled}`;
}
