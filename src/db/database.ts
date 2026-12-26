import * as SQLite from 'expo-sqlite';

import { migrate } from './migrations';

export type DatabaseBindValue = string | number | null;

/**
 * The small database surface the app uses. The repository and migrations
 * depend on this interface, not on expo-sqlite directly, so tests can run
 * the same code on Node's real SQLite.
 */
export interface AppDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: DatabaseBindValue[]): Promise<void>;
  getAllAsync<T>(sql: string, params?: DatabaseBindValue[]): Promise<T[]>;
  getFirstAsync<T>(
    sql: string,
    params?: DatabaseBindValue[],
  ): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
  closeAsync(): Promise<void>;
}

class ExpoDatabase implements AppDatabase {
  constructor(private readonly database: SQLite.SQLiteDatabase) {}

  async execAsync(sql: string): Promise<void> {
    await this.database.execAsync(sql);
  }

  async runAsync(sql: string, params: DatabaseBindValue[] = []): Promise<void> {
    await this.database.runAsync(sql, params);
  }

  getAllAsync<T>(
    sql: string,
    params: DatabaseBindValue[] = [],
  ): Promise<T[]> {
    return this.database.getAllAsync<T>(sql, params);
  }

  getFirstAsync<T>(
    sql: string,
    params: DatabaseBindValue[] = [],
  ): Promise<T | null> {
    return this.database.getFirstAsync<T>(sql, params);
  }

  withTransactionAsync(task: () => Promise<void>): Promise<void> {
    return this.database.withTransactionAsync(task);
  }

  async closeAsync(): Promise<void> {
    await this.database.closeAsync();
  }
}

let openPromise: Promise<AppDatabase> | null = null;

/**
 * Open the on-device database once, set WAL mode outside a transaction,
 * and run all pending migrations before the UI reads any plants.
 */
export function openAppDatabase(): Promise<AppDatabase> {
  if (openPromise === null) {
    openPromise = (async () => {
      const raw = await SQLite.openDatabaseAsync('iplanted.db');
      await raw.execAsync('PRAGMA journal_mode = WAL;');
      await raw.execAsync('PRAGMA foreign_keys = ON;');
      const database = new ExpoDatabase(raw);
      await migrate(database);
      return database;
    })().catch((error: unknown) => {
      openPromise = null;
      throw error;
    });
  }
  return openPromise;
}
