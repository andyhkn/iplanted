import * as DocumentPicker from 'expo-document-picker';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';

import type { PlantRecord } from '../domain/plant';
import {
  MAX_IMPORT_CHARS,
  parseCsvImport,
} from './csvImportFormat';

export { MAX_IMPORT_CHARS } from './csvImportFormat';

export type ImportPickOutcome =
  | { kind: 'cancelled' }
  | { kind: 'invalid'; message: string; hints: string[] }
  | {
      kind: 'ready';
      fileName: string;
      plants: PlantRecord[];
      activityCount: number;
    };

const UNREADABLE =
  "We couldn't read this file. Please check that it is a valid CSV.";

/**
 * Let the person choose one CSV file, read it as UTF-8 text and validate it.
 * The database is not touched here.
 */
export async function pickImportCsv(): Promise<ImportPickOutcome> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'text/csv',
      'text/comma-separated-values',
      'public.comma-separated-values-text',
      'text/plain',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled) {
    return { kind: 'cancelled' };
  }

  const asset = result.assets?.[0];
  if (!asset) {
    return { kind: 'cancelled' };
  }

  if (typeof asset.size === 'number' && asset.size > MAX_IMPORT_CHARS) {
    return { kind: 'invalid', message: 'This file is too large to import.', hints: [] };
  }

  let text: string;
  try {
    text = await new File(asset.uri).text();
  } catch {
    return { kind: 'invalid', message: UNREADABLE, hints: [] };
  }

  const parsed = parseCsvImport(text, new Date(), () => Crypto.randomUUID());
  if (!parsed.ok) {
    return { kind: 'invalid', message: parsed.message, hints: parsed.hints };
  }

  return {
    kind: 'ready',
    fileName: asset.name,
    plants: parsed.plants,
    activityCount: parsed.activityCount,
  };
}
