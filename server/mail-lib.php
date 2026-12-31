<?php
/**
 * The mailbox that sends SaralMailer's sign-up and password codes. It is set in the admin console (Settings) and kept in
 * sm_mail_settings, its password encrypted with the secret in ~/.saralmailer_users.json. Used by user-api.php and
 * admin-api.php; a "mail" block in that file is the fallback while nothing is saved.
 */

declare(strict_types=1);

const MAIL_TABLE = "CREATE TABLE IF NOT EXISTS sm_mail_settings (
  id              SMALLINT     PRIMARY KEY CHECK (id = 1),
  host            VARCHAR(190) NOT NULL,
  port            INTEGER      NOT NULL,
  username        VARCHAR(190) NOT NULL,
  password_sealed TEXT         NOT NULL,
  from_email      VARCHAR(190) NOT NULL,
  from_name       VARCHAR(120) NOT NULL,
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
)";

function seal(array $cfg, string $plain): string {
    $iv = random_bytes(12);
    $enc = openssl_encrypt($plain, 'aes-256-gcm', hash('sha256', $cfg['secret'], true), OPENSSL_RAW_DATA, $iv, $tag);
    return base64_encode($iv . $tag . $enc);
}
function unseal(array $cfg, string $sealed): string {
    $raw = (string)base64_decode($sealed, true);
    return (string)openssl_decrypt(substr($raw, 28), 'aes-256-gcm', hash('sha256', $cfg['secret'], true), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16));
}

/** The saved mailbox with its password, or null when none has been saved. */
function mail_saved(PDO $pdo, array $cfg): ?array {
    if (!$pdo->query("SELECT to_regclass('sm_mail_settings')")->fetchColumn()) return null;
    $row = $pdo->query('SELECT * FROM sm_mail_settings WHERE id = 1')->fetch(PDO::FETCH_ASSOC);
    if (!$row) return null;
    $row['password'] = unseal($cfg, $row['password_sealed']);
    $row['from'] = $row['from_email'];
    return $row;
}

/** A PHPMailer ready to connect. 465 is TLS from the start; other ports upgrade with STARTTLS. */
function mail_client(array $cfg, array $m): PHPMailer\PHPMailer\PHPMailer {
    if (empty($m['host']) || empty($cfg['autoload']) || !is_file($cfg['autoload'])) throw new RuntimeException('mail is not configured');
    require_once $cfg['autoload'];
    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $m['host'];
    $mail->Port = (int)($m['port'] ?? 587);
    $mail->SMTPAuth = true;
    $mail->Username = $m['username'];
    $mail->Password = $m['password'];
    $mail->SMTPSecure = $mail->Port === 465 ? 'ssl' : 'tls';
    $mail->Timeout = 15;
    $mail->CharSet = 'UTF-8';
    $mail->setFrom($m['from'] ?? $m['username'], $m['from_name'] ?? 'SaralMailer');
    return $mail;
}
