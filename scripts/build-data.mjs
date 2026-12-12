// Baut eine kompakte Sternliste für den Browser aus der HYG-Datenbank
// und den Sternbildlinien aus den Stellarium-Skycultures.
//
// Eingabe:  data-raw/hyg.csv, data-raw/modern.json (nicht im Git)
// Ausgabe:  public/data/stars.json
//
// Quellen: HYG v4.1 (CC BY-SA 4.0), Stellarium skycultures (GPL-2.0)

import { readFileSync, writeFileSync } from 'node:fs';

const MAX_MAG = 7;        // alles bis zu dieser scheinbaren Helligkeit
const NEAR_PC = 10;       // zusätzlich alle Sterne näher als das

function parseCsv(text) {
  const lines = text.split('\n');
  const header = splitCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const cells = splitCsvLine(lines[i]);
    const row = {};
    header.forEach((h, j) => (row[h] = cells[j] ?? ''));
    rows.push(row);
  }
  return rows;
}

// Einfacher CSV-Parser mit Anführungszeichen (HYG enthält Kommas in Feldern nicht, aber sicher ist sicher)
function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

// Äquatoriale Koordinaten (ICRS) -> kartesisch, Einheit: parsec.
// Achsen: x zum Frühlingspunkt, y 90° östlich, z zum Himmelsnordpol.
function toCartesian(raRad, decRad, distPc) {
  const c = Math.cos(decRad);
  return [
    distPc * c * Math.cos(raRad),
    distPc * c * Math.sin(raRad),
    distPc * Math.sin(decRad),
  ];
}

const hyg = parseCsv(readFileSync('data-raw/hyg.csv', 'utf8'));

const stars = [];
for (const r of hyg) {
  const mag = parseFloat(r.mag);
  const dist = parseFloat(r.dist);
  if (r.id === '0') continue;                     // Sonne separat behandeln
  if (!Number.isFinite(mag) || !Number.isFinite(dist)) continue;
  if (mag > MAX_MAG && dist > NEAR_PC) continue;
  if (dist <= 0) continue;

  const [x, y, z] = toCartesian(parseFloat(r.rarad), parseFloat(r.decrad), dist);
  stars.push({
    id: parseInt(r.id, 10),
    hip: r.hip ? parseInt(r.hip, 10) : null,
    name: r.proper || null,
    con: r.con || null,
    mag,
    absMag: parseFloat(r.absmag),
    ci: Number.isFinite(parseFloat(r.ci)) ? parseFloat(r.ci) : null,
    dist,
    xyz: [x, y, z].map((v) => Math.round(v * 1e4) / 1e4),
  });
}

// Sternbildlinien: Stellarium-Format mit HIP-Nummern
const modern = JSON.parse(readFileSync('data-raw/modern.json', 'utf8'));
const constellations = modern.constellations.map((c) => ({
  id: c.id,
  abbr: c.id.replace('CON modern ', ''),
  name: c.common_name?.english ?? c.id,
  latin: c.common_name?.native ?? null,
  // Jede Linie ist eine Kette von HIP-Nummern: [a, b, c] -> Segmente a-b, b-c
  lines: c.lines,
}));

const out = {
  generated: new Date().toISOString(),
  sources: {
    stars: 'HYG Database v4.1, CC BY-SA 4.0',
    constellations: 'Stellarium skycultures (modern), GPL-2.0',
  },
  units: 'xyz in parsec, equatorial ICRS (x: Frühlingspunkt, z: Himmelsnordpol)',
  stars,
  constellations,
};

writeFileSync('public/data/stars.json', JSON.stringify(out));
console.log(`stars: ${stars.length}, constellations: ${constellations.length}`);
