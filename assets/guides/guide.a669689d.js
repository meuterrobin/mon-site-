(() => {
'use strict';
/* ---------------------------------------------------------------- outils communs des guides */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), entre = (a, b, k) => a + (b - a) * k, doux = k => { k = borne(k); return k * k * (3 - 2 * k); };
const alea = g => () => (g = (g * 16807) % 2147483647) / 2147483647;
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, mele = (a, b, k) => [entre(a[0], b[0], k), entre(a[1], b[1], k), entre(a[2], b[2], k)];
const rampe = (l, k) => { k = borne(k) * (l.length - 1); const i = Math.min(l.length - 2, k | 0); return mele(l[i], l[i + 1], k - i); };
/* une valeur rejoint sa cible en douceur, ou d'un coup si la personne a demandé moins d'animations */
const vers = (o, n, but, v, dt) => { o[n] = calme ? but : o[n] + (but - o[n]) * (1 - Math.exp(-v * dt)); return Math.abs(o[n] - but) > .002; };
function halo(c, dur = .5) { const t = document.createElement('canvas'), n = t.width = t.height = 128, x = t.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, rgba(c, 1)); g.addColorStop(dur * .4, rgba(c, .5)); g.addColorStop(dur, rgba(c, .16)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(0, 0, n, n); return t; }

const NUIT = document.documentElement.dataset.site === 'synabz';
const TON = NUIT
  ? { trait: [196, 186, 250], sourd: [122, 110, 214], lum: [255, 222, 150], or: [243, 209, 138], point: [150, 138, 232], chaud: [[196, 96, 150], [243, 160, 110], [255, 234, 180]], froid: [[96, 128, 232], [70, 98, 214]], fond: [20, 18, 53] }
  : { trait: [214, 228, 217], sourd: [98, 142, 116], lum: [255, 226, 164], or: [240, 217, 160], point: [128, 166, 142], chaud: [[206, 92, 60], [243, 150, 74], [255, 233, 176]], froid: [[88, 150, 206], [62, 116, 196]], fond: [14, 42, 33] };
const LUM = halo(TON.lum, .7), BRAISE = halo(TON.chaud[1], .8), GLACE = halo(TON.froid[0], .8);
const lumiere = (x, px, py, r, a = 1, s = LUM) => { x.globalAlpha = a; x.drawImage(s, px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; };

/* ---------- une toile dessine seulement quand on la voit ---------- */
const toiles = []; let dernier = 0, tourne = false;
class Toile {
  constructor(c) {
    this.c = c; this.x = c.getContext('2d'); this.t = 0; this.vue = false; this.sale = true; toiles.push(this);
    new ResizeObserver(() => this.taille()).observe(c);
    new IntersectionObserver(e => { this.vue = e[e.length - 1].isIntersecting; if (this.vue) { this.sale = true; marche(); } }, { rootMargin: '60px' }).observe(c);
  }
  taille() { const w = this.c.clientWidth, h = this.c.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w || !h || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.d = d; this.c.width = Math.round(w * d); this.c.height = Math.round(h * d); if (this.pose) this.pose(); this.sale = true; marche(); }
  redessine() { this.sale = true; marche(); }
}
function marche() { if (!tourne) { tourne = true; dernier = performance.now(); requestAnimationFrame(tour); } }
function tour(n) {
  const dt = borne((n - dernier) / 1000, 0, .05); dernier = n; let vivant = false;
  for (const o of toiles) {
    if (!o.vue || !o.w) continue; vivant = vivant || !calme || o.anime; if (calme && !o.sale && !o.anime) continue;
    if (!calme || o.anime) o.t += dt; o.sale = false; const x = o.x; x.setTransform(o.d, 0, 0, o.d, 0, 0); x.clearRect(0, 0, o.w, o.h); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    try { o.peint(dt); } catch (e) { console.error(e); }
  }
  if (vivant && !document.hidden) requestAnimationFrame(tour); else tourne = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) marche(); });

/* ---------- les choix d'un schéma : un bouton, son texte, son dessin ---------- */
const SCHEMAS = {};
function monte(f) {
  const nom = f.dataset.schema, c = $('canvas', f), o = SCHEMAS[nom] ? new SCHEMAS[nom](c, f) : null, B = $$('.choix button', f), T = $$('.dit > *', f);
  const choisit = (k, main) => { B.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); T.forEach(p => { const oui = p.dataset.k === k; p.classList.toggle('la', oui); p.setAttribute('aria-hidden', !oui); }); if (o && o.choisit) o.choisit(k, main); if (o && o.redessine) o.redessine(); };
  B.forEach(b => b.addEventListener('click', () => choisit(b.dataset.k, true))); if (B.length) choisit((B.find(b => b.getAttribute('aria-pressed') === 'true') || B[0]).dataset.k, false);
  const R = $('input[type=range]', f); if (R) { const lu = () => { R.style.setProperty('--v', (R.value - R.min) / (R.max - R.min) * 100 + '%'); if (o && o.regle) o.regle(+R.value); if (o && o.redessine) o.redessine(); }; R.addEventListener('input', lu); lu(); }
  f.schema = o; if (o) o.choix = choisit; return o;
}

