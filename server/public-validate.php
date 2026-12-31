<?php
/**
 * SaralMailer landing page → validation API proxy.
 *
 * Lets the public landing page (GitHub Pages) run live checks without exposing the API key:
 *   • the key is read from a file OUTSIDE the web root (KEY_FILE) — never sent to browsers
 *   • only the allowed origins below get CORS access
 *   • every visitor (IP) gets a few FREE live checks per day (default 3, reset at midnight IST);
 *     re-checking an address already checked today is free, and checks that fail upstream are refunded
 *   • a short burst limit per minute stops scripted abuse
 *
 * Settings file (outside the web root, JSON) — holds the upstream address so it never lives in the
 * public repo, and lets limits change without editing code:
 *   ~/.saralmailer_public.json
 *   {"upstream": "https://<api host>/<path>/v1/validate", "free_per_day": 3, "per_minute": 10, "paused": false}
 *
 * Request:  GET validate.php?email=name@example.com
 * Response: the validation API's JSON (minus internal ids), plus headers
 *           X-Free-Limit / X-Free-Remaining / X-Free-Reset (unix time of the next reset).
 * Errors:   {"error": {"code": "...", "message": "..."}}; free_limit_reached also carries limit + reset_at.
 *
 * Every check (answered, limited or blocked) is recorded in sm_site_checks for the admin panel, after the
 * response has been sent — recording can never slow down or break a visitor's check.
 */

declare(strict_types=1);

require __DIR__ . '/guard.php';
sm_gate();

const ALLOWED_ORIGINS = [
    'https://pavankumar-panchal.github.io',
    'https://admin.saralmailer.com',
    'https://saralmailer.com',
    'https://www.saralmailer.com',
];
const LOCAL_ORIGINS = ['http://localhost:5173', 'http://localhost:4173'];   // only on a machine without the website gate
const KEY_FILE      = SM_HOME . '/.saralmailer_public_key';   // outside the web root
const SETTINGS_FILE = SM_HOME . '/.saralmailer_public.json';  // outside the web root
const RATE_DIR      = SM_HOME . '/.saralmailer_rate';         // outside the web root
const TIMEOUT_SECS  = 20;
const TZ            = 'Asia/Kolkata';
const ADMIN_CFG     = SM_HOME . '/.saralmailer_admin.json';   // db settings for recording (optional)

$settings = is_readable(SETTINGS_FILE) ? (json_decode((string)file_get_contents(SETTINGS_FILE), true) ?: []) : [];
$FREE_PER_DAY = max(0, (int)($settings['free_per_day'] ?? 3));
$PER_MINUTE   = max(1, (int)($settings['per_minute'] ?? 10));
$UPSTREAM     = (string)($settings['upstream'] ?? '');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Vary: Origin');

// ── recording (for the admin panel) ──────────────────────────────────
$T0  = microtime(true);
$REC = [
    'email' => mb_substr(trim((string)($_GET['email'] ?? '')), 0, 254),
    'outcome' => 'error', 'status' => null, 'sub_status' => null, 'confidence' => null,
    'http_code' => 200, 'error_code' => null, 'charged' => false,
];
register_shutdown_function(function () {
    global $REC, $T0;
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET' || $REC['email'] === '' || !is_readable(ADMIN_CFG)) return;
    if (function_exists('fastcgi_finish_request')) @fastcgi_finish_request();
    try {
        $d = (json_decode((string)file_get_contents(ADMIN_CFG), true) ?: [])['db'] ?? null;
        if (!$d) return;
        $pdo = new PDO("pgsql:host={$d['host']};port={$d['port']};dbname={$d['name']}", $d['user'], $d['pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 3]);
        $ip = $_SERVER['REMOTE_ADDR'] ?? '';
        $at = strrpos($REC['email'], '@');
        $pdo->prepare(
            "INSERT INTO sm_site_checks (email, domain, outcome, status, sub_status, confidence, http_code, error_code, charged, ms, ip, ip_hash, user_agent, origin)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )->execute([
            $REC['email'], $at !== false ? mb_substr(strtolower(substr($REC['email'], $at + 1)), 0, 190) : null,
            $REC['outcome'], $REC['status'], $REC['sub_status'], $REC['confidence'], $REC['http_code'], $REC['error_code'],
            $REC['charged'] ? 'true' : 'false', (int)round((microtime(true) - $T0) * 1000),
            $ip, substr(hash('sha256', $ip), 0, 16), mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250),
            mb_substr((string)($_SERVER['HTTP_ORIGIN'] ?? ''), 0, 120) ?: null,
        ]);
    } catch (Throwable $e) {
        error_log('saralmailer record: ' . $e->getMessage());
    }
});

