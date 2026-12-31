<?php
/**
 * SaralMailer admin API — used by the admin panel (GitHub Pages /admin/).
 *
 * Auth:    POST ?r=login {username, password} → {token}; then "Authorization: Bearer <token>".
 *          Sessions last `session_hours` (default 12); failed logins are throttled per IP.
 * Roles:   owner (everything, incl. admins) · admin (everything but admins) · viewer (read only).
 * Data:    validation_api database — the API's own tables (api_clients, api_keys, api_usage_hourly, api_jobs)
 *          plus this panel's sm_* tables (created by admin-setup.php).
 * Config:  ~/.saralmailer_admin.json (db + allowed origins) and ~/.saralmailer_public.json (website limits),
 *          both outside the web root.
 */

declare(strict_types=1);

define('CFG_HOME', getenv('SARALMAILER_HOME') ?: __DIR__ . '/../..');   // set only for local running
const CFG_FILE      = CFG_HOME . '/.saralmailer_admin.json';
const PUBLIC_CFG    = CFG_HOME . '/.saralmailer_public.json';
const MAX_FAILS     = 8;      // failed logins per IP …
const FAIL_WINDOW   = 900;    // … per 15 minutes

require __DIR__ . '/guard.php';
sm_gate();

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Vary: Origin');

function out($data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
function fail(int $code, string $message, string $codeName = 'error'): void {
    out(['error' => ['code' => $codeName, 'message' => $message]], $code);
}

$cfg = is_readable(CFG_FILE) ? (json_decode((string)file_get_contents(CFG_FILE), true) ?: []) : [];
if (empty($cfg['db'])) fail(503, 'The admin panel is not set up yet (run admin-setup.php).', 'not_configured');

// ── CORS ──────────────────────────────────────────────────────────────
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    if (!in_array($origin, $cfg['origins'] ?? [], true)) fail(403, 'Origin not allowed.', 'origin_not_allowed');
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Authorization, Content-Type');
    header('Access-Control-Max-Age: 600');
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') { http_response_code(204); exit; }

if (($_GET['r'] ?? '') === 'challenge' && $method === 'GET') out(sm_challenge('admin'));

// ── database ──────────────────────────────────────────────────────────
try {
    $d = $cfg['db'];
    $pdo = new PDO("pgsql:host={$d['host']};port={$d['port']};dbname={$d['name']}", $d['user'], $d['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    error_log('saralmailer admin db: ' . $e->getMessage());
    fail(503, 'Database unavailable. Please try again shortly.', 'db_unavailable');
}
function q(string $sql, array $args = []): PDOStatement { global $pdo; $s = $pdo->prepare($sql); $s->execute($args); return $s; }
function one(string $sql, array $args = []): ?array { $r = q($sql, $args)->fetch(); return $r === false ? null : $r; }
function all(string $sql, array $args = []): array { return q($sql, $args)->fetchAll(); }
function val(string $sql, array $args = []) { return q($sql, $args)->fetchColumn(); }

$ip   = $_SERVER['REMOTE_ADDR'] ?? '';
$r    = (string)($_GET['r'] ?? '');
$raw  = file_get_contents('php://input');
$body = json_decode((string)$raw, true);
if (!is_array($body)) $body = [];

function int_in($v, int $min, int $max, ?int $default = null): ?int {
    if ($v === null || $v === '') return $default;
    if (!is_numeric($v)) fail(400, 'Numbers only.', 'invalid_input');
    return max($min, min($max, (int)$v));
}
function audit(?array $admin, string $action, string $target = '', $detail = null): void {
    global $ip;
    try {
        q("INSERT INTO sm_audit (admin_id, admin_name, action, target, detail, ip) VALUES (?, ?, ?, ?, ?, ?)", [
            $admin['id'] ?? null, $admin['username'] ?? null, $action, mb_substr($target, 0, 160),
            $detail === null ? null : (is_string($detail) ? $detail : json_encode($detail, JSON_UNESCAPED_SLASHES)), $ip,
        ]);
    } catch (Throwable $e) { error_log('saralmailer audit: ' . $e->getMessage()); }
}

// ── login (no session needed) ─────────────────────────────────────────
if ($r === 'login' && $method === 'POST') {
    $fails = (int)val("SELECT COUNT(*) FROM sm_login_attempts WHERE ip = ? AND ok = FALSE AND at > NOW() - make_interval(secs => ?)", [$ip, FAIL_WINDOW]);
    if ($fails >= MAX_FAILS) fail(429, 'Too many failed sign-ins. Try again in 15 minutes.', 'too_many_attempts');
    sm_require_proof('admin', $body['pow'] ?? '');
    $u = trim((string)($body['username'] ?? ''));
    $p = (string)($body['password'] ?? '');
    $admin = $u !== '' ? one("SELECT * FROM sm_admins WHERE lower(username) = lower(?)", [$u]) : null;
    $ok = $admin && $admin['status'] === 'active' && password_verify($p, $admin['password_hash']);
    $step = null;
    if ($ok && !empty($admin['totp_sealed'])) {
        $code = trim((string)($body['code'] ?? ''));
        if ($code === '') fail(401, 'Enter the code from your authenticator app.', 'code_required');
        require_once __DIR__ . '/mail-lib.php';
        require_once __DIR__ . '/totp.php';
        $ucfg = json_decode((string)@file_get_contents(CFG_HOME . '/.saralmailer_users.json'), true) ?: [];
        $step = totp_check(unseal($ucfg, $admin['totp_sealed']), $code, (int)$admin['totp_step']);
    }
    $passed = $ok && (empty($admin['totp_sealed']) || $step !== null);
    q("INSERT INTO sm_login_attempts (ip, ok) VALUES (?, ?)", [$ip, $passed ? 'true' : 'false']);
    if (!$passed) {
        usleep(400000); // slow down guessing
        $ok ? fail(401, 'That code is not right. Enter the newest one.', 'bad_code') : fail(401, 'Wrong username or password.', 'bad_credentials');
    }
    if ($step !== null) q("UPDATE sm_admins SET totp_step = ? WHERE id = ?", [$step, $admin['id']]);
    if (password_needs_rehash($admin['password_hash'], PASSWORD_DEFAULT)) {
        q("UPDATE sm_admins SET password_hash = ? WHERE id = ?", [password_hash($p, PASSWORD_DEFAULT), $admin['id']]);
    }
    $token = bin2hex(random_bytes(32));
    $hours = max(1, min(72, (int)($cfg['session_hours'] ?? 12)));
    q("INSERT INTO sm_sessions (token_hash, admin_id, expires_at, ip, user_agent) VALUES (?, ?, NOW() + make_interval(hours => ?), ?, ?)",
        [hash('sha256', $token), $admin['id'], $hours, $ip, mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250)]);
    q("UPDATE sm_admins SET last_login_at = NOW() WHERE id = ?", [$admin['id']]);
    q("DELETE FROM sm_sessions WHERE expires_at < NOW()");
    q("DELETE FROM sm_login_attempts WHERE at < NOW() - INTERVAL '7 days'");
    audit($admin, 'login');
    out(['token' => $token, 'expires_in' => $hours * 3600, 'admin' => ['id' => (int)$admin['id'], 'username' => $admin['username'], 'name' => $admin['name'], 'role' => $admin['role']]]);
}

// ── session ───────────────────────────────────────────────────────────
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
if (!$auth && function_exists('getallheaders')) {
    $h = array_change_key_case(getallheaders(), CASE_LOWER);
    $auth = $h['authorization'] ?? '';
}
$token = preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim((string)$auth), $m) ? strtolower($m[1]) : '';
$me = $token ? one(
    "SELECT a.id, a.username, a.name, a.role, a.status FROM sm_sessions s JOIN sm_admins a ON a.id = s.admin_id
      WHERE s.token_hash = ? AND s.expires_at > NOW()", [hash('sha256', $token)]
) : null;
if (!$me || $me['status'] !== 'active') fail(401, 'Please sign in again.', 'unauthorized');
$me['id'] = (int)$me['id'];

$canWrite = in_array($me['role'], ['owner', 'admin'], true);
function need_write(): void { global $canWrite; if (!$canWrite) fail(403, 'Your role is read-only.', 'forbidden'); }
function need_owner(): void { global $me; if ($me['role'] !== 'owner') fail(403, 'Only the owner can manage admins.', 'forbidden'); }

try {
    // ── account ───────────────────────────────────────────────────────
    if ($r === 'me' && $method === 'GET') {
        $two = (bool)val("SELECT to_jsonb(a) ->> 'totp_sealed' IS NOT NULL FROM sm_admins a WHERE id = ?", [$me['id']]);
        out(['admin' => $me + ['two_step' => $two]]);
    }

    // two-step sign-in: start (shows the secret), confirm with a code, or switch off; each asks for the password
    if ($r === 'totp' && $method === 'POST') {
        require_once __DIR__ . '/mail-lib.php';
        require_once __DIR__ . '/totp.php';
        $ucfg = json_decode((string)@file_get_contents(CFG_HOME . '/.saralmailer_users.json'), true) ?: [];
        if (empty($ucfg['secret'])) fail(503, 'Not set up yet (run user-setup.php).', 'not_configured');
        $action = (string)($body['action'] ?? '');
        $row = one("SELECT password_hash, totp_pending FROM sm_admins WHERE id = ?", [$me['id']]);
        if ($action === 'confirm') {
            $step = $row['totp_pending'] ? totp_check(unseal($ucfg, $row['totp_pending']), (string)($body['code'] ?? '')) : null;
            if ($step === null) fail(400, 'That code is not right. Enter the newest one.', 'bad_code');
            q("UPDATE sm_admins SET totp_sealed = totp_pending, totp_pending = NULL, totp_step = ? WHERE id = ?", [$step, $me['id']]);
            q("DELETE FROM sm_sessions WHERE admin_id = ? AND token_hash <> ?", [$me['id'], hash('sha256', $token)]);
            audit($me, 'two_step_on');
            out(['ok' => true]);
        }
        if (!password_verify((string)($body['password'] ?? ''), $row['password_hash'])) fail(400, 'The current password is wrong.', 'bad_password');
        if ($action === 'start') {
            $secret = totp_secret();
            q("UPDATE sm_admins SET totp_pending = ? WHERE id = ?", [seal($ucfg, $secret), $me['id']]);
            out(['secret' => $secret, 'uri' => 'otpauth://totp/SaralMailer%20admin:' . rawurlencode($me['username']) . "?secret=$secret&issuer=SaralMailer"]);
        }
        if ($action === 'off') {
            q("UPDATE sm_admins SET totp_sealed = NULL, totp_pending = NULL WHERE id = ?", [$me['id']]);
            audit($me, 'two_step_off');
            out(['ok' => true]);
        }
        fail(400, 'Unknown action.', 'invalid_input');
    }

    if ($r === 'logout' && $method === 'POST') {
        q("DELETE FROM sm_sessions WHERE token_hash = ?", [hash('sha256', $token)]);
        audit($me, 'logout');
        out(['ok' => true]);
    }

    if ($r === 'password' && $method === 'POST') {
        $cur = (string)($body['current'] ?? '');
        $new = (string)($body['next'] ?? '');
        $row = one("SELECT password_hash FROM sm_admins WHERE id = ?", [$me['id']]);
        if (!password_verify($cur, $row['password_hash'])) fail(400, 'The current password is wrong.', 'bad_password');
        if (strlen($new) < 10) fail(400, 'Use at least 10 characters.', 'weak_password');
        q("UPDATE sm_admins SET password_hash = ? WHERE id = ?", [password_hash($new, PASSWORD_DEFAULT), $me['id']]);
        q("DELETE FROM sm_sessions WHERE admin_id = ? AND token_hash <> ?", [$me['id'], hash('sha256', $token)]);
        audit($me, 'password_change');
        out(['ok' => true]);
    }

    // ── overview ──────────────────────────────────────────────────────
    if ($r === 'overview' && $method === 'GET') {
        $days = int_in($_GET['days'] ?? null, 1, 365, 30);
        $ist = "(NOW() AT TIME ZONE 'Asia/Kolkata')::date";
        $site = one(
            "SELECT COUNT(*) AS checks,
                    COUNT(DISTINCT ip_hash) AS visitors,
                    COUNT(*) FILTER (WHERE outcome = 'result') AS answered,
                    COUNT(*) FILTER (WHERE outcome = 'free_limit') AS limit_hits,
                    COUNT(*) FILTER (WHERE outcome IN ('burst_limit', 'blocked')) AS blocked,
                    COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date = $ist) AS today,
                    COUNT(DISTINCT ip_hash) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date = $ist) AS visitors_today,
                    ROUND(AVG(ms) FILTER (WHERE outcome = 'result'))::int AS avg_ms
               FROM sm_site_checks WHERE created_at > NOW() - make_interval(days => ?)", [$days]);
        $siteDaily = all(
            "SELECT (created_at AT TIME ZONE 'Asia/Kolkata')::date AS day, COUNT(*) AS checks,
                    COUNT(DISTINCT ip_hash) AS visitors, COUNT(*) FILTER (WHERE outcome = 'free_limit') AS limit_hits
               FROM sm_site_checks WHERE created_at > NOW() - make_interval(days => ?) GROUP BY 1 ORDER BY 1", [$days]);
        $statuses = all(
            "SELECT COALESCE(status, outcome) AS status, COUNT(*) AS n FROM sm_site_checks
              WHERE created_at > NOW() - make_interval(days => ?) GROUP BY 1 ORDER BY 2 DESC", [$days]);
        $domains = all(
            "SELECT domain, COUNT(*) AS n FROM sm_site_checks WHERE domain IS NOT NULL AND created_at > NOW() - make_interval(days => ?)
              GROUP BY 1 ORDER BY 2 DESC LIMIT 8", [$days]);
        $apiDaily = all(
            "SELECT (hour AT TIME ZONE 'Asia/Kolkata')::date AS day, SUM(requests) AS requests, SUM(emails) AS emails,
                    SUM(errors) AS errors, SUM(rate_limited) AS rate_limited
               FROM api_usage_hourly WHERE hour > NOW() - make_interval(days => ?) GROUP BY 1 ORDER BY 1", [$days]);
        $api = one(
            "SELECT COALESCE(SUM(requests), 0) AS requests, COALESCE(SUM(emails), 0) AS emails,
                    COALESCE(SUM(errors), 0) AS errors, COALESCE(SUM(rate_limited), 0) AS rate_limited
               FROM api_usage_hourly WHERE hour > NOW() - make_interval(days => ?)", [$days]);
        $apiToday = one(
            "SELECT COALESCE(SUM(requests), 0) AS requests, COALESCE(SUM(emails), 0) AS emails
               FROM api_usage_hourly WHERE (hour AT TIME ZONE 'Asia/Kolkata')::date = $ist");
        $clients = one(
            "SELECT COUNT(*) FILTER (WHERE status = 'active') AS active, COUNT(*) FILTER (WHERE status = 'suspended') AS suspended,
                    (SELECT COUNT(*) FROM api_keys k JOIN api_clients c ON c.id = k.client_id WHERE k.status = 'active' AND c.status <> 'removed') AS keys
               FROM api_clients WHERE status <> 'removed'");
        $topClients = all(
            "SELECT c.id, c.name, SUM(u.emails) AS emails, SUM(u.requests) AS requests
               FROM api_usage_hourly u JOIN api_clients c ON c.id = u.client_id
              WHERE u.hour > NOW() - make_interval(days => ?) GROUP BY c.id, c.name ORDER BY 3 DESC LIMIT 6", [$days]);
        $recent = all("SELECT id, created_at, email, outcome, status, sub_status, ms, ip FROM sm_site_checks ORDER BY id DESC LIMIT 8");
        $warnings = [];
        if (val("SELECT to_regclass('sm_heartbeat')")) {
            if (!val("SELECT 1 FROM sm_heartbeat WHERE name = 'plans-cron' AND at > NOW() - INTERVAL '30 minutes'")) $warnings[] = 'The job that confirms payments and ends plans has not run for 30 minutes.';
        }
        if (val("SELECT 1 FROM api_jobs j WHERE j.status = 'processing' AND j.created_at < NOW() - INTERVAL '30 minutes'
                   AND NOT EXISTS (SELECT 1 FROM api_emails e WHERE e.job_id = j.id AND e.checked_at > NOW() - INTERVAL '30 minutes') LIMIT 1")) {
            $warnings[] = 'A check has made no progress for 30 minutes: the checking service may have stopped.';
        }
        $fileMail = json_decode((string)@file_get_contents(CFG_HOME . '/.saralmailer_users.json'), true)['mail'] ?? [];
        if (empty($fileMail['host']) && empty($fileMail['transport']) && val("SELECT to_regclass('sm_mail_settings')") && !val("SELECT 1 FROM sm_mail_settings WHERE id = 1")) $warnings[] = 'Code mail is not set, so nobody can register (Code mail (SMTP)).';
        out(compact('warnings', 'days', 'site', 'siteDaily', 'statuses', 'domains', 'api', 'apiToday', 'apiDaily', 'clients', 'topClients', 'recent'));
    }

    // ── website checks ────────────────────────────────────────────────
    if ($r === 'checks' && $method === 'GET') {
        $per  = int_in($_GET['per'] ?? null, 10, 200, 50);
        $page = int_in($_GET['page'] ?? null, 1, 100000, 1);
        $where = ['created_at > NOW() - make_interval(days => ?)'];
        $args = [int_in($_GET['days'] ?? null, 1, 3650, 90)];
        if (($s = trim((string)($_GET['q'] ?? ''))) !== '') { $where[] = '(email ILIKE ? OR ip = ?)'; $args[] = '%' . $s . '%'; $args[] = $s; }
        if (($o = (string)($_GET['outcome'] ?? '')) !== '') { $where[] = 'outcome = ?'; $args[] = $o; }
        if (($st = (string)($_GET['status'] ?? '')) !== '') { $where[] = 'status = ?'; $args[] = $st; }
        $w = implode(' AND ', $where);
        $total = (int)val("SELECT COUNT(*) FROM sm_site_checks WHERE $w", $args);
        $cols = 'id, created_at, email, domain, outcome, status, sub_status, confidence, http_code, error_code, charged, ms, ip, user_agent, origin';
        if (($_GET['format'] ?? '') === 'csv') {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="website-checks.csv"');
            $fh = fopen('php://output', 'w');
            fputcsv($fh, explode(', ', $cols));
            $st = q("SELECT $cols FROM sm_site_checks WHERE $w ORDER BY id DESC LIMIT 50000", $args);
            while ($row = $st->fetch()) fputcsv($fh, $row);
            exit;
        }
        $rows = all("SELECT $cols FROM sm_site_checks WHERE $w ORDER BY id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $args);
        out(['total' => $total, 'page' => $page, 'per' => $per, 'rows' => $rows]);
    }

    // ── website limits (proxy settings) ───────────────────────────────
    if ($r === 'settings') {
        $pub = is_readable(PUBLIC_CFG) ? (json_decode((string)file_get_contents(PUBLIC_CFG), true) ?: []) : [];
        $view = fn(array $p) => [
            'free_per_day' => (int)($p['free_per_day'] ?? 3),
            'per_minute'   => (int)($p['per_minute'] ?? 10),
            'paused'       => !empty($p['paused']),
            'blocked_ips'  => array_values($p['blocked_ips'] ?? []),
            'configured'   => !empty($p['upstream']),
        ];
        if ($method === 'GET') out($view($pub));
        if ($method === 'PUT') {
            need_write();
            $before = $view($pub);
            if (array_key_exists('free_per_day', $body)) $pub['free_per_day'] = int_in($body['free_per_day'], 0, 1000);
            if (array_key_exists('per_minute', $body)) $pub['per_minute'] = int_in($body['per_minute'], 1, 600);
            if (array_key_exists('paused', $body)) $pub['paused'] = (bool)$body['paused'];
            if (array_key_exists('blocked_ips', $body)) {
                $ips = array_values(array_unique(array_filter(array_map('trim', (array)$body['blocked_ips']), fn($x) => filter_var($x, FILTER_VALIDATE_IP))));
                $pub['blocked_ips'] = array_slice($ips, 0, 500);
            }
            $old = umask(077);
            $ok = file_put_contents(PUBLIC_CFG, json_encode($pub, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
            umask($old);
            if ($ok === false) fail(500, 'Could not save the settings file.', 'write_failed');
            audit($me, 'site_settings', 'website', ['before' => $before, 'after' => $view($pub)]);
            out($view($pub));
        }
    }

    // ── the mailbox that sends sign-up and password codes (owner only) ──
    if ($r === 'mail' || $r === 'mailtest') {
        need_owner();
        require_once __DIR__ . '/mail-lib.php';
        $ucfg = json_decode((string)@file_get_contents(CFG_HOME . '/.saralmailer_users.json'), true) ?: [];
        if (empty($ucfg['secret'])) fail(503, 'User accounts are not set up yet (run user-setup.php).', 'not_configured');
        $saved = mail_saved($pdo, $ucfg);
        $view = fn(?array $m) => [
            'configured' => (bool)$m, 'host' => $m['host'] ?? '', 'port' => (int)($m['port'] ?? 465), 'username' => $m['username'] ?? '',
            'from_email' => $m['from_email'] ?? '', 'from_name' => $m['from_name'] ?? 'SaralMailer', 'updated_at' => $m['updated_at'] ?? null,
        ];
        if ($r === 'mail' && $method === 'GET') out($view($saved));
        if ($r === 'mail' && $method === 'PUT') {
            $host = strtolower(trim((string)($body['host'] ?? '')));
            $port = int_in($body['port'] ?? null, 1, 65535, 465);
            $user = trim((string)($body['username'] ?? ''));
            $from = trim((string)($body['from_email'] ?? '')) ?: $user;
            $name = mb_substr(trim((string)($body['from_name'] ?? '')) ?: 'SaralMailer', 0, 120);
            $pass = (string)($body['password'] ?? '');
            // an empty password keeps the saved one, but only for the same server and sign-in
            if ($pass === '' && $saved && $saved['host'] === $host && $saved['username'] === $user) $pass = $saved['password'];
            if (!preg_match('/^[a-z0-9.-]{3,190}$/', $host) || $user === '' || $pass === '') fail(400, 'Enter the SMTP server, username and password.', 'invalid_input');
            if (!filter_var($from, FILTER_VALIDATE_EMAIL)) fail(400, 'Enter a valid From address.', 'invalid_input');
            try {                                                   // signs in to the server; sends nothing
                $mail = mail_client($ucfg, ['host' => $host, 'port' => $port, 'username' => $user, 'password' => $pass, 'from' => $from, 'from_name' => $name]);
                if (!$mail->smtpConnect()) throw new RuntimeException('connection refused');
                $mail->smtpClose();
            } catch (Throwable $e) {
                fail(400, 'The mail server did not accept this: ' . mb_substr($e->getMessage(), 0, 200), 'smtp_failed');
            }
            q(MAIL_TABLE);
            q("INSERT INTO sm_mail_settings (id, host, port, username, password_sealed, from_email, from_name)
               VALUES (1, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET host = EXCLUDED.host, port = EXCLUDED.port, username = EXCLUDED.username,
                 password_sealed = EXCLUDED.password_sealed, from_email = EXCLUDED.from_email, from_name = EXCLUDED.from_name, updated_at = NOW()",
                [$host, $port, $user, seal($ucfg, $pass), $from, $name]);
            audit($me, 'mail_settings', $from, ['host' => $host, 'port' => $port, 'username' => $user]);
            out($view(mail_saved($pdo, $ucfg)));
        }
        if ($r === 'mailtest' && $method === 'POST') {
            $to = trim((string)($body['to'] ?? ''));
            if (!filter_var($to, FILTER_VALIDATE_EMAIL)) fail(400, 'Enter the address to send the test to.', 'invalid_input');
            if (!$saved) fail(400, 'Save the mail settings first.', 'not_configured');
            try {
                $mail = mail_client($ucfg, $saved);
                $mail->addAddress($to);
                $mail->Subject = 'SaralMailer test mail';
                $mail->Body = "This is a test of the mailbox that sends SaralMailer's sign-up codes.\n";
                $mail->send();
            } catch (Throwable $e) {
                fail(502, 'The mail could not be sent: ' . mb_substr($e->getMessage(), 0, 200), 'smtp_failed');
            }
            audit($me, 'mail_test', $to);
            out(['ok' => true]);
        }
    }

    // ── online payment: the Razorpay keys, and what was bought (owner only) ──
    if ($r === 'pay') {
        need_owner();
        require_once __DIR__ . '/mail-lib.php';
        require_once __DIR__ . '/pay-lib.php';
        $ucfg = json_decode((string)@file_get_contents(CFG_HOME . '/.saralmailer_users.json'), true) ?: [];
        if (empty($ucfg['secret']) || !pay_ready($pdo)) fail(503, 'Payments are not set up yet (run user-setup.php).', 'not_configured');
        $view = function () use ($pdo, $ucfg) {
            $k = pay_keys($pdo, $ucfg);
            return ['configured' => (bool)$k, 'key_id' => $k['key_id'] ?? '', 'updated_at' => $k['updated_at'] ?? null,
                'orders' => all("SELECT o.id, c.name, c.contact_email AS email, o.plan, o.period, o.total_paise, o.gst_paise, o.status,
                                        o.rzp_order_id AS order_id, o.rzp_payment_id AS payment_id, o.created_at, o.paid_until
                                   FROM sm_orders o JOIN api_clients c ON c.id = o.client_id ORDER BY o.id DESC LIMIT 200")];
        };
        if ($method === 'GET') out($view());
        if ($method === 'PUT') {
            $id = trim((string)($body['key_id'] ?? ''));
            $secret = trim((string)($body['key_secret'] ?? ''));
            $saved = pay_keys($pdo, $ucfg);
            if ($id === '' && $secret === '') {                      // both empty: online payment off
                q('DELETE FROM sm_pay_settings');
                audit($me, 'pay_settings', 'off');
                out($view());
            }
            if ($secret === '' && $saved && $saved['key_id'] === $id) $secret = $saved['secret'];
            if (!preg_match('/^rzp_(test|live)_[A-Za-z0-9]{6,40}$/', $id) || $secret === '') fail(400, 'Enter the Razorpay Key ID (rzp_…) and Key Secret.', 'invalid_input');
            [$status] = razorpay($ucfg, ['key_id' => $id, 'secret' => $secret], 'GET', '/orders?count=1');   // reads only
            if ($status !== 200) fail(400, $status === 401 ? 'Razorpay did not accept these keys.' : 'Razorpay could not be reached. Try again.', 'gateway');
            q("INSERT INTO sm_pay_settings (id, key_id, secret_sealed) VALUES (1, ?, ?)
               ON CONFLICT (id) DO UPDATE SET key_id = EXCLUDED.key_id, secret_sealed = EXCLUDED.secret_sealed, updated_at = NOW()", [$id, seal($ucfg, $secret)]);
            audit($me, 'pay_settings', $id);
            out($view());
        }
    }

    // ── API clients ───────────────────────────────────────────────────
    $LIMITS = [
        'rate_limit_per_min'  => [1, 100000],
        'daily_quota'         => [1, 100000000],
        'max_emails_per_bulk' => [1, 500000],
        'max_active_bulk'     => [1, 100],
        'max_pending_single'  => [1, 5000],
    ];
    $PLANS = ['free', 'starter', 'professional', 'enterprise', 'custom'];
    $newKey = function (int $clientId, string $label) {
        $secret = rtrim(strtr(base64_encode(random_bytes(30)), '+/', 'AB'), '=');
        $key = 'vk_live_' . $secret;                                   // same format as the API's own keys
        $id = val("INSERT INTO api_keys (client_id, key_prefix, key_hash, label) VALUES (?, ?, ?, ?) RETURNING id",
            [$clientId, substr($key, 0, 12), hash('sha256', $key), $label !== '' ? mb_substr($label, 0, 80) : null]);
        return ['id' => (int)$id, 'key' => $key, 'prefix' => substr($key, 0, 12)];
    };

    if ($r === 'clients' && $method === 'GET') {
        $status = (string)($_GET['status'] ?? '');
        $where = $status !== '' ? 'c.status = ?' : "c.status <> 'removed'";
        $rows = all(
            "SELECT c.id, c.name, c.contact_email, c.status, c.rate_limit_per_min, c.daily_quota, c.max_emails_per_bulk,
                    c.max_active_bulk, c.max_pending_single, c.created_at, c.crm_user_id,
                    CASE WHEN c.used_day = (NOW() AT TIME ZONE 'Asia/Kolkata')::date OR c.used_day = CURRENT_DATE THEN c.used_today ELSE 0 END AS used_today,
                    m.plan,
                    (SELECT COUNT(*) FROM api_keys k WHERE k.client_id = c.id AND k.status = 'active') AS keys,
                    (SELECT MAX(last_used_at) FROM api_keys k WHERE k.client_id = c.id) AS last_used_at,
                    (SELECT COALESCE(SUM(emails), 0) FROM api_usage_hourly u WHERE u.client_id = c.id AND u.hour > NOW() - INTERVAL '30 days') AS emails_30d
               FROM api_clients c LEFT JOIN sm_client_meta m ON m.client_id = c.id
              WHERE $where ORDER BY c.id DESC", $status !== '' ? [$status] : []);
        out(['clients' => $rows]);
    }

    if ($r === 'clients' && $method === 'POST') {
        need_write();
        $name = trim((string)($body['name'] ?? ''));
        if ($name === '') fail(400, 'Give the client a name.', 'invalid_input');
        $email = trim((string)($body['contact_email'] ?? ''));
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) fail(400, 'The contact email is not valid.', 'invalid_input');
        $v = [];
        foreach ($LIMITS as $col => [$lo, $hi]) $v[$col] = int_in($body[$col] ?? null, $lo, $hi, null);
        $id = (int)val(
            "INSERT INTO api_clients (name, contact_email, notes, rate_limit_per_min, daily_quota, max_emails_per_bulk, max_active_bulk, max_pending_single)
             VALUES (?, ?, ?, COALESCE(?, 10), COALESCE(?, 100), COALESCE(?, 100), COALESCE(?, 1), COALESCE(?, 20)) RETURNING id",
            [mb_substr($name, 0, 120), $email ?: null, ($body['notes'] ?? '') ?: null,
             $v['rate_limit_per_min'], $v['daily_quota'], $v['max_emails_per_bulk'], $v['max_active_bulk'], $v['max_pending_single']]
        );
        $plan = in_array($body['plan'] ?? '', $PLANS, true) ? $body['plan'] : 'custom';
        q("INSERT INTO sm_client_meta (client_id, plan) VALUES (?, ?) ON CONFLICT (client_id) DO UPDATE SET plan = EXCLUDED.plan, updated_at = NOW()", [$id, $plan]);
        $key = $newKey($id, 'default');
        audit($me, 'client_create', "client #$id $name", ['plan' => $plan] + array_filter($v, fn($x) => $x !== null));
        out(['id' => $id, 'key' => $key['key'], 'key_prefix' => $key['prefix']], 201);
    }

    if ($r === 'client' && $method === 'GET') {
        $id = int_in($_GET['id'] ?? null, 1, PHP_INT_MAX);
        $c = one("SELECT c.*, m.plan FROM api_clients c LEFT JOIN sm_client_meta m ON m.client_id = c.id WHERE c.id = ?", [$id]);
        if (!$c) fail(404, 'No such client.', 'not_found');
        unset($c['used_day']);
        $keys = all("SELECT id, key_prefix, label, status, created_at, last_used_at, revoked_at FROM api_keys WHERE client_id = ? ORDER BY id DESC", [$id]);
        $usage = all(
            "SELECT (hour AT TIME ZONE 'Asia/Kolkata')::date AS day, SUM(requests) AS requests, SUM(emails) AS emails, SUM(errors) AS errors, SUM(rate_limited) AS rate_limited
               FROM api_usage_hourly WHERE client_id = ? AND hour > NOW() - INTERVAL '30 days' GROUP BY 1 ORDER BY 1", [$id]);
        $jobs = all("SELECT public_id, kind, status, total, done, valid, invalid, created_at, completed_at FROM api_jobs WHERE client_id = ? ORDER BY id DESC LIMIT 10", [$id]);
        out(['client' => $c, 'keys' => $keys, 'usage' => $usage, 'jobs' => $jobs]);
    }

    if ($r === 'client' && $method === 'PUT') {
        need_write();
        $id = int_in($_GET['id'] ?? null, 1, PHP_INT_MAX);
        $c = one("SELECT * FROM api_clients WHERE id = ?", [$id]);
        if (!$c) fail(404, 'No such client.', 'not_found');
        $sets = []; $args = []; $changes = [];
        foreach ($LIMITS as $col => [$lo, $hi]) {
            if (array_key_exists($col, $body)) { $sets[] = "$col = ?"; $args[] = $changes[$col] = int_in($body[$col], $lo, $hi); }
        }
        if (isset($body['name']) && trim((string)$body['name']) !== '') { $sets[] = 'name = ?'; $args[] = $changes['name'] = mb_substr(trim((string)$body['name']), 0, 120); }
        if (array_key_exists('contact_email', $body)) {
            $em = trim((string)$body['contact_email']);
            if ($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) fail(400, 'The contact email is not valid.', 'invalid_input');
            $sets[] = 'contact_email = ?'; $args[] = $changes['contact_email'] = $em ?: null;
        }
        if (array_key_exists('notes', $body)) { $sets[] = 'notes = ?'; $args[] = ($body['notes'] ?? '') ?: null; $changes['notes'] = '…'; }
        if (isset($body['status']) && in_array($body['status'], ['active', 'suspended'], true)) { $sets[] = 'status = ?'; $args[] = $changes['status'] = $body['status']; }
        if (isset($body['reset_today'])) { $sets[] = 'used_today = 0'; $changes['reset_today'] = true; }
        if ($sets) { $args[] = $id; q("UPDATE api_clients SET " . implode(', ', $sets) . " WHERE id = ?", $args); }
        if (isset($body['plan']) && in_array($body['plan'], $PLANS, true)) {
            q("INSERT INTO sm_client_meta (client_id, plan) VALUES (?, ?) ON CONFLICT (client_id) DO UPDATE SET plan = EXCLUDED.plan, updated_at = NOW()", [$id, $body['plan']]);
            $changes['plan'] = $body['plan'];
        }
        if (!$changes) fail(400, 'Nothing to change.', 'invalid_input');
        // limits set by hand stay: a bought plan no longer ends them
        if (array_intersect_key($changes, $LIMITS + ['plan' => 1]) && val("SELECT to_regclass('sm_subscriptions')")) q('DELETE FROM sm_subscriptions WHERE client_id = ?', [$id]);
        audit($me, isset($changes['status']) && count($changes) === 1 ? 'client_' . $changes['status'] : 'client_update', "client #$id {$c['name']}", $changes);
        out(['ok' => true]);
    }

    // Remove = the API's own meaning: client marked removed, keys revoked, unfinished jobs cancelled; results kept.
    if ($r === 'client' && $method === 'DELETE') {
        need_write();
        $id = int_in($_GET['id'] ?? null, 1, PHP_INT_MAX);
        $c = one("SELECT id, name FROM api_clients WHERE id = ? AND status <> 'removed'", [$id]);
        if (!$c) fail(404, 'No such client.', 'not_found');
        q("UPDATE api_clients SET status = 'removed' WHERE id = ?", [$id]);
        $keys = q("UPDATE api_keys SET status = 'revoked', revoked_at = COALESCE(revoked_at, NOW()) WHERE client_id = ? AND status = 'active'", [$id])->rowCount();
        $jobs = q("UPDATE api_jobs SET status = 'cancelled', completed_at = COALESCE(completed_at, NOW()), error = COALESCE(error, 'client removed') WHERE client_id = ? AND status = 'processing'", [$id])->rowCount();
        audit($me, 'client_remove', "client #$id {$c['name']}", ['keys_revoked' => $keys, 'jobs_cancelled' => $jobs]);
        out(['ok' => true, 'keys_revoked' => $keys, 'jobs_cancelled' => $jobs]);
    }

    if ($r === 'keys' && $method === 'POST') {
        need_write();
        $cid = int_in($_GET['client_id'] ?? null, 1, PHP_INT_MAX);
        $c = one("SELECT id, name FROM api_clients WHERE id = ? AND status <> 'removed'", [$cid]);
        if (!$c) fail(404, 'No such client.', 'not_found');
        $key = $newKey($cid, trim((string)($body['label'] ?? '')));
        audit($me, 'key_create', "client #$cid {$c['name']}", ['key' => $key['prefix'] . '…']);
        out(['id' => $key['id'], 'key' => $key['key'], 'key_prefix' => $key['prefix']], 201);
    }

    if ($r === 'keys' && $method === 'DELETE') {
        need_write();
        $kid = int_in($_GET['id'] ?? null, 1, PHP_INT_MAX);
        $k = one("SELECT k.id, k.key_prefix, c.id AS cid, c.name FROM api_keys k JOIN api_clients c ON c.id = k.client_id WHERE k.id = ?", [$kid]);
        if (!$k) fail(404, 'No such key.', 'not_found');
        q("UPDATE api_keys SET status = 'revoked', revoked_at = COALESCE(revoked_at, NOW()) WHERE id = ?", [$kid]);
        audit($me, 'key_revoke', "client #{$k['cid']} {$k['name']}", ['key' => $k['key_prefix'] . '…']);
        out(['ok' => true]);
    }

    // ── website accounts (saralmailer.com/app). Limits and status are the client's: changed with PUT ?r=client ──
    if ($r === 'users' && $method === 'GET') {
        if (!val("SELECT to_regclass('sm_users')")) out(['users' => []]);      // user-setup.php not run yet
        out(['users' => all(
            "SELECT u.id, u.name, u.email, u.created_at, u.last_login_at, c.id AS client_id, c.status, c.daily_quota, c.max_emails_per_bulk,
                    CASE WHEN c.used_day = CURRENT_DATE THEN c.used_today ELSE 0 END AS used_today, m.plan
               FROM sm_users u JOIN api_clients c ON c.id = u.client_id LEFT JOIN sm_client_meta m ON m.client_id = c.id
              ORDER BY u.id DESC LIMIT 2000")]);
    }

    // ── admins (owner only) ───────────────────────────────────────────
    if ($r === 'admins' && $method === 'GET') {
        need_owner();
        out(['admins' => all("SELECT id, username, name, role, status, created_at, last_login_at FROM sm_admins ORDER BY id")]);
    }
    if ($r === 'admins' && $method === 'POST') {
        need_owner();
        $u = strtolower(trim((string)($body['username'] ?? '')));
        if (!preg_match('/^[a-z0-9._-]{3,60}$/', $u)) fail(400, 'Username: 3–60 letters, numbers, dots, dashes.', 'invalid_input');
        $role = in_array($body['role'] ?? '', ['admin', 'viewer'], true) ? $body['role'] : 'admin';
        $pw = (string)($body['password'] ?? '');
        if (strlen($pw) < 10) fail(400, 'Use a password of at least 10 characters.', 'weak_password');
        if (one("SELECT id FROM sm_admins WHERE lower(username) = ?", [$u])) fail(409, 'That username is taken.', 'taken');
        $id = (int)val("INSERT INTO sm_admins (username, name, password_hash, role) VALUES (?, ?, ?, ?) RETURNING id",
            [$u, mb_substr(trim((string)($body['name'] ?? '')), 0, 120) ?: null, password_hash($pw, PASSWORD_DEFAULT), $role]);
        audit($me, 'admin_create', $u, ['role' => $role]);
        out(['id' => $id], 201);
    }
    if ($r === 'admin' && $method === 'PUT') {
        need_owner();
        $id = int_in($_GET['id'] ?? null, 1, PHP_INT_MAX);
        if ($id === $me['id']) fail(400, 'You cannot change your own role or status.', 'invalid_input');
        $a = one("SELECT id, username FROM sm_admins WHERE id = ?", [$id]);
        if (!$a) fail(404, 'No such admin.', 'not_found');
        $ch = [];
        if (isset($body['status']) && in_array($body['status'], ['active', 'disabled'], true)) { q("UPDATE sm_admins SET status = ? WHERE id = ?", [$body['status'], $id]); $ch['status'] = $body['status']; }
        if (isset($body['role']) && in_array($body['role'], ['admin', 'viewer'], true)) { q("UPDATE sm_admins SET role = ? WHERE id = ?", [$body['role'], $id]); $ch['role'] = $body['role']; }
        if (!empty($body['password'])) {
            if (strlen((string)$body['password']) < 10) fail(400, 'Use at least 10 characters.', 'weak_password');
            q("UPDATE sm_admins SET password_hash = ? WHERE id = ?", [password_hash((string)$body['password'], PASSWORD_DEFAULT), $id]);
            // a reset password also clears two-step sign-in: the way back in for a lost phone
            if (val("SELECT to_jsonb(a) ? 'totp_sealed' FROM sm_admins a WHERE id = ?", [$id])) q("UPDATE sm_admins SET totp_sealed = NULL, totp_pending = NULL WHERE id = ?", [$id]);
            $ch['password'] = 'reset';
        }
        if (($ch['status'] ?? '') === 'disabled' || isset($ch['password'])) q("DELETE FROM sm_sessions WHERE admin_id = ?", [$id]);
        audit($me, 'admin_update', $a['username'], $ch);
        out(['ok' => true]);
    }

    // ── audit log ─────────────────────────────────────────────────────
    if ($r === 'audit' && $method === 'GET') {
        $page = int_in($_GET['page'] ?? null, 1, 100000, 1);
        $total = (int)val("SELECT COUNT(*) FROM sm_audit");
        $rows = all("SELECT id, created_at, admin_name, action, target, detail, ip FROM sm_audit ORDER BY id DESC LIMIT 50 OFFSET " . (($page - 1) * 50));
        out(['total' => $total, 'page' => $page, 'rows' => $rows]);
    }

    fail(404, 'Unknown request.', 'not_found');
} catch (Throwable $e) {
    error_log('saralmailer admin: ' . $e->getMessage() . ' @' . $e->getLine());
    fail(500, 'Something went wrong. Please try again.', 'server_error');
}
