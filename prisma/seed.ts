import 'dotenv/config';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

type SeedProject = {
  slug: string;
  number: string;
  category: string;
  title: string;
  description: string;
  focusAreas: string[];
  href: string;
  details?: { background?: string; objectives?: string[]; approach?: string[] };
  updatedAt?: string;
};

const experiences = [
  {
    type: 'WORK' as const,
    role: 'Customer Insights & Predictive Analytics Practicum',
    org: 'Santa Clara University × LatentView',
    period: 'January 2026 – June 2026',
    summary:
      'Developed an early dormancy detection framework for a subscription-based digital product client, analyzing 5M+ rows and evaluating five model families.',
  },
  {
    type: 'WORK' as const,
    role: 'Sales Intern',
    org: 'Invesco Great Wall Fund Management',
    period: 'December 2024 – February 2025',
    summary:
      'Analyzed fund sales and channel-level holdings, prepared financial product comparisons, and researched AI supply chain markets with Wind and Bloomberg.',
  },
  {
    type: 'WORK' as const,
    role: 'International Project Assistant',
    org: 'Yufing (Guangdong) Lighting Technology',
    period: 'May 2023 – September 2024',
    summary:
      'Evaluated automotive LED lighting products against international customer requirements and coordinated technical feedback with R&D teams.',
  },
  {
    type: 'EDUCATION' as const,
    role: 'Master of Science in Business Analytics',
    org: 'Santa Clara University — Leavey School of Business',
    period: 'Expected December 2026 · GPA 3.5',
    summary:
      'Graduate study in the heart of Silicon Valley, moving from framing the business question to modeling the data and communicating the result.',
  },
  {
    type: 'EDUCATION' as const,
    role: 'Bachelor of Science in Finance',
    org: 'Marquette University',
    period: 'May 2025 · GPA 3.0',
    summary:
      'Graduated as a scholarship recipient with a foundation in finance — the business context brought to every analytics problem.',
  },
];

const skillGroups = [
  { category: 'Data & BI', skills: ['SQL', 'Python', 'Excel', 'Tableau', 'Power BI', 'RStudio'] },
  {
    category: 'Python & Machine Learning',
    skills: [
      'pandas',
      'NumPy',
      'scikit-learn',
      'Keras',
      'Logistic Regression',
      'XGBoost',
      'CatBoost',
      'model evaluation',
    ],
  },
  {
    category: 'Research & Business Analysis',
    skills: [
      'Exploratory Data Analysis',
      'Customer Segmentation',
      'KPI Tracking',
      'Market Research',
      'Competitive Analysis',
      'Data Visualization',
    ],
  },
  { category: 'Finance & Industry Research', skills: ['Wind', 'Bloomberg', 'Financial Product Research'] },
  {
    category: 'Design & Prototyping',
    skills: ['Autodesk Fusion 360', 'basic CAD modeling', 'prototype iteration'],
  },
];

const projectSkillLinks: Record<string, string[]> = {
  'c103-last-mile-delivery': [
    'SQL',
    'Python',
    'Excel',
    'pandas',
    'NumPy',
    'scikit-learn',
    'Logistic Regression',
    'XGBoost',
    'CatBoost',
    'model evaluation',
    'Exploratory Data Analysis',
    'Data Visualization',
  ],
  'cc-lot-website': ['Autodesk Fusion 360', 'basic CAD modeling', 'prototype iteration'],
};

const experienceLinkBySlug: Record<string, { org: string; role: string }> = {
  'cc-lot-website': {
    org: 'Yufing (Guangdong) Lighting Technology',
    role: 'International Project Assistant',
  },
};

async function main() {
  for (const item of experiences) {
    await db.experience.upsert({
      where: { org_role: { org: item.org, role: item.role } },
      update: { type: item.type, period: item.period, summary: item.summary },
      create: item,
    });
  }

  for (const group of skillGroups) {
    for (const name of group.skills) {
      await db.skill.upsert({
        where: { name },
        update: { category: group.category },
        create: { name, category: group.category },
      });
    }
  }

  const seedPath = path.join(process.cwd(), 'data', 'projects.json');
  const projects: SeedProject[] = JSON.parse(readFileSync(seedPath, 'utf8'));

  for (const project of projects) {
    await db.project.upsert({
      where: { slug: project.slug },
      update: {
        number: project.number,
        category: project.category,
        title: project.title,
        description: project.description,
        focusAreas: project.focusAreas,
        href: project.href,
        background: project.details?.background ?? null,
        objectives: project.details?.objectives ?? [],
        approach: project.details?.approach ?? [],
      },
      create: {
        slug: project.slug,
        number: project.number,
        category: project.category,
        title: project.title,
        description: project.description,
        focusAreas: project.focusAreas,
        href: project.href,
        background: project.details?.background ?? null,
        objectives: project.details?.objectives ?? [],
        approach: project.details?.approach ?? [],
      },
    });
  }

  const allSkills = await db.skill.findMany();
  const skillIdByName = new Map(allSkills.map((skill) => [skill.name, skill.id]));
  const allExperiences = await db.experience.findMany();
  const experienceByKey = new Map(allExperiences.map((item) => [`${item.org}|${item.role}`, item.id]));

  for (const project of projects) {
    const dbProject = await db.project.findUniqueOrThrow({ where: { slug: project.slug } });

    const link = experienceLinkBySlug[project.slug];
    await db.project.update({
      where: { slug: project.slug },
      data: {
        experienceId: link ? (experienceByKey.get(`${link.org}|${link.role}`) ?? null) : null,
      },
    });

    for (const name of projectSkillLinks[project.slug] ?? []) {
      const skillId = skillIdByName.get(name);
      if (!skillId) continue;
      await db.projectSkill.upsert({
        where: { projectId_skillId: { projectId: dbProject.id, skillId } },
        update: {},
        create: { projectId: dbProject.id, skillId },
      });
    }

    await db.evidence.upsert({
      where: { id: `evidence-${project.slug}` },
      update: {},
      create: {
        id: `evidence-${project.slug}`,
        title: `Case study: ${project.title}`,
        kind: 'LINK',
        url: project.href,
        description: 'Published project case study page on this portfolio.',
        projectId: dbProject.id,
      },
    });
  }

  const c103 = await db.project.findUniqueOrThrow({ where: { slug: 'c103-last-mile-delivery' } });
  const modelEvalId = skillIdByName.get('model evaluation');
  if (modelEvalId) {
    await db.evidence.upsert({
      where: { id: 'evidence-c103-model-evaluation' },
      update: {},
      create: {
        id: 'evidence-c103-model-evaluation',
        title: 'Model evaluation notes: dormancy detection framework',
        kind: 'DOCUMENT',
        description:
          'Comparison of Logistic Regression, XGBoost, LightGBM, Random Forest, and CatBoost from the practicum analysis.',
        skillId: modelEvalId,
        projectId: c103.id,
      },
    });
  }

  const counts = {
    experiences: await db.experience.count(),
    projects: await db.project.count(),
    skills: await db.skill.count(),
    projectSkills: await db.projectSkill.count(),
    evidence: await db.evidence.count(),
  };
  console.log('[seed] counts:', counts);
}

main()
  .catch((error) => {
    console.error('[seed] FAILED:', error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
