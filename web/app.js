'use strict';

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter(Boolean));
  return el;
};
const plural = (n, one, many = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;

const KEPT = { diary: 'letterboxd-diary', key: 'letterboxd-tmdb-key', strays: 'letterboxd-not-on-tmdb' };   // names in localStorage

/** Something the reader can act on. Its message is shown on the page as it is. */
class Problem extends Error {}


// ── Reading the export ──────────────────────────────────────────────────────

/** CSV text to one object per row, keyed by header. Copes with quotes, line breaks in cells and a BOM. */
function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const head = (rows.shift() ?? []).map(h => h.trim());
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

function toCSV(rows) {
  const head = Object.keys(Object.assign({}, ...rows));
  const quote = v => /[",\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v;
  return [head, ...rows.map(r => head.map(h => r[h] ?? ''))].map(r => r.map(v => quote(String(v))).join(',')).join('\n') + '\n';
}

/** Pulls diary.csv straight out of the Letterboxd zip, so nobody has to unpack it. */
async function diaryFromZip(buffer) {
  const view = new DataView(buffer), bytes = new Uint8Array(buffer), utf8 = new TextDecoder();
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  let found = null;
  for (let left = end < 0 ? 0 : view.getUint16(end + 10, true), p = end < 0 ? 0 : view.getUint32(end + 16, true); left > 0; left--) {
    const nameLength = view.getUint16(p + 28, true);
    const name = utf8.decode(bytes.subarray(p + 46, p + 46 + nameLength));
    // The export also holds deleted/diary.csv and orphaned/diary.csv. The real one has the shortest path.
    if (/(^|\/)diary\.csv$/.test(name) && (!found || name.length < found.name.length)) {
      found = { name, packed: view.getUint16(p + 10, true) !== 0, size: view.getUint32(p + 20, true), at: view.getUint32(p + 42, true) };
    }
    p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
  }
  if (!found) throw new Problem('There is no diary.csv in that zip. Drop the one Letterboxd gave you.');
  const start = found.at + 30 + view.getUint16(found.at + 26, true) + view.getUint16(found.at + 28, true);
  const data = bytes.subarray(start, start + found.size);
  if (!found.packed) return utf8.decode(data);
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}

const list = text => (text ?? '').split(';').map(s => s.trim()).filter(Boolean);

/** A diary row in the shape the page draws from. */
function toFilm(row) {
  const date = (row['Watched Date'] || row.Date || '').slice(0, 10);
  const link = row['Letterboxd URI'] ?? '';
  return {
    title: row.Name,
    released: parseInt(row.Year || row['Release Date']) || null,
    rating: parseFloat(row.Rating) || null,
    again: /^(yes|true|y|1)$/i.test((row.Rewatch ?? '').trim()),
    link: /^https?:\/\//.test(link) ? link : null,
    date, year: +date.slice(0, 4), month: +date.slice(5, 7) - 1,
    minutes: parseFloat(row.Runtime) || 0,
    Director: list(row.Director), Actors: list(row.Actors), Genres: list(row.Genres), 'Spoken Languages': list(row['Spoken Languages']),
  };
}


// ── State ───────────────────────────────────────────────────────────────────

const state = {
  rows: [],          // the CSV as it is, enriched or not; this is what gets saved
  films: [],         // the same rows as toFilm() sees them, oldest watch first
  year: null,        // null is all time
  lens: 'time',      // time, rating or decade
  pick: null,        // { field, name } once someone clicks a name in the lists
  everything: false, // the wall shows the whole year instead of the best of it
  sample: false,
  kept: true,        // false when the diary is too big to be there next time
};

const hasDetails = row => Boolean(row.TMDB_ID || row.Director || row.Genres || row.Runtime);
const filmKey = row => `${row.Name}|${row.Year}`;
const inYear = () => state.year === null ? state.films : state.films.filter(f => f.year === state.year);
const picked = f => !state.pick || f[state.pick.field].includes(state.pick.name);
const span = () => state.year === null ? `since ${state.films[0].year}` : `in ${state.year}`;

/** The rows that carry a date, oldest watch first. */
const filmsIn = rows => rows.map(toFilm).filter(f => f.year && f.month >= 0).sort((a, b) => a.date.localeCompare(b.date));

/** Loads CSV text. Details fetched for an earlier export are carried over to the new one. */
function load(text, { sample = false } = {}) {
  const rows = parseCSV(text);
  if (!rows.length || !('Name' in rows[0]) || !('Watched Date' in rows[0])) {
    throw new Problem('That is not a Letterboxd diary. Drop diary.csv, or the whole zip.');
  }
  if (!sample) {
    const known = new Map(parseCSV(localStorage.getItem(KEPT.diary) ?? '').filter(hasDetails).map(r => [filmKey(r), r]));
    for (const row of rows) {
      const old = !hasDetails(row) && known.get(filmKey(row));
      if (old) for (const field of TMDB_FIELDS) row[field] = old[field] ?? '';
    }
  }
  const films = filmsIn(rows);
  if (!films.length) throw new Problem('That diary is empty. Log a film on Letterboxd first.');
  Object.assign(state, { rows, films, sample, pick: null, everything: false, lens: 'time' });
  remember();
}

function remember() {
  if (state.sample) return;
  try { localStorage.setItem(KEPT.diary, toCSV(state.rows)); state.kept = true; }
  catch { localStorage.removeItem(KEPT.diary); state.kept = false; }   // more than this browser stores for a page
}


// ── Headline ────────────────────────────────────────────────────────────────
// Archivo stretches from 62% to 125%. Each line gets the width that makes it run edge to edge.

const STOPS = [62, 100, 125], STOP_NAMES = ['extra-condensed', 'normal', 'expanded'];
const LEADING = .8, TRACKING = -.015, BASELINE = .73, MOST_LINES = 4;   // in em; the first two as in style.css
const ruler = make('span', { className: 'headline ruler', ariaHidden: 'true' });
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const widths = new Map(), inks = new Map();

/** Width of a word at each stop, in em. */
function measure(word) {
  if (!widths.has(word)) {
    ruler.textContent = word;
    widths.set(word, STOPS.map(stop => {
      ruler.style.fontStretch = `${stop}%`;
      return ruler.getBoundingClientRect().width / 100;
    }));
    ruler.textContent = '';   // a long word left in here would make a small screen scroll sideways
  }
  return widths.get(word);
}

/**
 * How far a letter's ink stays clear of its box at each stop, and how far it reaches from the baseline, in em.
 * Found by painting the letter, because the outlines browsers report are rounded and that shows at this size.
 */
function inkOf(letter) {
  if (!inks.has(letter)) {
    const em = 160, W = em * 2.5, H = em * 1.8, x = em / 2, y = em * 1.3;
    inks.set(letter, STOP_NAMES.map(name => {
      Object.assign(pen.canvas, { width: W, height: H });   // this also wipes it
      pen.font = `900 ${em}px Archivo, "Helvetica Neue", Arial, sans-serif`;
      pen.fontStretch = name;
      pen.fillText(letter.toUpperCase(), x, y);
      const { data } = pen.getImageData(0, 0, W, H), end = x + pen.measureText(letter.toUpperCase()).width;
      let left = W, right = 0, top = H, bottom = 0;
      for (let i = 0; i < W * H; i++) {
        if (data[i * 4 + 3] < 128) continue;
        const column = i % W, row = Math.floor(i / W);
        left = Math.min(left, column); right = Math.max(right, column + 1);
        top = Math.min(top, row); bottom = Math.max(bottom, row + 1);
      }
      return right ? { left: (left - x) / em, right: (end - right) / em, up: (y - top) / em, down: (bottom - y) / em } : { left: 0, right: 0, up: 0, down: 0 };
    }));
  }
  return inks.get(letter);
}

/** How far accents rise above a set of lines and commas hang below it, in em. */
const overhang = lines => ({
  above: Math.max(0, ...[...lines[0].join('')].map(c => inkOf(c)[1].up - BASELINE)),
  below: Math.max(0, ...[...lines.at(-1).join('')].map(c => inkOf(c)[1].down - (LEADING - BASELINE))),
});

/** What the ends of a line add to its width at a stop, in em, without being ink. */
const ends = (words, stop) => ({ left: inkOf([...words[0]][0])[stop].left, right: inkOf([...words.at(-1)].at(-1))[stop].right + TRACKING });

/** Width of a line from ink to ink. */
function lineWidth(words, stop) {
  const { left, right } = ends(words, stop);
  return words.reduce((sum, w) => sum + measure(w)[stop], measure('\u00a0')[stop] * (words.length - 1)) - left - right;
}

/** A value at some stretch, given what it is at the three stops. */
const between = ([narrow, normal, wide], stretch) => stretch < 100
  ? normal - (normal - narrow) * (100 - stretch) / 38
  : normal + (wide - normal) * (stretch - 100) / 25;

/** The other way round: the stretch that gives a width, or the nearest there is. A stand-in font may not stretch at all. */
const stretchFor = ([narrow, normal, wide], width) => narrow === wide ? 100
  : width < normal ? Math.max(62, 100 - 38 * (normal - width) / (normal - narrow))
  : Math.min(125, 100 + 25 * (width - normal) / (wide - normal));

/** Splits words over n lines so that the longest line is as short as it can be. */
function breakLines(words, n) {
  if (n === 1) return [words];
  let best = null, bestWidth = Infinity;
  for (let i = 1; i <= words.length - n + 1; i++) {
    const lines = [words.slice(0, i), ...breakLines(words.slice(i), n - 1)];
    const width = Math.max(...lines.map(l => lineWidth(l, 0)));
    if (width < bestWidth) [best, bestWidth] = [lines, width];
  }
  return best;
}

function fit(el, text = el.dataset.text) {
  el.dataset.text = text;
  const words = text.trim().split(/\s+/), W = el.clientWidth, H = el.clientHeight;
  if (!W || !H) return;
  let size = 0, lines, hang;
  for (let n = 1; n <= Math.min(words.length, MOST_LINES); n++) {
    const tried = breakLines(words, n), { above, below } = overhang(tried);
    const fits = Math.min(H / (n * LEADING + above + below), W / Math.max(...tried.map(l => lineWidth(l, 0))));
    if (fits > size) [size, lines, hang] = [fits, tried, below];
  }
  el.style.fontSize = `${size}px`;
  el.style.paddingBottom = `${hang}em`;
  el.replaceChildren(...lines.map(line => make('span', { textContent: line.join(' ') })));
  lines.forEach((line, i) => {
    const row = el.children[i], at = STOPS.map((_, stop) => ends(line, stop));
    const wide = STOPS.map((_, stop) => lineWidth(line, stop) * size);
    let stretch = stretchFor(wide, W);
    row.style.fontVariationSettings = `"wdth" ${stretch}`;   // font-stretch would be rounded to quarter percents
    // Letters do not widen evenly between the stops. See how wide it came out and make up the difference.
    const came = row.getBoundingClientRect().width - between(at.map(e => e.left + e.right), stretch) * size;
    stretch = stretchFor(wide, W + between(wide, stretch) - came);
    row.style.fontVariationSettings = `"wdth" ${stretch}`;
    row.style.marginLeft = `${-between(at.map(e => e.left), stretch)}em`;
  });
}

function say(text, facts) {
  fit($('headline'), text);
  $('facts').replaceChildren(...facts.filter(Boolean).map(f => make('li', {}, f)));
}

const stars = r => r ? `${Math.floor(r) || ''}${r % 1 ? '½' : ''}` : '';
const day = f => new Date(f.year, f.month, +f.date.slice(8, 10)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: state.year === null ? 'numeric' : undefined });

/** What the headline says when nothing is being pointed at. */
function sayDefault() {
  const films = inYear().filter(picked), rated = films.filter(f => f.rating).map(f => f.rating);
  const hours = Math.round(films.reduce((sum, f) => sum + f.minutes, 0) / 60);

  if (state.pick) {
    const clear = make('button', { type: 'button', textContent: 'Show every film' });
    clear.onclick = () => pick(null);
    return say(state.pick.name, [`${plural(films.length, 'film')} ${span()}`, clear, rated.length && `rated ${mean(rated).toFixed(1)} on average`, hours && plural(hours, 'hour')]);
  }
  if (state.lens === 'rating') {
    const times = r => rated.filter(x => x === r).length;
    const usual = [...new Set(rated)].sort((a, b) => times(b) - times(a))[0];
    return say(mean(rated).toFixed(1), [`average rating ${span()}`, `most often ${stars(usual)}`, times(5) && `${plural(times(5), 'film')} with five stars`]);
  }
  if (state.lens === 'decade') {
    const years = films.map(f => f.released).filter(Boolean).sort((a, b) => a - b);
    const old = years.filter(y => y < 2000).length;
    const middle = Math.round((years[years.length - 1 >> 1] + years[years.length >> 1]) / 2);
    return say(String(middle), ['median release year', `oldest ${years[0]}`, `newest ${years.at(-1)}`, old && `${old.toLocaleString('en')} made before 2000`]);
  }
  const again = films.filter(f => f.again).length, directors = new Set(films.flatMap(f => f.Director)).size;
  say(films.length.toLocaleString('en'), [`${films.length === 1 ? 'film' : 'films'} ${span()}`, hours && plural(hours, 'hour'), again && plural(again, 'rewatch', 'rewatches'), directors && plural(directors, 'director')]);
}


// ── Towers ──────────────────────────────────────────────────────────────────
// One block is one film. Changing the lens moves the same blocks into new towers.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const range = (from, to, step = 1) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

const LENSES = {
  time: {
    label: () => state.year === null ? 'By year' : 'By month',
    of: f => state.year === null ? f.year : f.month,
    keys: films => state.year === null ? range(films[0].year, films.at(-1).year) : range(0, 11),
    name: key => state.year === null ? key : MONTHS[key],
  },
  rating: {
    label: () => 'By rating',
    of: f => f.rating,
    keys: films => [...films.some(f => !f.rating) ? [null] : [], ...range(.5, 5, .5)],
    name: key => key === null ? 'None' : stars(key),
  },
  decade: {
    label: () => 'By decade',
    of: f => f.released && Math.floor(f.released / 10) * 10,
    keys: films => { const d = films.map(LENSES.decade.of).filter(Boolean); return range(Math.min(...d), Math.max(...d), 10); },
    name: key => `${key}s`,
  },
};
const usable = films => Object.keys(LENSES).filter(l => l === 'time' || films.some(LENSES[l].of));

function towersFor(lens, films) {
  const { of, keys, name } = LENSES[lens];
  // From the ground up: films by the picked name, then best rated, then first watched.
  const best = [...films].sort((a, b) => picked(b) - picked(a) || (b.rating ?? 0) - (a.rating ?? 0) || a.date.localeCompare(b.date));
  return keys(films).map(key => ({ name: name(key), films: best.filter(f => of(f) === key) }));
}

const CAP = 26;                                                  // room for the count on top of a tower
const airFor = slot => Math.min(24, Math.max(3, slot * .14));   // the gap between two towers
const across = (slot, w, gap) => Math.floor((slot - airFor(slot) + gap) / (w + gap));

/** The biggest block that still fits the tallest tower into the sky. */
function blockSize(W, H, towers) {
  const slot = W / towers.length, tallest = Math.max(...towers.map(t => t.films.length));
  let best = { w: 1, h: 1, gap: 0 };
  for (let h = 1; h <= 64; h++) {
    const gap = h > 6 ? 2 : h > 2 ? 1 : 0;
    for (const ratio of [1, 1.25, 1.5, 1.75, 2, 2.25]) {
      const w = Math.round(h * ratio), n = across(slot, w, gap);
      if (n > 0 && Math.ceil(tallest / n) * (h + gap) <= H - CAP && w * h > best.w * best.h) best = { w, h, gap };
    }
  }
  return best;
}

let layout = { towers: [] };
const blocks = [];             // elements, one per film of the year on show
let blockOf = new Map();       // film -> element
let lit = null;                // the film being pointed at

function drawChart({ still = false } = {}) {
  const chart = $('chart'), films = inYear(), W = chart.clientWidth, H = chart.clientHeight;
  const towers = towersFor(state.lens, films), size = blockSize(W, H, towers);
  const slot = W / towers.length, n = Math.max(1, across(slot, size.w, size.gap));
  const pitch = { x: size.w + size.gap, y: size.h + size.gap };
  layout = { ...size, pitch, slot, n, towers };

  chart.style.setProperty('--w', `${size.w}px`);
  chart.style.setProperty('--h', `${size.h}px`);
  chart.classList.toggle('still', still || films.length > 1500);
  chart.classList.toggle('picking', Boolean(state.pick));
  chart.ariaLabel = `${plural(films.length, 'film')} ${LENSES[state.lens].label().toLowerCase()}. Use the arrow keys to read them one by one.`;
  chart.querySelectorAll('b').forEach(b => b.remove());

  const spots = new Map();
  towers.forEach((tower, t) => tower.films.forEach((film, i) => spots.set(film, [t * slot + (i % n) * pitch.x, -Math.floor(i / n) * pitch.y - size.gap])));

  // Films without a release year have no place in the decade towers; their blocks wait below the ground.
  const at = (film, sunk) => { const [x, y] = spots.get(film) ?? [0, size.h * 2]; return `translate(${x}px, ${sunk ? size.h * 2 : y}px)`; };
  blocks.splice(films.length).forEach(b => b.remove());
  films.slice(blocks.length).forEach(film => {
    const block = make('i');
    block.style.transform = at(film, true);
    blocks.push(block);
    chart.append(block);
  });
  chart.offsetWidth;   // commit the starting positions, or new blocks would not rise
  blockOf = new Map(films.map((film, i) => [film, blocks[i]]));
  films.forEach((film, i) => {
    const block = blocks[i];
    block.dataset.stars = film.rating ? Math.max(1, Math.floor(film.rating)) : 0;
    block.className = state.pick && picked(film) ? 'on' : '';
    block.style.transitionDelay = `${Math.min(i * 2.5, 350)}ms`;
    block.style.transform = at(film);
  });

  towers.forEach((tower, t) => {
    const count = tower.films.filter(picked).length;
    if (!count) return;
    const label = make('b', { textContent: count });
    label.style.left = `${t * slot}px`;
    label.style.bottom = `${Math.ceil(tower.films.length / n) * pitch.y + 6}px`;
    chart.append(label);
  });

  $('axis').replaceChildren(...towers.map((tower, t) => {
    const label = make('span', { textContent: tower.name });
    label.style.left = `${t * slot}px`;
    return label;
  }));
  thinOut([...$('axis').children], slot);
}

/** Keeps every second or third label when they do not all fit. */
function thinOut(labels, slot) {
  const every = Math.ceil((Math.max(...labels.map(l => l.offsetWidth)) + 6) / slot);
  labels.forEach((l, i) => { l.hidden = i % every !== 0; });
}

function filmAt(x, y) {
  const { towers, slot, n, pitch } = layout, tower = towers[Math.floor(x / slot)];
  if (!tower) return null;
  const column = Math.min(n - 1, Math.floor((x % slot) / pitch.x)), row = Math.floor(y / pitch.y);
  return tower.films[row * n + column] ?? null;
}

/** Shows one film in the headline, or goes back to the year. */
function point(film) {
  if (film === lit) return;
  blockOf.get(lit)?.classList.remove('lit');
  lit = film;
  $('chart').style.cursor = film?.link ? 'pointer' : '';
  if (!film) return sayDefault();
  blockOf.get(film)?.classList.add('lit');
  say(film.title, [film.released && String(film.released), film.Director.join(' and '), film.rating ? `${stars(film.rating)} ${film.rating <= 1 ? 'star' : 'stars'}` : 'not rated', day(film), film.again && 'rewatch']);
}

function wireChart() {
  const chart = $('chart');
  const under = e => { const box = chart.getBoundingClientRect(); return filmAt(e.clientX - box.left, box.bottom - e.clientY); };
  let before = null;
  chart.addEventListener('pointerdown', e => { before = lit; point(under(e)); });
  chart.addEventListener('pointermove', e => point(under(e)));
  chart.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point(null); });
  chart.addEventListener('pointercancel', () => point(null));
  chart.addEventListener('blur', () => point(null));
  chart.addEventListener('click', e => {
    const film = under(e);
    // A finger has no hover, so the first tap reads the film and the second one opens it.
    if (film?.link && (e.pointerType === 'mouse' || film === before)) window.open(film.link, '_blank', 'noreferrer');
  });
  chart.addEventListener('focus', () => { if (chart.matches(':focus-visible') && !lit) point(layout.towers.find(t => t.films.length).films[0]); });
  chart.addEventListener('keydown', e => {
    if (e.key === 'Enter' && lit?.link) return void window.open(lit.link, '_blank', 'noreferrer');
    const step = { ArrowUp: 1, ArrowDown: -1, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const full = layout.towers.filter(t => t.films.length), t = Math.max(0, full.findIndex(t => t.films.includes(lit)));
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return point(full[t + step]?.films[0] ?? lit);
    point(full[t].films[full[t].films.indexOf(lit) + step] ?? lit);
  });
}


