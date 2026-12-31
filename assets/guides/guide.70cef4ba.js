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
  taille() { const w = this.c.clientWidth, h = this.c.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w || !h || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.d = d; this.c.width = Math.round(w * d); this.c.height = Math.round(h * d); this.mesure(); if (this.pose) this.pose(); this.sale = true; marche(); }
  /* sur l'ouverture, la place libre au-dessus du titre */
  mesure() { const z = this.c.closest('.ouverture'), t = z && $('h1', z); this.libre = t ? t.getBoundingClientRect().top - z.getBoundingClientRect().top : this.h; }
  redessine() { this.sale = true; marche(); }
}
if (document.fonts) document.fonts.ready.then(() => toiles.forEach(o => { if (!o.w || !o.c.closest('.ouverture')) return; const l = o.libre; o.mesure(); if (Math.abs(l - o.libre) > 2) { if (o.pose) o.pose(); o.redessine(); } }));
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
  f.schema = o; if (o) o.choix = choisit;
  B.forEach(b => b.addEventListener('click', () => choisit(b.dataset.k, true))); if (B.length) choisit((B.find(b => b.getAttribute('aria-pressed') === 'true') || B[0]).dataset.k, false); else if (T.length) choisit(T[0].dataset.k, false);
  const R = $('input[type=range]', f); if (R) { const lu = () => { R.style.setProperty('--v', (R.value - R.min) / (R.max - R.min) * 100 + '%'); if (o && o.regle) o.regle(+R.value); if (o && o.redessine) o.redessine(); }; R.addEventListener('input', lu); lu(); }
  return o;
}

/* ---------- l'adresse mail ouvre le guide ---------- */
const GUIDE = document.body.dataset.guide, PAGE = GUIDE, SITE = document.documentElement.dataset.site, ENVOI = 'https://ytrjfjfeyzbzyrefyqgb.supabase.co/functions/v1/guides-inscription';
const lien = new URLSearchParams(location.search), ESSAI = lien.has('essai'); /* avec ?essai dans l'adresse, la page se referme à chaque visite */
const memoire = { lit(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, ecrit(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
/* on compte les passages par jour, sans cookie et sans rien garder sur la personne. ?moi une fois dans l'adresse, et ce navigateur ne compte plus */
const COMPTEUR = 'https://ytrjfjfeyzbzyrefyqgb.supabase.co/functions/v1/guides-visites', dejaCompte = new Set(); if (lien.has('moi')) memoire.ecrit(SITE + '-moi', '1');
const muet = ESSAI || navigator.webdriver || !!memoire.lit(SITE + '-moi') || ((performance.getEntriesByType('navigation')[0] || {}).type || 'navigate') !== 'navigate';
const origine = (() => {
  const l = k => (lien.get(k) || '').toLowerCase(), c = l('de') + ' ' + l('utm_content') + ' ' + l('utm_medium'), s = l('utm_source'), r = document.referrer; if (location.hash === '#lire') return 'accueil';
  for (const k of ['bio', 'story', 'video', 'mail', 'partage', 'youtube', 'tiktok', 'facebook']) if (c.includes(k)) return k; if (lien.get('mot')) return 'message';
  if (/^(ig|instagram)/.test(s) || /instagram\.com/.test(r)) return 'instagram'; if (/^(fb|facebook)/.test(s) || /facebook\.com/.test(r)) return 'facebook'; if (/\.google\./.test(r)) return 'google'; return !r ? 'direct' : r.startsWith(location.origin) ? 'interne' : 'autre';
})();
/* une étape part tout de suite, ou attend un peu les suivantes. Tout part si la page se ferme */
const aCompter = []; let quandCompter = 0;
function envoieComptes() { clearTimeout(quandCompter); quandCompter = 0; if (!aCompter.length) return; const t = JSON.stringify({ page: PAGE, etapes: aCompter.splice(0), origine }); try { fetch(COMPTEUR, { method: 'POST', body: t, keepalive: true, credentials: 'omit' }).catch(() => {}); } catch (e) {} }
function compte(etape, attend) { if (muet || dejaCompte.has(etape)) return; for (const e of ['visite', etape]) if (!dejaCompte.has(e)) { dejaCompte.add(e); aCompter.push(e); } if (!attend) envoieComptes(); else if (!quandCompter) quandCompter = setTimeout(envoieComptes, 1500); }
addEventListener('pagehide', envoieComptes); document.addEventListener('visibilitychange', () => { if (document.hidden) envoieComptes(); });
setTimeout(() => { if (!document.hidden) compte('visite'); else document.addEventListener('visibilitychange', () => compte('visite'), { once: true }); }, 1800);
const F = $('#formulaire'), etat = $('#etat'), bouton = $('button[type=submit]', F); let ratees = 0, garde = '';
/* la case des cinq mails : le prénom apparaît quand on la coche, et les cinq points s'allument une fois l'adresse valable */
const heureIci = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })(), phrase = e => e.textContent.replace(/\s+/g, ' ').trim(), jourMeme = () => new Date().toDateString();
const offre = $('#offre'); function bascule() { if (offre) offre.classList.toggle('oui', F.suite.checked); }
function appelle() { if (!offre || offre.vue || F.suite.checked) return; offre.vue = true; offre.classList.add('appelle'); setTimeout(() => offre.classList.remove('appelle'), 1700); }
const lesMails = () => F.suite.checked ? { accord: true, accord_texte: phrase($('.case', F)), prenom: F.prenom ? F.prenom.value.trim() : '', fuseau: heureIci } : { accord: false, fuseau: heureIci };
if (offre) F.suite.addEventListener('change', bascule);
function ouvre(anime) {
  document.body.classList.add('ouvert'); compte('ouvert'); F.hidden = true; $('#guide').hidden = false; $('#entrer').hidden = false; document.dispatchEvent(new CustomEvent('ouvert', { detail: anime })); marche(); suitLecture();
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
    r = await fetch(ENVOI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guide: GUIDE, mail, ...lesMails(),
      mot: lien.get('mot') || '', plateforme: lien.get('plateforme') || '', video: lien.get('video') || '', site: ESSAI && /@exemple\.com$/i.test(mail) ? 'essai' : F.site.value }) }); /* ?essai avec une adresse @exemple.com : tout le trajet, sans rien enregistrer */
    j = await r.json();
  } catch (e) { /* pas de réseau */ }
  bouton.disabled = false;
  if (r && r.ok && j && j.ok) { dit(''); if (!ESSAI) { memoire.ecrit(GUIDE, '1'); memoire.ecrit(SITE + '-mail', mail); if (F.suite.checked) memoire.ecrit(SITE + '-suite', jourMeme()); if (F.prenom && F.prenom.value.trim()) memoire.ecrit(SITE + '-prenom', F.prenom.value.trim()); } ouvre(true); return; }
  if (r && r.status === 422) { dit(j && j.message || FAUTE); F.adresse.focus(); return; }
  if (!ESSAI && ++ratees > 1) { ouvre(true); return; } /* si le service est en panne, on ne retient pas la personne plus de deux fois */
  dit(j && j.message || "Ça n’a pas marché. Réessaie dans un instant.");
}
F.addEventListener('submit', e => { e.preventDefault(); envoie(); }); F.adresse.addEventListener('input', () => { dit(''); compte('champ', true); if (/^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(F.adresse.value.trim())) appelle(); });

