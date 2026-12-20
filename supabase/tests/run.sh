#!/bin/bash
# Uso: PGHOST=... PGPORT=... ./run.sh   (cria uma BD limpa, aplica migrações e testes)
set -e
cd "$(dirname "$0")"
DB=vida_test
psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
export PGDATABASE=$DB
psql -v ON_ERROR_STOP=1 -q -f 00_supabase_stub.sql
for f in ../migrations/*.sql; do echo "== $f"; psql -v ON_ERROR_STOP=1 -q -f "$f"; done
psql -v ON_ERROR_STOP=1 -q -t -A -f rls_test.sql 2>&1 | grep -v -E "^$|^\(1 row\)"
