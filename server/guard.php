<?php
/**
 * Protection shared by user-api.php, admin-api.php and validate.php.
 *
 *  1. Website-only access: when ~/.saralmailer_edge.json holds {"secret": "…"}, a request is served only if it came through
 *     the saralmailer.com web server, which adds that secret and the visitor's address (server/nginx-api-proxy.conf).
 *     No file (local machine) = no gate.
 *  2. Bot check: a proof-of-work puzzle, signed, good for ten minutes and once.
 *  3. Sign-up rules: throwaway mail domains and easily guessed passwords.
 */

declare(strict_types=1);

if (!defined('SM_HOME')) define('SM_HOME', getenv('SARALMAILER_HOME') ?: __DIR__ . '/../..');
const SM_POW_BITS    = 16;      // about 65,000 hashes: unnoticed by one visitor, costly by the thousand
const SM_POW_SECONDS = 600;

function sm_deny(int $code, string $name, string $message): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['error' => ['code' => $name, 'message' => $message]]);
    exit;
}

/** Refuses direct calls, and puts the visitor's real address in REMOTE_ADDR for limits and logs. */
function sm_gate(): void {
    $file = SM_HOME . '/.saralmailer_edge.json';
    if (!file_exists($file)) return;
    $secret = (string)((json_decode((string)@file_get_contents($file), true) ?: [])['secret'] ?? '');
    if ($secret === '' || !hash_equals($secret, (string)($_SERVER['HTTP_X_SM_EDGE'] ?? ''))) sm_deny(403, 'forbidden', 'Not available.');
    $ip = (string)($_SERVER['HTTP_X_SM_CLIENT_IP'] ?? '');
    if (filter_var($ip, FILTER_VALIDATE_IP)) $_SERVER['REMOTE_ADDR'] = $ip;
}

/** The signing key for puzzles, made on first use. */
function sm_bot_key(): string {
    $file = SM_HOME . '/.saralmailer_bot_key';
    if (!is_file($file)) {
        $old = umask(077);
        if ($fh = @fopen($file, 'x')) { fwrite($fh, bin2hex(random_bytes(32))); fclose($fh); }
        umask($old);
    }
    $key = trim((string)@file_get_contents($file));
    if (strlen($key) < 32) sm_deny(503, 'not_configured', 'The service is temporarily unavailable.');
    return $key;
}

/** @return array{challenge:string,bits:int} */
function sm_challenge(string $purpose): array {
    $body = $purpose . '.' . (time() + SM_POW_SECONDS) . '.' . bin2hex(random_bytes(12));
    return ['challenge' => $body . '.' . hash_hmac('sha256', $body, sm_bot_key()), 'bits' => SM_POW_BITS];
}

/** True when $proof ("challenge:nonce") solves one of our unexpired, unused puzzles for this purpose. */
function sm_proof_ok(string $purpose, string $proof): bool {
    if (strlen($proof) > 250 || !preg_match('/^(([a-z]+)\.(\d+)\.[a-f0-9]{24})\.([a-f0-9]{64}):\d{1,12}$/', $proof, $m)) return false;
    if ($m[2] !== $purpose || (int)$m[3] < time() || !hash_equals(hash_hmac('sha256', $m[1], sm_bot_key()), $m[4])) return false;
    $zero = str_repeat('0', intdiv(SM_POW_BITS, 4));
    if (!str_starts_with(hash('sha256', $proof), $zero)) return false;
    $dir = SM_HOME . '/.saralmailer_rate/pow';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $used = @fopen($dir . '/' . hash('sha256', $m[1]), 'x');       // fails if this puzzle was used before
    if (!$used) return false;
    fclose($used);
    if (random_int(1, 100) === 1) {
        foreach (glob($dir . '/*') ?: [] as $f) if (@filemtime($f) < time() - SM_POW_SECONDS) @unlink($f);
    }
    return true;
}

function sm_require_proof(string $purpose, $proof): void {
    if (!sm_proof_ok($purpose, is_string($proof) ? $proof : '')) sm_deny(403, 'bot_check', 'The security check did not pass. Please try again.');
}

/** A throwaway mail service, or a subdomain of one. */
function sm_disposable(string $email): bool {
    $list = @file(__DIR__ . '/disposable-domains.txt', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (!$list) return false;
    $list = array_flip(array_map('strtolower', array_map('trim', $list)));
    $parts = explode('.', strtolower(substr((string)strrchr($email, '@'), 1)));
    while (count($parts) > 1) {
        if (isset($list[implode('.', $parts)])) return true;
        array_shift($parts);
    }
    return false;
}

/** Why a new password is too easy to guess, or null. */
function sm_weak_password(string $p, string $email = ''): ?string {
    $low = strtolower($p);
    $base = rtrim($low, '0123456789!@#$%^&*.?_-');              // "Welcome@123" is "welcome"
    $common = ['password', 'passw0rd', 'p@ssword', 'p@ssw0rd', 'pass', 'welcome', 'qwerty', 'qwertyuiop', 'asdfghjkl', 'admin', 'administrator',
        'letmein', 'iloveyou', 'sunshine', 'princess', 'football', 'cricket', 'monkey', 'dragon', 'superman', 'india', 'bharat', 'abc', 'abcd',
        'abcdef', 'abcdefgh', 'test', 'demo', 'user', 'login', 'changeme', 'default', 'secret', 'saralmailer', 'saral'];
    if (preg_match('/^(.)\1*$/', $p) || preg_match('/^\d+$/', $p)) return 'Use letters as well, not only numbers or one repeated character.';
    if (in_array($low, $common, true) || in_array($base, $common, true)) return 'This password is too common. Choose a less predictable one.';
    if (str_contains('abcdefghijklmnopqrstuvwxyz0123456789', $low)) return 'This password is too common. Choose a less predictable one.';
    $local = strtolower((string)strstr($email, '@', true));
    if (strlen($local) >= 4 && ($low === strtolower($email) || $base === $local)) return 'Do not use your email address as the password.';
    return null;
}
