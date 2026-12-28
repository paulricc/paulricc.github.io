/* Movie search over precomputed suggestions. Data: { movies: [[title, year, genres, other titles]], next: { movie: [movie, movie, movie] } } */
(function () {
  'use strict';
  var root = document.getElementById('movie-demo');
  if (!root) return;
  var input = root.querySelector('input'), list = root.querySelector('ul');
  var examples = root.querySelector('.demo-examples'), results = root.querySelector('.demo-results');
  var EXAMPLES = ['Alien', 'Spirited Away', 'The Godfather', 'Psycho'], MAX = 8;
  var movies = [], next = {}, index = [], shown = [], active = -1;

  function plain(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function label(f) { return f[1] ? f[0] + ' (' + f[1] + ')' : f[0]; }

  /* Titles that start with the query come first, then a word that does, then any match.
     Within each group the most watched movie leads, because the data is stored in that order. */
  function search(query) {
    var q = plain(query), groups = [[], [], []];
    if (!q) return [];
    index.forEach(function (e) {
      if (e.text.indexOf(q) === 0 || e.text.indexOf('the ' + q) === 0) groups[0].push(e.id);
      else if ((' ' + e.text).indexOf(' ' + q) >= 0) groups[1].push(e.id);
      else if (e.text.indexOf(q) >= 0) groups[2].push(e.id);
    });
    return [].concat(groups[0], groups[1], groups[2]).slice(0, MAX);
  }

  function close() {
    list.hidden = true; active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function mark(i) {
    active = i;
    [].forEach.call(list.children, function (li, k) { li.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    if (i >= 0) {
      input.setAttribute('aria-activedescendant', 'movie-option-' + i);
      list.children[i].scrollIntoView({ block: 'nearest' });
    }
  }
  function suggest() {
    shown = search(input.value);
    list.textContent = '';
    if (!plain(input.value)) return close();
    shown.forEach(function (id, i) {
      var li = el('li', '', movies[id][0]);
      li.id = 'movie-option-' + i;
      li.setAttribute('role', 'option');
      li.appendChild(el('span', '', movies[id][1] ? String(movies[id][1]) : ''));
      li.addEventListener('pointerdown', function (e) { e.preventDefault(); });   /* keeps focus in the field */
      li.addEventListener('click', function () { choose(id); });
      list.appendChild(li);
    });
    if (!shown.length) {
      var none = el('li', 'demo-none', 'Not covered yet. More movies are coming soon.');
      none.setAttribute('role', 'option');
      none.setAttribute('aria-disabled', 'true');
      list.appendChild(none);
    }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    mark(shown.length ? 0 : -1);
  }

  function choose(id) {
    input.value = label(movies[id]);
    close();
    results.textContent = '';
    results.appendChild(el('p', '', 'After ' + movies[id][0]));
    var ol = el('ol');
    next[id].forEach(function (n) {
      var li = el('li');
      li.appendChild(el('strong', '', movies[n][0]));
      li.appendChild(el('span', '', [movies[n][1], movies[n][2]].filter(Boolean).join(' · ')));
      ol.appendChild(li);
    });
    results.appendChild(ol);
  }

  function start(data) {
    movies = data.movies; next = data.next;
    index = Object.keys(next).map(function (id) {
      return { id: Number(id), text: plain(movies[id][0] + ' ' + (movies[id][3] || '')) };
    });
    input.disabled = false;
    input.placeholder = 'Start typing a title';
    EXAMPLES.forEach(function (title) {
      var hit = index.filter(function (e) { return movies[e.id][0] === title; })[0];
      if (!hit) return;
      var b = el('button', '', title);
      b.type = 'button';
      b.addEventListener('click', function () { choose(hit.id); });
      examples.appendChild(b);
      examples.hidden = false;
    });
  }

  input.addEventListener('input', suggest);
  input.addEventListener('focus', function () { input.select(); });
  input.addEventListener('blur', close);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') return close();
    if (list.hidden || !shown.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      mark((active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(shown[active]);
    }
  });

  fetch(root.dataset.src)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () { input.placeholder = 'The movie list could not be loaded. Please reload the page.'; });
}());
