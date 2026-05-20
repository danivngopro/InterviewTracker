export const processLevels = ["entry", "junior", "mid", "senior"] as const;
export const workModes = ["remote", "hybrid", "onsite"] as const;
export const processStatuses = ["active", "offer", "rejected", "withdrawn", "accepted"] as const;
export const stageStatuses = ["pending", "passed", "failed"] as const;

export type ProcessLevel = (typeof processLevels)[number];
export type WorkMode = (typeof workModes)[number];
export type ProcessStatus = (typeof processStatuses)[number];
export type StageStatus = (typeof stageStatuses)[number];

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewStage {
  id: string;
  processId: string;
  name: string;
  order: number;
  status: StageStatus;
  description: string;
  scheduledAt: string | null;
  feedbackNotes: string;
  lessonsLearned: string;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewProcess {
  id: string;
  userId: string;
  companyName: string;
  positionName: string;
  level: ProcessLevel;
  description: string;
  workMode: WorkMode;
  hybridDays: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryNotes: string;
  overallStatus: ProcessStatus;
  createdAt: string;
  updatedAt: string;
  stages: InterviewStage[];
}

export type PublicUser = Pick<User, "id" | "email" | "createdAt" | "updatedAt">;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}