/* ---------- l'adresse mail ouvre le guide ---------- */
const GUIDE = document.body.dataset.guide, SITE = document.documentElement.dataset.site, ENVOI = 'https://ytrjfjfeyzbzyrefyqgb.supabase.co/functions/v1/guides-inscription';
const lien = new URLSearchParams(location.search), ESSAI = lien.has('essai'); /* avec ?essai dans l'adresse, la page se referme à chaque visite */
const memoire = { lit(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, ecrit(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const F = $('#formulaire'), etat = $('#etat'), bouton = $('button[type=submit]', F); let ratees = 0, garde = '';
function ouvre(anime) {
  document.body.classList.add('ouvert'); F.hidden = true; $('#guide').hidden = false; $('#entrer').hidden = false; document.dispatchEvent(new CustomEvent('ouvert', { detail: anime })); marche(); suitLecture();
  if (anime) { document.activeElement && document.activeElement.blur(); setTimeout(() => $('#guide').scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'start' }), calme ? 0 : 950); }
}
/* une faute de frappe dans gmail.com ou hotmail.com : on propose la bonne adresse, sans l'imposer */
const PROCHES = ['gmail.com', 'hotmail.com', 'hotmail.fr', 'hotmail.be', 'outlook.com', 'outlook.fr', 'outlook.be', 'icloud.com', 'yahoo.com', 'yahoo.fr', 'skynet.be', 'telenet.be', 'laposte.net', 'orange.fr', 'wanadoo.fr'];
const CONNUS = /^((hotmail|outlook|yahoo|live|orange|gmx|msn)\.(com|[a-z]{2})|(ymail|mail|email|me|mac|proton|protonmail|aol)\.[a-z]{2,3}|free\.fr|sfr\.fr|bbox\.fr|voo\.be|proximus\.be|pm\.me)$/;
function ecart(a, b) { let l = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); l = n; } return l[b.length]; }
function mieux(m) {
  const k = m.lastIndexOf('@'), d = m.slice(k + 1).toLowerCase(); if (d.length < 6 || PROCHES.includes(d) || (CONNUS.test(d) && !/\.co$/.test(d))) return '';
  if (/^gmail\./.test(d)) return m.slice(0, k + 1) + 'gmail.com';
  const p = PROCHES.map(x => [ecart(d, x), x]).sort((a, b) => a[0] - b[0])[0]; return p[0] <= 2 ? m.slice(0, k + 1) + p[1] : '';
}
const dit = t => { etat.textContent = t; }, FAUTE = 'Vérifie ton adresse mail, il manque quelque chose.';
async function envoie() {
  const mail = F.adresse.value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(mail)) { dit(FAUTE); F.adresse.focus(); return; }
  const bon = mail !== garde && mieux(mail);
  if (bon) { garde = mail; dit(`Tu voulais dire ${bon}\u00a0? `); const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Oui, corriger'; b.addEventListener('click', () => { F.adresse.value = bon; envoie(); }); etat.append(b); return; }
  bouton.disabled = true; dit('Un instant…'); let r = null, j = null;
  try {
    r = await fetch(ENVOI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guide: GUIDE, mail, accord: F.suite.checked, accord_texte: $('.case span', F).textContent.trim(),
      mot: lien.get('mot') || '', plateforme: lien.get('plateforme') || '', video: lien.get('video') || '', site: ESSAI && /@exemple\.com$/i.test(mail) ? 'essai' : F.site.value }) }); /* ?essai avec une adresse @exemple.com : tout le trajet, sans rien enregistrer */
    j = await r.json();
  } catch (e) { /* pas de réseau */ }
  bouton.disabled = false;
  if (r && r.ok && j && j.ok) { dit(''); if (!ESSAI) { memoire.ecrit(GUIDE, '1'); memoire.ecrit(SITE + '-mail', mail); } ouvre(true); return; }
  if (r && r.status === 422) { dit(j && j.message || FAUTE); F.adresse.focus(); return; }
  if (!ESSAI && ++ratees > 1) { ouvre(true); return; } /* si le service est en panne, on ne retient pas la personne plus de deux fois */
  dit(j && j.message || "Ça n’a pas marché. Réessaie dans un instant.");
}
F.addEventListener('submit', e => { e.preventDefault(); envoie(); }); F.adresse.addEventListener('input', () => dit(''));

/* ---------- où on en est dans la lecture ---------- */
let lecture = false;
function suitLecture() {
  if (lecture) return; lecture = true; const P = $$('.partie'), ou = $('#ou'), fil = $('#fil'), L = $$('.plan a'), H = $('.haut'), O = $('.ouverture');
  const lit = () => {
    const y = innerHeight * .42; let i = -1; P.forEach((p, k) => { if (p.getBoundingClientRect().top < y) i = k; });
    const g = $('#guide').getBoundingClientRect(), k = borne((y - g.top) / Math.max(1, g.height - innerHeight * .5)); fil.style.transform = `scaleX(${k})`;
    H.classList.toggle('clair', O.getBoundingClientRect().bottom < 62); ou.textContent = i < 0 ? '' : `Partie ${i + 1} sur ${P.length}`; L.forEach((a, n) => a.classList.toggle('ici', n === i));
  };
  let attend = false; addEventListener('scroll', () => { if (!attend) { attend = true; requestAnimationFrame(() => { attend = false; lit(); }); } }, { passive: true }); addEventListener('resize', lit); lit();
}
/* ---------------------------------------------------------------- les schémas */

