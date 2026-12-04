<?php
/**
 * Lead delivery settings for api/lead.php (Hostinger / any PHP host).
 *
 * Edit the values below. This file only returns an array and prints nothing,
 * so visiting it in a browser shows a blank page.
 */
return [
    // WHERE EVERY LEAD IS SENT (apply form, contact form and the call-back popup).
    // Put your own address here to test, then switch back.
    'to' => 'pankaj@kiwifinancial.co.nz',

    // Sender shown on the email. Customers see this on the auto-reply.
    // Note: the domain's email is handled by Microsoft 365, so mail sent from the web host
    // may be junked. If a test email does not arrive in the inbox, check Junk, and see
    // tools-build/HOSTINGER-SETUP.md ("If emails go missing").
    'from' => 'info@kiwifinancial.co.nz',
    'from_name' => 'Kiwi Financial Solutions',

    // Also email the customer a short "we got it" message when they gave an email address.
    'send_auto_reply' => true,
    // Where a customer's reply to that auto-reply goes.
    'auto_reply_reply_to' => 'pankaj@kiwifinancial.co.nz',

    // Only accept submissions from these sites. Leave empty to accept any.
    'allowed_origins' => [
        'https://kiwifinancial.co.nz',
        'https://www.kiwifinancial.co.nz',
        'https://new.kiwifinancial.co.nz', // TEST SITE ONLY - remove this line when you go live
    ],

    // Max submissions per visitor IP per hour (stops form spam).
    'max_per_hour' => 6,

    // Local testing: true writes the email to a file in the system temp folder
    // (kfs-outbox.log) instead of sending it. Must be false on the live site.
    'dry_run' => false,
];