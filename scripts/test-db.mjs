// Runs supabase/tests/*.test.sql against the linked Supabase project WITHOUT Docker.
// Each file runs inside one transaction that is always rolled back, so the database is left unchanged
// (pgTAP is enabled inside that transaction too). Usage: npm run test:db
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ASSERTION = /^select (plan|is|isnt|ok|throws_ok|lives_ok|results_eq)\(/;
const dir = 'supabase/tests';
const work = mkdtempSync(join(tmpdir(), 'dbtest-'));
let failed = false;

for (const file of readdirSync(dir).filter((f) => f.endsWith('.test.sql'))) {
  const body = readFileSync(join(dir, file), 'utf8')
    .split(/\r?\n/)
    .filter((l) => !/^(begin|rollback);$/.test(l.trim()) && !l.startsWith('--'))
    .map((l) =>
      l.replace(ASSERTION, 'insert into tap_out(line) select $1(').replace(/^select \* from finish\(\);/, 'insert into tap_out(line) select * from finish();'),
    )
    .join('\n');

  const sql = [
    'begin;',
    'create extension if not exists pgtap with schema extensions;',
    'create temp table tap_out(n serial, line text) on commit drop;',
    'grant all on tap_out to authenticated; grant usage on sequence tap_out_n_seq to authenticated;',
    body,
    'reset role;',
    "select string_agg(line, E'\\n' order by n) as tap from tap_out;",
    'rollback;',
  ].join('\n');

  const path = join(work, file);
  writeFileSync(path, sql);
  const out = execFileSync('npx', ['supabase', 'db', 'query', '--remote', '--yes', '-f', path, '-o', 'json'], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  const tap = JSON.parse(out.slice(out.indexOf('{'))).rows?.[0]?.tap ?? out;
  console.log(`# ${file}\n${tap}`);
  if (/^not ok|Looks like you failed/m.test(tap)) failed = true;
}

process.exit(failed ? 1 : 0);
