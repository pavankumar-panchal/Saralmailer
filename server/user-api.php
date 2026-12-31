<?php
/**
 * SaralMailer user API: the account area at saralmailer.com/app/.
 *
 * A user is an ordinary client of the validation API (api_clients) with a sign-in of their own (sm_users). The daily limit,
 * the bulk jobs and the results are the API's: this file signs people in and passes their checks on with their own key,
 * which never reaches the browser. An admin raises a user's limit in the admin console (Users).
 *
 *   POST ?r=signup {name,email,password}     mails a 6-digit code        POST ?r=verify {email,code}            creates the account
 *   POST ?r=login  {email,password}                                      POST ?r=forgot {email}                 mails a code
 *   POST ?r=reset  {email,code,password}
 *   signed in ("Authorization: Bearer <token>"):
 *   GET  ?r=me        POST ?r=logout        POST ?r=password {current,next}
 *   POST ?r=profile {name}   POST ?r=delete {password}   removes the account and everything it checked
 *   POST ?r=apikey    a new personal API key, shown once (the one made before stops working)
 *   POST ?r=validate {email}                GET ?r=check&id=val_…
 *   GET  ?r=history&page=&kind=&filter=&q=&format=csv      every address this account has checked
 *   GET  ?r=jobs      POST ?r=bulk (multipart "file", or {emails:[…],name})
 *   GET  ?r=job&id=   GET ?r=results&id=&page=&filter=&format=csv        POST ?r=cancel {id}
 *   GET  ?r=plans     POST ?r=order {plan,period}     POST ?r=payment {order_id,payment_id,signature}      (pay-lib.php)
 *
 * Config, outside the web root: ~/.saralmailer_admin.json (database) and ~/.saralmailer_users.json
 * (api_base, secret, mail, origins) — both written by user-setup.php.
 */

declare(strict_types=1);

// SARALMAILER_HOME: where the config files are on a local machine; on the server they sit two folders up
define('CFG_HOME', getenv('SARALMAILER_HOME') ?: __DIR__ . '/../..');
const DB_CFG   = CFG_HOME . '/.saralmailer_admin.json';
const USER_CFG = CFG_HOME . '/.saralmailer_users.json';
const SESSION_DAYS  = 7;
const CODE_MINUTES  = 10;
const CODE_TRIES    = 5;
const MAX_UPLOAD    = 5 * 1024 * 1024;
require __DIR__ . '/mail-lib.php';
require __DIR__ . '/pay-lib.php';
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
function read_json(string $file): array {
    return is_readable($file) ? (json_decode((string)file_get_contents($file), true) ?: []) : [];
}

$db  = read_json(DB_CFG)['db'] ?? null;
$cfg = read_json(USER_CFG);
if (!$db || empty($cfg['secret']) || empty($cfg['api_base'])) fail(503, 'Accounts are not set up yet. Please try again later.', 'not_configured');

// ── CORS ──────────────────────────────────────────────────────────────
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    if (!in_array($origin, $cfg['origins'] ?? [], true)) fail(403, 'Origin not allowed.', 'origin_not_allowed');
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Authorization, Content-Type');
    header('Access-Control-Max-Age: 600');
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') { http_response_code(204); exit; }

