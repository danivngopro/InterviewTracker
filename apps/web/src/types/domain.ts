export type ProcessLevel = "entry" | "junior" | "mid" | "senior";
export type WorkMode = "remote" | "hybrid" | "onsite";
export type ProcessStatus = "active" | "offer" | "rejected" | "withdrawn" | "accepted";
export type StageStatus = "pending" | "passed" | "failed";
export type Theme = "light" | "dark";
export type DashboardDensity = "comfortable" | "compact";
export type Currency = "ILS" | "USD" | "EUR" | "GBP";
export type CalendarWindow = 30 | 60 | 90;

export interface UserSettings {
  theme: Theme;
  density: DashboardDensity;
  currency: Currency;
  calendarWindow: CalendarWindow;
}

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
  noteTags: string[];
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

export const defaultUserSettings: UserSettings = {
  theme: "light",
  density: "comfortable",
  currency: "ILS",
  calendarWindow: 60
};
