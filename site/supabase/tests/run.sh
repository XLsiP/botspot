#!/usr/bin/env bash
# Runs the migration and the policy checks on a throwaway local Postgres database.
# Usage: PGHOST=/tmp PGPORT=5433 PGUSER=postgres site/supabase/tests/run.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
db="playtester_test_$$"
createdb "$db"
trap 'dropdb "$db"' EXIT
psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$here/auth-stub.sql"
for f in "$here"/../migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$f"; done
psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$here/policies.test.sql" 2>&1 | grep -E "ok:|FAIL|ERROR"
