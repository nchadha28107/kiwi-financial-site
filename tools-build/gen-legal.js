/* Generates the legal pages from a shared shell.
 *
 * The body text of the Website Disclaimer, Privacy Policy and Disclosure
 * Statement is copied word for word from the original site
 * (kiwifinancial.co.nz: websitedisclaimer.html, privacypolicy.html and
 * importantinformation.html). Do not reword it - it is compliance content.
 * Only change it when the original changes.
 */
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'legal');

const J = '';
const H = '';
const para = (t) => `<p>${t}</p>`;

/* Presentation only - never touches the wording. Turns "<p><b>1. Title</b><br>text" into a
   heading plus paragraph, splits the body into cards at each <h2>, and builds a jump menu. */
const slugify = (s) => s.replace(/<[^>]+>/g, '').toLowerCase().replace(/&amp;/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function layoutBody(body, splitBreaks) {
  body = body.replace(/<p>\s*<b>([^<]+)<\/b><br>/g, '<h2>$1</h2><p>');
  if (splitBreaks) body = body.replace(/<br>/g, '</p><p>'); // each line becomes its own paragraph
  const parts = body.split(/(?=<h2[ >])/).map((s) => s.trim()).filter(Boolean);
  const nav = [];
  const cards = parts.map((chunk) => {
    const m = chunk.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/);
    if (!m) return `<section class="legal-card">${chunk}</section>`;
    const id = slugify(m[1]);
    nav.push([id, m[1]]);
    return `<section class="legal-card" id="${id}">${chunk}</section>`;
  });
  const jump = nav.length > 2
    ? `<nav class="legal-nav" aria-label="On this page">${nav.map(([id, h]) => `<a href="#${id}">${h.replace(/^\d+\.\s*/, '')}</a>`).join('')}</nav>`
    : '';
  return jump + cards.join('\n');
}

