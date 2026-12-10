# the rise of the warrior

PWA pessoal de treino. Mostra o treino do dia, etapa por etapa, com check em cada uma.

- Publicado no GitHub Pages, na raiz deste repositório.
- Lembretes às 7h (horário de Brasília) em segunda, terça, quinta, sábado e domingo, via Web Push.
- Servidor no Supabase (projeto diario-de-humor), tabelas `treino_push_subscriptions` e `treino_config`, funções `treino-subscribe` e `treino-push`, agendamento `treino-push-7h` no pg_cron.
- O código das funções fica em `supabase/functions`. O módulo `_shared/webpush.ts` é copiado para dentro de cada função no deploy.
- Para mudar os treinos, edite a lista `DAYS` em `app.js`. Para mudar o texto das notificações, edite `MESSAGES` em `supabase/functions/treino-push/index.ts`.
