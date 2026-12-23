'use strict';
/* GaadiPulse interface. The native side (window.Native) owns the adapter, trips and files;
   this file owns the garage, logs, reminders and everything on screen. */
const N = window.Native;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const DAY = 864e5;
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : null; };
const iso = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const today = () => iso(Date.now());
const at = d => new Date(d + 'T12:00:00').getTime();
const fdate = d => new Date(typeof d === 'string' ? at(d) : d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const ftime = t => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const fnum = (n, d = 0) => n == null ? '–' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
const dur = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h ? `${h} h ${m} min` : `${m} min`; };
const addMonths = (d, m) => { const x = new Date(at(d)), day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + m); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return iso(x); };

const ICON = {
  live: 'M4 18a9 9 0 1 1 16 0M12 14l4-5', engine: 'M7 9V6h8M11 6v3M4 11v6M4 14h3M7 9h7l3 3h3v6h-3l-2 2H9l-2-3z', paper: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5', coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 8h6M9 11h6M9 8c5 0 5 6 0 6l5 4', start: 'M6 4l14 8-14 8z', dial: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 12l4-4M12 12h.01', diag: 'M3 12h4l3-7 4 14 3-7h4', trips: 'M6 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 17h6a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6',
  care: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-8 8l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 8-8z', fuel: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M7 8h4M14 11h2a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V9l-3-3',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', prev: 'M18 5L8 12l10 7zM5 5v14', play: 'M4 5l9 7-9 7zM16 5v14M20 5v14', next: 'M6 5l10 7-10 7zM19 5v14', minus: 'M4 9v6h4l5 4V5L8 9zM16 12h5', plus: 'M4 9v6h4l5 4V5L8 9zM16 12h5M18.5 9.5v5',
  spark: 'M12 3l2.2 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z', video: 'M3 6h18v12H3zM10 9l5 3-5 3z', sound: 'M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4',
  traffic: 'M8 3h8v18H8zM12 7.500h.01M12 12h.01M12 16.500h.01M8 7H5M8 12H5M16 7h3M16 12h3',
  nav: 'M12 3l7 17-7-4-7 4z', call: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2', back: 'M15 5l-7 7 7 7', down: 'M6 9l6 6 6-6', go: 'M9 6l6 6-6 6', close: 'M6 6l12 12M18 6L6 18'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

// ---- data ----------------------------------------------------------------------------------
const FUELS = { petrol: 'Petrol', diesel: 'Diesel', cng: 'CNG + petrol', lpg: 'LPG + petrol', hybrid: 'Hybrid', phev: 'Plug-in hybrid', ev: 'Electric' };
const FILL = { petrol: ['Petrol', 'L'], diesel: ['Diesel', 'L'], cng: ['CNG', 'kg'], lpg: ['LPG', 'L'], ev: ['Charging', 'kWh'] };
const fillTypes = v => ({ cng: ['cng', 'petrol'], lpg: ['lpg', 'petrol'], hybrid: ['petrol'], phev: ['petrol', 'ev'] })[v.fuel] || [v.fuel];
const blank = () => ({
  v: 1, vehicles: [], active: '', care: [], log: [], fuel: [], docs: [], scans: [], customs: [], adapter: null,
  drive: { places: [], contacts: [], apps: [], sosName: '', sosPhone: '' },
  tiles: ['05', 'VBAT', 'ECON', 'FUEL', '04', '11'],
  set: { theme: 'dark', text: '', cur: '₹', econ: 'kml', auto: true, autoTrip: true, sound: true, speedMax: 0, coolantMax: 110, awake: true, voice: false, boost: 0, volume: 0, lang: 'en', festive: true, bubble: false, driveStart: false }
});
let db = blank();
let dbBroken = false;
(function () {
  const raw = N.load('db');
  if (!raw) return;
  try { const o = JSON.parse(raw), b = blank(); db = Object.assign(b, o, { set: Object.assign(b.set, o.set) }); }
  catch (e) { dbBroken = true; N.save('db_damaged', raw); }
})();
if (typeof db.set.volume === 'boolean') db.set.volume = db.set.volume ? 1 : 0;      // was a switch before 1.3
let trips = JSON.parse(N.trips());
const save = () => { if (!N.save('db', JSON.stringify(db))) toast('Could not save. Is the phone storage full?'); };

const car = () => db.vehicles.find(v => v.id === db.active) || db.vehicles[0];
const mine = l => { const v = car(); return v ? l.filter(x => x.vid === v.id) : []; };
const myTrips = () => mine(trips);
const realTrips = v => trips.filter(t => t.vid === v.id && !t.demo);
/** Last odometer reading plus every recorded trip since. */
const odo = v => Math.round(v.odo.km + realTrips(v).filter(t => t.start >= v.odo.at).reduce((s, t) => s + t.km, 0));
function setOdo(v, km, date) {
  const t = date === today() ? Date.now() : at(date);
  if (km > 0 && (t >= v.odo.at || km > odo(v))) v.odo = { km, at: t };      // newest reading wins, and it never runs backwards
}
const fills = (v, type) => db.fuel.filter(f => f.vid === v.id && (!type || f.type === type)).sort((a, b) => a.km - b.km || (a.date < b.date ? -1 : 1));
const money = n => n == null ? '–' : db.set.cur + fnum(n, n < 100 && n % 1 ? 1 : 0);

/** Tank-to-tank economy: distance and quantity between two full fills. */
function economy(v, type) {
  const out = [];
  let from = null, qty = 0;
  for (const f of fills(v, type)) {
    if (f.missed) { from = null; qty = 0; }
    if (from) qty += f.qty;
    if (f.full) {
      if (from && f.km > from.km && qty > 0) out.push({ date: f.date, id: f.id, km: f.km - from.km, qty, v: (f.km - from.km) / qty });
      from = f; qty = 0;
    }
  }
  return out;
}
const econUnit = type => { const u = FILL[type][1]; return db.set.econ === 'kml' ? 'km/' + u : u + '/100 km'; };
const econVal = x => x == null || !isFinite(x) ? null : db.set.econ === 'kml' ? x : 100 / x;
function avgEcon(v, type) {
  const e = economy(v, type);
  return e.length ? e.reduce((s, x) => s + x.km, 0) / e.reduce((s, x) => s + x.qty, 0) : null;
}
const lastPrice = (v, type) => { const f = db.fuel.filter(x => x.vid === v.id && x.type === (type || fillTypes(v)[0]) && x.amount && x.qty).sort((a, b) => a.date < b.date ? 1 : -1)[0]; return f ? f.amount / f.qty : 0; };
/** Average km a day over the last 90 days, for turning a mileage limit into a date. */
function perDay(v) {
  const from = Date.now() - 90 * DAY;
  const pts = db.fuel.filter(f => f.vid === v.id).map(f => [at(f.date), f.km]).concat([[v.odo.at, v.odo.km], [Date.now(), odo(v)]]).filter(p => p[0] >= from).sort((a, b) => a[0] - b[0]);
  if (pts.length < 2) return null;
  const a = pts[0], b = pts[pts.length - 1], days = (b[0] - a[0]) / DAY;
  return days >= 7 && b[1] > a[1] ? (b[1] - a[1]) / days : null;
}
function due(v, c) {
  const r = { days: null, km: null, state: 'ok', text: 'No schedule set' };
  if (c.dueDate || c.months) { r.date = c.dueDate || addMonths(c.date, c.months); r.days = Math.round((at(r.date) - at(today())) / DAY); }
  if (c.every) r.km = c.km + c.every - odo(v);
  const p = r.km != null ? perDay(v) : null;
  const kd = r.km == null ? Infinity : r.km <= 0 ? r.km / 50 - .5 : p ? r.km / p : r.km / 30;
  const u = [];
  if (c.every) u.push(1 - r.km / c.every);
  if (c.months && r.date) u.push(1 - r.days / Math.max(1, (at(r.date) - at(addMonths(r.date, -c.months))) / DAY));
  r.used = u.length ? Math.max(...u) : null;
  r.rank = Math.min(r.days == null ? Infinity : r.days, kd);
  const over = r.days != null && r.days < 0 || r.km != null && r.km <= 0;
  r.state = over ? 'over' : r.days != null && r.days <= 15 || r.km != null && r.km <= 500 && (!c.every || r.km <= c.every * .25) ? 'soon' : 'ok';
  const b = [];
  if (r.km != null) b.push(r.km <= 0 ? `${fnum(-r.km)} km over` : `in ${fnum(r.km)} km` + (p && r.km / p < 400 ? `, about ${fdate(Date.now() + r.km / p * DAY)}` : ''));
  if (r.days != null) b.push(r.days < 0 ? `${-r.days} day${r.days === -1 ? '' : 's'} late` : r.days === 0 ? 'today' : r.days < 46 ? `in ${r.days} day${r.days === 1 ? '' : 's'}` : fdate(r.date));
  if (b.length) r.text = b.join(' or ');
  return r;
}
function syncReminders() {
  const list = [];
  for (const v of db.vehicles) for (const c of db.care.filter(c => c.vid === v.id)) {
    const d = due(v, c), t = [];
    if (d.date) t.push([at(d.date) - 7 * DAY, `Due ${fdate(d.date)}`], [at(d.date), 'Due today']);
    else if (d.km > 0) { const p = perDay(v); if (p && d.km / p < 400) t.push([Date.now() + d.km / p * DAY, `Due at about ${fnum(c.km + c.every)} km`]); }
    for (const [ms, text] of t) { const x = new Date(ms); x.setHours(9, 0, 0, 0); if (x > Date.now()) list.push({ at: +x, title: `${c.name}: ${v.name}`, text }); }
  }
  for (const d of db.docs) if (d.expiry) for (const [n, text] of [[30, 'Expires in 30 days'], [7, 'Expires in 7 days'], [0, 'Expires today']]) {
    const x = new Date(at(d.expiry) - n * DAY), v = db.vehicles.find(y => y.id === d.vid); x.setHours(9, 0, 0, 0);
    if (v && x > Date.now()) list.push({ at: +x, title: `${d.kind}: ${v.name}`, text });
  }
  list.sort((a, b) => a.at - b.at);
  N.remind(JSON.stringify(list.slice(0, 40)));
}
function syncNative() {
  const v = car(), s = db.set;
  N.configure(JSON.stringify({
    vid: v ? v.id : '', fuel: v ? ({ hybrid: 'petrol', phev: 'petrol' })[v.fuel] || v.fuel : 'petrol', cc: v && v.cc || 1200, cal: v && v.cal || 1,
    price: v ? lastPrice(v) : 0, coolantMax: s.coolantMax, speedMax: s.speedMax, sound: s.sound, autoTrip: s.autoTrip, voice: s.voice, volume: +s.volume, boost: +s.boost, bubble: s.bubble
  }));
  N.customs(JSON.stringify(db.customs));
  watch();
}
let extraWatch = [];
function watch() {
  const k = new Set(db.tiles.concat(extraWatch));
  [...k].forEach(x => (DERIVED[x] || []).forEach(y => k.add(y)));
  N.watch(JSON.stringify([...k]));
}
const commit = () => { save(); syncNative(); syncReminders(); draw(); };

// ---- shell ---------------------------------------------------------------------------------
let tab = 'live', status = { state: 'off', message: '', supported: [] }, live = {}, activeTrip = null, liveAt = 0;
const TABS = [['live', 'Home'], ['diag', 'Scan'], ['trips', 'Trips'], ['care', 'Care'], ['fuel', 'Fuel']];
const STATE = { off: 'Connect', connecting: 'Connecting', waiting: 'Ignition off', ready: 'Connected', retry: 'Retrying', error: 'Connect' };
const views = {};
function theme() {
  const s = db.set, dark = s.theme === 'dark' || s.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches;
  document.documentElement.className = (dark ? 'dark ' : '') + s.text;
  N.theme(dark);
  document.documentElement.lang = s.lang; words = WORDS[s.lang] || null;
}
function drawTop() {
  const v = car();
  $('#top').innerHTML = `<button class="car" data-a="garage"><span>${esc(v ? v.name : 'GaadiPulse')}</span>${v ? icon('down') : ''}</button>
    <button class="link" data-a="adapter"><i class="lamp ${status.state}"></i>${status.demo && status.state === 'ready' ? 'Demo car' : STATE[status.state]}</button>
    <button class="icb" data-a="settings" aria-label="Settings">${icon('gear')}</button>`;
}
function draw() {
  drawTop();
  const v = car(), lateCount = v ? mine(db.care).filter(c => due(v, c).state === 'over').length + mine(db.docs).filter(d => docState(d) === 'over').length : 0;
  $('#nav').innerHTML = TABS.map(([k, n]) => `<button data-a="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}>${icon(k)}${n}${k === 'care' && lateCount ? `<span class="badge" aria-label="${lateCount} overdue">${lateCount}</span>` : ''}</button>`).join('');
  $('#main').innerHTML = v ? views[tab]() : welcome();
  if (tab === 'live' && v) paint();
  gpsLive();
}
/** GPS speed fills in when there is no adapter, but only while a speed is on screen. */
function gpsLive() { N.gpsLive(!!$('#drive') || !!$('#hud') || !!car() && tab === 'live' && !['off', 'error', 'ready'].includes(status.state)); }
const plate = (text, ev) => { const t = String(text || '').trim() || 'MY GAADI'; return `<div class="plate${ev ? ' ev' : ''}" style="--n:${Math.max(8, t.length)}"><i>IND</i><b>${esc(t.slice(0, 22))}</b></div>`; };
const welcome = () => `<div class="gap2">${plate('')}<h1 style="font-size:2rem;margin-top:2rem">Add your car or bike</h1>
  <p class="soft gap">Its engine size and fuel are used to work out mileage. Everything stays on this phone.</p>
  <div class="gap2"><button class="btn main" style="width:100%" data-a="vehicle">Add vehicle</button></div>
  <div class="gap"><button class="btn" style="width:100%" data-a="importBackup">Restore a backup</button></div></div>`;
let toastT, alertT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 3200); }
function alarm(t) { const e = $('#alert'); e.textContent = t; e.className = 'on'; clearTimeout(alertT); alertT = setTimeout(() => e.className = '', 9000); }

