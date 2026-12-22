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
 */

declare(strict_types=1);

const ALLOWED_ORIGINS = [
    'https://pavankumar-panchal.github.io',
    'http://localhost:5173',
    'http://localhost:4173',
];
const KEY_FILE      = __DIR__ . '/../../.saralmailer_public_key';   // outside the web root
const SETTINGS_FILE = __DIR__ . '/../../.saralmailer_public.json';  // outside the web root
const RATE_DIR      = __DIR__ . '/../../.saralmailer_rate';         // outside the web root
const TIMEOUT_SECS  = 20;
const TZ            = 'Asia/Kolkata';

$settings = is_readable(SETTINGS_FILE) ? (json_decode((string)file_get_contents(SETTINGS_FILE), true) ?: []) : [];
$FREE_PER_DAY = max(0, (int)($settings['free_per_day'] ?? 3));
$PER_MINUTE   = max(1, (int)($settings['per_minute'] ?? 10));
$UPSTREAM     = (string)($settings['upstream'] ?? '');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Vary: Origin');

function fail(int $code, string $codeName, string $message, array $extra = []): void {
    http_response_code($code);
    echo json_encode(['error' => ['code' => $codeName, 'message' => $message] + $extra], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

// ── CORS ──────────────────────────────────────────────────────────────
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    if (!in_array($origin, ALLOWED_ORIGINS, true)) {
        fail(403, 'origin_not_allowed', 'This endpoint only serves the SaralMailer website.');
    }
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Methods: GET, OPTIONS');
    header('Access-Control-Allow-Headers: Accept');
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

// ── input ─────────────────────────────────────────────────────────────
$email = trim((string)($_GET['email'] ?? ''));
if ($email === '' || strlen($email) > 254) {
    fail(400, 'invalid_request', 'Provide an email address (max 254 characters).');
}
// A malformed address is answered by the API's syntax check alone (no mail server is asked),
// so it does not use up one of the visitor's free checks.
$countable = filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
$emailHash = substr(hash('sha256', strtolower($email)), 0, 16);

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
echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
