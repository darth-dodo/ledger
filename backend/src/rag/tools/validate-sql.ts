import type { DataSource } from 'typeorm';

const FORBIDDEN_KEYWORDS = /\b(DROP|DELETE|INSERT|UPDATE|ALTER|CREATE|TRUNCATE|GRANT|REVOKE)\b/i;
const ALLOWED_TABLE = /\btransactions\b/i;
// Postgres system functions and catalogs (pg_read_file, pg_sleep, pg_catalog, ...)
const SYSTEM_OBJECTS = /\bpg_\w*|\binformation_schema\b/i;
// "FROM transactions, other" or "FROM transactions t, other": an implicit join
const FROM_WITH_COMMA = /\bFROM\s+\w+(\s+(AS\s+)?\w+)?\s*,/i;

export function validateSql(sql: string): string | null {
  const trimmed = sql.trim();

  if (!/^SELECT\b/i.test(trimmed)) {
    return 'Query must start with SELECT';
  }

  if (FORBIDDEN_KEYWORDS.test(trimmed)) {
    return 'Query contains forbidden keywords (DROP, DELETE, INSERT, UPDATE, ALTER, CREATE)';
  }

  if (trimmed.includes(';')) {
    return 'Query must not contain semicolons';
  }

  if (trimmed.includes('"')) {
    return 'Query must not contain double-quoted identifiers';
  }

  if (SYSTEM_OBJECTS.test(trimmed)) {
    return 'Query must not reference system functions or catalogs';
  }

  if (FROM_WITH_COMMA.test(trimmed)) {
    return 'Only the "transactions" table may be queried, comma joins are not allowed';
  }

  // Check that only the transactions table is referenced
  const fromMatches = trimmed.match(/\bFROM\s+(\w+)/gi);
  const joinMatches = trimmed.match(/\bJOIN\s+(\w+)/gi);

  if (fromMatches) {
    for (const match of fromMatches) {
      const tableName = match.replace(/\bFROM\s+/i, '').trim();
      if (!ALLOWED_TABLE.test(tableName)) {
        return `Only the "transactions" table may be queried, found: ${tableName}`;
      }
    }
  }

  if (!/\bFROM\s+transactions\b/i.test(trimmed)) {
    return 'Query must select FROM transactions';
  }

  if (joinMatches) {
    return 'JOINs to other tables are not allowed';
  }

  return null;
}

/** Runs already-validated agent SQL in a read-only transaction with a 5s timeout. */
export function runReadOnlyQuery(dataSource: DataSource, sql: string): Promise<unknown> {
  return dataSource.transaction(async (manager) => {
    await manager.query('SET TRANSACTION READ ONLY');
    await manager.query("SET LOCAL statement_timeout = '5s'");
    return manager.query(sql);
  });
}