const sheets = [];
/** Full-screen sheet. render() returns {title, body, foot}; call redraw() after a change. */
function sheet(render, onClose) {
  const el = document.createElement('section');
  el.className = 'sheet';
  const s = { el, onClose, redraw() {
    const r = render(s), top = el.children[1] ? el.children[1].scrollTop : 0;
    el.innerHTML = `<header><button class="icb" data-a="back" aria-label="Back">${icon('back')}</button><h2>${esc(r.title)}</h2></header><div>${r.body}</div>${r.foot ? `<footer>${r.foot}</footer>` : ''}`;
    el.children[1].scrollTop = top;
    if (r.after) r.after(el);
  } };
  sheets.push(s); $('#sheets').append(el); s.redraw();
  return s;
}
function closeSheet() { const s = sheets.pop(); if (!s) return; s.el.remove(); if (s.onClose) s.onClose(); }
const closeAll = () => { while (sheets.length) closeSheet(); };
let askBox = null;
function ask(title, text, yes, fn, bad) {
  askBox = document.createElement('div'); askBox.className = 'ask';
  askBox.innerHTML = `<div role="alertdialog" aria-label="${esc(title)}"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn" data-n>Cancel</button><button class="btn ${bad ? 'bad' : 'main'}" data-y>${esc(yes)}</button></div></div>`;
  askBox.onclick = e => { const b = e.target.closest('button'); if (!b && e.target !== askBox) return; const ok = b && b.hasAttribute('data-y'); askBox.remove(); askBox = null; if (ok) fn(); };
  document.body.append(askBox); $('[data-n]', askBox).focus();
}
const F = (label, name, val, o = {}) => `<label class="f"><span>${label}</span>${o.opts
  ? `<select name="${name}">${o.opts.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(val) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`
  : `<input name="${name}" type="${o.type || 'text'}" ${o.type === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} value="${esc(val == null ? '' : val)}" placeholder="${esc(o.ph || '')}" ${o.max ? `max="${o.max}"` : ''} autocomplete="off">`}${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
const CHK = (label, name, on, hint) => `<label class="check"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><input type="checkbox" name="${name}" ${on ? 'checked' : ''}></label>`;
const read = el => { const o = {}; el.querySelectorAll('[name]').forEach(i => o[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim()); return o; };
const stat = (v, u, l) => `<div><div class="num">${v}<i>${u || ''}</i></div><small>${l}</small></div>`;

// ---- live ----------------------------------------------------------------------------------
const meta = k => {
  if (k.startsWith('X:')) { const c = db.customs.find(c => 'X:' + c.id === k); return c ? [c.name, c.unit, +c.min || 0, +c.max || 100, 1] : ['Removed', '', 0, 1, 0]; }
  if (k === 'ECON' && db.set.econ !== 'kml') return ['Economy now', 'L/100 km', 0, 30, 1];
  if ((k === 'ECON' || k === 'FUEL') && car() && car().fuel === 'cng') return k === 'ECON' ? ['Economy now', 'km/kg', 0, 50, 1] : ['Gas flow', 'kg/h', 0, 20, 1];
  return PID[k] || [k, '', 0, 100, 0];
};
const disp = (k, v) => v == null ? null : k === 'ECON' ? econVal(v) : v;
function level(k, v) {
  if (v == null) return '';
  if (k === 'VBAT') return live['0C'] > 1000 ? (v < 12.4 || v > 15.2 ? 'crit' : v < 13.2 ? 'warn' : '') : v < 11.8 ? 'crit' : v < 12.2 ? 'warn' : '';
  const m = PID[k]; if (!m) return '';
  return m[6] != null && v >= m[6] ? 'crit' : m[5] != null && v >= m[5] ? 'warn' : '';
}
const arc = (r, a, b) => { const p = d => { const x = (d - 90) * Math.PI / 180; return (130 + r * Math.cos(x)).toFixed(1) + ' ' + (130 + r * Math.sin(x)).toFixed(1); }; return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`; };
const redline = () => { const v = car(); return v && v.type === 'bike' ? 11 : v && v.fuel === 'diesel' ? 6 : 8; };
function dial() {
  const max = redline(), step = 270 / max; let t = '';
  for (let i = 0; i <= max; i++) {
    const a = (-135 + i * step - 90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    t += `<path class="tick" d="M${130 + 100 * c} ${130 + 100 * s}L${130 + 92 * c} ${130 + 92 * s}"/><text x="${130 + 80 * c}" y="${135 + 80 * s}" font-size="14" text-anchor="middle">${i}</text>`;
  }
  return `<svg id="dial" viewBox="0 0 260 234" role="img" aria-label="Speed and engine speed"><circle class="face" cx="130" cy="130" r="104"/><path class="track" d="${arc(112, -135, 135)}"/><path class="hot" d="${arc(122, 135 - step * 1.2, 135)}"/>
    <path class="fill" id="rpmArc" pathLength="100" stroke-dasharray="0 200" d="${arc(112, -135, 135)}"/>${t}
    <text id="spd" x="130" y="150" font-size="72" text-anchor="middle">–</text><text x="130" y="172" font-size="16" text-anchor="middle" style="fill:var(--soft)">km/h</text>
    <text id="rpmT" x="130" y="218" font-size="19" text-anchor="middle">– rpm</text></svg>`;
}
const tileHtml = k => { const m = meta(k); return `<button class="tile" data-a="tile" data-v="${esc(k)}" data-k="${esc(k)}"><div class="l">${esc(m[0])}</div><div class="n num"><span>–</span><i>${esc(m[1])}</i></div><div class="bar"><b></b></div></button>`; };
/** The three things worth knowing before a drive, each as a dashboard lamp. */
function attention(v) {
  const last = mine(db.scans).slice(-1)[0], codes = last ? [...new Set(last.codes.map(c => c.code))] : [];
  const care = mine(db.care).map(c => [c, due(v, c)]).sort((a, b) => a[1].rank - b[1].rank)[0];
  const doc = mine(db.docs).filter(d => d.expiry).sort((a, b) => a.expiry < b.expiry ? -1 : 1)[0];
  const row = (state, ic, name, text, a, val) => `<button class="item" data-a="${a}" data-v="${val}"><span class="tell ${state}">${icon(ic)}</span><span class="t"><b>${name}</b><small>${esc(text)}</small></span>${icon('go')}</button>`;
  return `<div class="list gap2">${row(!last ? '' : codes.length ? 'soon' : 'ok', 'engine', 'Engine', !last ? 'Not scanned yet' : codes.length ? `${codes.join(', ')}, found ${fdate(last.at)}` : `No trouble codes on ${fdate(last.at)}`, 'tab', 'diag')}
    ${row(care ? care[1].state : '', 'care', 'Service', care ? `${care[0].name} ${care[1].state === 'over' ? 'is due: ' : ''}${care[1].text}` : 'Nothing scheduled yet', 'goCare', 'due')}
    ${row(doc ? docState(doc) : '', 'paper', 'Papers', doc ? `${doc.kind}: ${docText(doc).replace(/^./, c => c.toLowerCase())}` : 'Add RC, insurance and PUC', 'goCare', 'docs')}</div>`;
}
/** Christmas to New Year, and the days around Diwali. */
function festive(day) {
  const d = day || today(), md = d.slice(5);
  return db.set.festive && (md >= '12-20' || md <= '01-02' || [['2027-10-26', '2027-10-31'], ['2028-10-14', '2028-10-19'], ['2029-11-02', '2029-11-07']].some(r => d >= r[0] && d <= r[1]));
}
function home(v) {
  const m = today().slice(0, 7), sum = (l, k) => l.reduce((a, x) => a + (x[k] || 0), 0), t0 = new Date(); t0.setDate(1); t0.setHours(0, 0, 0, 0);
  const spent = sum(fills(v).filter(f => f.date.startsWith(m)), 'amount') + sum(mine(db.log).filter(x => x.date.startsWith(m)), 'cost');
  const type = fillTypes(v)[0], av = avgEcon(v, type), full = [v.brand, v.model, v.trim].filter(Boolean).join(' ');
  return `<div class="home">${festive() ? `<div class="lights" aria-hidden="true">${'<i></i>'.repeat(15)}</div>` : ''}<div style="margin-top:.5rem">${plate(v.plate || v.name, v.fuel === 'ev')}</div>${v.plate ? `<h1>${esc(full || v.name)}</h1>` : ''}<p class="sub" ${v.plate ? '' : 'style="margin-top:.8rem"'}>${fnum(odo(v))} km, ${esc(v.engine && v.fuel !== 'ev' ? v.engine : FUELS[v.fuel])}</p>
    ${status.state === 'error' ? `<p class="note crit gap">${esc(status.message)}</p>` : ''}
    <div class="row gap2"><button class="btn main" data-a="adapterGo">${db.adapter ? 'Connect to car' : 'Choose OBD adapter'}</button><button class="btn" data-a="drive">Drive mode</button></div>
    ${activeTrip ? `<div class="row gap"><span class="small" id="tripLine" style="flex:1">${tripLine()}</span><button class="btn bad" style="flex:none" data-a="trip">End trip</button></div>` : ''}
    <div class="quick">${[['fillNew', 'fuel', v.fuel === 'ev' ? 'Charge' : 'Fuel'], ['logNew', 'care', 'Service'], ['expense', 'coin', 'Expense'], ...(activeTrip ? [] : [['trip', 'start', 'Trip']])].map(x => `<button data-a="${x[0]}">${icon(x[1])}${x[2]}</button>`).join('')}</div>
    ${attention(v)}
    <div class="head"><h2>This month</h2></div><div class="panel stats">${stat(fnum(sum(realTrips(v).filter(t => t.start >= +t0), 'km')), 'km', 'Trips')}${stat(money(Math.round(spent)), '', 'Spent')}${stat(fnum(econVal(av), 1), econUnit(type), 'Average mileage')}</div>
    ${db.adapter ? '' : '<div class="gap"><button class="btn" style="width:100%" data-a="demo">Try the demo car</button></div>'}</div>`;
}
views.live = () => {
  if (status.state === 'off' || status.state === 'error') return home(car());
  return `${status.state !== 'ready' ? `<p class="note" style="margin-bottom:.9rem">${esc(status.message)}</p>` : ''}<div class="cluster"><div>${dial()}
    <div class="row gap"><button class="btn main" data-a="drive">Drive mode</button><button class="btn ${activeTrip ? 'bad' : ''}" data-a="trip" id="tripBtn">${activeTrip ? 'End trip' : 'Start trip'}</button></div>
    <p class="small gap" id="tripLine" style="text-align:center;min-height:1.4em">${tripLine()}</p></div>
    <div><div class="tiles">${db.tiles.map(tileHtml).join('')}</div><div class="row gap"><button class="btn" data-a="editTiles">Choose gauges</button><button class="btn" data-a="timer">Timer</button><button class="btn" data-a="hud">HUD</button></div></div></div>`;
};
const tripLine = () => activeTrip ? `Recording: ${fnum(activeTrip.km, 1)} km, ${dur(activeTrip.movingS + activeTrip.idleS)}${activeTrip.fuel ? `, ${fnum(activeTrip.fuel, 2)} ${activeTrip.unit}` : ''}` : db.set.autoTrip ? 'Trips record by themselves when the engine runs' : '';
const hist = {};
function paint() {
  const sp = live['0D'] != null ? live['0D'] : live.GPS, rpm = live['0C'];
  const s = $('#spd');
  if (s) {
    s.textContent = sp == null ? '–' : Math.round(sp);
    $('#rpmT').textContent = (rpm == null ? '–' : fnum(Math.round(rpm / 10) * 10)) + ' rpm';
    $('#rpmArc').setAttribute('stroke-dasharray', `${rpm == null ? 0 : Math.min(100, rpm / redline() / 10)} 200`);
    $('#rpmArc').style.visibility = rpm > 0 ? 'visible' : 'hidden';
  }
  document.querySelectorAll('.tile').forEach(e => {
    const k = e.dataset.k, m = meta(k), raw = live[k], v = disp(k, raw);
    $('.n span', e).textContent = v == null ? '–' : fnum(v, m[4]);
    $('.bar b', e).style.width = v == null ? 0 : Math.max(0, Math.min(100, (v - m[2]) / (m[3] - m[2]) * 100)) + '%';
    e.className = 'tile ' + level(k, raw);
  });
  if ($('#drive')) paintDrive(sp, rpm);
  const h = $('#hudN'); if (h) { h.textContent = sp == null ? '–' : Math.round(sp); $('#hudR').textContent = rpm == null ? '' : fnum(Math.round(rpm / 50) * 50) + ' rpm'; }
}
function spark(k) {
  const h = (hist[k] || []).map(p => [p[0], disp(k, p[1])]);
  if (h.length < 2) return '<p class="empty">Waiting for data from the car.</p>';
  const m = meta(k), xs = h[0][0], xe = h[h.length - 1][0], ys = h.map(p => p[1]);
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = Math.max((hi - lo) * .15, Math.abs(hi) * .02, .1); lo -= pad; hi += pad;
  const X = t => 44 + (t - xs) / (xe - xs || 1) * 300, Y = v => 150 - (v - lo) / (hi - lo) * 136;
  return `<svg class="chart" viewBox="0 0 350 172"><path d="M44 14V150H346" fill="none" stroke="var(--line)"/><text x="38" y="20" text-anchor="end">${fnum(hi, m[4] || (hi < 10 ? 1 : 0))}</text><text x="38" y="150" text-anchor="end">${fnum(lo, m[4] || (hi < 10 ? 1 : 0))}</text>
    <text x="44" y="167">${Math.round((xe - xs) / 1000)} s ago</text><text x="346" y="167" text-anchor="end">now</text><path d="M${h.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
}
function tileSheet(k) {
  const s = sheet(() => {
    const m = meta(k), h = (hist[k] || []).map(p => disp(k, p[1])), n = v => fnum(v, m[4]);
    return { title: m[0], body: `<div class="num big">${live[k] == null ? '–' : n(disp(k, live[k]))}<i style="font:600 1.3rem B;color:var(--soft)"> ${esc(m[1])}</i></div><div class="panel gap">${spark(k)}</div>
      ${h.length ? `<div class="panel stats gap">${stat(n(Math.min(...h)), '', 'Lowest')}${stat(n(h.reduce((a, b) => a + b, 0) / h.length), '', 'Average')}${stat(n(Math.max(...h)), '', 'Highest')}</div>` : ''}` };
  }, () => clearInterval(t));
  const t = setInterval(() => s.redraw(), 1000);
}
function editTiles() {
  const sup = new Set(status.supported), known = sup.size > 0;
  const has = k => k in DERIVED ? true : sup.has(k);
  sheet(() => ({
    title: 'Choose gauges',
    body: `<p class="small" style="margin-bottom:.8rem">${known ? 'Showing what your car reports.' : 'Connect to the car once to see only what it supports.'}</p><div class="list">${Object.keys(PID).filter(k => k !== '0D' && k !== '0C' && (!known || has(k) || db.tiles.includes(k)))
      .map(k => [k, PID[k][0]]).concat(db.customs.map(c => ['X:' + c.id, c.name])).map(([k, n]) => `<div class="item" style="padding-block:.1rem">${CHK(esc(n), k, db.tiles.includes(k), esc(meta(k)[1]))}</div>`).join('')}</div>
      <div class="gap"><button class="btn" style="width:100%" data-a="customPid">Add a custom sensor</button></div>`,
    after: el => el.onchange = e => { const k = e.target.name; db.tiles = e.target.checked ? db.tiles.concat(k) : db.tiles.filter(x => x !== k); save(); watch(); }
  }), draw);
}
function customPid(c) {
  sheet(() => ({
    title: c ? 'Custom sensor' : 'Add a custom sensor',
    body: `<p class="small" style="margin-bottom:1rem">For values your car maker adds beyond the standard ones. Find the code for your model in an owners' forum. The app only reads.</p>
      ${F('Name', 'name', c && c.name, { ph: 'Gearbox oil temperature' })}<div class="two">${F('Request', 'cmd', c && c.cmd, { ph: '221940', hint: 'Starts with 01, 21 or 22' })}${F('Header (optional)', 'header', c && c.header, { ph: '7E1' })}</div>
      ${F('Formula', 'formula', c ? c.formula : 'A-40', { hint: 'A is the first data byte, B the second. Example: (A*256+B)/10' })}<div class="two">${F('Unit', 'unit', c && c.unit, { ph: '°C' })}<span></span>${F('Lowest', 'min', c ? c.min : 0, { type: 'text' })}${F('Highest', 'max', c ? c.max : 150, { type: 'text' })}</div>
      ${c ? '<button class="btn bad" style="width:100%" data-x="del">Delete sensor</button>' : ''}`,
    foot: '<button class="btn main" style="width:100%" data-x="ok">Save sensor</button>',
    after: el => el.onclick = e => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'del') { db.customs = db.customs.filter(y => y !== c); db.tiles = db.tiles.filter(k => k !== 'X:' + c.id); }
      else {
        const o = read(el); o.cmd = o.cmd.replace(/\s/g, '').toUpperCase(); o.header = o.header.toUpperCase();
        if (!o.name) return toast('Give the sensor a name');
        if (!/^(01|21)[0-9A-F]{2}$|^22[0-9A-F]{4}$/.test(o.cmd)) return toast('The request should look like 015C, 2101 or 221940');
        if (o.header && !/^([0-9A-F]{3}|[0-9A-F]{6})$/.test(o.header)) return toast('The header should be 3 or 6 characters, like 7E1');
        if (!/^[A-Z0-9+\-*/(). ]+$/i.test(o.formula)) return toast('Use only letters, numbers and + - * / ( ) in the formula');
        if (c) Object.assign(c, o); else { o.id = uid(); db.customs.push(o); db.tiles.push('X:' + o.id); }
      }
      closeAll(); commit();
    }
  }));
}
const closeHud = () => { $('#hud').remove(); N.immersive(!!$('#drive')); };
function hud() {
  const d = document.createElement('div'); d.id = 'hud'; d.innerHTML = '<div class="num" id="hudN">–</div><p>km/h</p><p id="hudR"></p>';
  d.onclick = () => { if (!d.classList.contains('flip')) { d.classList.add('flip'); toast('Mirrored for the windscreen. Tap again to close.'); } else closeHud(); };
  document.body.append(d); N.immersive(true); paint(); toast('Tap once to mirror for the windscreen');
}
// ---- drive mode ------------------------------------------------------------------------------
const LIMITS = [0, 30, 40, 50, 60, 80, 100, 120];
let locked = false, song = '';
/** Song and album art, if the user has allowed it. The picture is only fetched when the song changes. */
function nowPlaying() {
  const e = $('#dSong'); if (!e) return;
  const p = JSON.parse(N.nowPlaying() || '{}'); e.hidden = !p.title;
  if (!p.title || song === p.title + p.artist) return;
  song = p.title + p.artist; const art = N.albumArt();
  e.innerHTML = `${/^data:image\/jpeg;base64,[\w+/=]+$/.test(art) ? `<img src="${art}" alt="">` : ''}<div data-raw><b>${esc(p.title)}</b><span>${esc(p.artist)}</span></div>`;
}
setInterval(nowPlaying, 2000);
const icons = {};
const appIcon = p => icons[p] || (icons[p] = N.appIcon(p));
function drive() {
  let d = $('#drive'); if (!d) { d = document.createElement('div'); d.id = 'drive'; document.body.append(d); }
  const v = db.drive, big = (a, val, ic, name) => `<button class="dbtn" data-a="${a}" data-v="${esc(val)}">${ic}<span>${esc(name)}</span></button>`;
  const go = [big('assistant', '', icon('spark'), 'Assistant'), big('traffic', '', icon('traffic'), 'Traffic')].concat(v.places.map((p, i) => big('goTo', i, icon('nav'), p.name)), v.contacts.map((c, i) => big('callTo', i, icon('call'), c.name)),
    v.apps.map(a => big('openApp', a.pkg, /^data:image\/png;base64,[\w+/=]+$/.test(appIcon(a.pkg)) ? `<img src="${appIcon(a.pkg)}" alt="">` : icon('go'), a.name)), [big('openApp', 'com.google.android.youtube', icon('video'), 'YouTube'), big('sound', '', icon('sound'), 'Sound')]);
  const media = [['prev', 'Previous track'], ['play', 'Play or pause'], ['next', 'Next track']];
  d.innerHTML = `<div class="dleft"><div class="dtop"><b class="num" id="dClock"></b><span id="dHead"></span></div><div class="dspeed"><div class="num" id="dSpd">–</div><p>km/h</p></div>
      <button class="dlimit" data-a="limit" id="dLimit"></button><p id="dInfo"></p></div>
    <div class="dright"><div id="dSong" class="dsong" hidden></div><div class="dmusic">${media.map(x => `<button data-a="media" data-v="${x[0]}" aria-label="${x[1]}">${icon(x[0])}</button>`).join('')}<button data-a="vol" data-v="-1" aria-label="Volume down">${icon('minus')}</button><button data-a="vol" data-v="1" aria-label="Volume up">${icon('plus')}</button></div>
      <div class="dgrid">${go.join('')}${v.places.length + v.contacts.length + v.apps.length ? '' : '<p class="soft">Tap Edit to add places, people and apps for one-tap access. Do this while parked.</p>'}</div>
      <div class="dfoot"><button class="btn bad" data-a="sos">SOS</button>${locked ? '<button class="btn" id="dUnlock">Hold to unlock</button>' : '<button class="btn" data-a="driveLock">Lock</button><button class="btn" data-a="driveEdit">Edit</button><button class="btn" data-a="driveClose">Close</button>'}</div></div>`;
  const u = $('#dUnlock'); if (u) { let h; const stop = () => { clearTimeout(h); u.classList.remove('hold'); }; u.onpointerdown = () => { u.classList.add('hold'); h = setTimeout(() => { locked = false; drive(); }, 900); }; u.onpointerup = u.onpointerleave = u.onpointercancel = stop; u.oncontextmenu = e => e.preventDefault(); }
  song = ''; nowPlaying();
  N.immersive(true); awake(); gpsLive(); paint();
}
/** Video apps open only when the vehicle is standing still. */
const VIDEO = /^(com\.google\.android\.youtube|com\.netflix\.mediaclient|in\.startv\.hotstar|com\.amazon\.avod\.thirdpartyclient|com\.sonyliv|com\.graymatrix\.did|com\.jio\.media\.ondemand|com\.instagram\.android|com\.facebook\.katana|com\.mxtech\.videoplayer\.ad|org\.videolan\.vlc)$/;
function launch(p) {
  if (!VIDEO.test(p)) return N.launchApp(p);
  const sp = live['0D'] != null ? live['0D'] : live.GPS;
  if (sp > 1) return toast('Video opens only when you are parked');
  if (sp != null) return N.launchApp(p);
  ask('Are you parked?', 'Your speed is not known right now. Video is only for when the vehicle is standing still.', 'Yes, parked', () => N.launchApp(p));
}
function closeDrive() { const d = $('#drive'); if (!d) return; locked = false; d.remove(); N.immersive(false); awake(); gpsLive(); }
function paintDrive(sp, rpm) {
  const lim = db.set.speedMax, over = lim > 0 && sp > lim, cool = live['05'], bits = [];
  $('#dSpd').textContent = sp == null ? '–' : Math.round(sp);
  $('#drive').classList.toggle('over', over);
  $('#dClock').textContent = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  $('#dHead').textContent = live.HEAD == null ? '' : ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'][Math.round(live.HEAD / 45) % 8];
  $('#dLimit').textContent = lim ? `${over ? 'Over limit: ' : 'Limit '}${lim}` : 'Set speed limit';
  if (status.demo && status.state === 'ready') bits.push('<b class="amber">Demo, not your car</b>');
  if (rpm != null) bits.push(`${fnum(Math.round(rpm / 50) * 50)} rpm`);
  if (cool != null) bits.push(`<span class="${{ crit: 'red', warn: 'amber' }[level('05', cool)] || ''}">${Math.round(cool)} °C</span>`);
  if (live.VBAT != null) bits.push(`${fnum(live.VBAT, 1)} V`);
  if (activeTrip) bits.push(`${fnum(activeTrip.km, 1)} km trip`);
  if (sp == null) bits.push(N.hasPerm('loc') ? 'Waiting for GPS' : 'Allow location to see speed');
  $('#dInfo').innerHTML = bits.join(' &nbsp; ');
}
setInterval(() => { if (liveAt && Date.now() - liveAt > 6000 && status.state !== 'ready') { live = {}; liveAt = 0; } if ($('#drive')) paint(); }, 2000);
function driveEdit() {
  const v = db.drive; let all = null;
  const rows = (k, sub) => v[k].length ? `<div class="list">${v[k].map((p, i) => `<div class="item"><span class="t"><b>${esc(p.name)}</b><small>${esc(p[sub])}</small></span><button class="icb" data-del="${k}" data-i="${i}" aria-label="Remove ${esc(p.name)}">${icon('close')}</button></div>`).join('')}</div>` : '';
  const s = sheet(() => ({
    title: 'Set up Drive mode',
    body: `<div class="head" style="margin-top:0"><h2>Places</h2></div>${rows('places', 'address')}<div class="two gap">${F('Name', 'pn', '', { ph: 'Home' })}${F('Address or place', 'pa', '', { ph: 'Kandivali West, Mumbai' })}</div><button class="btn" style="width:100%" data-x="place">Add place</button>
      <div class="head"><h2>People</h2></div>${rows('contacts', 'phone')}<div class="two gap">${F('Name', 'cn', '')}${F('Phone', 'cp', '', { type: 'tel' })}</div><button class="btn" style="width:100%" data-x="contact">Add person</button>
      <div class="head"><h2>SOS contact</h2></div><div class="two">${F('Name', 'sosName', v.sosName)}${F('Phone', 'sosPhone', v.sosPhone, { type: 'tel' })}</div><p class="small">SOS prepares a message with your location. You press send yourself, so it is no replacement for calling 112.</p>
      <div class="head"><h2>Apps</h2></div>${all ? `<div class="list">${all.map(a => `<div class="item" style="padding-block:.1rem">${CHK(esc(a.name), 'app:' + esc(a.pkg), v.apps.some(x => x.pkg === a.pkg))}</div>`).join('')}</div>` : `<p class="small" style="margin-bottom:.6rem">${v.apps.length ? esc(v.apps.map(a => a.name).join(', ')) : 'Maps, music, or anything you use in the car.'}</p><button class="btn" style="width:100%" data-x="apps">Choose apps</button>`}
      <div class="head"><h2>Music</h2></div>${N.canSeeMusic() ? '<p class="small green">Song and album art are on.</p>' : '<p class="small" style="margin-bottom:.6rem">To show the song and album art, Android asks you to give GaadiPulse notification access. The app uses it only for the music player and does not read your notifications. If the switch is greyed out, open App info for GaadiPulse, tap the menu, and choose Allow restricted settings.</p><button class="btn" style="width:100%" data-x="music">Show song and album art</button>'}
      <div class="head"><h2>Head unit or car tablet</h2></div>${CHK('Show my speed over Maps', 'bubble', db.set.bubble && N.canOverlay(), 'A small floating speed while another app is open. Android asks you to allow display over other apps.')}${CHK('Open Drive mode at start', 'driveStart', db.set.driveStart)}${CHK('Use as home screen', 'home', N.isHome(), 'For a tablet that stays in the car. Android then asks you to confirm.')}`,
    after: el => {
      const keep = () => { const o = read(el); v.sosName = o.sosName; v.sosPhone = o.sosPhone; save(); };
      el.onchange = e => {
        const n = e.target.name, on = e.target.checked;
        if (n.startsWith('app:')) {
          const p = n.slice(4), a = all.find(x => x.pkg === p);
          if (on && v.apps.length >= 8) { e.target.checked = false; return toast('Up to 8 apps'); }
          v.apps = v.apps.filter(x => x.pkg !== p); if (on) v.apps.push(a);
        }
        if (n === 'driveStart') db.set.driveStart = on;
        if (n === 'bubble') { db.set.bubble = on; if (on && !N.canOverlay()) N.askOverlay(); syncNative(); }
        if (n === 'home') N.setHome(on);
        keep();
      };
      el.onclick = e => {
        const x = e.target.closest('[data-x]'), r = e.target.closest('[data-del]'), o = read(el);
        if (r) { v[r.dataset.del].splice(+r.dataset.i, 1); keep(); return s.redraw(); }
        if (!x) return;
        const k = x.dataset.x;
        if (k === 'place') { if (!o.pn || !o.pa) return toast('Enter a name and an address'); v.places.push({ name: o.pn, address: o.pa }); }
        if (k === 'contact') { if (!o.cn || !/^\+?[\d ()-]{3,20}$/.test(o.cp)) return toast('Enter a name and a phone number'); v.contacts.push({ name: o.cn, phone: o.cp }); }
        if (k === 'music') return N.askMusic();
        if (k === 'apps') all = JSON.parse(N.apps() || '[]').sort((a, b) => a.name.localeCompare(b.name));
        keep(); s.redraw();
      };
    }
  }), () => { if ($('#drive')) drive(); });
}
function sos() {
  const v = db.drive, who = esc(v.sosName || v.sosPhone);
  sheet(() => {
    const f = JSON.parse(N.fix() || '{}'), here = f.lat != null;
    return {
      title: 'Emergency',
      body: `<button class="btn sosb" data-x="112">Call 112</button>${v.sosPhone ? `<button class="btn sosb" data-x="call">Call ${who}</button><button class="btn sosb" data-x="sms">Message ${who} my location</button>` : '<p class="soft gap">Add an SOS contact under Edit to message them your location.</p>'}
        <p class="gap2" style="font-size:1.15rem">${here ? `You are at<br><b class="num" style="font-size:1.7rem">${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}</b>` : 'Location is not available yet.'}</p><p class="small gap">Your phone opens the call or message ready to go. You press call or send.</p>`,
      after: el => el.onclick = e => {
        const b = e.target.closest('[data-x]'); if (!b) return; const k = b.dataset.x;
        if (k === '112') N.dial('112');
        if (k === 'call') N.dial(v.sosPhone);
        if (k === 'sms') N.sms(v.sosPhone, 'I need help.' + (here ? ` My location: https://maps.google.com/?q=${f.lat.toFixed(6)},${f.lon.toFixed(6)}` : '') + (car().plate ? ` Vehicle: ${car().plate}` : ''));
      }
    };
  });
}
// 0-100 timer: interpolates between speed samples, since OBD speed only moves in 1 km/h steps.
let run = null;
function timer() {
  run = { target: 60, state: 'arm', best: {} };
  N.speedOnly(true);
  run.sheet = sheet(() => ({
    title: 'Acceleration timer',
    body: `<div class="seg">${[[60, '0–60 km/h'], [100, '0–100 km/h']].map(([v, l]) => `<button data-t="${v}" aria-pressed="${run.target === v}">${l}</button>`).join('')}</div><div style="text-align:center"><div class="num big" id="rt">0.0</div><p class="soft">seconds</p><p class="gap2 num" style="font-size:2.2rem"><span id="rs">–</span> km/h</p><p id="rm" class="gap"></p></div>
      <p class="note gap2">Use only on a closed road or track, with a passenger holding the phone. Accurate to about 0.3 s.</p>`,
    after: el => { el.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { run.target = +b.dataset.t; run.state = 'arm'; run.sheet.redraw(); } }; timerTick(); }
  }), () => { run = null; N.speedOnly(false); });
}
function timerSample(t, v) {
  if (!run || v == null) return;
  const p = run.last; run.last = [t, v];
  if (v < 1) { run.state = 'ready'; run.zero = t; return timerTick(); }
  if (run.state === 'ready') { run.state = 'go'; run.start = p && p[1] < 1 ? (p[0] + t) / 2 : t; }
  if (run.state === 'go' && v >= run.target && p) { const x = p[0] + (run.target - p[1]) / (v - p[1] || 1) * (t - p[0]); run.time = (x - run.start) / 1000; run.state = 'done'; }
  timerTick();
}
function timerTick() {
  const e = $('#rt'); if (!e || !run) return;
  const v = run.last ? run.last[1] : null;
  $('#rs').textContent = v == null ? '–' : Math.round(v);
  e.textContent = run.state === 'done' ? run.time.toFixed(1) : run.state === 'go' ? ((run.last[0] - run.start) / 1000).toFixed(1) : '0.0';
  $('#rm').textContent = v == null ? 'Connect to the car first' : { arm: 'Come to a complete stop', ready: 'Ready. Go when it is clear.', go: '', done: 'Done. Stop fully to run again.' }[run.state];
}

