<?php
/**
 * Paid plans, bought in the account area with Razorpay. Prices live here (never taken from the browser), the keys in
 * sm_pay_settings (secret encrypted, set in the admin console), each purchase in sm_orders and the running plan in
 * sm_subscriptions. A plan starts only when Razorpay itself says the order is paid. Used by user-api.php,
 * admin-api.php and plans-cron.php. Needs mail-lib.php (seal/unseal).
 */

declare(strict_types=1);

const GST_PERCENT = 18;
const ORDER_DAYS  = 3;   // how long an unpaid order is still asked about
const PERIODS     = ['monthly' => 30, 'yearly' => 365];
const FREE        = ['rate_limit_per_min' => 60, 'daily_quota' => 100, 'max_emails_per_bulk' => 100, 'max_active_bulk' => 1, 'max_pending_single' => 20];
// in rising order; prices in rupees, before GST
const PLANS = [
    'starter'      => ['name' => 'Starter', 'monthly' => 499, 'yearly' => 4990,
        'limits' => ['rate_limit_per_min' => 60, 'daily_quota' => 1000, 'max_emails_per_bulk' => 1000, 'max_active_bulk' => 1, 'max_pending_single' => 50]],
    'professional' => ['name' => 'Professional', 'monthly' => 1499, 'yearly' => 14990,
        'limits' => ['rate_limit_per_min' => 300, 'daily_quota' => 5000, 'max_emails_per_bulk' => 5000, 'max_active_bulk' => 3, 'max_pending_single' => 100]],
];

const PAY_TABLES = [
    "CREATE TABLE IF NOT EXISTS sm_pay_settings (
       id            SMALLINT    PRIMARY KEY CHECK (id = 1),
       key_id        VARCHAR(80) NOT NULL,
       secret_sealed TEXT        NOT NULL,
       updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW())",
    "CREATE TABLE IF NOT EXISTS sm_orders (
       id             SERIAL PRIMARY KEY,
       client_id      INTEGER     NOT NULL REFERENCES api_clients(id) ON DELETE CASCADE,
       plan           VARCHAR(20) NOT NULL,
       period         VARCHAR(10) NOT NULL,
       base_paise     INTEGER     NOT NULL,
       gst_paise      INTEGER     NOT NULL,
       total_paise    INTEGER     NOT NULL,
       rzp_order_id   VARCHAR(60) NOT NULL UNIQUE,
       rzp_payment_id VARCHAR(60),
       status         VARCHAR(10) NOT NULL DEFAULT 'created',
       paid_until     TIMESTAMPTZ,
       created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
       paid_at        TIMESTAMPTZ)",
    "CREATE TABLE IF NOT EXISTS sm_subscriptions (
       client_id  INTEGER     PRIMARY KEY REFERENCES api_clients(id) ON DELETE CASCADE,
       plan       VARCHAR(20) NOT NULL,
       paid_until TIMESTAMPTZ NOT NULL)",
];

/**
 * One request over a plain socket. The web PHP on the API server has neither curl nor allow_url_fopen, so neither is
 * used. Returns [status, body], or null when no answer came.
 */
function http_call(string $verb, string $url, array $headers, ?string $body): ?array {
    $u = parse_url($url);
    $tls = ($u['scheme'] ?? '') === 'https';
    $port = $u['port'] ?? ($tls ? 443 : 80);
    $sock = @stream_socket_client(($tls ? 'tls' : 'tcp') . "://{$u['host']}:$port", $errno, $errstr, 5, STREAM_CLIENT_CONNECT,
        stream_context_create($tls ? ['ssl' => ['peer_name' => $u['host'], 'SNI_enabled' => true]] : []));
    if ($sock === false) { error_log("saralmailer connect {$u['host']}: $errstr"); return null; }
    stream_set_timeout($sock, 55);
    $target = ($u['path'] ?? '/') . (isset($u['query']) ? '?' . $u['query'] : '');
    if ($body !== null) $headers[] = 'Content-Length: ' . strlen($body);
    $request = "$verb $target HTTP/1.0\r\nHost: {$u['host']}" . (isset($u['port']) ? ":$port" : '') . "\r\n"
        . implode("\r\n", $headers) . "\r\nUser-Agent: saralmailer-accounts\r\nConnection: close\r\n\r\n" . (string)$body;
    for ($sent = 0; $sent < strlen($request); $sent += $n) {
        $n = fwrite($sock, substr($request, $sent, 65536));
        if (!$n) { fclose($sock); return null; }
    }
    $raw = (string)stream_get_contents($sock);
    fclose($sock);
    $split = strpos($raw, "\r\n\r\n");
    if ($split === false || !preg_match('#^HTTP/\S+\s+(\d{3})#', $raw, $m)) return null;
    return [(int)$m[1], substr($raw, $split + 4)];
}

function pay_query(PDO $pdo, string $sql, array $args = []): PDOStatement { $s = $pdo->prepare($sql); $s->execute($args); return $s; }

/** Whether the tables are there (user-setup.php makes them). */
function pay_ready(PDO $pdo): bool { return (bool)$pdo->query("SELECT to_regclass('sm_subscriptions')")->fetchColumn(); }

