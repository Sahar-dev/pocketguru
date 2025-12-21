import SQLite, { type SQLiteDatabase } from 'react-native-sqlite-storage';
import { MIGRATIONS } from './migrations';

SQLite.enablePromise(true);

const DB_NAME = 'finance.db';
const TABLES = ['budgets', 'expenses', 'savings_buckets', 'portfolio_holdings', 'gold_alerts', 'income_sources', 'gold_watch_zones'];
let database: SQLiteDatabase | null = null;

const getDatabase = async () => {
  if (database) {
    return database;
  }
  database = await SQLite.openDatabase({ name: DB_NAME, location: 'default' });
  return database;
};

export const runMigrations = async () => {
  const db = await getDatabase();
  for (const statement of MIGRATIONS) {
    await db.executeSql(statement);
  }
};

export const executeSql = async <T = any>(sql: string, params: Array<string | number | null> = []) => {
  const db = await getDatabase();
  const [result] = await db.executeSql(sql, params);
  return result as T;
};

export const closeDatabase = async () => {
  if (database) {
    await database.close();
    database = null;
  }
};

export const clearAllData = async () => {
  const db = await getDatabase();
  for (const table of TABLES) {
    await db.executeSql(`DELETE FROM ${table}`);
  }
};