/* ---------- le corps, fait de points qui s'allument ou s'éteignent ---------- */
const SIL = 'M0.0 1.8C1.1 1.8 2.4 2.4 3.3 2.9C4.3 3.4 5.0 4.0 5.7 4.8C6.4 5.7 7.1 6.7 7.5 8.0C8.0 9.3 8.4 10.8 8.5 12.6C8.6 14.4 8.5 16.7 8.1 18.9C7.6 21.1 6.6 23.9 6.1 25.7C5.6 27.5 5.1 28.6 5.0 29.7C4.9 30.8 5.0 31.6 5.3 32.4C5.5 33.2 5.7 33.8 6.4 34.6C7.0 35.3 8.0 36.3 9.1 37.0C10.1 37.6 11.3 38.2 12.8 38.6C14.3 39.0 16.9 39.1 18.2 39.4C19.5 39.7 19.9 40.0 20.6 40.4C21.3 40.9 21.7 41.0 22.4 42.2C23.1 43.4 24.0 45.2 24.9 47.6C25.7 50.1 26.6 53.5 27.4 57.1C28.2 60.6 28.9 65.0 29.6 68.9C30.3 72.7 31.2 76.4 31.7 80.1C32.3 83.8 32.7 87.8 33.0 91.0C33.4 94.3 33.5 96.8 33.9 99.6C34.3 102.4 35.2 105.5 35.5 107.9C35.8 110.3 35.6 112.6 35.5 113.9C35.4 115.2 35.1 115.4 34.9 115.9C34.7 116.4 34.6 116.5 34.3 116.6C34.1 116.8 33.8 116.9 33.5 116.8C33.3 116.8 33.1 116.9 32.7 116.4C32.4 116.0 31.8 115.0 31.3 114.2C30.7 113.4 29.7 112.3 29.3 111.6C28.9 111.0 28.8 111.5 28.7 110.2C28.6 108.9 28.8 105.9 28.8 103.9C28.7 101.9 29.0 100.8 28.5 98.3C27.9 95.7 26.7 92.2 25.8 88.5C24.8 84.9 23.7 80.1 22.7 76.3C21.6 72.5 20.4 68.5 19.5 65.7C18.6 62.9 17.7 60.7 17.3 59.6C16.8 58.5 17.0 59.2 16.9 59.1C16.8 59.1 16.8 58.5 16.5 59.4C16.2 60.3 15.6 62.0 15.1 64.5C14.5 66.9 13.5 71.4 13.2 74.2C12.9 77.0 12.8 78.6 13.0 81.2C13.3 83.8 14.1 86.8 14.8 89.6C15.6 92.5 17.0 96.0 17.5 98.2C18.1 100.4 18.2 101.5 18.2 103.1C18.1 104.7 17.6 105.4 17.4 107.7C17.2 110.0 17.2 113.3 17.0 116.9C16.7 120.5 16.3 125.2 15.9 129.3C15.6 133.4 15.0 137.8 14.9 141.5C14.7 145.2 15.0 148.1 15.0 151.6C15.0 155.1 15.1 159.0 14.9 162.6C14.6 166.2 14.0 169.9 13.6 173.1C13.2 176.4 12.7 179.6 12.6 182.1C12.5 184.6 12.7 186.1 13.0 188.0C13.2 189.9 14.1 192.3 14.3 193.6C14.4 194.9 14.2 195.2 14.1 195.7C14.0 196.2 13.8 196.5 13.5 196.8C13.3 197.1 13.0 197.3 12.7 197.5C12.4 197.7 12.0 197.8 11.6 197.8C11.3 197.8 10.9 197.8 10.5 197.6C10.1 197.4 9.6 197.3 9.1 196.7C8.7 196.2 8.0 195.4 7.5 194.3C7.1 193.1 6.7 192.1 6.4 189.8C6.2 187.4 6.2 183.4 6.0 180.0C5.7 176.6 5.1 173.0 4.8 169.3C4.5 165.7 4.3 162.1 4.2 158.1C4.1 154.2 4.2 149.6 4.1 145.7C3.9 141.8 3.6 138.8 3.1 134.9C2.7 131.1 2.0 126.4 1.6 122.6C1.2 118.8 0.9 114.8 0.6 112.0C0.4 109.3 0.2 106.0 0.0 106.0C-0.2 106.0 -0.4 109.3 -0.6 112.0C-0.9 114.8 -1.2 118.8 -1.6 122.6C-2.0 126.4 -2.7 131.1 -3.1 134.9C-3.6 138.8 -3.9 141.8 -4.1 145.7C-4.2 149.6 -4.1 154.2 -4.2 158.1C-4.3 162.1 -4.5 165.7 -4.8 169.3C-5.1 173.0 -5.7 176.6 -6.0 180.0C-6.2 183.4 -6.2 187.4 -6.4 189.8C-6.7 192.1 -7.1 193.1 -7.5 194.3C-8.0 195.4 -8.7 196.2 -9.1 196.7C-9.6 197.3 -10.1 197.4 -10.5 197.6C-10.9 197.8 -11.3 197.8 -11.6 197.8C-12.0 197.8 -12.4 197.7 -12.7 197.5C-13.0 197.3 -13.3 197.1 -13.5 196.8C-13.8 196.5 -14.0 196.2 -14.1 195.7C-14.2 195.2 -14.4 194.9 -14.3 193.6C-14.1 192.3 -13.2 189.9 -13.0 188.0C-12.7 186.1 -12.5 184.6 -12.6 182.1C-12.7 179.6 -13.2 176.4 -13.6 173.1C-14.0 169.9 -14.6 166.2 -14.9 162.6C-15.1 159.0 -15.0 155.1 -15.0 151.6C-15.0 148.1 -14.7 145.2 -14.9 141.5C-15.0 137.8 -15.6 133.4 -15.9 129.3C-16.3 125.2 -16.7 120.5 -17.0 116.9C-17.2 113.3 -17.2 110.0 -17.4 107.7C-17.6 105.4 -18.1 104.7 -18.2 103.1C-18.2 101.5 -18.1 100.4 -17.5 98.2C-17.0 96.0 -15.6 92.5 -14.8 89.6C-14.1 86.8 -13.3 83.8 -13.0 81.2C-12.8 78.6 -12.9 77.0 -13.2 74.2C-13.5 71.4 -14.5 66.9 -15.1 64.5C-15.6 62.0 -16.2 60.3 -16.5 59.4C-16.8 58.5 -16.8 59.1 -16.9 59.1C-17.0 59.2 -16.8 58.5 -17.3 59.6C-17.7 60.7 -18.6 62.9 -19.5 65.7C-20.4 68.5 -21.6 72.5 -22.7 76.3C-23.7 80.1 -24.8 84.9 -25.8 88.5C-26.7 92.2 -27.9 95.7 -28.5 98.3C-29.0 100.8 -28.7 101.9 -28.8 103.9C-28.8 105.9 -28.6 108.9 -28.7 110.2C-28.8 111.5 -28.9 111.0 -29.3 111.6C-29.7 112.3 -30.7 113.4 -31.3 114.2C-31.8 115.0 -32.4 116.0 -32.7 116.4C-33.1 116.9 -33.3 116.8 -33.5 116.8C-33.8 116.9 -34.1 116.8 -34.3 116.6C-34.6 116.5 -34.7 116.4 -34.9 115.9C-35.1 115.4 -35.4 115.2 -35.5 113.9C-35.6 112.6 -35.8 110.3 -35.5 107.9C-35.2 105.5 -34.3 102.4 -33.9 99.6C-33.5 96.8 -33.4 94.3 -33.0 91.0C-32.7 87.8 -32.3 83.8 -31.7 80.1C-31.2 76.4 -30.3 72.7 -29.6 68.9C-28.9 65.0 -28.2 60.6 -27.4 57.1C-26.6 53.5 -25.7 50.1 -24.9 47.6C-24.0 45.2 -23.1 43.4 -22.4 42.2C-21.7 41.0 -21.3 40.9 -20.6 40.4C-19.9 40.0 -19.5 39.7 -18.2 39.4C-16.9 39.1 -14.3 39.0 -12.8 38.6C-11.3 38.2 -10.1 37.6 -9.1 37.0C-8.0 36.3 -7.0 35.3 -6.4 34.6C-5.7 33.8 -5.5 33.2 -5.3 32.4C-5.0 31.6 -4.9 30.8 -5.0 29.7C-5.1 28.6 -5.6 27.5 -6.1 25.7C-6.6 23.9 -7.6 21.1 -8.1 18.9C-8.5 16.7 -8.6 14.4 -8.5 12.6C-8.4 10.8 -8.0 9.3 -7.5 8.0C-7.1 6.7 -6.4 5.7 -5.7 4.8C-5.0 4.0 -4.3 3.4 -3.3 2.9C-2.4 2.4 -1.1 1.8 0.0 1.8Z';
/* zones du corps : [x, y, largeur, hauteur], en double quand il y a deux côtés */
const ZONES = [[[0, 11, 8, 9]], [[0, 16, 6.5, 5.5]], [[0, 31, 5.6, 6]], [[0, 52, 11.5, 9.5]], [[0, 77, 9.5, 9.5]], [[0, 97, 12, 8]], [[-22.5, 60, 6, 15], [22.5, 60, 6, 15]], [[-32.2, 102, 5, 12], [32.2, 102, 5, 12]], [[-9.2, 136, 8, 26], [9.2, 136, 8, 26]], [[-10, 187, 7, 11], [10, 187, 7, 11]]];
/* tête, visage, gorge, poitrine, ventre, bassin, bras, mains, jambes, pieds ; puis le rythme du cœur */
const EMOTIONS = {
  repos: [[.06, .04, .06, .2, .08, .04, .03, .02, .02, .02], 58],
  colere: [[.7, .5, .55, .95, .22, .04, .82, .95, .1, .12], 112],
  peur: [[.4, .3, .4, 1, .4, .08, .1, .16, .03, .16], 128],
  anxiete: [[.3, .2, .42, .92, .55, .08, .02, .1, -.12, .05], 96],
  tristesse: [[.12, .5, .66, .72, .06, -.1, -.6, -.56, -.8, -.72], 56],
  honte: [[.3, .95, .3, .3, .16, -.06, -.42, -.36, -.62, -.56], 90],
  degout: [[.18, .42, .95, .42, .72, .1, .04, .2, -.12, -.06], 74],
  joie: [[.85, .6, .75, .95, .74, .6, .78, .8, .72, .7], 84],
  amour: [[.6, .5, .66, 1, .84, .6, .55, .48, .1, .05], 78],
};
const semeCorps = (() => { let s; return () => { if (s) return s; /* un semis régulier, à peine dérangé, gardé dans la silhouette */
  const c = document.createElement('canvas'), x = c.getContext('2d'), p = new Path2D(SIL), r = alea(7), pas = 1.72, X = [], Y = [], Z = [], R = [], H = []; c.width = c.height = 4;
  for (let j = 0, y = 1; y < 199; y += pas * .866, j++) for (let a = -37 + (j % 2) * pas / 2; a < 37; a += pas) { const u = a + (r() - .5) * pas * .5, v = y + (r() - .5) * pas * .5; if (x.isPointInPath(p, u, v)) { X.push(u); Y.push(v); Z.push(ZONES.map(l => l.reduce((m, [cx, cy, sx, sy]) => m + Math.exp(-(((u - cx) / sx) ** 2 + ((v - cy) / sy) ** 2) * .62), 0))); R.push(.44 + r() * .2); H.push(r() * TAU); } }
  return s = { n: X.length, X, Y, Z, R, H, p }; }; })();
