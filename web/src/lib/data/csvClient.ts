import { csvParse } from "d3-dsv";
import type { CityId, CsvUser } from "../types";


const CITY_FILE: Record<CityId, string> = {
  lahore: "/data/lahore.csv",
  karachi: "/data/karachi.csv",
  islamabad: "/data/islamabad.csv",
};

export async function loadCityCsv(city: CityId): Promise<CsvUser[]> {
  const res = await fetch(CITY_FILE[city]);
  if (!res.ok) {
    throw new Error(`Failed to load CSV for ${city}`);
  }
  const text = await res.text();
  const parsed = csvParse(text) as unknown as CsvUser[];
  return parsed;
}

export async function loadCityData(city: CityId): Promise<CsvUser[]> {
  // The API already tried Supabase. Avoid retrying that same outage in the browser.
  try {
    const res = await fetch(`/api/city/${city}`, { signal: AbortSignal.timeout(8000) });
    if (res.ok && res.status !== 204) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length) return rows;
    }
  } catch {
    // The deployed CSV also covers timeouts and malformed responses.
  }
  return loadCityCsv(city);
}
