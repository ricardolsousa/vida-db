#!/bin/bash
# Usage: PGHOST=... PGPORT=... PGUSER=... ./run.sh
# Creates a clean DB, applies the Supabase stub, the migrations and the RLS tests.
# Exits with an error if a migration or the test file fails, or if any test fails.
set -euo pipefail
cd "$(dirname "$0")"
DB=vida_test
psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
export PGDATABASE=$DB
psql -v ON_ERROR_STOP=1 -q -f 00_supabase_stub.sql
for f in ../migrations/*.sql; do echo "== $f"; psql -v ON_ERROR_STOP=1 -q -f "$f"; done

# Run the tests first, then filter the output (a filter in the same pipe would hide a failure).
if ! output=$(psql -v ON_ERROR_STOP=1 -q -t -A -f rls_test.sql 2>&1); then
  echo "$output"
  echo "rls_test.sql stopped with an error" >&2
  exit 1
fi
echo "$output" | grep -v -E "^$|^\(1 row\)" || true

failed=$(psql -q -t -A -c "select count(*) from public._t where not ok")
passed=$(psql -q -t -A -c "select count(*) from public._t where ok")
echo "RLS tests: $passed passed, $failed failed"
if [ "$failed" -ne 0 ] || [ "$passed" -eq 0 ]; then
  echo "RLS tests failed" >&2
  exit 1
fi