class Corps extends Toile {
  constructor(c) { super(c); this.a = EMOTIONS.repos[0].slice(); this.but = 'repos'; this.bpm = 58; this.ph = 0; this.cible = null; this.cadre = { bas: 200, haut: 0, place: .92 }; this.vivant = true; }
  choisit(k) { this.but = EMOTIONS[k] ? k : 'repos'; }
  pose() { const { bas, haut, place } = this.cadre; this.e = Math.min(this.h * place / (bas - haut), this.w * .94 / 76); this.ox = this.w * (this.cadre.x || .5); this.oy = this.h * (this.cadre.y || .5) - (bas + haut) / 2 * this.e; }
  avance(dt) { const [but, bpm] = EMOTIONS[this.but]; for (let i = 0; i < 10; i++) vers(this.a, i, but[i], 3.2, dt); vers(this, 'bpm', bpm, 2, dt); this.ph = (this.ph + dt * this.bpm / 60) % 1; }
  peint(dt) {
    this.avance(dt); const { x, e, ox, oy, a, ph } = this, S = semeCorps(), bat = calme ? 0 : Math.exp(-5.5 * ph), souffle = calme ? 0 : Math.sin(this.t * 1.15), N = 26, seaux = Array.from({ length: N }, () => []);
    x.globalCompositeOperation = 'lighter';
    ZONES.forEach((l, i) => { const v = a[i] * (i === 3 ? 1 + .3 * bat : 1); if (Math.abs(v) < .05) return; for (const [cx, cy, sx, sy] of l) { x.save(); x.translate(ox + cx * e, oy + cy * e); x.scale(sx * e / 20, sy * e / 20); lumiere(x, 0, 0, 58, Math.min(1, Math.abs(v)) * (v > 0 ? .5 : .36), v > 0 ? BRAISE : GLACE); x.restore(); } });
    const c = this.cible; if (c) lumiere(x, ox + c.x * e, oy + c.y * e, (16 + 16 * c.k) * e, (.35 + .5 * c.k) * c.a, LUM);
    x.globalCompositeOperation = 'source-over'; const onde = ph * 78, force = Math.max(0, a[3]) * .34 * (1 - ph);
    for (let i = 0; i < S.n; i++) {
      const z = S.Z[i], X = S.X[i], Y = S.Y[i]; let v = 0; for (let k = 0; k < 10; k++) v += a[k] * z[k];
      if (!calme && this.vivant) { const d = Math.hypot(X + 2, Y - 50) - onde; if (d > -14 && d < 14) v += force * Math.exp(-d * d / 26) * (v < 0 ? .3 : 1); v += .05 * Math.sin(this.t * 1.7 + S.H[i]); }
      if (c) v += 1.1 * c.a * (.4 + .6 * c.k) * Math.exp(-((X - c.x) ** 2 + (Y - c.y) ** 2) / (46 + 190 * c.k));
      seaux[Math.round((borne(v, -1, 1) + 1) / 2 * (N - 1))].push(i);
    }
    seaux.forEach((l, n) => { if (!l.length) return; const v = n / (N - 1) * 2 - 1, f = Math.abs(v), k = doux(f / .22);
      x.fillStyle = rgba(mele(TON.point, v > 0 ? rampe(TON.chaud, (f - .1) / .85) : rampe(TON.froid, f), k), entre(.5, 1, borne(f * 2.2))); x.beginPath();
      for (const i of l) { const Y = S.Y[i], X = S.X[i] * (1 + .012 * souffle * Math.exp(-(((Y - 56) / 18) ** 2))), r = S.R[i] * (1 + .62 * f) * e * (v < 0 ? 1 - .1 * f : 1), px = ox + X * e, py = oy + Y * e; x.moveTo(px + r, py); x.arc(px, py, r, 0, TAU); } x.fill(); });
  }
}
/* sur l'ouverture, les émotions passent l'une après l'autre */
class CorpsPasse extends Corps {
  constructor(c, f) { super(c); this.mot = $('.nomme', f); this.L = [['colere', 'Colère'], ['tristesse', 'Tristesse'], ['joie', 'Joie'], ['peur', 'Peur'], ['amour', 'Amour'], ['honte', 'Honte']]; this.i = -1; this.reste = 0; this.cadre = { bas: 200, haut: 0, place: .96 }; }
  pose() { const large = this.w > 900, bas = large ? 0 : Math.min(this.h * .46, 400); this.cadre = { bas: 200, haut: 0, place: large ? .86 : (this.h - bas - 54) / this.h, x: large ? .74 : .5, y: large ? .52 : (54 + (this.h - bas - 54) / 2) / this.h }; super.pose(); if (this.mot) { this.mot.style.left = ox(this, 44) + 'px'; this.mot.style.top = this.oy + 58 * this.e + 'px'; } }
  avance(dt) { this.reste -= calme ? 0 : dt; if (this.i < 0 || this.reste <= 0) { this.i = (this.i + 1) % this.L.length; this.reste = 3.4; this.choisit(this.L[this.i][0]); if (this.mot) { this.mot.classList.remove('la'); setTimeout(() => { this.mot.textContent = this.L[this.i][1]; this.mot.classList.add('la'); }, calme ? 0 : 260); } } super.avance(dt); }
}
const ox = (o, X) => o.ox + X * o.e;
SCHEMAS.corps = Corps; SCHEMAS.ouvertureCorps = CorpsPasse;

