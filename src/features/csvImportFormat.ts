import type { PlantActivities } from '../domain/activities';
import type { PlantRecord } from '../domain/plant';
import {
  isPollinationType,
  type PollinationType,
} from '../domain/pollination';
import {
  findCategoryForSpecies,
  getCanonicalCategory,
  isSpeciesConsistentWithCategory,
} from '../domain/taxonomy';
import { isValidLocalDate, todayLocalDate } from '../utils/dates';
import { CSV_COLUMNS, MONTH_COLUMNS, PLANT_COLUMNS } from './csvFormat';

export const MAX_IMPORT_CHARS = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 10000;

export interface CsvImportFailure {
  ok: false;
  message: string;
  hints: string[];
}

export interface CsvImportSuccess {
  ok: true;
  plants: PlantRecord[];
  /** Total number of activity months across every imported plant. */
  activityCount: number;
}

export type CsvImportResult = CsvImportSuccess | CsvImportFailure;

const MESSAGES = {
  unreadable:
    "We couldn't read this file. Please check that it is a valid CSV.",
  notIplanted: "This file doesn't appear to be an iPlanted CSV file.",
  tooLarge: 'This file is too large to import.',
  tooManyRows: 'This file has too many rows to import.',
  id: 'Some plants have no ID, or two plants share the same ID.',
  identification: 'Some plants have no category, common name or variety.',
  species: "Some species don't match their selected category.",
  plantedDate: 'Some planted dates are not real calendar dates.',
  plantedDateFuture: 'Some planted dates are in the future.',
  position: 'Some map positions are outside the allowed range.',
  source: "Some plants don't say whether the position came from GPS or a tap.",
  accuracy: 'Some GPS accuracy values are not valid.',
  timestamp: 'Some saved dates are missing or not valid times.',
  months: "Some activity months aren't valid.",
  pollinationType: 'Some pollination types are not on the list.',
  pollinationOther:
    'Some plants have an Other pollination description without choosing Other.',
} as const;

function fail(message: string, hints: string[] = []): CsvImportFailure {
  return { ok: false, message, hints };
}

class CsvFormatError extends Error {}

/**
 * RFC 4180 reader. Accepts CRLF, LF and CR line endings, quoted fields with
 * doubled quotes, and line breaks inside quotes. Throws CsvFormatError on an
 * unclosed quote, a stray quote or text right after a closing quote.
 */
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let closedQuote = false;
  let index = 0;

  while (index < text.length) {
    const character = text[index];

    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        closedQuote = true;
        index += 1;
        continue;
      }
      field += character;
      index += 1;
      continue;
    }

    if (character === '"') {
      if (field.length > 0 || closedQuote) {
        throw new CsvFormatError('Unexpected quote');
      }
      inQuotes = true;
      index += 1;
      continue;
    }

    if (character === ',') {
      row.push(field);
      field = '';
      closedQuote = false;
      index += 1;
      continue;
    }

    if (character === '\r' || character === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      closedQuote = false;
      if (character === '\r' && text[index + 1] === '\n') {
        index += 2;
      } else {
        index += 1;
      }
      continue;
    }

    if (closedQuote) {
      throw new CsvFormatError('Text after closing quote');
    }

    field += character;
    index += 1;
  }

  if (inQuotes) {
    throw new CsvFormatError('Unclosed quote');
  }

  if (field.length > 0 || row.length > 0 || closedQuote) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

/** Strip exactly one formula-protection apostrophe added by the export. */
function stripProtection(value: string): string {
  if (/^'[=+\-@\t\r]/.test(value)) {
    return value.slice(1);
  }
  return value;
}

function readText(value: string): string | null {
  const trimmed = stripProtection(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

const NUMBER_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
const ISO_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

/** Returns null for an empty cell and NaN for something that is not a number. */
function readNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  if (!NUMBER_PATTERN.test(trimmed)) {
    return Number.NaN;
  }
  return Number(trimmed);
}

function readMonths(value: string): number[] | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return [];
  }
  const months: number[] = [];
  for (const token of trimmed.split(';')) {
    if (!/^\d{1,2}$/.test(token)) {
      return null;
    }
    const month = Number(token);
    if (month < 1 || month > 12 || months.includes(month)) {
      return null;
    }
    months.push(month);
  }
  return months.sort((left, right) => left - right);
}

interface Collector {
  messages: string[];
  rowHints: string[];
}

function addMessage(collector: Collector, message: string): void {
  if (!collector.messages.includes(message)) {
    collector.messages.push(message);
  }
}

function addRowHint(collector: Collector, rowNumber: number, text: string): void {
  if (collector.rowHints.length < 3) {
    collector.rowHints.push(`Row ${rowNumber}: ${text}`);
  }
}

function columnIndex(column: string): number {
  return CSV_COLUMNS.indexOf(column);
}