const PAGES = [
  {
    slug: 'disclaimer',
    title: 'Website Disclaimer',
    desc: 'Website disclaimer for Kiwi Financial Solutions: general information only, not personalised financial advice.',
    body: [
      `The information provided and services described in this website are of a general nature and are not intended to be personalised financial advice to a retail client. The information provided in this website is not intended to be a substitute for professional advice. You may seek appropriate personalised financial advice from a qualified professional to suit your individual circumstances. While every effort is made to ensure the information on this website is up-to-date and correct, Kiwi Financial Solutions makes no representations or warranties of any kind, express or implied, about the accuracy, reliability, completeness, suitability or availability of the website or the information about the products and services provided on the website. The information on this website is subject to change at any time. Kiwi Financial Solutions is under no obligation to update any information on this website or correct any errors in the information after it is published on the website. Any reference on this website to historical information and performance of a product or service may not necessarily be a good guide to future performance. You are solely responsible for any actions you take or do not take by relying on such information. To the full extent legally allowable the directors, contractors, associates and staff of Kiwi Financial Solutions expressly disclaim all and any liability and responsibility to any person in respect of anything, and of the consequences of anything, done or omitted to be done by any such person in reliance, whether wholly or partially, upon the whole or any part of the contents of this website. The disclaimers and limitations of liability do not prejudice your rights under the Consumer Guarantees Act 1993, nor are they intended to exclude liability arising under statute.`,
      `The information published on this website is governed by, and has been prepared to comply with, the New Zealand law. The information is only intended for persons within the New Zealand jurisdiction and is not intended for persons outside the New Zealand jurisdiction. Kiwi Financial Solutions does not accept responsibility for the compliance of this information with the laws of any other country. The laws of New Zealand shall govern your use of the website and by visiting this website you hereby agree to submit to the exclusive jurisdiction of the New Zealand courts. Although Kiwi Financial Solutions regularly updates its virus protection software, it does not warrant that the server that makes the information and contents of this website available is free of viruses or bugs. You acknowledge that it is your responsibility to implement sufficient procedures and virus checks (including anti-virus and other security checks) to satisfy your particular requirements for the correct display and/or presentation of any material contained on this website.`,
      `Through this website you may be able to link to other websites which are not under the control of Kiwi Financial Solutions. Kiwi Financial Solutions has no knowledge of or control over the nature, content, and availability of those websites. Kiwi Financial Solutions does not sponsor, recommend, or endorse anything contained on these linked websites. Kiwi Financial Solutions does not accept any liability of any description for any loss suffered by you by relying on anything contained or not contained on these linked websites.`,
      `Every effort is made to keep the website up and running smoothly. However, Kiwi Financial Solutions takes no responsibility for, and will not be liable for, any loss you may suffer due to the website being temporarily unavailable either during its planned maintenance or due to technical or other issues beyond our control.`,
      `All materials on this website are protected by copyright and intellectual property laws and are the property of Kiwi Financial Solutions unless otherwise explicitly stated. The website may also contain a number of trademarks, logos and symbols which are either owned by Kiwi Financial Solutions or used with the approval of respective companies. Nothing on the website should be construed as granting any licence to use any trademark without the permission of the trademark owner. Any material on this website that is identified as being subject to copyright of a third party, authorisation to use or reproduce such material must be obtained from that third party. Unless stated otherwise, you may access and download the materials located on this website only for personal, non-commercial use.`
    ].map(para).join('\n      ')
  },

  {
    slug: 'privacy',
    splitBreaks: true,
    title: 'Privacy Policy',
    desc: 'Privacy Policy for Kiwi Financial Solutions Limited: how we collect, use and disclose your personal information.',
    body: `
      ${para('<b>1. Our commitment to protect your privacy</b><br>We understand how important it is to protect your personal information. This document sets out our privacy commitment in respect of personal information we hold about you and what we do with that information. It is important to us that you are confident that any personal information we hold about you will be treated in a way which ensures protection of your personal information. Our commitment in respect of personal information is to abide by the Privacy Principles set out in the Privacy Act 2020 (or any successor legislation) (the Privacy Act) and all other applicable laws. This Privacy Policy applies in addition to, and does not limit, our rights and obligations under the Privacy Act and other applicable laws.')}
      ${para('<b>2. Who are we</b><br>References in this Privacy Policy to \u201Cwe\u201D, \u201Cus\u201D and \u201Cour\u201D means,<br>Kiwi Financial Solutions Limited<br>acting through a Financial Adviser.')}
      ${para('<b>3. Your authorisation</b><br>By providing us with personal information or engaging us to provide you with services, you consent to the collection, use, storage and disclosure of personal information in accordance with this Privacy Policy.')}
      ${para('<b>4. Changes to our Privacy Policy</b><br>We may change our Privacy Policy from time to time, by providing you with an updated version, to reflect changes in the law and also our business needs so long as the changes do not disadvantage you. By continuing to engage us you will be deemed to have accepted the updated Privacy Policy.')}
      ${para('<b>5. What personal information do we collect?</b><br>When we refer to personal information we mean information that identifies, or is capable of identifying, you. This includes, for example, your name, date of birth, address, contact details, account details and occupation.<br>If you engage us to provide services to you, we may collect personal information about your financial situation or goals in order to recommend mortgage and insurance products that we are permitted to advise on <strong>(Products).</strong>')}
      ${para('<b>6. Why do we collect your personal information?</b><br>We collect your personal information for the purposes of our and relevant third parties\u2019 services and relationship with you (refer to section 9 below: \u201CWho do we disclose your personal information to?\u201D). For example:')}
      <ul ${J}>
        <li>responding to your requests or inquiries;</li>
        <li>providing services to you (e.g. to enable us to recommend Products to you);</li>
        <li>sending communications and direct marketing to you about products and services we think may be of interest to you (whether through mail, telephone or electronic means (including email and SMS/MMS);</li>
        <li>market research; and</li>
        <li>any other purpose authorised by you or the Privacy Act.</li>
      </ul>
      ${para('If you do not wish to receive marketing information, you may \u201Copt out\u201D at any time by notifying us. We may also collect personal information (including credit information and health information) on behalf of the lenders, insurers and other providers of Products that you choose to apply for <strong>(Product Providers).</strong> Product Providers will have their own Privacy Policy that applies to the information that we collect on their behalf.')}
      ${para('<b>7. How do we collect your personal information?</b><br>Generally we will collect your personal information directly from you. For example, we collect your personal information if you submit information to us, make inquiries via email or provide personal information during conversations between you and us. We may also collect your personal information from:')}
      <ul ${J}>
        <li><strong>LINK FINANCIAL GROUP 2022 LIMITED</strong> and its related bodies corporate;</li>
        <li>credit reporting agencies;</li>
        <li>with your authorisation, banks (e.g. through the use of illion BankStatements) and employers;</li>
        <li>Product Providers (e.g. during the term of any loan or insurance we have arranged on your behalf, in order to answer your queries or assist you with your financial arrangements as your circumstances change). If applicable, the Product Providers may also periodically disclose your loan balance or premium to us in connection with the payment of ongoing commission to us over the term of your loan or insurance; and</li>
        <li>any other person authorised by you or the Privacy Act.</li>
      </ul>
      ${para('If you provide any personal information about anyone else to us, you confirm that you have collected that personal information in accordance with the Privacy Act and that the individual concerned has:')}
      <ul ${J}>
        <li>authorised the disclosure to us and the collection, use and disclosure of their personal information by us in accordance with this Privacy Policy; and</li>
        <li>has been informed of their right to access and request correction of their personal information.</li>
      </ul>
      ${para('<b>8. Updating your personal information</b><br>We will generally rely on you to ensure the information we hold about you is accurate. If any of your details change, please let us know as soon as possible by contacting us.')}
      ${para('<b>9. Who do we disclose your personal information to?</b><br>We may disclose your personal information to the following people if we consider it necessary to do so for the purposes described in section 6 above:')}
      <ul ${J}>
        <li>LINK FINANCIAL GROUP 2022 LIMITED and its related bodies corporate;</li>
        <li>Product Providers and other prospective lenders, third parties or other intermediaries in relation to your finance or insurance requirements (including a prospective lender\u2019s mortgage insurer (if any), any person with whom a lender or insurer proposes to enter into contractual arrangements, any person who provides a guarantee or security and any trustee and any assignee or potential assignee of a lender\u2019s or insurer\u2019s rights);</li>
        <li>our referral partners who can help you with other services;</li>
        <li>contractors or service providers;</li>
        <li>investors, or any entity that has an interest in our business or any entity to whom we consider assigning or transferring any of our rights or obligations or selling all or part of our business;</li>
        <li>anyone who we are legally required or authorised to share your information with, including regulators and government agencies;</li>
        <li>to auditors (such as LINK FINANCIAL GROUP 2022 LIMITED) to ensure we are providing services to you that are in your best interests, and in accordance with current regulations;</li>
        <li>your employer and referees, as well as credit reporting and identity verification agencies; and</li>
        <li>any other person or entity authorised by you or the Privacy Act.</li>
      </ul>
      ${para('You acknowledge and agree that credit reporting agencies may hold your credit information (including default information) on their systems and use such information to provide their credit reporting services, which may include providing your credit information (including default information) to their customers.<br>Prior to disclosing any of your personal information to another person or organisation, we will take all reasonable steps to satisfy ourselves that the person or organisation has a commitment to protecting your personal information at least equal to our commitment.')}
      ${para('<b>10. Do we disclose your personal information to anyone outside New Zealand?</b><br>We may use cloud storage to store the personal information we hold about you. The cloud storage and the IT servers may be located outside New Zealand.<br>We may also disclose personal information to LINK FINANCIAL GROUP 2022 LIMITED and its related bodies corporate, and third party suppliers and service providers located overseas for some of the purposes listed above.')}
      ${para('<b>11. Are you required to provide personal information to us?</b><br>You are not required to provide any personal information to us but if you choose not to it might affect our ability to provide services to you and your ability to obtain finance, insurance and other Products from Product Providers.<br>In most circumstances it will be necessary for us to identify you in order to successfully do business with you. However, where it is lawful and practicable to do so, we will offer you the opportunity of doing business with us without providing us with personal information, for example, if you make general inquiries about interest rates or current promotional offers.')}
      ${para('<b>12. Access and correction to your personal information</b><br>You may access and request correction of any of the personal information that we hold about you at any time by contacting us. We may charge a fee for our reasonable costs of retrieving and supplying the information to you.')}
      ${para('<b>13. Privacy and your personal information</b><br>We collect the personal information we need to provide you with financial advice and to meet our legal obligations. Most of this information is provided directly by you.<br>In some cases, we may also collect personal information about you from third parties, such as product providers, public records, or other advisers involved in your financial affairs.<br>When this happens, the Privacy Act 2020 requires us to take reasonable steps to inform you, as soon as reasonably practicable, about what information has been collected, why we need it, how it will be used, and who it may be shared with.<br>We only collect information that is necessary for providing advice or meeting our regulatory requirements.<br>You can request access or correct your personal information at any time by contacting us.<br>For further information about how personal information is handled and the types of third parties involved, please refer to the <a href="https://lfg.co.nz/privacy-statement/" rel="noopener noreferrer" target="_blank">Link Financial Groups Privacy Statement.</a>')}
      ${para('<b>14. Further information</b><br>If you have any questions on our Privacy Policy or your personal information please contact us. This Privacy Policy was last updated on <b>7 December 2026.</b>')}`
  },

  {
    slug: 'disclosure',
    title: 'Disclosure Statement',
    desc: 'Disclosure Statement for Kiwi Financial Solutions Limited: licensing, scope of advice, fees, conflicts of interest, complaints and duties.',
    body: `
      <h2 ${H}>LICENCING INFORMATION</h2>
      ${para('Link Financial Group 2022 Limited (FSP1004590) holds a licence issued by the Financial Markets Authority to provide financial advice. Kiwi Financial Solutions Limited (FSP1005296) is authorised by that licence to provide financial advice.')}

      <h2 ${H}>CONTACT DETAILS</h2>
      ${para('Link Financial Group 2022 Limited is the Financial Advice Provider.<br>You can contact us at:<br>Phone: 0800 466 784<br>Email: <a href="mailto:admin@lfg.co.nz">admin@lfg.co.nz</a><br>Address: 1-1 Antares Place Rosedale, Auckland')}

      <h2 ${H}>NATURE &amp; SCOPE OF ADVICE</h2>
      ${para('Our advisers provide advice about:')}
      <ul ${J}>
        <li>Mortgages and personal lending.</li>
        <li>Determining how much you can afford to borrow Selecting an appropriate lender and mortgage structure.</li>
        <li>How to structure your repayments to pay off your mortgage sooner.</li>
        <li>Structuring and refixing your current lending.</li>
        <li>Personal insurance (risk), including health insurance.</li>
        <li>Business Risk Insurance (Key Person, Shareholder Protection benefits, Business Overheads/Expenses)</li>
        <li>ACC advice.</li>
      </ul>
      ${para('We provide advice in relation to the following lending products:')}
      <ul ${J}>
        <li>Mortgages</li><li>Personal loans</li><li>Top Ups</li><li>Fixed rate rollovers</li><li>Debt consolidation</li><li>Business loans</li>
      </ul>
      ${para('We provide advice in relation to the following insurance products:')}
      <ul ${J}>
        <li>Life Insurance</li><li>Trauma Insurance</li><li>Total and permanent disability insurance</li><li>Income Protection insurance</li><li>Mortgage and household expenses cover</li><li>Health/medical insurance</li>
      </ul>

      <h2 ${H}>PROVIDERS</h2>
      ${para('We provide advice in relation to products provided by the following companies:')}
      <p style="color:var(--muted)"><b><u>Bank Lenders</u></b></p>
      <table class="providers" style="width:100%;color:var(--muted)">
        <tr><td width="50%">ANZ</td><td width="50%">ASB</td></tr>
        <tr><td>BNZ</td><td>Kiwibank</td></tr>
        <tr><td>SBS</td><td>Westpac</td></tr>
      </table>
      <p style="color:var(--muted);margin-top:24px"><b><u>Non-Bank Lenders</u></b></p>
      <table class="providers" style="width:100%;color:var(--muted)">
        <tr><td width="50%">AIA</td><td width="50%">ICBC</td></tr>
        <tr><td>ASAP</td><td>Liberty Finance</td></tr>
        <tr><td>Avanti Finance</td><td>Link Home Loans</td></tr>
        <tr><td>Basecorp Finance</td><td>Metro Finance</td></tr>
        <tr><td>Bizcap</td><td>Oxford Finance</td></tr>
        <tr><td>CFML Loans</td><td>Pallas Capital</td></tr>
        <tr><td>China Construction Bank</td><td>Pioneer Finance</td></tr>
        <tr><td>Cressida Capital</td><td>Property Funding</td></tr>
        <tr><td>DBR Property Finance</td><td>Prospa</td></tr>
        <tr><td>Fico Finance</td><td>Simplify</td></tr>
        <tr><td>Finbase</td><td>The Co-Operative Bank</td></tr>
        <tr><td>First Mortgage Trust</td><td>Strata Funding</td></tr>
        <tr><td>Funding Partners</td><td>Unity</td></tr>
        <tr><td>General Finance</td><td>XCEDA</td></tr>
        <tr><td>Get Capital</td><td>Zagga</td></tr>
        <tr><td>Go Lend</td><td></td></tr>
        <tr><td>Gold Band Finance</td><td></td></tr>
        <tr><td>Heartland Bank</td><td></td></tr>
        <tr><td>Southern Cross Partners</td><td></td></tr>
      </table>
      <p style="color:var(--muted);margin-top:24px"><b><u>Insurance</u></b></p>
      <table class="providers" style="width:100%;color:var(--muted)">
        <tr><td width="50%">AIA</td><td width="50%">Chubb</td></tr>
        <tr><td>NIB</td><td></td></tr>
      </table>

      <h2 ${H}>FEES AND EXPENSES</h2>
      ${para('Generally, we do not charge you a fee for our services. This is because our advisers are usually remunerated by way of commission by the providers of products we recommend. However, there are some situations where fees may apply.')}
      <ul ${J}>
        <li>On occasion, some providers may not pay a commission. In this situation, we may charge a fee. The fee payable will be a fair reflection of the time required to provide you with advice and obtain approval for you. For mortgages, this fee can be added to your loan amount and will be paid at the time your loan is advanced.</li>
        <li>Where your adviser has obtained approval from a lender or insurer who does pay commission, but you decide not to proceed with the advice, we may charge you a fee based on a fair reflection of the time required to provide you with advice and obtain approval for you.</li>
        <li>For lending advice, If a product or service provider requires that we repay commission within 28 months of settlement of your mortgage or lending product. We will invoice you for the full amount of commission that lender requires us to repay them back, this will be invoiced accordingly and needs to be repaid within 7 days of invoice.</li>
        <li>For insurance advice, should you proceed with a policy implementation after advice from your adviser, and then cancel, amend, or change your policy within 25 months of premium payments, we may charge you a fee for the time spent to provide advice and obtain approval on your behalf.</li>
        <li>Client not proceeding fee: In the event you use my advisory services and then instruct me not to proceed with an application for the product we\u2019ve been discussing or approach the lender directly, I may charge you a once-off fee to cover the cost of my time. Any such fee would be calculated based on a rate of $250 (plus GST, if any) per hour of my time spent providing financial advice to you in connection with the applicable product. You will be invoiced for any such fee and will be given 14 days to make payment.</li>
        <li>Fees for Business Loans: Flat fee $4,000 or 1% of the loan amount whichever is higher. Below mentioned are payment terms:
          <ol>
            <li>$2,000 to be paid by you at the time of application and is non-refundable irrespective of the outcome of the application. This is to compensate us for the work involved. Balance amount is to be paid at the time loan is approved.</li>
            <li>Any commission paid to us directly by the lender will be deducted from the total fees applicable and adjusted in the fee payable by you on loan approval. Any fees relating to advice that may apply will be discussed and agreed with you prior to implementing your advice. Where a fee is charged, you will be issued with an invoice. This will be payable within 14 days or as otherwise agreed to with your adviser.</li>
          </ol>
        </li>
      </ul>

      <h2 ${H}>CONFLICTS OF INTEREST</h2>
      ${para('We receive commissions from some of the lenders and insurers that we recommend. For lending, the amount of commission is based on the amount of the loan and will vary depending on the lending provider. For insurances, the amount of commission is based on the amount of premium associated with your cover and may vary depending on the insurer. Specific commissions will be advised to you when advice is provided.')}
      ${para('From time to time, product providers may also reward us for the overall business we provide to them. They may give us tickets to sports events, hampers, or other incentives.')}
      ${para('To ensure that our financial advisers prioritise the client\u2019s interests above their own, we follow an advice process that ensures our personalised recommendations are made on the basis of the client\u2019s goals and circumstances, as advised to us.')}
      ${para('Our financial advisers complete regular training, including how to manage conflicts of interest. Each adviser has a regular compliance review of their advice process.')}
      ${para('Pankaj is a director and shareholder in the following residential property development companies:')}
      <ul ${J}>
        <li>Namata Road Investments Limited</li>
        <li>Hills Road Investment Limited</li>
        <li>Dundale Holdings Limited</li>
        <li>OCTA 22 Property Investments Limited</li>
        <li>OCTA 22 Blyton Property Limited</li>
        <li>OCTA 22 Westminster Property Limited</li>
      </ul>

      <h2 ${H}>DISPUTES AND COMPLAINTS</h2>
      ${para('If you are not satisfied with our financial advice service you can make a complaint by emailing <a href="mailto:complaints@lfg.co.nz">complaints@lfg.co.nz</a>, or by calling 0800 466 784. You can also write to us at: 1/1 Antares Place, Rosedale, Auckland. When we receive a complaint, we will consider it using our internal complaints process:')}
      ${para('We will consider your complaint and let you know how we intend to resolve it. We may need to contact you to get further information about your complaint.')}
      ${para('We aim to resolve complaints within 10 working days of receiving them. If we cannot, we will contact you within that time to let you know we need more time to consider your complaint.')}
      ${para('We will contact you by phone or email to let you know whether we can resolve your complaint and how we propose to do so.')}
      ${para('If we cannot resolve your complaint, or you are not satisfied with the way we propose to do so, you can contact Financial Disputes Resolution Scheme (FDRS). FDRS provides a free, independent dispute resolution service that may help investigate or resolve your complaint if we have not been able to resolve your complaint to your satisfaction. You can contact FDRS by phone on 0508 337 337, or by emailing <a href="mailto:enquiries@fdrs.org.nz">enquiries@fdrs.org.nz</a>.')}

      <h2 ${H}>DUTIES INFORMATION</h2>
      ${para('Kiwi Financial Solutions, and anyone who gives financial advice on our behalf, has duties under the Financial Markets Conduct Act 2013 relating to the way that we give advice. We are required to:')}
      <ul ${J}>
        <li>give priority to your interests by taking all reasonable steps to make sure our advice is not materially influenced by our own interests</li>
        <li>exercise care, diligence, and skill in providing you with advice</li>
        <li>meet standards of competence, knowledge and skill set by the Code of Professional Conduct for Financial Advice Services (these are designed to make sure that we have the expertise needed to provide you with advice)</li>
        <li>meet standards of ethical behaviour, conduct and client care set by the Code of Professional Conduct for Financial Advice Services (these are designed to make sure we treat you as we should and give you suitable advice).</li>
      </ul>
      ${para('This is only a summary of the duties that we have. More information is available by contacting us, or by visiting the Financial Markets Authority website at <a href="https://www.fma.govt.nz" rel="noopener noreferrer" target="_blank">www.fma.govt.nz</a>.')}

      <h2 ${H}>PRIVACY AND YOUR PERSONAL INFORMATION</h2>
      ${para('To provide you with financial advice, we need to collect, use and share personal information about you. Wherever reasonably possible, this information is collected directly from you.')}
      ${para('There may be times when personal information about you is collected from other sources, including product providers, your other advisers, publicly available records, or information required to meet legal and regulatory requirements.')}
      ${para('Where personal information is collected indirectly, we will take reasonable steps to ensure you are informed in accordance with the Privacy Act 2020.')}
      ${para('You have the right to request access to, and correct, the personal information we hold about you.')}
      ${para('For further information, please refer to the Kiwi Financial Solutions <a href="privacy.html">Privacy Statement.</a>')}`
  }
];

