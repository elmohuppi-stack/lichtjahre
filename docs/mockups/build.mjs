// Erzeugt docs/mockups/index.html: statische Mockups mit echten Sternpositionen.
// Aufruf: node docs/mockups/build.mjs
import * as A from 'astronomy-engine';
import { readFileSync, writeFileSync } from 'node:fs';

const LY = 3.26156;
const data = JSON.parse(readFileSync(new URL('../../public/data/stars.json', import.meta.url), 'utf8'));
const OBS = new A.Observer(50, 10, 0);
const TIME = A.MakeTime(new Date('2026-12-12T21:00:00Z')); // 22:00 MEZ
const W = 360, H = 760;

// ---------- Hilfsfunktionen ----------
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const f1 = (x) => x.toFixed(1);

function raDec(s) {
  const [x, y, z] = s.xyz; const r = Math.hypot(x, y, z);
  return { ra: ((Math.atan2(y, x) * 12) / Math.PI + 24) % 24, dec: (Math.asin(z / r) * 180) / Math.PI };
}

function colorFromCI(ci) {
  if (ci === null || !Number.isFinite(ci)) return [255, 255, 255];
  const t = 4600 * (1 / (0.92 * ci + 1.7) + 1 / (0.92 * ci + 0.62));
  const k = t / 100;
  let r = k <= 66 ? 255 : 329.7 * Math.pow(k - 60, -0.1332);
  let g = k <= 66 ? 99.47 * Math.log(k) - 161.12 : 288.12 * Math.pow(k - 60, -0.0755);
  let b = k >= 66 ? 255 : k <= 19 ? 0 : 138.52 * Math.log(k - 10) - 305.04;
  const c = (v) => Math.round(Math.min(255, Math.max(0, v)));
  // etwas entsättigen: das Auge sieht Sternfarben blasser
  const m = (c(r) + c(g) + c(b)) / 3;
  return [c(r), c(g), c(b)].map((v) => Math.round(m + (v - m) * 0.75));
}

// Stereografische Projektion: Vektor v in einer Basis (rechts, oben, vorn)
function projector(right, up, fwd, k, cx, cy) {
  return (v) => {
    const Z = dot(v, fwd);
    if (Z < -0.2) return null;
    return [cx + (2 * k * dot(v, right)) / (1 + Z), cy - (2 * k * dot(v, up)) / (1 + Z)];
  };
}

// Horizontvektor (x Ost, y Nord, z oben)
const enu = (az, alt) => {
  const a = (az * Math.PI) / 180, h = (alt * Math.PI) / 180;
  return [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
};

function starDot(x, y, mag, limit, ci, opacity = 1) {
  if (mag > limit) return '';
  const r = Math.max(0.45, 3.3 - 0.52 * mag);
  const [cr, cg, cb] = colorFromCI(ci);
  const a = Math.min(1, 0.35 + (limit - mag) * 0.4) * opacity;
  const col = `rgb(${cr},${cg},${cb})`;
  let s = '';
  // weiches Leuchten nur für helle Sterne, als Verlauf statt Scheibe
  if (mag < 1.8) s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 4)}" fill="url(#halo)" opacity="${(0.55 * a).toFixed(2)}"/>`;
  s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${col}" opacity="${a.toFixed(2)}"/>`;
  return s;
}

const byHip = new Map(data.stars.filter((s) => s.hip).map((s) => [s.hip, s]));
const oriLines = data.constellations.find((c) => c.abbr === 'Ori').lines;

