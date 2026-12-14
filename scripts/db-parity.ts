import { readFileSync } from 'node:fs';
import path from 'node:path';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

type JsonProject = {
  slug: string;
  number: string;
  category: string;
  title: string;
  description: string;
  focusAreas: string[];
  href: string;
  details?: { background?: string; objectives?: string[]; approach?: string[] };
};

function diff(field: string, slug: string, expected: unknown, actual: unknown): string {
  return `[parity] DIFF ${slug} ${field}:\n  json: ${JSON.stringify(expected)}\n  db:   ${JSON.stringify(actual)}`;
}

async function main() {
  const jsonPath = path.join(process.cwd(), 'data', 'projects.json');
  const source: JsonProject[] = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const differences: string[] = [];

  const dbProjects = await db.project.findMany({ orderBy: { number: 'asc' } });

  for (const json of source) {
    const record = dbProjects.find((project) => project.slug === json.slug);
    if (!record) {
      differences.push(`[parity] DIFF: slug ${json.slug} missing in database`);
      continue;
    }
    const checks: Array<[string, unknown, unknown]> = [
      ['slug', json.slug, record.slug],
      ['number', json.number, record.number],
      ['category', json.category, record.category],
      ['title', json.title, record.title],
      ['description', json.description, record.description],
      ['focusAreas', json.focusAreas, record.focusAreas],
      ['href', json.href, record.href],
      ['details.background', json.details?.background ?? null, record.background],
      ['details.objectives', json.details?.objectives ?? [], record.objectives],
      ['details.approach', json.details?.approach ?? [], record.approach],
    ];
    for (const [field, expected, actual] of checks) {
      if (JSON.stringify(expected) !== JSON.stringify(actual)) {
        differences.push(diff(field, json.slug, expected, actual));
      }
    }
  }

  const extra = dbProjects.filter((project) => !source.some((json) => json.slug === project.slug));
  for (const project of extra) {
    differences.push(`[parity] DIFF: database has extra project ${project.slug} (not in data/projects.json)`);
  }

  if (differences.length > 0) {
    console.log(differences.join('\n'));
    console.log(`[parity] FAILED: ${differences.length} difference(s)`);
    process.exitCode = 1;
  } else {
    console.log(`[parity] OK: ${source.length}/${source.length} seeded projects match data/projects.json exactly (slugs, numbers, content, focus areas, details).`);
  }
}

main()
  .catch((error) => {
    console.error('[parity] FAILED:', error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
