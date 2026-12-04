# Decision log

What was changed, why, and where. Newest batch first. This file is for reference only and is not uploaded to the website.

---

## Batch: follow-up (4 December 2026)
- **Loans settled:** now **$400M+** (home and About). Supersedes item 7 below. Written as M, not B, because $400B exceeds all NZ residential mortgage lending.
- **Asterisks** now sit on the figure (`.star` class in `style.css`), not the label, on every calculator result. Column and section headings (Net cost*, Year-by-year schedule*) keep theirs.
- **Rishabh's chips:** Residential lending, Construction & Development, Commercial. Pankaj unchanged.
- **PDFs:** amortisation and the new repayment PDF share one builder with the logo in the header.
- **Brand assets:** rebuilt from `tools-build/brand-source/logo-original.png` (5000px) by `build-brand-assets.ps1`. Logos, favicon, app icons and OG image all regenerated. Old `logo.jpg` (200px) is no longer used.
- **Favicon:** explicit 16/32 PNG links plus `favicon.ico?v=2` on every page. The `?v=2` forces browsers to refetch.
- **Privacy Policy** last-updated date: 7 December 2026.
- **Apply form LVR badge:** shows "LVR 80%" in one neutral colour.

## Batch: website review changes (December 2026)

### 1. Office hours
- **Change:** Monday to Friday is now 9:30am to 6:30pm. Saturday stays "by appointment".
- **Where:** footer (`tools-build/layout.js`), Contact page hours box (`contact.html`), and the Google business data (`tools-build/prerender.js`, opens 09:30, closes 18:30).
- **Why the business data too:** Google reads opening hours from it. If it disagreed with the footer, search results could show the old hours.

### 2. "Pre-approvals in 48 hours" now has an asterisk
- **Change:** the home-page badge reads "in 48 hours*". A footnote sits in the Live lender comparison panel:
  > *Pre-approval timeframes are indicative only and are not guaranteed. Timing depends on each lender's current processing times and on us receiving a complete application with all supporting documents. A pre-approval is conditional and is not a final loan approval.
- **Why this wording:** it follows the usual style for a timing claim: say it is indicative, give the two real dependencies (lender processing times and a complete application), and make clear a pre-approval is not final approval.
- **Same panel:** the rates note now also says "subject to change without notice. Not an offer of finance."
- **Not changed:** the Asset Finance page says straightforward deals "can be approved in 24-48 hours with the right documentation". That is already qualified, so I left it.

### 3. TSB, Heartland Bank, ICBC and Bank of China are never recommended
- **Rule:** they stay on our lender list (footer and Disclosure Statement) but never appear where we suggest or compare a lender.
- **How:** each of the four has `"recommend": false` in `data/lenders.json`. Two places read that flag:
  - **`assets/js/rates.js`** drops them once, when the rates load. That one filter covers the home rates ticker, the Live lender comparison, the Today's Rates table, the best-value table, and the "lowest rate" pre-fill on the repayment calculator.
  - **`tools-build/layout.js`** drops them from the moving logo strip on the home page.
- **Why one flag instead of deleting the data:** the rates feed still collects them, so showing a bank again later is a one-word change in `lenders.json`, with no code change.
- **Tested in a browser:** none of the four appears in any of those places. The rate picker now suggests only ANZ, ASB, BNZ, Westpac, Kiwibank, SBS or The Co-operative Bank.
- **Rates table wording:** the note mentioning Heartland as an example was removed.
- **Still shown:** SBS and The Co-operative Bank still appear in the rates ticker, table and rate picker. SBS was already excluded from the Live lender comparison's top three only. Tell me if either should also be hidden.

### 4. Calculator disclaimers
- **Change:** every calculator result now has an asterisk on its headline figure and a full disclaimer below it. The calculators are the home-page calculator, the repayment, refinance and amortisation calculators, and the best-value table on Today's Rates.
- **Standard wording**, adjusted slightly per tool:
  > *Results are estimates for illustration only. They are not a quote, a pre-approval, an offer of finance or financial advice. They use the figures you enter and assume the interest rate stays the same for the whole term. Your actual repayments and costs will depend on the lender, the rate and terms you are approved for, any fees, and your circumstances, and may change. All lending is subject to lender criteria and responsible lending checks.*
- **Why this wording:**
  - It states what the result is not: quote, pre-approval, offer, advice.
  - It names the main simplifying assumption, a constant rate, which is the biggest gap between the maths and real NZ fixed-rate lending.
  - It lists what will actually set the number.
- **Extra lines per tool:**
  - Refinance: break fees can only be confirmed by the current lender.
  - Amortisation: assumes monthly repayments and no extra repayments.
  - Repayment: the pre-filled rate is indicative and subject to change.
