export const processLevels = ["entry", "junior", "mid", "senior"] as const;
export const workModes = ["remote", "hybrid", "onsite"] as const;
export const processStatuses = ["active", "offer", "rejected", "withdrawn", "accepted"] as const;
export const stageStatuses = ["pending", "passed", "failed"] as const;
export const themes = ["light", "dark"] as const;
export const dashboardDensities = ["comfortable", "compact"] as const;
export const currencies = ["ILS", "USD", "EUR", "GBP"] as const;
export const calendarWindows = [30, 60, 90] as const;

export type ProcessLevel = (typeof processLevels)[number];
export type WorkMode = (typeof workModes)[number];
export type ProcessStatus = (typeof processStatuses)[number];
export type StageStatus = (typeof stageStatuses)[number];
export type Theme = (typeof themes)[number];
export type DashboardDensity = (typeof dashboardDensities)[number];
export type Currency = (typeof currencies)[number];
export type CalendarWindow = (typeof calendarWindows)[number];

export interface UserSettings {
  theme: Theme;
  density: DashboardDensity;
  currency: Currency;
  calendarWindow: CalendarWindow;
}

export const defaultUserSettings: UserSettings = {
  theme: "light",
  density: "comfortable",
  currency: "ILS",
  calendarWindow: 60
};

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  settings: UserSettings;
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
  noteTags: string[];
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
