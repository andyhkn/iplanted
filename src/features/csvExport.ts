import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { PlantRecord } from '../domain/plant';
import { todayLocalDate } from '../utils/dates';
import { buildPlantsCsv, csvFilename } from './csvFormat';

export { CSV_COLUMNS, buildPlantsCsv, csvFilename } from './csvFormat';

/**
 * Write the CSV into the cache directory and open the iOS share sheet.
 * Do not report success: iOS does not tell the app what the user chose.
 */
export async function exportPlantsCsv(
  plants: readonly PlantRecord[],
): Promise<void> {
  const file = new File(Paths.cache, csvFilename(todayLocalDate()));
  file.create({ overwrite: true });
  await file.write(buildPlantsCsv(plants));

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('The share sheet is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    UTI: 'public.comma-separated-values-text',
  });
}
