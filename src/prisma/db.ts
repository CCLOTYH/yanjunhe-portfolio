import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.ts';

const buildPlaceholder =
  'postgresql://build-placeholder:build-placeholder@localhost:5432/build-placeholder?schema=public';

const connectionString = process.env.DATABASE_URL ?? buildPlaceholder;

const adapter = new PrismaPg({ connectionString });

export const db = new PrismaClient({ adapter });
