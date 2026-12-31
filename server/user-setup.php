<?php
/**
 * SaralMailer user accounts — one-time setup (command line, on the API server, after admin-setup.php).
 *
 *   php user-setup.php
 *
 * Creates the account tables (sm_users, sm_user_sessions, sm_user_codes, sm_user_attempts) in the validation API's database,
 * and writes ~/.saralmailer_users.json (0600) if it is not there. Then fill in its "mail" block: the mailbox that sends the
 * sign-up codes. Running it again changes nothing that exists.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$home = getenv('HOME') ?: dirname(__DIR__, 2);
$db = json_decode((string)@file_get_contents("$home/.saralmailer_admin.json"), true)['db'] ?? null;
if (!$db) {
    fwrite(STDERR, "Run admin-setup.php first ($home/.saralmailer_admin.json is missing).\n");
    exit(1);
}
$pdo = new PDO("pgsql:host={$db['host']};port={$db['port']};dbname={$db['name']}", $db['user'], $db['pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

$pdo->exec("CREATE TABLE IF NOT EXISTS sm_users (
  id             SERIAL PRIMARY KEY,
  email          VARCHAR(150) NOT NULL UNIQUE,
  mailbox        VARCHAR(150) NOT NULL UNIQUE,
  name           VARCHAR(120) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  client_id      INTEGER      NOT NULL UNIQUE REFERENCES api_clients(id) ON DELETE CASCADE,
  api_key_sealed TEXT         NOT NULL,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  last_login_at  TIMESTAMPTZ
)");
$pdo->exec("CREATE TABLE IF NOT EXISTS sm_user_sessions (
  token_hash CHAR(64)    PRIMARY KEY,
  user_id    INTEGER     NOT NULL REFERENCES sm_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  ip         VARCHAR(45)
)");
$pdo->exec("CREATE TABLE IF NOT EXISTS sm_user_codes (
  email      VARCHAR(150) NOT NULL,
  purpose    VARCHAR(10)  NOT NULL,
  code_hash  CHAR(64)     NOT NULL,
  data       TEXT,
  tries      SMALLINT     NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ  NOT NULL,
  PRIMARY KEY (email, purpose)
)");
$pdo->exec("CREATE TABLE IF NOT EXISTS sm_user_attempts (k VARCHAR(200) NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
$pdo->exec('CREATE INDEX IF NOT EXISTS idx_sm_user_attempts ON sm_user_attempts (k, at)');
$pdo->exec("CREATE TABLE IF NOT EXISTS sm_mail_settings (
  id              SMALLINT     PRIMARY KEY CHECK (id = 1),
  host            VARCHAR(190) NOT NULL,
  port            INTEGER      NOT NULL,
  username        VARCHAR(190) NOT NULL,
  password_sealed TEXT         NOT NULL,
  from_email      VARCHAR(190) NOT NULL,
  from_name       VARCHAR(120) NOT NULL,
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
)");
require __DIR__ . '/mail-lib.php';
require __DIR__ . '/pay-lib.php';
foreach (PAY_TABLES as $sql) $pdo->exec($sql);
// two-step sign-in for admins, and when the scheduled job last ran
$pdo->exec('ALTER TABLE sm_admins ADD COLUMN IF NOT EXISTS totp_sealed TEXT, ADD COLUMN IF NOT EXISTS totp_pending TEXT, ADD COLUMN IF NOT EXISTS totp_step BIGINT NOT NULL DEFAULT 0');
$pdo->exec('CREATE TABLE IF NOT EXISTS sm_heartbeat (name VARCHAR(40) PRIMARY KEY, at TIMESTAMPTZ NOT NULL)');
echo "tables:  ready (sm_users, sm_user_sessions, sm_user_codes, sm_user_attempts, sm_mail_settings, sm_pay_settings, sm_orders, sm_subscriptions)\n";

$file = "$home/.saralmailer_users.json";
if (is_file($file)) {
    echo "config:  $file exists — unchanged\n";
    exit;
}
$old = umask(077);
file_put_contents($file, json_encode([
    'api_base' => 'https://relyonmails2.com/email_validation/api/v1',
    'secret'   => bin2hex(random_bytes(32)),
    'autoload' => "$home/httpdocs/email_validation/backend/vendor/autoload.php",
    'origins'  => ['https://saralmailer.com', 'https://www.saralmailer.com'],
    'mail'     => ['host' => '', 'port' => 587, 'username' => '', 'password' => '', 'from' => '', 'from_name' => 'SaralMailer'],
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
umask($old);
echo "config:  written ($file, 0600) — choose the mailbox for sign-up codes in the admin console (Settings)\n";
