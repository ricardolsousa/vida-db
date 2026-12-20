---
name: vida-casa-carros-saude
description: Aba Vida da Vida app - casa, carros (abastecimentos, inspeção, seguro), animais (vacinas, peso), saúde e medicação, documentos com validade, viagens e lembretes, tudo ligado a entidades. Usar ao criar fichas, formulários, queries ou migrações destas áreas.
---

# Vida · Casa, carros, animais, saúde, documentos, viagens

Ler antes `vida-base`. Esquema: `references/0004_life.sql`.

## Ecrãs → rotas sugeridas
Vida `/vida` · Casa `/vida/casa` · Carro `/vida/carros/[id]` · Abastecimento `/vida/carros/[id]/abastecer` · Animais `/vida/animais` · Luna `/vida/animais/[id]` · Saude `/vida/saude` · Documentos `/vida/documentos` · Viagens `/vida/viagens` · Cofre `/vida/cofre` (ver `vida-tarefas-notas`).

## Modelo: tudo é uma entidade
`entities(kind: property|vehicle|pet|person|appliance|trip, name, subtitle, attributes jsonb, photo_path)`. Específicos do tipo ficam em `attributes`:
- vehicle `{plate, make, model, year, fuel}` · pet `{species, breed, birth_date, chip}` · property `{address, ownership, area_m2}` · person `{birth_date, sizes, gift_ideas}` · appliance `{brand, purchased_on, warranty_until, price}` · trip `{destination, starts_on, ends_on, budget}`.
Validar `attributes` com Zod por `kind` na Server Action (a BD só garante que é um objeto).
A ficha de cada entidade junta: `reminders`, `transactions` (por `entity_id`), `documents`, `tasks`/`task_lists`, `notes`, e tabelas específicas abaixo.

## Tabelas específicas
- **Lembretes** `reminders` (`category`, `due_on`, `remind_days_before`, `repeat_*`, `snoozed_until`). Concluir repetido gera o próximo por trigger. Inspeção, seguro, IUC, vacina, garantia, aniversário.
- **Carros** `vehicle_fuel_logs` (único por `(entity_id, odometer_km)`; `price_per_liter` é gerado). Consumo: vista `v_vehicle_fuel_stats` (L/100 km entre depósitos cheios; `full_tank=false` entra na soma do seguinte). Ao registar abastecimento, criar também a despesa (categoria Carro, `entity_id`) e guardar `transaction_id`.
- **Medições** `measurements(metric snake_case, value, unit)`: `weight_kg`, `bp_systolic`, `bp_diastolic`, `heart_rate`, `sleep_hours`. Série para gráficos por `(entity_id, metric, measured_at)`.
- **Saúde** `medications` (+ `medication_logs` único por `scheduled_for`) e `health_events`. Registar vacina com `next_due_on` cria o lembrete **por trigger** (não duplicar).
- **Documentos** `documents`: ficheiro no bucket privado `documents`, caminho `<household_id>/<uuid>-<nome>`; `storage_path` tem de começar pelo id do agregado (check). Upload: 1.º `storage.upload`, 2.º insert na tabela; se o insert falhar, apagar o ficheiro. Validade `expires_on` + `remind_days_before` alimenta o Hoje. Fotos no bucket `photos`. URLs de leitura = `createSignedUrl` (bucket privado), nunca públicas.
- **Viagens**: entidade `trip` + lista `packing` (`task_lists.kind`) + despesas ligadas por `entity_id` para o orçamento da viagem.

## Regras
- Arquivar em vez de apagar entidades (`archived_at`); apagar uma entidade apaga lembretes, abastecimentos, medições e saúde (cascade) mas só desliga documentos e movimentos (`set null`).
- Dados de saúde são sensíveis (RGPD): nunca em logs nem em analytics; exportação/eliminação completa deve existir.
- Sem aconselhamento médico: registar e lembrar, não diagnosticar.
- Datas de lembretes em dia civil local; mostrar com `daysLabel()`.
