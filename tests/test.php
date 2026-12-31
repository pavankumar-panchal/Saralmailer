<?php
/** Checks that need no database or network:  npm test */

declare(strict_types=1);

$root = dirname(__DIR__);
require "$root/server/mail-lib.php";
require "$root/server/pay-lib.php";
require "$root/server/totp.php";
define('SM_HOME', sys_get_temp_dir() . '/sm-test-' . getmypid());
mkdir(SM_HOME, 0700);
require "$root/server/guard.php";

$failed = 0;
$is = function (string $what, $got, $want) use (&$failed) {
    if ($got === $want) return;
    $failed++;
    echo "FAIL $what: got " . var_export($got, true) . ', want ' . var_export($want, true) . "\n";
};

// two-step codes: the published RFC 6238 value for "12345678901234567890" at second 59
$key = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
$is('totp vector', totp_code($key, 1), '287082');
$is('totp accepts', totp_check($key, '287 082', 0, 59), 1);
$is('totp refuses a used code', totp_check($key, '287082', 1, 59), null);
$is('totp refuses an old code', totp_check($key, '287082', 0, 600), null);
$is('totp secret length', strlen(totp_secret()), 32);

// saved passwords and keys
$cfg = ['secret' => 'test-secret'];
$is('seal and unseal', unseal($cfg, seal($cfg, 'rzp secret ₹')), 'rzp secret ₹');
$is('wrong key gives nothing', unseal(['secret' => 'other'], seal($cfg, 'x')), '');

// bot check: a solved puzzle passes once, and only for what it was made for
$solve = function (string $challenge): string {
    for ($n = 0; ; $n++) if (str_starts_with(hash('sha256', "$challenge:$n"), str_repeat('0', intdiv(SM_POW_BITS, 4)))) return "$challenge:$n";
};
$p = $solve(sm_challenge('account')['challenge']);
$is('proof refused for another purpose', sm_proof_ok('admin', $p), false);
$is('proof accepted', sm_proof_ok('account', $p), true);
$is('proof refused the second time', sm_proof_ok('account', $p), false);
$is('forged puzzle refused', sm_proof_ok('account', $solve('account.' . (time() + 60) . '.' . str_repeat('a', 24) . '.' . str_repeat('b', 64))), false);
$is('unsolved puzzle refused', sm_proof_ok('account', sm_challenge('account')['challenge'] . ':x'), false);

// sign-up rules
$is('throwaway domain', sm_disposable('a@mailinator.com'), true);
$is('throwaway subdomain', sm_disposable('a@x.mailinator.com'), true);
$is('ordinary domain', sm_disposable('a@gmail.com'), false);
foreach (['password', 'Welcome@123', '12345678', 'aaaaaaaa', 'qwerty123', 'Sunshine!', 'manjula99'] as $weak) $is("weak: $weak", sm_weak_password($weak, 'manjula@example.com') !== null, true);
foreach (['Tr4in-mango-river', 'correcthorsebattery', 'Demo@12345x9q'] as $good) $is("good: $good", sm_weak_password($good, 'manjula@example.com'), null);

foreach (array_merge(glob(SM_HOME . '/.saralmailer_rate/pow/*') ?: [], [SM_HOME . '/.saralmailer_bot_key']) as $f) unlink($f);
rmdir(SM_HOME . '/.saralmailer_rate/pow');
rmdir(SM_HOME . '/.saralmailer_rate');
rmdir(SM_HOME);

// what is sold must be what the website and the admin console say
$web = file_get_contents("$root/src/data/pricing.ts");
$admin = file_get_contents("$root/src/admin/plans.ts");
foreach (PLANS + ['free' => ['monthly' => 0, 'yearly' => 0, 'limits' => FREE]] as $id => $p) {
    preg_match("/id: '$id',.*?monthly: (\d+),\s*yearly: (\d+),.*?limits: \{ checks: '([\d,]+) \/ day'.*?bulk: '([\d,]+)'/s", $web, $w);
    $n = fn($v) => (int)str_replace(',', '', (string)$v);
    $is("$id monthly price on the website", $n($w[1] ?? -1), $p['monthly']);
    $is("$id yearly price on the website", $n($w[2] ?? -1), $p['yearly']);
    $is("$id checks a day on the website", $n($w[3] ?? -1), $p['limits']['daily_quota']);
    $is("$id list size on the website", $n($w[4] ?? -1), $p['limits']['max_emails_per_bulk']);
    preg_match("/id: '$id',.*?daily_quota: (\d+), max_emails_per_bulk: (\d+)/", $admin, $a);
    $is("$id checks a day in admin", (int)($a[1] ?? -1), $p['limits']['daily_quota']);
    $is("$id list size in admin", (int)($a[2] ?? -1), $p['limits']['max_emails_per_bulk']);
}

// the content policy must name the inline scripts the pages carry, or the browser refuses them
$headers = file_get_contents("$root/server/nginx-security-headers.conf");
foreach (['index.html', 'app/index.html'] as $page) {
    preg_match_all('#<script>(.*?)</script>#s', file_get_contents("$root/$page"), $m);
    foreach ($m[1] as $script) $is("policy hash for $page", str_contains($headers, "'sha256-" . base64_encode(hash('sha256', $script, true)) . "'"), true);
}

echo $failed ? "$failed failed\n" : "all tests passed\n";
exit($failed ? 1 : 0);
