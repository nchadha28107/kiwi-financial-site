<?php
/**
 * POST /api/lead.php
 *
 * Receives an enquiry from the Apply or Contact form (JSON) and emails it to the
 * adviser inbox set in lead-config.php. Plain PHP mail(), the same mechanism the
 * original site's contact_process.php relied on, so it runs on standard Hostinger
 * shared hosting with no extra services.
 *
 * Responses: 200 {"ok":true} on success. Anything else is a failure and the
 * browser shows its retry message, so a lead is never reported as sent when it was not.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body);
    exit;
}

function clean_line(string $s): string
{
    // Strip CR/LF so user input can never inject extra mail headers.
    return trim(preg_replace('/[\r\n\t]+/', ' ', $s));
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['error' => 'method_not_allowed']);
}

$cfg = require __DIR__ . '/lead-config.php';
if (getenv('KFS_DRY_RUN')) { $cfg['dry_run'] = true; } // local testing only

// Same-site check. Browsers always send Origin on cross-site POSTs.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && empty($cfg['dry_run']) && !empty($cfg['allowed_origins']) && !in_array($origin, $cfg['allowed_origins'], true)) {
    respond(403, ['error' => 'origin_not_allowed']);
}

$raw = file_get_contents('php://input', false, null, 0, 64 * 1024 + 1);
if ($raw === false || strlen($raw) > 64 * 1024) {
    respond(413, ['error' => 'payload_too_large']);
}
$p = json_decode($raw, true);
if (!is_array($p)) {
    respond(400, ['error' => 'bad_json']);
}

$name  = clean_line((string)($p['contact']['name'] ?? ''));
$phone = clean_line((string)($p['contact']['phone'] ?? ''));
$email = clean_line((string)($p['contact']['email'] ?? ''));
$body  = (string)($p['notification']['emailBody'] ?? '');
$subj  = clean_line((string)($p['notification']['subject'] ?? 'New website enquiry'));
$goal  = clean_line((string)($p['goal'] ?? 'Enquiry'));

if ($name === '' || mb_strlen($name) > 120 || $phone === '' || $body === '') {
    respond(400, ['error' => 'missing_fields']);
}
if (!preg_match('/^[0-9 +()\-]{8,20}$/', $phone)) {
    respond(400, ['error' => 'invalid_contact']);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $email = ''; // optional field: ignore a bad address rather than lose the lead
}
if (mb_strlen($body) > 8000) {
    $body = mb_substr($body, 0, 8000);
}
if (mb_strlen($subj) > 200) {
    $subj = mb_substr($subj, 0, 200);
}

// Simple per-IP rate limit.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rlFile = sys_get_temp_dir() . '/kfs-lead-rl-' . md5($ip) . '.json';
$now = time();
$hits = [];
if (is_file($rlFile)) {
    $hits = json_decode((string)file_get_contents($rlFile), true) ?: [];
    $hits = array_values(array_filter($hits, fn($t) => $t > $now - 3600));
}
if (count($hits) >= (int)($cfg['max_per_hour'] ?? 6)) {
    respond(429, ['error' => 'rate_limited']);
}
$hits[] = $now;
@file_put_contents($rlFile, json_encode($hits));

function build_headers(array $cfg, string $replyTo = ''): string
{
    $fromName = clean_line((string)($cfg['from_name'] ?? ''));
    $from = clean_line((string)$cfg['from']);
    $h  = 'From: ' . ($fromName !== '' ? mb_encode_mimeheader($fromName, 'UTF-8') . " <$from>" : $from) . "\r\n";
    if ($replyTo !== '') {
        $h .= "Reply-To: $replyTo\r\n";
    }
    $h .= "MIME-Version: 1.0\r\n";
    $h .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $h .= "Content-Transfer-Encoding: 8bit\r\n";
    return $h;
}

function deliver(array $cfg, string $to, string $subject, string $text, string $replyTo = ''): bool
{
    if (!empty($cfg['dry_run'])) {
        $entry = "==== " . date('c') . "\nTO: $to\nSUBJECT: $subject\n\n$text\n\n";
        return file_put_contents(sys_get_temp_dir() . '/kfs-outbox.log', $entry, FILE_APPEND) !== false;
    }
    return mail($to, mb_encode_mimeheader($subject, 'UTF-8'), $text, build_headers($cfg, $replyTo));
}

$text = $body . "\n\n----------------------------------------------------------\n"
      . "Call back: $phone\n"
      . "Goal: $goal\n";

if (!deliver($cfg, (string)$cfg['to'], $subj, $text, $email)) {
    respond(502, ['error' => 'notify_failed']);
}

// Customer confirmation is best-effort and never fails the lead.
if (!empty($cfg['send_auto_reply']) && $email !== '') {
    $first = explode(' ', $name)[0] ?: 'there';
    $reply = "Hi $first,\n\n"
        . "Thanks for getting in touch. We have received your enquiry and one of our advisers will contact you within one business day.\n\n"
        . "If it is urgent, call us on 027 303 0000.\n\n"
        . "Kiwi Financial Solutions\n\n"
        . "This enquiry is not a loan application and no credit check has been performed. Lending criteria apply. "
        . "Kiwi Financial Solutions Limited (FSP1005296) is authorised under the financial advice provider licence of "
        . "Link Financial Group 2022 Limited (FSP1004590).\n";
    @deliver($cfg, $email, "We've received your enquiry - Kiwi Financial Solutions", $reply, (string)($cfg['auto_reply_reply_to'] ?? ''));
}

respond(200, ['ok' => true]);
