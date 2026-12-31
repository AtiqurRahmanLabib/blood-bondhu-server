import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export interface DistrictItem {
  id: string;
  division_id: string;
  name: string;
  bn_name: string;
}

export interface UpazilaItem {
  id: string;
  district_id: string;
  name: string;
  bn_name: string;
}

function resolveDataDir(): string {
  const currentDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(currentDir, "../../shared/data"),
    join(process.cwd(), "src/shared/data"),
    join(process.cwd(), "dist/shared/data"),
  ];

  for (const dir of candidates) {
    if (
      existsSync(join(dir, "districts.json")) &&
      existsSync(join(dir, "upazilas.json"))
    ) {
      return dir;
    }
  }

  throw new Error(
    `Bangladesh geocode data directory not found. Checked: ${candidates.join(", ")}`
  );
}

const dataDir = resolveDataDir();

const districtsData = JSON.parse(
  readFileSync(join(dataDir, "districts.json"), "utf8")
) as DistrictItem[];

const upazilasData = JSON.parse(
  readFileSync(join(dataDir, "upazilas.json"), "utf8")
) as UpazilaItem[];

const districtNameSet = new Set(districtsData.map((d) => d.name.toLowerCase()));
const upazilaNameSet = new Set(upazilasData.map((u) => u.name.toLowerCase()));

export function getDistricts(): DistrictItem[] {
  return districtsData;
}

export function getUpazilasByDistrict(district?: string): UpazilaItem[] {
  if (!district) {
    return upazilasData;
  }

  const matched = districtsData.find(
    (d) =>
      d.id === district || d.name.toLowerCase() === district.trim().toLowerCase()
  );
  if (!matched) {
    return [];
  }

  return upazilasData.filter((u) => u.district_id === matched.id);
}

export function isValidDistrictName(name: string): boolean {
  return districtNameSet.has(name.trim().toLowerCase());
}

export function isValidUpazilaName(name: string): boolean {
  return upazilaNameSet.has(name.trim().toLowerCase());
}
