/* Debt Snowball Worksheet */
(function () {
  'use strict';
  var form = document.getElementById('form');
  var list = document.getElementById('debts');
  var out = document.getElementById('out');
  if (!form || !list || !out) return;

  var MAX_ROWS = 12;

  function row(name, balance, min, apr) {
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td><input type="text" class="d-name" placeholder="Credit card" value="' + (name || '') + '"></td>' +
      '<td><input type="number" class="d-bal" min="0" step="0.01" placeholder="2350" value="' + (balance || '') + '"></td>' +
      '<td><input type="number" class="d-min" min="0" step="0.01" placeholder="60" value="' + (min || '') + '"></td>' +
      '<td><input type="number" class="d-apr" min="0" step="0.1" placeholder="21.4" value="' + (apr || '') + '"></td>' +
      '<td class="no-print"><button type="button" class="ghost remove">✕</button></td>';
    tr.querySelector('.remove').addEventListener('click', function () {
      if (list.querySelectorAll('tr').length > 1) tr.remove();
    });
    list.appendChild(tr);
  }

  row('', '', '', '');
  row('', '', '', '');
  row('', '', '', '');

  document.getElementById('addDebt').addEventListener('click', function () {
    if (list.querySelectorAll('tr').length >= MAX_ROWS) return;
    row();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    out.innerHTML = '';
    var debts = [];
    list.querySelectorAll('tr').forEach(function (tr) {
      var name = (tr.querySelector('.d-name').value || '').trim() || ('Debt ' + (debts.length + 1));
      var bal = parseFloat(tr.querySelector('.d-bal').value);
      var min = parseFloat(tr.querySelector('.d-min').value) || 0;
      var apr = parseFloat(tr.querySelector('.d-apr').value) || 0;
      if (bal > 0) debts.push({ name: name, balance: bal, min: min, apr: apr });
    });
    if (debts.length === 0) {
      out.innerHTML = '<p class="error">Add at least one debt with a balance above $0.</p>';
      return;
    }
    if (debts.some(function (d) { return d.min <= 0; })) {
      out.innerHTML = '<p class="error">Every debt needs its minimum payment — that\'s the floor the plan builds on.</p>';
      return;
    }
    var extra = parseFloat(document.getElementById('extra').value) || 0;
    if (extra < 0) { out.innerHTML = '<p class="error">Extra payment can\'t be negative.</p>'; return; }

    var p = TM.snowballPlan(debts, extra);
    var totalDebt = debts.reduce(function (a, d) { return a + d.balance; }, 0);
    var totalMin = debts.reduce(function (a, d) { return a + d.min; }, 0);

    // totals line
    var totals = document.createElement('p');
    totals.innerHTML = '<b>' + debts.length + ' debt' + (debts.length === 1 ? '' : 's') +
      ' · ' + TM.money(totalDebt) + ' total · ' + TM.money(totalMin) + '/mo in minimums · ' +
      TM.money(totalMin + extra) + '/mo with your extra</b>';
    out.appendChild(totals);

    // snowball order table
    var orderTitle = document.createElement('h3');
    orderTitle.textContent = 'Snowball order (smallest balance first)';
    out.appendChild(orderTitle);
    var wrap = document.createElement('div');
    wrap.className = 'scroll-table';
    var t = document.createElement('table');
    t.className = 'data';
    t.innerHTML = '<thead><tr><th class="num">#</th><th>Debt</th><th class="num">Balance</th><th class="num">Min</th><th class="num">APR</th></tr></thead>';
    var tb = document.createElement('tbody');
    p.snowballOrder.forEach(function (d, i) {
      var tr = document.createElement('tr');
      if (i === 0) tr.className = 'hl';
      tr.innerHTML = '<td class="num">' + (i + 1) + '</td><td>' + esc(d.name) + '</td><td class="num">' +
        TM.money(d.balance) + '</td><td class="num">' + TM.money(d.min) + '</td><td class="num">' +
        (d.apr > 0 ? d.apr + '%' : '—') + '</td>';
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    wrap.appendChild(t);
    out.appendChild(wrap);

    renderPlan('Snowball plan', p.snowball, p.snowballOrder, out);
    renderPlan('Avalanche plan (same money, highest APR first)', p.avalanche, p.avalancheOrder, out);

    // comparison
    if (p.snowball.hasRate) {
      var v = document.createElement('div');
      v.className = 'verdict';
      if (p.snowball.unpayable || p.avalanche.unpayable) {
        v.innerHTML = 'At these payments one of these debts can\'t shrink — interest is eating it faster than the plan pays. ' +
          'Add more to the target debt or a lower rate, then run it again.';
      } else {
        var diff = p.snowball.totalInterest - p.avalanche.totalInterest;
        var swFirst = p.snowball.paidOff[0];
        var avFirst = p.avalanche.paidOff[0];
        var parts = [];
        parts.push(diff > 0.005
          ? 'Avalanche saves <b>' + TM.money(diff) + '</b> over the life of the payoff.'
          : diff < -0.005
            ? 'Snowball saves <b>' + TM.money(-diff) + '</b> over the life of the payoff (rare — it happens when balances are close).'
            : 'Both plans cost the same in interest, because the order barely matters for these debts.');
        if (swFirst.month !== avFirst.month) {
          var gap = Math.abs(swFirst.month - avFirst.month);
          var earlier = swFirst.month < avFirst.month ? 'Snowball' : 'Avalanche';
          parts.push(earlier + '\'s first win (' + esc(swFirst.month < avFirst.month ? swFirst.name : avFirst.name) +
            ', month ' + Math.min(swFirst.month, avFirst.month) + ') comes <b>' + gap + ' month' + (gap === 1 ? '' : 's') +
            ' sooner</b> than the other method\'s first payoff.');
        }
        v.innerHTML = parts.join(' ') + ' That\'s the whole trade: one buys math, the other buys momentum.';
      }
      out.appendChild(v);
    } else {
      var w = document.createElement('div');
      w.className = 'verdict';
      w.innerHTML = 'No APRs entered, so you get the order and the schedule but not the interest comparison. Add the rates from your statements and re-run — that\'s where the two methods split.';
      out.appendChild(w);
    }
  });

  function renderPlan(title, plan, order, el) {
    var h = document.createElement('h3');
    h.textContent = title;
    el.appendChild(h);
    if (plan.unpayable) {
      var w = document.createElement('p');
      w.className = 'error';
      w.textContent = 'Unpayable at these payments: a debt\'s interest exceeds what this plan pays it, so it never shrinks.';
      el.appendChild(w);
      return;
    }
    var first = plan.paidOff[0];
    var v = document.createElement('div');
    v.className = 'verdict';
    var txt = 'Done in <b>' + plan.months + ' months</b>' +
      (plan.hasRate ? ' · total interest <b>' + TM.money(plan.totalInterest) + '</b>' : '') +
      (first ? ' · first win: <b>' + esc(first.name) + '</b> in month ' + first.month : '') + '.';
    v.innerHTML = txt;
    el.appendChild(v);
    var ol = document.createElement('ul');
    ol.className = 'muted';
    ol.style.margin = '0 0 14px 18px';
    plan.paidOff.forEach(function (x) {
      var li = document.createElement('li');
      li.textContent = x.name + ' — paid off in month ' + x.month;
      ol.appendChild(li);
    });
    el.appendChild(ol);
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
})();