try {
    $pdo = new PDO("pgsql:host={$db['host']};port={$db['port']};dbname={$db['name']}", $db['user'], $db['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    error_log('saralmailer users db: ' . $e->getMessage());
    fail(503, 'The service is temporarily unavailable. Please try again shortly.', 'db_unavailable');
}
function q(string $sql, array $args = []): PDOStatement { global $pdo; $s = $pdo->prepare($sql); $s->execute($args); return $s; }
function one(string $sql, array $args = []): ?array { $r = q($sql, $args)->fetch(); return $r === false ? null : $r; }
function val(string $sql, array $args = []) { return q($sql, $args)->fetchColumn(); }

$ip   = $_SERVER['REMOTE_ADDR'] ?? '';
$r    = (string)($_GET['r'] ?? '');
$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) $body = [];

// ── helpers ───────────────────────────────────────────────────────────

/** At most $max of these in $seconds for this key; the attempt is counted. */
function throttle(string $key, int $max, int $seconds, string $message): void {
    $n = (int)val('SELECT COUNT(*) FROM sm_user_attempts WHERE k = ? AND at > NOW() - make_interval(secs => ?)', [$key, $seconds]);
    if ($n >= $max) fail(429, $message, 'too_many_attempts');
    q('INSERT INTO sm_user_attempts (k) VALUES (?)', [$key]);
}
/** One account per mailbox: "+tag" (and, at Gmail, dots) reach the same inbox. */
function mailbox_key(string $email): string {
    [$local, $domain] = explode('@', strtolower($email), 2);
    $local = explode('+', $local, 2)[0];
    if ($domain === 'gmail.com' || $domain === 'googlemail.com') { $local = str_replace('.', '', $local); $domain = 'gmail.com'; }
    return $local . '@' . $domain;
}
function clean_email($v): string {
    $e = strtolower(trim((string)$v));
    if (strlen($e) > 150 || !filter_var($e, FILTER_VALIDATE_EMAIL)) fail(400, 'Enter a valid email address.', 'invalid_input');
    return $e;
}
function clean_password($v, string $email = ''): string {
    $p = (string)$v;
    if (strlen($p) < 8 || strlen($p) > 200) fail(400, 'Use a password of at least 8 characters.', 'weak_password');
    if ($why = sm_weak_password($p, $email)) fail(400, $why, 'weak_password');
    return $p;
}
/** Tells the owner of the account that its password changed. A mail problem never undoes the change. */
function notice_password(array $cfg, string $email): void {
    try {
        send_mail($cfg, $email, 'Your SaralMailer password was changed',
            "The password of your SaralMailer account was just changed, and other devices were signed out.\n\nIf this was not you, use \"Forgot password?\" on the sign-in page now and contact support.\n");
    } catch (Throwable $e) {
        error_log('saralmailer notice mail: ' . $e->getMessage());
    }
}

function send_mail(array $cfg, string $to, string $subject, string $text): void {
    global $pdo;
    $m = mail_saved($pdo, $cfg) ?? ($cfg['mail'] ?? []);           // the admin's setting wins over the config file
    if (($m['transport'] ?? '') === 'file') {                       // local testing: written, not sent
        file_put_contents($m['path'], json_encode(['to' => $to, 'subject' => $subject, 'text' => $text]) . "\n", FILE_APPEND | LOCK_EX);
        return;
    }
    $mail = mail_client($cfg, $m);
    $mail->addAddress($to);
    $mail->Subject = $subject;
    $mail->Body = $text;
    $mail->send();
}

/** The addresses in a CSV or one-per-line file, read as the validation API reads it: the "email" column, else the first with an @. */
function csv_addresses(string $file): array {
    $fh = fopen($file, 'r');
    if (!$fh) return [];
    $out = [];
    $col = null;
    $first = true;
    while (($row = fgetcsv($fh, 4096, ',', '"', '\\')) !== false) {
        if ($row === [null]) continue;
        $at = null;
        foreach ($row as $i => $c) if (strpos((string)$c, '@') !== false) { $at = $i; break; }
        if ($first) {
            $first = false;
            if ($at === null) {                                     // a header row
                foreach ($row as $i => $c) {
                    $h = strtolower(trim(preg_replace('/^\xEF\xBB\xBF/', '', (string)$c)));
                    if (in_array($h, ['email', 'e-mail', 'email address', 'emailaddress', 'mail', 'email_id', 'emailid'], true)) { $col = $i; break; }
                }
                $col = $col ?? 0;
                continue;
            }
        }
        $col = $col ?? $at ?? 0;
        if (isset($row[$col])) $out[] = (string)$row[$col];
    }
    fclose($fh);
    return $out;
}
/** Trimmed, without blanks and repeats (the same address is checked, and counted, once). Order is kept. */
function unique_addresses(array $found): array {
    $out = [];
    foreach ($found as $e) {
        $e = trim(preg_replace('/^\xEF\xBB\xBF/', '', (string)$e), " \t\n\r\0\x0B\"'<>,;");
        if ($e !== '') $out[strtolower($e)] ??= $e;
    }
    return array_values($out);
}

/** A new code for this address (the older one stops working), mailed to it. */
function send_code(array $cfg, string $email, string $purpose, array $data): void {
    global $ip;
    throttle("code:$email", 3, 3600, 'Too many codes were requested for this address. Try again in an hour.');
    throttle("codeip:$ip", 10, 3600, 'Too many codes were requested. Try again in an hour.');
    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    q('DELETE FROM sm_user_codes WHERE (email = ? AND purpose = ?) OR expires_at < NOW()', [$email, $purpose]);
    q('INSERT INTO sm_user_codes (email, purpose, code_hash, data, expires_at) VALUES (?, ?, ?, ?, NOW() + make_interval(mins => ?))',
        [$email, $purpose, hash_hmac('sha256', $code, $cfg['secret']), json_encode($data), CODE_MINUTES]);
    try {
        $what = $purpose === 'signup' ? 'confirm your SaralMailer account' : 'set a new SaralMailer password';
        send_mail($cfg, $email, "$code is your SaralMailer code",
            "Use this code to $what:\n\n    $code\n\nIt works for " . CODE_MINUTES . " minutes. If you did not ask for it, ignore this mail.\n");
    } catch (Throwable $e) {
        error_log('saralmailer code mail: ' . $e->getMessage());
        q('DELETE FROM sm_user_codes WHERE email = ? AND purpose = ?', [$email, $purpose]);
        fail(503, 'We could not send the code just now. Please try again in a few minutes.', 'mail_failed');
    }
}

/** The code's stored data, if the code is right; a few wrong tries and it is gone. */
function take_code(array $cfg, string $email, string $purpose, $code): array {
    $row = one('UPDATE sm_user_codes SET tries = tries + 1 WHERE email = ? AND purpose = ? AND expires_at > NOW() RETURNING *', [$email, $purpose]);
    if (!$row || (int)$row['tries'] > CODE_TRIES) fail(400, 'This code is no longer valid. Ask for a new one.', 'code_expired');
    if (!hash_equals($row['code_hash'], hash_hmac('sha256', trim((string)$code), $cfg['secret']))) fail(400, 'That code is not right.', 'bad_code');
    q('DELETE FROM sm_user_codes WHERE email = ? AND purpose = ?', [$email, $purpose]);
    return json_decode((string)$row['data'], true) ?: [];
}

/** What the page shows about the signed-in person: limits and today's use come from the API's own row. */
function account(int $userId): array {
    global $pdo;
    pay_expire($pdo, (int)val('SELECT client_id FROM sm_users WHERE id = ?', [$userId]));
    $u = one("SELECT u.id, u.name, u.email, c.daily_quota, c.max_emails_per_bulk, c.status,
                     CASE WHEN c.used_day = CURRENT_DATE THEN c.used_today ELSE 0 END AS used_today, m.plan
                FROM sm_users u JOIN api_clients c ON c.id = u.client_id LEFT JOIN sm_client_meta m ON m.client_id = c.id
               WHERE u.id = ?", [$userId]);
    return [
        'name' => $u['name'], 'email' => $u['email'], 'plan' => $u['plan'] ?? 'free', 'status' => $u['status'],
        'daily_limit' => (int)$u['daily_quota'], 'used_today' => (int)$u['used_today'],
        'remaining' => max(0, (int)$u['daily_quota'] - (int)$u['used_today']), 'max_per_upload' => (int)$u['max_emails_per_bulk'],
    ];
}

function start_session(int $userId): void {
    global $ip;
    $token = bin2hex(random_bytes(32));
    q('INSERT INTO sm_user_sessions (token_hash, user_id, expires_at, ip) VALUES (?, ?, NOW() + make_interval(days => ?), ?)',
        [hash('sha256', $token), $userId, SESSION_DAYS, $ip]);
    q('UPDATE sm_users SET last_login_at = NOW() WHERE id = ?', [$userId]);
    q('DELETE FROM sm_user_sessions WHERE expires_at < NOW()');
    q("DELETE FROM sm_user_attempts WHERE at < NOW() - INTERVAL '2 days'");
    out(['token' => $token, 'user' => account($userId)]);
}

try {
    // ── without a session ─────────────────────────────────────────────
    if ($r === 'challenge' && $method === 'GET') out(sm_challenge('account'));
    if ($method === 'POST' && in_array($r, ['signup', 'login', 'forgot'], true)) {
        // "website" is a field no person sees: whatever fills it in is a script
        if (!empty($body['website'])) fail(403, 'The security check did not pass. Please try again.', 'bot_check');
        sm_require_proof('account', $body['pow'] ?? '');
    }

    if ($r === 'signup' && $method === 'POST') {
        $email = clean_email($body['email'] ?? '');
        $name = trim((string)($body['name'] ?? ''));
        if ($name === '' || mb_strlen($name) > 120) fail(400, 'Enter your name.', 'invalid_input');
        $pw = clean_password($body['password'] ?? '', $email);
        if (sm_disposable($email)) fail(400, 'Temporary email addresses cannot be used. Sign up with your work or personal email.', 'disposable_email');
        if (one('SELECT id FROM sm_users WHERE mailbox = ?', [mailbox_key($email)])) fail(409, 'There is already an account for this email. Sign in instead.', 'exists');
        // deleting and signing up again must not hand out a fresh day of free checks
        if (val("SELECT 1 FROM sm_user_attempts WHERE k = ? AND at > NOW() - INTERVAL '1 day'", ['deleted:' . mailbox_key($email)])) fail(429, 'This account was just deleted. You can create it again tomorrow.', 'recently_deleted');
        send_code($cfg, $email, 'signup', ['name' => $name, 'hash' => password_hash($pw, PASSWORD_DEFAULT)]);
        out(['ok' => true]);
    }

    if ($r === 'verify' && $method === 'POST') {
        $email = clean_email($body['email'] ?? '');
        $data = take_code($cfg, $email, 'signup', $body['code'] ?? '');
        throttle("acct:$ip", 5, 86400, 'Too many new accounts from your network today. Please try again tomorrow.');
        $pdo->beginTransaction();
        try {
            $client = (int)val('INSERT INTO api_clients (name, contact_email, notes, rate_limit_per_min, daily_quota, max_emails_per_bulk, max_active_bulk, max_pending_single)
                                VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id',
                [$data['name'], $email, 'SaralMailer website account', FREE['rate_limit_per_min'], FREE['daily_quota'], FREE['max_emails_per_bulk'], FREE['max_active_bulk'], FREE['max_pending_single']]);
            q("INSERT INTO sm_client_meta (client_id, plan) VALUES (?, 'free')", [$client]);
            $key = 'vk_live_' . rtrim(strtr(base64_encode(random_bytes(30)), '+/', 'AB'), '=');
            q("INSERT INTO api_keys (client_id, key_prefix, key_hash, label) VALUES (?, ?, ?, 'website account')", [$client, substr($key, 0, 12), hash('sha256', $key)]);
            $id = (int)val('INSERT INTO sm_users (email, mailbox, name, password_hash, client_id, api_key_sealed) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
                [$email, mailbox_key($email), $data['name'], $data['hash'], $client, seal($cfg, $key)]);
            $pdo->commit();
        } catch (PDOException $e) {
            $pdo->rollBack();
            if ($e->getCode() === '23505') fail(409, 'There is already an account for this email. Sign in instead.', 'exists');
            throw $e;
        }
        start_session($id);
    }

    if ($r === 'login' && $method === 'POST') {
        $email = clean_email($body['email'] ?? '');
        throttle("login:$ip", 20, 900, 'Too many sign-in attempts. Try again in 15 minutes.');
        throttle("loginfor:$email", 8, 900, 'Too many sign-in attempts. Try again in 15 minutes.');
        $u = one('SELECT u.id, u.password_hash, c.status FROM sm_users u JOIN api_clients c ON c.id = u.client_id WHERE u.email = ?', [$email]);
        if (!$u || !password_verify((string)($body['password'] ?? ''), $u['password_hash'])) {
            usleep(400000);
            fail(401, 'Wrong email or password.', 'bad_credentials');
        }
        if ($u['status'] === 'removed') fail(403, 'This account has been closed. Please contact support.', 'closed');
        q('DELETE FROM sm_user_attempts WHERE k = ?', ["loginfor:$email"]);
        start_session((int)$u['id']);
    }

    if ($r === 'forgot' && $method === 'POST') {
        $email = clean_email($body['email'] ?? '');
        if (one('SELECT id FROM sm_users WHERE email = ?', [$email])) send_code($cfg, $email, 'reset', []);
        out(['ok' => true]);                                       // the same answer whether or not there is an account
    }

    if ($r === 'reset' && $method === 'POST') {
        $email = clean_email($body['email'] ?? '');
        $pw = clean_password($body['password'] ?? '', $email);
        take_code($cfg, $email, 'reset', $body['code'] ?? '');
        $id = (int)val('UPDATE sm_users SET password_hash = ? WHERE email = ? RETURNING id', [password_hash($pw, PASSWORD_DEFAULT), $email]);
        q('DELETE FROM sm_user_sessions WHERE user_id = ?', [$id]);
        notice_password($cfg, $email);
        start_session($id);
    }

    // ── session ───────────────────────────────────────────────────────
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (!$auth && function_exists('getallheaders')) $auth = array_change_key_case(getallheaders(), CASE_LOWER)['authorization'] ?? '';
    $token = preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim((string)$auth), $m) ? strtolower($m[1]) : '';
    $me = $token ? one("SELECT u.*, c.status AS client_status FROM sm_user_sessions s JOIN sm_users u ON u.id = s.user_id JOIN api_clients c ON c.id = u.client_id
                         WHERE s.token_hash = ? AND s.expires_at > NOW() AND c.status <> 'removed'", [hash('sha256', $token)]) : null;
    if (!$me) fail(401, 'Please sign in again.', 'unauthorized');
    $uid = (int)$me['id'];

    if ($r === 'me' && $method === 'GET') out(['user' => account($uid)]);

    if ($r === 'logout' && $method === 'POST') {
        q('DELETE FROM sm_user_sessions WHERE token_hash = ?', [hash('sha256', $token)]);
        out(['ok' => true]);
    }

    if ($r === 'password' && $method === 'POST') {
        throttle("pw:$uid", 8, 900, 'Too many attempts. Try again in 15 minutes.');
        if (!password_verify((string)($body['current'] ?? ''), $me['password_hash'])) fail(400, 'The current password is wrong.', 'bad_password');
        q('UPDATE sm_users SET password_hash = ? WHERE id = ?', [password_hash(clean_password($body['next'] ?? '', $me['email']), PASSWORD_DEFAULT), $uid]);
        q('DELETE FROM sm_user_sessions WHERE user_id = ? AND token_hash <> ?', [$uid, hash('sha256', $token)]);
        notice_password($cfg, $me['email']);
        out(['ok' => true]);
    }

    // where else this account is signed in, and signing all of those out
    if ($r === 'sessions' && $method === 'GET')
        out(['others' => (int)val('SELECT COUNT(*) FROM sm_user_sessions WHERE user_id = ? AND token_hash <> ? AND expires_at > NOW()', [$uid, hash('sha256', $token)])]);
    if ($r === 'signout_others' && $method === 'POST') {
        q('DELETE FROM sm_user_sessions WHERE user_id = ? AND token_hash <> ?', [$uid, hash('sha256', $token)]);
        out(['others' => 0]);
    }

    if ($r === 'profile' && $method === 'POST') {
        $name = trim((string)($body['name'] ?? ''));
        if ($name === '' || mb_strlen($name) > 120) fail(400, 'Enter your name.', 'invalid_input');
        q('UPDATE sm_users SET name = ? WHERE id = ?', [$name, $uid]);
        q('UPDATE api_clients SET name = ? WHERE id = ?', [$name, $me['client_id']]);
        out(['user' => account($uid)]);
    }

    if ($r === 'delete' && $method === 'POST') {
        throttle("pw:$uid", 8, 900, 'Too many attempts. Try again in 15 minutes.');
        if (!password_verify((string)($body['password'] ?? ''), $me['password_hash'])) fail(400, 'The password is wrong.', 'bad_password');
        $cid = (int)$me['client_id'];
        $pdo->beginTransaction();
        q('DELETE FROM api_jobs WHERE client_id = ?', [$cid]);                       // their addresses and results go with the jobs
        q("UPDATE api_keys SET status = 'revoked', revoked_at = NOW() WHERE client_id = ? AND status = 'active'", [$cid]);
        // the client row stays, without the person: payment records hang from it
        q("UPDATE api_clients SET status = 'removed', name = 'Deleted account', contact_email = NULL, notes = NULL WHERE id = ?", [$cid]);
        if (pay_ready($pdo)) q('DELETE FROM sm_subscriptions WHERE client_id = ?', [$cid]);
        q('DELETE FROM sm_user_codes WHERE email = ?', [$me['email']]);
        q('DELETE FROM sm_users WHERE id = ?', [$uid]);                              // sign-ins go with it
        q('INSERT INTO sm_user_attempts (k) VALUES (?)', ['deleted:' . $me['mailbox']]);
        $pdo->commit();
        out(['ok' => true]);
    }

    if ($r === 'apikey' && $method === 'POST') {
        if ($me['client_status'] !== 'active') fail(403, 'Your account is paused. Please contact support.', 'suspended');
        throttle("apikey:$uid", 5, 3600, 'Too many new keys. Try again in an hour.');
        $new = 'vk_live_' . rtrim(strtr(base64_encode(random_bytes(30)), '+/', 'AB'), '=');
        // the website's own key stays: only the one the user made before is replaced
        q("UPDATE api_keys SET status = 'revoked', revoked_at = NOW() WHERE client_id = ? AND label = 'my api key' AND status = 'active'", [$me['client_id']]);
        q("INSERT INTO api_keys (client_id, key_prefix, key_hash, label) VALUES (?, ?, ?, 'my api key')", [$me['client_id'], substr($new, 0, 12), hash('sha256', $new)]);
        out(['key' => $new, 'endpoint' => rtrim($cfg['public_api'] ?? $cfg['api_base'], '/') . '/validate']);
    }

    // ── history: every address this account has checked (kept readable if the account is paused) ──
    if ($r === 'history' && $method === 'GET') {
        $where = ['e.client_id = ?'];
        $args = [(int)$me['client_id']];
        if (in_array($kind = $_GET['kind'] ?? '', ['single', 'bulk'], true)) { $where[] = 'j.kind = ?'; $args[] = $kind; }
        if (in_array($filter = $_GET['filter'] ?? '', ['valid', 'invalid'], true)) { $where[] = 'e.result = ?'; $args[] = $filter; }
        if (($s = mb_substr(trim((string)($_GET['q'] ?? '')), 0, 100)) !== '') { $where[] = 'e.email ILIKE ?'; $args[] = '%' . addcslashes($s, '%_\\') . '%'; }
        $from = 'FROM api_emails e JOIN api_jobs j ON j.id = e.job_id WHERE ' . implode(' AND ', $where);
        $cols = 'e.id, e.email, j.kind, j.source_name AS list, j.status AS job, e.result, e.status, e.sub_status, e.confidence, COALESCE(e.checked_at, j.created_at) AS at';
        if (($_GET['format'] ?? '') === 'csv') {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="saralmailer-history.csv"');
            $fh = fopen('php://output', 'w');
            fputcsv($fh, ['email', 'result', 'status', 'detail', 'confidence', 'checked_in', 'list', 'checked_at'], ',', '"', '\\');
            $rows = q("SELECT $cols $from ORDER BY e.id DESC LIMIT 100000", $args);
            // a cell a spreadsheet would run as a formula is written as text
            $safe = fn($v) => preg_match('/^[=+\-@\t\r]/', (string)$v) ? "'" . $v : $v;
            while ($x = $rows->fetch()) fputcsv($fh, array_map($safe, [$x['email'], $x['result'], $x['status'], $x['sub_status'], $x['confidence'], $x['kind'], $x['kind'] === 'bulk' ? $x['list'] : '', $x['at']]), ',', '"', '\\');
            exit;
        }
        $per = 25;
        $total = (int)val("SELECT COUNT(*) $from", $args);
        $page = max(1, min((int)($_GET['page'] ?? 1), max(1, (int)ceil($total / $per))));
        $rows = q("SELECT $cols $from ORDER BY e.id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $args)->fetchAll();
        $sum = one("SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE e.result = 'valid') AS valid, COUNT(*) FILTER (WHERE e.result = 'invalid') AS invalid,
                           COUNT(*) FILTER (WHERE j.kind = 'single') AS single, COUNT(*) FILTER (WHERE j.kind = 'bulk') AS bulk
                      FROM api_emails e JOIN api_jobs j ON j.id = e.job_id WHERE e.client_id = ?", [(int)$me['client_id']]);
        out(['rows' => $rows, 'total' => $total, 'page' => $page, 'per_page' => $per, 'summary' => array_map('intval', $sum)]);
    }

    // ── plans: what can be bought, buying it, and what was bought ──
    $client = (int)$me['client_id'];
    if ($r === 'plans' && $method === 'GET') {
        $keys = pay_keys($pdo, $cfg);
        if ($keys) pay_pending($pdo, $cfg, $keys, $client);
        $user = account($uid);
        $ready = pay_ready($pdo);
        $plans = [];
        foreach (PLANS as $id => $p) $plans[] = ['id' => $id, 'name' => $p['name'], 'monthly' => $p['monthly'], 'yearly' => $p['yearly'],
            'daily' => $p['limits']['daily_quota'], 'per_list' => $p['limits']['max_emails_per_bulk'], 'lists_at_once' => $p['limits']['max_active_bulk']];
        out(['plans' => $plans, 'gst' => GST_PERCENT, 'online' => (bool)$keys, 'user' => $user,
            'current' => $ready ? one('SELECT plan, paid_until FROM sm_subscriptions WHERE client_id = ?', [$client]) : null,
            'orders' => $ready ? q("SELECT id, plan, period, total_paise, rzp_payment_id AS payment_id, paid_at, paid_until FROM sm_orders
                                     WHERE client_id = ? AND status = 'paid' ORDER BY id DESC LIMIT 20", [$client])->fetchAll() : []]);
    }
    if (($r === 'order' || $r === 'payment') && $method === 'POST') {
        if ($me['client_status'] !== 'active') fail(403, 'Your account is paused. Please contact support.', 'suspended');
        $keys = pay_keys($pdo, $cfg);
        if (!$keys) fail(503, 'Online payment is not available yet. Please contact us.', 'payments_off');

        if ($r === 'order') {
            $plan = (string)($body['plan'] ?? '');
            $period = (string)($body['period'] ?? '');
            if (!isset(PLANS[$plan], PERIODS[$period])) fail(400, 'Choose a plan.', 'invalid_input');
            pay_expire($pdo, $client);
            $now = one('SELECT plan FROM sm_subscriptions WHERE client_id = ?', [$client]);
            $rank = array_flip(array_keys(PLANS));
            if ($now && ($rank[$now['plan']] ?? -1) > $rank[$plan]) fail(409, 'You are on a higher plan. You can change to this one when it ends.', 'higher_plan');
            throttle("order:$uid", 15, 3600, 'Too many payment attempts. Try again in an hour.');
            $base = PLANS[$plan][$period] * 100;
            $gst = (int)round($base * GST_PERCENT / 100);
            [$status, $rzp] = razorpay($cfg, $keys, 'POST', '/orders', ['amount' => $base + $gst, 'currency' => 'INR', 'payment_capture' => 1,
                'receipt' => "sm-$client-" . time(), 'notes' => ['account' => $me['email'], 'plan' => "$plan $period"]]);
            if ($status !== 200 || empty($rzp['id'])) {
                error_log("saralmailer razorpay order: $status " . ($rzp['error']['description'] ?? ''));
                fail(502, 'The payment service did not respond. Please try again.', 'gateway');
            }
            q('INSERT INTO sm_orders (client_id, plan, period, base_paise, gst_paise, total_paise, rzp_order_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [$client, $plan, $period, $base, $gst, $base + $gst, $rzp['id']]);
            out(['key_id' => $keys['key_id'], 'order_id' => $rzp['id'], 'amount' => $base + $gst, 'name' => $me['name'], 'email' => $me['email'],
                'description' => PLANS[$plan]['name'] . ' plan, ' . $period]);
        }

        $order = one('SELECT * FROM sm_orders WHERE rzp_order_id = ? AND client_id = ?', [(string)($body['order_id'] ?? ''), $client]);
        $payment = (string)($body['payment_id'] ?? '');
        if (!$order || !preg_match('/^pay_[A-Za-z0-9]{1,40}$/', $payment)
            || !hash_equals(hash_hmac('sha256', $order['rzp_order_id'] . '|' . $payment, $keys['secret']), (string)($body['signature'] ?? '')))
            fail(400, 'The payment could not be confirmed. If money was taken, please contact us.', 'bad_signature');
        $paid = pay_settle($pdo, $cfg, $keys, $order, $payment);
        out(['paid' => $paid, 'user' => account($uid)]);
    }

    // ── checks: passed on to the validation API with this user's key ──
    if ($me['client_status'] !== 'active') fail(403, 'Your account is paused. Please contact support.', 'suspended');
    $key = unseal($cfg, $me['api_key_sealed']);

    /** @return array{0:int,1:string} status and body of an API call */
    $api = function (string $verb, string $path, $payload = null, array $headers = []) use ($cfg, $key): array {
        $answer = http_call($verb, rtrim($cfg['api_base'], '/') . $path, array_merge(["X-API-Key: $key", 'Accept: application/json'], $headers), $payload);
        if (!$answer) fail(502, 'The validation service did not respond. Please try again.', 'upstream_unavailable');
        return $answer;
    };
    /** The API's JSON answer, handed on; its refusals keep their code, said for a website user. */
    $relay = function (array $answer, array $extra = []) use ($uid): void {
        [$status, $res] = $answer;
        $data = json_decode($res, true);
        if (!is_array($data)) fail(502, 'The validation service returned an unexpected answer. Please try again.', 'upstream_bad_response');
        if ($status >= 400) {
            $code = (string)($data['error']['code'] ?? 'error');
            if ($status === 401 || $code === 'invalid_api_key') fail(403, 'Checks are switched off for this account. Please contact support.', 'no_key');
            $words = [
                'quota_exceeded' => 'You have reached your limit for today. It starts again tomorrow, or choose a higher plan.',
                'too_many_emails' => 'This file has more addresses than your limit for one upload.',
                'too_many_active_jobs' => 'A list is already being checked. Wait for it to finish.',
                'rate_limited' => 'Too many requests. Please wait a minute.',
            ];
            fail($status >= 500 ? 502 : $status, $words[$code] ?? (string)($data['error']['message'] ?? 'The check could not be completed.'), $code);
        }
        if ($status >= 300 && $status < 400) $status = 202;       // a new list answers with a Location header, which PHP sends as 302
        unset($data['results_url'], $data['poll_url']);
        if (isset($data['jobs'])) $data['jobs'] = array_map(function ($j) { unset($j['results_url']); return $j; }, $data['jobs']);
        if (isset($data['job'])) unset($data['job']['results_url']);
        $data['user'] = account($uid);                              // the meter moves with every answer
        out($data + $extra, $status);
    };
    $jobId = function ($v): string {
        if (!preg_match('/^bulk_[a-f0-9]+$/', (string)$v)) fail(400, 'No such list.', 'invalid_input');
        return (string)$v;
    };

    if ($r === 'validate' && $method === 'POST') {
        $email = trim((string)($body['email'] ?? ''));
        if ($email === '' || strlen($email) > 150) fail(400, 'Enter an email address.', 'invalid_input');
        $relay($api('GET', '/validate?' . http_build_query(['email' => $email, 'wait' => 20])));
    }
    if ($r === 'check' && $method === 'GET') {
        if (!preg_match('/^val_[a-f0-9]+$/', (string)($_GET['id'] ?? ''))) fail(400, 'No such check.', 'invalid_input');
        $relay($api('GET', '/validate/' . $_GET['id']));
    }
    if ($r === 'jobs' && $method === 'GET') $relay($api('GET', '/bulk?limit=20'));

    if ($r === 'bulk' && $method === 'POST') {
        if (!empty($_FILES['file'])) {
            $f = $_FILES['file'];
            if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > MAX_UPLOAD) fail(400, 'The file could not be read. Upload a CSV or text file up to 5 MB.', 'invalid_input');
            $name = mb_substr(basename((string)$f['name']), 0, 120) ?: 'upload.csv';
            if (!preg_match('/\.(csv|txt)$/i', $name)) fail(400, 'Upload a .csv or .txt file.', 'invalid_input');
            $found = csv_addresses($f['tmp_name']);
        } else {
            $name = mb_substr((string)($body['name'] ?? 'Pasted list'), 0, 120);
            $found = array_map('strval', (array)($body['emails'] ?? []));
        }
        $emails = unique_addresses($found);
        if (!$emails) fail(400, 'No email addresses were found.', 'no_emails');
        // a list longer than what is left is not refused: its first addresses are checked and the rest reported
        $me = account($uid);
        $room = min($me['remaining'], $me['max_per_upload']);
        if ($room < 1) fail(429, 'You have reached your limit for today. It starts again tomorrow, or choose a higher plan.', 'quota_exceeded');
        $take = array_slice($emails, 0, $room);
        $relay($api('POST', '/bulk', json_encode(['emails' => $take, 'name' => $name], JSON_INVALID_UTF8_SUBSTITUTE), ['Content-Type: application/json']),
            ['in_list' => count($emails), 'skipped' => count($emails) - count($take)]);
    }
    if ($r === 'job' && $method === 'GET') $relay($api('GET', '/bulk/' . $jobId($_GET['id'] ?? '')));
    if ($r === 'cancel' && $method === 'POST') $relay($api('DELETE', '/bulk/' . $jobId($body['id'] ?? '')));
    if ($r === 'results' && $method === 'GET') {
        $filter = in_array($_GET['filter'] ?? '', ['valid', 'invalid'], true) ? $_GET['filter'] : '';
        $path = '/bulk/' . $jobId($_GET['id'] ?? '') . '/results';
        if (($_GET['format'] ?? '') === 'csv') {
            [$status, $res] = $api('GET', $path . '?' . http_build_query(['format' => 'csv', 'filter' => $filter]));
            if ($status !== 200) $relay([$status, $res]);
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="saralmailer-results.csv"');
            echo $res;
            exit;
        }
        $relay($api('GET', $path . '?' . http_build_query(['filter' => $filter, 'page' => max(1, (int)($_GET['page'] ?? 1)), 'per_page' => 50])));
    }

    fail(404, 'Unknown request.', 'not_found');
} catch (Throwable $e) {
    error_log('saralmailer users: ' . $e->getMessage() . ' @' . $e->getLine());
    fail(500, 'Something went wrong. Please try again.', 'server_error');
}