/* ---------- toucher l'endroit, puis respirer avec lui ---------- */
class CorpsTouche extends Corps {
  constructor(c, f) {
    super(c); this.f = f; this.dire = $('.consigne', f); this.debut = 0; this.vivant = false; const d = this.dire.textContent;
    const P = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left - this.ox) / this.e, y = (e.clientY - r.top - this.oy) / this.e; if (Math.abs(x) > 44 || y < -6 || y > 206) return; this.pointe(borne(x, -35, 35), borne(y, 3, 197)); };
    c.addEventListener('click', P); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pointe(0, 52); } }); this.depart = d;
  }
  pointe(x, y) { this.cible = { x, y, k: 0, a: 1 }; this.debut = performance.now(); this.anime = true; this.mot = ''; this.redessine(); }
  parle(m) { if (m !== this.mot) { this.mot = m; this.dire.textContent = m; } }
  avance(dt) {
    super.avance(dt); if (!this.cible || !this.debut) return; const s = (performance.now() - this.debut) / 1000, u = s % 10, n = s / 10 | 0;
    if (n >= 3) { this.debut = 0; this.anime = false; this.cible.k = .35; this.cible.a = .55; this.parle('Regarde encore. Est-ce que ça a bougé ?'); return; }
    this.cible.k = u < 4 ? doux(u / 4) : 1 - doux((u - 4) / 6); this.cible.a = 1 - .13 * (n + u / 10); this.parle(u < 4 ? 'Inspire vers cet endroit' : ['Souffle, plus longtemps', 'Souffle encore', 'Une dernière fois, souffle'][n]);
  }
}
SCHEMAS.corpsTouche = CorpsTouche;