// ---------- Himmel heute Abend ----------
const VIEW = { az: 112, alt: 32 };
function skyScreen(limit, city) {
  const fwd = enu(VIEW.az, VIEW.alt);
  const right = norm(cross(fwd, [0, 0, 1]));
  const up = cross(right, fwd);
  const k = 180 / (2 * Math.tan((22.5 * Math.PI) / 180)); // horizontales Sichtfeld ≈ 90°
  const P = projector(right, up, fwd, k, W / 2, 330);
  const pos = new Map();
  let out = '';
  let count = 0;
  for (const s of data.stars) {
    const { ra, dec } = raDec(s);
    const h = A.Horizon(TIME, OBS, ra, dec);
    if (h.altitude <= 0) continue;
    // Extinktion in Horizontnähe
    const mag = s.mag + (h.altitude < 10 ? (10 - h.altitude) * 0.12 : 0);
    if (mag <= limit) count++;
    const p = P(enu(h.azimuth, h.altitude));
    if (!p || p[0] < -5 || p[0] > W + 5 || p[1] < -5 || p[1] > H) continue;
    if (s.hip) pos.set(s.hip, p);
    out += starDot(p[0], p[1], mag, limit, s.ci);
  }
  // Horizontlinie und Boden
  let ground = 'M -10 ' + H;
  for (let az = VIEW.az - 70; az <= VIEW.az + 70; az += 2) {
    const p = P(enu(az, 0)); if (p) ground += ` L ${f1(p[0])} ${f1(p[1] + 3 * Math.sin(az * 0.7) + 2 * Math.sin(az * 2.3))}`;
  }
  ground += ` L ${W + 10} ${H} Z`;
  const glow = city
    ? `<rect width="${W}" height="${H}" fill="url(#cityglow)"/>`
    : `<rect width="${W}" height="${H}" fill="url(#darkglow)"/>`;
  // Orion-Linien dezent
  let lines = '';
  for (const chain of oriLines) for (let i = 0; i + 1 < chain.length; i++) {
    const a = pos.get(chain[i]), b = pos.get(chain[i + 1]);
    if (a && b) lines += `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#7d9cd6" stroke-opacity="${city ? 0.25 : 0.35}" stroke-width="0.8"/>`;
  }
  // Beschriftungen
  const labels = [[32349, 'Sirius'], [27989, 'Beteigeuze'], [24436, 'Rigel'], [37279, 'Prokyon'], [37826, 'Pollux'], [24608, 'Kapella'], [21421, 'Aldebaran']];
  let lab = '';
  for (const [hip, name] of labels) { const p = pos.get(hip); if (p) lab += `<text x="${f1(p[0] + 7)}" y="${f1(p[1] + 4)}" class="lbl">${name}</text>`; }
  const oc = pos.get(26311); if (oc && !city) lab += `<text x="${f1(oc[0] - 26)}" y="${f1(oc[1] + 34)}" class="con">ORION</text>`;
  // Jupiter
  const jeq = A.Equator('Jupiter', TIME, OBS, true, true); const jh = A.Horizon(TIME, OBS, jeq.ra, jeq.dec, 'normal');
  const jp = P(enu(jh.azimuth, Math.max(jh.altitude, 1.5)));
  const jup = jp ? `<circle cx="${f1(jp[0])}" cy="${f1(jp[1])}" r="3.6" fill="#ffe9c4"/><circle cx="${f1(jp[0])}" cy="${f1(jp[1])}" r="9" fill="#ffe9c4" opacity="0.15"/><text x="${f1(jp[0] + 9)}" y="${f1(jp[1] - 8)}" class="planet">Jupiter</text>` : '';
  const pleiades = (() => { const h = A.Horizon(TIME, OBS, 3.79, 24.1); const p = P(enu(h.azimuth, h.altitude)); return p && p[1] > 0 ? `<text x="${f1(p[0] + 8)}" y="${f1(p[1] + 3)}" class="lbl dim">Plejaden</text>` : ''; })();
  // Kompass
  let comp = '';
  for (const [az, n] of [[90, 'O'], [135, 'SO'], [180, 'S'], [45, 'NO']]) { const p = P(enu(az, 0)); if (p && p[0] > 10 && p[0] < W - 10) comp += `<text x="${f1(p[0])}" y="${f1(p[1] + 22)}" class="comp">${n}</text>`; }
  return { svg: glow + lines + out + jup + lab + (city ? '' : pleiades) + `<path d="${ground}" fill="#070a10"/>` + comp, count };
}

