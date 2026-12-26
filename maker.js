/* Turns the shop's details into a finished one-page website or offer card.
   Everything happens in the visitor's browser. Photos are named photo1.jpg,
   photo2.jpg and so on; index.html swaps in the real ones. */
window.makeSite = (() => {
'use strict';
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = n => n.toLocaleString('en', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const digits = t => String(t).replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15);

function phone(t) {
  let n = digits(t).replace(/\D/g, '').replace(/^00/, '');
  if (/^03\d{9}$/.test(n)) n = '92' + n.slice(1);
  else if (/^0[127]\d{9}$/.test(n)) n = '44' + n.slice(1);
  return n.length > 7 ? n : '';
}
// "Chicken biryani 350" becomes a name and a price. A line without a price is fine too,
// and a line that ends with ":" starts a new part of the menu.
function products(text) {
  text = digits(text).trim();
  // One short line without prices, such as "karahi, biryani and naan", is a list.
  if (!/[\n\d]/.test(text)) text = text.replace(/\s*[,،]\s*|\s+(?:and|aur|اور)\s+/gi, '\n');
  let group = '';
  return text.split('\n').map(line => {
    line = line.replace(/^[\s•*\-–]+/, '').trim();
    if (/^[^\d]*[:：]$/.test(line)) { group = line.slice(0, -1).trim(); return null; }
    const m = /^(.*?)[\s\-–—:=,.…]+(rs\.?|pkr|₨|£|\$|€|روپے)?\s*(\d[\d,]*(?:\.\d+)?)\s*(rs\.?|pkr|₨|روپے|\/-)?$/i.exec(line);
    if (!m || !m[1].trim()) return { name: line, price: 0, sign: '', group };
    return { name: m[1].trim(), price: +m[3].replace(/,/g, ''), sign: /[£$€]/.test(m[2] || '') ? m[2] : '', group };
  }).filter(p => p && p.name).slice(0, 200);
}
// The same list as text again, for the form.
const lines = list => list.map((p, i) => (p.group && p.group !== (list[i - 1] || {}).group ? p.group + ':\n' : '') + p.name + (p.price ? ' ' + p.sign + p.price : '')).join('\n');

/* ---------- Changes asked for after the website was made (d.tw) ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
const lum = h => rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
const on = h => contrast(h, '#111111') > contrast(h, '#ffffff') ? '#111111' : '#ffffff';
// Shift a colour until it can be read on the background.
const fit = (h, bg) => { const to = lum(bg) > .3 ? '#000000' : '#ffffff'; for (let i = 0; i < 12 && contrast(h, bg) < 3.2; i++) h = mix(h, to, .12); return h; };
function changes(d, css) {
  const tw = d.tw || {}; let out = '';
  if (tw.k) out += ':root{--k:' + tw.k.toFixed(2) + '}';
  if (Number.isFinite(tw.r)) out += ':root{--r:' + tw.r + 'px}.card img,.hero img{border-radius:' + (tw.r ? '' : '0!important') + '}.btn,.add,.basket{border-radius:' + (tw.r ? 99 : 0) + 'px}' + (tw.r && d.look === 'bold' ? '.hero img{border-radius:28px}' : '');
  if (tw.cols === 1) out += '@media(max-width:799px){.cards{grid-template-columns:1fr}.cards .card:nth-child(n){grid-column:auto}.cards .card:nth-child(n) img{aspect-ratio:1}}@media(min-width:800px){.cards{grid-template-columns:1fr 1fr}}';
  if (tw.cols === 3) out += '.cards{grid-template-columns:repeat(3,minmax(0,1fr))}.cards .card:nth-child(n){grid-column:auto}.cards .card:nth-child(n) img{aspect-ratio:4/5}.card .p{flex-wrap:wrap}@media(min-width:800px){.cards{grid-template-columns:repeat(5,1fr)}}';
  if (!tw.dark && !tw.light && !tw.bg && !tw.main) return out;
  const v = {}; css.replace(/--(bg|ink|main|pop|soft):(#[0-9a-f]{3,6})/gi, (_, k, x) => { v[k] = x.length === 4 ? '#' + [...x.slice(1)].map(c => c + c).join('') : x; });
  if (tw.dark) { v.bg = d.look === 'premium' ? '#050706' : mix('#101010', tw.main || v.main, .1); v.ink = '#F6F1E8'; }
  if (tw.light) { v.bg = d.look === 'premium' ? '#FBF7EF' : '#FFFFFF'; v.ink = d.look === 'premium' ? '#1B1712' : v.ink; }
  if (tw.bg) { v.bg = tw.bg; v.ink = on(tw.bg); }
  if (tw.main) { v.main = tw.main; if (d.look === 'premium') v.pop = tw.main; }
  v.soft = mix(v.bg, v.ink, .08); v.main = fit(v.main, v.bg);
  const pop = fit(v.pop, v.bg);
  out += ':root{--bg:' + v.bg + ';--ink:' + v.ink + ';--main:' + v.main + ';--on:' + on(v.main) + ';--pop:' + v.pop + ';--soft:' + v.soft + '}';
  return out + { fresh: '.how,.hero .btn{color:' + on(v.pop) + '}.bar.on{color:var(--on)}',
    premium: '.hero.pic,.haspic .bar:not(.on){color:#F1E9DA}.hero .btn{color:var(--on)}.tick{color:var(--main)}',
    bold: '.hero,.bar:not(.on){color:' + on(v.pop) + '}.how{color:var(--on)}.tick{color:' + (contrast(v.pop, v.ink) < 3 ? 'var(--bg)' : 'var(--pop)') + '}',
    warm: '.how{color:' + on(v.pop) + '}.tick{color:' + pop + '}' }[d.look];
}

const T = {
  urdu: {
    order: 'WhatsApp پر آرڈر کریں', msg: 'WhatsApp کریں', menu: 'ہمارے پاس کیا ہے', add: 'شامل کریں', send: 'آرڈر بھیجیں', items: 'چیزیں',
    how: 'آرڈر کیسے کریں؟', h1: 'چیزیں چنیں', h2: 'WhatsApp پر بھیجیں', h3: 'دکان جواب دے گی', photos: 'تصویریں', visit: 'دکان پر آئیں',
    way: 'راستہ دیکھیں', share: 'دوستوں کو بھیجیں', open: 'ابھی کھلا ہے', shut: 'ابھی بند ہے', hours: 'اوقات', hello: 'السلام علیکم! میرا آرڈر:', total: 'کل', cur: 'روپے ', about: 'دکان کے بارے میں', top: 'اوپر جائیں', offer: 'خاص آفر', call: 'ابھی پیغام کریں',
    lines: { food: ['بھوک لگی ہے؟', 'اپنی پسند چنیں اور آرڈر بھیج دیں۔'], grocery: ['گھر کا سودا، ایک پیغام پر۔', 'فہرست بنائیں اور WhatsApp کر دیں۔'], clothes: ['نیا جوڑا، نئی بات۔', 'دیکھیں، پسند کریں، پوچھ لیں۔'], beauty: ['آج کا دن آپ کا ہے۔', 'اپنا وقت WhatsApp پر طے کریں۔'], repair: ['خراب ہے؟ دکھا دیں۔', 'تصویر بھیجیں اور قیمت پوچھ لیں۔'], other: ['آئیں، دیکھیں، پسند کریں۔', 'جو چاہیے، WhatsApp پر پوچھ لیں۔'] }
  },
  roman: {
    order: 'WhatsApp par order karein', msg: 'WhatsApp karein', menu: 'Hamare paas kya hai', add: 'Shamil karein', send: 'Order bhejein', items: 'cheezein',
    how: 'Order kaise karein?', h1: 'Cheezein chunein', h2: 'WhatsApp par bhejein', h3: 'Dukaan jawab degi', photos: 'Tasveerein', visit: 'Dukaan par aayein',
    way: 'Raasta dekhein', share: 'Doston ko bhejein', open: 'Abhi khula hai', shut: 'Abhi band hai', hours: 'Timing', hello: 'Assalam o alaikum! Mera order:', total: 'Total', cur: 'Rs ', about: 'Dukaan ke baare mein', top: 'Upar jayein', offer: 'Khaas offer', call: 'Abhi message karein',
    lines: { food: ['Bhook lagi hai?', 'Apni pasand chunein aur order bhej dein.'], grocery: ['Ghar ka sauda, ek message par.', 'List banayein aur WhatsApp kar dein.'], clothes: ['Naya jora, nayi baat.', 'Dekhein, pasand karein, pooch lein.'], beauty: ['Aaj ka din aap ka hai.', 'Apna waqt WhatsApp par tay karein.'], repair: ['Kharab hai? Dikha dein.', 'Tasveer bhejein aur qeemat pooch lein.'], other: ['Aayein, dekhein, pasand karein.', 'Jo chahiye, WhatsApp par pooch lein.'] }
  },
  english: {
    order: 'Order on WhatsApp', msg: 'Message us', menu: 'What we have', add: 'Add', send: 'Send order', items: 'items',
    how: 'How to order', h1: 'Pick what you want', h2: 'Send it on WhatsApp', h3: 'The shop replies', photos: 'Photos', visit: 'Visit the shop',
    way: 'Get directions', share: 'Send to a friend', open: 'Open now', shut: 'Closed now', hours: 'Hours', hello: 'Hello! My order:', total: 'Total', cur: 'Rs ', about: 'About the shop', top: 'Back to top', offer: 'Special offer', call: 'Message us now',
    lines: { food: ['Hungry yet?', 'Pick what you like and send the order.'], grocery: ['Your shopping, one message away.', 'Make a list and send it on WhatsApp.'], clothes: ['New outfit, new mood.', 'Look around, pick a favourite, ask us.'], beauty: ['Today is your day.', 'Book your time on WhatsApp.'], repair: ['Broken? Show us.', 'Send a photo and ask the price.'], other: ['Come in and look around.', 'Ask for anything on WhatsApp.'] }
  }
};

/* Four designs. Each has its own fonts, shapes and first screen, not only colours. */
const LOOKS = {
  fresh: { font: 'Bricolage+Grotesque:wght@400;800', head: "'Bricolage Grotesque'", body: "'Bricolage Grotesque'", css: `
:root{--bg:#F3F7EA;--ink:#10291A;--main:#17693A;--on:#F3F7EA;--pop:#FFC73B;--soft:#DDEBCB;--r:26px}
.hero{background:var(--main);color:var(--on);padding:92px 20px 0;border-radius:0 0 40px 40px}
.hero .t{max-width:1100px;margin:auto}.hero img{width:100%;max-width:1100px;margin:34px auto -70px;aspect-ratio:4/5;border-radius:var(--r);transform:rotate(-1.5deg)}
.hero.pic{margin-bottom:86px}.hero:not(.pic){padding-bottom:56px}
.hero .btn{background:var(--pop);color:var(--ink)}.bar{color:var(--on)}.bar.on{background:var(--main)}
.tick{color:var(--main)}.tick b:nth-child(even){color:var(--ink)}
.how{background:var(--pop);color:var(--ink);border-radius:40px;margin-inline:12px}
@media(min-width:800px){.hero{padding-top:120px}.hero img{aspect-ratio:16/8}}` },
  premium: { font: 'Cormorant+Garamond:wght@500;600&family=Jost:wght@400;500', head: "'Cormorant Garamond'", body: 'Jost', css: `
:root{--bg:#0E1412;--ink:#F1E9DA;--main:#C8A15B;--on:#0E1412;--pop:#C8A15B;--soft:#18211E;--r:0px}
h1,h2,h3{font-weight:500}.hero{min-height:100svh;display:flex;align-items:flex-end;padding:100px 22px 54px}
.hero img{position:absolute;inset:0;width:100%;height:100%}.hero.pic::after{content:"";position:absolute;inset:0;background:linear-gradient(#0E141266,#0E141200 30%,#0E1412f2 88%)}
.hero .t{position:relative;z-index:1;max-width:1100px;width:100%;margin:auto auto 0}
.tick{border-block:1px solid #C8A15B55;font-weight:500;color:var(--main)}
.cards{gap:34px 16px}.card{border-bottom:1px solid #C8A15B55;padding-bottom:14px}.row{border-color:#C8A15B55}
.card:nth-child(3n+1),.card:nth-child(3n+2):last-child{grid-column:1/-1}.card:nth-child(3n+1) img,.card:nth-child(3n+2):last-child img{aspect-ratio:5/4}
.how{border-block:1px solid #C8A15B55}.btn{border-radius:0}.add{border-radius:0}
@media(min-width:800px){.card:nth-child(n){grid-column:auto}.card:nth-child(n) img{aspect-ratio:4/5}}` },
  bold: { font: 'Archivo+Black&family=Archivo:wght@400;700', head: "'Archivo Black'", body: 'Archivo', css: `
:root{--bg:#fff;--ink:#101010;--main:#E1002A;--on:#fff;--pop:#FFE03D;--soft:#F1F1EE;--r:0px}
h1,h2,h3{font-weight:400}.ltr h1,.ltr h2{text-transform:uppercase}
.hero{background:var(--pop);padding:86px 16px 0}.hero .t{max-width:1100px;margin:auto}
.hero h1{margin-bottom:18px}
.hero.pic .in{display:flex;flex-direction:column}.hero img{width:100%;aspect-ratio:1;border:4px solid var(--ink)}
.hero .sub{margin-top:18px}.hero .btn{margin-bottom:34px}
.tick{background:var(--ink);color:var(--pop)}.card img{border:4px solid var(--ink)}.row{border-width:3px;border-color:var(--ink)}
.how{background:var(--main);color:#fff}.btn,.add{border-radius:0}.basket{border-radius:0}
@media(min-width:800px){.hero img{aspect-ratio:16/8}}` },
  warm: { font: 'Young+Serif&family=Figtree:wght@400;700', head: "'Young Serif'", body: 'Figtree', css: `
:root{--bg:#FFF0DC;--ink:#3A1A12;--main:#B2361D;--on:#FFF0DC;--pop:#1D5C5A;--soft:#FADDB8;--r:22px}
h1,h2,h3{font-weight:400}.hero{padding:88px 20px 20px;text-align:center}
.hero .t{max-width:900px;margin:auto}.hero .btns{justify-content:center}.hero h1{color:var(--main)}
.hero .in{display:flex;flex-direction:column-reverse;gap:26px}.hero img{width:min(100%,460px);margin:auto;aspect-ratio:4/5;border-radius:999px 999px var(--r) var(--r);outline:2px solid var(--main);outline-offset:9px}
.card img{border-radius:999px 999px var(--r) var(--r)}.card{text-align:center}.card .p{justify-content:center;flex-wrap:wrap}
.tick{color:var(--pop)}.how{background:var(--pop);color:var(--on);border-radius:48px 48px 0 0}
@media(min-width:800px){.hero .in{flex-direction:row;align-items:center;text-align:start}.hero .in>*{flex:1}.hero .btns{justify-content:flex-start}}` }
};

const BASE = `*{box-sizing:border-box}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 calc(18px*var(--k,1))/1.5 var(--body),system-ui,sans-serif;overflow-x:hidden}
img{display:block;object-fit:cover;max-width:100%}button,a{font:inherit;color:inherit}button{cursor:pointer}
h1,h2,h3,p{margin:0}h1,h2,h3{font-family:var(--head),serif;text-wrap:balance;overflow-wrap:break-word}
h1{font-size:calc(clamp(50px,15vw,150px)*var(--k,1));line-height:.95;letter-spacing:-.02em}
h2{font-size:calc(clamp(36px,9vw,76px)*var(--k,1));line-height:1;letter-spacing:-.01em;margin-bottom:28px}h3{font-size:calc(20px*var(--k,1));line-height:1.2}
.bar{position:fixed;z-index:5;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;transition:background .3s}
.bar.on{background:var(--bg)}.bar b{font-family:var(--head),serif;font-size:20px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.now{flex:none;font-size:14px;font-weight:700;display:flex;gap:7px;align-items:center}.now::before{content:"";width:9px;height:9px;border-radius:9px;background:#e33}.now.yes::before{background:#2fd06b}
.hero{position:relative}.sub{font-size:calc(clamp(19px,4.6vw,26px)*var(--k,1));line-height:1.4;margin:16px 0 0;max-width:30em}.warmc{margin-inline:auto}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:58px;padding:8px 26px;border:0;border-radius:99px;background:var(--main);color:var(--on);font-weight:700;font-size:18px;text-decoration:none}
.btn.line{background:none;color:inherit;box-shadow:inset 0 0 0 2px currentColor}.btn:active{transform:scale(.98)}
.btn:focus-visible,.add:focus-visible,.pics button:focus-visible{outline:3px solid currentColor;outline-offset:3px}
.tick{overflow:hidden;white-space:nowrap;padding:16px 0;font:700 clamp(24px,6vw,40px)/1.5 var(--head),serif;direction:ltr}
.tick div{display:inline-block;animation:go 40s linear infinite}.tick b{font-weight:inherit;margin:0 .5em}@keyframes go{to{transform:translateX(-50%)}}
section{padding:64px 20px}.in{max-width:1100px;margin:auto}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:26px 12px}.card{min-width:0}.card img{width:100%;aspect-ratio:4/5;border-radius:var(--r);margin-bottom:12px}
.card h3{overflow-wrap:anywhere}@media(max-width:799px){.card:nth-child(odd):last-child{grid-column:1/-1}.card:nth-child(odd):last-child img{aspect-ratio:5/4}}.p{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px}
.add{flex:none;min-width:48px;min-height:48px;padding:0 12px;border:0;border-radius:99px;background:var(--main);color:var(--on);font-weight:700;font-size:22px;line-height:1}
.rows{margin-top:30px}.row{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid;border-color:color-mix(in srgb,currentColor 25%,transparent)}.row h3{flex:1;min-width:0;overflow-wrap:anywhere;font-size:calc(21px*var(--k,1))}
.g{margin:34px 0 4px;font-size:calc(28px*var(--k,1));color:var(--main)}
.steps{list-style:none;margin:0;padding:0;display:grid;gap:22px}.steps li{display:flex;gap:18px;align-items:center;font:400 clamp(24px,6vw,34px)/1.25 var(--head),serif}.steps i{flex:none;font-style:normal;font-size:1.9em;line-height:1;min-width:1em;opacity:.55}
.about p{font-size:calc(clamp(22px,5.4vw,34px)*var(--k,1));line-height:1.4;max-width:26em;white-space:pre-line}
.pics{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pics button{padding:0;border:0;background:none}.pics img{width:100%;height:100%;aspect-ratio:1;border-radius:var(--r)}.pics button:nth-child(5n+1){grid-column:1/-1}.pics button:nth-child(5n+1) img{aspect-ratio:4/3}
.pics button:nth-child(5n+2):last-child,.pics button:nth-child(5n+4):last-child{grid-column:1/-1}
.visit{background:var(--soft)}.big{font:400 clamp(26px,7vw,48px)/1.25 var(--head),serif;overflow-wrap:break-word}.visit iframe{display:block;width:100%;height:320px;border:0;border-radius:var(--r);margin-top:28px}
footer{padding:34px 20px 120px;text-align:center}
.basket{position:fixed;z-index:6;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));max-width:560px;margin:auto;background:#128C4A;color:#fff;border:0;border-radius:99px;min-height:64px;padding:8px 24px;display:flex;justify-content:space-between;align-items:center;gap:12px;font-weight:700;font-size:16px;line-height:1.4;box-shadow:0 8px 30px #0005;text-align:start}
.basket[hidden]{display:none}dialog{border:0;padding:0;background:none;max-width:100vw;max-height:100dvh}dialog img{max-width:96vw;max-height:88dvh;object-fit:contain}dialog::backdrop{background:#000d}
@media(min-width:800px){.cards,.pics{grid-template-columns:repeat(3,1fr);gap:34px 20px}.steps{grid-template-columns:repeat(3,1fr)}section{padding:96px 32px}.pics button:nth-child(5n+1){grid-column:span 2}.rows{columns:2;column-gap:48px}.row{break-inside:avoid}.g{break-after:avoid}}
@media(prefers-reduced-motion:reduce){.tick div{animation:none}html{scroll-behavior:auto}}`;

const URDU = `body{line-height:2.1}h1{font-size:calc(clamp(40px,11.5vw,100px)*var(--k,1));line-height:1.85;letter-spacing:0}h2{font-size:calc(clamp(30px,8vw,58px)*var(--k,1));line-height:1.9;letter-spacing:0;margin-bottom:14px}h3{font-size:calc(18px*var(--k,1));line-height:2.1}.row h3{font-size:calc(19px*var(--k,1))}.bar b{line-height:2.1;font-size:18px}.sub{line-height:2.1;margin-top:0}.big,.steps li,.about p{line-height:2}.tick{line-height:2.2;padding:4px 0}.btn{line-height:1.9;padding:4px 26px}.hero h1{margin-bottom:0!important}.now{line-height:2}.price{direction:rtl}`;

// Runs in the finished website: basket, open or closed, photo viewer, share.
function live(D) {
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const bar = $('.bar'), top = () => bar.classList.toggle('on', scrollY > 60);
  addEventListener('scroll', top, { passive: true }); top();
  if (D.from && D.to) {
    const min = t => +t.slice(0, 2) * 60 + +t.slice(3), a = min(D.from), b = min(D.to);
    const tick = () => {
      const d = new Date(), n = d.getHours() * 60 + d.getMinutes(), yes = a < b ? n >= a && n < b : a === b || n >= a || n < b;
      const el = $('.now'); el.textContent = yes ? D.open : D.shut; el.classList.toggle('yes', yes);
    };
    tick(); setInterval(tick, 30000);
  }
  const cart = {}, basket = $('.basket');
  const money = (n, p) => (p.sign || D.cur) + n.toLocaleString('en', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  // No total when prices are in different currencies.
  const sum = () => new Set(Object.keys(cart).filter(i => D.items[i].price).map(i => D.items[i].sign)).size > 1 ? 0 : Object.keys(cart).reduce((t, i) => t + cart[i] * D.items[i].price, 0);
  const priced = () => D.items[Object.keys(cart).find(i => D.items[i].price)];
  const drawCart = () => {
    const count = Object.values(cart).reduce((a, b) => a + b, 0);
    if (!basket) return;
    basket.hidden = !count;
    if (count) { basket.children[0].textContent = count + ' ' + D.word + (sum() ? ' · ' + money(sum(), priced()) : ''); }
  };
  all('.add').forEach(b => b.addEventListener('click', () => {
    const i = b.dataset.i; cart[i] = (cart[i] || 0) + 1; b.textContent = '+' + cart[i]; drawCart();
  }));
  if (basket) basket.addEventListener('click', () => {
    const lines = Object.keys(cart).map(i => cart[i] + ' × ' + D.items[i].name + (D.items[i].price ? ' (' + money(D.items[i].price * cart[i], D.items[i]) + ')' : ''));
    if (sum()) lines.push(D.total + ': ' + money(sum(), priced()));
    open('https://wa.me/' + D.wa + '?text=' + encodeURIComponent(D.hello + '\n' + lines.join('\n')), '_blank', 'noopener');
  });
  const box = $('dialog');
  all('.pics button').forEach(b => b.addEventListener('click', () => { box.firstElementChild.src = b.firstElementChild.src; box.showModal(); }));
  if (box) box.addEventListener('click', () => box.close());
  const share = $('.share');
  if (share) share.addEventListener('click', () => {
    const url = /^http/.test(location.href) ? location.href : '', text = document.title;
    const wa = () => open('https://wa.me/?text=' + encodeURIComponent((text + ' ' + url).trim()), '_blank', 'noopener');
    if (navigator.share) navigator.share(url ? { title: text, url } : { text }).catch(e => { if (e.name !== 'AbortError') wa(); }); else wa();
  });
}

const clock = t => { const h = +t.slice(0, 2), m = t.slice(3); return (h % 12 || 12) + (m === '00' ? '' : ':' + m) + (h < 12 ? ' am' : ' pm'); };
const photo = (n, alt, extra = '') => '<img src="photo' + n + '.jpg" alt="' + esc(alt) + '"' + extra + '>';

function shell(d, look, w, css, body, script) {
  const urdu = d.text === 'urdu';
  const fonts = urdu ? 'Noto+Nastaliq+Urdu:wght@400;700' : look.font;
  const face = urdu ? "--head:'Noto Nastaliq Urdu';--body:'Noto Nastaliq Urdu'" : '--head:' + look.head + ';--body:' + look.body;
  return `<!DOCTYPE html>
<html lang="${urdu ? 'ur' : d.text === 'roman' ? 'ur-Latn' : 'en'}" dir="${urdu ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(d.name)}</title>
<meta name="description" content="${esc([d.name, d.area].filter(Boolean).join(', '))}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${fonts}&display=swap">
<style>
:root{${face}}
${css}
</style>
</head>
<body class="${urdu ? 'rtl' : 'ltr'}${/class="hero pic"/.test(body) ? ' haspic' : ''}">
${body}${script || ''}
</body>
</html>`;
}

/* d: { kind, name, trade, sells, line, offer, phone, area, from, to, about, text, look }, n: how many photos there are */
function make(d, n) {
  const wa = phone(d.phone || ''), w = { ...(T[d.text] || T.urdu) }, look = LOOKS[d.look] || LOOKS.fresh, items = products(d.sells || ''), hide = new Set((d.tw || {}).hide || []);
  if (/^44/.test(wa)) w.cur = '£';
  const css = look.css + changes(d, look.css), open = d.from && d.to && !hide.has('hours');
  const link = wa && 'https://wa.me/' + wa, [auto, sub] = w.lines[d.trade] || w.lines.other;
  if (d.kind === 'card') return card(d, n, w, look, wa);
  const price = p => p.price ? '<span class="price">' + esc((p.sign || w.cur) + num(p.price)) + '</span>' : '<span></span>';
  const add = i => wa ? '<button class="add" data-i="' + i + '" aria-label="' + esc(w.add + ': ' + items[i].name) + '">+</button>' : '';
  const withPic = items.slice(0, Math.max(0, n - 1)), inParts = items.some(p => p.group),
    // A menu with parts is listed in full; the ones with photos are shown first as well.
    skip = inParts ? 0 : withPic.length, rest = items.slice(skip), extra = [];
  for (let i = withPic.length + 2; i <= n; i++) extra.push(i);
  const place = [d.name, d.area].filter(Boolean).join(', '), q = encodeURIComponent(place);
  const names = items.length ? items.slice(0, 10).map(p => p.name) : [d.name];
  while (names.length < 6) names.push(...names);
  const strip = names.map(t => '<b dir="auto">' + esc(t) + '</b>').join('');
  const text = '<h1>' + esc(d.line || auto) + '</h1>', under = '<p class="sub">' + esc(sub) + '</p><div class="btns">' +
    (link ? '<a class="btn" href="' + link + '" target="_blank" rel="noopener">' + esc(w.order) + '</a>' : d.area ? '<a class="btn" href="#visit">' + esc(w.visit) + '</a>' : '') + '</div>';
  const img = n ? photo(1, d.name) : '';
  const hero = d.look === 'premium' ? img + '<div class="t">' + text + under + '</div>'
    : d.look === 'bold' ? '<div class="t">' + text + img + under + '</div>'
    : d.look === 'warm' ? '<div class="in"><div class="t">' + text + under + '</div>' + img + '</div>'
    : '<div class="t">' + text + under + img + '</div>';
  const parts = {
    menu: items.length ? `<section id="menu"><div class="in"><h2>${esc(w.menu)}</h2>
${withPic.length ? '<div class="cards">' + withPic.map((p, i) => '<div class="card">' + photo(i + 2, p.name, ' loading="lazy"') + '<h3 dir="auto">' + esc(p.name) + '</h3><div class="p">' + price(p) + add(i) + '</div></div>').join('\n') + '</div>' : ''}
${rest.length ? '<div class="rows">' + rest.map((p, i) => (p.group && p.group !== (rest[i - 1] || {}).group ? '<h3 class="g" dir="auto">' + esc(p.group) + '</h3>' : '') + '<div class="row"><h3 dir="auto">' + esc(p.name) + '</h3>' + price(p) + add(i + skip) + '</div>').join('\n') + '</div>' : ''}
</div></section>` : '',
    how: wa && items.length ? `<section class="how" id="how"><div class="in"><h2>${esc(w.how)}</h2><ol class="steps">${[w.h1, w.h2, w.h3].map((t, i) => '<li><i>' + (i + 1) + '</i>' + esc(t) + '</li>').join('')}</ol></div></section>` : '',
    about: d.about ? `<section class="about" id="about"><div class="in"><h2>${esc(w.about)}</h2><p dir="auto">${esc(d.about)}</p></div></section>` : '',
    photos: extra.length ? `<section id="photos"><div class="in"><h2>${esc(w.photos)}</h2><div class="pics">${extra.map(i => '<button aria-label="' + esc(w.photos) + ' ' + i + '">' + photo(i, d.name, ' loading="lazy"') + '</button>').join('\n')}</div></div></section>` : '',
    visit: `<section class="visit" id="visit"><div class="in"><h2>${esc(w.visit)}</h2>
<p class="big" dir="auto">${esc(d.name)}${d.area ? '<br>' + esc(d.area) : ''}</p>
${open ? '<p class="sub">' + esc(w.hours) + ': <bdi dir="ltr">' + clock(d.from) + ' – ' + clock(d.to) + '</bdi></p>' : ''}
<div class="btns">${d.area ? '<a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query=' + q + '" target="_blank" rel="noopener">' + esc(w.way) + '</a>' : ''}${link ? '<a class="btn line" href="' + link + '" target="_blank" rel="noopener">' + esc(w.msg) + '</a>' : ''}${hide.has('share') ? '' : '<button class="btn line share">' + esc(w.share) + '</button>'}</div>
${d.area && !hide.has('map') ? '<iframe title="Google Maps" loading="lazy" src="https://www.google.com/maps?q=' + encodeURIComponent(d.area) + '&amp;output=embed"></iframe>' : ''}
</div></section>`
  };
  const order = (d.tw || {}).order || ['menu', 'how', 'about', 'photos', 'visit'];
  const body = `<div class="bar"><b dir="auto">${esc(d.name)}</b>${open ? '<span class="now"></span>' : ''}</div>
<header class="hero${n ? ' pic' : ''}">${hero}</header>
${hide.has('tick') ? '' : '<div class="tick" aria-hidden="true"><div>' + strip + strip + '</div></div>'}
${order.map(s => hide.has(s) ? '' : parts[s]).filter(Boolean).join('\n')}
<footer dir="auto">${esc(d.name)}</footer>
${wa && items.length ? '<button class="basket" hidden><span></span><span>' + esc(w.send) + '</span></button>' : ''}
${extra.length && !hide.has('photos') ? '<dialog><img alt=""></dialog>' : ''}`;
  const facts = { from: open && d.from, to: open && d.to, open: w.open, shut: w.shut, cur: w.cur, word: w.items, total: w.total, hello: w.hello, wa, items };
  return shell(d, look, w, BASE + css.slice(0, look.css.length) + (d.text === 'urdu' ? URDU : '') + css.slice(look.css.length), body,
   
    '\n<script>(' + live + ')(' + JSON.stringify(facts).replace(/</g, '\\u003c') + ')<\/script>');
}

// One picture-shaped screen, made to be screenshotted and sent on WhatsApp.
function card(d, n, w, look, wa) {
  const css = `*{box-sizing:border-box}html,body{margin:0;height:100%}${look.css.split('\n')[1]}
body{background:var(--bg);color:var(--ink);font:400 18px/1.4 var(--body),system-ui,sans-serif}
.c{height:100svh;max-width:560px;margin:auto;display:flex;flex-direction:column;overflow:hidden}
.c img{display:block;width:100%;flex:1 1 0;min-height:0;object-fit:cover}
.b{flex:none;background:var(--main);color:var(--on);padding:22px 22px calc(26px + env(safe-area-inset-bottom))}.no .b{flex:1;display:flex;flex-direction:column;justify-content:center}
.k{display:inline-block;align-self:flex-start;background:var(--ink);color:var(--bg);padding:3px 14px;font-weight:700;border-radius:min(var(--r),99px);margin:0 0 12px}
h1{margin:0;font:var(--w,700) clamp(38px,${'${size}'}vw,84px)/1 var(--head),serif;overflow-wrap:break-word;text-wrap:balance}
.s{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:6px 14px;margin-top:18px;padding-top:14px;border-top:2px solid}.s b{font-size:21px;overflow-wrap:anywhere}.s div{min-width:0}.s bdi{font-weight:700;white-space:nowrap}
.rtl h1{line-height:1.85;font-size:clamp(30px,${'${sizeU}'}vw,62px)}.rtl .s,.rtl .k{line-height:2}`;
  const big = (d.offer || '').trim() || w.offer, len = [...big].length;
  const size = len < 16 ? 17 : len < 32 ? 13 : len < 60 ? 10 : 8;
  const body = `<main class="c${n ? '' : ' no'}">${n ? photo(1, d.name) : ''}<div class="b"><p class="k">${esc(w.offer)}</p><h1 dir="auto">${esc(big)}</h1>
<div class="s"><div><b dir="auto">${esc(d.name)}</b>${d.area ? '<br><span dir="auto">' + esc(d.area) + '</span>' : ''}</div>${wa ? '<div>WhatsApp<br><bdi dir="ltr">' + esc(digits(d.phone)) + '</bdi></div>' : ''}</div></div></main>`;
  return shell(d, look, w, css.replace('${size}', size).replace('${sizeU}', size * .8) + changes(d, look.css), body);
}
return { make, products, lines, phone };
})();