// ---- scan ----------------------------------------------------------------------------------
const waits = {};
function call(kind, arg) {
  return new Promise((ok, no) => {
    const id = uid(); waits[id] = [ok, no]; N.request(id, kind, arg || '');
    setTimeout(() => { if (waits[id]) { delete waits[id]; no(new Error('The car took too long to answer')); } }, 45000);
  });
}
let scan = null, busy = '';
views.diag = () => {
  const old = mine(db.scans).slice().reverse(), r = scan, ok = status.state === 'ready';
  let h = `<button class="btn main" style="width:100%;margin-top:.3rem" data-a="scan" ${busy ? 'disabled' : ''}>${busy || (r ? 'Scan again' : 'Scan for trouble codes')}</button>`;
  if (!ok) h += `<p class="small gap" style="text-align:center">${status.state === 'waiting' ? 'Switch the ignition on to scan.' : 'Connect the adapter to scan.'}</p>`;
  if (r) {
    const m = r.monitors, notReady = m.list.filter(x => !x.ready).length;
    h += `<div class="panel gap2"><h2 class="${m.mil ? 'amber' : r.codes.length ? '' : 'green'}">${m.mil ? 'Engine lamp is on' : r.codes.length ? 'Engine lamp is off, but codes are stored' : 'No trouble codes'}</h2><p class="small" style="margin-top:.3rem">Scanned ${ftime(r.at)}${r.demo ? ' on the demo car' : ''}</p></div>`;
    h += codeList(r.codes);
    if (r.freeze && r.freeze.code) h += `<div class="head"><h2>When ${esc(r.freeze.code)} was set</h2></div><div class="panel stats">${Object.entries(r.freeze.values).map(([k, v]) => stat(fnum(v, meta(k)[4]), meta(k)[1], esc(meta(k)[0]))).join('')}</div>`;
    h += `<div class="head"><h2>Emission self-tests</h2></div><p class="small" style="margin:-.3rem auto .6rem">${notReady ? `${notReady} not finished. The car completes them over a few days of normal driving.` : 'All finished.'}</p><div class="list">${m.list.map(x => `<div class="item" style="min-height:2.9rem;padding-block:.5rem"><span class="t">${esc(x.name)}</span><span class="v ${x.ready ? 'green' : 'amber'}">${x.ready ? 'Ready' : 'Not finished'}</span></div>`).join('')}</div>`;
    if (r.codes.length) h += `<div class="gap2"><button class="btn" style="width:100%" data-a="askAi">Ask an AI app about these codes</button></div>`;
    if (r.codes.length || m.mil) h += `<div class="gap"><button class="btn bad" style="width:100%" data-a="clear" ${busy ? 'disabled' : ''}>Clear trouble codes</button></div>`;
  }
  h += `<div class="head"><h2>More</h2></div><div class="list"><button class="item" data-a="info"><span class="t"><b>Vehicle and adapter details</b><small>VIN, protocol, battery voltage</small></span>${icon('go')}</button>
    <button class="item" data-a="lookup"><span class="t"><b>Look up a code</b><small>Works without the adapter</small></span>${icon('go')}</button>
    <button class="item" data-a="terminal"><span class="t"><b>Adapter terminal</b><small>Send read-only commands</small></span>${icon('go')}</button></div>`;
  if (old.length) h += `<div class="head"><h2>Past scans</h2></div><div class="list">${old.slice(0, 20).map(s => `<div class="item"><span class="t"><b>${s.cleared ? 'Codes cleared' : s.codes.length ? esc([...new Set(s.codes.map(c => c.code))].join(', ')) : 'No codes'}</b><small>${fdate(s.at)}, ${fnum(s.km)} km</small></span></div>`).join('')}</div>`;
  return h;
};
/** Hands the scan to Gemini, or any app the user picks. The VIN and number plate are left out. */
function askAi() {
  const v = car(), r = scan, name = [v.year, v.brand, v.model, v.engine].filter(Boolean).join(' ') || FUELS[v.fuel] + ' vehicle';
  const ff = r.freeze && r.freeze.code ? ` When ${r.freeze.code} was stored: ` + Object.entries(r.freeze.values).map(([k, x]) => `${meta(k)[0].toLowerCase()} ${fnum(x, meta(k)[4])} ${meta(k)[1]}`).join(', ') + '.' : '';
  N.shareText(`My ${name}${r.demo ? ' (demo data)' : ''} has done ${fnum(odo(v))} km and an OBD scan shows: ` + r.codes.map(c => `${c.code} (${c.kind}, ${dtcText(c.code)})`).join('; ') + `.${ff} What are the likely causes in India, in which order should I check them, is it safe to keep driving, and what should a repair roughly cost?`);
}
const codeList = l => l.length ? `<div class="list gap">${l.map(c => { const a = dtcAdvice(c.code); return `<div class="item" style="align-items:flex-start"><span class="t"><span class="code">${esc(c.code)}</span> <span class="small">${{ stored: 'Confirmed', pending: 'Pending, not confirmed yet', permanent: 'Permanent, clears itself once fixed' }[c.kind] || ''}${ECU[c.ecu] ? ', ' + ECU[c.ecu].toLowerCase() : ''}</span><b style="margin:.4rem 0 .5rem">${esc(dtcText(c.code))}</b><p class="note ${a[0]} small">${esc(a[1])}</p></span></div>`; }).join('')}</div>` : '';
async function doScan() {
  if (status.state !== 'ready') { if (status.state === 'waiting') return toast('Switch the ignition on first'); return adapterSheet(); }
  busy = 'Scanning'; draw();
  try {
    const r = await call('codes');
    r.freeze = r.codes.some(c => c.kind === 'stored') ? await call('freeze').catch(() => null) : null;
    r.at = Date.now(); r.demo = status.demo; scan = r;
    if (!r.demo) { db.scans.push({ vid: car().id, at: r.at, km: odo(car()), codes: r.codes }); db.scans = db.scans.slice(-200); save(); }
  } catch (e) { toast(e.message); }
  busy = ''; draw();
}
function doClear() {
  ask('Clear trouble codes?', 'This turns the engine lamp off and erases the stored codes, freeze frame and emission self-tests. It does not fix the fault. Ignition on, engine off.', 'Clear codes', async () => {
    busy = 'Clearing'; draw();
    try {
      await call('clear');
      if (!status.demo) { db.scans.push({ vid: car().id, at: Date.now(), km: odo(car()), codes: [], cleared: true }); save(); }
      busy = ''; toast('Codes cleared'); await doScan();
    } catch (e) { toast(e.message); busy = ''; draw(); }
  }, true);
}
function infoSheet() {
  let d = null, err = '';
  const s = sheet(() => ({ title: 'Vehicle and adapter', body: err ? `<p class="empty">${esc(err)}</p>` : !d ? '<p class="empty">Reading from the car</p>' : `<div class="list">${[['VIN', d.vin], ['Protocol', d.protocol], ['Adapter', d.adapter], ['Battery', d.voltage && d.voltage + ' V'], ['Engine unit', d.ecu], ['Calibration', d.calibration], ['Live values supported', status.supported.length]].filter(x => x[1]).map(x => `<div class="item"><span class="t"><small>${x[0]}</small><b>${esc(x[1])}</b></span></div>`).join('')}</div>${d.vin && !status.demo && car().vin !== d.vin ? '<div class="gap"><button class="btn" style="width:100%" data-a="saveVin">Save VIN to this vehicle</button></div>' : ''}` }));
  s.vin = () => { car().vin = d.vin; save(); toast('VIN saved'); s.redraw(); };
  call('info').then(r => d = r, e => err = e.message).then(() => s.el.isConnected && s.redraw());
}
function lookup() {
  let q = '';
  sheet(() => ({ title: 'Look up a code', body: `${F('Trouble code', 'q', q, { ph: 'P0420' })}<div id="lk"></div>`, after: el => { const i = $('input', el); i.focus(); i.oninput = () => { q = i.value.trim().toUpperCase(); $('#lk', el).innerHTML = /^[PCBU][0-3][0-9A-F]{3}$/.test(q) ? codeList([{ code: q }]) : ''; }; } }));
}
function terminal() {
  let log = '';
  sheet(() => ({
    title: 'Adapter terminal', body: `<p class="small">Try ATRV for voltage, 0100 for supported values, or 0902 for the VIN. Commands that change the car are blocked.</p><pre class="panel gap" style="min-height:14rem">${esc(log) || ' '}</pre>`,
    foot: `<form class="row"><label class="f" style="flex:1;margin:0"><input name="c" aria-label="Command" placeholder="010C" autocapitalize="characters" autocomplete="off"></label><button class="btn main" style="flex:none">Send</button></form>`,
    after: el => $('form', el).onsubmit = async e => {
      e.preventDefault(); const i = $('[name=c]', el), c = i.value.trim().toUpperCase(); if (!c) return; i.value = '';
      let r; try { r = (await call('raw', c)).text; } catch (x) { r = x.message; }
      log = `> ${c}\n${r}\n\n` + log; $('pre', el).textContent = log;
    }
  }));
}

