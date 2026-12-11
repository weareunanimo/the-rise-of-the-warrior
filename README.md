# the rise of the warrior

PWA pessoal de treino. Mostra o treino do dia, etapa por etapa, com check em cada uma.

- Publicado no GitHub Pages, na raiz deste repositório.
- Cada treino de casa é só força/core/HIIT ou só caminhada/corrida, de 30 a 45 minutos.
- Os 5 treinos de casa formam uma fila que ocupa os dias sem personal (padrão: personal na quarta e na sexta). Marcar personal num dia empurra a fila; o que sobra no domingo fica de fora da semana. Trocar treino troca, com um toque, pelo treino mais próximo do tipo oposto.
- Lembretes às 7h (horário de Brasília) só nos dias de treino em casa, via Web Push. O app manda ao servidor quais dias da semana mudaram.
- Modo demo em `?demo=1`, com dia simulado e notificação simulada, guardado separado dos treinos de verdade.
- Servidor no Supabase (projeto diario-de-humor), tabelas `treino_push_subscriptions` e `treino_config`, funções `treino-subscribe` e `treino-push`, agendamento `treino-push-7h` no pg_cron.
- O código das funções fica em `supabase/functions`. O módulo `_shared/webpush.ts` é copiado para dentro de cada função no deploy.
- Para mudar os treinos, edite `WORKOUTS` em `app.js`. O texto das notificações fica em `WORKOUTS` de `supabase/functions/treino-push/index.ts`, e a ordem da fila precisa ser a mesma nos dois.