function fail(int $code, string $codeName, string $message, array $extra = []): void {
    global $REC;
    $REC['http_code'] = $code;
    $REC['error_code'] = $codeName;
    $REC['outcome'] = match ($codeName) {
        'free_limit_reached' => 'free_limit',
        'rate_limited' => 'burst_limit',
        'origin_not_allowed', 'blocked', 'bot_check' => 'blocked',
        default => 'error',
    };
    http_response_code($code);
    echo json_encode(['error' => ['code' => $codeName, 'message' => $message] + $extra], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

// ── CORS ──────────────────────────────────────────────────────────────
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $allowed = file_exists(SM_HOME . '/.saralmailer_edge.json') ? ALLOWED_ORIGINS : [...ALLOWED_ORIGINS, ...LOCAL_ORIGINS];
    if (!in_array($origin, $allowed, true)) {
        fail(403, 'origin_not_allowed', 'This endpoint only serves the SaralMailer website.');
    }
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Methods: GET, OPTIONS');
    header('Access-Control-Allow-Headers: Accept, X-SM-Proof');
    header('Access-Control-Expose-Headers: X-Free-Limit, X-Free-Remaining, X-Free-Reset, Retry-After');
    header('Access-Control-Max-Age: 86400');
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($method !== 'GET') {
    fail(405, 'method_not_allowed', 'Use GET.');
}
if (!empty($settings['paused'])) {
    fail(503, 'paused', 'Live checks on this page are paused for maintenance. Please try again later.');
}
if (in_array($_SERVER['REMOTE_ADDR'] ?? '', $settings['blocked_ips'] ?? [], true)) {
    fail(403, 'blocked', 'Live checks are not available from your network.');
}

if (isset($_GET['challenge'])) {
    echo json_encode(sm_challenge('demo'));
    exit;
}

// ── input ─────────────────────────────────────────────────────────────
$email = trim((string)($_GET['email'] ?? ''));
if ($email === '' || strlen($email) > 254) {
    fail(400, 'invalid_request', 'Provide an email address (max 254 characters).');
}
// A malformed address is answered by the API's syntax check alone (no mail server is asked),
// so it does not use up one of the visitor's free checks.
$countable = filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
$emailHash = substr(hash('sha256', strtolower($email)), 0, 16);

if (!sm_proof_ok('demo', (string)($_SERVER['HTTP_X_SM_PROOF'] ?? ''))) {
    fail(403, 'bot_check', 'The security check did not pass. Please try again.');
}

// ── free daily checks + burst limit per IP (file-backed, locked) ──────
$tz       = new DateTimeZone(TZ);
$today    = (new DateTimeImmutable('now', $tz))->format('Y-m-d');
$resetAt  = (new DateTimeImmutable('tomorrow', $tz))->getTimestamp();
$ip       = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
if (!is_dir(RATE_DIR)) {
    @mkdir(RATE_DIR, 0700, true);
}
$rateFile = RATE_DIR . '/' . hash('sha256', $ip) . '.json';

/** Runs $fn on this visitor's state under an exclusive lock and saves what it returns. */
function with_state(string $file, callable $fn) {
    $fh = @fopen($file, 'c+');
    if ($fh === false || !flock($fh, LOCK_EX)) {
        return $fn(null);           // storage unavailable: let the check through rather than fail the visitor
    }
    $state = json_decode((string)stream_get_contents($fh), true) ?: [];
    [$state, $result] = $fn($state);
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($state));
    flock($fh, LOCK_UN);
    fclose($fh);
    return $result;
}

function free_headers(int $limit, int $used, int $resetAt): void {
    header('X-Free-Limit: ' . $limit);
    header('X-Free-Remaining: ' . max(0, $limit - $used));
    header('X-Free-Reset: ' . $resetAt);
}

$gate = with_state($rateFile, function (?array $s) use ($today, $emailHash, $countable, $FREE_PER_DAY, $PER_MINUTE) {
    if ($s === null) return ['ok' => true, 'used' => 0, 'charged' => false];
    $min = intdiv(time(), 60);
    if (($s['min'] ?? -1) !== $min) { $s['min'] = $min; $s['mc'] = 0; }
    if (($s['day'] ?? '') !== $today) { $s['day'] = $today; $s['used'] = 0; $s['seen'] = []; }
    $s['seen'] = $s['seen'] ?? [];
    if ($s['mc'] >= $PER_MINUTE) {
        return [$s, ['ok' => false, 'why' => 'burst', 'used' => $s['used']]];
    }
    $s['mc']++;
    $repeat = in_array($emailHash, $s['seen'], true);
    if (!$countable || $repeat) {
        return [$s, ['ok' => true, 'used' => $s['used'], 'charged' => false]];
    }
    if ($s['used'] >= $FREE_PER_DAY) {
        return [$s, ['ok' => false, 'why' => 'daily', 'used' => $s['used']]];
    }
    $s['used']++;
    $s['seen'][] = $emailHash;
    $s['seen'] = array_slice($s['seen'], -50);
    return [$s, ['ok' => true, 'used' => $s['used'], 'charged' => true]];
});

free_headers($FREE_PER_DAY, $gate['used'], $resetAt);
$REC['charged'] = !empty($gate['charged']);
if (!$gate['ok']) {
    if ($gate['why'] === 'burst') {
        header('Retry-After: ' . (60 - time() % 60));
        fail(429, 'rate_limited', 'Too many checks in a short time — please wait a minute and try again.');
    }
    header('Retry-After: ' . max(1, $resetAt - time()));
    fail(429, 'free_limit_reached',
        "You've used today's $FREE_PER_DAY free live checks. Create a free account for 100 checks a day, or come back tomorrow.",
        ['limit' => $FREE_PER_DAY, 'reset_at' => $resetAt]);
}

/** Gives the free check back when the upstream call did not produce an answer. */
$refund = function () use ($gate, $rateFile, $emailHash, $today, $FREE_PER_DAY, $resetAt): void {
    global $REC;
    $REC['charged'] = false;
    if (empty($gate['charged'])) return;
    $used = with_state($rateFile, function (?array $s) use ($emailHash, $today) {
        if ($s === null || ($s['day'] ?? '') !== $today) return [$s ?? [], 0];
        $s['used'] = max(0, (int)$s['used'] - 1);
        $s['seen'] = array_values(array_diff($s['seen'] ?? [], [$emailHash]));
        return [$s, $s['used']];
    });
    free_headers($FREE_PER_DAY, (int)$used, $resetAt);
};

// occasional clean-up of visitors not seen for two days
if (random_int(1, 200) === 1) {
    foreach (glob(RATE_DIR . '/*.json') ?: [] as $f) {
        if (@filemtime($f) < time() - 2 * 86400) @unlink($f);
    }
}

// ── upstream call ─────────────────────────────────────────────────────
$key = is_readable(KEY_FILE) ? trim((string)file_get_contents(KEY_FILE)) : '';
if ($key === '' || !preg_match('#^https://#', $UPSTREAM)) {
    $refund();
    fail(500, 'not_configured', 'Live validation is temporarily unavailable.');
}

$url     = $UPSTREAM . '?' . http_build_query(['email' => $email]);
$headers = ['X-API-Key: ' . $key, 'Accept: application/json'];

if (function_exists('curl_init') && function_exists('curl_exec')) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => TIMEOUT_SECS,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_HTTPHEADER     => $headers,
    ]);
    $body   = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
} elseif (!filter_var(ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) {
    // curl_exec disabled AND allow_url_fopen off (hardened hosts): plain HTTP/1.0 over a TLS socket
    $u    = parse_url($url);
    $host = $u['host'];
    $sock = @stream_socket_client('tls://' . $host . ':443', $errno, $errstr, 5, STREAM_CLIENT_CONNECT,
        stream_context_create(['ssl' => ['peer_name' => $host, 'SNI_enabled' => true]]));
    $body = false;
    $status = 0;
    if ($sock !== false) {
        stream_set_timeout($sock, TIMEOUT_SECS);
        fwrite($sock, 'GET ' . $u['path'] . '?' . $u['query'] . " HTTP/1.0\r\nHost: $host\r\n"
            . implode("\r\n", $headers) . "\r\nUser-Agent: saralmailer-proxy\r\nConnection: close\r\n\r\n");
        $raw = stream_get_contents($sock);
        fclose($sock);
        $split = is_string($raw) ? strpos($raw, "\r\n\r\n") : false;
        if ($split !== false && preg_match('#^HTTP/\S+\s+(\d{3})#', $raw, $m)) {
            $status = (int)$m[1];
            $body   = substr($raw, $split + 4);
        }
    }
} else {
    // curl missing or disabled: PHP's native HTTP stream wrapper
    $ctx  = stream_context_create(['http' => [
        'method'        => 'GET',
        'header'        => implode("\r\n", $headers),
        'timeout'       => TIMEOUT_SECS,
        'ignore_errors' => true, // still read the body on 4xx/5xx
    ]]);
    $body   = @file_get_contents($url, false, $ctx);
    $status = 0;
    foreach ($http_response_header ?? [] as $h) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) {
            $status = (int)$m[1]; // last status line wins (after redirects)
        }
    }
}

if ($body === false || $status === 0) {
    $refund();
    fail(502, 'upstream_unavailable', 'The validation service did not respond. Please try again.');
}
$data = json_decode((string)$body, true);
if (!is_array($data)) {
    $refund();
    fail(502, 'upstream_bad_response', 'The validation service returned an unexpected response.');
}
if ($status >= 400) {
    // never relay upstream auth/billing details to the public
    $refund();
    fail($status === 429 ? 429 : 502, 'upstream_error', $status === 429
        ? 'The service is busy — please try again shortly.'
        : 'The validation service could not complete this check.');
}
if ($status === 202 || !isset($data['status']) || $data['status'] === 'processing') {
    // the engine is still working on it (slow mail server): not an answer, so not a used check
    $refund();
    fail(504, 'still_processing', 'This mail server is slow to answer. Please try again in a few seconds.');
}

unset($data['id'], $data['stored_at']);
$REC['outcome'] = 'result';
$REC['status'] = isset($data['status']) ? mb_substr((string)$data['status'], 0, 30) : null;
$REC['sub_status'] = !empty($data['sub_status']) ? mb_substr((string)$data['sub_status'], 0, 60) : null;
$REC['confidence'] = isset($data['confidence']) ? (int)$data['confidence'] : null;
echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
