/* Tested Money — shared math. Pure functions only.
 * Works in the browser (window.TM) and in Node (module.exports) so the
 * same code that renders the page is what the tests exercise. */
(function (root, factory) {
  var f = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = f;
  else root.TM = Object.assign(root.TM || {}, f);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function monthLabel(y, m) { // m = 0..11
    return MONTHS[m] + ' ' + y;
  }

  function money(n) {
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---------- 52-week savings challenge ----------
   * Classic challenge: week n you save n units. 1+2+...+52 = 1378 units.
   * base = goal / 1378; week n = round(base * n, 2); week 52 absorbs the
   * rounding residue so the total lands exactly on the goal.
   * Week 1 starts on the 1st of the chosen start month; +7 days each week. */
  function weeks52(goal, startY, startM) {
    if (!(goal > 0)) return { error: 'Enter a goal above $0.' };
    var DIVISOR = 1378;
    var base = goal / DIVISOR;
    var weeks = [];
    var start = new Date(Date.UTC(startY, startM, 1));
    var total = 0;
    for (var n = 1; n <= 52; n++) {
      var d = new Date(start.getTime() + (n - 1) * 7 * 86400000);
      var amt = Math.round(base * n * 100) / 100;
      weeks.push({ n: n, date: d, amount: amt, total: null });
    }
    var sumFirst51 = 0;
    for (var i = 0; i < 51; i++) sumFirst51 += weeks[i].amount;
    weeks[51].amount = Math.round((goal - sumFirst51) * 100) / 100;
    total = 0;
    weeks.forEach(function (w) { total = Math.round((total + w.amount) * 100) / 100; w.total = total; });
    return {
      base: base,
      weeks: weeks,
      first: weeks[0].amount,
      last: weeks[51].amount,
      total: total,
      finalAdjustment: Math.round((weeks[51].amount - Math.round(base * 52 * 100) / 100) * 100) / 100,
      endDate: weeks[51].date
    };
  }

  /* ---------- Emergency fund stages ----------
   * Stages: $500 starter, 1/3/6 months of monthly expenses.
   * months needed = ceil((target - current) / monthlySavings);
   * reach date = start month + (months - 1) (first deposit lands in start month). */
  function emergencyStages(inp) {
    var out = [];
    var stages = [
      { key: 'starter', label: 'Starter', target: 500,
        covers: 'One real small emergency — the $400 car part, the urgent dental filling, the deposit you lose if you don\'t fix it now. Not a safety net; a buffer so the first surprise doesn\'t become credit-card debt.' },
      { key: 'one', label: '1 month', target: inp.expenses * 1,
        covers: 'A month of the bills you actually pay — rent, groceries, utilities, minimums. If income stops next month, you make it through this one.' },
      { key: 'three', label: '3 months', target: inp.expenses * 3,
        covers: 'The standard recommendation for steady income. Covers the lag between leaving a job and the next paycheck, or a layoff with a short runway.' },
      { key: 'six', label: '6 months', target: inp.expenses * 6,
        covers: 'For variable income — freelance, hourly, one income with dependents. Six months of real bills, not a round number.' }
    ];
    stages.forEach(function (s) {
      var row = { key: s.key, label: s.label, target: s.target, covers: s.covers };
      if (inp.current >= s.target) {
        row.done = true; row.months = 0; row.dateLabel = 'already there';
      } else if (inp.monthly > 0) {
        var need = s.target - inp.current;
        row.months = Math.ceil(need / inp.monthly);
        var idx = inp.startM + row.months - 1;
        var m = ((idx % 12) + 12) % 12;
        var y = inp.startY + Math.floor(idx / 12);
        row.dateLabel = monthLabel(y, m);
        row.need = need;
      } else {
        row.impossible = true;
      }
      out.push(row);
    });
    return out;
  }

  /* ---------- Debt payoff simulation ----------
   * debts: [{name, balance, min, apr}] (apr may be null/0)
   * Monthly simulation. Each open debt accrues balance*apr/1200. Payments
   * follow `order`: the first unpaid debt takes minimum + extra + freed
   * minimums + last month's leftover; if it dies mid-month the leftover
   * cascades to the next target in the same month. Stops when all are at
   * $0, or the 600-month cap, or the target can no longer shrink (interest
   * >= its payment) — flagged `unpayable`. */
  function simulatePayoff(debts, extra, order) {
    var n = debts.length;
    var bals = debts.map(function (d) { return d.balance; });
    var mins = debts.map(function (d) { return d.min; });
    var aprs = debts.map(function (d) { return d.apr || 0; });
    var hasRate = debts.some(function (d) { return (d.apr || 0) > 0; });
    var interest = 0, month = 0, carryover = 0, target = 0;
    var paidOff = [];
    var EPS = 0.005;
    var unpayable = false;

    function isPaid(i) { return bals[i] <= EPS; }
    function advanceTarget() {
      while (target < n - 1 && isPaid(order[target])) target++;
    }

    while (month < 600) {
      advanceTarget();
      if (bals.every(isPaid)) break;
      month++;
      var prevBals = bals.slice();

      // 1) interest accrues on every open debt
      for (var i = 0; i < n; i++) {
        if (!isPaid(i)) { var acc = bals[i] * aprs[i] / 1200; interest += acc; bals[i] += acc; }
      }

      // 2) minimums freed by debts already paid off before this month
      var freed = 0;
      for (var k = 0; k < n; k++) if (isPaid(k)) freed += mins[k];

      // 3) payments cascade down the order
      var remaining = extra + freed + carryover;
      var lastTarget = null;
      while (target < n) {
        if (bals.every(isPaid)) break;
        var t = order[target];
        if (isPaid(t)) { advanceTarget(); continue; }
        var toT = mins[t] + remaining;
        var payT = Math.min(toT, bals[t]);
        bals[t] -= payT;
        remaining = toT - payT;
        lastTarget = t;
        if (isPaid(t)) { remaining += mins[t]; advanceTarget(); }
        else break;
      }
      carryover = remaining;

      // 4) record debts that finished this month
      for (var p = 0; p < n; p++) {
        if (isPaid(p) && !paidOff.some(function (x) { return x.name === debts[p].name; })) {
          paidOff.push({ name: debts[p].name, month: month });
        }
      }
      if (bals.every(isPaid)) break;

      // 5) stall check: target didn't shrink this month → never will
      if (lastTarget !== null && !isPaid(lastTarget) && bals[lastTarget] >= prevBals[lastTarget] - 1e-9) {
        unpayable = true;
        break;
      }
    }
    if (!bals.every(isPaid)) unpayable = true;

    return {
      months: month,
      totalInterest: Math.round(interest * 100) / 100,
      paidOff: paidOff,
      unpayable: unpayable,
      hasRate: hasRate
    };
  }

  function snowballPlan(debts, extra) {
    var idx = debts.map(function (_, i) { return i; });
    var snow = idx.slice().sort(function (a, b) {
      return debts[a].balance - debts[b].balance || (debts[a].apr || 0) - (debts[b].apr || 0);
    });
    var aval = idx.slice().sort(function (a, b) {
      return (debts[b].apr || 0) - (debts[a].apr || 0) || debts[a].balance - debts[b].balance;
    });
    return {
      snowball: simulatePayoff(debts, extra, snow),
      avalanche: simulatePayoff(debts, extra, aval),
      snowballOrder: snow.map(function (i) { return debts[i]; }),
      avalancheOrder: aval.map(function (i) { return debts[i]; })
    };
  }

  return {
    MONTHS: MONTHS,
    monthLabel: monthLabel,
    money: money,
    weeks52: weeks52,
    emergencyStages: emergencyStages,
    simulatePayoff: simulatePayoff,
    snowballPlan: snowballPlan
  };
});