/* ---------- une émotion dans le temps, vécue de trois façons ---------- */
class Vague extends Toile {
  constructor(c) { super(c); this.k = [0, 0, 0]; this.L = ['repousse', 'raconte', 'observe']; this.i = 0; this.u = 0; }
  choisit(k, main) { this.i = Math.max(0, this.L.indexOf(k)); if (main) this.u = 0; }
  f(m, u) {
    if (m === 2) { const a = u / .19; return .95 * a * Math.exp(1 - a); }
    if (m === 0) return (1 - Math.exp(-u / .045)) * (.6 + .018 * Math.sin(u * 46) + .014 * Math.sin(u * 87 + 1));
    let v = 0; for (const [c, h] of [[.13, .9], [.36, .84], [.59, .93], [.82, .88]]) { const a = (u - c + .1) / .1; if (a > 0) v = Math.max(v, h * a * Math.exp(1 - a)); } return Math.max(v, u > .13 ? .3 : 0);
  }
  peint(dt) {
    this.u = calme ? 1 : (this.u + dt / 6.2) % 1.28; const { x, w, h } = this, g = 6, d = w - 6, b = h - 26, H = b - 26, n = 150, k = this.i, u = Math.min(1, this.u), P = (m, a) => [g + (d - g) * a, b - H * this.f(m, a)];
    for (let i = 0; i < 3; i++) vers(this.k, i, i === k ? 1 : 0, 5, dt);
    x.strokeStyle = rgba(TON.trait, .28); x.lineWidth = 1; x.beginPath(); x.moveTo(g, b + .5); x.lineTo(d, b + .5); x.stroke();
    if (this.k[0] > .02) { const y = b - H * .66; x.setLineDash([5, 6]); x.strokeStyle = rgba(TON.trait, .6 * this.k[0]); x.beginPath(); x.moveTo(g + (d - g) * .05, y); x.lineTo(d, y); x.stroke(); x.setLineDash([]); }
    for (let m = 0; m < 3; m++) { x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo(...P(m, i / n)); x.strokeStyle = rgba(TON.trait, m === k ? .26 : .13); x.lineWidth = 1.4; x.stroke(); }
    const G = x.createLinearGradient(0, b - H, 0, b); G.addColorStop(0, rgba(TON.chaud[1], .5)); G.addColorStop(1, rgba(TON.chaud[1], .02));
    x.beginPath(); x.moveTo(g, b); for (let i = 0; i <= n * u; i++) x.lineTo(...P(k, i / n)); const [ex, ey] = P(k, u); x.lineTo(ex, ey); x.lineTo(ex, b); x.closePath(); x.fillStyle = G; x.fill();
    x.beginPath(); for (let i = 0; i <= n * u; i++) x.lineTo(...P(k, i / n)); x.lineTo(ex, ey); x.strokeStyle = rgba(TON.chaud[1]); x.lineWidth = 3; x.lineJoin = x.lineCap = 'round'; x.stroke();
    lumiere(x, ex, ey, 24, .9); x.fillStyle = '#FFF8E6'; x.beginPath(); x.arc(ex, ey, 4.5, 0, TAU); x.fill();
  }
}
SCHEMAS.vague = Vague;

