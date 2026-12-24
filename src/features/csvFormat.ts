import type { PlantRecord } from '../domain/plant';

export const CSV_COLUMNS = [
  'id',
  'category',
  'species_common',
  'variety',
  'planted_date',
  'latitude',
  'longitude',
  'accuracy_m',
  'location_source',
  'rootstock',
  'pollination',
  'notes',
  'created_at',
  'updated_at',
] as const;

/** User-entered text columns get formula-injection protection. */
const TEXT_COLUMNS = new Set([
  'category',
  'species_common',
  'variety',
  'rootstock',
  'pollination',
  'notes',
]);

function protectFormula(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

function quote(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function cell(value: unknown, column: string): string {
  if (value === null || value === undefined) {
    return '';
  }
  const text = String(value);
  if (TEXT_COLUMNS.has(column)) {
    return quote(protectFormula(text));
  }
  return quote(text);
}

/**
 * Build the complete CSV text, including the UTF-8 BOM and CRLF line
 * endings. There is always a header row, even with no plants.
 */
export function buildPlantsCsv(plants: readonly PlantRecord[]): string {
  const rows = plants.map((plant) =>
    CSV_COLUMNS.map((column) => cell(plant[column], column)).join(','),
  );
  return `\uFEFF${[CSV_COLUMNS.join(','), ...rows].join('\r\n')}\r\n`;
}

export function csvFilename(localDate: string): string {
  return `orchard-plants-${localDate}.csv`;
}
