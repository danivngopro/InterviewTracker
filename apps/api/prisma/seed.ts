import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/auth/auth.js";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: {
      email: "demo@example.com",
      passwordHash: await hashPassword("Password123!")
    }
  });

  await prisma.interviewProcess.upsert({
    where: { id: "demo-acme-cloud" },
    update: {},
    create: {
      id: "demo-acme-cloud",
      userId: user.id,
      companyName: "Acme Cloud",
      positionName: "Frontend Engineer",
      level: "mid",
      description: "Product platform role focused on React, API workflows, and design systems.",
      workMode: "hybrid",
      hybridDays: 2,
      salaryMin: 18000,
      salaryMax: 24000,
      salaryNotes: "ILS monthly",
      overallStatus: "active",
      stages: {
        create: [
          {
            name: "HR Screen",
            order: 1,
            status: "passed",
            description: "Recruiter call about expectations and availability.",
            feedbackNotes: "Good culture fit.",
            lessonsLearned: "Keep a short salary explanation ready."
          },
          {
            name: "Technical Interview",
            order: 2,
            status: "pending",
            description: "React and API design discussion."
          }
        ]
      }
    }
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