/* ---------- la mer d'énergie : des points portés par la houle ---------- */
class Mer extends Toile {
  constructor(c, f) {
    super(c); this.k = this.but = .55; this.ronds = []; const zone = c.closest('.ouverture') || c, r = alea(11); this.P = [];
    for (let j = 0; j < 46; j++) { const z = 1.25 * Math.pow(13, j / 45), n = Math.round(entre(30, 74, j / 45)); for (let i = 0; i < n; i++) this.P.push([(i + (j % 2) * .5 + (r() - .5) * .5) / n - .5, z * (1 + (r() - .5) * .05), r() * TAU]); }
    zone.addEventListener('pointerdown', e => { const b = c.getBoundingClientRect(), X = e.clientX - b.left, Y = e.clientY - b.top, z = this.haut * this.f / Math.max(8, Y - this.hz); if (z > .8 && z < 14) { this.ronds.push([(X - this.cx) * z / this.f, z, this.t]); if (this.ronds.length > 5) this.ronds.shift(); } });
  }
  pose() { const large = this.w > 900 && this.c.closest('.ouverture'); this.large = large; this.hz = large ? this.h * .36 : this.c.closest('.ouverture') ? (this.h - 392) * .62 + 30 : this.h * .16; this.cx = this.w * (large ? .72 : .5); this.f = Math.min(this.h * .62, 620); this.haut = 1.18; }
  y(X, z) {
    const t = this.t, k = this.k; let y = .20 * Math.sin(X * 1.5 + t * .9) * Math.cos(z * .9 - t * .75) + .13 * Math.sin(X * 2.6 - z * 1.5 + t * 1.25) + .07 * (1.5 - k) * Math.sin(X * 5.2 + z * 3.4 - t * 2.1);
    for (const [a, b, d] of this.ronds) { const age = t - d, q = Math.hypot(X - a, z - b) - age * 1.7; y += .3 * Math.exp(-age * .9) * Math.exp(-q * q * 9) * Math.min(1, age * 5); } return y * entre(.75, 1.15, k);
  }
  peint(dt) {
    vers(this, 'k', this.but, 1.4, dt); this.ronds = this.ronds.filter(r => this.t - r[2] < 5); const { x, w, h, f, cx, hz, haut, k } = this, N = 18, S = Array.from({ length: N }, () => []), zt = 3.1;
    const yt = this.y(0, zt) + .1, tx = cx, ty = hz + (haut - yt) * f / zt; x.globalCompositeOperation = 'lighter'; if (!this.sansToi) { lumiere(x, tx, ty, f * .3, .34 + .1 * Math.sin(this.t * 1.5)); lumiere(x, tx, ty, f * .075, 1); } x.globalCompositeOperation = 'source-over';
    for (const [u, z, a] of this.P) {
      const X = u * (w * 1.16) * z / f + (u * w - 0) * 0 + (w / 2 - cx) * z / f, y = this.y(X, z), sx = cx + X * f / z, sy = hz + (haut - y) * f / z; if (sy > h + 4 || sx < -4 || sx > w + 4) continue;
      const loin = borne((z - 1.25) / 13), d = Math.hypot(X, (z - zt) * .8), v = borne((y + .16) / .5), l = borne(v * v * .85 + .9 * Math.exp(-d * d * .85) + .1 * Math.sin(this.t * 2 + a)); if (this.large && sx < w * .5 && (a / TAU) > (sx / w - .36) / .14) continue; S[Math.round(borne(l) * (N - 1))].push(sx, sy, entre(1.7, .6, Math.pow(loin, .45)) * (.75 + .6 * v), 0);
    }
    S.forEach((l, n) => { if (!l.length) return; const v = n / (N - 1); x.fillStyle = rgba(mele(TON.point, TON.lum, doux(v * 1.15)), entre(.24, 1, v)); x.beginPath(); for (let i = 0; i < l.length; i += 4) { const r = l[i + 2]; x.moveTo(l[i] + r, l[i + 1]); x.arc(l[i], l[i + 1], r, 0, TAU); } x.fill(); });
    if (!this.sansToi) { x.fillStyle = '#FFF9EA'; x.beginPath(); x.arc(tx, ty, 4.2, 0, TAU); x.fill(); }
  }
}
SCHEMAS.mer = Mer;

/* ---------- trois rythmes, dispersés puis accordés ---------- */
class Rythmes extends Toile {
  constructor(c) { super(c); this.k = this.but = 0; }
  choisit(k) { this.but = k === 'accorde' ? 1 : 0; }
  peint(dt) {
    vers(this, 'k', this.but, 1.7, dt); const { x, w, h, k } = this, t = this.t, B = 6.6, rang = h / 3, om = TAU / B, D = w / 340 * 8.4, g = TON.trait, coul = mele(TON.chaud[0], TON.lum, k), T = i => t - D + D * i / w;
    const phi = s => om * s + (1 - k) * (1.1 * Math.sin(s * .83) + .7 * Math.sin(s * 1.9 + 2)), souffle = s => entre(.42 + .2 * Math.sin(s * .7), 1, k) * Math.sin(phi(s)), batt = s => s * entre(1.55, 1.05, k) + k * .3 * Math.sin(om * s - .5) + (1 - k) * (.28 * Math.sin(s * 1.37) + .17 * Math.sin(s * 3.1 + 1));
    const pic = (p, c, l, a) => a * Math.exp(-(((p - c) / l) ** 2)), coeur = s => { const p = ((batt(s) % 1) + 1) % 1; return pic(p, .24, .035, .13) - pic(p, .44, .013, .2) + pic(p, .475, .016, 1) - pic(p, .51, .014, .28) + pic(p, .74, .055, .2); };
    const tete = s => entre(.34 * Math.sin(s * 21) + .3 * Math.sin(s * 33.7 + 1) + .22 * Math.sin(s * 47.3) + .2 * Math.sin(s * 12.9 + 2), (.36 + .3 * (1 + Math.sin(om * s)) / 2) * 1.35 * Math.sin(om * 10 * s), doux(k));
    if (k > .3) { for (let n = Math.floor(T(0) / B); n < T(w) / B + 1; n++) { const s = (n + .25) * B, i = (s - T(0)) / D * w; if (i < 0 || i > w) continue; const G = x.createLinearGradient(0, 0, 0, h); G.addColorStop(0, rgba(TON.lum, 0)); G.addColorStop(.5, rgba(TON.lum, .34 * doux((k - .3) / .6))); G.addColorStop(1, rgba(TON.lum, 0)); x.fillStyle = G; x.fillRect(i - 14, 0, 28, h); } }
    [[tete, .3], [coeur, .62], [souffle, .33]].forEach(([fn, A], r) => {
      const y0 = rang * (r + (r === 1 ? .74 : .6)); x.beginPath(); for (let i = 0; i <= w; i += 1.5) x.lineTo(i, y0 - fn(T(i)) * rang * A); const G = x.createLinearGradient(0, 0, w, 0); G.addColorStop(0, rgba(coul, 0)); G.addColorStop(.22, rgba(coul, .95)); G.addColorStop(1, rgba(coul, 1)); x.strokeStyle = G; x.lineWidth = r === 2 ? 2.8 : 2; x.lineJoin = 'round'; x.stroke();
      const e = y0 - fn(T(w - 3)) * rang * A; lumiere(x, w - 3, e, 13, .7 * k + .2);
    });
  }
}
SCHEMAS.rythmes = Rythmes;

