#!/usr/bin/env bash
# Pakai: DATABASE_URL=postgres://... (database kosong, BUKAN produksi) tests/run-db-tests.sh
set -euo pipefail
cd "$(dirname "$0")/.."
for f in tests/supabase_stub.sql supabase/migrations/*.sql tests/rls_test.sql; do psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f "$f"; done
