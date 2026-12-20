---
name: vida-hoje-alertas
description: Ecrã Hoje da Vida, bloco "Precisa de atenção", pesquisa global, notificações push, jobs de cron (recorrências, resumo diário), convites ao agregado. Usar ao mexer no ecrã inicial, em v_today_alerts, search_all, push ou tarefas agendadas.
---

# Vida · Hoje, alertas, pesquisa, notificações

Ler antes `vida-base`. Vistas e funções em `references/0005_views_rls.sql`.

## Ecrã Hoje (`src/app/(app)/page.tsx`)
Saudação → cartão-resumo (saldo total de `v_account_balances`, barra do orçamento de `v_budget_progress`) → "Precisa de atenção" (`v_today_alerts`, 5 mais urgentes) → tarefas de hoje → hábitos de hoje. Atalhos para as outras abas. Tudo em `Promise.all`; ecrã `force-dynamic`. Vazios com mensagem positiva ("Tudo em dia.").

## `v_today_alerts`
Colunas: `source (reminder|recurring|document)`, `source_id`, `household_id`, `entity_id`, `title`, `due_on`, `days_left` (negativo = atraso). Junta lembretes abertos, recorrências a vencer e documentos a expirar dentro de `remind_days_before`. Para novo tipo de alerta, acrescentar um `union all` numa migração nova (mantendo as mesmas colunas). Cores: atraso `accent`, próximo `amber`.
Ações no alerta: concluir/adiar lembrete (`snoozed_until`), marcar conta como paga (cria movimento + avança `next_due_on`), abrir a ficha da `entity_id`.

## Pesquisa global
`supabase.rpc("search_all", {q, lim})` → `{kind, id, household_id, title, snippet}` para notas, tarefas, entidades, documentos e movimentos; respeita RLS (notas privadas alheias nunca aparecem). Mínimo 2 caracteres; debounce 250 ms; navegar por `kind`.

## Convites
Admin insere em `household_invites` (email, role ≠ owner); o convidado, já autenticado com esse email, chama `rpc("accept_invite", {p_token})` (token do link `/convite/<token>`). Erros em pt-PT: "Convite inválido ou expirado", "Este convite é para outro email".

## Notificações push
- Tabelas: `push_subscriptions` (por dispositivo), `notification_settings` (horário do resumo `daily_digest_time`, horas de silêncio, categorias), `notification_log` (anti-duplicados: único por utilizador+tipo+referência+dia; só service role escreve).
- Cliente: PWA mínima (manifest + service worker só para push), `Notification.requestPermission()` por gesto do utilizador; iOS só funciona com a app instalada no ecrã inicial.
- Envio: biblioteca `web-push` com chaves VAPID em variáveis de ambiente, num Route Handler chamado pelo cron.

## Cron (Vercel, `vercel.json`)
Autenticar com `Authorization: Bearer ${CRON_SECRET}`; usar o cliente **service role** (só aqui). Jobs:
1. Diário: gerar movimentos de `recurring_items` com `auto_post` e `next_due_on <= hoje` (insert + `next_due_on = add_period(...)`, idempotente por data).
2. Resumo da manhã: por utilizador, na hora local de `daily_digest_time` (usar `profiles.timezone`; correr de hora a hora e filtrar), compilar `v_today_alerts` + tarefas + orçamento >= `warn_at_pct`; inserir em `notification_log` antes de enviar (conflito = já enviado).
3. Limpeza: apagar subscrições que devolvem 404/410.
Plano Hobby limita crons a 1x/dia: para execução horária é preciso Pro.

## Armadilhas
- `current_date` na BD é UTC; calcular "hoje" no fuso do perfil na aplicação.
- Nunca expor `SUPABASE_SERVICE_ROLE_KEY` com prefixo `NEXT_PUBLIC_`.
- Não duplicar notificações: o `notification_log` é a fonte da verdade.