// ---- trips ---------------------------------------------------------------------------------
views.trips = () => {
  const all = myTrips().slice().sort((a, b) => b.start - a.start), real = all.filter(t => !t.demo);
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const mon = real.filter(t => t.start >= +m0), sum = (l, k) => l.reduce((s, t) => s + (t[k] || 0), 0), park = real.find(t => t.endLat != null);
  let h = `<div class="panel stats">${stat(fnum(sum(mon, 'km')), 'km', 'This month')}${stat(mon.length, '', mon.length === 1 ? 'Trip' : 'Trips')}${stat(money(sum(mon, 'cost')), '', 'Fuel cost, est.')}</div>
    <div class="row gap"><button class="btn ${activeTrip ? 'bad' : 'main'}" data-a="trip">${activeTrip ? 'End trip' : 'Start trip'}</button>${park ? '<button class="btn" data-a="park">Find my car</button>' : ''}</div>`;
  if (activeTrip) h += `<p class="gap" id="tripLine" style="text-align:center">${tripLine()}</p>`;
  if (!all.length) return h + `<p class="empty gap">Trips appear here after you drive. Without an adapter, tap Start trip and the phone's GPS records the drive.</p>`;
  let last = '';
  for (const t of all.slice(0, 300)) {
    const k = new Date(t.start).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    if (k !== last) { h += `${last ? '</div>' : ''}<div class="head"><h2>${k}</h2>${last ? '' : '<button data-a="exportTrips">Export CSV</button>'}</div><div class="list">`; last = k; }
    h += `<button class="item" data-a="tripOpen" data-v="${t.id}"><span class="t"><b>${new Date(t.start).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}, ${ftime(t.start)}</b><small>${t.demo ? 'Demo, ' : ''}${t.business ? 'Business, ' : ''}${dur((t.end - t.start) / 1000)}${t.fuel ? `, ${fnum(econVal(t.km / t.fuel), 1)} ${tripUnit(t)}` : ''}</small></span><span class="v num" style="font-size:1.3rem">${fnum(t.km, 1)} km</span></button>`;
  }
  return h + '</div>';
};
const tripUnit = t => db.set.econ === 'kml' ? 'km/' + (t.unit || 'L') : (t.unit || 'L') + '/100 km';
const speedColor = s => s < 20 ? 'var(--red)' : s < 45 ? 'var(--ambar)' : s < 80 ? 'var(--green)' : 'var(--blue)';
function route(pts) {
  const g = pts.filter(p => p.length > 3); if (g.length < 3) return '';
  const k = Math.cos(g[0][2] * Math.PI / 180), xs = g.map(p => p[3] * k), ys = g.map(p => -p[2]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, s = Math.min(320 / (w || 1e-9), 210 / (h || 1e-9));
  const P = i => [15 + (320 - w * s) / 2 + (xs[i] - x0) * s, 15 + (210 - h * s) / 2 + (ys[i] - y0) * s].map(n => n.toFixed(1));
  let o = ''; for (let i = 1; i < g.length; i++) if (g[i][0] - g[i - 1][0] < 60) o += `<path d="M${P(i - 1)}L${P(i)}" stroke="${speedColor(g[i][1])}"/>`;
  const a = P(0), b = P(g.length - 1);
  return `<svg class="chart" viewBox="0 0 350 240" role="img" aria-label="Route"><g stroke-width="4" stroke-linecap="round" fill="none">${o}</g><circle cx="${a[0]}" cy="${a[1]}" r="6" fill="var(--panel)" stroke="var(--ink)" stroke-width="3"/><circle cx="${b[0]}" cy="${b[1]}" r="7" fill="var(--ink)"/></svg>
    <p class="small wrap" style="gap:.2rem 1rem">${[['var(--red)', 'under 20'], ['var(--ambar)', '20–45'], ['var(--green)', '45–80'], ['var(--blue)', 'over 80 km/h']].map(x => `<span><i class="lamp" style="display:inline-block;background:${x[0]}"></i> ${x[1]}</span>`).join('')}</p>`;
}
function speedChart(pts) {
  if (pts.length < 3) return '';
  const T = pts[pts.length - 1][0] || 1, M = Math.max(40, Math.ceil(Math.max(...pts.map(p => p[1])) / 20) * 20), X = t => 30 + t / T * 316, Y = v => 130 - v / M * 116;
  return `<svg class="chart" viewBox="0 0 350 152" role="img" aria-label="Speed over the trip">${[0, M / 2, M].map(v => `<path d="M30 ${Y(v)}H346" stroke="var(--line)"/><text x="25" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<path d="M${pts.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--blue)" stroke-width="2" stroke-linejoin="round"/><text x="30" y="148">0</text><text x="346" y="148" text-anchor="end">${dur(T)}</text></svg>`;
}
function tripSheet(id) {
  const t = trips.find(x => x.id === id); if (!t) return;
  let pts = []; try { pts = JSON.parse(N.load('trip_' + id) || '[]'); } catch (e) { /* summary still shows */ }
  sheet(() => ({
    title: `${fdate(t.start)}, ${ftime(t.start)}`,
    body: `${route(pts) ? `<div class="panel">${route(pts)}</div>` : ''}<div class="panel stats gap">${stat(fnum(t.km, 1), 'km', 'Distance')}${stat(dur((t.end - t.start) / 1000), '', 'Total time')}${stat(t.movingS ? fnum(t.km / t.movingS * 3600) : '–', 'km/h', 'Moving average')}${stat(fnum(t.max), 'km/h', 'Top speed')}
      ${t.fuel ? stat(fnum(econVal(t.km / t.fuel), 1), tripUnit(t), 'Economy, est.') + stat(fnum(t.fuel, 2), t.unit, 'Fuel, est.') : ''}${t.cost ? stat(money(t.cost), '', 'Cost, est.') : ''}${stat(dur(t.idleS), '', 'Idling')}${t.maxCoolant ? stat(t.maxCoolant, '°C', 'Hottest coolant') : ''}${stat(t.hardBrake, '', 'Hard braking')}${stat(t.hardAccel, '', 'Hard acceleration')}</div>
      ${speedChart(pts) ? `<div class="head"><h2>Speed, km/h</h2></div><div class="panel">${speedChart(pts)}</div>` : ''}
      <div class="panel gap" style="padding-block:.3rem">${CHK('Business trip', 'b', t.business)}</div>
      <div class="row gap">${t.endLat != null ? '<button class="btn" data-x="map">Open end point in Maps</button>' : ''}<button class="btn bad" data-x="del">Delete trip</button></div>`,
    after: el => {
      $('[name=b]', el).onchange = e => { t.business = e.target.checked; N.saveTrips(JSON.stringify(trips)); };
      el.onclick = e => {
        const x = e.target.closest('[data-x]'); if (!x) return;
        if (x.dataset.x === 'map') N.openMap(String(t.endLat), String(t.endLon), 'Trip end');
        else ask('Delete this trip?', `${fnum(t.km, 1)} km on ${fdate(t.start)}. This also takes it off the odometer estimate.`, 'Delete trip', () => { N.deleteTrip(id); trips = JSON.parse(N.trips()); closeSheet(); commit(); }, true);
      };
    }
  }), draw);
}

// ---- care ----------------------------------------------------------------------------------
let careTab = 'due';
const fits = (v, w) => !(/c/.test(w) && v.type !== 'car' || /b/.test(w) && v.type !== 'bike') && (!/[pdge]/.test(w) || { petrol: /p/, diesel: /d/, cng: /[pg]/, lpg: /[pg]/, hybrid: /[pe]/, phev: /[pe]/, ev: /e/ }[v.fuel].test(w));
const catalog = v => CATALOG.filter(c => fits(v, c[4]));
views.care = () => {
  const v = car(), items = mine(db.care).map(c => [c, due(v, c)]).sort((a, b) => a[1].rank - b[1].rank);
  let h = `<div class="seg" style="margin-top:.2rem">${[['due', 'Schedule'], ['log', 'Costs'], ['docs', 'Papers']].map(([k, n]) => `<button data-a="careTab" data-v="${k}" aria-pressed="${careTab === k}">${n}</button>`).join('')}</div>`;
  if (careTab === 'docs') return h + papersView();
  if (careTab === 'log') {
    const l = mine(db.log).slice().sort((a, b) => a.date < b.date ? 1 : -1);
    h += `<div class="row"><button class="btn main" data-a="logNew">Add service</button><button class="btn" data-a="expense">Add expense</button></div>${runningHtml(v)}${l.length ? '<div class="gap"><button class="btn" style="width:100%" data-a="report">Service report / PDF</button></div>' : ''}`;
    return h + (l.length ? `<div class="list gap">${l.map(x => `<button class="item" data-a="logEdit" data-v="${x.id}"><span class="t"><b>${esc(x.name)}</b><small>${WORK.includes(catOf(x)) ? '' : esc(catOf(x)) + ', '}${fdate(x.date)}${x.km ? `, ${fnum(x.km)} km` : ''}${x.shop ? ', ' + esc(x.shop) : ''}</small></span><span class="v">${x.cost ? money(x.cost) : ''}</span></button>`).join('')}</div>` : '<p class="empty gap">Service, tolls, parking and fines are added up here with fuel, so you see what the vehicle really costs.</p>');
  }
  h += `<div class="row"><button class="btn main" data-a="careAdd">Add item</button><button class="btn" data-a="kits">Add a set</button></div>`;
  if (!items.length) return h + '<p class="empty gap">Add oil changes, insurance, PUC and anything else you want to be reminded about.</p>';
  for (const [st, name] of [['over', 'Overdue'], ['soon', 'Coming up'], ['ok', 'Later']]) {
    const l = items.filter(x => x[1].state === st); if (!l.length) continue;
    h += `<div class="head"><h2 class="${{ over: 'red', soon: 'amber', ok: '' }[st]}">${name}</h2></div><div class="list">${l.map(([c, d]) => `<div class="item"><button class="t" data-a="careEdit" data-v="${c.id}"><b>${esc(c.name)}</b><small>${esc(d.text)}</small>${d.used == null ? '' : `<span class="used ${d.state}"><u style="width:${Math.round(Math.min(1, Math.max(.02, d.used)) * 100)}%"></u></span>`}</button><button class="btn" style="min-height:2.75rem" data-a="done" data-v="${c.id}">Done</button></div>`).join('')}</div>`;
  }
  return h;
};
function careForm(c, preset) {
  const v = car(), n = !c, x = c || Object.assign({ name: '', every: 0, months: 0, km: odo(v), date: today() }, preset);
  sheet(() => ({
    title: n ? 'Add item' : x.name,
    body: `${n && !preset ? `<div class="head" style="margin-top:0"><h3>Common items</h3></div><div class="wrap" style="margin-bottom:1.3rem">${catalog(v).map((k, i) => `<button class="btn" style="min-height:2.75rem" data-c="${i}">${esc(k[0])}</button>`).join('')}</div>` : ''}
      ${F('Item', 'name', x.name)}<div class="two">${F('Repeat every (km)', 'every', x.every || '', { type: 'number', ph: 'Not by km' })}${F('Repeat every (months)', 'months', x.months || '', { type: 'number', ph: 'Not by date' })}${F('Last done at (km)', 'km', x.km, { type: 'number' })}${F('Last done on', 'date', x.date, { type: 'date', max: today() })}</div>
      ${F('Or a fixed due date', 'dueDate', x.dueDate, { type: 'date', hint: 'Best for insurance, PUC and road tax. After you mark it done, the monthly repeat takes over.' })}
      <p class="small">Typical intervals are filled in for you. Your owner's manual is the authority.</p>${n ? '' : '<button class="btn bad gap" style="width:100%" data-x="del">Delete item</button>'}`,
    foot: '<button class="btn main" style="width:100%" data-x="ok">Save item</button>',
    after: el => el.onclick = e => {
      const k = e.target.closest('[data-c]'), b = e.target.closest('[data-x]');
      if (k) { const p = catalog(v)[k.dataset.c]; $('[name=name]', el).value = p[0]; $('[name=every]', el).value = p[2] || ''; $('[name=months]', el).value = p[3] || ''; $('[name=name]', el).scrollIntoView({ block: 'center' }); }
      if (!b) return;
      if (b.dataset.x === 'del') return ask('Delete this item?', `${x.name} will no longer be tracked. Its history stays.`, 'Delete item', () => { db.care = db.care.filter(y => y !== c); closeSheet(); commit(); }, true);
      const o = read(el);
      if (!o.name) return toast('Give the item a name');
      const y = { name: o.name, every: num(o.every) || 0, months: Math.round(num(o.months) || 0), km: num(o.km) || 0, date: o.date || today(), dueDate: o.dueDate || '' };
      if (!y.every && !y.months && !y.dueDate) return toast('Set a distance, months or a due date');
      if (n) db.care.push(Object.assign({ id: uid(), vid: v.id }, y)); else Object.assign(c, y);
      closeSheet(); commit(); wantNotif();
    }
  }));
}
function kitSheet() {
  const v = car(), cat = catalog(v);
  sheet(() => ({
    title: 'Add a set', body: `<p class="small" style="margin-bottom:.8rem">Items start from today at ${fnum(odo(v))} km. Open an item later to set when it was really last done.</p><div class="list">${KITS.map(([n, l], i) => [n, l.filter(x => cat.some(c => c[0] === x)), i]).filter(k => k[1].length).map(([n, l, i]) => `<button class="item" data-k="${i}"><span class="t"><b>${n}</b><small>${l.join(', ')}</small></span>${icon('go')}</button>`).join('')}</div>`,
    after: el => el.onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const add = KITS[b.dataset.k][1].map(x => cat.find(c => c[0] === x)).filter(c => c && !mine(db.care).some(y => y.name === c[0]));
      add.forEach(c => db.care.push({ id: uid(), vid: v.id, name: c[0], every: c[2], months: c[3], km: odo(v), date: today(), dueDate: '' }));
      closeSheet(); commit(); toast(add.length ? `${add.length} item${add.length > 1 ? 's' : ''} added` : 'You already track all of these'); wantNotif();
    }
  }));
}
function logForm(entry, task, cat) {
  const v = car(), x = entry || { name: task ? task.name : '', cat: cat || (task && /Insurance|PUC|tax|\(RC\)/.test(task.name) ? 'Insurance and tax' : 'Service'), date: today(), km: odo(v) };
  sheet(() => ({
    title: entry ? 'Edit entry' : task ? `${task.name} done` : cat ? 'Add expense' : 'Add service',
    body: `${F('Type', 'cat', catOf(x), { opts: CATS.map(c => [c, c]) })}${F('Details', 'name', x.name, { ph: cat ? 'Sea Link toll' : 'Engine oil change' })}<div class="two">${F('Date', 'date', x.date, { type: 'date', max: today() })}${F('Odometer (km)', 'km', x.km, { type: 'number' })}</div>${F(`Cost (${db.set.cur})`, 'cost', x.cost || '', { type: 'number' })}${F('Garage or shop', 'shop', x.shop)}${F('Notes', 'note', x.note, { ph: 'Parts, brand, bill number' })}
      ${entry ? '<button class="btn bad" style="width:100%" data-x="del">Delete entry</button>' : ''}`,
    foot: '<button class="btn main" style="width:100%" data-x="ok">Save</button>',
    after: el => el.onclick = e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      if (b.dataset.x === 'del') return ask('Delete this entry?', `${x.name}, ${fdate(x.date)}`, 'Delete entry', () => { db.log = db.log.filter(y => y !== entry); closeSheet(); commit(); }, true);
      const o = read(el); if (!o.name) o.name = o.cat;
      if (cat && !num(o.cost)) return toast('Enter the cost');
      const y = { name: o.name, cat: o.cat, date: o.date || today(), km: num(o.km) || 0, cost: num(o.cost) || 0, shop: o.shop, note: o.note };
      if (entry) Object.assign(entry, y);
      else { db.log.push(Object.assign({ id: uid(), vid: v.id }, y)); setOdo(v, y.km, y.date); }
      if (task) { task.km = y.km || odo(v); task.date = y.date; task.dueDate = ''; if (!task.every && !task.months) db.care = db.care.filter(c => c !== task); }
      closeSheet(); commit(); toast('Saved');
    }
  }));
}
function report() {
  const v = car(), l = mine(db.log).filter(x => WORK.includes(catOf(x))).sort((a, b) => a.date < b.date ? 1 : -1), f = fills(v), e = fillTypes(v).map(t => [t, avgEcon(v, t)]).filter(x => x[1]);
  $('#print').innerHTML = `<h1>${esc(v.name)}: service report</h1><p>${esc([v.brand && [v.brand, v.model, v.trim, v.engine].filter(Boolean).join(' '), v.year, FUELS[v.fuel], v.cc && v.cc + ' cc', v.plate, v.vin && 'VIN ' + v.vin].filter(Boolean).join(' · '))}<br>${fnum(odo(v))} km on ${fdate(Date.now())}${e.map(x => `<br>Average ${FILL[x[0]][0].toLowerCase()} economy ${fnum(econVal(x[1]), 1)} ${econUnit(x[0])}`).join('')}</p>
    <h2>Work done</h2><table><tr><th>Date</th><th>km</th><th>Work</th><th>Cost</th></tr>${l.map(x => `<tr><td>${fdate(x.date)}</td><td>${fnum(x.km)}</td><td>${esc(x.name)}${x.shop || x.note ? `<br>${esc([x.shop, x.note].filter(Boolean).join('. '))}` : ''}</td><td>${x.cost ? money(x.cost) : ''}</td></tr>`).join('')}<tr><th colspan="3">Total</th><th>${money(l.reduce((s, x) => s + (x.cost || 0), 0))}</th></tr></table>
    <h2>Next due</h2><table>${mine(db.care).map(c => [c, due(v, c)]).sort((a, b) => a[1].rank - b[1].rank).map(([c, d]) => `<tr><td>${esc(c.name)}</td><td>${esc(d.text)}</td></tr>`).join('')}</table>${f.length ? `<p>Fuel spend on record: ${money(f.reduce((s, x) => s + (x.amount || 0), 0))} over ${f.length} fills.</p>` : ''}`;
  N.print(v.name + ' service report');
}
const wantNotif = () => { if (!N.hasPerm('notif')) N.askPerm('notif'); };

