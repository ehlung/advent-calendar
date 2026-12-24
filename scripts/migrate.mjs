// db/migrations의 SQL 파일을 이름 순서대로 한 번씩 적용한다.
// 실행: npm run db:migrate
// 적용한 파일 이름은 schema_migrations 표에 적어 두고, 이미 적용한 파일은 건너뛴다.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) {
  console.error('DATABASE_URL_UNPOOLED가 없다. .env.local을 확인한다.');
  process.exit(1);
}

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations');
const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

const client = new Client({ connectionString: url });
await client.connect();
try {
  await client.query(
    'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())',
  );
  const done = new Set((await client.query('select name from schema_migrations')).rows.map((r) => r.name));

  for (const file of files) {
    if (done.has(file)) {
      console.log(`건너뜀  ${file}`);
      continue;
    }
    const sql = await readFile(path.join(dir, file), 'utf8');
    await client.query('begin');
    try {
      await client.query(sql);
      await client.query('insert into schema_migrations (name) values ($1)', [file]);
      await client.query('commit');
      console.log(`적용    ${file}`);
    } catch (err) {
      await client.query('rollback');
      throw new Error(`${file} 적용 실패: ${err.message}`);
    }
  }
} finally {
  await client.end();
}
