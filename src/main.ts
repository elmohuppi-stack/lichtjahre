// Lichtjahre, erste Version: Himmel heute Abend, Geschichte „Orion zerfällt“, Sterninfo.
import { loadSky, LY_PER_PC, type SkyData, type Star } from './data';
import { colorFromCI, horizonsFor, stereo, visiblePlanets, type Horizon, type Observer, type Planet } from './sky';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('canvas');
const ctx = canvas.getContext('2d')!;

// Orion: die acht Sterne der Figur und die vorläufigen Entfernungsspannen (Lichtjahre)
const ORION = [27989, 24436, 25336, 25930, 26311, 26727, 27366];
const ORION_NAMES: Record<number, string> = { 27989: 'Beteigeuze', 24436: 'Rigel', 25336: 'Bellatrix', 25930: 'Mintaka', 26311: 'Alnilam', 26727: 'Alnitak', 27366: 'Saiph' };
const SPANS: Record<number, [number, number]> = { 27989: [498, 720], 25930: [692, 1200], 26311: [1200, 1977] };

type Hit = { x: number; y: number; star: Star; ly: number };

let sky: SkyData;
let starByHip = new Map<number, Star>();
let obs: Observer = { lat: 50, lon: 10, time: new Date() };
let horizons: Horizon[] = [];
let planets: Planet[] = [];
let view = { az: 112, alt: 32 };
let limit = 5.5;
let showLines = true;
let tab: 'sky' | 'story' = 'sky';
let morph = 0;
let hits: Hit[] = [];
let W = 0, H = 0;
interface OrionView {
  front: Map<number, [number, number]>;
  side: Map<number, [number, number]>;
  sun: [number, number];
  bg: { x: number; y: number; mag: number; ci: number | null }[];
}
let orion: OrionView | null = null;
let drag: { x: number; y: number; moved: number } | null = null;
let morphRaf = 0;

// ---------- Berechnung ----------
function refreshSky() {
  obs.time = new Date();
  horizons = horizonsFor(sky.stars, obs);
  planets = visiblePlanets(obs);
  renderPlanets();
  draw();
}

function renderPlanets() {
  const ul = $('planets');
  ul.innerHTML = '';
  if (planets.length === 0) {
    ul.innerHTML = '<li class="muted">Heute Abend keine hellen Planeten über dem Horizont.</li>';
    return;
  }
  for (const p of planets) {
    const li = document.createElement('li');
    li.innerHTML = `<b>${p.name}</b> · ${compass(p.az)} · ${Math.round(p.alt)}° hoch · Helligkeit ${p.mag.toFixed(1).replace('.', ',')}`;
    ul.appendChild(li);
  }
}

function compass(az: number): string {
  return ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.round(az / 45) % 8];
}

function limitLabel(v: number): string {
  if (v < 3.5) return 'Großstadt';
  if (v < 4.5) return 'Stadtrand';
  if (v < 5.8) return 'Land';
  return 'dunkler Ort';
}

// ---------- Himmel ----------
function drawSky() {
  const k = Math.min(W, H) * 0.62;
  const cx = W / 2, cy = H * 0.46;
  hits = [];
  const pos = new Map<number, [number, number]>();
  let visible = 0;

  // Horizontlinie
  ctx.beginPath();
  let pen = false;
  for (let az = 0; az <= 360; az += 2) {
    const p = stereo(az, 0, view, k, cx, cy);
    if (!p) { pen = false; continue; }
    if (pen) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
    pen = true;
  }
  ctx.strokeStyle = 'rgba(243,199,119,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Sterne
  sky.stars.forEach((s, i) => {
    const h = horizons[i];
    if (!h || h.alt <= 0) return;
    // Dunst über dem Horizont: Sterne erscheinen dort schwächer
    const mag = s.mag + (h.alt < 10 ? (10 - h.alt) * 0.12 : 0);
    if (mag > limit) return;
    const p = stereo(h.az, h.alt, view, k, cx, cy);
    if (!p || p[0] < -10 || p[0] > W + 10 || p[1] < -10 || p[1] > H + 10) return;
    visible++;
    if (s.hip) pos.set(s.hip, p);
    drawStar(p[0], p[1], mag, s.ci, 1);
    if (mag < 3.5) hits.push({ x: p[0], y: p[1], star: s, ly: s.dist * LY_PER_PC });
  });

  // Sternbildlinien
  if (showLines) {
    ctx.strokeStyle = 'rgba(125,156,214,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const c of sky.constellations) for (const chain of c.lines) for (let j = 0; j + 1 < chain.length; j++) {
      const a = pos.get(chain[j]), b = pos.get(chain[j + 1]);
      if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    }
    ctx.stroke();
  }

  // Namen der hellsten Sterne
  ctx.font = '11.5px system-ui, sans-serif';
  ctx.fillStyle = '#dfe6f5';
  for (const hit of hits) {
    if (hit.star.name && hit.star.mag < 2.2) ctx.fillText(hit.star.name, hit.x + 7, hit.y + 4);
  }

  // Planeten
  for (const pl of planets) {
    const p = stereo(pl.az, pl.alt, view, k, cx, cy);
    if (!p) continue;
    ctx.beginPath();
    ctx.arc(p[0], p[1], 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9c4';
    ctx.fill();
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(pl.name, p[0] + 9, p[1] - 7);
  }

  $('count').textContent = `${visible.toLocaleString('de-DE')} Sterne über dem Horizont, die bei diesem Himmel sichtbar sind`;
}