// ---- papers --------------------------------------------------------------------------------
const PAPERS = ['Registration (RC)', 'Insurance', 'PUC certificate', 'Driving licence', 'Road tax', 'Fitness certificate', 'Permit', 'CNG test certificate', 'Warranty', 'Other'];
const docDays = d => d.expiry ? Math.round((at(d.expiry) - at(today())) / DAY) : null;
const docState = d => { const n = docDays(d); return n == null ? 'ok' : n < 0 ? 'over' : n <= 30 ? 'soon' : 'ok'; };
const docText = d => { const n = docDays(d); return n == null ? 'No expiry' : n < 0 ? `Expired ${fdate(d.expiry)}` : n === 0 ? 'Expires today' : `Valid till ${fdate(d.expiry)}` + (n <= 30 ? `, ${n} day${n === 1 ? '' : 's'} left` : ''); };
function papersView() {
  const l = mine(db.docs).slice().sort((a, b) => (a.expiry || '9') < (b.expiry || '9') ? -1 : 1);
  return `<button class="btn main" style="width:100%" data-a="docNew">Add a paper</button>` + (l.length ? `<div class="list gap">${l.map(d => `<button class="item" data-a="docOpen" data-v="${d.id}"><span class="t"><b>${esc(d.kind)}</b><small class="${{ over: 'red', soon: 'amber', ok: '' }[docState(d)]}">${esc(docText(d))}${d.imgs.length ? `, ${d.imgs.length} photo${d.imgs.length > 1 ? 's' : ''}` : ''}</small></span>${icon('go')}</button>`).join('')}</div>` : '<p class="empty gap">Keep photos of your RC, insurance and PUC here, and get a reminder before they expire.</p>')
    + '<p class="small gap">Photos stay on this phone and are not part of the backup file. At a police check, use DigiLocker or mParivahan, which are the accepted digital copies.</p>';
}
let imageWait = null;
function docForm(d) {
  const n = !d, x = d ? Object.assign({}, d, { imgs: d.imgs.slice() }) : { kind: PAPERS[0], number: '', expiry: '', imgs: [] }, added = [], gone = [];
  let saved = false;
  const s = sheet(() => ({
    title: n ? 'Add a paper' : x.kind,
    body: `${F('Paper', 'kind', x.kind, { opts: PAPERS.map(k => [k, k]) })}${F('Expires on', 'expiry', x.expiry, { type: 'date', hint: 'Leave empty if it does not expire.' })}${F('Note', 'number', x.number, { ph: 'Insurer, helpline' })}
      <div class="shots">${x.imgs.map(i => `<div><button data-view="${i}" aria-label="View photo"><img src="${esc(N.image(i))}" alt="${esc(x.kind)}"></button><button class="btn" data-rm="${i}">Remove</button></div>`).join('')}</div><button class="btn" style="width:100%" data-x="photo">Add photo</button>${n ? '' : '<button class="btn bad gap" style="width:100%" data-x="del">Delete paper</button>'}`,
    foot: '<button class="btn main" style="width:100%" data-x="ok">Save</button>',
    after: el => el.onclick = e => {
      const b = e.target.closest('[data-x]'), rm = e.target.closest('[data-rm]'), vw = e.target.closest('[data-view]');
      if (vw) return sheet(() => ({ title: x.kind, body: `<img src="${esc(N.image(vw.dataset.view))}" alt="${esc(x.kind)}" style="width:100%;border-radius:.6rem">` }));
      if (!b && !rm) return;
      Object.assign(x, read(el));
      if (rm) { x.imgs = x.imgs.filter(i => i !== rm.dataset.rm); gone.push(rm.dataset.rm); return s.redraw(); }
      const k = b.dataset.x;
      if (k === 'photo') { const id = uid(); imageWait = i => { if (i === id && s.el.isConnected) { added.push(id); x.imgs.push(id); s.redraw(); } }; N.pickImage(id); }
      if (k === 'del') ask(`Delete ${x.kind}?`, 'Its photos are deleted too.', 'Delete paper', () => { saved = true; d.imgs.concat(added).forEach(i => N.deleteImage(i)); db.docs = db.docs.filter(y => y !== d); closeSheet(); commit(); }, true);
      if (k === 'ok') {
        saved = true; gone.forEach(i => N.deleteImage(i));
        const y = { kind: x.kind, number: x.number, expiry: x.expiry, imgs: x.imgs };
        if (n) db.docs.push(Object.assign({ id: uid(), vid: car().id }, y)); else Object.assign(d, y);
        closeSheet(); commit(); wantNotif();
      }
    }
  }), () => { if (!saved) added.forEach(i => N.deleteImage(i)); imageWait = null; });
}

