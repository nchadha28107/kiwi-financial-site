<?php
/**
 * Refreshes data/rates.json from ratesapi.nz. Run it from a Hostinger cron job.
 *
 *   php /home/<user>/domains/<domain>/public_html/cron/update-rates.php
 *
 * This is a PHP port of tools-build/update-rates.js --pull, so the shared host
 * does not need Node. Same matching rules:
 *   - fixed terms come only from the first matching product tier (no mixing a
 *     "special" with a "standard" in one row),
 *   - floating falls back to the lender's lowest listed floating rate,
 *   - cash contributions are not in the feed and are preserved as they are.
 *
 * Safety: if the feed is unreachable, malformed, or returns too few rates, the
 * existing rates.json is left untouched and the script exits non-zero.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('This script only runs from the command line.');
}

const SOURCE = 'https://www.ratesapi.nz/api/v1/mortgage-rates';
const UA = 'Mozilla/5.0 (compatible; KiwiFinancialSolutions/1.0; +https://kiwifinancial.co.nz)';

// our slug => institution name in the feed, and the product tiers to read (priority order)
const INSTITUTIONS = [
    'anz'         => ['api' => 'ANZ',               'products' => ['Special', 'Standard']],
    'asb'         => ['api' => 'ASB',               'products' => ['Standard']],
    'bnz'         => ['api' => 'BNZ',               'products' => ['Standard']],
    'westpac'     => ['api' => 'Westpac',           'products' => ['Special', 'Standard']],
    'kiwibank'    => ['api' => 'Kiwibank',          'products' => ['Special', 'Standard']],
    'tsb'         => ['api' => 'TSB Bank',          'products' => ['Special', 'Standard']],
    'sbs'         => ['api' => 'SBS Bank',          'products' => ['Special', 'Residential']],
    'cooperative' => ['api' => 'Co-operative Bank', 'products' => ['Owner Occupied', 'Standard']],
    'heartland'   => ['api' => 'Heartland Bank',    'products' => ['Residential']],
    'icbc'        => ['api' => 'ICBC',              'products' => ['Standard']],
    'boc'         => ['api' => 'Bank of China',     'products' => ['Special', 'Standard']],
    'resimac'     => ['api' => 'Resimac',           'products' => ['Prime Full Doc']],
];

const TERMS = [
    'floating' => null,
    'fixed_6m' => 6,
    'fixed_1y' => 12,
    'fixed_2y' => 24,
    'fixed_3y' => 36,
    'fixed_5y' => 60,
];

function fail(string $msg): void
{
    fwrite(STDERR, "FAILED: $msg\n");
    exit(1);
}

function fetch_feed(): array
{
    $ch = curl_init(SOURCE);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT => 40,
        CURLOPT_USERAGENT => UA,
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
    ]);
    $body = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($body === false) {
        fail("could not reach ratesapi.nz ($err)");
    }
    if ($code !== 200) {
        fail("ratesapi.nz returned HTTP $code");
    }
    $feed = json_decode($body, true);
    if (!is_array($feed) || !isset($feed['data']) || !is_array($feed['data'])) {
        fail('unexpected feed format');
    }
    return $feed;
}

function matches_term(array $r, string $termKey): bool
{
    $months = TERMS[$termKey];
    if ($months === null) {
        return (bool)preg_match('/floating/i', (string)($r['term'] ?? ''));
    }
    return ($r['termInMonths'] ?? null) === $months;
}

/** Returns ['rate'=>float,'product'=>string,'sourceUrl'=>?string] or null. */
function pick_rate(array $node, array $preference, string $termKey): ?array
{
    $isFloating = TERMS[$termKey] === null;
    $products = $node['products'] ?? [];

    foreach ($preference as $wanted) {
        $product = null;
        foreach ($products as $p) {
            if (stripos((string)($p['name'] ?? ''), $wanted) !== false) { $product = $p; break; }
        }
        if (!$product) continue;
        foreach ($product['rates'] ?? [] as $r) {
            if (matches_term($r, $termKey) && ($r['rateType'] ?? '') === 'advertised') {
                return ['rate' => $r['rate'], 'product' => $product['name'], 'sourceUrl' => $r['sourceUrl'] ?? null];
            }
        }
        if (!$isFloating) return null; // preferred tier exists but has no rate for this term
    }
    if (!$isFloating) return null;

    $best = null;
    foreach ($products as $p) {
        foreach ($p['rates'] ?? [] as $r) {
            if (matches_term($r, $termKey) && ($r['rateType'] ?? '') === 'advertised') {
                if ($best === null || $r['rate'] < $best['rate']) {
                    $best = ['rate' => $r['rate'], 'product' => $p['name'], 'sourceUrl' => $r['sourceUrl'] ?? null];
                }
            }
        }
    }
    return $best;
}

$file = __DIR__ . '/../data/rates.json';
$data = json_decode((string)@file_get_contents($file), true);
if (!is_array($data) || empty($data['rates'])) {
    fail('data/rates.json is missing or unreadable');
}

$feed = fetch_feed();
$byName = [];
foreach ($feed['data'] as $node) {
    if (isset($node['name'])) $byName[$node['name']] = $node;
}

$rows = [];
$changes = 0;
$withFixed1y = 0;
foreach ($data['rates'] as $row) {
    $cfg = INSTITUTIONS[$row['slug']] ?? null;
    $node = $cfg ? ($byName[$cfg['api']] ?? null) : null;
    if (!$node) {
        echo "  ! {$row['slug']}: not matched in feed, left unchanged\n";
        $rows[] = $row;
        if (($row['fixed_1y'] ?? null) !== null) $withFixed1y++;
        continue;
    }
    $next = $row;
    $product = null;
    $sourceUrl = null;
    foreach (array_keys(TERMS) as $termKey) {
        $hit = pick_rate($node, $cfg['products'], $termKey);
        $next[$termKey] = $hit ? $hit['rate'] : null;
        if ($hit && $termKey !== 'floating' && $product === null) {
            $product = $hit['product'];
            $sourceUrl = $hit['sourceUrl'];
        }
        if ($hit && $sourceUrl === null) $sourceUrl = $hit['sourceUrl'];
        if (($row[$termKey] ?? null) !== $next[$termKey]) {
            $changes++;
            echo "  {$row['slug']}.$termKey: " . json_encode($row[$termKey] ?? null) . ' -> ' . json_encode($next[$termKey]) . "\n";
        }
    }
    $next['product'] = $product;
    $next['source_url'] = $sourceUrl;
    if ($next['fixed_1y'] !== null) $withFixed1y++;
    $rows[] = $next;
}

// Sanity check before overwriting good data.
if ($withFixed1y < 4) {
    fail("only $withFixed1y lenders had a 1-year rate, refusing to overwrite rates.json");
}

$tz = new DateTimeZone('Pacific/Auckland');
$data['rates'] = $rows;
$data['source'] = 'ratesapi.nz';
$data['source_url'] = SOURCE;
$data['source_collected_at'] = $feed['lastUpdated'] ?? null;
$data['note'] = "Advertised rates collected from each institution's own website via ratesapi.nz. " . ($feed['termsOfUse'] ?? '');
$data['last_updated'] = (new DateTime('now', $tz))->format('Y-m-d\TH:i:sP');

$json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
$tmp = $file . '.tmp';
if (file_put_contents($tmp, $json, LOCK_EX) === false || !rename($tmp, $file)) {
    @unlink($tmp);
    fail('could not write data/rates.json (check file permissions)');
}

echo $changes ? "\n$changes rate change(s).\n" : "\nNo rate changes.\n";
echo "Stamped {$data['last_updated']}\n";