- **Rate tables:** they carry their own note: indicative advertised rates, subject to change without notice, not an offer of finance.
- **For you to review together:** the full list of calculator outputs is in "Calculator outputs to review" below.

### 5. "15+ lenders" is now "35+ lenders"
- **Count:** the Disclosure Statement lists 6 bank lenders and 34 non-bank lenders, which is **40**. Excluding AIA, which is an insurer, it is **39**. Either way it is 35 or more, so the rule you set gives "35+".
- **Where:** every page, the footer, page descriptions, the "How it works" step, the home and About stats, and the apply form.
- **Fixed alongside:** a home-loan FAQ said "the other fourteen" lenders. It now says "the others".

### 6. Years of experience: 13+
- **Change:** the home and About stats now show 13+. Pankaj's bio now says "over 13 years" and his short intro "13+ years in lending".
- **Note:** the bio is your original website text. Only the number was changed.

### 7. $400 billion loans settled: NOT applied, please confirm
- **Status:** the figure still shows **$200M+** on the home page and the About page.
- **Why I held it:** the Reserve Bank's own data puts **all** residential mortgage lending in New Zealand at about $400 billion. That is $401.7bn at 30 September 2026 ([RBNZ LVR positions summary, Q3 2026](https://www.rbnz.govt.nz/-/media/project/sites/rbnz/files/statistics/series/c/c35/lvr-positions-key-points-q3-2026.pdf)). A claim of $400 billion settled would mean one adviser firm had arranged the entire national mortgage book.
- **The risk:** a figure that can't be substantiated is a risk under the Fair Trading Act and the FMC Act's fair dealing rules for financial advice.
- **Likely intent:** $400 million. Confirm the right figure and I'll update both pages.

### 8. Team chips (About page and home page)
- **Both advisers:** Residential lending, Construction & Development, Commercial, Asset finance, Health & risk insurance.
- **Pankaj only:** Complex cases.
- **Removed:** Rishabh's old chips (Client care, Applications, Settlement support).
- **Fixed:** "Development" now has a capital D.
- **Insurance chip name:** "Health & risk insurance" is used instead of "Personal risk insurance". It is the term most people understand, and it covers both product groups in the Disclosure Statement: personal risk and health cover.
- **Please confirm:** I read your note as "Asset finance" and "Health & risk insurance" going on **both** advisers, with "Complex cases" as Pankaj's only extra. If those two should be Pankaj-only, it is one line in `tools-build/layout.js`.

### 9. Removed the "0 bank shareholders / $0 cost to you" block
- **Change:** the home-page block with the logo, the "too many Kiwis accepted their bank's offer" paragraph and the 0 and $0 stats is gone.
- **Layout:** the "Why Kiwi Financial?" points now sit in a centred 2 x 2 layout that stacks on phones. I checked it at desktop and phone width.
- **Why:** "$0 cost to you" contradicts the Disclosure Statement, which lists fees that can apply.

### 10. "You pay us nothing" and other "free" claims
- **Rule used:** say what the Disclosure Statement supports.
  - The Disclosure Statement says: "Generally, we do not charge you a fee... However, there are some situations where fees may apply", and "Any fees... will be discussed and agreed with you prior to implementing your advice."
- **Changed:**
  - "You pay us nothing" became **"Usually no fee to you**: We are generally paid by the lender you choose. If a fee applies to your situation, we discuss and agree it with you before we go ahead."
  - "Free service" became "Free initial consultation", on every page and in the call-back popup.
  - "Free Advice" and "Get free advice" became "Free Initial Consultation" and "Book a free consultation".
  - "It costs you nothing" became "In most cases our advice costs you nothing".
  - "no cost" became "no obligation".
  - FAQ "Does using a mortgage adviser cost me anything?" now answers "In most cases, no". It then explains when a fee can apply and that it is agreed in advance.
  - Google business data "priceRange" changed from "Free service" to "Free initial consultation".
- **Kept, because they are true:**
  - Free calculators.
  - "Book a free consultation", "a free, no-obligation conversation" and "It costs nothing to ask".
  - "Apply free" buttons, because submitting an application costs nothing. Tell me if you'd prefer "Apply now" there too.

### 11. PDF download for the amortisation schedule
- **What:** the Amortisation calculator has a "Download PDF" button. The PDF has:
  - Your branding and contact details.
  - The inputs and headline results.
  - The full year-by-year table.
  - The disclaimer and licensing line.
  - "Indicative estimate only" and page numbers on every page.
- **Tested:** it produces a 2-page file for a 30-year loan.
- **How it loads:** the PDF library (jsPDF, version pinned) loads only when someone clicks the button, so the page doesn't load it on every visit. If it can't load, for example because the network blocks it, the visitor sees a message suggesting Print, then Save as PDF.
- **Not added yet:** the repayment calculator also has a year-by-year table behind "Show amortisation table". I can add the same button there if you want.

