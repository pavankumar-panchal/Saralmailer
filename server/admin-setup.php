<?php
/**
 * SaralMailer admin — one-time setup (command line only).
 *
 *   php admin-setup.php [/path/to/app/backend/config/env.php] [admin-username]
 *
 * 1. Reads the validation API database settings from the app's own .env (via its env.php), the same way
 *    the API does (DB_* with VAPI_DB_* overrides, database "validation_api"), and writes them to
 *    ~/.saralmailer_admin.json (mode 0600, outside the web root). Secrets are never printed.
 * 2. Creates the admin panel's own tables (prefix sm_) in that database — existing tables are not touched.
 * 3. Creates the first admin (role owner) with a random password and prints that password once.
 *    Running it again keeps existing admins and only (re)writes the config + missing tables.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$home    = getenv('HOME') ?: dirname(__DIR__, 2);
$envPhp  = $argv[1] ?? $home . '/httpdocs/email_validation/backend/config/env.php';
$adminUser = $argv[2] ?? 'admin';
$cfgFile = $home . '/.saralmailer_admin.json';

if (!is_file($envPhp)) {
    fwrite(STDERR, "env.php not found: $envPhp\n");
    exit(1);
}
require_once $envPhp;
if (!function_exists('app_env')) {
    fwrite(STDERR, "app_env() not defined by $envPhp\n");
    exit(1);
}
$e = fn(string $k, $d = null) => app_env($k, $d);
$db = [
    'host' => (string)$e('VAPI_DB_HOST', $e('DB_HOST', '127.0.0.1')),
    'port' => (int)$e('VAPI_DB_PORT', $e('DB_PORT', 5432)),
    'name' => (string)$e('VAPI_DB_NAME', 'validation_api'),
    'user' => (string)$e('VAPI_DB_USERNAME', $e('DB_USERNAME', '')),
    'pass' => (string)$e('VAPI_DB_PASSWORD', $e('DB_PASSWORD', '')),
];

try {
    $pdo = new PDO("pgsql:host={$db['host']};port={$db['port']};dbname={$db['name']}", $db['user'], $db['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
} catch (Throwable $ex) {
    fwrite(STDERR, "Database connection failed (check DB_* / VAPI_DB_* in the app's .env).\n");
    exit(1);
}

$existing = is_readable($cfgFile) ? (json_decode((string)file_get_contents($cfgFile), true) ?: []) : [];
$cfg = $existing + [
    'origins' => ['https://pavankumar-panchal.github.io', 'http://localhost:5173', 'http://localhost:4173'],
    'session_hours' => 12,
];
$cfg['db'] = $db;
$old = umask(077);
file_put_contents($cfgFile, json_encode($cfg, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
umask($old);
chmod($cfgFile, 0600);
echo "config:   written ($cfgFile, 0600)\n";

$schema = <<<SQL
CREATE TABLE IF NOT EXISTS sm_admins (
  id             SERIAL PRIMARY KEY,
  username       VARCHAR(60)  NOT NULL UNIQUE,
  name           VARCHAR(120),
  password_hash  VARCHAR(255) NOT NULL,
  role           VARCHAR(12)  NOT NULL DEFAULT 'admin',   -- owner | admin | viewer
  status         VARCHAR(10)  NOT NULL DEFAULT 'active',  -- active | disabled
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  last_login_at  TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS sm_sessions (
  token_hash  CHAR(64)    PRIMARY KEY,
  admin_id    INTEGER     NOT NULL REFERENCES sm_admins(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at  TIMESTAMPTZ NOT NULL,
  ip          VARCHAR(45),
  user_agent  VARCHAR(250)
);
CREATE INDEX IF NOT EXISTS idx_sm_sessions_admin ON sm_sessions (admin_id);
CREATE TABLE IF NOT EXISTS sm_login_attempts (
  id   BIGSERIAL PRIMARY KEY,
  ip   VARCHAR(45) NOT NULL,
  ok   BOOLEAN     NOT NULL,
  at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sm_login_attempts_ip_at ON sm_login_attempts (ip, at);
CREATE TABLE IF NOT EXISTS sm_audit (
  id          BIGSERIAL PRIMARY KEY,
  admin_id    INTEGER,
  admin_name  VARCHAR(120),
  action      VARCHAR(40)  NOT NULL,
  target      VARCHAR(160),
  detail      TEXT,
  ip          VARCHAR(45),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sm_audit_created ON sm_audit (created_at DESC);
CREATE TABLE IF NOT EXISTS sm_client_meta (
  client_id   INTEGER PRIMARY KEY,
  plan        VARCHAR(20),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sm_site_checks (
  id          BIGSERIAL PRIMARY KEY,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  email       VARCHAR(254),
  domain      VARCHAR(190),
  outcome     VARCHAR(20)  NOT NULL,  -- result | free_limit | burst_limit | blocked | error
  status      VARCHAR(30),
  sub_status  VARCHAR(60),
  confidence  SMALLINT,
  http_code   SMALLINT,
  error_code  VARCHAR(40),
  charged     BOOLEAN      NOT NULL DEFAULT FALSE,
  ms          INTEGER,
  ip          VARCHAR(45),
  ip_hash     CHAR(16),
  user_agent  VARCHAR(250),
  origin      VARCHAR(120)
);
CREATE INDEX IF NOT EXISTS idx_sm_site_checks_created ON sm_site_checks (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sm_site_checks_ip ON sm_site_checks (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_sm_site_checks_status ON sm_site_checks (status);
SQL;
foreach (array_filter(array_map('trim', explode(';', $schema))) as $stmt) {
    $pdo->exec($stmt);
}
echo "tables:   ready (sm_admins, sm_sessions, sm_login_attempts, sm_audit, sm_client_meta, sm_site_checks)\n";

$has = (int)$pdo->query("SELECT COUNT(*) FROM sm_admins")->fetchColumn();
if ($has === 0) {
    $alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $pw = '';
    for ($i = 0; $i < 18; $i++) $pw .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    $st = $pdo->prepare("INSERT INTO sm_admins (username, name, password_hash, role) VALUES (?, ?, ?, 'owner')");
    $st->execute([$adminUser, 'Administrator', password_hash($pw, PASSWORD_DEFAULT)]);
    echo "admin:    created  username=$adminUser  password=$pw   (change it after the first login)\n";
} else {
    echo "admin:    $has admin account(s) already exist — unchanged\n";
}