// ---- running cost --------------------------------------------------------------------------
const CATS = ['Service', 'Repair', 'Accessories', 'Cleaning', 'Toll / FASTag', 'Parking', 'Fine', 'Insurance and tax', 'Loan EMI', 'Other'];
const WORK = ['Service', 'Repair', 'Accessories'];
const catOf = x => x.cat || 'Service';
/** Spending over the last 12 months by kind, and per km when enough distance is known. */
function running(v) {
  const from = Date.now() - 365 * DAY, rec = l => l.filter(x => x.vid === v.id && at(x.date) > from), by = {};
  rec(db.fuel).forEach(f => by.Fuel = (by.Fuel || 0) + (f.amount || 0));
  rec(db.log).forEach(x => { if (x.cost) by[catOf(x)] = (by[catOf(x)] || 0) + x.cost; });
  const kms = rec(db.fuel).concat(rec(db.log)).map(x => x.km).filter(k => k > 0), km = kms.length ? odo(v) - Math.min(...kms) : 0;
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  return { by: Object.entries(by).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), total, perKm: km >= 100 ? total / km : null };
}
function runningHtml(v) {
  const r = running(v); if (!r.total) return '';
  return `<div class="panel gap"><div class="stats">${stat(money(Math.round(r.total)), '', 'Last 12 months')}${r.perKm ? stat(db.set.cur + fnum(r.perKm, 2), '', 'Per km, all costs') : ''}</div>${r.by.map(([k, x]) => `<div class="cost"><span>${esc(k)}</span><b>${money(Math.round(x))}</b><i><u style="width:${Math.max(1, x / r.by[0][1] * 100)}%"></u></i></div>`).join('')}</div>`;
}

// ---- fuel ----------------------------------------------------------------------------------
views.fuel = () => {
  const v = car(), all = fills(v), types = fillTypes(v).filter(t => all.some(f => f.type === t));
  let h = `<button class="btn main" style="width:100%;margin-top:.2rem" data-a="fillNew">${v.fuel === 'ev' ? 'Add charging' : 'Add fill-up'}</button>`;
  if (!all.length) return h + `<p class="empty gap">Fill the tank to the top twice and you will see your true mileage.</p><div class="row"><button class="btn" data-a="importCsv">Import from another app</button></div>`;
  const spent = all.reduce((s, f) => s + (f.amount || 0), 0), first = all[0], lastF = all[all.length - 1], run = lastF.km - first.km;
  const after = all.slice(1).reduce((s, f) => s + (f.amount || 0), 0), m = today().slice(0, 7);
  h += `<div class="panel stats gap">${types.map(t => stat(fnum(econVal(avgEcon(v, t)), 1), econUnit(t), types.length > 1 ? FILL[t][0] + ' average' : 'Average')).join('')}${stat(run > 0 ? db.set.cur + fnum(after / run, 2) : '–', '', 'Fuel cost per km')}${stat(money(all.filter(f => f.date.startsWith(m)).reduce((s, f) => s + (f.amount || 0), 0)), '', 'This month')}${stat(money(spent), '', 'All time')}</div>`;
  for (const t of types) { const e = economy(v, t); if (e.length > 1) h += `<div class="head"><h2>${types.length > 1 ? FILL[t][0] + ' economy' : 'Economy'}, ${econUnit(t)}</h2></div><div class="panel">${bars(e.slice(-12).map(x => [x.date, econVal(x.v)]))}</div>`; }
  const months = {}; all.forEach(f => months[f.date.slice(0, 7)] = (months[f.date.slice(0, 7)] || 0) + (f.amount || 0));
  const ms = Object.entries(months).sort().slice(-12); if (ms.length > 1) h += `<div class="head"><h2>Spend by month, ${db.set.cur}</h2></div><div class="panel">${bars(ms.map(([k, x]) => [k + '-15', x]), true)}</div>`;
  const ec = {}; types.forEach(t => economy(v, t).forEach(x => ec[x.id] = x.v));
  h += `<div class="head"><h2>Fill-ups</h2><button data-a="exportFuel">Export CSV</button></div><div class="list">${all.slice().reverse().slice(0, 200).map(f => `<button class="item" data-a="fillEdit" data-v="${f.id}"><span class="t"><b>${fnum(f.qty, 2)} ${FILL[f.type][1]}${types.length > 1 ? ' ' + FILL[f.type][0] : ''}, ${money(f.amount)}</b><small>${fdate(f.date)}, ${fnum(f.km)} km${f.full ? '' : ', part fill'}</small></span><span class="v">${ec[f.id] ? `<span class="num" style="font-size:1.25rem">${fnum(econVal(ec[f.id]), 1)}</span><br><span class="small">${econUnit(f.type)}</span>` : ''}</span></button>`).join('')}</div>`;
  return h;
};
function bars(d, month) {
  const M = Math.max(...d.map(x => x[1])) * 1.12, w = 320 / d.length, lab = d.length > 6 ? 2 : 1;
  return `<svg class="chart" viewBox="0 0 350 170">${d.map(([k, v], i) => { const h = v / M * 128, x = 15 + i * w; return `<rect x="${x + w * .14}" y="${144 - h}" width="${w * .72}" height="${h}" rx="3" fill="var(--blue)"/>${i % lab === (d.length - 1) % lab ? `<text x="${x + w / 2}" y="${139 - h}" text-anchor="middle" style="fill:var(--ink)">${v >= 1000 ? fnum(v / 1000, 1) + 'k' : fnum(v, v < 100 ? 1 : 0)}</text><text x="${x + w / 2}" y="162" text-anchor="middle">${new Date(at(k)).toLocaleDateString('en-IN', month ? { month: 'short' } : { day: 'numeric', month: 'short' })}</text>` : ''}`; }).join('')}</svg>`;
}
function fillForm(f) {
  const v = car(), types = fillTypes(v), x = f || { type: types[0], date: today(), full: true };
  const u = () => FILL[x.type];
  const s = sheet(() => {
    const p = f ? '' : lastPrice(v, x.type);
    return {
      title: f ? 'Edit fill-up' : x.type === 'ev' ? 'Add charging' : 'Add fill-up',
      body: `${types.length > 1 ? `<div class="seg">${types.map(t => `<button data-t="${t}" aria-pressed="${x.type === t}">${FILL[t][0]}</button>`).join('')}</div>` : ''}<div class="two">${F('Date', 'date', x.date, { type: 'date', max: today() })}${F('Odometer (km)', 'km', x.km, { type: 'number', ph: '~' + odo(v) })}
        ${F(`Total paid (${db.set.cur})`, 'amount', x.amount || '', { type: 'number' })}${F(`Price per ${u()[1]}`, 'price', x.amount && x.qty ? (x.amount / x.qty).toFixed(2) : p ? p.toFixed(2) : '', { type: 'number' })}</div>${F(`Quantity (${u()[1]})`, 'qty', x.qty, { type: 'number', hint: 'Fill in any two of paid, price and quantity.' })}
        ${CHK(x.type === 'ev' ? 'Charged to the usual level' : 'Filled to the top', 'full', x.full, 'Needed to work out economy')}${CHK('I missed logging a fill before this', 'missed', x.missed)}${F(x.type === 'ev' ? 'Charger' : 'Pump', 'station', x.station)}${f ? '<button class="btn bad" style="width:100%" data-x="del">Delete fill-up</button>' : ''}`,
      foot: '<button class="btn main" style="width:100%" data-x="ok">Save</button>',
      after: el => {
        const g = n => $(`[name=${n}]`, el), order = f ? ['price', 'amount', 'qty'] : ['qty', 'price', 'amount'];
        ['amount', 'price', 'qty'].forEach(n => g(n).oninput = () => {
          order.splice(order.indexOf(n), 1); order.push(n);                 // the least recently typed one is computed
          const a = num(g('amount').value), pr = num(g('price').value), q = num(g('qty').value), t = order[0];
          if (t === 'qty' && a && pr) g('qty').value = (a / pr).toFixed(2);
          if (t === 'amount' && pr && q) g('amount').value = (pr * q).toFixed(2);
          if (t === 'price' && a && q) g('price').value = (a / q).toFixed(2);
        });
        el.onclick = e => {
          const t = e.target.closest('[data-t]'), b = e.target.closest('[data-x]');
          if (t) { Object.assign(x, { date: g('date').value, km: g('km').value }); x.type = t.dataset.t; return s.redraw(); }
          if (!b) return;
          if (b.dataset.x === 'del') return ask('Delete this fill-up?', `${fnum(f.qty, 2)} ${u()[1]} on ${fdate(f.date)}`, 'Delete fill-up', () => { db.fuel = db.fuel.filter(y => y !== f); closeSheet(); commit(); }, true);
          const o = read(el), km = num(o.km), qty = num(o.qty);
          if (!km) return toast('Enter the odometer reading');
          if (!qty) return toast('Enter the quantity, or paid and price');
          const y = { type: x.type, date: o.date || today(), km, qty, amount: num(o.amount) || 0, full: o.full, missed: o.missed, station: o.station };
          const others = db.fuel.filter(z => z.vid === v.id && z !== f), low = others.find(z => z.date > y.date && z.km < km), high = others.find(z => z.date < y.date && z.km > km);
          const go = () => { if (f) Object.assign(f, y); else db.fuel.push(Object.assign({ id: uid(), vid: v.id }, y)); setOdo(v, km, y.date); closeSheet(); commit(); };
          if (low || high) ask('Check the odometer', `${fnum(km)} km does not fit with ${fnum((low || high).km)} km on ${fdate((low || high).date)}.`, 'Save anyway', go); else go();
        };
      }
    };
  });
}