// ---------- Orion frontal ----------
const ORION = [27989, 24436, 25336, 25930, 26311, 26727, 27366, 26207];
function orionFront(highlight) {
  const c = norm(ORION.map((h) => norm(byHip.get(h).xyz)).reduce((a, v) => a.map((x, i) => x + v[i]), [0, 0, 0]));
  const up = norm([0, 0, 1].map((x, i) => x - c[2] * c[i]));
  const right = cross(c, up);
  const P = projector(right, up, c, 520, W / 2, 300);
  const pos = new Map();
  let bg = '', fg = '';
  for (const s of data.stars) {
    const p = P(norm(s.xyz)); if (!p || p[0] < -5 || p[0] > W + 5 || p[1] < -5 || p[1] > 620) continue;
    pos.set(s.hip, p);
    if (ORION.includes(s.hip)) continue;
    bg += starDot(p[0], p[1], s.mag, 5.2, s.ci, 0.35);
  }
  let lines = '';
  for (const chain of oriLines) for (let i = 0; i + 1 < chain.length; i++) {
    const a = pos.get(chain[i]), b = pos.get(chain[i + 1]);
    if (a && b) lines += `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#f3c777" stroke-opacity="0.55" stroke-width="1"/>`;
  }
  const names = { 27989: 'Beteigeuze', 24436: 'Rigel', 25336: 'Bellatrix', 27366: 'Saiph', 26311: 'Alnilam' };
  for (const h of ORION) {
    const s = byHip.get(h); const p = pos.get(h);
    fg += starDot(p[0], p[1], s.mag - 0.6, 6, s.ci);
    if (names[h]) fg += `<text x="${f1(p[0] + 9)}" y="${f1(p[1] + 4)}" class="lbl">${names[h]}</text>`;
    if (h === highlight) fg += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="11" fill="none" stroke="#ff9f7a" stroke-width="1.5"/>`;
  }
  return bg + lines + fg;
}

// ---------- Orion von der Seite ----------
// Spannen: HYG-Wert und andere Schätzungen (vorläufig, siehe Konzept)
const SPANS = { 27989: [498, 720], 25930: [692, 1200], 26311: [1200, 1977] };
function orionSide() {
  const c = norm(ORION.slice(0, 7).map((h) => norm(byHip.get(h).xyz)).reduce((a, v) => a.map((x, i) => x + v[i]), [0, 0, 0]));
  const up = norm([0, 0, 1].map((x, i) => x - c[2] * c[i]));
  // Entfernung nach oben (Sonne unten), Nord-Süd-Versatz nach rechts, beides im selben Maßstab
  const sunX = 120, sunY = 560, s = 0.235; // px pro Lichtjahr
  const P = (v) => [sunX + dot(v, up) * LY * s, sunY - dot(v, c) * LY * s];
  const pos = new Map();
  for (const h of ORION.slice(0, 7)) pos.set(h, P(byHip.get(h).xyz));
  let g = '';
  // Entfernungsringe
  for (const ly of [500, 1000, 1500, 2000]) {
    const y = sunY - ly * s;
    g += `<line x1="24" y1="${f1(y)}" x2="${W - 24}" y2="${f1(y)}" stroke="#2a3550" stroke-dasharray="2 4"/><text x="28" y="${f1(y - 4)}" class="axis">${ly.toLocaleString('de-DE')} Lj</text>`;
  }
  // Sichtlinien zur Sonne
  for (const [h, p] of pos) g += `<line x1="${sunX}" y1="${sunY}" x2="${f1(p[0])}" y2="${f1(p[1])}" stroke="#7d9cd6" stroke-opacity="0.22"/>`;
  // Unsicherheit entlang der Sichtlinie
  for (const [h, [lo, hi]] of Object.entries(SPANS)) {
    const v = norm(byHip.get(+h).xyz);
    const a = P(v.map((x) => (x * lo) / LY)), b = P(v.map((x) => (x * hi) / LY));
    g += `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#f3c777" stroke-opacity="0.35" stroke-width="6" stroke-linecap="round"/>`;
  }
  // Figur
  for (const chain of oriLines) for (let i = 0; i + 1 < chain.length; i++) {
    const a = pos.get(chain[i]), b = pos.get(chain[i + 1]);
    if (a && b) g += `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="#f3c777" stroke-opacity="0.6"/>`;
  }
  const names = { 27989: 'Beteigeuze', 24436: 'Rigel', 25336: 'Bellatrix', 25930: 'Mintaka', 26311: 'Alnilam', 26727: 'Alnitak', 27366: 'Saiph' };
  for (const [h, p] of pos) {
    const st = byHip.get(h);
    g += starDot(p[0], p[1], st.mag - 0.6, 6, st.ci);
    const ly = Math.round((st.dist * LY) / 10) * 10;
    // Mintaka und Saiph links beschriften, sonst überlappen sie mit Alnitak
    const left = h === 25930 || h === 27366;
    g += `<text x="${f1(p[0] + (left ? -10 : 10))}" y="${f1(p[1] + 4)}" class="lbl" text-anchor="${left ? 'end' : 'start'}">${names[h]} <tspan class="dist">${ly.toLocaleString('de-DE')} Lj</tspan></text>`;
  }
  g += `<circle cx="${sunX}" cy="${sunY}" r="4" fill="#ffd36b"/><text x="${sunX + 10}" y="${sunY + 4}" class="lbl">Sonne</text>`;
  g += `<text x="${sunX}" y="${sunY + 24}" class="axis" text-anchor="middle">↑ Blickrichtung von der Erde</text>`;
  return g;
}

