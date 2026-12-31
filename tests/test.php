<?php
/** Checks that need no database or network:  npm test */

declare(strict_types=1);

$root = dirname(__DIR__);
require "$root/server/mail-lib.php";
require "$root/server/pay-lib.php";
require "$root/server/totp.php";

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

echo $failed ? "$failed failed\n" : "all tests passed\n";
exit($failed ? 1 : 0);
