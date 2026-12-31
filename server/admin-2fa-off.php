<?php
/** Command line, on the API server: switch two-step sign-in off for an admin who lost the phone.  php admin-2fa-off.php <username> */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
$home = getenv('SARALMAILER_HOME') ?: (getenv('HOME') ?: dirname(__DIR__, 2));
$db = json_decode((string)@file_get_contents("$home/.saralmailer_admin.json"), true)['db'] ?? null;
if (!$db || empty($argv[1])) exit("Use: php admin-2fa-off.php <username>\n");
$pdo = new PDO("pgsql:host={$db['host']};port={$db['port']};dbname={$db['name']}", $db['user'], $db['pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$s = $pdo->prepare('UPDATE sm_admins SET totp_sealed = NULL, totp_pending = NULL WHERE lower(username) = lower(?)');
$s->execute([$argv[1]]);
echo $s->rowCount() ? "Two-step sign-in is off for {$argv[1]}.\n" : "No such admin.\n";
