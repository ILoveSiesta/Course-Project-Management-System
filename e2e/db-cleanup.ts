import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// Test-data clean-up for E2E journeys (#117, docs/sprints/sprint-3/E2E-cross-sprint-journey.md §4).
// CPMS has no delete route for milestones, submissions, feedback or grades, so a journey removes the rows it
// created directly in the database the server uses: DATABASE_URL from the environment (CI, throwaway databases)
// or from server/.env (what the dev server loads). Only milestones whose title starts with the given prefix
// are touched, together with their grade, feedback and submissions.

function databaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.resolve(process.cwd(), "server/.env");
  const match = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf-8").match(/^DATABASE_URL=(.*)$/m) : null;
  if (!match || !match[1].trim()) throw new Error("DATABASE_URL is not set and server/.env has none");
  return match[1].trim().replace(/^["']|["']$/g, "");
}

export async function deleteMilestonesByTitlePrefix(prefix: string): Promise<number> {
  // A short or empty prefix could match real data; the journeys use "E2E-J <timestamp>-<random>".
  if (prefix.length < 12) throw new Error(`Refusing to clean up with a short prefix: "${prefix}"`);

  const require = createRequire(path.resolve(process.cwd(), "server/package.json"));
  // The Prisma client is installed in server/ only.
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl() } } });
  try {
    const milestone = { title: { startsWith: prefix } };
    return await prisma.$transaction(async (tx: any) => {
      await tx.grade.deleteMany({ where: { milestone } });
      await tx.feedback.deleteMany({ where: { submission: { milestone } } });
      await tx.submission.deleteMany({ where: { milestone } });
      return (await tx.milestone.deleteMany({ where: milestone })).count;
    });
  } finally {
    await prisma.$disconnect();
  }
}