const page = (p) => `<!DOCTYPE html>
<html lang="en-NZ" data-root="../" data-page="legal">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title} | Kiwi Financial Solutions</title>
<meta name="description" content="${p.desc}">
<link rel="canonical" href="https://kiwifinancial.co.nz/legal/${p.slug}.html">
<meta name="theme-color" content="#0C0634">
<meta property="og:type" content="website">
<meta property="og:title" content="${p.title} | Kiwi Financial Solutions">
<meta property="og:description" content="${p.desc}">
<meta property="og:image" content="https://kiwifinancial.co.nz/assets/images/og-image.png">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/images/favicon-32.png?v=2">
<link rel="icon" type="image/png" sizes="16x16" href="../assets/images/favicon-16.png?v=2">
<link rel="icon" href="../favicon.ico?v=2" sizes="any">
<link rel="apple-touch-icon" href="../assets/images/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/css/style.css">
</head>

<body>
<a class="skip-link" href="#main">Skip to content</a>
<div data-component="header"></div>
<noscript><div class="wrap" style="padding:20px 0"><img src="../assets/images/logo@2x.png" width="160" alt="Kiwi Financial Solutions - Auckland Mortgage Advisers"><p><a href="../index.html">Home</a> &middot; <a href="tel:+64273030000">027 303 0000</a></p></div></noscript>

<main id="main">

  <section class="hero page-hero" style="padding-bottom:clamp(40px,5vw,56px)">
    <div class="hero__mesh" aria-hidden="true"></div>
    <div class="wrap">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="../index.html">Home</a><span>/</span><span>${p.title}</span></nav>
      <h1 style="margin-bottom:12px">${p.title}</h1>
    </div>
  </section>

  <section class="section">
    <div class="wrap legal" style="max-width:900px">
      ${layoutBody(p.body, p.splitBreaks)}

      <div class="btn-row" style="margin-top:36px">
        ${PAGES.filter(o => o.slug !== p.slug).map(o => `<a class="btn btn--outline btn--sm" href="${o.slug}.html">${o.title}</a>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section cta-band">
    <div class="wrap">
      <p style="font-size:1.1rem">This information is provided only as a guide. Kiwi Financial Solutions will give you a better understanding of your position with a free consultation. Call us on <a href="tel:+64273030000">027 303 0000</a> or email via the <a href="../contact.html">Contact Us page</a>.</p>
    </div>
  </section>

</main>

<div data-component="footer"></div>
<script src="../assets/js/config.js"></script>
<script src="../assets/js/site.js" defer></script>
</body>
</html>
`;

fs.mkdirSync(OUT, { recursive: true });
// The original site has no separate "Important Information" page - its disclosure
// statement lives at importantinformation.html - so the duplicate page is removed.
const stale = path.join(OUT, 'important-information.html');
if (fs.existsSync(stale)) { fs.unlinkSync(stale); console.log('  removed legal/important-information.html'); }
PAGES.forEach(p => {
  fs.writeFileSync(path.join(OUT, p.slug + '.html'), page(p), 'utf8');
  console.log('  wrote legal/' + p.slug + '.html');
});
console.log('Legal pages generated.');