/* ---------- la radio : la chaîne change le son, l'émotion règle le volume ---------- */
class Radio extends Toile {
  constructor(c) { super(c); this.k = this.but = 0; this.v = this.vol = .5; this.ph = 0; }
  choisit(k) { this.but = k === 'abondance' ? 1 : 0; }
  regle(v) { this.vol = v / 100; }
  peint(dt) {
    vers(this, 'k', this.but, 2.6, dt); vers(this, 'v', this.vol, 7, dt); const { x, w, h, k, v } = this; if (!calme) this.ph += dt * entre(1.3, 5.6, k); const n = entre(1.7, 8.2, k) * Math.max(1, w / 520), A = h * entre(.05, .42, v), c = mele(TON.chaud[0], TON.lum, k), m = h / 2;
    for (let j = 3; j >= 0; j--) {
      x.beginPath(); for (let i = 0; i <= w; i += 2) { const u = i / w, y = m + A * (1 - j * .2) * Math.pow(Math.sin(Math.PI * u), .8) * Math.sin(u * TAU * n - this.ph + j * .34) * (.7 + .3 * Math.sin(u * 8 - this.ph * .28 + j)); x.lineTo(i, y); }
      x.strokeStyle = rgba(c, j ? .3 - j * .07 : 1); x.lineWidth = j ? 1.4 : 2.8; x.lineJoin = 'round'; if (!j) { x.save(); x.globalAlpha = .16 + .2 * v; x.lineWidth = 11; x.stroke(); x.restore(); } x.stroke();
    }
  }
}
SCHEMAS.radio = Radio;

/* ---------- les horloges : qui donne le rythme ? ---------- */
class Horloges extends Toile {
  constructor(c) { super(c); this.mode = 0; this.age = 0; this.m = 0; }
  choisit(k, main) { this.mode = k === 'toi' ? 1 : 0; if (main) this.age = 0; }
  peint(dt) {
    this.age += calme ? 9 : dt; vers(this, 'm', this.mode, 2.2, dt); const { x, w, h, t, m } = this, n = w < 560 ? 5 : 7, c = (n - 1) / 2, L = h * .74, y0 = 12, pas = Math.min((w - 2 * (L * .33 + 18)) / (n - 1), L * .82), D = [2.3, -1.6, 1.2, -2.1, 1.8, -1.1, 2.7], d = Math.exp(-Math.max(0, this.age - .5) * .55), s = 1 - d, chef = this.mode ? c : 0;
    x.strokeStyle = rgba(TON.trait, .45); x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2 - pas * c - 30, y0); x.lineTo(w / 2 + pas * c + 30, y0); x.stroke();
    const tempo = this.mode ? 2.3 : 3.7, dur = th => this.mode ? th : th + .09 * Math.sin(t * 13);
    for (let i = 0; i < n; i++) {
      const lui = i === chef, moi = i === c, th = (lui ? .33 : .24 + .08 * s) * Math.sin(t * tempo + (lui ? 0 : D[i] * d)) * (1) + (this.mode ? 0 : .02 * Math.sin(t * 11 + i)), X0 = w / 2 + (i - c) * pas, X = X0 + L * Math.sin(th), Y = y0 + L * Math.cos(th), k = lui ? 1 : s * .8, base = moi ? TON.lum : TON.point, but = this.mode ? TON.lum : TON.chaud[0], C = mele(base, but, moi && !this.mode ? s : k);
      x.strokeStyle = rgba(C, lui || moi ? .95 : .55); x.lineWidth = lui || moi ? 2.2 : 1.5; x.beginPath(); x.moveTo(X0, y0); x.lineTo(X, Y); x.stroke(); if (k > .45) lumiere(x, X, Y, lui ? 38 : 26, lui ? .9 : (k - .4) * .9, this.mode ? LUM : BRAISE);
      x.fillStyle = rgba(mele(C, [255, 250, 236], lui ? .45 : .12)); x.beginPath(); x.arc(X, Y, lui ? 10 : moi ? 9 : 7, 0, TAU); x.fill();
      if (moi) { x.strokeStyle = rgba(TON.lum, .95); x.lineWidth = 1.6; x.beginPath(); x.arc(X, Y, 14, 0, TAU); x.stroke(); }
    }
  }
}
SCHEMAS.horloges = Horloges;

/* ---------------------------------------------------------------- la fin du guide : une question, puis un moment */
const mailConnu = () => ESSAI ? '' : memoire.lit(SITE + '-mail');
function avance(etape, question) { const mail = mailConnu(); if (!mail) return; try { fetch(ENVOI, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guide: GUIDE, mail, etape, question }) }).catch(() => {}); } catch (e) {} }
(() => {
  const Q = $$('.questions button'), V = $('#vers'), A = $('#appel'); let choisie = '';
  const adresse = q => { const u = new URL(A.dataset.lien), mail = mailConnu(), mot = lien.get('mot'); if (mot) u.searchParams.set('utm_term', mot.slice(0, 30)); if (mail) u.searchParams.set('email', mail); u.searchParams.set('a1', `${document.title.split(' | ')[0]}. La question qui me reste en tête, « ${q} »`); return u.href; };
  Q.forEach(b => b.addEventListener('click', () => { const neuve = choisie !== (choisie = b.textContent.trim()); Q.forEach(x => x.setAttribute('aria-pressed', x === b)); $('.questions').classList.add('choisi'); V.hidden = false; A.href = adresse(choisie); if (neuve) avance('question', choisie); setTimeout(() => V.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'center' }), 60); }));
  A.addEventListener('click', () => avance('appel', choisie));
})();

/* ---------------------------------------------------------------- tout démarre ici */
$$('[data-schema]').forEach(monte);
const connu = memoire.lit(SITE + '-mail'); if (connu && !ESSAI) F.adresse.value = connu;
if (!ESSAI && memoire.lit(GUIDE)) ouvre(false);

})();
