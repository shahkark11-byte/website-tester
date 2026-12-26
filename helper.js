/* The "tell it what to change" box. A tiny model (helper-model.js) decides what
   kind of change was asked for, and plain rules below pick out the details.
   It all runs on the visitor's own phone; nothing typed here is sent anywhere. */
window.siteHelper = (() => {
'use strict';
const M = window.helperModel;
const raw = atob(M.w), K = M.kinds.length;
const W = Int8Array.from(raw, c => c.charCodeAt(0));

/* These four must match model/train.py exactly. */
function norm(t) {
  t = t.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ۓ/g, 'ے').replace(/[ةه]/g, 'ہ').replace(/أ/g, 'ا');
  return t.replace(/[0-9٠-٩۰-۹#]+/g, ' # ').replace(/[ً-ٟ'’]/g, '').replace(/[^a-zؠ-ە#]/g, ' ').split(' ').filter(Boolean);
}
function hash(s) {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) % M.size;
}
function feats(text) {
  const w = norm(text).slice(0, 24), f = new Set();
  w.forEach((a, i) => {
    f.add(hash('w' + a));
    const b = '<' + a + '>';
    for (const n of [3, 4]) for (let j = 0; j + n <= b.length; j++) f.add(hash(b.slice(j, j + n)));
    if (i) f.add(hash('b' + w[i - 1] + ' ' + a));
  });
  return f;
}
function sort(text) {
  const f = feats(text), z = M.bias.slice(), s = M.scale / Math.sqrt(f.size || 1);
  for (const i of f) for (let k = 0; k < K; k++) z[k] += W[i * K + k] * s;
  const top = Math.max(...z), e = z.map(v => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0);
  const best = z.indexOf(top);
  return { kind: f.size ? M.kinds[best] : 'none', sure: 1 / sum };
}

/* ---------- Details ---------- */
const COLORS = [
  ['#C8102E', /\b(red|laal|lal)\b|سرخ|لال/], ['#17803D', /\b(green|sabz|hara|hari)\b|سبز|(?<!سن)ہرا|(?<!سن)ہری|(?<!سن)ہرے/], ['#1D4ED8', /\b(blue|neela|neeli|nila)\b|نیلا|نیلی|نیلے/],
  ['#FFC21A', /\b(yellow|peela|peeli|pila)\b|پیلا|پیلی|پیلے/], ['#F26B1D', /\b(orange|narangi)\b|نارنجی/], ['#E0457B', /\b(pink|gulabi)\b|گلابی/],
  ['#6D28D9', /\b(purple|violet|jamni|jamuni)\b|جامنی/], ['#111111', /\b(black|kala|kali|kaala)\b|کالا|کالی|کالے|سیاہ/], ['#FFFFFF', /\b(white|safed|sufaid)\b|سفید/],
  ['#7A4A21', /\b(brown|bhoora|bhura)\b|بھورا|بھوری/], ['#B8862D', /\b(gold|golden|sunehri|sunehra)\b|سنہری|سنہرا|سنہرے/], ['#7B1E3A', /\b(maroon|burgundy)\b|میرون/], ['#0F766E', /\b(teal|turquoise|firozi)\b|فیروزی/], ['#6B7280', /\b(gr[ae]y|surmai)\b|سرمئی/]
];
const SECTIONS = [
  ['map', /\b(mapp?|naqsha|naksha|location)\b|نقشہ|لوکیشن/], ['hours', /\b(hours?|timings?|times?|auqat|opening)\b|اوقات|وقت/], ['about', /\b(story|about|kahani)\b|کہانی|بارے/],
  ['photos', /\b(photos?|pictures?|images?|pics?|gallery|tas[vw]\w*)\b|تصویر|تصاویر|گیلری|فوٹو/], ['how', /\b(how to order|steps?|ordering|order kaise)\b|آرڈر/], ['tick', /\b(moving|ticker|scrolling|strip|sliding|chalti)\b|چلتی/],
  ['share', /\b(share|friends?|doston?)\b|شیئر|دوست/], ['menu', /\b(menu|products?|items?|cheez\w*|list)\b|مینو|چیز/], ['visit', /\b(visit|address|pata|directions?)\b|پتہ|راستہ/]
];
const LOOKS = [['premium', /\b(premium|luxury|fancy|classy|elegant|expensive|shandar)\b|شاندار/], ['bold', /\b(bold|loud|street|shokh|strong)\b|شوخ/], ['warm', /\b(warm|riwayati|traditional|cosy|cozy|homely|desi)\b|روایتی/], ['fresh', /\b(fresh|modern|clean|simple|taza)\b|تازہ/]];
const ORDER = ['menu', 'how', 'about', 'photos', 'visit'], CYCLE = ['fresh', 'premium', 'bold', 'warm'];
const digits = t => t.replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15);
const near = (a, b) => {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, miss = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++miss > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return miss + (a.length - i) + (b.length - j) <= 1;
};
// The product a sentence talks about: the one with the most of its words in it.
function findItem(text, items) {
  const w = norm(text); let best = -1, score = 0;
  items.forEach((p, i) => {
    const n = norm(p.name).filter(x => x !== '#'); if (!n.length) return;
    const hit = n.filter(a => w.some(b => near(a, b) || near(a + 's', b) || near(a, b + 's'))).length, s = hit / n.length >= .5 ? hit + hit / n.length : 0;
    if (s > score) { score = s; best = i; }
  });
  return best;
}
function mask(text, item) {
  if (!item) return text;
  const n = norm(item.name); let put = false;
  return norm(text).map(b => n.some(a => a !== '#' && near(a, b)) ? (put ? '' : (put = true, 'itemx')) : b).filter(Boolean).join(' ');
}
const sectionsIn = text => {
  const t = norm(text).join(' ');
  return SECTIONS.map(([id, re]) => ({ id, at: t.search(re) })).filter(x => x.at >= 0).sort((a, b) => a.at - b.at).map(x => x.id);
};

// Take the wanted words out of "change the headline to ... " or "headline ... kar do".
const START = new Set('please can could you i want to change make set the a our my shop shops store restaurant dukaan dukan ki ka ke name naam headline heading title top text line big bari bada bara upar wali wala badal write put call rename use address pata area location story kahani about section part it we are moved new add likho likhein no now ab bhai yaar plz zara hamara hamari hamare baare is isko should be sab se دکان سب سے کا کی کے نام بڑی اوپر والی لائن لکھیں لکھو سرخی ہیڈلائن پتہ ایڈریس کہانی ہمارا ہمارے ہماری بارے ہم اب براہ کرم میں'.split(' '));
const STOP = new Set('to as say says saying called ko with into کو'.split(' ')), SOFT = new Set('is be hai it us mein me main in at ہے میں'.split(' '));
const END = new Set('kar karo kr do dein den de karein kardo krdo rakho rakhein rakh likho likh likhein hai mein main hain please now plz yaar thanks کر دیں دو کریں کرو رکھیں رکھو لکھیں لکھ لکھو ہے ہیں میں پلیز'.split(' '));
function words(text) {
  const q = /["“”«]([^"“”«»]+)["“”»]/.exec(text); if (q) return q[1].trim();
  const c = /^[^:]{2,30}:\s*(\S.*)$/.exec(text); if (c) return c[1].trim();
  text = text.replace(/\s+(at the top|as (the|a|our) (headline|title|name|heading|story)|in the (story|headline))\s*[.!]*$/i, '');
  let w = text.trim().split(/\s+/); const n = x => norm(x)[0] || '';
  while (w.length) {
    const a = n(w[0]);
    if (STOP.has(a)) { w.shift(); while (w.length && /^(in|at)$/.test(n(w[0]))) w.shift(); break; }
    if (SOFT.has(a)) { w.shift(); while (w.length && /^(in|at)$/.test(n(w[0]))) w.shift(); if (!START.has(n(w[0] || '')) && !STOP.has(n(w[0] || ''))) break; continue; }
    if (!START.has(a)) break;
    w.shift();
  }
  while (w.length && END.has(n(w[w.length - 1]))) w.pop();
  w = w.join(' ').replace(/^[\s:,\-–]+|[\s:,\-–]+$/g, '');
  return w && w[0].toUpperCase() + w.slice(1);
}
function times(text) {
  const t = digits(text.toLowerCase());
  if (/24\s*(hours?|hrs?|ghant|گھنٹ|\/)/.test(t)) return ['00:00', '00:00'];
  const all = [...t.matchAll(/(\d{1,2})(?:[:.](\d\d))?\s*(a\.?m|p\.?m|صبح|شام|رات)?/g)].filter(m => +m[1] <= 24).slice(0, 2);
  const only = /clos|band|بند/.test(t) && all.length === 1;
  const out = all.map((m, i) => {
    let h = +m[1]; const end = i === 1 || only, s = (m[3] || '')[0];
    if (s === 'p' || s === 'ش') { if (h < 12) h += 12; } else if (s === 'a' || s === 'ص') { if (h === 12) h = 0; }
    else if (h <= 12) { if (end) h = h === 12 ? 0 : h <= 4 && (only || +all[0][1] >= 11) ? h : h + 12; else if (h <= 6 && h > 0) h += 12; }
    return String(h % 24).padStart(2, '0') + ':' + (m[2] || '00');
  });
  return only ? [null, out[0]] : [out[0], out[1] || null];
}

/* ---------- Make one change. Returns what to say, or null when it did not understand. ---------- */
function change(text, d, photos, forced) {
  const items = makeSite.products(d.sells || ''), hit = findItem(text, items), item = items[hit];
  let { kind, sure } = sort(mask(text, item));
  if (forced) kind = forced;
  const t = norm(text).join(' '), nums = digits(text).match(/\d[\d,]*(?:\.\d+)?/g) || [], secs = sectionsIn(text), tw = d.tw = d.tw || {};
  const color = COLORS.map(c => [c[0], t.search(c[1])]).filter(c => c[1] >= 0).sort((a, b) => b[1] - a[1])[0], hex = /#[0-9a-f]{6}\b/i.exec(text), look = LOOKS.find(l => l[1].test(t));
  const card = d.kind === 'card', say = (key, more) => ({ key, sure, ...more });
  if (hex || (/^(dark|light)$/.test(kind) && color && !/^#(111111|FFFFFF)$/.test(color[0]))) kind = 'color';
  if (kind === 'round' && /\b(no|not|dont|remove|without|mat|nahi|hata)\b|نہیں|مت|ہٹا/.test(t)) kind = 'square';
  if (kind === 'none' || (sure < .4 && !forced)) return null;
  // The words in the request can settle a close call.
  if (kind === 'add' && !nums.length && sure < .6) return null;
  if (kind === 'price' && !item && nums.length) return null;
  if (kind === 'add' && !nums.length && secs.length && !/also|sell|bhi|بھی|شامل/.test(t)) kind = 'show';
  if (card && /^(up|down|hide|show|price|add|hours|story|photoup|photodown)$/.test(kind)) return say('notCard');
  const save = list => { d.sells = makeSite.lines(list); };
  switch (kind) {
    case 'dark': tw.dark = 1; delete tw.light; delete tw.bg; return say('dark');
    case 'light': tw.light = 1; delete tw.dark; delete tw.bg; return say('light');
    case 'color': {
      const value = hex ? hex[0] : color && color[0];
      if (value && /background|پس منظر|بیک گراؤنڈ/.test(t)) {
        delete tw.dark; delete tw.light; delete tw.bg;
        if (value === '#111111') tw.dark = 1; else if (value === '#FFFFFF') tw.light = 1; else tw.bg = value;
      } else tw.main = value || COLORS[(COLORS.findIndex(c => c[0] === tw.main) + 1) % 7][0];
      return say('color');
    }
    case 'style': case 'better': {
      d.look = look && kind === 'style' && look[0] !== d.look ? look[0] : CYCLE[(CYCLE.indexOf(d.look) + 1) % 4];
      delete tw.main; delete tw.bg; delete tw.dark; delete tw.light;
      return say(kind, { to: 'top' });
    }
    case 'textup': tw.k = Math.min(1.45, (tw.k || 1) + .15); return say('textup');
    case 'textdown': tw.k = Math.max(.7, (tw.k || 1) - .15); return say('textdown');
    case 'photoup': tw.cols = 1; return say('photoup', { to: 'menu' });
    case 'photodown': tw.cols = 3; return say('photodown', { to: 'menu' });
    case 'round': tw.r = 28; return say('round');
    case 'square': tw.r = 0; return say('square');
    case 'up': case 'down': {
      const of = { map: 'visit', hours: 'visit', share: 'visit' }, [a, b] = [...new Set(secs.map(s => of[s] || s))].filter(s => ORDER.includes(s));
      if (!a) return say('which');
      if (a === 'photos' && photos <= items.length + 1) return say('noPhotos');
      if (a === 'about' && !d.about) return say('needStory');
      const list = (tw.order || ORDER).filter(s => s !== a), was = (tw.order || ORDER).indexOf(a);
      const edge = /\b(top|first|sab|pehle|bottom|last|end|aakhir|akhir)\b|سب|پہلے|آخر/.test(t);
      let at = b ? list.indexOf(b) + (kind === 'down' ? 1 : 0) : edge ? (kind === 'up' ? 0 : list.length) : was + (kind === 'up' ? -1 : 1);
      // Step over parts that are not on the website, so the move can be seen.
      const seen = s => !(s === 'about' && !d.about) && !(s === 'photos' && photos <= items.length + 1) && !(tw.hide || []).includes(s);
      if (!b && !edge) while (at > 0 && at < list.length && !seen(list[kind === 'up' ? at : at - 1])) at += kind === 'up' ? -1 : 1;
      list.splice(Math.max(0, Math.min(list.length, at)), 0, a); tw.order = list;
      return say('moved', { to: a });
    }
    case 'hide':
      if (item && !(secs.length && !norm(item.name).some(n => t.includes(n)))) { items.splice(hit, 1); save(items); return say('removed', { name: item.name, to: 'menu' }); }
      if (!secs.length) return say('which');
      tw.hide = [...new Set([...(tw.hide || []), secs[0]])]; return say('hidden');
    case 'show':
      if (!secs.length) return say('which');
      if (secs[0] === 'about' && !d.about) return say('needStory');
      if (secs[0] === 'hours' && !d.from) return say('needHours');
      if (secs[0] === 'photos' && photos <= items.length + 1) return say('noPhotos');
      tw.hide = (tw.hide || []).filter(s => s !== secs[0]); return say('shown', { to: secs[0] });
    case 'headline': { const w = words(text); if (!w) return say('needLine'); d[card ? 'offer' : 'line'] = w.slice(0, 90); return say('headline', { to: 'top' }); }
    case 'name': { const w = words(text); if (!w) return say('needName'); d.name = w.slice(0, 60); return say('name', { to: 'top' }); }
    case 'story': { const w = words(text); if (!w) return say('needStory'); d.about = w.slice(0, 300); tw.hide = (tw.hide || []).filter(s => s !== 'about'); return say('story', { to: 'about' }); }
    case 'area': { const w = words(text); if (!w) return say('needArea'); d.area = w.slice(0, 80); return say('area', { to: 'visit' }); }
    case 'price':
      if (!item || !nums.length) return say('needPrice');
      item.price = +nums[nums.length - 1].replace(/,/g, ''); save(items); return say('price', { name: item.name, to: 'menu' });
    case 'add': {
      const rest = text.replace(/^\s*(please|can you|could you|now|just|ok|and)\s+/i, '').replace(/^\s*(also\s+)?(add|include|put|we (also )?(sell|have|do)|new item|new product|menu (mein|me)|مینو میں)\s+(a |an |the )?(new )?(product |item )?/i, '')
        .replace(/\s+(to|on) the (menu|list)\b/i, '').replace(/\s+(as well|too)\b/i, '').replace(/\b(for|at|ka|ke|ki)\s+(?=[£$]?\d)/i, '').replace(/\s*(ko|bhi)?\s*(add|shamil|likh)?\s*(kar|kr)?\s*(do|dein|den|karo|karein)?\s*$/i, '').replace(/\s*(بھی|کو)?\s*(شامل)?\s*(کر)?\s*(دیں|دو|کریں|کرو)\s*$/, '');
      const more = makeSite.products(rest.split(/,(?!\d{3}\b)|\s+(?:and|aur|اور)\s+/).join('\n')).filter(p => norm(p.name).some(x => x !== '#' && x.length > 1));
      if (!more.length || !rest.trim() || /^(another )?(item|product|thing)s?$/i.test(rest.trim())) return say('needItem');
      save(items.concat(more)); return say('added', { name: more.map(p => p.name).join(', '), to: 'menu' });
    }
    case 'phone': { const m = /\+?\d[\d\s-]{6,}\d/.exec(digits(text)); if (!m) return say('needPhone'); d.phone = m[0].trim(); return say('phone', { to: 'visit' }); }
    case 'hours': { const [a, b] = times(text); if (!a && !b) return say('needHours'); if (a) d.from = a; if (b) d.to = b; tw.hide = (tw.hide || []).filter(s => s !== 'hours'); return say(d.from && d.to ? 'hours' : 'needHours', { to: 'visit' }); }
    case 'lang': {
      const l = /roman|رومن/.test(t) ? 'roman' : /english|angrezi|انگریزی|انگلش/.test(t) ? 'english' : /urdu|اردو/.test(t) ? 'urdu' : '';
      if (!l) return say('needLang'); d.text = l; return say('lang', { to: 'top' });
    }
    case 'mainphoto': return photos < 2 ? say('noPhotos') : say('mainphoto', { photo: nums.length ? +nums[0] : 0, to: 'top' });
    case 'undo': return say('undo');
    case 'reset': return say('reset');
  }
  return null;
}

// "make it dark and move the photos up" is two requests, unless the words are the shop's own text.
function run(text, d, photos) {
  text = text.trim().slice(0, 400);
  const items = makeSite.products(d.sells || ''), whole = sort(mask(text, items[findItem(text, items)])).kind, parts = text.split(/\s*(?:[,،;۔]|\.\s|\s(?:and then|and|then|aur|phir|اور|پھر)\s)\s*/i).filter(p => norm(p).length);
  if (parts.length > 1 && !/^(headline|name|area|story|hours|add|phone)$/.test(whole)) {
    const each = parts.map(p => sort(mask(p, items[findItem(p, items)])));
    const looks = each.filter(e => /^(style|better)$/.test(e.kind)).length, sizes = each.filter(e => /^(text|photo)(up|down)$/.test(e.kind)).length;
    if (looks < 2 && sizes < 2 && each.every(e => e.sure > .55 && !/^(none|undo|reset|headline|name|area|story)$/.test(e.kind))) return parts.map(p => change(p, d, photos)).filter(Boolean);
  }
  const one = change(text, d, photos);
  return one ? [one] : [];
}
return { run, sort };
})();
