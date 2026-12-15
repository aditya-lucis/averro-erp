<#
.SYNOPSIS
    Provision the local Averro ERP development PostgreSQL roles and databases.

.DESCRIPTION
    Creates two least-privilege login roles and the application databases, then
    writes backend/.env (runtime) and backend/.env.migrator (migrations) from
    backend/.env.example.

      * averro_migrator - owns the databases and runs Alembic migrations.
      * averro_app      - the runtime role: LOGIN, NOSUPERUSER, NOBYPASSRLS and
                          NOT an owner, so PostgreSQL Row-Level Security applies
                          to it (BR-MT-11, AGENTS.md §8).

    The script is idempotent: re-running rotates the passwords and re-applies the
    grants. Passwords are read interactively and never printed; the only files
    written are backend/.env and backend/.env.migrator, both git-ignored
    (`.env` and `.env.*` in the root .gitignore).

    Run it yourself from the repository root:

        powershell -ExecutionPolicy Bypass -File backend\scripts\provision_local_db.ps1

.PARAMETER SuperUser
    PostgreSQL superuser used to provision (default: postgres).

.PARAMETER PgHost / PgPort
    Target server (default: localhost:5432).

.PARAMETER PsqlPath
    Full path to psql.exe. Auto-detected from PATH, else from the default
    C:\Program Files\PostgreSQL\<version>\bin location.

.PARAMETER DbName / TestDbName
    Application database names (default: averro / averro_test).

.PARAMETER AppRole / MigratorRole
    Role names (default: averro_app / averro_migrator).