// ---------- Rahmen ----------
const defs = `<defs>
  <radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="0.35" stop-color="#cfdcff" stop-opacity="0.15"/><stop offset="1" stop-color="#cfdcff" stop-opacity="0"/></radialGradient>
  <linearGradient id="darkglow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03050b"/><stop offset="0.55" stop-color="#070b18"/><stop offset="0.7" stop-color="#0f1630"/></linearGradient>
  <linearGradient id="cityglow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0f1c"/><stop offset="0.5" stop-color="#1e1e2c"/><stop offset="0.7" stop-color="#4a3826"/></linearGradient>
</defs>`;

function phone(inner, overlay, bgFill = '#03050b') {
  return `<div class="phone"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">${defs}<rect width="${W}" height="${H}" fill="${bgFill}"/>${inner}</svg><div class="overlay">${overlay}</div></div>`;
}

const dark = skyScreen(5.5, false);
const city = skyScreen(3.0, true);

const screens = [
  {
    title: '1 · Heute Abend',
    note: `Startbildschirm. Echter Himmel um 22 Uhr, Blick nach Südosten. Nur was man auf dem Land wirklich sieht (Grenzhelligkeit 5,5). Jupiter geht gerade auf. Die Orion-Linien sind dezent.`,
    html: phone(dark.svg, `
      <div class="top"><span>Heute · 22:00</span><span class="pill">Blick nach Südosten</span></div>
      <div class="sheet">
        <div class="grab"></div>
        <h3>Heute sichtbar</h3>
        <ul class="tonight">
          <li><b>Jupiter</b> geht gerade im Osten auf, sehr hell</li>
          <li><b>Saturn</b> im Südwesten</li>
          <li><b>Orion</b> und das Wintersechseck</li>
          <li><b>Geminiden:</b> Höhepunkt morgen Nacht</li>
        </ul>
        <div class="sky"><span>Großstadt</span><div class="track"><div class="knob" style="left:72%"></div></div><span>Dunkel</span></div>
        <p class="count">${dark.count.toLocaleString('de-DE')} Sterne über dem Horizont</p>
      </div>`),
  },
  {
    title: '2 · Himmel in der Großstadt',
    note: `Derselbe Himmel mit Grenzhelligkeit 3 und Lichtglocke am Horizont. Orion bleibt erkennbar, fast alles andere verschwindet.`,
    html: phone(city.svg, `
      <div class="top"><span>Heute · 22:00</span><span class="pill">Blick nach Südosten</span></div>
      <div class="sheet">
        <div class="grab"></div>
        <h3>Wie viele Sterne siehst du?</h3>
        <div class="sky"><span>Großstadt</span><div class="track"><div class="knob" style="left:4%"></div></div><span>Dunkel</span></div>
        <p class="count big">${city.count} Sterne</p>
        <p class="sub">Auf dem Land wären es ${dark.count.toLocaleString('de-DE')}, an einem wirklich dunklen Ort über 4.000.</p>
      </div>`),
  },
  {
    title: '3 · Orion zerfällt · Schritt 1',
    note: `Die Geschichte beginnt mit der vertrauten Figur. Die anderen Sterne sind abgedunkelt.`,
    html: phone(orionFront(), `
      <div class="top"><span class="back">‹ Geschichten</span><span class="steps"><i class="on"></i><i></i><i></i></span></div>
      <div class="card">
        <p class="kicker">Orion zerfällt</p>
        <h2>Sieben helle Sterne, eine Figur.</h2>
        <p>Der Jäger Orion ist eines der bekanntesten Sternbilder. Aber gehören seine Sterne überhaupt zusammen?</p>
        <button>Von der Seite ansehen →</button>
      </div>`),
  },
  {
    title: '4 · Orion zerfällt · Schritt 2',
    note: `Nach dem Kameraschwenk: Blick von der Seite, gleicher Maßstab in beide Richtungen. Die Sonne liegt unten. Die gelben Balken zeigen, wie unsicher die Entfernung ist (Werte vorläufig).`,
    html: phone(orionSide(), `
      <div class="top"><span class="back">‹ Geschichten</span><span class="steps"><i></i><i class="on"></i><i></i></span></div>
      <div class="card compact">
        <h2>1.700 Lichtjahre tief.</h2>
        <p>Bellatrix ist uns achtmal näher als Alnilam. Nur von der Erde aus sehen die Sterne wie eine Figur aus.</p>
      </div>`),
  },
  {
    title: '5 · Sterninfo',
    note: `Tippen auf einen Stern. Entfernung als Spanne, Lichtlaufzeit mit geschichtlichem Bezug, Größe mit Vergleich.`,
    html: phone(orionFront(27989), `
      <div class="top"><span class="back">‹ Orion</span><span></span></div>
      <div class="sheet tall">
        <div class="grab"></div>
        <p class="kicker red">Roter Überriese · Orion</p>
        <h2>Beteigeuze</h2>
        <dl>
          <dt>Entfernung</dt><dd>500 bis 720 Lichtjahre<small>Messungen gehen auseinander</small></dd>
          <dt>Ihr Licht</dt><dd>ist zwischen 1300 und 1530 losgeflogen<small>etwa zur Zeit von Gutenberg</small></dd>
          <dt>Größe</dt><dd>An Stelle der Sonne würde sie bis über die Marsbahn reichen.</dd>
        </dl>
      </div>`),
  },
  {
    title: '6 · Geschichten',
    note: `Übersicht. In der ersten Version gibt es nur „Orion zerfällt“, die anderen sind als „bald“ markiert.`,
    html: phone('', `
      <div class="top"><span class="title">Geschichten</span><span></span></div>
      <div class="stories">
        <div class="story on"><b>Orion zerfällt</b><span>Gehören die Sterne einer Figur zusammen?</span><em>2 Min.</em></div>
        <div class="story"><b>Der Große Wagen ist eine Familie</b><span>Fünf von sieben ziehen gemeinsam durchs All.</span><em>bald</em></div>
        <div class="story"><b>Nah und fern</b><span>Hell heißt nicht nah.</span><em>bald</em></div>
        <div class="story"><b>Blick von Sirius zurück</b><span>Wie unauffällig ist unsere Sonne?</span><em>bald</em></div>
        <div class="story"><b>Dein Geburtstagsstern</b><span>Sein Licht flog los, als du geboren wurdest.</span><em>bald</em></div>
      </div>
      <nav class="tabs"><span>Himmel</span><span class="on">Geschichten</span></nav>`, '#070a12'),
  },
];

