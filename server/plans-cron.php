<?php
/**
 * Every 10 minutes from cron on the API server: starts plans that were paid for but not confirmed by the browser, and
 * puts accounts whose plan has run out back on the free limits.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$home = getenv('SARALMAILER_HOME') ?: (getenv('HOME') ?: dirname(__DIR__, 2));
$db = json_decode((string)@file_get_contents("$home/.saralmailer_admin.json"), true)['db'] ?? null;
$cfg = json_decode((string)@file_get_contents("$home/.saralmailer_users.json"), true) ?: [];
if (!$db || empty($cfg['secret'])) exit(1);
require __DIR__ . '/mail-lib.php';
require __DIR__ . '/pay-lib.php';
$pdo = new PDO("pgsql:host={$db['host']};port={$db['port']};dbname={$db['name']}", $db['user'], $db['pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

$keys = pay_keys($pdo, $cfg);
$paid = $keys ? pay_pending($pdo, $cfg, $keys) : 0;
$ended = pay_expire($pdo);
$pdo->exec("INSERT INTO sm_heartbeat (name, at) VALUES ('plans-cron', NOW()) ON CONFLICT (name) DO UPDATE SET at = NOW()");
if ($paid || $ended) echo date('c') . " plans started: $paid, ended: $ended\n";