#>
[CmdletBinding()]
param(
    [string]$SuperUser    = 'postgres',
    [string]$PgHost       = 'localhost',
    [int]   $PgPort       = 5432,
    [string]$PsqlPath,
    [string]$DbName       = 'averro',
    [string]$TestDbName   = 'averro_test',
    [string]$AppRole      = 'averro_app',
    [string]$MigratorRole = 'averro_migrator'
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# --------------------------------------------------------------------------
# Locate psql.exe
# --------------------------------------------------------------------------
if (-not $PsqlPath) {
    $onPath = Get-Command psql -ErrorAction SilentlyContinue
    if ($onPath) {
        $PsqlPath = $onPath.Source
    }
    else {
        $candidate = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending |
            Select-Object -First 1
        if ($candidate) { $PsqlPath = $candidate.FullName }
    }
}
if (-not $PsqlPath -or -not (Test-Path -LiteralPath $PsqlPath)) {
    throw "psql.exe not found. Re-run with -PsqlPath 'C:\Program Files\PostgreSQL\17\bin\psql.exe'."
}
$script:PsqlPath = $PsqlPath
$script:PgHost   = $PgHost
$script:PgPort   = $PgPort
Write-Host "psql : $PsqlPath"
Write-Host "target: ${PgHost}:${PgPort} as superuser '$SuperUser'"

# --------------------------------------------------------------------------
# Read secrets without echoing them
# --------------------------------------------------------------------------
function Read-Secret {
    param([Parameter(Mandatory)][string]$Prompt)
    $secure = Read-Host -Prompt $Prompt -AsSecureString
    $bstr   = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try   { return [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

$superPw    = Read-Secret "Password for PostgreSQL superuser '$SuperUser'"
$appPw      = Read-Secret "New password for runtime role '$AppRole'"
$migratorPw = Read-Secret "New password for migrator role '$MigratorRole'"

foreach ($pair in @(@('superuser', $superPw), @($AppRole, $appPw), @($MigratorRole, $migratorPw))) {
    if ([string]::IsNullOrWhiteSpace($pair[1])) { throw "The password for '$($pair[0])' must not be empty." }
}

# --------------------------------------------------------------------------
# psql helper
# --------------------------------------------------------------------------
function Invoke-Psql {
    param(
        [Parameter(Mandatory)][string]$Sql,
        [string]$Database = 'postgres',
        [string]$UserName = 'postgres',
        [string]$Password
    )
    $previous = $env:PGPASSWORD
    $env:PGPASSWORD = $Password
    try {
        $Sql | & $script:PsqlPath -X -q -v ON_ERROR_STOP=1 `
            -h $script:PgHost -p $script:PgPort -U $UserName -d $Database
        if ($LASTEXITCODE -ne 0) {
            throw "psql exited with code $LASTEXITCODE against database '$Database'."
        }
    }
    finally {
        if ($null -eq $previous) { Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue }
        else { $env:PGPASSWORD = $previous }
    }
}

# --------------------------------------------------------------------------
# Step 1 - roles (idempotent). Passwords pass through the environment, never
# via the command line, using psql's \getenv.
# --------------------------------------------------------------------------
$env:AVERRO_APP_PW = $appPw
$env:AVERRO_MIG_PW = $migratorPw

$rolesSql = @"
\getenv app_pw AVERRO_APP_PW
\getenv mig_pw AVERRO_MIG_PW

DO `$`$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$MigratorRole') THEN
        CREATE ROLE $MigratorRole LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$AppRole') THEN
        CREATE ROLE $AppRole LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    END IF;
END
`$`$;

ALTER ROLE $MigratorRole WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'mig_pw';
ALTER ROLE $AppRole      WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'app_pw';
"@
Invoke-Psql -Sql $rolesSql -Database 'postgres' -UserName $SuperUser -Password $superPw
Write-Host "roles : '$MigratorRole', '$AppRole' ready"

# --------------------------------------------------------------------------
# Step 2 - databases (CREATE DATABASE cannot run inside a transaction, so use
# the SELECT ... \gexec idiom for idempotency).
# --------------------------------------------------------------------------
$databasesSql = @"
SELECT format('CREATE DATABASE %I OWNER %I', '$DbName', '$MigratorRole')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = '$DbName')
\gexec

SELECT format('CREATE DATABASE %I OWNER %I', '$TestDbName', '$MigratorRole')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = '$TestDbName')
\gexec
"@
Invoke-Psql -Sql $databasesSql -Database 'postgres' -UserName $SuperUser -Password $superPw
Write-Host "data  : databases '$DbName', '$TestDbName' ready (owner '$MigratorRole')"

# --------------------------------------------------------------------------
# Step 3 - privileges. The app role may connect and use the schema but owns
# nothing; future tables created by the migrator are usable by the app role.
# --------------------------------------------------------------------------
$grantTemplate = @"
REVOKE ALL ON DATABASE {0} FROM PUBLIC;
GRANT CONNECT ON DATABASE {0} TO $AppRole, $MigratorRole;
GRANT USAGE ON SCHEMA public TO $AppRole;

ALTER DEFAULT PRIVILEGES FOR ROLE $MigratorRole IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO $AppRole;
ALTER DEFAULT PRIVILEGES FOR ROLE $MigratorRole IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO $AppRole;
"@

foreach ($db in @($DbName, $TestDbName)) {
    Invoke-Psql -Sql ($grantTemplate -f $db) -Database $db -UserName $SuperUser -Password $superPw
    Write-Host "grants: applied in '$db'"
}

Remove-Item Env:\AVERRO_APP_PW -ErrorAction SilentlyContinue
Remove-Item Env:\AVERRO_MIG_PW -ErrorAction SilentlyContinue

# --------------------------------------------------------------------------
# Step 4 - write the environment files from the checked-in template.
# Passwords are percent-encoded so the URL stays valid for SQLAlchemy.
# --------------------------------------------------------------------------
$backendDir  = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$template    = Join-Path $backendDir '.env.example'
$runtimeEnv  = Join-Path $backendDir '.env'
$migratorEnv = Join-Path $backendDir '.env.migrator'

if (-not (Test-Path -LiteralPath $template)) { throw "Template not found: $template" }

$appUrl      = "postgresql+asyncpg://${AppRole}:$([uri]::EscapeDataString($appPw))@${PgHost}:${PgPort}/${DbName}"
$migratorUrl = "postgresql+asyncpg://${MigratorRole}:$([uri]::EscapeDataString($migratorPw))@${PgHost}:${PgPort}/${DbName}"

function Write-EnvFromTemplate {
    param([string]$Target, [string]$Url)
    $text = Get-Content -LiteralPath $template -Raw
    $text = [regex]::Replace($text, '(?m)^DATABASE_URL=.*$', { 'DATABASE_URL=' + $Url })
    Set-Content -LiteralPath $Target -Value $text -Encoding UTF8
}

Write-EnvFromTemplate -Target $runtimeEnv  -Url $appUrl
Write-EnvFromTemplate -Target $migratorEnv -Url $migratorUrl
Write-Host "env   : wrote $runtimeEnv and $migratorEnv (both git-ignored)"

# --------------------------------------------------------------------------
# Step 5 - verify the runtime role can connect and is not an RLS bypasser.
# --------------------------------------------------------------------------
$verifySql = "SELECT current_user AS connected_as,(SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user) AS bypass_rls;"
Invoke-Psql -Sql $verifySql -Database $DbName -UserName $AppRole -Password $appPw
Write-Host "verify: connected to '$DbName' as '$AppRole' (bypass_rls must read f)"

# --------------------------------------------------------------------------
# Next steps
# --------------------------------------------------------------------------
Write-Host ''
Write-Host 'Next steps (migrations run as the migrator role, not the app role):' -ForegroundColor Cyan
Write-Host '  cd backend'
Write-Host "  `$env:DATABASE_URL = ((Get-Content .env.migrator | Where-Object { `$_ -like 'DATABASE_URL=*' }) -replace '^DATABASE_URL=','')"
Write-Host '  uv run alembic upgrade head'
Write-Host '  Remove-Item Env:\DATABASE_URL'
Write-Host ''
Write-Host 'Then start the API and check readiness (database must be true):'
Write-Host '  uv run uvicorn app.main:app --reload'
Write-Host '  http://localhost:8000/api/v1/system/readiness'