/**
 * Repair a messy category from an imported file. The database only accepts
 * Fruit, Nut, Berries, Other or no category at all.
 *
 * - A known category keeps its bundled spelling, so an Apple under Nut is
 *   still reported as a mismatch.
 * - An unknown or empty category becomes the species' real category when the
 *   species is bundled ("Tree" + Apple becomes Fruit).
 * - Anything else becomes Other ("Herb" + Yuzu becomes Other).
 *
 * A custom species name is never replaced. It stays exactly as typed.
 */
export function resolveImportedCategory(
  category: string | null,
  speciesCommon: string | null,
): string | null {
  const chosen = category === null ? null : getCanonicalCategory(category);
  if (chosen !== null) {
    return chosen;
  }
  return findCategoryForSpecies(speciesCommon ?? '') ?? 'Other';
}

/**
 * Read and fully validate an iPlanted CSV v3 file. Nothing is written to the
 * database here. Every row must pass before any plant is returned.
 */
export function parseCsvImport(
  text: string,
  now: Date = new Date(),
): CsvImportResult {
  if (typeof text !== 'string' || text.trim().length === 0) {
    return fail(MESSAGES.unreadable);
  }
  if (text.length > MAX_IMPORT_CHARS) {
    return fail(MESSAGES.tooLarge);
  }

  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  let rows: string[][];
  try {
    rows = parseCsvRows(clean);
  } catch {
    return fail(MESSAGES.unreadable);
  }

  // Drop trailing blank lines at the end of the file.
  while (
    rows.length > 0 &&
    rows[rows.length - 1].every((value) => value.trim() === '')
  ) {
    rows.pop();
  }

  if (rows.length === 0) {
    return fail(MESSAGES.notIplanted);
  }

  const header = rows[0].map((value) => value.trim());
  if (
    header.length !== CSV_COLUMNS.length ||
    header.some((value, index) => value !== CSV_COLUMNS[index])
  ) {
    return fail(MESSAGES.notIplanted);
  }

  const dataRows = rows.slice(1);
  if (dataRows.length === 0) {
    return { ok: true, plants: [], activityCount: 0 };
  }
  if (dataRows.length > MAX_IMPORT_ROWS) {
    return fail(MESSAGES.tooManyRows);
  }

  const collector: Collector = { messages: [], rowHints: [] };
  const plants: PlantRecord[] = [];
  const seenIds = new Map<string, number>();
  let activityCount = 0;

  const indexOf = {
    id: columnIndex('id'),
    category: columnIndex('category'),
    species: columnIndex('species_common'),
    variety: columnIndex('variety'),
    plantedDate: columnIndex('planted_date'),
    latitude: columnIndex('latitude'),
    longitude: columnIndex('longitude'),
    accuracy: columnIndex('accuracy_m'),
    source: columnIndex('location_source'),
    rootstock: columnIndex('rootstock'),
    pollinationType: columnIndex('pollination_type'),
    pollinationTypeOther: columnIndex('pollination_type_other'),
    pollinationGroup: columnIndex('pollination_group'),
    notes: columnIndex('notes'),
    createdAt: columnIndex('created_at'),
    updatedAt: columnIndex('updated_at'),
  };

  for (let position = 0; position < dataRows.length; position += 1) {
    const cells = dataRows[position];
    const rowNumber = position + 2;

    if (cells.length !== CSV_COLUMNS.length) {
      return fail(MESSAGES.unreadable, [
        `Row ${rowNumber}: expected ${CSV_COLUMNS.length} values but found ${cells.length}.`,
      ]);
    }

    const id = cells[indexOf.id].trim();
    if (id === '') {
      addMessage(collector, MESSAGES.id);
      addRowHint(collector, rowNumber, 'the ID is empty.');
    } else if (seenIds.has(id)) {
      addMessage(collector, MESSAGES.id);
      addRowHint(
        collector,
        rowNumber,
        `the same ID is used on row ${seenIds.get(id)}.`,
      );
    } else {
      seenIds.set(id, rowNumber);
    }

    const category = readText(cells[indexOf.category]);
    const speciesCommon = readText(cells[indexOf.species]);
    const variety = readText(cells[indexOf.variety]);

    if (category === null && speciesCommon === null && variety === null) {
      addMessage(collector, MESSAGES.identification);
      addRowHint(
        collector,
        rowNumber,
        'add a category, common name or variety.',
      );
    }

    const importedCategory = resolveImportedCategory(category, speciesCommon);
    if (!isSpeciesConsistentWithCategory(importedCategory, speciesCommon)) {
      addMessage(collector, MESSAGES.species);
      addRowHint(
        collector,
        rowNumber,
        `${speciesCommon} belongs under ${
          findCategoryForSpecies(speciesCommon ?? '') ?? 'another category'
        }, not ${importedCategory}.`,
      );
    }

    const plantedRaw = cells[indexOf.plantedDate].trim();
    const today = todayLocalDate(now);
    let plantedDate: string | null = null;
    if (plantedRaw !== '') {
      if (!isValidLocalDate(plantedRaw)) {
        addMessage(collector, MESSAGES.plantedDate);
        addRowHint(collector, rowNumber, `"${plantedRaw}" is not a real date.`);
      } else if (plantedRaw > today) {
        addMessage(collector, MESSAGES.plantedDateFuture);
        addRowHint(
          collector,
          rowNumber,
          `"${plantedRaw}" is later than today.`,
        );
      } else {
        plantedDate = plantedRaw;
      }
    }

    const latitude = readNumber(cells[indexOf.latitude]);
    const longitude = readNumber(cells[indexOf.longitude]);
    if (
      latitude === null ||
      Number.isNaN(latitude) ||
      latitude < -90 ||
      latitude > 90
    ) {
      addMessage(collector, MESSAGES.position);
      addRowHint(collector, rowNumber, 'the latitude is not valid.');
    }
    if (
      longitude === null ||
      Number.isNaN(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      addMessage(collector, MESSAGES.position);
      addRowHint(collector, rowNumber, 'the longitude is not valid.');
    }

    const sourceRaw = cells[indexOf.source].trim();
    const source = sourceRaw === 'gps' || sourceRaw === 'manual' ? sourceRaw : null;
    if (source === null) {
      addMessage(collector, MESSAGES.source);
      addRowHint(collector, rowNumber, 'the position source is not GPS or a tap.');
    }

    const accuracyRaw = cells[indexOf.accuracy].trim();
    let accuracy: number | null = null;
    if (source === 'manual') {
      if (accuracyRaw !== '') {
        addMessage(collector, MESSAGES.accuracy);
        addRowHint(
          collector,
          rowNumber,
          'a tapped position cannot have GPS accuracy.',
        );
      }
    } else if (source === 'gps' && accuracyRaw !== '') {
      const parsed = readNumber(accuracyRaw);
      if (parsed === null || Number.isNaN(parsed) || parsed < 0) {
        addMessage(collector, MESSAGES.accuracy);
        addRowHint(collector, rowNumber, 'the GPS accuracy is not valid.');
      } else {
        accuracy = parsed;
      }
    }

    const createdAt = cells[indexOf.createdAt].trim();
    const updatedAt = cells[indexOf.updatedAt].trim();
    let pollinationType: PollinationType | null = null;
    const pollinationTypeRaw = cells[indexOf.pollinationType].trim();
    if (pollinationTypeRaw !== '') {
      if (isPollinationType(pollinationTypeRaw)) {
        pollinationType = pollinationTypeRaw;
      } else {
        addMessage(collector, MESSAGES.pollinationType);
        addRowHint(
          collector,
          rowNumber,
          `"${pollinationTypeRaw}" is not a pollination type.`,
        );
      }
    }
    const pollinationTypeOther = readText(cells[indexOf.pollinationTypeOther]);
    if (pollinationType !== 'Other' && pollinationTypeOther !== null) {
      addMessage(collector, MESSAGES.pollinationOther);
      addRowHint(
        collector,
        rowNumber,
        'choose Other or remove the pollination description.',
      );
    }
    const pollinationGroup = readText(cells[indexOf.pollinationGroup]);
    if (
      !ISO_PATTERN.test(createdAt) ||
      Number.isNaN(Date.parse(createdAt)) ||
      !ISO_PATTERN.test(updatedAt) ||
      Number.isNaN(Date.parse(updatedAt))
    ) {
      addMessage(collector, MESSAGES.timestamp);
      addRowHint(collector, rowNumber, 'the saved dates are not valid times.');
    }

    const activities: PlantActivities = {
      flowering: [],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [],
      prune: [],
    };
    for (const entry of MONTH_COLUMNS) {
      const months = readMonths(cells[columnIndex(entry.column)]);
      if (months === null) {
        addMessage(collector, MESSAGES.months);
        addRowHint(
          collector,
          rowNumber,
          `the ${entry.column} column has an invalid month.`,
        );
      } else {
        activities[entry.type] = months;
        activityCount += months.length;
      }
    }

    if (collector.messages.length > 0) {
      continue;
    }

    plants.push({
      id,
      category: importedCategory,
      species_common: speciesCommon,
      variety,
      planted_date: plantedDate,
      latitude: latitude as number,
      longitude: longitude as number,
      accuracy_m: accuracy,
      location_source: source as 'gps' | 'manual',
      rootstock: readText(cells[indexOf.rootstock]),
      pollination_type: pollinationType,
      pollination_type_other:
        pollinationType === 'Other' ? pollinationTypeOther : null,
      pollination_group: pollinationGroup,
      notes: readText(cells[indexOf.notes]),
      created_at: createdAt,
      updated_at: updatedAt,
      activities,
    });
  }

  if (collector.messages.length > 0) {
    const first = collector.messages[0];
    const extras = collector.messages
      .slice(1)
      .map((message) => message)
      .slice(0, 2);
    return {
      ok: false,
      message: first,
      hints: [...collector.rowHints, ...extras].slice(0, 5),
    };
  }

  return { ok: true, plants, activityCount };
}

export { PLANT_COLUMNS };