/* ---------- où on en est dans la lecture ---------- */
let lecture = false;
function suitLecture() {
  if (lecture) return; lecture = true; const P = $$('.partie'), ou = $('#ou'), fil = $('#fil'), L = $$('.plan a'), H = $('.haut'), O = $('.ouverture'), Z = $('#fin');
  const lit = () => {
    const y = innerHeight * .42; let i = -1; P.forEach((p, k) => { if (p.getBoundingClientRect().top < y) i = k; }); if (i >= 0) compte('partie' + (i + 1)); if (Z && Z.getBoundingClientRect().top < innerHeight * .8) compte('fin');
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
class CorpsOuvre extends Corps {
  pose() { const large = this.w > 900, bas = large ? 0 : Math.min(this.h * .46, 400); this.cadre = { bas: 200, haut: 0, place: large ? .86 : (this.h - bas - 54) / this.h, x: large ? .74 : .5, y: large ? .52 : (54 + (this.h - bas - 54) / 2) / this.h }; super.pose(); }
}
class CorpsPasse extends CorpsOuvre {
  constructor(c, f) { super(c); this.mot = $('.nomme', f); this.L = [['colere', 'Colère'], ['tristesse', 'Tristesse'], ['joie', 'Joie'], ['peur', 'Peur'], ['amour', 'Amour'], ['honte', 'Honte']]; this.i = -1; this.reste = 0; this.cadre = { bas: 200, haut: 0, place: .96 }; }
  pose() { super.pose(); if (this.mot) { this.mot.style.left = ox(this, 44) + 'px'; this.mot.style.top = this.oy + 58 * this.e + 'px'; } }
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
  pose() { const large = this.w > 900 && this.c.closest('.ouverture'); this.large = large; this.hz = large ? this.h * (this.sansToi ? .36 : .3) : this.libre * (this.sansToi ? .62 : .2) + (this.sansToi ? 30 : 48); this.zt = this.sansToi ? 3.1 : large ? 3 : 4.3; this.gros = this.sansToi ? 1 : 1.55; this.cx = this.w * (large ? .72 : .5); this.f = Math.min(this.h * .62, 620); this.haut = 1.18; }
  y(X, z) {
    const t = this.t, k = this.k; let y = .20 * Math.sin(X * 1.5 + t * .9) * Math.cos(z * .9 - t * .75) + .13 * Math.sin(X * 2.6 - z * 1.5 + t * 1.25) + .07 * (1.5 - k) * Math.sin(X * 5.2 + z * 3.4 - t * 2.1);
    for (const [a, b, d] of this.ronds) { const age = t - d, q = Math.hypot(X - a, z - b) - age * 1.7; y += .3 * Math.exp(-age * .9) * Math.exp(-q * q * 9) * Math.min(1, age * 5); } return y * entre(.75, 1.15, k) * this.gros;
  }
  peint(dt) {
    vers(this, 'k', this.but, 1.4, dt); this.ronds = this.ronds.filter(r => this.t - r[2] < 5); const { x, w, h, f, cx, hz, haut, k } = this, N = 18, S = Array.from({ length: N }, () => []), zt = this.zt;
    const yt = this.y(0, zt) + .1, tx = cx, ty = hz + (haut - yt) * f / zt; x.globalCompositeOperation = 'lighter'; if (!this.sansToi) { lumiere(x, tx, ty - 6, f * .5, .3 + .06 * Math.sin(this.t * 1.5)); lumiere(x, tx, ty, f * .16, .85); lumiere(x, tx, ty, f * .06, 1); } x.globalCompositeOperation = 'source-over';
    for (const [u, z, a] of this.P) {
      const X = u * (w * 1.16) * z / f + (u * w - 0) * 0 + (w / 2 - cx) * z / f, y = this.y(X, z), sx = cx + X * f / z, sy = hz + (haut - y) * f / z; if (sy > h + 4 || sx < -4 || sx > w + 4) continue;
      const loin = borne((z - 1.25) / 13), d = Math.hypot(X, (z - zt) * .8), v = borne((y / this.gros + .16) / .5), l = borne(v * v * .85 + .9 * Math.exp(-d * d * .85) + .1 * Math.sin(this.t * 2 + a) + (this.sansToi || z > zt ? 0 : .5 * Math.exp(-X * X * 26) * (.6 + .4 * Math.sin(this.t * 3 + a)))); if (this.large && sx < w * .5 && (a / TAU) > (sx / w - .36) / .14) continue; S[Math.round(borne(l) * (N - 1))].push(sx, sy, entre(1.7, .6, Math.pow(loin, .45)) * (.75 + .6 * v), 0);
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

/* ---------- la pensée descend dans le corps ---------- */
class CorpsPensee extends CorpsOuvre {
  constructor(c) { super(c); this.age = 0; this.H = [11, 16, 31, 52, 77, 97, 60, 102, 136, 187]; this.P = [.4, .3, .6, 1, .9, .1, .3, .55, .04, .1]; }
  avance(dt) {
    this.age = calme ? 4.4 : (this.age + dt) % 9.4; const t = this.age, d = doux((t - 1.2) / 2.3), y = entre(9, 77, d), f = 1 - doux((t - 5.4) / 2.4), nait = doux(t / .8); this.cible = { x: 0, y, k: .1 + .25 * Math.sin(Math.min(1, d) * Math.PI), a: nait * f };
    for (let i = 0; i < 10; i++) this.a[i] = entre(EMOTIONS.repos[0][i], this.P[i], doux((y - this.H[i] * .86 + 4) / 16) * f * (t > 1.2 ? 1 : 0)); this.bpm = entre(58, 124, doux((t - 2.6) / 1.4) * f); this.ph = (this.ph + dt * this.bpm / 60) % 1;
  }
}
SCHEMAS.ouverturePensee = CorpsPensee;

/* ---------- ce que le corps émet ---------- */
class Emet extends Corps {
  constructor(c) { super(c); this.m = this.but2 = 1; this.cadre = { haut: -16, bas: 116, place: .98, y: .52 }; }
  choisit(k) { this.but2 = k === 'alerte' ? 1 : 0; this.but = k === 'alerte' ? 'anxiete' : 'amour'; }
  peint(dt) {
    vers(this, 'm', this.but2, 2.4, dt); const { x, m, w, h } = this, X = this.ox, Y = this.oy + 46 * this.e, t = this.t * entre(.13, .3, m);
    for (let j = 0; j < 6; j++) { const p = (t + j / 6) % 1, R = entre(26, Math.max(w, h) * .62, p); x.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, b = m * (.055 * Math.sin(a * 9 + j * 2 + this.t * 3) + .05 * Math.sin(a * 17 - this.t * 4 + j) + .035 * Math.sin(a * 31 + this.t * 6)) + (1 - m) * .012 * Math.sin(a * 3 + this.t); x.lineTo(X + R * (1 + b) * Math.cos(a), Y + R * (1 + b) * .94 * Math.sin(a)); } x.strokeStyle = rgba(mele(TON.lum, TON.chaud[0], m), Math.sin(Math.PI * Math.min(1, p * 1.04)) * .62); x.lineWidth = entre(1.9, 1.5, m); x.stroke(); }
    super.peint(dt); x.globalCompositeOperation = 'destination-out'; const G = x.createLinearGradient(0, h - 54, 0, h); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = G; x.fillRect(0, h - 54, w, 54); x.globalCompositeOperation = 'source-over';
  }
}
SCHEMAS.emet = Emet;

/* ---------- zoomer jusqu'au champ ---------- */
class Zoom extends Toile {
  constructor(c) {
    super(c); this.s = this.but = 0; const r = alea(5); this.B = Array.from({ length: 1100 }, (_, i) => { const y = 1 - 2 * (i + .5) / 1100, q = Math.sqrt(1 - y * y), a = i * 2.39996; return [q * Math.cos(a), y, q * Math.sin(a)]; });
    this.M = []; for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) this.M.push([i + (j & 1) * .5, j * .87, r() * TAU, r() * TAU]); this.E = Array.from({ length: 460 }, () => [r() * TAU, r(), r() * 9]);
  }
  regle(v) { this.but = v / 100 * 3; const k = String(Math.round(this.but)); if (k !== this.cle) { this.cle = k; if (this.choix) this.choix(k); } }
  peint(dt) {
    vers(this, 's', this.but, 5, dt); const { x, w, h, t } = this, cx = w / 2, cy = h / 2, R = Math.min(w * .42, h * .42);
    for (let i = 0; i < 4; i++) { const d = this.s - i; if (Math.abs(d) >= .82) continue; const a = doux(1 - Math.abs(d) / .82), z = Math.pow(4.4, d); x.globalAlpha = a; this['n' + i](x, cx, cy, R, z, t, w, h, a); x.globalAlpha = 1; }
  }
  n0(x, cx, cy, R, z, t, w, h, a) {
    const c = Math.cos(t * .22), s = Math.sin(t * .22), S = Array.from({ length: 12 }, () => []); lumiere(x, cx - R * .16 * z, cy - R * .2 * z, R * .98 * z, .26 * a, LUM);
    for (const [X, Y, Z] of this.B) { const u = X * c + Z * s, v = Z * c - X * s; if (v < -.12) continue; const l = borne(.16 + .62 * (-.42 * u - .62 * Y + .66 * v) + .5 * Math.pow(borne(-.5 * u - .7 * Y + .5 * v), 12)); S[Math.round(l * 11)].push(cx + u * R * z, cy + Y * R * z, (1.1 + 1.5 * l) * Math.sqrt(z)); }
    S.forEach((l, n) => { x.fillStyle = rgba(mele(TON.point, [255, 248, 228], n / 11), .35 + .65 * n / 11); x.beginPath(); for (let i = 0; i < l.length; i += 3) { x.moveTo(l[i] + l[i + 2], l[i + 1]); x.arc(l[i], l[i + 1], l[i + 2], 0, TAU); } x.fill(); });
  }
  n1(x, cx, cy, R, z, t, w, h) {
    const p = R * .44 * z; x.lineCap = 'round'; for (const [X, Y, a, b] of this.M) { const u = cx + X * p + 2.4 * Math.sin(t * 7 + a), v = cy + Y * p + 2.4 * Math.cos(t * 6.3 + b); if (u < -40 || v < -40 || u > w + 40 || v > h + 40) continue; const an = a + .3 * Math.sin(t * 1.4 + b), l = p * .27; for (const q of [-.91, .91]) { const m = u + l * Math.cos(an + q), n = v + l * Math.sin(an + q); x.strokeStyle = rgba(TON.trait, .5); x.lineWidth = 2; x.beginPath(); x.moveTo(u, v); x.lineTo(m, n); x.stroke(); x.fillStyle = rgba(TON.point); x.beginPath(); x.arc(m, n, p * .075 + 1, 0, TAU); x.fill(); } x.fillStyle = rgba(TON.or); x.beginPath(); x.arc(u, v, p * .115 + 1.4, 0, TAU); x.fill(); }
  }
  n2(x, cx, cy, R, z, t, w, h, a) {
    for (const [an, q, d] of this.E) { const b = Math.floor(t * 3.4 + d), f = (t * 3.4 + d) % 1, g = Math.sin(b * 12.9898 + an * 78.2) * 43758.5453, u = g - Math.floor(g), th = an + u * TAU, rr = R * 1.12 * z * (.52 + .48 * Math.sqrt((q + u) % 1)); x.fillStyle = rgba(TON.trait, Math.sin(Math.PI * f) * .85); const X = cx + rr * Math.cos(th), Y = cy + rr * Math.sin(th); x.fillRect(X - 1.1, Y - 1.1, 2.2, 2.2); }
    lumiere(x, cx, cy, 24 * z, .9 * a); x.fillStyle = '#FFF9EA'; x.globalAlpha = a; x.beginPath(); x.arc(cx, cy, 2.6 * z, 0, TAU); x.fill();
  }
  n3(x, cx, cy, R, z, t, w, h) {
    const p = Math.max(13, w / 27); for (let j = Math.floor(-cy / p) - 1; j <= cy / p + 1; j++) for (let i = Math.floor(-cx / p) - 1; i <= cx / p + 1; i++) { const X = (i + (j & 1) * .5) * p * Math.max(1, z), Y = j * p * .87 * Math.max(1, z), v = .5 + .25 * (Math.sin(Math.hypot(X + w * .24, Y + h * .1) * .085 - t * 2.4) + Math.sin(Math.hypot(X - w * .26, Y - h * .14) * .085 - t * 2.4)); x.fillStyle = rgba(mele(TON.point, TON.lum, v * v), .25 + .75 * v); x.beginPath(); x.arc(cx + X, cy + Y, .8 + 3.6 * v * v, 0, TAU); x.fill(); }
  }
}
SCHEMAS.zoom = Zoom;

/* ---------- la chaîne : la lumière descend d'étape en étape ---------- */
class Chaine extends Toile {
  constructor(c, f) { super(c); this.f = f; this.u = 0; this.k = 0; }
  choisit(k) { this.k = k === 'calme' ? 1 : 0; this.u = 0; }
  peint(dt) {
    const l = $('.dit > .la', this.f); if (!l) return; const L = [...l.children], n = L.length - 1, { x, w } = this, Y = L.map(e => e.offsetTop + 13), C = this.k ? TON.lum : TON.chaud[1], S = this.k ? LUM : BRAISE; if (!Y[n]) return;
    this.u = calme ? n + .4 : (this.u + dt * .62) % (n + 2.4); const i = Math.min(n, this.u | 0), f = doux((this.u - i - .35) / .65), y = i < n ? entre(Y[i], Y[i + 1], f) : Y[n], X = 20; L.forEach((e, j) => e.classList.toggle('passe', j <= this.u + .15));
    x.lineWidth = 2; x.strokeStyle = rgba(TON.trait, .25); x.beginPath(); x.moveTo(X, Y[0]); x.lineTo(X, Y[n]); x.stroke(); x.strokeStyle = rgba(C, .95); x.beginPath(); x.moveTo(X, Y[0]); x.lineTo(X, y); x.stroke();
    Y.forEach((v, j) => { const vu = j <= this.u + .15; x.fillStyle = vu ? rgba(C) : rgba(TON.fond); x.strokeStyle = vu ? rgba(C) : rgba(TON.trait, .5); x.beginPath(); x.arc(X, v, 5.5, 0, TAU); x.fill(); x.stroke(); }); lumiere(x, X, y, 22, .95, S); x.fillStyle = '#FFF9EA'; x.beginPath(); x.arc(X, y, 4, 0, TAU); x.fill();
  }
}
SCHEMAS.chaine = Chaine;

/* ---------- la jauge : le pouls et les organes suivent l'aiguille ---------- */
class Jauge extends Toile {
  constructor(c, f) { super(c); this.v = this.but = .5; this.p = 0; this.D = $$('dd', f).map(d => [d, d.dataset.e.split('|')]); this.O = [-.03, .02, .05, -.01, .08]; this.H = []; }
  regle(v) { this.but = v / 100; const n = q => q < .32 ? 0 : q > .66 ? 2 : 1; this.D.forEach(([d, t], i) => { const e = n(this.but + this.O[i] * (this.but > .5 ? 1 : -1)); if (d.textContent !== t[e]) d.textContent = t[e]; d.className = 'e' + e; }); const k = String(n(this.but)); if (k !== this.cle) { this.cle = k; if (this.choix) this.choix(k); } }
  peint(dt) {
    vers(this, 'v', this.but, 4, dt); const { x, w, h, v } = this, rate = entre(.72, 2.35, Math.pow(v, 1.3)), pic = (p, c, l, a) => a * Math.exp(-(((p - c) / l) ** 2)), A = h * entre(.24, .46, v) * (1), m = h * .6; const pas = calme ? 2.4 : dt; let k = 0;
    if (!this.H.length) this.H = Array(Math.ceil(w / 1.6)).fill(0); const nb = Math.max(1, Math.round((calme && !this.anime ? 220 : 78) * pas)); for (k = 0; k < nb; k++) { this.p = (this.p + rate / 78) % 1; const p = this.p; this.H.push(pic(p, .2, .04, .13) - pic(p, .4, .015, .18) + pic(p, .435, .018, 1) - pic(p, .47, .016, .3) + pic(p, .72, .06, .2) + (v > .7 ? (v - .7) * .16 * Math.sin(this.t * 61 + k) : 0)); } while (this.H.length > Math.ceil(w / 1.6)) this.H.shift();
    const C = v < .5 ? mele(TON.froid[0], TON.lum, v * 2) : mele(TON.lum, TON.chaud[0], (v - .5) * 2), G = x.createLinearGradient(0, 0, w, 0); G.addColorStop(0, rgba(C, 0)); G.addColorStop(.3, rgba(C, .9)); G.addColorStop(1, rgba(C)); x.strokeStyle = G; x.lineWidth = 2.4; x.lineJoin = 'round'; x.beginPath(); this.H.forEach((y, i) => x.lineTo(i * 1.6 - 20, m - y * A)); x.stroke(); const e = this.H[this.H.length - 1]; lumiere(x, w - 21, m - e * A, 20, .95, v > .72 ? BRAISE : LUM);
  }
}
SCHEMAS.jauge = Jauge;

/* ---------- la boucle, et les trois endroits où la couper ---------- */
class Boucle extends Toile {
  constructor(c) { super(c); this.a = -TAU / 4; this.use = 1; this.k = 'tourne'; this.f = 1; this.g = 0; this.stop = 0; this.N = [['pensée', -TAU / 4], ['émotion', 0], ['système nerveux', TAU / 4], ['corps', TAU / 2]]; this.P = { meditation: -TAU / 4, visualisation: 0, respiration: TAU / 4 }; }
  choisit(k) { this.k = k; this.stop = 0; this.f = 1; }
  peint(dt) {
    const { x, w, h } = this, X = w / 2, Y = h / 2, porte = this.P[this.k]; x.font = `500 ${w < 420 ? 15.5 : 17}px "DM Sans","Alegreya Sans",sans-serif`; const R = Math.min(h * .35, w / 2 - 21 - x.measureText('émotion').width); vers(this, 'g', porte == null ? 0 : 1, 4, dt); vers(this, 'use', porte == null ? 11 : 2, porte == null ? .12 : .5, dt); if (porte != null) this.q = porte;
    if (this.stop > 0) { this.stop -= dt; this.f = Math.max(0, this.f - dt * 1.3); if (this.stop <= 0) { this.f = .55; this.a = porte + .02; } } else { const av = this.a, v = porte == null ? 1.5 + this.use * .16 : 1.25; if (!calme) this.a += dt * v; if (porte != null) { const d = ((porte - av) % TAU + TAU) % TAU; if (d > .001 && d <= dt * v + .002) { this.a = porte; this.stop = 1.7; } } else this.f = Math.min(1, this.f + dt); }
    x.lineCap = 'round'; x.strokeStyle = rgba(TON.trait, .2); x.lineWidth = 1.6; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.stroke(); x.strokeStyle = rgba(TON.chaud[1], .16 + .05 * this.use); x.lineWidth = 1 + this.use; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.stroke();
    for (let i = 26; i > 0; i--) { const a = this.a - i * .052; x.strokeStyle = rgba(TON.lum, (1 - i / 27) * .5 * this.f); x.lineWidth = 3; x.beginPath(); x.arc(X, Y, R, a, a + .06); x.stroke(); }
    x.font = `500 ${w < 420 ? 15.5 : 17}px "DM Sans","Alegreya Sans",sans-serif`; x.textBaseline = 'middle'; this.N.forEach(([m, a], i) => { const u = X + R * Math.cos(a), v = Y + R * Math.sin(a), d = Math.abs(Math.atan2(Math.sin(this.a - a), Math.cos(this.a - a))), l = Math.exp(-d * d * 5) * this.f; if (l > .05) lumiere(x, u, v, 30, l * .8, BRAISE); x.fillStyle = rgba(mele(TON.fond, TON.lum, .25 + .75 * l)); x.strokeStyle = rgba(TON.trait, .8); x.lineWidth = 1.6; x.beginPath(); x.arc(u, v, 8, 0, TAU); x.fill(); x.stroke(); x.fillStyle = rgba(mele(TON.trait, [255, 248, 228], l)); x.textAlign = i === 1 ? 'left' : i === 3 ? 'right' : 'center'; x.fillText(m, u + (i === 1 ? 18 : i === 3 ? -18 : 0), v + (i === 0 ? -24 : i === 2 ? 25 : 0)); });
    if (this.g > .02 && this.q != null) { const a = this.q, l = 21 * this.g; x.strokeStyle = rgba([255, 250, 234]); x.lineWidth = 4; x.beginPath(); x.moveTo(X + (R - l) * Math.cos(a), Y + (R - l) * Math.sin(a)); x.lineTo(X + (R + l * .6) * Math.cos(a), Y + (R + l * .6) * Math.sin(a)); x.stroke(); }
    const u = X + R * Math.cos(this.a), v = Y + R * Math.sin(this.a); lumiere(x, u, v, 30, this.f); x.globalAlpha = this.f; x.fillStyle = '#FFF9EA'; x.beginPath(); x.arc(u, v, 5, 0, TAU); x.fill(); x.globalAlpha = 1;
  }
}
SCHEMAS.boucle = Boucle;

/* ---------- la maison et ses six fenêtres ---------- */
class Maison extends Toile {
  constructor(c, f) { super(c); this.o = [0, 0, 0, 0, 0, 0]; this.but = [0, 0, 0, 0, 0, 0]; this.a = 1; const r = alea(3); this.ciel = Array.from({ length: 70 }, () => [r(), r(), .5 + r(), r() * TAU]); }
  peint(dt) {
    this.vit && this.vit(dt); for (let i = 0; i < 6; i++) vers(this.o, i, this.but[i], 4.2, dt); const { x, w, h, t } = this, E = this.E || (this.E0()), { X, S, e } = E, ferme = this.o.reduce((a, b) => a + b, 0) / 6, g = TON.trait;
    for (const [a, b, r, p] of this.ciel) { const v = b * S * .82; x.fillStyle = rgba(TON.lum, (.2 + .3 * Math.sin(t * .8 + p) ** 2) * (1 - b * .6)); x.beginPath(); x.arc(a * w, v, r, 0, TAU); x.fill(); }
    x.save(); x.translate(X, S); x.scale(e, e); const L = (n, P, ep, c) => { x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); if (n) x.closePath(); x.strokeStyle = c; x.lineWidth = ep / Math.max(.8, e); x.lineJoin = x.lineCap = 'round'; x.stroke(); };
    x.save(); x.scale(1, .16); lumiere(x, 0, 0, 178, .42 * (1 - ferme)); x.restore();
    x.fillStyle = rgba([24, 66, 52]); x.beginPath(); x.moveTo(-84, 0); x.lineTo(-84, -112); x.lineTo(0, -166); x.lineTo(84, -112); x.lineTo(84, 0); x.closePath(); x.fill();
    L(0, [[-150, 0], [150, 0]], 1.8, rgba(g, .55)); L(0, [[-84, 0], [-84, -112]], 1.9, rgba(g, .75)); L(0, [[84, 0], [84, -112]], 1.9, rgba(g, .75)); L(0, [[-98, -103], [0, -166], [98, -103]], 2.6, rgba(g, .95)); L(0, [[46, -137], [46, -160], [60, -160], [60, -128]], 1.8, rgba(g, .75));
    [[-52, -86], [0, -86], [52, -86], [-52, -36], [0, -124], [52, -36]].forEach(([a, b], i) => {
      const o = this.o[i], l = 1 - o, G = i === 4 ? 13 : 15, H = i === 4 ? 13 : 18; if (l > .02) lumiere(x, a, b, 44, l * (.62 + .05 * Math.sin(t * 2 + i * 1.7)));
      x.fillStyle = rgba(mele([18, 46, 37], [255, 222, 150], l)); x.fillRect(a - G, b - H, G * 2, H * 2); if (l > .05) { x.strokeStyle = rgba([150, 108, 52], .55 * l); x.lineWidth = 1.3; x.beginPath(); x.moveTo(a, b - H); x.lineTo(a, b + H); x.moveTo(a - G, b); x.lineTo(a + G, b); x.stroke(); }
      const k = G * (1 - Math.cos(o * Math.PI / 2)) + G * .0, larg = entre(G * .62, G, o), dec = entre(G + G * .62, G, o); for (const s of [-1, 1]) { const x0 = s < 0 ? a - dec : a + dec - larg; x.fillStyle = rgba(mele([40, 92, 73], [30, 72, 57], o)); x.fillRect(x0, b - H, larg, H * 2); x.strokeStyle = rgba(g, .6); x.lineWidth = 1.1; x.strokeRect(x0, b - H, larg, H * 2); x.strokeStyle = rgba(g, .28); x.beginPath(); for (let q = 1; q < 6; q++) { x.moveTo(x0 + 2.4, b - H + q * H / 3); x.lineTo(x0 + larg - 2.4, b - H + q * H / 3); } x.stroke(); }
      x.strokeStyle = rgba(g, .85); x.lineWidth = 1.5; x.strokeRect(a - G, b - H, G * 2, H * 2);
    });
    x.fillStyle = rgba([18, 46, 37]); x.beginPath(); x.moveTo(-12, 0); x.lineTo(-12, -32); x.arc(0, -32, 12, Math.PI, 0); x.lineTo(12, 0); x.fill(); x.strokeStyle = rgba(g, .8); x.lineWidth = 1.5; x.stroke(); x.fillStyle = rgba(TON.or); x.beginPath(); x.arc(7, -19, 1.6, 0, TAU); x.fill();
    const A = (a, s) => { L(0, [[a, 0], [a, -46 * s]], 2, rgba(TON.sourd)); x.strokeStyle = rgba(TON.sourd); x.lineWidth = 1.8; x.fillStyle = rgba([27, 74, 58]); x.beginPath(); x.arc(a, -70 * s, 27 * s, 0, TAU); x.fill(); x.stroke(); L(0, [[a, -46 * s], [a, -74 * s]], 1.4, rgba(TON.sourd)); L(0, [[a, -58 * s], [a - 9 * s, -70 * s]], 1.4, rgba(TON.sourd)); L(0, [[a, -62 * s], [a + 9 * s, -75 * s]], 1.4, rgba(TON.sourd)); }; A(-124, 1); A(122, .72); x.restore();
  }
  E0() { return { X: this.w / 2, S: this.h * .9, e: Math.min(this.w / 330, this.h / 196) }; }
}
/* sur l'ouverture, les volets se ferment l'un après l'autre */
class MaisonOuvre extends Maison {
  constructor(c, f) { super(c, f); this.age = calme ? 5 : 0; }
  E0() { const g = this.w > 900; return g ? { X: this.w * .745, S: this.h * .72, e: Math.min(this.h / 330, this.w / 625) } : { X: this.w / 2, S: this.libre - 6, e: Math.min((this.libre - 74) / 172, this.w / 330, 2.1) }; }
  vit(dt) { this.age = calme ? 5 : (this.age + dt) % 13; const n = this.age > 11 ? 0 : Math.max(0, Math.min(6, (this.age - .9) / 1.25 | 0)), O = [3, 1, 5, 0, 2, 4]; for (let i = 0; i < 6; i++) this.but[O[i]] = i < n ? 1 : 0; }
}
SCHEMAS.ouvertureMaison = MaisonOuvre;
/* les habitudes : chaque « c'est moi » ferme un volet, puis la maison dit ce qu'elle voit */
class Habitudes extends Maison {
  constructor(c, f) {
    super(c, f); this.L = $$('.habitude', f); this.L.forEach((l, i) => { const b = $('button', l); b.addEventListener('click', () => { const oui = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', oui); this.but[i] = oui ? 1 : 0; this.redessine(); this.dit(); }); }); this.dit();
  }
  dit() {
    const n = this.but.reduce((a, b) => a + b, 0), C = this.L.filter((l, i) => this.but[i]).map(l => l.dataset.coupe), M = ['aucune', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six'], b = $('#bilan'); if (!b) return;
    b.textContent = !n ? 'Aucun volet fermé pour l’instant. Remonte la liste, et sois honnête, personne d’autre ne la lira.' : n === 1 ? `Un seul volet fermé. Il te coupe ${C[0]}.` : n === 6 ? 'Les six volets sont fermés. Tu tiens debout dans une maison sans lumière, et tu t’y es habitué sans t’en rendre compte.' : `${M[n][0].toUpperCase() + M[n].slice(1)} volets fermés sur six. Ils te coupent ${C.slice(0, -1).join(', ')} et ${C[C.length - 1]}.`;
    const P = $$('#rouvre .choix button'); if (P.length) { const un = P.findIndex((q, i) => this.but[i]); if (!this.main && un >= 0) P[un].click(); }
  }
}
SCHEMAS.habitudes = Habitudes;

/* ---------- des pensées partout, puis un seul point ---------- */
class Point extends Toile {
  constructor(c) {
    super(c); this.g = 0; this.but = 0; this.age = 0; const r = alea(17); this.r = r; this.N = Array.from({ length: 760 }, () => [r(), r(), 0, 0, r() * TAU, .7 + r() * 1.1]); const z = c.closest('.ouverture');
    if (z) { z.addEventListener('pointerdown', e => { if (!e.target.closest('form,a,button')) this.tient = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) z.addEventListener(n, () => { this.tient = false; }); }
  }
  pose() { const g = this.w > 900; this.cx = this.w * (g ? .72 : .5); this.cy = g ? this.h * .48 : this.libre * .5 + 34; this.pret = false; }
  peint(dt) {
    const { x, w, h, cx, cy, t, N } = this, haut = w > 900 ? h : this.libre + 56; if (!this.pret) { N.forEach(p => { p[2] = (p[0] * 1.1 - .05) * w; p[3] = p[1] * haut; }); this.pret = true; } this.age = (this.age + dt) % 10.5; this.but = calme ? .8 : this.tient || (this.age > 3 && this.age < 8.2) ? 1 : 0; vers(this, 'g', this.but, this.but ? 1.5 : 1.1, dt);
    const g = this.g, S = Array.from({ length: 10 }, () => []), k = Math.min(w, 620) / 390; lumiere(x, cx, cy, 120 * k, .16 + .42 * g); lumiere(x, cx, cy, 40, .4 + .6 * g);
    for (const p of N) {
      const a = Math.sin(p[3] * .011 + t * .5) * 2.2 + Math.cos(p[2] * .009 - t * .33) * 2.4 + p[4] * .25, v = 34 * p[5]; let X = Math.cos(a) * v, Y = Math.sin(a) * v * .8; const dx = cx - p[2], dy = cy - p[3], d = Math.hypot(dx, dy) + .01, r0 = (15 + 30 * (p[5] - .7)) * k;
      if (!calme) { const f = g * Math.min(5.5, d / 34 + .9); X = X * (1 - g) + g * (dx / d * (d - r0) * 2.3 + -dy / d * 46 * p[5]) ; Y = Y * (1 - g) + g * (dy / d * (d - r0) * 2.3 + dx / d * 46 * p[5]); p[2] += X * dt; p[3] += Y * dt; if (g < .5) { if (p[2] < -12) p[2] = w + 10; if (p[2] > w + 12) p[2] = -10; if (p[3] < -12) p[3] = haut + 10; if (p[3] > haut + 14) p[3] = -10; } }
      const l = borne(Math.exp(-d / (52 * k)) * (.45 + .8 * g) + .1); S[Math.round(l * 9)].push(p[2], p[3], .75 + 1.1 * l + .35 * p[5]);
    }
    S.forEach((l, n) => { x.fillStyle = rgba(mele(TON.point, TON.lum, doux(n / 7)), .4 + .6 * n / 9); x.beginPath(); for (let i = 0; i < l.length; i += 3) { x.moveTo(l[i] + l[i + 2], l[i + 1]); x.arc(l[i], l[i + 1], l[i + 2], 0, TAU); } x.fill(); }); x.fillStyle = '#FFF9EA'; x.beginPath(); x.arc(cx, cy, 5.5 + 2 * g, 0, TAU); x.fill();
  }
}
SCHEMAS.ouverturePoint = Point;

/* ---------- l'exercice : fixer le point, toucher l'écran quand on revient ---------- */
class Exercice extends Toile {
  constructor(c, f) {
    super(c); this.f = f; this.dire = $('.consigne', f); this.b = $('.lance', f); this.duree = 60; this.debut = 0; this.n = 0; this.R = []; this.ec = 0;
    this.b.addEventListener('click', () => this.debut ? this.finit(true) : this.part()); c.addEventListener('pointerdown', () => { if (!this.debut) return; this.n++; this.R.push(this.t); this.ec = 1; this.parle('Tu es revenu'); clearTimeout(this.m); this.m = setTimeout(() => this.parle(''), 1500); });
  }
  choisit(k) { this.duree = +k; }
  parle(m) { this.dire.textContent = m; }
  part() { const k = this.f.parentNode; k.style.height = this.f.offsetHeight + parseFloat(getComputedStyle(this.f).marginTop) + 'px'; document.documentElement.style.overflow = 'hidden'; this.debut = performance.now(); this.n = 0; this.R = []; this.anime = true; this.f.classList.add('encours'); this.b.textContent = 'Arrêter'; this.parle('Regarde le point, rien d’autre'); clearTimeout(this.m); this.m = setTimeout(() => this.parle(''), 4200); this.redessine(); }
  finit(stop) {
    const s = Math.round((performance.now() - this.debut) / 1000), n = this.n; clearTimeout(this.m); this.debut = 0; this.anime = false; this.f.classList.remove('encours'); this.f.parentNode.style.height = ''; document.documentElement.style.overflow = ''; this.b.textContent = 'Recommencer';
    this.parle(stop && s < 20 ? 'Quand tu veux.' : n === 0 ? 'Aucun départ remarqué. Soit tu es resté, soit tu es parti sans le voir.' : n === 1 ? 'Tu es revenu une fois. C’est ta première répétition.' : `Tu es revenu ${n} fois. Ce sont ${n} répétitions.`); this.redessine();
  }
  peint(dt) {
    const { x, w, h, t } = this, X = w / 2, Y = h / 2, en = !!this.debut, u = en ? (performance.now() - this.debut) / 1000 / this.duree : 0; if (en && u >= 1) { this.finit(); return; } vers(this, 'ec', 0, 1.6, dt); const R = Math.min(w, h) * .4;
    if (en) { x.strokeStyle = rgba(TON.trait, .13); x.lineWidth = 2; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.stroke(); x.strokeStyle = rgba(TON.or, .5); x.beginPath(); x.arc(X, Y, R, -TAU / 4, -TAU / 4 + TAU * u); x.stroke(); }
    this.R = this.R.filter(r => t - r < 2.4); for (const r of this.R) { const p = (t - r) / 2.4; x.strokeStyle = rgba(TON.lum, (1 - p) * .7); x.lineWidth = 2; x.beginPath(); x.arc(X, Y, 10 + p * R * .9, 0, TAU); x.stroke(); }
    lumiere(x, X, Y, 60 + 6 * Math.sin(t * 1.3) + 46 * this.ec, .5 + .3 * this.ec); x.fillStyle = '#FFF9EA'; x.beginPath(); x.arc(X, Y, 8, 0, TAU); x.fill();
  }
}
SCHEMAS.exercice = Exercice;

/* ---------- deux réseaux qui ne montent pas ensemble ---------- */
class Bascule extends Toile {
  constructor(c) { super(c); this.k = this.but = 0; const r = alea(29), f = () => { const N = Array.from({ length: 30 }, (_, i) => { const a = i * 2.39996, q = Math.sqrt((i + .5) / 30); return [q * Math.cos(a) + (r() - .5) * .12, q * Math.sin(a) + (r() - .5) * .12]; }), L = []; N.forEach((p, i) => N.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1]), j]).filter(d => d[1] > i).sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(d => d[0] < .62 && L.push([i, d[1]]))); return { N, L }; }; this.A = f(); this.B = f(); }
  choisit(k) { this.but = k === 'point' ? 1 : 0; }
  reseau(o, X, Y, R, f, chaud, t) {
    const { x } = this, C = chaud ? TON.chaud[1] : TON.lum; if (f > .05) lumiere(x, X, Y, R * 1.75, .4 * f, chaud ? BRAISE : LUM); o.L.forEach(([a, b], i) => { const P = o.N[a], Q = o.N[b], e = Math.pow(.5 + .5 * Math.sin(t * (chaud ? 2.6 : 1.5) + i * (chaud ? 2.1 : .55)), 3); x.strokeStyle = rgba(mele(TON.trait, C, f), .14 + .7 * f * e); x.lineWidth = 1.3 + f * e; x.beginPath(); x.moveTo(X + P[0] * R, Y + P[1] * R); x.lineTo(X + Q[0] * R, Y + Q[1] * R); x.stroke(); });
    o.N.forEach(([a, b], i) => { const e = .5 + .5 * Math.sin(t * (chaud ? 2.6 : 1.5) + i * (chaud ? 1.7 : .4)); x.fillStyle = rgba(mele(TON.point, C, f * (.4 + .6 * e)), .45 + .55 * f); x.beginPath(); x.arc(X + a * R, Y + b * R, 2.1 + 1.7 * f * e, 0, TAU); x.fill(); });
  }
  peint(dt) {
    vers(this, 'k', this.but, 2.1, dt); const { x, w, h, k, t } = this, R = Math.min(w * .17, h * .25), d = Math.min(w * .27, 170), m = h * .5, an = entre(.17, -.17, doux(k)), y = Math.sin(an) * d; x.strokeStyle = rgba(TON.trait, .6); x.lineWidth = 2.4; x.lineCap = 'round'; const by = m + R + 26;
    x.beginPath(); x.moveTo(w / 2 - d * 1.05, by - Math.sin(an) * d * 1.05); x.lineTo(w / 2 + d * 1.05, by + Math.sin(an) * d * 1.05); x.stroke(); x.beginPath(); x.moveTo(w / 2, by + 2); x.lineTo(w / 2 - 13, by + 26); x.lineTo(w / 2 + 13, by + 26); x.closePath(); x.fillStyle = rgba(TON.trait, .16); x.fill(); x.stroke();
    this.reseau(this.A, w / 2 - d, m - y - 12, R, 1 - doux(k) * .94, true, t); this.reseau(this.B, w / 2 + d, m + y - 12, R, .06 + .94 * doux(k), false, t);
  }
}
SCHEMAS.bascule = Bascule;

/* ---------- le temps qu'il faut pour remarquer qu'on est parti ---------- */
class Progres extends Toile {
  constructor(c) { super(c); this.p = 0; const r = alea(41); this.V = Array.from({ length: 21 }, (_, i) => Math.max(.035, Math.exp(-i / 5.4) * (1 + (r() - .5) * .34))); }
  peint(dt) {
    this.p = calme ? 1 : Math.min(1.25, this.p + dt / 2.6); const { x, w, h, V } = this, n = V.length, b = h - 6, H = b - 26, l = w / n;
    V.forEach((v, i) => { const a = doux((this.p * n - i) / 3), y = Math.max(3, v * H * a), k = i / (n - 1); x.fillStyle = rgba(mele(TON.chaud[1], TON.lum, k), .5 + .5 * k); x.beginPath(); const X = i * l + l * .16, L = l * .68, q = Math.min(L / 2, 4); if (x.roundRect) x.roundRect(X, b - y, L, y, [q, q, 0, 0]); else x.rect(X, b - y, L, y); x.fill(); }); x.strokeStyle = rgba(TON.trait, .35); x.lineWidth = 1; x.beginPath(); x.moveTo(0, b + .5); x.lineTo(w, b + .5); x.stroke(); if (this.p > .9) lumiere(x, w - l / 2, b - V[n - 1] * H - 5, 18, doux((this.p - .9) / .3));
  }
}
SCHEMAS.progres = Progres;

/* ---------- le filtre : presque tout s'arrête, un point passe ---------- */
class Filtre extends Toile {
  constructor(c) { super(c); const r = alea(53); this.r = r; this.N = Array.from({ length: 620 }, () => [r(), r(), .5 + r() * .8, r()]); this.L = []; this.att = .6; }
  pose() { const g = this.w > 900; this.g = g; this.x0 = g ? this.w * .46 : 0; this.larg = this.w - this.x0; this.my = g ? this.h * .6 : this.libre * .74 + 24; }
  peint(dt) {
    const { x, w, t, my, x0, larg } = this, S = Array.from({ length: 8 }, () => []); this.att -= dt; if (this.att < 0) { this.att = 1.9; this.L.push([x0 + larg * (.2 + .6 * this.r()), my, 0]); }
    for (const p of this.N) { if (!calme) p[1] += dt * .27 * p[2]; const v = p[1], X = x0 + (p[0] + .012 * Math.sin(t * 1.4 + p[3] * 9)) * larg, Y = v * my; if (v >= 1) { p[1] = v - 1 - .1 * p[3]; p[0] = this.r(); } const pres = borne((v - .86) / .14), a = borne(v / .16) * (1 - pres); if (a > .02 && Y > -5) S[Math.round(a * 7)].push(X, Y + pres * 3, .9 + p[2]); }
    S.forEach((l, n) => { x.fillStyle = rgba(TON.point, .16 + .72 * n / 7); x.beginPath(); for (let i = 0; i < l.length; i += 3) { x.moveTo(l[i] + l[i + 2], l[i + 1]); x.arc(l[i], l[i + 1], l[i + 2], 0, TAU); } x.fill(); });
    const n = Math.round(larg / 6.2); for (let i = 0; i <= n; i++) { const X = x0 + i / n * larg, y = my + 3.2 * Math.sin(i * .32 + t * 1.6) + 2 * Math.sin(i * .77 - t); let l = 0; for (const q of this.L) l = Math.max(l, Math.exp(-(((X - q[0]) / 26) ** 2)) * Math.exp(-q[2] * 2.4)); const bord = this.g ? borne(i / n * 5) : 1; x.fillStyle = rgba(mele(TON.trait, TON.lum, l), (.6 + .4 * l) * bord); x.beginPath(); x.arc(X, y, 1.5 + 2 * l, 0, TAU); x.fill(); }
    this.L = this.L.filter(q => q[2] < 3.4); for (const q of this.L) { q[2] += dt; const y = q[1] + 10 + q[2] * (this.g ? 62 : 34), a = borne(q[2] * 5) * borne((3.4 - q[2]) / 1.3); lumiere(x, q[0], y, 30, a); x.globalAlpha = a; x.fillStyle = '#FFF9EA'; x.beginPath(); x.arc(q[0], y, 4, 0, TAU); x.fill(); x.globalAlpha = 1; }
    if (calme && !this.L.length) lumiere(x, x0 + larg / 2, my + 40, 30, 1);
  }
}
SCHEMAS.ouvertureFiltre = Filtre;

/* ---------- tout ce que les sens captent, puis ce qui arrive ---------- */
class Tri extends Toile {
  constructor(c) { super(c); this.k = this.but = 0; }
  choisit(k) { this.but = k === 'conscience' ? 1 : 0; }
  pose() { const p = this.pas = 11, r = alea(61); this.P = []; for (let y = p / 2; y < this.h; y += p) for (let x = p / 2; x < this.w; x += p) this.P.push([x + (r() - .5) * 3, y + (r() - .5) * 3, r() * TAU, r()]); this.C = [this.w * .62, this.h * .44]; }
  peint(dt) {
    vers(this, 'k', this.but, 1.9, dt); const { x, t, k } = this, [X, Y] = this.C, S = Array.from({ length: 8 }, () => []); for (const [a, b, p, q] of this.P) { const d = Math.hypot(a - X, b - Y), e = doux((k * 1.55 - d / (this.w * 1.1) * .0 - q * .55) / 1), l = (.42 + .58 * Math.pow(.5 + .5 * Math.sin(t * 2.6 + p), 2)) * (1 - e * .93); S[Math.round(l * 7)].push(a, b); }
    S.forEach((l, n) => { x.fillStyle = rgba(mele(TON.sourd, TON.lum, n / 7), .16 + .84 * n / 7); x.beginPath(); const r = 1.1 + 1.9 * n / 7; for (let i = 0; i < l.length; i += 2) { x.moveTo(l[i] + r, l[i + 1]); x.arc(l[i], l[i + 1], r, 0, TAU); } x.fill(); }); lumiere(x, X, Y, 44, doux((k - .4) / .6)); x.fillStyle = '#FFF9EA'; x.beginPath(); x.arc(X, Y, 3 + 1.6 * k, 0, TAU); x.fill();
  }
}
SCHEMAS.tri = Tri;

/* ---------- les cernes : ce qui a réglé le filtre ---------- */
class Cernes extends Toile {
  constructor(c) { super(c); this.a = [0, 0, 0]; this.i = 0; this.p = 0; const r = alea(71); this.H = Array.from({ length: 5 }, () => [r() * TAU, r() * TAU]); this.F = [9, 13, 18, 22]; }
  choisit(k) { this.i = ['enfance', 'emotions', 'aujourdhui'].indexOf(k); }
  peint(dt) {
    this.p = calme ? 1 : Math.min(1, this.p + dt / 2.4); for (let j = 0; j < 3; j++) vers(this.a, j, j === this.i ? 1 : 0, 3.4, dt); const { x, w, h, t, a } = this, N = 26, R = Math.min(w, h) * .47, X = w / 2, Y = h / 2, forme = (n, an) => { const q = n / N; let v = 0; this.H.forEach(([p, s], j) => { v += Math.sin(an * (j + 2) + p) * (.034 / (j * .55 + 1)) * (.35 + q); }); return R * Math.pow(q, .92) * (1 + v); };
    if (a[0] > .02) lumiere(x, X, Y, R * .56, .62 * a[0]); if (a[2] > .02) lumiere(x, X, Y, R * 1.5, .2 * a[2]);
    for (let n = 1; n <= N; n++) { const vu = doux((this.p * (N + 5) - n) / 4); if (vu <= 0) continue; const enf = n <= 7, fort = this.F.includes(n), der = n >= N - 1, l = Math.max(enf ? a[0] : 0, fort ? a[1] : 0, der ? a[2] : 0), C = fort && a[1] > .5 ? TON.chaud[1] : TON.lum, bat = l > .5 ? .86 + .14 * Math.sin(t * 2.2 + n) : 1; x.beginPath(); for (let i = 0; i <= 90; i++) { const an = i / 90 * TAU, q = forme(n, an); x.lineTo(X + q * Math.cos(an), Y + q * Math.sin(an)); } x.closePath(); x.strokeStyle = rgba(mele(TON.sourd, C, l), vu * (.42 + .58 * l) * bat); x.lineWidth = (fort ? 2.6 : 1.2) + 1.5 * l; x.stroke(); }
    x.fillStyle = rgba(TON.lum, .9); x.beginPath(); x.arc(X, Y, 2.6, 0, TAU); x.fill();
  }
}
SCHEMAS.cernes = Cernes;

/* ---------------------------------------------------------------- la fin du guide : une question, puis un moment */
const mailConnu = () => ESSAI ? '' : memoire.lit(SITE + '-mail');
function avance(etape, question) { compte(etape); const mail = mailConnu(); if (!mail) return; try { fetch(ENVOI, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guide: GUIDE, mail, etape, question }) }).catch(() => {}); } catch (e) {} }
(() => {
  const Q = $$('.questions button'), V = $('#vers'), A = $('#appel'); let choisie = '';
  Q.forEach(b => b.addEventListener('click', () => { const neuve = choisie !== (choisie = b.textContent.trim()); Q.forEach(x => x.setAttribute('aria-pressed', x === b)); $('.questions').classList.add('choisi'); V.hidden = false; if (neuve) avance('question', choisie); setTimeout(() => V.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'center' }), 60); }));
  A.addEventListener('click', () => { avance('appel', choisie); try { sessionStorage.setItem(SITE + '-appel', JSON.stringify({ de: 'guide ' + GUIDE.replace(/^[a-z]+-/, ''), question: choisie })); } catch (e) {} });
})();

