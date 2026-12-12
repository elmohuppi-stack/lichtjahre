// Himmelsrechnung: Positionen über dem Horizont, Planeten und Farben.
import * as A from 'astronomy-engine';
import type { Star, Vec3 } from './data';

export interface Observer {
  lat: number;
  lon: number;
  time: Date;
}

export interface Horizon {
  az: number; // Grad, 0 = Nord, 90 = Ost
  alt: number; // Grad über dem Horizont
}

// Rektaszension (Stunden) und Deklination (Grad) aus den Koordinaten
export function raDec(xyz: Vec3): { ra: number; dec: number } {
  const [x, y, z] = xyz;
  const r = Math.hypot(x, y, z);
  return {
    ra: (((Math.atan2(y, x) * 12) / Math.PI) + 24) % 24,
    dec: (Math.asin(z / r) * 180) / Math.PI,
  };
}

// Für jeden Stern Höhe und Azimut zu einem Zeitpunkt; Beobachter und Zeit werden nur einmal angelegt
export function horizonsFor(stars: Star[], obs: Observer): Horizon[] {
  const observer = new A.Observer(obs.lat, obs.lon, 0);
  const time = A.MakeTime(obs.time);
  return stars.map((s) => {
    const { ra, dec } = raDec(s.xyz);
    const h = A.Horizon(time, observer, ra, dec, 'normal');
    return { az: h.azimuth, alt: h.altitude };
  });
}

export interface Planet {
  name: string;
  mag: number;
  alt: number;
  az: number;
}

const PLANETS = [A.Body.Mercury, A.Body.Venus, A.Body.Mars, A.Body.Jupiter, A.Body.Saturn];

export function visiblePlanets(obs: Observer): Planet[] {
  const observer = new A.Observer(obs.lat, obs.lon, 0);
  const time = A.MakeTime(obs.time);
  const out: Planet[] = [];
  for (const name of PLANETS) {
    const eq = A.Equator(name, time, observer, true, true);
    const h = A.Horizon(time, observer, eq.ra, eq.dec, 'normal');
    const mag = A.Illumination(name, time).mag;
    out.push({ name: planetName(A.Body[name]), mag, alt: h.altitude, az: h.azimuth });
  }
  return out.filter((p) => p.alt > 0);
}

function planetName(n: string): string {
  return ({ Mercury: 'Merkur', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn' } as Record<string, string>)[n] ?? n;
}

// Farbe aus dem Farbindex B−V (Näherung über die Temperatur)
export function colorFromCI(ci: number | null): [number, number, number] {
  if (ci === null || !Number.isFinite(ci)) return [255, 255, 255];
  const t = 4600 * (1 / (0.92 * ci + 1.7) + 1 / (0.92 * ci + 0.62));
  const k = t / 100;
  const r = k <= 66 ? 255 : 329.7 * Math.pow(k - 60, -0.1332);
  const g = k <= 66 ? 99.47 * Math.log(k) - 161.12 : 288.12 * Math.pow(k - 60, -0.0755);
  const b = k >= 66 ? 255 : k <= 19 ? 0 : 138.52 * Math.log(k - 10) - 305.04;
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
  const [R, G, B] = [c(r), c(g), c(b)];
  const m = (R + G + B) / 3;
  // etwas entsättigen, Sternfarben wirken so natürlicher
  return [R, G, B].map((v) => Math.round(m + (v - m) * 0.75)) as [number, number, number];
}

// Stereografische Projektion einer Blickrichtung auf den Bildschirm
export function stereo(az: number, alt: number, view: Horizon, k: number, cx: number, cy: number): [number, number] | null {
  const toVec = (a: number, h: number): Vec3 => {
    const ar = (a * Math.PI) / 180, hr = (h * Math.PI) / 180;
    return [Math.cos(hr) * Math.sin(ar), Math.cos(hr) * Math.cos(ar), Math.sin(hr)];
  };
  const v = toVec(az, alt);
  const f = toVec(view.az, view.alt);
  // Rechts- und Oben-Basis der Blickrichtung
  const up0: Vec3 = [0, 0, 1];
  let right: Vec3 = [f[1] * up0[2] - f[2] * up0[1], f[2] * up0[0] - f[0] * up0[2], f[0] * up0[1] - f[1] * up0[0]];
  const rl = Math.hypot(...right) || 1;
  right = [right[0] / rl, right[1] / rl, right[2] / rl];
  const up: Vec3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = dot(v, f);
  if (z < -0.2) return null;
  return [cx + (2 * k * dot(v, right)) / (1 + z), cy - (2 * k * dot(v, up)) / (1 + z)];
}