// ---- garage --------------------------------------------------------------------------------
function garage() {
  sheet(() => ({
    title: 'Garage', body: `<div class="list">${db.vehicles.map(v => `<div class="item"><button class="t" data-a="pick" data-v="${v.id}"><b>${esc(v.name)}${v === car() ? ' <span class="green">In use</span>' : ''}</b><small>${esc([v.brand, v.plate, FUELS[v.fuel], fnum(odo(v)) + ' km'].filter(Boolean).join(', '))}</small></button><button class="btn" style="min-height:2.75rem" data-a="vehicle" data-v="${v.id}">Edit</button></div>`).join('') || '<p class="empty">No vehicles yet</p>'}</div><div class="gap"><button class="btn main" style="width:100%" data-a="vehicle">Add vehicle</button></div>`
  }));
}
// ---- vehicle picker --------------------------------------------------------------------------
const STATES = { now: 'On sale', soon: 'Expected soon', old: 'Older models' };
/** Brand, model, engine and variant, each list following from the one before. */
function pickHtml(p) {
  const brands = VEHICLES[p.type], models = brands[p.brand], m = models && models[p.model];
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`;
  const sel = (label, name, body, off) => `<label class="f"><span>${label}</span><select name="${name}" ${off ? 'disabled' : ''}>${body}</select></label>`;
  let h = sel('Brand', 'brand', opt('', 'Choose brand', p.brand) + Object.keys(brands).sort((a, b) => /^Other/.test(a) - /^Other/.test(b) || a.localeCompare(b)).map(b => opt(b, b, p.brand)).join(''));
  h += sel('Model', 'model', opt('', models ? 'Choose model' : 'Choose brand first', p.model) + (models ? Object.entries(STATES).map(([s, t]) => {
    const l = Object.keys(models).filter(k => models[k].state === s).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return l.length ? `<optgroup label="${t}">${l.map(k => opt(k, k, p.model)).join('')}</optgroup>` : '';
  }).join('') : ''), !models);
  if (m && m.engines.length > 1) h += sel('Engine', 'engine', opt('', 'Choose engine', p.engine) + m.engines.map(e => opt(e.name, e.name, p.engine)).join(''));
  if (m && m.trims.length) h += sel('Variant', 'trim', opt('', 'Choose, or leave if not listed', p.trim) + m.trims.map(t => opt(t, t, p.trim)).join(''));
  return `<div class="two">${h}</div>${m && m.state === 'soon' ? `<p class="note info small" style="margin-bottom:1rem">Announced or expected as of ${VEHICLES_AS_OF}. Check the fuel and engine size below.</p>` : ''}<p class="small" style="margin-bottom:1rem">Not listed? Just fill in the details below.</p>`;
}
function vehicleForm(id) {
  const v = db.vehicles.find(x => x.id === id), x = v || { type: 'car', fuel: 'petrol' };
  const p = { type: x.type, brand: x.brand || '', model: x.model || '', engine: x.engine || '', trim: x.trim || '' };
  sheet(() => ({
    title: v ? 'Edit vehicle' : 'Add vehicle',
    body: `<div id="pv" style="margin:.4rem auto 1.2rem">${plate(x.plate || x.name, x.fuel === 'ev')}</div><div class="seg" id="vt">${[['car', 'Car'], ['bike', 'Bike or scooter']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${p.type === k}">${n}</button>`).join('')}</div><div id="pick">${pickHtml(p)}</div>
      ${F('Name', 'name', x.name, { ph: 'My Swift' })}<div class="two">${F('Fuel', 'fuel', x.fuel, { opts: Object.entries(FUELS) })}${F('Engine size (cc)', 'cc', x.cc || '', { type: 'number', ph: '1197' })}${F('Year', 'year', x.year, { type: 'number', ph: '2021' })}${F('Number plate', 'plate', x.plate, { ph: 'MH 47 AB 1234' })}</div>
      ${F('Odometer now (km)', 'odo', v ? odo(v) : '', { type: 'number', hint: 'Recorded trips are added to this automatically.' })}${v ? F('Fuel estimate correction (%)', 'cal', Math.round((x.cal || 1) * 100), { type: 'number', hint: 'Use this if live mileage differs from your full-tank mileage. If the app shows 20 km/L but a full tank gives 18, enter 111.' }) + '<button class="btn bad" style="width:100%" data-x="del">Delete vehicle</button>' : ''}`,
    foot: `<button class="btn main" style="width:100%" data-x="ok">${v ? 'Save' : 'Add vehicle'}</button>`,
    after: el => {
      let auto = '';
      const g = n => $(`[name=${n}]`, el), named = () => p.model + (p.trim ? ' ' + p.trim : '');
      if (v && x.name === named()) auto = x.name;
      const preview = () => { $('#pv', el).innerHTML = plate(g('plate').value.toUpperCase() || g('name').value, g('fuel').value === 'ev'); };
      el.oninput = preview;
      const repick = () => { $('#pick', el).innerHTML = pickHtml(p); };
      const fill = () => {
        const m = p.model && VEHICLES[p.type][p.brand][p.model]; if (!m) return;
        if (m.engines.length === 1) p.engine = m.engines[0].name;
        const e = m.engines.find(y => y.name === p.engine);
        if (e) { g('fuel').value = e.fuel; g('cc').value = e.cc || ''; }
        if (!g('name').value.trim() || g('name').value === auto) g('name').value = auto = named();
      };
      el.onchange = e => {
        const n = e.target.name, val = e.target.value;
        if (n === 'brand') { p.brand = val; p.model = p.engine = p.trim = ''; }
        else if (n === 'model') { p.model = val; p.engine = p.trim = ''; g('cc').value = ''; }
        else if (n === 'engine') p.engine = val; else if (n === 'trim') p.trim = val; else return preview();
        fill(); repick(); preview();
      };
      el.onclick = e => {
        const t = e.target.closest('[data-t]'), b = e.target.closest('[data-x]');
        if (t && t.dataset.t !== p.type) { Object.assign(p, { type: t.dataset.t, brand: '', model: '', engine: '', trim: '' }); el.querySelectorAll('[data-t]').forEach(y => y.setAttribute('aria-pressed', y.dataset.t === p.type)); return repick(); }
        if (!b) return;
        if (b.dataset.x === 'del') return ask(`Delete ${v.name}?`, 'Its service, fuel, paper and trip records are deleted too. This cannot be undone.', 'Delete vehicle', () => {
          db.docs.filter(y => y.vid === id).forEach(y => y.imgs.forEach(i => N.deleteImage(i)));
          ['care', 'log', 'fuel', 'scans', 'docs'].forEach(k => db[k] = db[k].filter(y => y.vid !== id)); trips.filter(y => y.vid === id).forEach(y => N.deleteTrip(y.id)); trips = JSON.parse(N.trips());
          db.vehicles = db.vehicles.filter(y => y !== v); if (db.active === id) db.active = db.vehicles[0] ? db.vehicles[0].id : ''; closeAll(); commit();
        }, true);
        const o = read(el), m = p.model && VEHICLES[p.type][p.brand][p.model];
        if (!o.name) return toast('Choose a model or enter a name');
        if (m && m.engines.length > 1 && !p.engine) return toast('Choose the engine');
        const y = { name: o.name, type: p.type, brand: p.brand, model: p.model, engine: p.engine, trim: p.trim, fuel: o.fuel, cc: num(o.cc) || 0, year: num(o.year) || '', plate: o.plate.toUpperCase() };
        const cal = num(o.cal), km = num(o.odo) || 0; if (cal) y.cal = Math.max(50, Math.min(200, cal)) / 100;
        if (v) { if (km !== odo(v)) v.odo = { km, at: Date.now() }; Object.assign(v, y); }
        else { const n = Object.assign({ id: uid(), odo: { km, at: Date.now() } }, y); db.vehicles.push(n); db.active = n.id; scan = null; }
        closeAll(); commit();
      };
    }
  }));
}

// ---- adapter -------------------------------------------------------------------------------
let found = [], scanning = false, adapterS = null;
function connect(a) {
  if (a.type !== 'demo') { db.adapter = a; save(); }
  Object.keys(hist).forEach(k => delete hist[k]); scan = null; closeAll();
  if (!car()) return vehicleForm();
  N.connect(JSON.stringify(a)); tab = 'live'; draw();
  if (!N.hasPerm('loc') && a.type !== 'demo' && !db.set.askedLoc) { db.set.askedLoc = true; save(); N.askPerm('loc'); }
}
function adapterSheet() {
  found = [];
  const on = () => status.state !== 'off' && status.state !== 'error';
  const likely = d => /obd|elm|vgate|icar|vlink|v-link|veepeak|konnwei|carista|ios-|android-v/i.test(d.name);
  adapterS = sheet(() => ({
    title: 'OBD adapter',
    body: `${on() ? `<div class="panel"><div class="row"><i class="lamp ${status.state}"></i><b style="flex:1">${esc(status.demo ? 'Demo car' : (db.adapter || {}).name || 'Adapter')}</b></div><p class="small" style="margin:.4rem 0 .9rem">${esc(status.message || STATE[status.state])}</p><button class="btn bad" style="width:100%" data-x="off">Disconnect</button></div>`
      : `${status.state === 'error' ? `<p class="note crit" style="margin-bottom:1rem">${esc(status.message)}</p>` : ''}${db.adapter ? `<button class="btn main" style="width:100%" data-x="last">Connect to ${esc(db.adapter.name)}</button>` : ''}`}
      <div class="head"><h2>Bluetooth</h2><button data-x="scan" ${scanning ? 'disabled' : ''}>${scanning ? 'Searching' : 'Search'}</button></div>
      ${found.length ? `<div class="list">${found.slice().sort((a, b) => likely(b) - likely(a) || b.paired - a.paired).map(d => `<button class="item" data-d="${found.indexOf(d)}"><span class="t"><b>${esc(d.name)}</b><small>${d.type === 'ble' ? 'Bluetooth LE' : 'Bluetooth'}${d.paired ? ', paired' : ''}${likely(d) ? ', looks like an OBD adapter' : ''}</small></span>${icon('go')}</button>`).join('')}</div>` : `<p class="small">${scanning ? 'Looking for adapters nearby. The adapter must be plugged into the car.' : 'If Android asks for a pairing code, try 1234 or 0000.'}</p>`}
      <div class="head"><h2>Wi-Fi</h2></div><p class="small" style="margin-bottom:.8rem">Join the adapter's Wi-Fi in Android settings first, then connect here.</p><div class="two">${F('Address', 'host', db.adapter && db.adapter.host || '192.168.0.10')}${F('Port', 'port', db.adapter && db.adapter.port || 35000, { type: 'number' })}</div><button class="btn" style="width:100%" data-x="wifi">Connect over Wi-Fi</button>
      <div class="head"><h2>No adapter yet?</h2></div><button class="btn" style="width:100%" data-x="demo">Try the demo car</button>
      <p class="small gap2">Works with ELM327-compatible adapters. The car must speak OBD-II; most cars sold in India from about 2010 do, and earlier ones vary. Bikes need a 6-pin to OBD-II cable. Unplug the adapter if the car will stand for days.</p>`,
    after: el => el.onclick = e => {
      const d = e.target.closest('[data-d]'), b = e.target.closest('[data-x]');
      if (d) { const x = found[d.dataset.d]; return connect({ type: x.type, addr: x.addr, name: x.name }); }
      if (!b) return;
      const k = b.dataset.x;
      if (k === 'off') { N.disconnect(); }
      if (k === 'last') withBt(() => connect(db.adapter), db.adapter.type === 'wifi');
      if (k === 'demo') connect({ type: 'demo', name: 'Demo car' });
      if (k === 'wifi') { const o = read(el); if (!o.host || !num(o.port)) return toast('Enter the address and port'); connect({ type: 'wifi', host: o.host, port: num(o.port), name: 'Wi-Fi adapter' }); }
      if (k === 'scan') withBt(() => { found = []; scanning = true; N.scan(); adapterS.redraw(); });
    }
  }), () => { adapterS = null; if (scanning) N.stopScan(); scanning = false; });
}
let permWait = null;
function withBt(fn, skip) { if (skip || N.hasPerm('bt')) return fn(); permWait = ['bt', fn]; N.askPerm('bt'); }

// ---- settings, backup, import ----------------------------------------------------------------
function settings() {
  const s = db.set;
  sheet(() => ({
    title: 'Settings',
    body: `<div class="head" style="margin-top:0"><h2>Display</h2></div><div class="two">${F('Theme', 'theme', s.theme, { opts: [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Same as phone']] })}${F('Text size', 'text', s.text, { opts: [['', 'Normal'], ['big', 'Large'], ['huge', 'Extra large']] })}${F('Economy', 'econ', s.econ, { opts: [['kml', 'km per litre'], ['l100', 'Litres per 100 km']] })}${F('Currency sign', 'cur', s.cur)}</div>${F('Language', 'lang', s.lang, { opts: [['en', 'English'], ['hi', 'हिन्दी (main screens)'], ['mr', 'मराठी (main screens)']] })}${CHK('Keep the screen on while connected', 'awake', s.awake)}${CHK('Festive lights', 'festive', s.festive, 'Around Christmas, New Year and Diwali')}
      <div class="head"><h2>Driving</h2></div>${CHK('Connect when the app opens', 'auto', s.auto)}${CHK('Record trips automatically', 'autoTrip', s.autoTrip, 'While the adapter is connected and the engine runs')}${CHK('Sound for warnings', 'sound', s.sound)}${CHK('Speak warnings aloud', 'voice', s.voice)}<div class="two gap">${F('Louder music at speed', 'volume', s.volume, { opts: [[0, 'Off'], [1, 'Low'], [2, 'Medium'], [3, 'High']], hint: 'Rises above 50, 80 and 110 km/h, and comes back down after.' })}${F('Louder spoken warnings', 'boost', s.boost, { opts: [[0, 'Normal'], [3, '+3 dB'], [6, '+6 dB'], [9, '+9 dB']], hint: 'Only for warnings spoken by this app.' })}</div>
      <div class="two gap">${F('Coolant warning (°C)', 'coolantMax', s.coolantMax, { type: 'number' })}${F('Speed warning (km/h)', 'speedMax', s.speedMax || '', { type: 'number', ph: 'Off' })}</div>
      ${db.customs.length ? `<div class="head"><h2>Custom sensors</h2></div><div class="list">${db.customs.map(c => `<button class="item" data-a="customEdit" data-v="${c.id}"><span class="t"><b>${esc(c.name)}</b><small>${esc(c.cmd)}</small></span>${icon('go')}</button>`).join('')}</div>` : ''}
      <div class="head"><h2>Your data</h2></div><div class="list"><button class="item" data-a="backup"><span class="t"><b>Save a backup</b><small>One file with everything except trip routes and paper photos</small></span>${icon('go')}</button><button class="item" data-a="importBackup"><span class="t"><b>Restore a backup</b></span>${icon('go')}</button><button class="item" data-a="importCsv"><span class="t"><b>Import fill-ups from a CSV file</b><small>From Fuelio, Drivvo, Fuelly or a spreadsheet</small></span>${icon('go')}</button></div>
      <p class="small gap2">GaadiPulse 1.4. No account, no ads, no tracking. Your data stays on this phone. Fuel use from the adapter is an estimate.</p>`,
    after: el => el.onchange = () => {
      const o = read(el); const lang = s.lang; Object.assign(s, o, { volume: +o.volume, boost: +o.boost, coolantMax: num(o.coolantMax) || 110, speedMax: num(o.speedMax) || 0, cur: o.cur || '₹' });
      save(); theme(); syncNative(); awake();
      if (s.lang !== lang) { closeAll(); draw(); settings(); }
    }
  }), draw);
}
const awake = () => N.keepAwake(!!$('#drive') || !!db.set.awake && status.state === 'ready');
let importFor = null;
const csvCell = x => { x = String(x == null ? '' : x); if (/^[=+\-@\t]/.test(x) && isNaN(x)) x = "'" + x; return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
const csv = rows => rows.map(r => r.map(csvCell).join(',')).join('\r\n');
const fname = s => car().name.replace(/[^\w-]+/g, '-') + '-' + s;
function parseCsv(t) {
  const h = t.slice(0, 2000), sep = [',', ';', '\t'].sort((a, b) => h.split(b).length - h.split(a).length)[0], rows = [[]]; let q = false, c = '';
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"') q = true; else if (x === sep) { rows[rows.length - 1].push(c); c = ''; }
    else if (x === '\n') { rows[rows.length - 1].push(c.replace(/\r$/, '')); c = ''; rows.push([]); } else c += x;
  }
  rows[rows.length - 1].push(c); return rows.filter(r => r.length > 2);
}
function parseDate(s, order) {
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s); if (m) return check(m[1], m[2], m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(s); if (!m) return null;
  return order === 'mdy' ? check(m[3], m[1], m[2]) : check(m[3], m[2], m[1]);
  function check(y, mo, d) { const x = new Date(y, mo - 1, d); return x.getMonth() === mo - 1 && x.getDate() === +d ? iso(x) : null; }
}
function csvSheet(text) {
  const rows = parseCsv(text.replace(/^\uFEFF/, '')), v = car();
  // Fuelio puts several tables in one file; the header is the first row naming both a date and an odometer.
  let hi = rows.findIndex(r => r.some(c => /date|datum/i.test(c)) && r.some(c => /odo|km|mile/i.test(c))); if (hi < 0) hi = 0;
  const head = rows[hi] || []; if (head.length < 3) return toast('That file does not look like a fuel log');
  let end = rows.findIndex((r, i) => i > hi && r[0].startsWith('##')); const data = rows.slice(hi + 1, end < 0 ? undefined : end);
  const guess = re => { const i = head.findIndex(c => re.test(c)); return i < 0 ? '' : i; }, opts = [['', 'Not in file']].concat(head.map((c, i) => [i, c || 'Column ' + (i + 1)]));
  sheet(() => ({
    title: 'Import fill-ups', body: `<p class="small" style="margin-bottom:1rem">Match the columns. ${data.length} rows will be added to ${esc(v.name)}.</p>${F('Date', 'date', guess(/date|datum/i), { opts })}${F('Date order', 'order', 'dmy', { opts: [['dmy', 'Day first: 31/12/2026'], ['mdy', 'Month first: 12/31/2026']], hint: 'Ignored for dates like 2026-12-31.' })}${F('Odometer (km)', 'km', guess(/odo|\bkm\b/i), { opts })}${F('Quantity', 'qty', guess(/fuel|lit|volume|qty|quant|gallon/i), { opts })}${F('Total paid', 'amount', guess(/total|cost|amount|price/i), { opts })}${F('Full tank', 'full', guess(/full|partial/i), { opts, hint: 'If missing, every fill counts as full.' })}`,
    foot: '<button class="btn main" style="width:100%" data-x="ok">Import</button>',
    after: el => $('[data-x]', el).onclick = () => {
      const o = read(el); if (o.date === '' || o.km === '' || o.qty === '') return toast('Date, odometer and quantity are needed');
      let n = 0, bad = 0, dup = 0; const inv = o.full !== '' && /partial/i.test(head[o.full]);
      for (const r of data) {
        const date = parseDate(r[o.date] || '', o.order), km = num(r[o.km]), qty = num(r[o.qty]); if (!date || !km || !qty) { bad++; continue; }
        if (db.fuel.some(f => f.vid === v.id && f.date === date && f.km === km)) { dup++; continue; }
        const fl = o.full === '' ? true : /^(1|true|yes|full|x)$/i.test((r[o.full] || '').trim()) !== inv;
        db.fuel.push({ id: uid() + n, vid: v.id, type: fillTypes(v)[0], date, km, qty, amount: o.amount === '' ? 0 : num(r[o.amount]) || 0, full: fl }); n++;
      }
      const top = fills(v).slice(-1)[0]; if (top && top.km > odo(v)) v.odo = { km: top.km, at: Math.max(at(top.date), 0) };
      closeAll(); tab = 'fuel'; commit(); toast(`${n} imported${dup ? `, ${dup} already there` : ''}${bad ? `, ${bad} skipped` : ''}`);
    }
  }));
}
function onFile(text) {
  if (importFor === 'csv') return csvSheet(text);
  let o; try { o = JSON.parse(text); } catch (e) { /* handled below */ }
  if (!o || o.app !== 'gaadipulse' || !o.db || !Array.isArray(o.db.vehicles)) return toast('That is not a GaadiPulse backup');
  ask('Replace everything?', `The backup from ${fdate(o.at)} has ${o.db.vehicles.length} vehicle${o.db.vehicles.length === 1 ? '' : 's'}. It replaces what is in the app now.`, 'Restore backup', () => {
    const b = blank(); db = Object.assign(b, o.db, { set: Object.assign(b.set, o.db.set) }); trips = Array.isArray(o.trips) ? o.trips : [];
    N.saveTrips(JSON.stringify(trips)); closeAll(); theme(); commit(); toast('Backup restored');
  }, true);
}

// ---- actions -------------------------------------------------------------------------------
const act = {
  goCare: v => { careTab = v; act.tab('care'); },
  tab: v => { tab = v; draw(); $('#main').scrollTop = 0; }, back: () => closeSheet(), garage: () => car() ? garage() : vehicleForm(), settings, adapter: adapterSheet,
  adapterGo: () => db.adapter ? withBt(() => connect(db.adapter), db.adapter.type === 'wifi') : adapterSheet(), demo: () => connect({ type: 'demo', name: 'Demo car' }),
  vehicle: vehicleForm, pick: v => { db.active = v; scan = null; closeAll(); commit(); },
  drive: () => { if (N.hasPerm('loc')) return drive(); permWait = ['loc', drive, drive]; N.askPerm('loc'); }, driveClose: closeDrive, driveEdit, sos, driveLock: () => { locked = true; drive(); }, traffic: () => N.traffic(),
  media: v => N.media(v), vol: v => N.volume(+v), assistant: () => N.assistant(), sound: () => N.soundPanel(), askAi,
  goTo: i => N.navigate(db.drive.places[i].address), callTo: i => N.dial(db.drive.contacts[i].phone), openApp: launch,
  limit: () => { if (locked) return toast('Hold the unlock button first'); db.set.speedMax = LIMITS.find(x => x > db.set.speedMax) || 0; save(); syncNative(); paint(); },
  tile: tileSheet, editTiles, customPid: () => customPid(), customEdit: v => customPid(db.customs.find(c => c.id === v)), hud, timer,
  trip: () => {
    if (activeTrip) return ask('End this trip?', `${fnum(activeTrip.km, 1)} km so far. Trips under 0.1 km are not kept.`, 'End trip', () => { N.tripStop(); activeTrip = null; draw(); });
    const go = () => { N.tripStart(); toast('Trip started'); };
    if (status.state === 'ready' || N.hasPerm('loc')) go(); else { permWait = ['loc', go]; N.askPerm('loc'); }
  },
  scan: doScan, clear: doClear, info: infoSheet, saveVin: () => sheets[sheets.length - 1].vin(), lookup, terminal,
  tripOpen: tripSheet, park: () => { const t = myTrips().filter(t => !t.demo && t.endLat != null).sort((a, b) => b.start - a.start)[0]; N.openMap(String(t.endLat), String(t.endLon), 'My car'); },
  careTab: v => { careTab = v; draw(); }, careAdd: () => careForm(), kits: kitSheet, careEdit: v => careForm(db.care.find(c => c.id === v)), done: v => logForm(null, db.care.find(c => c.id === v)),
  docNew: () => docForm(), docOpen: v => docForm(db.docs.find(d => d.id === v)), expense: () => logForm(null, null, 'Toll / FASTag'),
  logNew: () => logForm(), logEdit: v => logForm(db.log.find(c => c.id === v)), report, fillNew: () => fillForm(), fillEdit: v => fillForm(db.fuel.find(f => f.id === v)),
  exportFuel: () => N.exportFile(fname('fuel.csv'), 'text/csv', csv([['Date', 'Odometer km', 'Fuel', 'Quantity', 'Unit', 'Total', 'Full tank', 'Station']].concat(fills(car()).map(f => [f.date, f.km, FILL[f.type][0], f.qty, FILL[f.type][1], f.amount, f.full ? 'yes' : 'no', f.station])))),
  exportTrips: () => N.exportFile(fname('trips.csv'), 'text/csv', csv([['Start', 'End', 'Distance km', 'Moving min', 'Idle min', 'Top km/h', 'Fuel', 'Unit', 'Cost', 'Business']].concat(myTrips().filter(t => !t.demo).map(t => [iso(t.start) + ' ' + ftime(t.start), iso(t.end) + ' ' + ftime(t.end), t.km, Math.round(t.movingS / 60), Math.round(t.idleS / 60), t.max, t.fuel, t.unit, t.cost, t.business ? 'yes' : 'no'])))),
  backup: () => N.exportFile('gaadipulse-backup-' + today() + '.json', 'application/json', JSON.stringify({ app: 'gaadipulse', at: Date.now(), db, trips })),
  importBackup: () => { importFor = 'backup'; N.importFile(); }, importCsv: () => { if (!car()) return vehicleForm(); importFor = 'csv'; N.importFile(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a](b.dataset.v); });
$('#alert').onclick = () => $('#alert').className = '';

// ---- events from the native side -------------------------------------------------------------
let started = false;
const on = {
  status(d) {
    const was = status.state; status = d;
    if (!started) {
      started = true;
      const a = db.adapter;
      if (d.state === 'off' && db.set.auto && a && car() && (a.type === 'wifi' || N.hasPerm('bt'))) N.connect(JSON.stringify(a));
    }
    if (d.state !== 'ready') live = {};
    if (was !== d.state && tab === 'live') $('#main').scrollTop = 0;
    if (was !== d.state) { awake(); if (d.state === 'ready') scan = null; }
    if (tab === 'live' || tab === 'diag') draw(); else drawTop();
    if (adapterS) adapterS.redraw();
  },
  live(d) {
    live = d.v; liveAt = Date.now();
    for (const k in d.v) { const h = hist[k] || (hist[k] = []); if (!h.length || d.t - h[h.length - 1][0] >= 450) { h.push([d.t, d.v[k]]); if (h.length > 270) h.shift(); } }
    timerSample(d.t, d.v['0D']);
    if (tab === 'live' || $('#hud') || $('#drive')) paint();
  },
  trip(d) {
    const was = !!activeTrip; activeTrip = d.id ? d : null;
    if (was !== !!activeTrip && (tab === 'live' || tab === 'trips')) return draw();
    const l = $('#tripLine'); if (l) l.textContent = tripLine();
  },
  tripSaved(t) { trips = JSON.parse(N.trips()); activeTrip = null; toast(`Trip saved: ${fnum(t.km, 1)} km`); syncReminders(); draw(); },
  reply(d) { const w = waits[d.id]; if (!w) return; delete waits[d.id]; d.error ? w[1](new Error(d.error)) : w[0](d.data); },
  device(d) { found.push(d); if (adapterS) adapterS.redraw(); }, scanDone() { scanning = false; if (adapterS) adapterS.redraw(); },
  perm(d) {
    const w = permWait; if (!w || w[0] !== d.kind) return; permWait = null;
    if (d.granted) w[1](); else if (w[2]) w[2](); else toast(d.kind === 'loc' ? 'Location is needed to record a trip without the adapter' : 'Allow Bluetooth in Android settings to use the adapter');
  },
  image(d) { if (imageWait) imageWait(d.id); else N.deleteImage(d.id); },
  alert(d) { alarm(d.text); }, toast(d) { toast(d.text); }, file(d) { onFile(d.text); }
};
window.App = {
  on(t, d) { if (on[t]) on[t](d); },
  back() {
    if (askBox) { askBox.remove(); askBox = null; return true; }
    if ($('#hud')) { closeHud(); return true; }
    if (sheets.length) { closeSheet(); return true; }
    if ($('#drive')) { if (locked) toast('Hold the unlock button first'); else closeDrive(); return true; }
    if (tab !== 'live') { act.tab('live'); return true; }
    return false;
  }
};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
theme(); draw(); syncNative(); syncReminders();
N.ready();
if (db.set.driveStart && car()) drive();
if (dbBroken) toast('Saved data could not be read. A copy was kept; restore a backup if you have one.');