const css = `
:root{color-scheme:dark}
body{margin:0;background:#0b0e15;color:#d9e1f2;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
header{max-width:1200px;margin:0 auto;padding:40px 24px 8px}
header h1{font-size:28px;margin:0 0 6px;font-weight:650;letter-spacing:-.01em}
header p{margin:0;max-width:70ch;color:#9aa6bf}
.grid{max-width:1200px;margin:0 auto;padding:24px;display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:40px 28px}
figure{margin:0}
figcaption{margin-top:12px}
figcaption b{display:block;font-size:15px}
figcaption span{color:#9aa6bf;font-size:13.5px}
.phone{position:relative;width:360px;height:760px;border-radius:34px;overflow:hidden;box-shadow:0 0 0 8px #1a1f2b,0 20px 50px rgba(0,0,0,.5);font-family:system-ui,sans-serif}
.phone svg{display:block}
.lbl{fill:#dfe6f5;font-size:11.5px}
.lbl.dim{fill:#9aa6bf}
.dist{fill:#f3c777}
.con{fill:#7d9cd6;font-size:10px;letter-spacing:.2em}
.planet{fill:#ffe9c4;font-size:12px;font-weight:600}
.comp{fill:#5d6a85;font-size:11px;text-anchor:middle;font-weight:600}
.axis{fill:#5d6a85;font-size:10px}
.overlay{position:absolute;inset:0;pointer-events:none}
.top{position:absolute;top:0;left:0;right:0;padding:22px 20px;display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#c5cfe3}
.top .title{font-size:20px;font-weight:650;color:#fff}
.pill{background:rgba(255,255,255,.08);padding:4px 10px;border-radius:99px}
.back{color:#9fb6e0}
.steps{display:flex;gap:6px}.steps i{width:18px;height:3px;border-radius:2px;background:#33405c}.steps i.on{background:#f3c777}
.sheet{position:absolute;left:0;right:0;bottom:0;background:rgba(14,18,28,.94);border-radius:22px 22px 0 0;padding:10px 20px 26px;backdrop-filter:blur(6px)}
.sheet.tall{padding-bottom:34px}
.grab{width:36px;height:4px;border-radius:2px;background:#3a4560;margin:0 auto 12px}
.sheet h3{margin:0 0 8px;font-size:15px}
.tonight{list-style:none;margin:0 0 14px;padding:0;font-size:13px;color:#b6c1d8}
.tonight li{padding:5px 0;border-bottom:1px solid #1f2738}
.tonight b{color:#fff;font-weight:600}
.sky{display:flex;align-items:center;gap:10px;font-size:11.5px;color:#8c98b3}
.track{flex:1;height:4px;border-radius:2px;background:linear-gradient(90deg,#6b4b2a,#1b2440 60%,#0a0f1e);position:relative}
.knob{position:absolute;top:-7px;width:18px;height:18px;border-radius:50%;background:#e8eefb;transform:translateX(-50%)}
.count{margin:10px 0 0;font-size:13px;color:#c5cfe3;text-align:center}
.count.big{font-size:30px;font-weight:650;color:#fff;margin-top:14px}
.sub{font-size:13px;color:#9aa6bf;text-align:center;margin:4px 0 0}
.card{position:absolute;left:16px;right:16px;bottom:22px;background:rgba(14,18,28,.92);border-radius:18px;padding:18px 18px 20px}
.card.compact{padding:14px 18px}
.kicker{margin:0 0 4px;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#f3c777}
.kicker.red{color:#ff9f7a}
.card h2,.sheet h2{margin:0 0 6px;font-size:21px;line-height:1.25;color:#fff}
.card p{margin:0;font-size:13.5px;color:#b6c1d8}
.card button{margin-top:14px;width:100%;padding:12px;border-radius:12px;border:0;background:#f3c777;color:#1a1408;font-weight:650;font-size:14px}
dl{margin:8px 0 0;display:grid;grid-template-columns:86px 1fr;gap:10px 12px;font-size:13.5px}
dt{color:#8c98b3}dd{margin:0;color:#e4eaf7}dd small{display:block;color:#8c98b3;font-size:12px}
.stories{position:absolute;top:76px;left:16px;right:16px;display:flex;flex-direction:column;gap:10px}
.story{background:#111726;border:1px solid #1d2539;border-radius:14px;padding:12px 14px;display:grid;grid-template-columns:1fr auto;gap:2px 10px;opacity:.55}
.story.on{opacity:1;border-color:#f3c77755;background:linear-gradient(135deg,#1a1d2b,#111726)}
.story b{font-size:14.5px;color:#fff}.story span{grid-column:1;font-size:12.5px;color:#9aa6bf}.story em{grid-row:1/3;grid-column:2;align-self:center;font-style:normal;font-size:11.5px;color:#f3c777}
.tabs{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-around;padding:14px 0 24px;border-top:1px solid #1d2539;font-size:12.5px;color:#7e8aa5}.tabs .on{color:#f3c777}
`;

const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lichtjahre · Mockups</title><style>${css}</style></head>
<body>
<header>
  <h1>Lichtjahre · Mockups</h1>
  <p>Die wichtigsten Bildschirme der ersten Version. Die Sternpositionen sind echt: HYG-Daten, 12.12.2026, 22:00 MEZ, 50° N / 10° O. Texte und Werte der Geschichten sind vorläufig.</p>
</header>
<main class="grid">
${screens.map((s) => `<figure>${s.html}<figcaption><b>${s.title}</b><span>${s.note}</span></figcaption></figure>`).join('\n')}
</main>
</body></html>`;

writeFileSync(new URL('./index.html', import.meta.url), html);
console.log('ok', { land: dark.count, stadt: city.count });
