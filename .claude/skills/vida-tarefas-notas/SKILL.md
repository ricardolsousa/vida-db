---
name: vida-tarefas-notas
description: Aba Tarefas da Vida - tarefas, subtarefas, listas, lista de compras, planeamento semanal, hábitos com sequências, notas (pesquisa, tags, privadas/partilhadas) e cofre cifrado. Usar ao criar ecrãs, ações ou migrações destas áreas.
---

# Vida · Tarefas, hábitos, notas, cofre

Ler antes `vida-base`. Esquema: `references/0003_tasks_notes.sql`.

## Ecrãs → rotas sugeridas
Tarefas `/tarefas` · NovaTarefa `/tarefas/nova` · TarefaDetalhe `/tarefas/[id]` · Semana `/tarefas/semana` · Listas `/tarefas/listas` · Compras `/tarefas/compras` · Habitos `/tarefas/habitos` · HabitoDetalhe `/tarefas/habitos/[id]` · Cofre `/vida/cofre`.

## Tarefas (partilhadas no agregado)
- `task_lists.kind`: `tasks | shopping | packing`. `tasks.list_id null` = caixa de entrada.
- Subtarefas: `parent_id` (apagar pai apaga filhas). Progresso = concluídas/total.
- Concluir = `update tasks set completed_at = now(), completed_by = auth.uid()`; desmarcar = `completed_at = null`. Tarefas repetidas (`repeat_frequency`+`repeat_interval`, exige `due_on`) geram a seguinte **por trigger**; não criar à mão.
- Compras: usar `section` (corredor) e `quantity`; agrupar por `section` na UI; "limpar comprados" = apagar concluídos da lista.
- Ordem: `sort_order` double (inserir entre dois = média, evita reordenar tudo).
- "Hoje" = `completed_at is null and due_on <= hoje`. Semana = agrupar por `due_on`.
- `assignee_id` para atribuir a um membro do agregado; ligar a `entity_id` (ex.: lista "Viagem a Lisboa").

## Hábitos (pessoais, não partilhados)
- `habits.days_of_week` ISO (1=segunda…7=domingo), `target_per_day`. Registo em `habit_logs (habit_id, log_date, times)`, chave primária (habit_id, log_date): usar upsert.
- Sequência: `rpc("habit_streak", {p_habit})`; hoje por cumprir não quebra a sequência; dias fora de `days_of_week` ignoram-se.
- `starts_on` limita a contagem; o calendário de 7/30 dias lê `habit_logs` por intervalo.

## Notas
- `visibility`: `private` (só o autor) ou `household`. Partilhada pode ser editada por membros; só o autor apaga.
- Pesquisa: coluna `search` (tsvector 'portuguese', título peso A): `.textSearch("search", q, {config:"portuguese", type:"websearch"})`; tags com `.contains("tags",[t])`.
- Fixadas primeiro: `order pinned desc, updated_at desc`.

## Cofre (zero-knowledge)
O servidor **nunca** vê texto limpo. Cliente: PIN → PBKDF2/Argon2 com `kdf_salt` → chave que decifra `wrapped_key`; itens em AES-GCM (`ciphertext`, `iv`). `key_check` valida o PIN no cliente. Nunca registar, enviar ou pesquisar conteúdo do cofre no servidor; sem recuperação se o PIN se perder (dizê-lo ao utilizador). Usar WebCrypto, só em Client Components.

## Armadilhas
- Hábitos e cofre não têm `household_id`; as políticas usam `user_id = auth.uid()`.
- `habit_logs.user_id` tem default `auth.uid()`; ao inserir por service role passar explicitamente.
