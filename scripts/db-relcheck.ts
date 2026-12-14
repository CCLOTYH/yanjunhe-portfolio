import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const projects = await db.project.findMany({
    orderBy: { number: 'asc' },
    include: {
      experience: true,
      skills: { include: { skill: true }, orderBy: { skill: { name: 'asc' } } },
      evidence: { include: { skill: true } },
    },
  });

  for (const project of projects) {
    console.log(
      `[relcheck] ${project.number} ${project.slug}` +
        ` | experience: ${project.experience ? `${project.experience.org} (${project.experience.type})` : 'none'}`
    );
    console.log(`[relcheck]   skills (${project.skills.length}):`, project.skills.map((link) => link.skill.name).join(', '));
    for (const item of project.evidence) {
      console.log(
        `[relcheck]   evidence: ${item.title} (${item.kind})` +
          `${item.url ? ` -> ${item.url}` : ''}` +
          `${item.skill ? ` [skill: ${item.skill.name}]` : ''}`
      );
    }
  }

  const skillsWithProjects = await db.skill.findMany({
    include: { projects: { include: { project: true } }, evidence: true },
  });
  const linked = skillsWithProjects.filter((s) => s.projects.length > 0 || s.evidence.length > 0);
  console.log(`[relcheck] skills with relationships: ${linked.length}/${skillsWithProjects.length}`);

  if (projects.length < 2 || linked.length < 3) {
    throw new Error('relational data incomplete');
  }
  console.log('[relcheck] OK');
}

main()
  .catch((error) => {
    console.error('[relcheck] FAILED:', error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