### 12. New service: Health & Risk Insurance
- **Why:** the original site and the Disclosure Statement both cover insurance advice, but the new site had no page for it.
- **Page:** `services/insurance.html`. It appears in the Services menu, footer, home services grid and Services page.
- **Content source:** the product list (life, trauma, TPD, income protection, mortgage and household expenses cover, health and medical) and the fee wording come straight from the Disclosure Statement. The rest is general information with no specific premiums, insurer comparisons or promises.
- **Template changes:** insurance isn't lending, so the template's lending-specific parts can now be overridden per page. This page has:
  - No calculator.
  - No "what lenders want to see" section.
  - A "contact us" button instead of the loan application form, because that form has no insurance option.
  - An insurance footnote (insurer terms, exclusions and acceptance) instead of the CCCFA one.
- **Lending pages unchanged:** I compared all six lending pages before and after the template change. Their content is identical.
- **Contact form:** now has a "Health & risk insurance" topic.
- **Layout to confirm:** the home services grid now has 7 cards, so the last row has one card on its own. Options are to leave it or move insurance to a separate "Also" row. Tell me which you prefer.

### 13. Disclosure Statement: scope of advice order
- **Change:** the four lending items now come first, and the three insurance and ACC items follow.
- **Wording:** unchanged. Only the order moved.

### 14. Refinance calculator
- **Break fees and switching costs:**
  - The field starts **empty**, is marked "required" and has a red outline until filled in. Before, it was pre-filled with $2,500.
  - Total saving and break-even show "Enter your costs" until a value is entered. 0 is accepted, and shows "Immediate".
  - **Why:** a pre-filled figure anchors people on a number that may be far from their real break fee.
  - The help text now tells people their current lender can quote the exact break fee, and to enter 0 if there are none.
- **Repayment frequency:** weekly, fortnightly or monthly can now be chosen. The repayments and per-period saving follow the choice. Break-even is always shown in months, so it reads the same whichever frequency is picked.
- **Asterisks:** on "You could save", annual saving, interest saved, total saving after costs and break-even.
- **"Pre-filled with today's best":** removed. This page never loaded live rates; 4.89% was a fixed example. The hint now links to Today's Rates instead.
- **Tested in a browser:** empty start, entering a fee, 0, switching frequency and clearing the fee. The yearly saving agrees between monthly and fortnightly.

### Also done while in these files
- **Removed placeholder social links** (facebook.com, linkedin.com and instagram.com home pages) from the Google business data, matching the earlier removal of the footer icons.
- **Page descriptions:** the home and refinance descriptions were shortened to stay under 160 characters.

### Open items for you
1. **Loans settled figure:** confirm it, most likely $400 million (item 7).
2. **Team chips:** confirm Asset finance and Health & risk insurance go on both advisers (item 8).
3. **"Apply free" buttons:** keep or change (item 10).
4. **Repayment calculator PDF:** add the button there too (item 11).
5. **Services grid:** layout with 7 cards (item 12).
6. **Unverified claims:** "500+ Kiwis helped", and the Google business data's "5.0 rating from 87 reviews". I didn't write the review numbers into anything visible, but they are in the page data Google reads. If they aren't your real Google review figures, they should be removed, because Google penalises review markup that doesn't match real reviews.
7. **Resimac:** it appears in the footer lender list but not in the Disclosure Statement's provider list.

### Calculator outputs to review
| Where | Output | Asterisk | Disclaimer |
|---|---|---|---|
| Home, repayment calculator | Your estimated repayment | Yes | Standard |
| Repayment calculator page | Your estimated repayment, totals, schedule table | Yes | Standard + pre-filled rate note |
| Refinance calculator | Saving per period, annual saving, interest saved, total after costs, break-even (months) | Yes | Standard + break-fee note |
| Amortisation calculator | Monthly repayment, total interest, total repaid, schedule, PDF | Yes | Standard + monthly/no-extra-repayments note |
| Today's Rates, best value | Interest, cash back, net cost | Yes ("Net cost*") | Estimate note + rates note |
| Today's Rates, rates table | Advertised rates | n/a | Rates note (subject to change) |
| Home, Live lender comparison | Top 3 rates, yearly gap | n/a | Rates note + pre-approval footnote |

---

## Earlier batches
- **Leads:** sent by `api/lead.php` with Hostinger PHP `mail()`, from info@ to pankaj@, with the visitor's address as Reply-To. Setup is in `HOSTINGER-SETUP.md`.
- **Daily rates refresh:** `cron/update-rates.php`.
- **Analytics:** parked in `tools-build/parked-analytics/`.
- **Legal pages:** copied word for word from the original site.
- **Licensing wording:** Link Financial Group (FSP1004590) is the licence holder.