function drawStar(x: number, y: number, mag: number, ci: number | null, alpha: number) {
  const r = Math.max(0.5, 2.8 - 0.45 * mag);
  const [R, G, B] = colorFromCI(ci);
  const a = Math.min(1, 0.4 + (limit - mag) * 0.35) * alpha;
  const col = `${R},${G},${B}`;
  if (mag < 1.8) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, `rgba(${col},${0.5 * a})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(${col},${a})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- Orion ----------
function computeOrion() {
  const stars = ORION.map((h) => starByHip.get(h)).filter((s): s is Star => !!s);
  // Blickrichtung: Mittel der Figur
  const sum = [0, 0, 0];
  for (const s of stars) { const l = Math.hypot(...s.xyz); for (let i = 0; i < 3; i++) sum[i] += s.xyz[i] / l; }
  const cl = Math.hypot(...sum);
  const c = sum.map((v) => v / cl);
  // Oben: Himmelsnordpol senkrecht zur Blickrichtung
  const zdot = c[2];
  const u0 = [-zdot * c[0], -zdot * c[1], 1 - zdot * c[2]];
  const ul = Math.hypot(...u0);
  const up = u0.map((v) => v / ul);
  const right = [c[1] * up[2] - c[2] * up[1], c[2] * up[0] - c[0] * up[2], c[0] * up[1] - c[1] * up[0]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const front = new Map<number, [number, number]>();
  const unit = (x: number[]) => { const l = Math.hypot(...x); return x.map((v) => v / l); };
  let maxAbs = 0;
  for (const s of stars) {
    const l = Math.hypot(...s.xyz);
    const v = s.xyz.map((x) => x / l);
    maxAbs = Math.max(maxAbs, Math.abs(dot(v, right)), Math.abs(dot(v, up)));
  }
  const A = (Math.min(W, H * 0.7) * 0.42) / maxAbs;
  for (const s of stars) {
    const l = Math.hypot(...s.xyz);
    const v = s.xyz.map((x) => x / l);
    front.set(s.hip!, [W / 2 + dot(v, right) * A, H * 0.38 - dot(v, up) * A]);
  }

  // Seitenansicht: echte Positionen relativ zur Sonne, Tiefe nach oben, Seitenversatz nach rechts
  const sunY = H * 0.86;
  const sc = (H * 0.6) / 2000; // Pixel pro Lichtjahr
  const side = new Map<number, [number, number]>();
  for (const s of stars) {
    const x = s.xyz.map((v) => v * LY_PER_PC);
    side.set(s.hip!, [W / 2 + dot(x, up) * sc, sunY - dot(x, c) * sc]);
  }
  // Hintergrund in der Blickrichtung der Figur, ohne die Figur selbst
  const bg: OrionView['bg'] = [];
  for (const s of sky.stars) {
    if (s.mag > 5 || (s.hip !== null && ORION.includes(s.hip))) continue;
    const v = unit(s.xyz);
    const x = W / 2 + dot(v, right) * A;
    const y = H * 0.38 - dot(v, up) * A;
    if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
    bg.push({ x, y, mag: s.mag, ci: s.ci });
  }
  orion = { front, side, sun: [W / 2, sunY], bg };
}

function drawOrion() {
  if (!orion) return;
  const e = easeInOut(morph);
  const P = (hip: number): [number, number] => {
    const a = orion!.front.get(hip)!, b = orion!.side.get(hip)!;
    return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
  };
  hits = [];

  // Hintergrund: andere Sterne, beim Übergang verblassend
  const bgAlpha = 0.5 * (1 - e);
  if (bgAlpha > 0.01) {
    for (const b of orion.bg) drawStar(b.x, b.y, b.mag, b.ci, bgAlpha);
  }

  // Sternbild-Linien
  const orionLines = sky.constellations.find((c) => c.abbr === 'Ori')?.lines ?? [];
  ctx.strokeStyle = 'rgba(243,199,119,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const chain of orionLines) for (let j = 0; j + 1 < chain.length; j++) {
    if (!orion.front.has(chain[j]) || !orion.front.has(chain[j + 1])) continue;
    const a = P(chain[j]), b = P(chain[j + 1]);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.stroke();

  // Entfernungsspannen als gelbe Balken
  if (e > 0.02) {
    for (const [hipStr, [lo, hi]] of Object.entries(SPANS)) {
      const hip = +hipStr;
      const s = starByHip.get(hip)!;
      const ly = s.dist * LY_PER_PC;
      const p = P(hip);
      const sun = orion.sun;
      const a: [number, number] = [sun[0] + (p[0] - sun[0]) * (lo / ly), sun[1] + (p[1] - sun[1]) * (lo / ly)];
      const b: [number, number] = [sun[0] + (p[0] - sun[0]) * (hi / ly), sun[1] + (p[1] - sun[1]) * (hi / ly)];
      ctx.strokeStyle = `rgba(243,199,119,${0.35 * e})`;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
  }

  // Linien zur Sonne in der Seitenansicht
  if (e > 0.02) {
    ctx.strokeStyle = `rgba(125,156,214,${0.3 * e})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const hip of ORION) {
      if (!orion.front.has(hip)) continue;
      const p = P(hip);
      ctx.moveTo(orion.sun[0], orion.sun[1]);
      ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  }

  // Sterne und Namen
  ctx.font = '12px system-ui, sans-serif';
  for (const hip of ORION) {
    const s = starByHip.get(hip);
    if (!s) continue;
    const p = P(hip);
    drawStar(p[0], p[1], s.mag - 0.6, s.ci, 1);
    hits.push({ x: p[0], y: p[1], star: s, ly: s.dist * LY_PER_PC });
    const ly = Math.round((s.dist * LY_PER_PC) / 10) * 10;
    const text = e > 0.5 ? `${ORION_NAMES[hip]} · ${ly.toLocaleString('de-DE')} Lj` : ORION_NAMES[hip];
    const left = hip === 25930 || hip === 27366;
    ctx.fillStyle = '#dfe6f5';
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillText(text, p[0] + (left ? -10 : 10), p[1] + 4);
    ctx.textAlign = 'left';
  }

  // Sonne
  if (e > 0.02) {
    ctx.globalAlpha = e;
    ctx.beginPath();
    ctx.arc(orion.sun[0], orion.sun[1], 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd36b';
    ctx.fill();
    ctx.fillStyle = '#dfe6f5';
    ctx.fillText('Sonne', orion.sun[0] + 10, orion.sun[1] + 4);
    ctx.globalAlpha = 1;
  }
}