/* la personne vient d'un message privé ou d'un mail : elle n'a qu'à y répondre */
{ const E = $('#ecrire'), ou = lien.get('mot') ? 'mon message privé' : lien.get('de') === 'mail' ? 'mon mail' : ''; if (E && ou) E.textContent = `Tu préfères écrire\u00a0? Réponds simplement à ${ou}.`; }
/* ceux qui n'avaient pas coché la case peuvent demander les cinq mails une fois le guide lu. Ceux qui l'ont cochée aujourd'hui voient quand le premier arrive */
const relance = $('#relance'), demain = $('#demain');
function lesCinq() {
  if (!relance) return; const quand = memoire.lit(SITE + '-suite'), mail = ESSAI ? '' : memoire.lit(SITE + '-mail'), choisi = ESSAI ? F.suite.checked : !!quand;
  relance.hidden = choisi || !(mail || ESSAI); demain.hidden = !(choisi && (ESSAI || quand === jourMeme())); if (!demain.hidden) demain.textContent = 'Demain à 7\u00a0h, tu reçois le premier des cinq mails.';
}
if (relance) {
  document.addEventListener('ouvert', lesCinq); const M = $('#matins'), envoi = $('button', M);
  M.addEventListener('submit', async e => {
    e.preventDefault(); envoi.disabled = true; let j = null; const texte = phrase($('h3', relance)) + ' ' + phrase($('p', relance)) + ' ' + phrase($('.petit', relance));
    if (ESSAI) j = { ok: true }; else try { j = await (await fetch(ENVOI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guide: GUIDE, mail: memoire.lit(SITE + '-mail'), etape: 'suite', accord_texte: texte.slice(0, 300), prenom: M.prenom.value.trim(), fuseau: heureIci }) })).json(); } catch (x) { /* pas de réseau */ }
    envoi.disabled = false; if (!j || !j.ok) { demain.hidden = false; demain.textContent = 'Ça n’a pas marché. Réessaie dans un instant.'; return; }
    if (!ESSAI) { memoire.ecrit(SITE + '-suite', jourMeme()); if (M.prenom.value.trim()) memoire.ecrit(SITE + '-prenom', M.prenom.value.trim()); } relance.hidden = true; demain.hidden = false; demain.textContent = 'C’est noté. Le premier arrive demain à 7\u00a0h.'; demain.classList.add('neuf');
  });
}
/* envoyer le guide à quelqu'un : le partage du téléphone, sinon le lien copié */
const partage = $('#partage');
if (partage) partage.addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?de=partage';
  try { if (navigator.share) await navigator.share({ title: document.title.split(' | ')[0], text: 'J’ai pensé à toi en lisant ça.', url }); else { await navigator.clipboard.writeText(url); partage.textContent = 'Lien copié'; } } catch (e) { if (!e || e.name !== 'AbortError') partage.textContent = url.replace('https://', ''); }
});

/* ---------------------------------------------------------------- tout démarre ici */
$$('[data-schema]').forEach(monte);
const connu = memoire.lit(SITE + '-mail'), petitNom = memoire.lit(SITE + '-prenom'); if (connu && !ESSAI) F.adresse.value = connu; if (petitNom && !ESSAI) for (const c of [F.prenom, relance && $('#matins').prenom]) if (c && !c.value) c.value = petitNom;
/* #lire : la personne vient de laisser son adresse sur la page d'accueil, elle entre directement */
const entree = location.hash === '#lire'; if (entree) history.replaceState(null, '', location.pathname + location.search);
if (entree || (!ESSAI && memoire.lit(GUIDE))) ouvre(entree);

})();
