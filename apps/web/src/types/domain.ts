export type ProcessLevel = "entry" | "junior" | "mid" | "senior";
export type WorkMode = "remote" | "hybrid" | "onsite";
export type ProcessStatus = "active" | "offer" | "rejected" | "withdrawn" | "accepted";
export type StageStatus = "pending" | "passed" | "failed";

export interface User {
  id: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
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
  userId?: string;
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

export interface CreateProcessInput {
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
}