function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animateMorph(target: number) {
  cancelAnimationFrame(morphRaf);
  const from = morph;
  const start = performance.now();
  const duration = 1800;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    morph = from + (target - from) * t;
    draw();
    if (t < 1) morphRaf = requestAnimationFrame(step);
  };
  morphRaf = requestAnimationFrame(step);
  renderStory(target);
}

function renderStory(target: number) {
  const title = $('storyTitle');
  const text = $('storyText');
  const btn = $('storyBtn');
  if (target === 0) {
    title.textContent = 'Sieben helle Sterne, eine Figur.';
    text.textContent = 'Der Jäger Orion ist eines der bekanntesten Sternbilder. Aber gehören seine Sterne überhaupt zusammen?';
    btn.textContent = 'Von der Seite ansehen';
    btn.dataset.target = '1';
  } else {
    title.textContent = 'Bis zu 2.000 Lichtjahre tief.';
    text.textContent = 'Bellatrix ist uns fast achtmal näher als Alnilam. Nur von der Erde aus sehen die Sterne wie eine Figur aus.';
    btn.textContent = 'Zurück zur Figur';
    btn.dataset.target = '0';
  }
}

// ---------- Zeichnen ----------
function draw() {
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#03050b');
  bg.addColorStop(0.6, '#070b18');
  bg.addColorStop(1, limit < 4 ? '#2a2030' : '#0f1630');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  if (tab === 'sky') drawSky();
  else drawOrion();
  $('meta').textContent = metaText();
}

function metaText(): string {
  const t = obs.time.toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return tab === 'sky' ? `${t} · ${obs.lat.toFixed(1)}°, ${obs.lon.toFixed(1)}°` : `Geschichte · ${t}`;
}

