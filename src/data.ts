// Sterndaten und Sternbilder, erzeugt von scripts/build-data.mjs

export type Vec3 = [number, number, number];

export interface Star {
  id: number;
  hip: number | null;
  name: string | null;
  con: string | null;
  mag: number;
  ci: number | null;
  dist: number; // parsec
  xyz: Vec3;    // äquatorial (ICRS), parsec
}

export interface Constellation {
  abbr: string;
  name: string;
  latin: string | null;
  lines: number[][]; // HIP-Ketten
}

export interface SkyData {
  stars: Star[];
  constellations: Constellation[];
}

export const LY_PER_PC = 3.26156;

export async function loadSky(): Promise<SkyData> {
  // Relativ laden, damit die App auch unter einem Unterpfad (apps/lichtjahre/) läuft
  const res = await fetch('data/stars.json');
  if (!res.ok) throw new Error('stars.json fehlt, bitte erst npm run data ausführen');
  return (await res.json()) as SkyData;
}
