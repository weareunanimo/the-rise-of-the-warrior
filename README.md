# the rise of the warrior

PWA pessoal de treino. Mostra o treino do dia, etapa por etapa, com check em cada uma.

- Publicado no GitHub Pages, na raiz deste repositório.
- Cada treino de casa é só força/core/HIIT ou só caminhada/corrida, de 30 a 45 minutos.
- Os treinos formam uma fila contínua (lógica em `plan.js`, o mesmo arquivo no app e na função `treino-push`). Cada dia mostra o próximo treino não feito; se não for feito, ele aparece no dia seguinte e tudo anda um dia. Ordem base por dia da semana em `TEMPLATE`, com personal na quarta e na sexta.
- Treinei com o personal num dia de treino de casa puxa o próximo personal da fila para aquele dia. Trocar treino troca, com um toque, pelo próximo treino de casa do tipo oposto.
- Só existem dois tipos de treino: em casa ou no box (P, com o personal, sem lembrete). Os PDFs que o personal escreve são treinos de casa: passos em `WORKOUTS` (app.js, ids T1, T2...), resumo em `META` e data em `FIXED` (plan.js).
- Lembretes por Web Push no horário escolhido no ícone de calendário do topo (padrão 7h, horário de Brasília). O pg_cron chama `treino-push` a cada 15 minutos e cada aparelho recebe um aviso por dia. O app manda a fila e o que foi feito ao servidor, que calcula o treino do dia com o mesmo `plan.js`. Personal presencial sem PDF não gera aviso.
- Demonstração para mostrar o app em `?demo=coach`, já com 5 dias de uso de exemplo contados a partir do dia em que é aberta (guardada separada de tudo).
- Modo demo só pelo endereço `?demo=1`, com botões para avançar e voltar o dia e notificação simulada, guardado separado dos treinos de verdade.
- Servidor no Supabase (projeto diario-de-humor), tabelas `treino_push_subscriptions` e `treino_config`, funções `treino-subscribe` e `treino-push`, agendamento `treino-push-7h` no pg_cron.
- O código das funções fica em `supabase/functions`. O módulo `_shared/webpush.ts` é copiado para dentro de cada função no deploy.
- Para mudar os treinos, edite `WORKOUTS` em `app.js` e `META` em `plan.js`. Depois de mudar `plan.js`, publique de novo a função `treino-push` com a cópia nova do arquivo.

- A cada publicação, aumente o número em `CACHE` (sw.js) e o `?v=` de `app.js` (index.html) e de `plan.js` (app.js), para o iPhone não usar a versão antiga.
