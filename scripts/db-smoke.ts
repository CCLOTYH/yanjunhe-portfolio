import { db } from '../src/prisma/db';

async function main() {
  const version = await db.$queryRawUnsafe<Array<{ version: string }>>('SELECT version()');
  console.log('[smoke] connected:', String(version[0]?.version).split(',')[0]);

  await db.$executeRawUnsafe(
    'CREATE TABLE IF NOT EXISTS prisma_smoke_test (id int primary key, note text)'
  );
  await db.$executeRawUnsafe(
    "INSERT INTO prisma_smoke_test (id, note) VALUES (1, 'rw-ok') " +
      'ON CONFLICT (id) DO UPDATE SET note = excluded.note'
  );
  const rows = await db.$queryRawUnsafe<Array<{ id: number; note: string }>>(
    'SELECT id, note FROM prisma_smoke_test WHERE id = 1'
  );

  if (rows[0]?.note !== 'rw-ok') {
    throw new Error('read-back mismatch: ' + JSON.stringify(rows));
  }
  console.log('[smoke] write + read-back OK:', rows[0]);

  await db.$executeRawUnsafe('DROP TABLE prisma_smoke_test');
  console.log('[smoke] cleanup OK');
}

main()
  .catch((error) => {
    console.error('[smoke] FAILED:', error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
