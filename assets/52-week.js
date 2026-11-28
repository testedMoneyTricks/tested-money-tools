/* 52-Week Savings Challenge Calculator */
(function () {
  'use strict';
  var form = document.getElementById('form');
  var out = document.getElementById('out');
  if (!form || !out) return;

  // start-month select: next 24 months, default next month
  var sel = document.getElementById('startMonth');
  var now = new Date();
  for (var i = 1; i <= 24; i++) {
    var d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    var o = document.createElement('option');
    o.value = d.getFullYear() + '-' + d.getMonth();
    o.textContent = TM.monthLabel(d.getFullYear(), d.getMonth());
    if (i === 1) o.selected = true;
    sel.appendChild(o);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var goal = parseFloat(document.getElementById('goal').value);
    var parts = sel.value.split('-');
    var r = TM.weeks52(goal, parseInt(parts[0], 10), parseInt(parts[1], 10));
    out.innerHTML = '';
    if (r.error) {
      out.innerHTML = '<p class="error">' + r.error + '</p>';
      return;
    }
    render(r);
  });

  function render(r) {
    var summary = document.createElement('div');
    summary.className = 'summary';
    [
      ['Week 1', r.first], ['Week 13', r.weeks[12].amount],
      ['Week 26', r.weeks[25].amount], ['Week 52', r.last],
      ['Total', r.total]
    ].forEach(function (pair) {
      var c = document.createElement('span');
      c.className = 'chip';
      c.innerHTML = pair[0] + '<b>' + TM.money(pair[1]) + '</b>';
      summary.appendChild(c);
    });
    out.appendChild(summary);

    var note = document.createElement('p');
    note.className = 'muted';
    note.textContent = 'Week 1 starts on the 1st; each week is 7 days later. ' +
      (r.finalAdjustment !== 0
        ? 'Week 52 is adjusted by ' + TM.money(Math.abs(r.finalAdjustment)) + ' so the total lands exactly on your goal.'
        : 'Weeks 1–51 already summed exactly to your goal, so no adjustment was needed this time.');
    out.appendChild(note);

    var sheet = document.createElement('div');
    sheet.className = 'print-sheet';
    var ph = document.createElement('h3');
    ph.className = 'print-only';
    ph.textContent = 'My 52-Week Savings Schedule — goal ' + TM.money(r.total) +
      ', week 1 starts ' + r.weeks[0].date.toISOString().slice(0, 10);
    sheet.appendChild(ph);

    var wrap = document.createElement('div');
    wrap.className = 'scroll-table';
    var t = document.createElement('table');
    t.className = 'data';
    t.innerHTML = '<thead><tr><th class="num">Week</th><th>Starts</th><th class="num">Deposit</th><th class="num">Running total</th></tr></thead>';
    var tb = document.createElement('tbody');
    r.weeks.forEach(function (w) {
      var tr = document.createElement('tr');
      if (w.n === 1 || w.n === 13 || w.n === 26 || w.n === 52) tr.className = 'hl';
      tr.innerHTML = '<td class="num">' + w.n + '</td><td>' + w.date.toISOString().slice(0, 10) +
        '</td><td class="num">' + TM.money(w.amount) + '</td><td class="num">' + TM.money(w.total) + '</td>';
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    wrap.appendChild(t);
    sheet.appendChild(wrap);
    out.appendChild(sheet);

    var btn = document.createElement('button');
    btn.className = 'primary no-print';
    btn.style.marginTop = '14px';
    btn.textContent = 'Print my schedule';
    btn.addEventListener('click', function () { window.print(); });
    out.appendChild(btn);
  }
})();