/** The saved Razorpay keys, or null when online payment is not set up. */
function pay_keys(PDO $pdo, array $cfg): ?array {
    if (!pay_ready($pdo)) return null;
    $row = $pdo->query('SELECT * FROM sm_pay_settings WHERE id = 1')->fetch(PDO::FETCH_ASSOC);
    if (!$row) return null;
    return ['key_id' => $row['key_id'], 'secret' => unseal($cfg, $row['secret_sealed']), 'updated_at' => $row['updated_at']];
}

/** A call to Razorpay: [status, decoded body]; status 0 when it did not answer. */
function razorpay(array $cfg, array $keys, string $verb, string $path, ?array $payload = null): array {
    $headers = ['Authorization: Basic ' . base64_encode($keys['key_id'] . ':' . $keys['secret']), 'Accept: application/json'];
    if ($payload !== null) $headers[] = 'Content-Type: application/json';
    $answer = http_call($verb, rtrim($cfg['razorpay_base'] ?? 'https://api.razorpay.com/v1', '/') . $path, $headers, $payload === null ? null : json_encode($payload));
    if (!$answer) return [0, []];
    return [$answer[0], json_decode($answer[1], true) ?: []];
}

/** Ask Razorpay about an order of ours and, if it has been paid in full, start the plan. True once it is paid. */
function pay_settle(PDO $pdo, array $cfg, array $keys, array $order, ?string $paymentId = null): bool {
    if ($order['status'] === 'paid') return true;
    [$status, $rzp] = razorpay($cfg, $keys, 'GET', '/orders/' . rawurlencode($order['rzp_order_id']));
    if ($status !== 200 || ($rzp['status'] ?? '') !== 'paid' || (int)($rzp['amount_paid'] ?? 0) < (int)$order['total_paise']) return false;
    if ($paymentId === null) {
        [$s, $list] = razorpay($cfg, $keys, 'GET', '/orders/' . rawurlencode($order['rzp_order_id']) . '/payments');
        foreach ($s === 200 ? ($list['items'] ?? []) : [] as $p) if (($p['status'] ?? '') === 'captured') $paymentId = (string)$p['id'];
    }
    pay_activate($pdo, (int)$order['id'], $paymentId);
    return true;
}

/** Mark the order paid and give its limits — once, however many times it is called. */
function pay_activate(PDO $pdo, int $orderId, ?string $paymentId): void {
    $pdo->beginTransaction();
    try {
        $o = pay_query($pdo, "UPDATE sm_orders SET status = 'paid', paid_at = NOW(), rzp_payment_id = ? WHERE id = ? AND status = 'created' RETURNING *",
            [$paymentId, $orderId])->fetch(PDO::FETCH_ASSOC);
        if ($o) {
            $days = PERIODS[$o['period']];
            // the same plan bought again adds to the time left; another plan starts today
            $until = pay_query($pdo, 'INSERT INTO sm_subscriptions AS s (client_id, plan, paid_until) VALUES (?, ?, NOW() + make_interval(days => ?))
                ON CONFLICT (client_id) DO UPDATE SET plan = EXCLUDED.plan, paid_until = CASE WHEN s.plan = EXCLUDED.plan AND s.paid_until > NOW()
                    THEN s.paid_until + make_interval(days => ?) ELSE EXCLUDED.paid_until END
                RETURNING paid_until', [$o['client_id'], $o['plan'], $days, $days])->fetchColumn();
            pay_query($pdo, 'UPDATE sm_orders SET paid_until = ? WHERE id = ?', [$until, $orderId]);
            pay_limits($pdo, (int)$o['client_id'], $o['plan'], PLANS[$o['plan']]['limits']);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function pay_limits(PDO $pdo, int $client, string $plan, array $limits): void {
    $sets = implode(', ', array_map(fn($k) => "$k = ?", array_keys($limits)));
    pay_query($pdo, "UPDATE api_clients SET $sets WHERE id = ?", [...array_values($limits), $client]);
    pay_query($pdo, 'INSERT INTO sm_client_meta (client_id, plan) VALUES (?, ?) ON CONFLICT (client_id) DO UPDATE SET plan = EXCLUDED.plan, updated_at = NOW()', [$client, $plan]);
}

/** Plans whose time is up go back to the free limits (all of them, or one account's). */
function pay_expire(PDO $pdo, ?int $client = null): int {
    if (!pay_ready($pdo)) return 0;
    $gone = pay_query($pdo, 'DELETE FROM sm_subscriptions WHERE paid_until <= NOW()' . ($client ? ' AND client_id = ?' : '') . ' RETURNING client_id',
        $client ? [$client] : [])->fetchAll(PDO::FETCH_COLUMN);
    foreach ($gone as $id) pay_limits($pdo, (int)$id, 'free', FREE);
    return count($gone);
}

/** Orders that were paid for but whose browser never came back (all of them, or one account's). */
function pay_pending(PDO $pdo, array $cfg, array $keys, ?int $client = null): int {
    $rows = pay_query($pdo, "SELECT * FROM sm_orders WHERE status = 'created' AND created_at > NOW() - make_interval(days => ?)"
        . ($client ? ' AND client_id = ?' : '') . ' ORDER BY id DESC LIMIT ' . ($client ? 3 : 200), $client ? [ORDER_DAYS, $client] : [ORDER_DAYS])->fetchAll(PDO::FETCH_ASSOC);
    $n = 0;
    foreach ($rows as $o) $n += (int)pay_settle($pdo, $cfg, $keys, $o);
    return $n;
}
