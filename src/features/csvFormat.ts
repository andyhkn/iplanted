import type { ActivityType } from '../domain/activities';
import type { PlantRecord } from '../domain/plant';

/** Plant columns, in the fixed order of the CSV v3 format. */
export const PLANT_COLUMNS = [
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
  'pollination_type',
  'pollination_type_other',
  'pollination_group',
  'notes',
  'created_at',
  'updated_at',
] as const;

/** One CSV column for each seasonal activity, holding month numbers. */
export const MONTH_COLUMNS: readonly {
  column: string;
  type: ActivityType;
}[] = [
  { column: 'flowering_months', type: 'flowering' },
  { column: 'spray_months', type: 'spray' },
  { column: 'fruit_thinning_months', type: 'fruit_thinning' },
  { column: 'feed_months', type: 'feed' },
  { column: 'harvest_months', type: 'harvest' },
  { column: 'prune_months', type: 'prune' },
];

export const CSV_COLUMNS: readonly string[] = [
  ...PLANT_COLUMNS,
  ...MONTH_COLUMNS.map((entry) => entry.column),
];

/** User-entered text columns get formula-injection protection. */
const TEXT_COLUMNS = new Set<string>([
  'category',
  'species_common',
  'variety',
  'rootstock',
  'pollination_type_other',
  'pollination_group',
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

/** Months as sorted semicolon-separated numbers, e.g. "9;10;11". */
function monthCell(months: readonly number[]): string {
  return months.join(';');
}

/**
 * Build the complete CSV text, including the UTF-8 BOM and CRLF line
 * endings. There is always a header row, even with no plants.
 */
export function buildPlantsCsv(plants: readonly PlantRecord[]): string {
  const rows = plants.map((plant) => {
    const values: string[] = PLANT_COLUMNS.map((column) =>
      cell(plant[column], column),
    );
    for (const entry of MONTH_COLUMNS) {
      values.push(monthCell(plant.activities[entry.type]));
    }
    return values.join(',');
  });
  return `\uFEFF${[CSV_COLUMNS.join(','), ...rows].join('\r\n')}\r\n`;
}

export function csvFilename(localDate: string): string {
  return `orchard-plants-${localDate}.csv`;
}
