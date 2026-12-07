<?php
/**
 * SaralMailer landing page → validation API proxy.
 *
 * Lets the public landing page (GitHub Pages) run live checks without exposing the API key:
 *   • the key is read from a file OUTSIDE the web root (see KEY_FILE) — never sent to browsers
 *   • only the allowed origins below get CORS access
 *   • each visitor IP is rate-limited (per minute and per day)
 *
 * Request:  GET public-validate.php?email=name@example.com
 * Response: the validation API's JSON, unchanged (minus internal ids).
 */

declare(strict_types=1);

const ALLOWED_ORIGINS = [
    'https://pavankumar-panchal.github.io',
    'http://localhost:5173',
    'http://localhost:4173',
];
const UPSTREAM      = 'https://relyonmails2.com/email_validation/api/v1/validate';
const KEY_FILE      = __DIR__ . '/../../.saralmailer_public_key'; // outside public_html
const LIMIT_MINUTE  = 10;
const LIMIT_DAY     = 100;
const RATE_DIR      = __DIR__ . '/../../.saralmailer_rate';       // outside public_html
const TIMEOUT_SECS  = 20;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Vary: Origin');

function fail(int $code, string $codeName, string $message): void {
    http_response_code($code);
    echo json_encode(['error' => ['code' => $codeName, 'message' => $message]]);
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
    header('Access-Control-Max-Age: 86400');
}
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    fail(405, 'method_not_allowed', 'Use GET.');
}

// ── input ─────────────────────────────────────────────────────────────
$email = trim((string)($_GET['email'] ?? ''));
if ($email === '' || strlen($email) > 254) {
    fail(400, 'invalid_request', 'Provide an email address (max 254 characters).');
}

// ── rate limit per IP (fixed windows, file-backed) ────────────────────
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
if (!is_dir(RATE_DIR)) {
    @mkdir(RATE_DIR, 0700, true);
}
$rateFile = RATE_DIR . '/' . hash('sha256', $ip) . '.json';
$fh = @fopen($rateFile, 'c+');
if ($fh !== false && flock($fh, LOCK_EX)) {
    $now   = time();
    $state = json_decode((string)stream_get_contents($fh), true) ?: [];
    $min   = intdiv($now, 60);
    $day   = intdiv($now, 86400);
    if (($state['min'] ?? -1) !== $min) { $state['min'] = $min; $state['mc'] = 0; }
    if (($state['day'] ?? -1) !== $day) { $state['day'] = $day; $state['dc'] = 0; }
    $limited = $state['mc'] >= LIMIT_MINUTE || $state['dc'] >= LIMIT_DAY;
    if (!$limited) { $state['mc']++; $state['dc']++; }
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($state));
    flock($fh, LOCK_UN);
    fclose($fh);
    if ($limited) {
        header('Retry-After: ' . ($state['mc'] >= LIMIT_MINUTE ? 60 - ($now % 60) : 86400 - ($now % 86400)));
        fail(429, 'rate_limited', 'Too many checks in a short time — please wait a minute and try again.');
    }
}

// ── upstream call ─────────────────────────────────────────────────────
$key = is_readable(KEY_FILE) ? trim((string)file_get_contents(KEY_FILE)) : '';
if ($key === '') {
    fail(500, 'not_configured', 'Live validation is temporarily unavailable.');
}

$url     = UPSTREAM . '?' . http_build_query(['email' => $email]);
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
    fail(502, 'upstream_unavailable', 'The validation service did not respond. Please try again.');
}
$data = json_decode((string)$body, true);
if (!is_array($data)) {
    fail(502, 'upstream_bad_response', 'The validation service returned an unexpected response.');
}
if ($status >= 400) {
    // never relay upstream auth/billing details to the public
    fail($status === 429 ? 429 : 502, 'upstream_error', $status === 429
        ? 'The service is busy — please try again shortly.'
        : 'The validation service could not complete this check.');
}

unset($data['id'], $data['stored_at']);
header('Cache-Control: private, max-age=300');
echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
