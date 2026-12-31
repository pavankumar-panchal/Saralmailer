<?php
/** Six-digit codes from an authenticator app (RFC 6238: SHA-1, 30 seconds), for the admin sign-in. */

declare(strict_types=1);

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function totp_secret(): string {
    $s = '';
    foreach (str_split(random_bytes(32)) as $b) $s .= BASE32[ord($b) & 31];
    return $s;
}
function totp_code(string $secret, int $step): string {
    $bits = '';
    foreach (str_split($secret) as $c) $bits .= str_pad(decbin((int)strpos(BASE32, $c)), 5, '0', STR_PAD_LEFT);
    $key = '';
    foreach (str_split(substr($bits, 0, intdiv(strlen($bits), 8) * 8), 8) as $byte) $key .= chr(bindec($byte));
    $h = hash_hmac('sha1', pack('J', $step), $key, true);
    $n = unpack('N', substr($h, ord($h[19]) & 15, 4))[1] & 0x7fffffff;
    return str_pad((string)($n % 1000000), 6, '0', STR_PAD_LEFT);
}
/** The time step the code belongs to (one step of clock drift either way), or null. A step at or before $used is refused. */
function totp_check(string $secret, string $code, int $used = 0, ?int $now = null): ?int {
    $code = preg_replace('/\s+/', '', $code);
    $at = intdiv($now ?? time(), 30);
    foreach ([$at - 1, $at, $at + 1] as $step) if ($step > $used && hash_equals(totp_code($secret, $step), $code)) return $step;
    return null;
}