// ---------- Bedienung ----------
// Auf dem Laptop läuft rechts eine Seitenleiste, der Himmel bekommt den Rest
const SIDEBAR_PX = 340;
function resize() {
  const side = window.matchMedia('(min-width: 800px)').matches ? SIDEBAR_PX : 0;
  W = window.innerWidth - side;
  H = window.innerHeight;
  canvas.width = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  computeOrion();
  draw();
}

function showInfo(hit: Hit) {
  const s = hit.star;
  const con = sky.constellations.find((c) => c.abbr === s.con);
  $('iSub').textContent = con ? `${con.name}` : '';
  $('iName').textContent = (s.hip !== null ? ORION_NAMES[s.hip] : undefined) ?? s.name ?? (s.hip ? `HIP ${s.hip}` : 'Stern');
  const span = s.hip ? SPANS[s.hip] : undefined;
  const dl: string[] = [];
  if (span) {
    dl.push(`<dt>Entfernung</dt><dd>${span[0].toLocaleString('de-DE')} bis ${span[1].toLocaleString('de-DE')} Lichtjahre<small>Messungen gehen auseinander</small></dd>`);
  } else if (hit.ly > 300) {
    dl.push(`<dt>Entfernung</dt><dd>grob ${Math.round(hit.ly / 100) * 100} Lichtjahre<small>Bei dieser Entfernung sind die Messungen unsicher</small></dd>`);
  } else {
    dl.push(`<dt>Entfernung</dt><dd>${Math.round(hit.ly).toLocaleString('de-DE')} Lichtjahre</dd>`);
  }
  const year = obs.time.getFullYear() - Math.round(hit.ly);
  dl.push(`<dt>Ihr Licht</dt><dd>ist ungefähr um ${year} losgeflogen<small>Heute kommt es bei dir an</small></dd>`);
  dl.push(`<dt>Helligkeit</dt><dd>${s.mag.toFixed(1).replace('.', ',')} von hier aus</dd>`);
  $('iList').innerHTML = dl.join('');
  $('info').classList.remove('hidden');
}

function setupInput() {
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX; drag.y = e.clientY;
    if (tab === 'sky' && drag.moved > 6) {
      view.az -= dx * 0.25;
      view.alt = Math.max(5, Math.min(85, view.alt + dy * 0.25));
      draw();
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const wasTap = drag.moved < 6;
    drag = null;
    if (!wasTap) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    let best: Hit | null = null;
    let bestD = 18;
    for (const h of hits) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < bestD) { bestD = d; best = h; }
    }
    if (best) showInfo(best);
    else $('info').classList.add('hidden');
  });
  window.addEventListener('resize', resize);

  $('limit').addEventListener('input', (e) => {
    limit = 2 + (Number((e.target as HTMLInputElement).value) / 100) * 4.5;
    $('limitLabel').textContent = limitLabel(limit);
    draw();
  });
  $('lines').addEventListener('change', (e) => {
    showLines = (e.target as HTMLInputElement).checked;
    draw();
  });
  $('close').addEventListener('click', () => $('info').classList.add('hidden'));
  $('storyBtn').addEventListener('click', () => {
    animateMorph(Number($('storyBtn').dataset.target ?? '1'));
  });
  $('locate').addEventListener('click', () => {
    navigator.geolocation?.getCurrentPosition(
      (p) => { obs.lat = p.coords.latitude; obs.lon = p.coords.longitude; refreshSky(); },
      () => { $('meta').textContent = 'Standort nicht verfügbar, es bleibt bei 50° N / 10° O'; },
    );
  });
  document.querySelectorAll<HTMLButtonElement>('#tabs button').forEach((b) => {
    b.addEventListener('click', () => {
      tab = b.dataset.tab as 'sky' | 'story';
      document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
      $('sky-panel').classList.toggle('hidden', tab !== 'sky');
      $('story-panel').classList.toggle('hidden', tab !== 'story');
      $('info').classList.add('hidden');
      draw();
    });
  });
}

async function main() {
  try {
    sky = await loadSky();
  } catch (err) {
    const e = $('err');
    e.textContent = String(err);
    e.classList.remove('hidden');
    return;
  }
  starByHip = new Map(sky.stars.filter((s) => s.hip !== null).map((s) => [s.hip!, s]));
  $('limitLabel').textContent = limitLabel(limit);
  renderStory(0);
  setupInput();
  resize();
  refreshSky();
  setInterval(refreshSky, 60_000);
}

main();
