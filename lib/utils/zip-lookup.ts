export interface ZipEntry {
  zipCode: string;
  city: string;
  state: string;
}

export const ZIP_DATASET: ZipEntry[] = [
  // Houston, Texas
  { zipCode: "77002", city: "Houston", state: "Texas" },
  { zipCode: "77004", city: "Houston", state: "Texas" },
  { zipCode: "77005", city: "Houston", state: "Texas" },
  { zipCode: "77006", city: "Houston", state: "Texas" },
  { zipCode: "77007", city: "Houston", state: "Texas" },
  { zipCode: "77008", city: "Houston", state: "Texas" },
  { zipCode: "77019", city: "Houston", state: "Texas" },
  { zipCode: "77024", city: "Houston", state: "Texas" },
  { zipCode: "77030", city: "Houston", state: "Texas" },
  { zipCode: "77056", city: "Houston", state: "Texas" },
  { zipCode: "77057", city: "Houston", state: "Texas" },
  { zipCode: "77074", city: "Houston", state: "Texas" },
  { zipCode: "77079", city: "Houston", state: "Texas" },
  { zipCode: "77084", city: "Houston", state: "Texas" },
  { zipCode: "77096", city: "Houston", state: "Texas" },

  // Sugar Land, Texas
  { zipCode: "77478", city: "Sugar Land", state: "Texas" },
  { zipCode: "77479", city: "Sugar Land", state: "Texas" },
  { zipCode: "77498", city: "Sugar Land", state: "Texas" },

  // Dallas, Texas
  { zipCode: "75201", city: "Dallas", state: "Texas" },
  { zipCode: "75204", city: "Dallas", state: "Texas" },
  { zipCode: "75205", city: "Dallas", state: "Texas" },
  { zipCode: "75214", city: "Dallas", state: "Texas" },
  { zipCode: "75219", city: "Dallas", state: "Texas" },
  { zipCode: "75225", city: "Dallas", state: "Texas" },
  { zipCode: "75230", city: "Dallas", state: "Texas" },
  { zipCode: "75240", city: "Dallas", state: "Texas" },

  // Austin, Texas
  { zipCode: "78701", city: "Austin", state: "Texas" },
  { zipCode: "78702", city: "Austin", state: "Texas" },
  { zipCode: "78704", city: "Austin", state: "Texas" },
  { zipCode: "78705", city: "Austin", state: "Texas" },
  { zipCode: "78723", city: "Austin", state: "Texas" },
  { zipCode: "78731", city: "Austin", state: "Texas" },
  { zipCode: "78745", city: "Austin", state: "Texas" },
  { zipCode: "78759", city: "Austin", state: "Texas" },

  // Plano, Texas
  { zipCode: "75023", city: "Plano", state: "Texas" },
  { zipCode: "75024", city: "Plano", state: "Texas" },
  { zipCode: "75074", city: "Plano", state: "Texas" },
  { zipCode: "75093", city: "Plano", state: "Texas" },

  // Chicago, Illinois
  { zipCode: "60601", city: "Chicago", state: "Illinois" },
  { zipCode: "60611", city: "Chicago", state: "Illinois" },
  { zipCode: "60614", city: "Chicago", state: "Illinois" },
  { zipCode: "60657", city: "Chicago", state: "Illinois" },

  // New York, New York
  { zipCode: "10001", city: "New York", state: "New York" },
  { zipCode: "10011", city: "New York", state: "New York" },
  { zipCode: "10016", city: "New York", state: "New York" },
  { zipCode: "10022", city: "New York", state: "New York" },

  // Los Angeles, California
  { zipCode: "90001", city: "Los Angeles", state: "California" },
  { zipCode: "90012", city: "Los Angeles", state: "California" },
  { zipCode: "90024", city: "Los Angeles", state: "California" },
  { zipCode: "90049", city: "Los Angeles", state: "California" },

  // Atlanta, Georgia
  { zipCode: "30301", city: "Atlanta", state: "Georgia" },
  { zipCode: "30308", city: "Atlanta", state: "Georgia" },
  { zipCode: "30309", city: "Atlanta", state: "Georgia" },

  // Detroit, Michigan
  { zipCode: "48201", city: "Detroit", state: "Michigan" },
  { zipCode: "48226", city: "Detroit", state: "Michigan" },
];

const ZIP_MAP = new Map<string, ZipEntry>(
  ZIP_DATASET.map((entry) => [entry.zipCode, entry])
);

export function lookupZip(zipCode: string): ZipEntry | null {
  const cleaned = zipCode.trim();
  return ZIP_MAP.get(cleaned) ?? null;
}

export function isValidZipFormat(zipCode: string): boolean {
  return /^\d{5}$/.test(zipCode.trim());
}

export function getAllStates(): string[] {
  return Array.from(new Set(ZIP_DATASET.map((z) => z.state))).sort();
}

export function getCitiesByState(state?: string): string[] {
  const filtered = state
    ? ZIP_DATASET.filter((z) => z.state === state)
    : ZIP_DATASET;
  return Array.from(new Set(filtered.map((z) => z.city))).sort();
}

export function getZipsByCity(city?: string, state?: string): string[] {
  return ZIP_DATASET.filter((z) => {
    if (state && z.state !== state) return false;
    if (city && z.city !== city) return false;
    return true;
  })
    .map((z) => z.zipCode)
    .sort();
}
