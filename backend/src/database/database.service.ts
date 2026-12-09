import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Database from 'better-sqlite3';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const readSql = (name: string): string =>
  readFileSync(join(import.meta.dirname, name), 'utf8');

@Injectable()
export class DatabaseService implements OnModuleDestroy, OnModuleInit {
  readonly db: Database.Database;

  constructor() {
    const file = process.env.DB_PATH ?? join(process.cwd(), 'data', 'despm.db');
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.db = new Database(file);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
  }

  onModuleDestroy(): void {
    this.db.close();
  }

  onModuleInit(): void {
    this.db.exec(readSql('schema.sql'));
    const columns = this.db.pragma('table_info(audit_log)') as {
      name: string;
    }[];
    if (!columns.some((column) => column.name === 'level')) {
      this.db.exec(
        "ALTER TABLE audit_log ADD COLUMN level TEXT NOT NULL DEFAULT 'INFO'",
      );
      this.db.exec(
        "UPDATE audit_log SET level = 'WARN' WHERE action IN ('reschedule', 'returned')",
      );
    }
    const row = this.db
      .prepare('SELECT COUNT(*) AS count FROM employees')
      .get() as { count: number };
    if (row.count === 0) this.db.exec(readSql('seed.sql'));
  }
}
