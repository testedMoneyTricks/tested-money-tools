/* Dopamine Menu Builder */
(function () {
  'use strict';
  var out = document.getElementById('out');
  if (!out) return;

  var COLS = [
    { key: 'two', title: '2 minutes (right now)', placeholders: 5,
      starters: [
        'Text one specific person and actually say hi',
        'Stand at the window, three slow breaths',
        'Make one real cup of tea, drink it standing',
        'Put on one song, let it finish, turn it off',
        ''
      ],
      chips: ['Stretch for five minutes', 'Open the curtains', 'Write down what you are actually feeling', 'One set of push-ups'] },
    { key: 'fifteen', title: '15 minutes (a real break)', placeholders: 5,
      starters: [
        'Walk the block, phone in a pocket',
        'Cook something small, eat it at the table',
        'Clean one surface until it is genuinely done',
        'Shower — the ten-minute reset',
        ''
      ],
      chips: ['Call a friend (a real call)', 'Rewind the kitchen', 'Ten minutes with your hands on anything', 'A proper bathroom break'] },
    { key: 'ninety', title: '90 minutes (deep reset)', placeholders: 5,
      starters: [
        'A walk with no phone, earbuds optional',
        'Cook an actual meal and clear the kitchen after',
        'One hour on the thing you are avoiding, timer running',
        'See someone — coffee, bench, library table',
        ''
      ],
      chips: ['Work out, even a half one', 'Read a paper book, no notes', 'Finish the task you have been circling', 'Drive nowhere with good music'] }
  ];

  var titleInput = document.getElementById('menuTitle');
  var cols = [];

  COLS.forEach(function (col) {
    var box = document.createElement('div');
    box.className = 'menu-col no-print';
    var h = document.createElement('h3');
    h.textContent = col.title;
    box.appendChild(h);
    var inputs = [];
    for (var i = 0; i < col.starters.length; i++) {
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.placeholder = 'Your ' + (i + 1) + '…';
      inp.value = col.starters[i];
      box.appendChild(inp);
      inputs.push(inp);
    }
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'ghost';
    add.textContent = '+ add row';
    add.addEventListener('click', function () {
      if (inputs.length >= 12) return;
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.placeholder = 'Another one…';
      box.insertBefore(inp, chipsBox);
      inputs.push(inp);
    });
    box.appendChild(add);
    var chipsBox = document.createElement('div');
    chipsBox.className = 'chips';
    var label = document.createElement('span');
    label.className = 'muted';
    label.style.fontSize = '12px';
    label.textContent = 'steal one:';
    chipsBox.appendChild(label);
    col.chips.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = c;
      b.addEventListener('click', function () {
        var empty = inputs.filter(function (x) { return x.value.trim() === ''; });
        if (empty.length) empty[0].value = c;
      });
      chipsBox.appendChild(b);
    });
    box.appendChild(chipsBox);
    out.appendChild(box);
    cols.push({ key: col.key, title: col.title, inputs: inputs });
  });

  // printable sheet
  var sheet = document.createElement('div');
  sheet.className = 'menu-sheet print-sheet';
  out.appendChild(sheet);

  var btn = document.createElement('button');
  btn.className = 'primary no-print';
  btn.style.marginTop = '16px';
  btn.textContent = 'Print my menu';
  btn.addEventListener('click', function () {
    renderSheet();
    window.print();
  });
  out.appendChild(btn);

  function renderSheet() {
    var title = (titleInput && titleInput.value.trim()) || 'My Dopamine Menu';
    sheet.innerHTML = '';
    var h = document.createElement('h3');
    h.textContent = title;
    sheet.appendChild(h);
    var rules = document.createElement('p');
    rules.className = 'rules';
    rules.textContent = 'The rules: not food (boredom is not hunger), not screens (this is the point), done fully, then back to the thing.';
    sheet.appendChild(rules);
    var grid = document.createElement('div');
    grid.className = 'cols';
    cols.forEach(function (c) {
      var colEl = document.createElement('div');
      colEl.className = 'col';
      var h4 = document.createElement('h4');
      h4.textContent = c.title;
      colEl.appendChild(h4);
      var ul = document.createElement('ul');
      c.inputs.forEach(function (inp) {
        var v = inp.value.trim();
        if (!v) return;
        var li = document.createElement('li');
        li.textContent = v;
        ul.appendChild(li);
      });
      colEl.appendChild(ul);
      grid.appendChild(colEl);
    });
    sheet.appendChild(grid);
  }

  // initial render so the sheet exists for preview
  renderSheet();
})();
