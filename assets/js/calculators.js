/* ==========================================================================
   Kiwi Financial Solutions - calculator engine
   Pure JS maths. Chart.js is used only for rendering.
   ========================================================================== */
(function (w) {
  'use strict';

  var FREQ = { weekly: 52, fortnightly: 26, monthly: 12 };
  var FREQ_LABEL = { weekly: 'per week', fortnightly: 'per fortnight', monthly: 'per month' };

  var money = new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD', maximumFractionDigits: 0 });
  var money2 = new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var num = new Intl.NumberFormat('en-NZ');

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function parseNum(v) { var n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }

  /**
   * Standard amortising payment.
   * M = P * [r(1+r)^n] / [(1+r)^n - 1]   with r = annual rate / periods per year
   */
  function payment(principal, annualRatePct, years, periodsPerYear) {
    var n = Math.round(years * periodsPerYear);
    if (principal <= 0 || n <= 0) return 0;
    var r = (annualRatePct / 100) / periodsPerYear;
    if (r === 0) return principal / n;
    var f = Math.pow(1 + r, n);
    return principal * (r * f) / (f - 1);
  }

  /**
   * Per-period schedule aggregated into years.
   * extraAnnual is an optional total extra paid per year, spread evenly over the periods. When it is above zero the
   * loan clears early, so the loop stops at payoff and `periods` is the number of payments actually made.
   */
  function schedule(principal, annualRatePct, years, periodsPerYear, extraAnnual) {
    var n = Math.round(years * periodsPerYear);
    var r = (annualRatePct / 100) / periodsPerYear;
    var pay = payment(principal, annualRatePct, years, periodsPerYear);
    var extraPer = Math.max(0, extraAnnual || 0) / periodsPerYear;
    var bal = principal, totalInterest = 0, rows = [], yInt = 0, yPrin = 0, made = 0;

    for (var i = 1; i <= n; i++) {
      var interest = bal * r;
      var princ = Math.min(pay + extraPer - interest, bal);
      bal = Math.max(0, bal - princ);
      totalInterest += interest;
      yInt += interest;
      yPrin += princ;
      made = i;
      var paidOff = extraPer > 0 && bal < 0.005;

      if (i % periodsPerYear === 0 || i === n || paidOff) {
        rows.push({
          year: Math.ceil(i / periodsPerYear),
          interest: yInt,
          principal: yPrin,
          balance: bal
        });
        yInt = 0; yPrin = 0;
      }
      if (paidOff) break;
    }
    return { payment: pay, periods: made, scheduledPeriods: n, totalInterest: totalInterest, totalRepaid: principal + totalInterest, rows: rows };
  }

  /** Converts an extra amount and its own frequency (weekly, fortnightly or monthly) into a yearly total. */
  function extraPerYear(amount, freq) { return Math.max(0, amount) * (FREQ[freq] || 12); }

  /** "27 yrs 4 mths" from a number of periods. */
  function duration(periods, periodsPerYear) {
    var m = Math.round(periods / periodsPerYear * 12);
    var y = Math.floor(m / 12), mo = m % 12;
    var s = [];
    if (y) s.push(y + (y === 1 ? ' yr' : ' yrs'));
    if (mo || !y) s.push(mo + (mo === 1 ? ' mth' : ' mths'));
    return s.join(' ');
  }

  /**
   * Highlighted result shown on every calculator that takes an extra repayment: how much sooner the loan clears,
   * the new term against the original, how many fewer payments, and the interest saved.
   */
  function showExtraSummary(el, impact) {
    if (!el) return;
    el.hidden = !impact;
    if (!impact) return;
    var sooner = impact.paymentsSaved > 0;
    el.innerHTML =
      '<div class="extra-win__head">' + (sooner
        ? 'Pay off your loan <b>' + impact.timeSaved + ' sooner</b>'
        : 'Interest saved with your extra repayment') + '</div>' +
      '<div class="extra-win__grid">' +
        '<div><small>Loan term</small><b>' + impact.newTerm + '</b><span>instead of ' + impact.originalTerm + '</span></div>' +
        '<div><small>Number of payments</small><b>' + num.format(impact.newPeriods) + '</b><span>instead of ' +
          num.format(impact.originalPeriods) + (sooner ? ' (' + num.format(impact.paymentsSaved) + ' fewer)' : '') + '</span></div>' +
        '<div><small>Interest saved</small><b>' + money.format(impact.interestSaved) + '</b><span>over the life of the loan</span></div>' +
      '</div>';
  }
  /** What the extra repayments achieve versus the same loan with none. */
  function extraImpact(base, withExtra, periodsPerYear) {
    return {
      interestSaved: Math.max(0, base.totalInterest - withExtra.totalInterest),
      timeSaved: duration(Math.max(0, base.periods - withExtra.periods), periodsPerYear),
      newTerm: duration(withExtra.periods, periodsPerYear),
      originalTerm: duration(base.periods, periodsPerYear),
      originalPeriods: base.periods,
      newPeriods: withExtra.periods,
      paymentsSaved: Math.max(0, base.periods - withExtra.periods)
    };
  }
  /* ------------------------------------------------------------- UI helpers */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); }

  function setText(sel, value, ctx) { var el = $(sel, ctx); if (el) el.textContent = value; }

  /** Keeps a range slider and a text box in sync and calls back on change. */
  function link(rangeEl, textEl, onChange, format) {
    if (!rangeEl || !textEl) return;
    format = format || function (v) { return num.format(v); };

    function fromRange() {
      textEl.value = format(parseNum(rangeEl.value));
      onChange();
    }
    function fromText() {
      var v = clamp(parseNum(textEl.value), parseNum(rangeEl.min), parseNum(rangeEl.max));
      rangeEl.value = v;
      textEl.value = format(parseNum(rangeEl.value)); // resync so junk input cannot linger
      onChange();
    }
    rangeEl.addEventListener('input', fromRange);
    textEl.addEventListener('input', function () {
      var v = parseNum(textEl.value);
      rangeEl.value = clamp(v, parseNum(rangeEl.min), parseNum(rangeEl.max));
      onChange();
    });
    textEl.addEventListener('blur', fromText);
    textEl.value = format(parseNum(rangeEl.value));
  }

  function radioValue(name, ctx) {
    var el = $('input[name="' + name + '"]:checked', ctx || document);
    return el ? el.value : null;
  }

  /* ------------------------------------------------------------- charts */
  var CHART_COLORS = { principal: '#1A3C5E', interest: '#FF6B35', accent: '#00B89C', line: '#E3EBF3' };

  function chartReady() { return typeof w.Chart !== 'undefined'; }

  function doughnut(canvas, principal, interest) {
    if (!canvas || !chartReady()) return null;
    if (canvas._chart) {
      canvas._chart.data.datasets[0].data = [principal, interest];
      canvas._chart.update('none');
      return canvas._chart;
    }
    canvas._chart = new w.Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['Principal', 'Interest'],
        datasets: [{
          data: [principal, interest],
          backgroundColor: [CHART_COLORS.principal, CHART_COLORS.interest],
          borderColor: '#fff', borderWidth: 3, hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '64%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: function (c) { return c.label + ': ' + money.format(c.parsed); } },
            backgroundColor: '#0C0634', padding: 12, cornerRadius: 10, titleFont: { family: 'Inter' }, bodyFont: { family: 'Inter' }
          }
        }
      }
    });
    return canvas._chart;
  }

  function lineChart(canvas, labels, balances, withExtra) {
    if (!canvas || !chartReady()) return null;
    if (canvas._chart) {
      var ds = canvas._chart.data.datasets;
      canvas._chart.data.labels = labels;
      ds[0].data = balances;
      ds[0].label = withExtra ? 'Standard repayments' : 'Loan balance';
      ds[1].data = withExtra || [];
      ds[1].hidden = !withExtra;
      canvas._chart.options.plugins.legend.display = !!withExtra;
      canvas._chart.update('none');
      return canvas._chart;
    }
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, 300);
    grad.addColorStop(0, 'rgba(0,184,156,.32)');
    grad.addColorStop(1, 'rgba(0,184,156,0)');

    canvas._chart = new w.Chart(canvas, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Loan balance', data: balances,
          borderColor: CHART_COLORS.accent, backgroundColor: grad,
          borderWidth: 3, fill: true, tension: .35, pointRadius: 0, pointHoverRadius: 5
        }, {
          label: 'With extra repayments', data: withExtra || [], hidden: !withExtra,
          borderColor: CHART_COLORS.interest, backgroundColor: 'transparent', borderDash: [6, 5],
          borderWidth: 3, fill: false, tension: .35, pointRadius: 0, pointHoverRadius: 5
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: !!withExtra, position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, pointStyle: 'circle', color: '#6B8099', font: { family: 'Inter' } } },
          tooltip: {
            callbacks: { label: function (c) { return c.dataset.label + ': ' + money.format(c.parsed.y); } },
            backgroundColor: '#0C0634', padding: 12, cornerRadius: 10
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6B8099', font: { family: 'Inter' }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, title: { display: true, text: 'Year', color: '#6B8099' } },
          y: { grid: { color: CHART_COLORS.line }, ticks: { color: '#6B8099', font: { family: 'Inter' }, callback: function (v) { return '$' + (v / 1000) + 'k'; } } }
        }
      }
    });
    return canvas._chart;
  }

  function barChart(canvas, labels, oldData, newData) {
    if (!canvas || !chartReady()) return null;
    if (canvas._chart) {
      canvas._chart.data.datasets[0].data = oldData;
      canvas._chart.data.datasets[1].data = newData;
      canvas._chart.update('none');
      return canvas._chart;
    }
    canvas._chart = new w.Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          { label: 'Current loan', data: oldData, backgroundColor: '#6B8099', borderRadius: 8, maxBarThickness: 56 },
          { label: 'After refinancing', data: newData, backgroundColor: CHART_COLORS.accent, borderRadius: 8, maxBarThickness: 56 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, pointStyle: 'circle', color: '#6B8099', font: { family: 'Inter' } } },
          tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + money.format(c.parsed.y); } }, backgroundColor: '#0C0634', padding: 12, cornerRadius: 10 }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6B8099', font: { family: 'Inter' } } },
          y: { grid: { color: CHART_COLORS.line }, ticks: { color: '#6B8099', callback: function (v) { return '$' + num.format(v / 1000) + 'k'; } } }
        }
      }
    });
    return canvas._chart;
  }

  /* ------------------------------------------------------------- repayment calc */
  function initRepayment(root) {
    root = root || document;
    var box = $('[data-calc="repayment"]', root);
    if (!box) return;

    var priceR = $('#priceRange', box), priceT = $('#priceText', box);
    var depR = $('#depositRange', box), depT = $('#depositText', box);
    var rateR = $('#rateRange', box), rateT = $('#rateText', box);
    var termR = $('#termRange', box), termT = $('#termText', box);
    var exR = $('#exRange', box), exT = $('#exText', box);
    var tableBody = $('#amortBody', box);
    var tableToggle = $('#amortToggle', box);
    var tableWrap = $('#amortWrap', box);

    var last = null; // latest inputs + results, used by the PDF export

    function render() {
      var price = parseNum(priceR.value);
      var deposit = Math.min(parseNum(depR.value), price);
      if (parseNum(depR.value) > price) { depR.value = price; depT.value = num.format(price); }

      var loan = Math.max(0, price - deposit);
      var lvr = price > 0 ? (loan / price) * 100 : 0;
      var rate = parseNum(rateR.value);
      var years = parseNum(termR.value);
      var freq = radioValue('freq', box) || 'fortnightly';
      var pp = FREQ[freq];

      var exFreq = radioValue('exFreq', box) || 'monthly';
      var extra = exR ? parseNum(exR.value) : 0; // the home-page calculator has no extra-repayment field
      var base = schedule(loan, rate, years, pp);
      var res = extra > 0 ? schedule(loan, rate, years, pp, extraPerYear(extra, exFreq)) : base;
      var impact = extra > 0 ? extraImpact(base, res, pp) : null;
      // extra converted to the main repayment frequency, so the headline can show one combined figure
      var extraPer = extra > 0 ? extraPerYear(extra, exFreq) / pp : 0;
      var combined = res.payment + extraPer;
      last = { price: price, deposit: deposit, loan: loan, lvr: lvr, rate: rate, years: years, freq: freq, res: res,
               extra: extra, exFreq: exFreq, impact: impact, extraPer: extraPer, combined: combined };

      setText('#outPayment', money2.format(combined), box);
      setText('#outFreq', FREQ_LABEL[freq], box);
      setText('#outHeroLabel', extra > 0 ? 'Your repayment including extra' : 'Your estimated repayment', box);
      var brk = $('#outBreakdown', box);
      if (brk) {
        brk.hidden = !(extra > 0);
        brk.textContent = money2.format(res.payment) + ' minimum + ' + money2.format(extraPer) + ' extra';
      }
      setText('#outLoan', money.format(loan), box);
      setText('#outLvr', lvr.toFixed(1) + '%', box);
      setText('#outInterest', money.format(res.totalInterest), box);
      setText('#outTotal', money.format(res.totalRepaid), box);
      setText('#outPeriods', num.format(res.periods) + ' payments', box);
      setText('#depositPct', (price > 0 ? (deposit / price * 100).toFixed(1) : '0') + '% deposit', box);

      var exBox = $('#exImpact', box);
      if (exBox) {
        exBox.hidden = !impact;
        if (impact) {
          setText('#exNewTerm', impact.newTerm, exBox);
          setText('#exTimeSaved', impact.timeSaved, exBox);
          setText('#exInterestSaved', money.format(impact.interestSaved), exBox);
          setText('#exOrigTerm', impact.originalTerm, exBox);
        }
      }
      showExtraSummary($('#exSummary', box), impact);

      var lvrNote = $('#lvrNote', box);
      if (lvrNote) {
        if (lvr > 80) {
          lvrNote.textContent = 'Above 80% LVR - low-equity margins or Kainga Ora / First Home Loan options may apply. We can help.';
          lvrNote.hidden = false;
        } else { lvrNote.hidden = true; }
      }

      doughnut($('#chartSplit', box), loan, res.totalInterest);
      setText('#legendPrincipal', money.format(loan), box);
      setText('#legendInterest', money.format(res.totalInterest), box);

      if (tableBody) {
        tableBody.innerHTML = res.rows.map(function (r) {
          return '<tr><td>Year ' + r.year + '</td><td>' + money.format(r.principal) + '</td><td>' +
            money.format(r.interest) + '</td><td>' + money.format(r.balance) + '</td></tr>';
        }).join('');
      }
    }

    link(priceR, priceT, render);
    link(depR, depT, render);
    link(rateR, rateT, render, function (v) { return v.toFixed(2); });
    link(termR, termT, render, function (v) { return String(Math.round(v)); });
    link(exR, exT, render);
    $$('input[name="exFreq"]', box).forEach(function (el) { el.addEventListener('change', render); });
    // The extra amount follows the main repayment frequency until the user picks a frequency for it themselves.
    var exTouched = false;
    $$('input[name="exFreq"]', box).forEach(function (el) { el.addEventListener('change', function () { exTouched = true; }); });
    $$('input[name="freq"]', box).forEach(function (el) {
      el.addEventListener('change', function () {
        if (!exTouched) { var m = $('input[name="exFreq"][value="' + el.value + '"]', box); if (m) m.checked = true; }
        render();
      });
    });

    if (tableToggle && tableWrap) {
      tableToggle.addEventListener('click', function () {
        var open = tableToggle.getAttribute('aria-expanded') === 'true';
        tableToggle.setAttribute('aria-expanded', String(!open));
        tableWrap.hidden = open;
        tableToggle.querySelector('span').textContent = open ? 'Show amortisation table' : 'Hide amortisation table';
      });
    }

    wirePdf($('#rpPdf', box), $('#rpPdfErr', box), function () { return last; }, repaymentPdf,
      'kiwi-financial-repayment-estimate.pdf');

    render();
  }

  /* ------------------------------------------------------------- refinance calc */
  function initRefinance(root) {
    root = root || document;
    var box = $('[data-calc="refinance"]', root);
    if (!box) return;

    var balR = $('#rfBalanceRange', box), balT = $('#rfBalanceText', box);
    var curR = $('#rfCurrentRange', box), curT = $('#rfCurrentText', box);
    var termR = $('#rfTermRange', box), termT = $('#rfTermText', box);
    var newR = $('#rfNewRange', box), newT = $('#rfNewText', box);
    var feeR = $('#rfFeeRange', box), feeT = $('#rfFeeText', box);
    var feeField = $('#rfFeeField', box);
    // Switching costs start empty on purpose: a pre-filled figure anchors people on a number that may be far
    // from their real break fee. Results that depend on costs stay hidden until the user enters a value (0 is valid).
    var feeEntered = false;

    function render() {
      var bal = parseNum(balR.value);
      var years = parseNum(termR.value);
      var oldRate = parseNum(curR.value);
      var newRate = parseNum(newR.value);
      var fees = feeEntered ? parseNum(feeR.value) : 0;
      var freq = radioValue('rfFreq', box) || 'monthly';
      var pp = FREQ[freq];

      var oldRes = schedule(bal, oldRate, years, pp);
      var newRes = schedule(bal, newRate, years, pp);

      var periodSaving = oldRes.payment - newRes.payment;
      var annualSaving = periodSaving * pp;
      var monthlyEquivalent = annualSaving / 12;
      var lifetimeSaving = (oldRes.totalRepaid - newRes.totalRepaid) - fees;
      var breakEven = monthlyEquivalent > 0 ? fees / monthlyEquivalent : Infinity; // in months

      setText('#rfOldPay', money2.format(oldRes.payment), box);
      setText('#rfNewPay', money2.format(newRes.payment), box);
      setText('#rfMonthly', money2.format(Math.max(0, periodSaving)), box);
      setText('#rfPer', FREQ_LABEL[freq], box);
      $$('.rf-freq', box).forEach(function (el) { el.textContent = FREQ_LABEL[freq]; });
      setText('#rfAnnual', money.format(Math.max(0, annualSaving)), box);
      setText('#rfInterestSaved', money.format(Math.max(0, oldRes.totalInterest - newRes.totalInterest)), box);

      if (feeField) feeField.classList.toggle('invalid', !feeEntered);
      if (!feeEntered) {
        setText('#rfLifetime', 'Enter your costs', box);
        setText('#rfBreakEven', 'Enter your costs', box);
      } else {
        setText('#rfLifetime', money.format(Math.max(0, lifetimeSaving)), box);
        setText('#rfBreakEven', isFinite(breakEven) && breakEven > 0
          ? Math.ceil(breakEven) + (Math.ceil(breakEven) === 1 ? ' month' : ' months')
          : (fees === 0 && periodSaving > 0 ? 'Immediate' : 'No saving at this rate'), box);
      }

      // No asterisk on a prompt such as "Enter your costs"; it belongs on a figure.
      ['#rfLifetime', '#rfBreakEven'].forEach(function (sel) {
        var el = $(sel, box); if (el) el.classList.toggle('no-star', !feeEntered);
      });

      var verdict = $('#rfVerdict', box);
      if (verdict) {
        if (periodSaving <= 0) {
          verdict.textContent = 'Your current rate is already lower. Talk to us about restructuring instead of switching.';
          verdict.className = 'disclaimer';
        } else if (!feeEntered) {
          verdict.textContent = 'Enter your break fees and switching costs to see your total saving and break-even point.';
          verdict.className = 'disclaimer';
        } else {
          verdict.textContent = 'Switching could save you an estimated ' + money.format(annualSaving) +
            ' a year*. Cash contributions from lenders may improve this further.';
          verdict.className = 'nudge';
        }
      }

      barChart($('#rfChart', box),
        ['Total interest', 'Total repaid'],
        [oldRes.totalInterest, oldRes.totalRepaid],
        [newRes.totalInterest, newRes.totalRepaid + fees]);
    }

    link(balR, balT, render);
    link(curR, curT, render, function (v) { return v.toFixed(2); });
    link(termR, termT, render, function (v) { return String(Math.round(v)); });
    link(newR, newT, render, function (v) { return v.toFixed(2); });

    // Fee field: not wired through link(), because link() always writes a number back and would turn
    // an empty box into "0" - the user has to choose that value themselves.
    if (feeR && feeT) {
      feeT.addEventListener('input', function () {
        feeEntered = feeT.value.trim() !== '';
        if (feeEntered) feeR.value = clamp(parseNum(feeT.value), parseNum(feeR.min), parseNum(feeR.max));
        render();
      });
      feeT.addEventListener('blur', function () {
        if (!feeEntered) return;
        feeR.value = clamp(parseNum(feeT.value), parseNum(feeR.min), parseNum(feeR.max));
        feeT.value = num.format(parseNum(feeR.value));
      });
      feeR.addEventListener('input', function () {
        feeEntered = true;
        feeT.value = num.format(parseNum(feeR.value));
        render();
      });
    }
    $$('input[name="rfFreq"]', box).forEach(function (el) { el.addEventListener('change', render); });
    render();
  }

  /* ------------------------------------------------------------- amortisation calc */
  function initAmortisation(root) {
    root = root || document;
    var box = $('[data-calc="amortisation"]', root);
    if (!box) return;

    var amtR = $('#amAmountRange', box), amtT = $('#amAmountText', box);
    var rateR = $('#amRateRange', box), rateT = $('#amRateText', box);
    var termR = $('#amTermRange', box), termT = $('#amTermText', box);
    var exR = $('#amExRange', box), exT = $('#amExText', box);
    var body = $('#amBody', box);
    var last = null; // latest inputs + results, used by the PDF export

    function render() {
      var amount = parseNum(amtR.value);
      var rate = parseNum(rateR.value);
      var years = parseNum(termR.value);
      var exFreq = radioValue('amExFreq', box) || 'monthly';
      var extra = exR ? parseNum(exR.value) : 0; // the home-page calculator has no extra-repayment field
      var base = schedule(amount, rate, years, 12);
      var res = extra > 0 ? schedule(amount, rate, years, 12, extraPerYear(extra, exFreq)) : base;
      var impact = extra > 0 ? extraImpact(base, res, 12) : null;
      var extraPer = extra > 0 ? extraPerYear(extra, exFreq) / 12 : 0;
      last = { amount: amount, rate: rate, years: years, res: res, extra: extra, exFreq: exFreq, impact: impact,
               extraPer: extraPer, combined: res.payment + extraPer };

      setText('#amPayment', money2.format(res.payment + extraPer), box);
      setText('#amPayLabel', extra > 0 ? 'Monthly repayment including extra' : 'Estimated monthly repayment', box);
      var minRow = $('#amMinRow', box);
      if (minRow) {
        minRow.hidden = !(extra > 0);
        setText('#amMinPayment', money2.format(res.payment) + ' + ' + money2.format(extraPer), minRow);
      }
      setText('#amInterest', money.format(res.totalInterest), box);
      setText('#amTotal', money.format(res.totalRepaid), box);
      setText('#amRatio', (res.totalInterest / amount * 100).toFixed(0) + '%', box);

      var cumP = 0, cumI = 0;
      body.innerHTML = res.rows.map(function (r) {
        cumP += r.principal; cumI += r.interest;
        return '<tr><td>Year ' + r.year + '</td><td>' + money.format(r.principal) + '</td><td>' +
          money.format(r.interest) + '</td><td>' + money.format(cumI) + '</td><td>' + money.format(r.balance) + '</td></tr>';
      }).join('');

      var exBox = $('#amExImpact', box);
      if (exBox) {
        exBox.hidden = !impact;
        if (impact) {
          setText('#amExNewTerm', impact.newTerm, exBox);
          setText('#amExTimeSaved', impact.timeSaved, exBox);
          setText('#amExInterestSaved', money.format(impact.interestSaved), exBox);
          setText('#amExOrigTerm', impact.originalTerm, exBox);
        }
      }
      showExtraSummary($('#amExSummary', box), impact);

      var byYear = {};
      res.rows.forEach(function (r) { byYear[r.year] = r.balance; });
      lineChart($('#amChart', box),
        [0].concat(base.rows.map(function (r) { return r.year; })),
        [amount].concat(base.rows.map(function (r) { return r.balance; })),
        extra > 0 ? [amount].concat(base.rows.map(function (r) { return byYear[r.year] != null ? byYear[r.year] : 0; })) : null);
    }

    link(amtR, amtT, render);
    link(rateR, rateT, render, function (v) { return v.toFixed(2); });
    link(termR, termT, render, function (v) { return String(Math.round(v)); });
    link(exR, exT, render);
    $$('input[name="amExFreq"]', box).forEach(function (el) { el.addEventListener('change', render); });

    wirePdf($('#amPdf', box), $('#amPdfErr', box), function () { return last; }, schedulePdf,
      'kiwi-financial-amortisation-schedule.pdf');

    render();
  }

  /* ------------------------------------------------------------- PDF export */
  var PDF_DISCLAIMER = 'These results are estimates for illustration only. They are not a quote, a pre-approval, ' +
    'an offer of finance or financial advice. They use the figures entered and assume monthly repayments, no extra ' +
    'repayments and an interest rate that stays the same for the whole term. Actual repayments, interest and balances ' +
    'will depend on the lender, the rate and terms approved, any fees, and individual circumstances, and may change. ' +
    'All lending is subject to lender criteria and responsible lending checks.';
  var PDF_DISCLAIMER_REPAY = 'These results are estimates for illustration only. They are not a quote, a pre-approval, ' +
    'an offer of finance or financial advice. They use the figures entered and assume the interest rate stays the same ' +
    'for the whole term. The interest rate may be an indicative advertised rate and is subject to change. Actual ' +
    'repayments and costs will depend on the lender, loan structure, the rate and terms approved, any fees, and ' +
    'individual circumstances, and may change. All lending is subject to lender criteria and responsible lending ' +
    'obligations under the CCCFA.';
  var PDF_EXTRA_NOTE = ' Extra repayments are assumed to be paid on time every period. Some lenders limit or charge for extra repayments, particularly on fixed rates, so check with your lender first.';
  var PDF_LICENCE = 'Kiwi Financial Solutions Limited (FSP1005296) is authorised under the financial advice provider ' +
    'licence of Link Financial Group 2022 Limited (FSP1004590).';

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve;
      s.onerror = function () { reject(new Error('load_failed: ' + src)); };
      document.head.appendChild(s);
    });
  }

  var pdfLib = null;
  function loadPdfLib() {
    if (!pdfLib) {
      // Loaded on demand so the calculator page does not pay for it on every visit. Versions are pinned.
      pdfLib = loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js')
        .then(function () { return loadScript('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'); })
        .then(function () {
          if (!w.jspdf || !w.jspdf.jsPDF) throw new Error('jspdf_missing');
          return w.jspdf.jsPDF;
        });
      pdfLib.catch(function () { pdfLib = null; }); // allow a retry after a network failure
    }
    return pdfLib;
  }

  /* Logo for the PDF header. Loaded from the site's own assets and drawn through a canvas so jsPDF gets a data URL.
     If it cannot load (offline, file:// preview) the PDF falls back to a text-only header. */
  var logoData = null;
  function loadLogo() {
    if (logoData) return logoData;
    var root = document.documentElement.getAttribute('data-root') || '';
    logoData = new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext('2d').drawImage(img, 0, 0);
          resolve({ url: c.toDataURL('image/png'), ratio: img.naturalWidth / img.naturalHeight });
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = root + 'assets/images/logo@3x.png';
    });
    return logoData;
  }

  /** Click handler shared by every calculator's PDF button. */
  function wirePdf(btn, errEl, getData, builder, filename) {
    if (!btn) return;
    btn.addEventListener('click', function () {
      var data = getData();
      if (!data || btn.disabled) return;
      var label = btn.querySelector('span');
      var original = label.textContent;
      btn.disabled = true; label.textContent = 'Preparing PDF...';
      if (errEl) errEl.style.display = 'none';
      Promise.all([loadPdfLib(), loadLogo()]).then(function (r) {
        builder(r[0], data, r[1]).save(filename);
      }).catch(function () {
        if (errEl) errEl.style.display = 'block';
      }).then(function () {
        btn.disabled = false; label.textContent = original;
      });
    });
  }

  /** Branded A4 document: logo header, summary rows, one table, disclaimer, licence line, footer on every page. */
  function buildPdf(JsPDF, logo, o) {
    var doc = new JsPDF({ unit: 'pt', format: 'a4' });
    var W = doc.internal.pageSize.getWidth();
    var M = 42;
    var navy = [11, 6, 51], teal = [0, 161, 137], grey = [107, 128, 153];
    var made = new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Pacific/Auckland' });

    var BAND = 76;
    doc.setFillColor(navy[0], navy[1], navy[2]);
    doc.rect(0, 0, W, BAND, 'F');
    if (logo) {
      var lh = 62, lw = lh * logo.ratio;
      doc.addImage(logo.url, 'PNG', M - 6, (BAND - lh) / 2, lw, lh);
    } else {
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
      doc.text('Kiwi Financial Solutions', M, 36);
    }
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text('027 303 0000', W - M, 34, { align: 'right' });
    doc.text('info@kiwifinancial.co.nz', W - M, 47, { align: 'right' });
    doc.text('kiwifinancial.co.nz', W - M, 60, { align: 'right' });

    doc.setTextColor(navy[0], navy[1], navy[2]);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
    doc.text(o.title, M, BAND + 32);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(grey[0], grey[1], grey[2]);
    doc.text('Prepared ' + made + ' using the Kiwi Financial Solutions online calculator. Indicative only.', M, BAND + 48);

    doc.autoTable({
      startY: BAND + 62, margin: { left: M, right: M }, theme: 'plain',
      styles: { fontSize: 10, cellPadding: 5, textColor: [28, 43, 58] },
      columnStyles: { 0: { cellWidth: 190, textColor: grey }, 1: { fontStyle: 'bold' } },
      body: o.summary
    });

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 16, margin: { left: M, right: M, bottom: 60 },
      head: [o.head], body: o.body,
      headStyles: { fillColor: teal, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [244, 248, 251] },
      styles: { fontSize: 9, cellPadding: 5, halign: 'right' },
      columnStyles: { 0: { halign: 'left' } }
    });

    var y = doc.lastAutoTable.finalY + 22;
    var lines = doc.splitTextToSize('Important: ' + o.disclaimer, W - M * 2);
    var lic = doc.splitTextToSize(PDF_LICENCE, W - M * 2);
    var need = (lines.length + lic.length) * 11 + 10;
    if (y + need > doc.internal.pageSize.getHeight() - 50) { doc.addPage(); y = 50; }
    doc.setFontSize(8.5); doc.setTextColor(grey[0], grey[1], grey[2]);
    doc.text(lines, M, y);
    doc.text(lic, M, y + lines.length * 11 + 8);

    var pages = doc.getNumberOfPages();
    for (var p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setFontSize(8); doc.setTextColor(grey[0], grey[1], grey[2]);
      doc.text('Indicative estimate only - not an offer of finance or financial advice.', M, doc.internal.pageSize.getHeight() - 24);
      doc.text('Page ' + p + ' of ' + pages, W - M, doc.internal.pageSize.getHeight() - 24, { align: 'right' });
    }
    return doc;
  }

  /** Extra-repayment lines for the PDF summary. Empty when no extra was entered. */
  function extraPdfRows(d) {
    if (!(d.extra > 0) || !d.impact) return [];
    return [
      ['Repayment including extra', money2.format(d.combined) + ' ' + FREQ_LABEL[d.freq || 'monthly']],
      ['Extra repayment', money2.format(d.extra) + ' ' + FREQ_LABEL[d.exFreq]],
      ['Loan paid off in', d.impact.newTerm + ' (instead of ' + d.impact.originalTerm + ')'],
      ['Time saved', d.impact.timeSaved],
      ['Interest saved', money.format(d.impact.interestSaved)]
    ];
  }

  function schedulePdf(JsPDF, d, logo) {
    var cumI = 0;
    return buildPdf(JsPDF, logo, {
      title: 'Loan amortisation schedule (estimate)',
      summary: [
        ['Loan amount', money.format(d.amount)],
        ['Interest rate', d.rate.toFixed(2) + '% p.a. (assumed constant)'],
        ['Loan term', d.years + ' years, monthly repayments'],
        ['Estimated monthly repayment', money2.format(d.res.payment)]
      ].concat(extraPdfRows(d)).concat([
        ['Estimated total interest', money.format(d.res.totalInterest)],
        ['Estimated total repaid', money.format(d.res.totalRepaid)]
      ]),
      head: ['Year', 'Principal paid', 'Interest paid', 'Cumulative interest', 'Closing balance'],
      body: d.res.rows.map(function (r) {
        cumI += r.interest;
        return [String(r.year), money.format(r.principal), money.format(r.interest), money.format(cumI), money.format(r.balance)];
      }),
      disclaimer: d.extra > 0 ? PDF_DISCLAIMER.replace('no extra repayments', 'only the extra repayments entered') + PDF_EXTRA_NOTE : PDF_DISCLAIMER
    });
  }

  function repaymentPdf(JsPDF, d, logo) {
    return buildPdf(JsPDF, logo, {
      title: 'Home loan repayment estimate',
      summary: [
        ['Property price', money.format(d.price)],
        ['Deposit', money.format(d.deposit)],
        ['Loan amount', money.format(d.loan)],
        ['Loan to value ratio (LVR)', d.lvr.toFixed(1) + '%'],
        ['Interest rate', d.rate.toFixed(2) + '% p.a. (assumed constant)'],
        ['Loan term', d.years + ' years, ' + FREQ_LABEL[d.freq].replace('per ', '') + ' repayments'],
        ['Estimated repayment (' + FREQ_LABEL[d.freq] + ')', money2.format(d.res.payment)],
        ['Number of payments', num.format(d.res.periods)]
      ].concat(extraPdfRows(d)).concat([
        ['Estimated total interest', money.format(d.res.totalInterest)],
        ['Estimated total repaid', money.format(d.res.totalRepaid)]
      ]),
      head: ['Year', 'Principal paid', 'Interest paid', 'Closing balance'],
      body: d.res.rows.map(function (r) {
        return [String(r.year), money.format(r.principal), money.format(r.interest), money.format(r.balance)];
      }),
      disclaimer: d.extra > 0 ? PDF_DISCLAIMER_REPAY + PDF_EXTRA_NOTE : PDF_DISCLAIMER_REPAY
    });
  }
  w.KFSCalc = {
    payment: payment,
    schedule: schedule,
    money: money,
    money2: money2,
    parseNum: parseNum,
    init: function () {
      initRepayment();
      initRefinance();
      initAmortisation();
    }
  };

  document.addEventListener('kfs:ready', function () { w.KFSCalc.init(); });
})(window);
