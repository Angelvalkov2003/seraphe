import "server-only";

import { unstable_cache } from "next/cache";
import { econt } from "./client";

export interface EcontCity {
  id: number;
  name: string;
  postCode: string;
  region: string;
}

export interface EcontOffice {
  code: string;
  name: string;
  cityId: number;
  address: string;
  isAps: boolean;
}

export interface EcontStreet {
  id: number;
  name: string;
}

const DAY = 60 * 60 * 24;

interface RawCity {
  id: number;
  name: string;
  postCode: string;
  regionName: string | null;
}

interface RawOffice {
  code: string;
  name: string;
  isAPS: boolean;
  address: { city: { id: number }; fullAddress: string };
}

/** ~5 500 settlements, trimmed to what the checkout needs and cached for a day. */
export const getCities = unstable_cache(
  async (): Promise<EcontCity[]> => {
    const { cities } = await econt<{ cities: RawCity[] }>("Nomenclatures/NomenclaturesService.getCities", {
      countryCode: "BGR",
    }, 30_000);
    return cities.map((c) => ({ id: c.id, name: c.name, postCode: c.postCode ?? "", region: c.regionName ?? "" }));
  },
  ["econt-cities"],
  { revalidate: DAY, tags: ["econt"] },
);

export const getOffices = unstable_cache(
  async (): Promise<EcontOffice[]> => {
    const { offices } = await econt<{ offices: RawOffice[] }>("Nomenclatures/NomenclaturesService.getOffices", {
      countryCode: "BGR",
    }, 30_000);
    return offices.map((o) => ({
      code: o.code,
      name: o.name,
      cityId: o.address.city.id,
      address: o.address.fullAddress.trim().replace(/\s+/g, " "),
      isAps: o.isAPS,
    }));
  },
  ["econt-offices"],
  { revalidate: DAY, tags: ["econt"] },
);

export const getStreets = unstable_cache(
  async (cityId: number): Promise<EcontStreet[]> => {
    const { streets } = await econt<{ streets: { id: number; name: string }[] }>(
      "Nomenclatures/NomenclaturesService.getStreets",
      { cityID: cityId },
    );
    return streets.map((s) => ({ id: s.id, name: s.name }));
  },
  ["econt-streets"],
  { revalidate: DAY, tags: ["econt"] },
);

function normalise(value: string): string {
  return value.toLocaleLowerCase("bg-BG").replace(/^(гр|с)\.\s*/, "").trim();
}

/** Exact name first, then prefix, then substring; bigger places (with offices) first. */
export async function searchCities(query: string, limit = 12): Promise<(EcontCity & { offices: number })[]> {
  const q = normalise(query);
  if (q.length < 2) return [];
  const [cities, offices] = await Promise.all([getCities(), getOffices()]);
  const officeCount = new Map<number, number>();
  for (const o of offices) officeCount.set(o.cityId, (officeCount.get(o.cityId) ?? 0) + 1);

  const rank = (c: EcontCity) => {
    const name = normalise(c.name);
    if (name === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.includes(q)) return 2;
    return 3;
  };

  return cities
    .map((c) => ({ ...c, offices: officeCount.get(c.id) ?? 0, r: rank(c) }))
    .filter((c) => c.r < 3)
    .sort((a, b) => a.r - b.r || b.offices - a.offices || a.name.localeCompare(b.name, "bg"))
    .slice(0, limit)
    .map(({ id, name, postCode, region, offices }) => ({ id, name, postCode, region, offices }));
}

export async function getCity(cityId: number): Promise<EcontCity | null> {
  return (await getCities()).find((c) => c.id === cityId) ?? null;
}

export async function getOfficesInCity(cityId: number): Promise<EcontOffice[]> {
  return (await getOffices()).filter((o) => o.cityId === cityId).sort((a, b) => a.name.localeCompare(b.name, "bg"));
}

export async function getOffice(code: string): Promise<EcontOffice | null> {
  return (await getOffices()).find((o) => o.code === code) ?? null;
}
