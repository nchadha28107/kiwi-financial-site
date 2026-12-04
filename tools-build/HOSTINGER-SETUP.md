# Hosting on Hostinger: leads and rates

Standard Hostinger shared hosting runs PHP and cron jobs, so both jobs below need no extra services.

## 1. Upload the site

Upload everything in the project folder to `public_html` (hPanel > Files > File Manager, or Git deploy).
You do not need to upload `.git`. `tools-build/` and `cron/` are safe to upload because each has a
`.htaccess` that blocks web access.

## 2. Lead emails (apply form, contact form, call-back popup)

All three post to `api/lead.php`, which emails the address in `api/lead-config.php`.

Current settings:
- Leads go **to** `pankaj@kiwifinancial.co.nz`.
- The email is sent **from** `info@kiwifinancial.co.nz`. The customer's own email is set as "Reply-To",
  so pressing Reply in your inbox writes to the customer.
- Customers who give an email address also get a short confirmation. Their replies go to `pankaj@`.
- It uses Hostinger's built-in `mail()` (free, no accounts). Limit: 10 per minute and 100 per day,
  and each form lead with an email address uses 2.

Do NOT create `info@` or `pankaj@` mailboxes in Hostinger. This domain's real mailboxes are in
Microsoft 365 (its MX record points to Microsoft). A duplicate mailbox in Hostinger would receive nothing.

### Test before going live
1. Temporarily set `'to'` in `api/lead-config.php` to your own address, upload, and submit each form once
   (contact page, apply page, and the "Request a call back" button).
2. Check the inbox **and the Junk folder**.
3. Put `'to'` back to `pankaj@kiwifinancial.co.nz`.

### If emails go missing
The domain's sender list (SPF) does not include Hostinger's servers, so Microsoft may junk or reject
mail sent this way. Symptoms: nothing arrives, or it lands in Junk. The fix is an email service that the
domain authorises. The plan is Resend (free: 3,000 per month, 100 per day):
1. Register at resend.com and add the domain `kiwifinancial.co.nz`.
2. Add the DNS records Resend shows at Hostinger (hPanel > Domains > DNS). Review them first: they must
   not change the existing MX or the root SPF record that Microsoft 365 relies on.
3. Send the API key to be placed in a server-only file. The script then needs a small change to call Resend.

Do not delete or edit the Microsoft MX or SPF records.

## 3. Daily rate refresh (cron)

`cron/update-rates.php` pulls today's advertised rates from ratesapi.nz and rewrites `data/rates.json`.
If the feed is down or looks wrong it leaves the current file alone. Set this up after the site is live.

1. hPanel > Advanced > **Cron Jobs**.
2. Create a job:
   - Command: `/usr/bin/php /home/<your-hostinger-user>/domains/<your-domain>/public_html/cron/update-rates.php`
     (hPanel shows your exact home path and PHP path on that page.)
   - Working example for the test site (a subdomain folder inside the main domain's `public_html`):
     `/usr/bin/php /home/u155246249/domains/kiwifinancial.co.nz/public_html/new/cron/update-rates.php`
   - The File Manager address bar shows a virtual path (`/<id>/files/public_html/...`). Do not copy it. The real
     path starts with `/home/<user>/domains/<domain>/public_html/`. A wrong path gives "Could not open input file".
   - Hostinger shows a cron job's output on its own page. A `>> file.log` redirect stays empty, so do not rely on it.
   - Do not overwrite `data/rates.json` when re-uploading the site: the cron keeps the live copy current.
   - Schedule: once a day, for example 7:00 (`0 7 * * *`).
3. Click "Run now" once and open `https://<your-domain>/data/rates.json` to confirm `last_updated` changed.

The site shows "Updated Xd ago" when the data is older than 7 days, so you will see if the job stops.
Cash-back percentages are not in the feed; edit them by hand in `data/rates.json` when a lender changes theirs.