// ── Lists and wall ──────────────────────────────────────────────────────────

const LISTS = [['Directors', 'Director'], ['Actors', 'Actors'], ['Genres', 'Genres'], ['Languages', 'Spoken Languages']];
const LONGEST = 8;

/** Counts per name. Ties go to the better rated one. */
function rank(films, field) {
  const names = new Map();
  for (const film of films) for (const name of new Set(film[field])) names.set(name, [...names.get(name) ?? [], film.rating ?? 0]);
  return [...names].map(([name, ratings]) => ({ name, count: ratings.length, rating: mean(ratings) }))
    .sort((a, b) => b.count - a.count || b.rating - a.rating).slice(0, LONGEST);
}

function drawLists() {
  const films = inYear();
  $('lists').replaceChildren(...LISTS.map(([title, field]) => {
    const top = rank(films, field);
    if (!top.length) return '';
    return make('section', {}, make('h2', { textContent: title }), ...top.map(({ name, count }) => {
      const on = state.pick?.field === field && state.pick.name === name;
      const row = make('button', { type: 'button', ariaPressed: String(on) }, make('span', { textContent: name }), make('span', { textContent: count }));
      row.style.setProperty('--share', count / top[0].count);
      row.onclick = () => pick(on ? null : { field, name });
      return row;
    }));
  }));
  $('lists').hidden = !$('lists').children.length;
}

