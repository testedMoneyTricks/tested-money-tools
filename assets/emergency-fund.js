/* Emergency Fund Stage Calculator */
(function () {
  'use strict';
  var form = document.getElementById('form');
  var out = document.getElementById('out');
  if (!form || !out) return;

  var sel = document.getElementById('startMonth');
  var now = new Date();
  for (var i = 1; i <= 36; i++) {
    var d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    var o = document.createElement('option');
    o.value = d.getFullYear() + '-' + d.getMonth();
    o.textContent = TM.monthLabel(d.getFullYear(), d.getMonth());
    if (i === 1) o.selected = true;
    sel.appendChild(o);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var expenses = parseFloat(document.getElementById('expenses').value);
    var current = parseFloat(document.getElementById('current').value) || 0;
    var monthly = parseFloat(document.getElementById('monthly').value) || 0;
    var parts = sel.value.split('-');
    var startY = parseInt(parts[0], 10);
    var startM = parseInt(parts[1], 10);
    out.innerHTML = '';
    if (!(expenses > 0)) {
      out.innerHTML = '<p class="error">Enter what your monthly bills actually total.</p>';
      return;
    }
    if (monthly < 0 || current < 0) {
      out.innerHTML = '<p class="error">Keep the savings numbers at $0 or above.</p>';
      return;
    }

    var stages = TM.emergencyStages({ expenses: expenses, current: current, monthly: monthly, startY: startY, startM: startM });

    if (monthly === 0 && current < Math.max(500, expenses * 6)) {
      var w = document.createElement('p');
      w.className = 'error';
      w.textContent = 'At $0 a month nothing moves. The stages below show where the wall is; the fix is a number in that box.';
      out.appendChild(w);
    }

    var grid = document.createElement('div');
    grid.className = 'stages';
    stages.forEach(function (s) {
      var card = document.createElement('div');
      card.className = 'stage' + (s.done ? ' done' : (s.impossible ? ' warn' : ''));
      var when;
      if (s.done) when = 'already there';
      else if (s.impossible) when = 'not moving at $0/mo';
      else when = s.months + ' month' + (s.months === 1 ? '' : 's') + ' → ' + s.dateLabel;
      card.innerHTML =
        '<div class="when">' + s.label + ' · ' + when + '</div>' +
        '<div class="amt">' + TM.money(s.target) + '</div>' +
        '<p class="covers">' + s.covers + '</p>';
      grid.appendChild(card);
    });
    out.appendChild(grid);

    var fine = document.createElement('p');
    fine.className = 'muted';
    fine.textContent = 'Dates assume the first deposit lands in your start month. Interest is not counted — a high-yield account gets you to each date a little early, so read these as worst case.';
    out.appendChild(fine);
  });
})();
