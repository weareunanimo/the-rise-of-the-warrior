# the rise of the warrior

PWA pessoal de treino. Mostra o treino do dia, etapa por etapa, com check em cada uma.

- Publicado no GitHub Pages, na raiz deste repositório.
- Cada treino de casa é só força/core/HIIT ou só caminhada/corrida, de 30 a 45 minutos.
- O box é fixo no calendário (quarta e sexta, em `TEMPLATES` no `plan.js`, o mesmo arquivo no app e na função `treino-push`). Os treinos de casa formam uma fila contínua nos outros dias: se um não for feito, aparece no próximo dia de casa. Em `RESET` o que sobrou da semana antiga saiu da fila.
- Treinei no box num dia de casa vira dia de box e o treino de casa anda. Não fui ao box vira dia de casa. Trocar treino (só no dia de hoje) passa para a próxima variação da mesma categoria. No box, a pessoa marca o que treinou (`BOX_TAGS`), que vai no PDF para o personal.
- O ícone de compartilhar no topo do treino gera um PDF (`share.js`, jsPDF e a fonte Anybody em `vendor/`) com o treino, o contexto do box e a semana, para mandar ao personal.
- Só existem dois tipos de treino: em casa ou no box (P, com o personal, sem lembrete). Os PDFs que o personal escreve são treinos de casa: passos em `WORKOUTS` (app.js, ids T1, T2...), resumo em `META` e data em `FIXED` (plan.js).
- Lembretes por Web Push no horário escolhido no ícone de calendário do topo (padrão 7h, horário de Brasília). O pg_cron chama `treino-push` a cada 15 minutos e cada aparelho recebe um aviso por dia. O app manda a fila e o que foi feito ao servidor, que calcula o treino do dia com o mesmo `plan.js`. Personal presencial sem PDF não gera aviso.
- Demonstração para mostrar o app em `?demo=coach`, já com 5 dias de uso de exemplo contados a partir do dia em que é aberta (guardada separada de tudo).
- Modo demo só pelo endereço `?demo=1`, com botões para avançar e voltar o dia e notificação simulada, guardado separado dos treinos de verdade.
- Servidor no Supabase (projeto diario-de-humor), tabelas `treino_push_subscriptions` e `treino_config`, funções `treino-subscribe` e `treino-push`, agendamento `treino-push-7h` no pg_cron.
- O código das funções fica em `supabase/functions`. O módulo `_shared/webpush.ts` é copiado para dentro de cada função no deploy.
- Para mudar os treinos, edite `WORKOUTS` em `app.js` e `META` em `plan.js`. Depois de mudar `plan.js`, publique de novo a função `treino-push` com a cópia nova do arquivo.

- A cada publicação, aumente o número em `CACHE` (sw.js) e o `?v=` de `app.js` (index.html) e de `plan.js` (app.js), para o iPhone não usar a versão antiga.
- Força em casa alterna de estrutura a cada semana (`STRENGTH_ROTATION` no `plan.js`): F blocos com descanso, G EMOM, H AMRAP, I escada. Timers com `every` bipam a cada intervalo.
- Regras da fila (`walk`): o box conta como dia forte, então na véspera e no dia seguinte a um box a força dá lugar ao próximo leve da fila. Descansado: dois dias de casa sem treino antes de hoje e hoje seria leve, entra força. Cada dia guarda em `completed` a posição que foi feita, então a força adiada continua esperando na fila.
- Lembrete das 18h só para quem escolheu horário antes das 18h e não marcou o treino do dia.
- Tocar no nome do app no topo volta para o dia de hoje.