function pick(choice) {
  state.pick = choice;
  lit = null;
  drawChart();
  sayDefault();
  drawLists();
  drawWall();
  if (choice && $('headline').getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

const SIZES = { 5: 3.4, 4.5: 2.7, 4: 2.15, 3.5: 1.75, 3: 1.45, 2.5: 1.25 };
const ENOUGH = 20;

function drawWall() {
  const films = new Map();   // one entry per film: the latest watch wins
  for (const film of inYear().filter(picked)) films.set(`${film.title}|${film.released}`, film);
  const groups = Map.groupBy([...films.values()].reverse(), f => f.rating ?? 0);
  let shown = 0;
  const parts = [...groups].sort(([a], [b]) => b - a).map(([rating, group]) => {
    if (shown >= ENOUGH && !state.everything) return '';
    shown += group.length;
    const titles = group.map(f => make(f.link ? 'a' : 'span', f.link ? { href: f.link, target: '_blank', rel: 'noreferrer' } : {}, f.title, f.released && make('small', { textContent: f.released })));
    const row = make('div', {}, make('h2', { textContent: stars(rating) || '–', ariaLabel: rating ? `${stars(rating)} stars` : 'Not rated' }), make('p', {}, ...titles.flatMap(t => [t, ' '])));
    const rem = SIZES[rating] ?? 1.125;
    row.style.setProperty('--size', `clamp(${Math.max(1.125, rem * .58)}rem, ${rem * 1.12}vw, ${rem}rem)`);
    return row;
  });
  if (shown < films.size) {
    const more = make('button', { className: 'slab', type: 'button', textContent: `Show all ${plural(films.size, 'film')}` });
    more.onclick = () => { state.everything = true; drawWall(); };
    parts.push(more);
  }
  $('wall').replaceChildren(...parts);
}


// ── Details from TMDB ───────────────────────────────────────────────────────
// Same lookup and same columns as src/report.py, so a saved CSV works in both.

const TMDB_FIELDS = ['TMDB_ID', 'Director', 'DP', 'Writers', 'Actors', 'Genres', 'Original Language', 'Spoken Languages', 'Production Countries', 'Runtime', 'Release Date', 'Tagline', 'Overview'];
const AT_ONCE = 6;

async function tmdb(path, params, key, tries = 5) {
  const long = key.length > 40;   // TMDB hands out a short key and a long token. Either will do.
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.search = new URLSearchParams(long ? params : { ...params, api_key: key });
  let answer;
  try { answer = await fetch(url, long ? { headers: { Authorization: `Bearer ${key}` } } : {}); }
  catch { throw new Problem('TMDB cannot be reached. Check your connection and try again.'); }
  if (answer.status === 401) throw new Problem('TMDB did not accept that key. Copy it again from your TMDB settings.');
  if (answer.status === 429) {
    if (!tries) throw new Problem('TMDB asks for a break. Try again in a minute.');
    await new Promise(done => setTimeout(done, 1000));
    return tmdb(path, params, key, tries - 1);
  }
  return answer.ok ? answer.json() : {};
}

/** A title without case, accents and punctuation. */
const plain = title => title.normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase() || title;

/**
 * The film a diary row means, or null when TMDB does not clearly have it: no details are better than those of another film.
 * TMDB looks for the words in every title a film has and puts popular films first, so its first answer may well be another film.
 */
async function findFilm(title, year, key) {
  const search = params => tmdb('/search/movie', { query: title, ...params }, key);
  const named = titles => titles.some(t => t && plain(t) === plain(title));
  const same = film => named([film.title, film.original_title]);
  const yearsLater = film => parseInt(film.release_date) - year;
  if (year) {
    // Letterboxd goes by the first showing anywhere. TMDB searches the years of all showings, but dates a film by its run in cinemas.
    // So it may date the right film later than the diary does, never earlier. Anything earlier is an old film that was shown again.
    const { results = [] } = await search({ year });
    const films = results.filter(film => yearsLater(film) >= 0);
    // If several share title and year, the one with the most votes is the likeliest.
    const [hit] = films.filter(same).sort((a, b) => b.vote_count - a.vote_count);
    if (hit) return hit;
    // TMDB may list it under another name. The search finds it by any of its names, but does not say by which.
    for (const film of films.slice(0, 3)) {
      const { alternative_titles: others, translations } = await tmdb(`/movie/${film.id}`, { append_to_response: 'alternative_titles,translations' }, key);
      const english = translations?.translations.filter(t => t.iso_639_1 === 'en').map(t => t.data);
      if (named([...others?.titles ?? [], ...english ?? []].map(t => t.title))) return film;
    }
  }
  // Without a year, or when TMDB has moved the film to the next year since: only one that shares its title with no other.
  const { results = [], total_pages: pages = 1 } = await search();
  const [film, another] = results.filter(same);
  return film && !another && pages === 1 && (!year || [0, 1].includes(yearsLater(film))) ? film : null;
}

async function lookUp({ Name: title, Year: year }, key) {
  const hit = await findFilm(title, parseInt(year), key);
  if (!hit) return null;
  const film = await tmdb(`/movie/${hit.id}`, { append_to_response: 'credits' }, key);
  const { crew = [], cast = [] } = film.credits ?? {};
  const names = people => [...new Set(people.map(p => p.name).filter(Boolean))].join('; ');
  return {
    TMDB_ID: hit.id,
    Director: names(crew.filter(c => c.job === 'Director')),
    DP: names(crew.filter(c => ['Director of Photography', 'Cinematography', 'Cinematographer'].includes(c.job))),
    Writers: names(crew.filter(c => c.department === 'Writing' || ['Writer', 'Screenplay', 'Author', 'Story', 'Teleplay'].includes(c.job))),
    Actors: names(cast.slice(0, 5)),
    Genres: names(film.genres ?? []),
    'Original Language': film.original_language ?? '',
    'Spoken Languages': names((film.spoken_languages ?? []).map(l => ({ name: l.english_name || l.name }))),
    'Production Countries': names(film.production_countries ?? []),
    Runtime: film.runtime || '',
    'Release Date': film.release_date ?? '',
    Tagline: film.tagline ?? '',
    Overview: film.overview ?? '',
  };
}

/** Films TMDB was asked about and does not clearly have. Asking again would not help. */
const strays = () => new Set(JSON.parse(localStorage.getItem(KEPT.strays) ?? '[]'));
const withoutDetails = () => Map.groupBy(state.rows.filter(r => !hasDetails(r)), filmKey);
const lacking = () => { const lost = strays(); return new Map([...withoutDetails()].filter(([key]) => !lost.has(key))); };

function drawTMDB() {
  const missing = lacking().size, none = !state.rows.some(hasDetails);
  $('tmdb').hidden = !missing;
  $('tmdb-why').textContent = none
    ? 'Letterboxd leaves directors, actors, genres, languages and running times out of the export. TMDB has them.'
    : `${plural(missing, 'film')} in this diary ${missing === 1 ? 'has' : 'have'} no director, actors or genres yet.`;
  $('fetch').textContent = `Fetch details for ${plural(missing, 'film')}`;
}

async function fetchDetails(key) {
  const queue = [...lacking().values()], total = queue.length;
  const lost = [];
  let done = 0, trouble = '';
  $('tmdb-status').textContent = '';
  $('progress').max = total;
  $('progress').value = 0;
  $('progress').hidden = false;
  $('fetch').disabled = true;
  const work = async () => {
    for (let rows; !trouble && (rows = queue.shift());) {
      try {
        const details = await lookUp(rows[0], key);
        if (details) rows.forEach(row => Object.assign(row, details)); else lost.push(filmKey(rows[0]));
        $('progress').value = ++done;
        $('fetch').textContent = `Fetching ${done} of ${total}`;
      } catch (error) { trouble ||= explain(error); }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  $('progress').hidden = true;
  $('fetch').disabled = false;
  state.films = filmsIn(state.rows);
  localStorage.setItem(KEPT.strays, JSON.stringify([...strays(), ...lost]));
  remember();
  render({ still: true });
  $('tmdb-status').textContent = trouble;
}


// ── The page ────────────────────────────────────────────────────────────────

const PAPERS = ['yellow', 'cyan', 'green', 'pink', 'red', 'blue'];   // test card order, counting from 2022
const paperOf = year => year === null ? 'grey' : PAPERS[year % PAPERS.length];

function render(options) {
  const films = inYear();
  if (!usable(films).includes(state.lens)) state.lens = 'time';
  lit = null;
  document.documentElement.dataset.paper = paperOf(state.year);
  document.title = `${plural(films.length, 'film')} ${span()}`;

  const years = [null, ...new Set(state.films.map(f => f.year))];
  $('years').replaceChildren(...years.map(year => {
    const tab = make('a', { href: `#${year ?? 'all'}`, textContent: year ?? 'All' });
    tab.dataset.paper = paperOf(year);
    if (year === state.year) tab.ariaCurrent = 'page';
    return tab;
  }), state.sample ? make('button', { className: 'slab', type: 'button', onclick: leave }, make('span', { textContent: 'Sample diary. ' }), 'Load yours') : '');
  const current = $('years').querySelector('[aria-current]');
  $('years').scrollLeft = current.offsetLeft - ($('years').clientWidth - current.offsetWidth) / 2;

  $('lenses').replaceChildren(...usable(films).map(lens => {
    const button = make('button', { type: 'button', textContent: LENSES[lens].label(), ariaPressed: String(lens === state.lens) });
    button.onclick = () => {
      state.lens = lens;
      [...$('lenses').children].forEach(b => { b.ariaPressed = String(b === button); });
      drawChart();
      sayDefault();
    };
    return button;
  }));
  $('legend').hidden = !films.some(f => f.rating);
  $('unrated').hidden = films.every(f => f.rating);

  sayDefault();
  drawChart(options);
  drawLists();
  drawTMDB();
  drawWall();
  const footer = action => document.querySelector(`footer [data-do=${action}]`);
  footer('choose').textContent = state.sample ? 'Load your own diary' : 'Load a newer export';
  footer('save').hidden = state.sample || !state.rows.some(hasDetails);
  footer('forget').hidden = state.sample;
  const lost = strays(), unknown = [...withoutDetails()].filter(([key]) => lost.has(key)).map(([, rows]) => rows[0].Name);
  $('footnote').textContent = [
    state.sample && 'The films in this sample are real, the dates and ratings are made up.',
    !state.kept && 'This diary is too big for the browser to keep, so save the CSV and load that next time.',
    unknown.length && `Not found on TMDB: ${unknown.join(', ')}.`,
    'Film details come from TMDB, which neither endorses nor certifies this page.',
  ].filter(Boolean).join(' ');
}

/** Follows the address: #2025 is a year, #all is everything, nothing is the latest year. */
function go(options) {
  const asked = location.hash.slice(1), years = state.films.map(f => f.year);
  state.year = asked === 'all' ? null : years.includes(+asked) ? +asked : years.at(-1);
  state.pick = null;
  state.everything = false;
  render(options);
}

/** Swaps between the test card and the report. Where the browser can, the bars fold up into the years. */
function turn(change) {
  if (!document.startViewTransition) return change();
  document.startViewTransition(change).ready.catch(() => {});   // skipped, say because the window was resized: the change still happened
}

function enter() {
  turn(() => {
    $('landing').hidden = true;
    $('report').hidden = false;
    scrollTo(0, 0);
    go();
  });
}

function leave() {
  turn(() => {
    $('report').hidden = true;
    $('landing').hidden = false;
    document.documentElement.dataset.paper = 'grey';
    document.title = 'Film diary';
    history.replaceState(null, '', location.pathname);
    fit($('invitation'), 'Drop your diary');
  });
}

function explain(error) {
  if (error instanceof Problem) return error.message;
  console.error(error);
  return 'That file could not be read. Drop diary.csv, or the whole zip from Letterboxd.';
}

async function read(file) {
  if (!file) return;
  try {
    const buffer = await file.arrayBuffer();
    const zipped = buffer.byteLength > 4 && new DataView(buffer).getUint32(0, true) === 0x04034b50;
    load(zipped ? await diaryFromZip(buffer) : new TextDecoder().decode(buffer));
    $('problem').textContent = '';
    enter();
  } catch (error) {
    if ($('report').hidden) $('problem').textContent = explain(error);
    else say('No diary', [explain(error)]);
  }
}

const actions = {
  choose: () => $('file').click(),
  sample: () => { load(SAMPLE, { sample: true }); enter(); },
  save: () => {
    const url = URL.createObjectURL(new Blob([toCSV(state.rows)], { type: 'text/csv' }));
    make('a', { href: url, download: 'diary_enriched_all.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  forget: button => {
    if (button.dataset.sure) { localStorage.removeItem(KEPT.diary); localStorage.removeItem(KEPT.strays); delete button.dataset.sure; button.textContent = 'Forget this diary'; return leave(); }
    button.dataset.sure = 'yes';
    button.textContent = 'Click again to forget it';
    setTimeout(() => { delete button.dataset.sure; button.textContent = 'Forget this diary'; }, 4000);
  },
};

function start() {
  document.body.append(ruler);
  wireChart();
  document.querySelectorAll('[data-do]').forEach(b => { b.onclick = () => actions[b.dataset.do](b); });
  $('file').onchange = e => { read(e.target.files[0]); e.target.value = ''; };
  $('key').value = localStorage.getItem(KEPT.key) ?? '';
  $('tmdb').onsubmit = e => {
    e.preventDefault();
    const key = $('key').value.trim();
    localStorage.setItem(KEPT.key, key);
    fetchDetails(key);
  };
  addEventListener('hashchange', () => { if (!$('report').hidden) { go(); scrollTo(0, 0); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && state.pick) pick(null); });

  // The whole window takes the file.
  let hovering;
  const settle = () => {
    clearTimeout(hovering);
    hovering = undefined;
    $('report').hidden ? fit($('invitation'), 'Drop your diary') : sayDefault();
  };
  addEventListener('dragover', e => {
    e.preventDefault();
    if (hovering === undefined) $('report').hidden ? fit($('invitation'), 'Let go') : say('Let go', ['to read this diary instead']);
    clearTimeout(hovering);
    hovering = setTimeout(settle, 200);   // dragover repeats while the file is over the page, so silence means it left
  });
  addEventListener('drop', e => { e.preventDefault(); settle(); read(e.dataTransfer.files[0]); });

  const refit = () => {
    if ($('report').hidden) return fit($('invitation'));
    fit($('headline'));
    drawChart({ still: true });
  };
  let width = innerWidth, height = innerHeight;
  addEventListener('resize', () => { if (innerWidth !== width || innerHeight !== height) { [width, height] = [innerWidth, innerHeight]; refit(); } });
  document.fonts.addEventListener('loadingdone', () => { widths.clear(); inks.clear(); refit(); });

  const saved = localStorage.getItem(KEPT.diary);
  if (saved) {
    try { load(saved); $('report').hidden = false; go(); return; }
    catch { localStorage.removeItem(KEPT.diary); }
  }
  $('landing').hidden = false;
  fit($('invitation'), 'Drop your diary');
}

start();
