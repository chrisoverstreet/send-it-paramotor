D="docker"; $D rm -f sdb sauth srest smail 2>/dev/null >/dev/null; $D network create s 2>/dev/null >/dev/null
SECRET=super-secret-jwt-token-with-at-least-32-characters-long
$D run -d --name sdb --network s -p 54322:5432 -e POSTGRES_PASSWORD=pw -e JWT_SECRET=$SECRET supabase/postgres:17.12.0.013 >/dev/null
$D run -d --name smail --network s -p 8025:8025 axllent/mailpit >/dev/null
for i in $(seq 60); do $D exec sdb psql -U supabase_admin -h localhost -d postgres -c 'select 1 from auth.users limit 1' >/dev/null 2>&1 && break; sleep 1; done; sleep 3
$D exec sdb psql -U supabase_admin -d postgres -c "alter role supabase_auth_admin password 'pw'; alter role authenticator password 'pw';alter role postgres password 'pw'"
$D run -d --name sauth --network s -p 9999:9999 --add-host=host.docker.internal:host-gateway -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://localhost:8100/auth/v1 \
 -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:pw@sdb:5432/postgres" -e GOTRUE_SITE_URL=http://localhost:8100/ -e GOTRUE_URI_ALLOW_LIST='http://localhost:8100/**' \
 -e GOTRUE_JWT_SECRET=$SECRET -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_ADMIN_ROLES=service_role \
 -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=false -e GOTRUE_SMTP_HOST=smail -e GOTRUE_SMTP_PORT=1025 -e GOTRUE_SMTP_ADMIN_EMAIL=a@b.co -e GOTRUE_SMTP_SENDER_NAME="Send It" -e GOTRUE_SMTP_MAX_FREQUENCY=1s -e GOTRUE_RATE_LIMIT_EMAIL_SENT=10000 -e GOTRUE_MAILER_URLPATHS_CONFIRMATION=/verify -e GOTRUE_MAILER_URLPATHS_INVITE=/verify -e GOTRUE_MAILER_URLPATHS_RECOVERY=/verify -e GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE=/verify \
 -e GOTRUE_MAILER_TEMPLATES_MAGIC_LINK=http://host.docker.internal:8100/__email -e GOTRUE_MAILER_TEMPLATES_CONFIRMATION=http://host.docker.internal:8100/__email \
 -e GOTRUE_EXTERNAL_KEYCLOAK_ENABLED=true -e GOTRUE_EXTERNAL_KEYCLOAK_CLIENT_ID=x -e GOTRUE_EXTERNAL_KEYCLOAK_SECRET=y -e GOTRUE_EXTERNAL_KEYCLOAK_REDIRECT_URI=http://localhost:8100/auth/v1/callback -e GOTRUE_EXTERNAL_KEYCLOAK_URL=http://host.docker.internal:8100/kc \
 supabase/gotrue:v2.200.0 >/dev/null
$D run -d --name srest --network s -p 3000:3000 -e PGRST_DB_URI="postgres://authenticator:pw@sdb:5432/postgres" -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET=$SECRET postgrest/postgrest >/dev/null
sleep 6; for f in schema.sql names.sql schema.sql names.sql levels.sql ghosts.sql notes.sql safety.sql apple.sql join.sql privacy.sql; do PGPASSWORD=pw psql -q -h localhost -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f $(dirname "$0")/../../online/database/$f; done
curl -s localhost:9999/health; echo; $D ps --format '{{.Names}} {{.Status}}'
