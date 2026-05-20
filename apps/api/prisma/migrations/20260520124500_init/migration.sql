CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InterviewProcess" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "positionName" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "workMode" TEXT NOT NULL,
    "hybridDays" INTEGER,
    "salaryMin" INTEGER,
    "salaryMax" INTEGER,
    "salaryNotes" TEXT NOT NULL DEFAULT '',
    "overallStatus" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterviewProcess_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InterviewStage" (
    "id" TEXT NOT NULL,
    "processId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "description" TEXT NOT NULL DEFAULT '',
    "scheduledAt" TIMESTAMP(3),
    "feedbackNotes" TEXT NOT NULL DEFAULT '',
    "lessonsLearned" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterviewStage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "InterviewProcess_userId_updatedAt_idx" ON "InterviewProcess"("userId", "updatedAt");
CREATE INDEX "InterviewStage_processId_order_idx" ON "InterviewStage"("processId", "order");

ALTER TABLE "InterviewProcess"
  ADD CONSTRAINT "InterviewProcess_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "InterviewStage"
  ADD CONSTRAINT "InterviewStage_processId_fkey"
  FOREIGN KEY ("processId") REFERENCES "InterviewProcess"("id") ON DELETE CASCADE ON UPDATE CASCADE;
