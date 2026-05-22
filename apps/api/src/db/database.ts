import type { InterviewProcess, InterviewStage, User, UserSettings } from "../processes/types.js";

export interface CreateUserInput {
  email: string;
  passwordHash: string;
}

export interface CreateProcessInput {
  userId: string;
  companyName: string;
  positionName: string;
  level: InterviewProcess["level"];
  description: string;
  workMode: InterviewProcess["workMode"];
  hybridDays?: number | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryNotes: string;
  overallStatus: InterviewProcess["overallStatus"];
}

export type UpdateProcessInput = Partial<Omit<CreateProcessInput, "userId">>;

export interface CreateStageInput {
  processId: string;
  name: string;
  status: InterviewStage["status"];
  description: string;
  scheduledAt?: string | null;
  feedbackNotes: string;
  lessonsLearned: string;
  noteTags?: string[];
}

export type UpdateStageInput = Partial<Omit<CreateStageInput, "processId">>;

export type UpdateUserSettingsInput = Partial<UserSettings>;

export interface Database {
  createUser(input: CreateUserInput): Promise<User>;
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  getUserSettings(userId: string): Promise<UserSettings | null>;
  updateUserSettings(userId: string, input: UpdateUserSettingsInput): Promise<UserSettings | null>;
  listProcesses(userId: string): Promise<InterviewProcess[]>;
  createProcess(input: CreateProcessInput): Promise<InterviewProcess>;
  findProcessById(userId: string, processId: string): Promise<InterviewProcess | null>;
  updateProcess(userId: string, processId: string, input: UpdateProcessInput): Promise<InterviewProcess | null>;
  deleteProcess(userId: string, processId: string): Promise<boolean>;
  createStage(userId: string, processId: string, input: Omit<CreateStageInput, "processId">): Promise<InterviewStage | null>;
  findStageOwner(stageId: string): Promise<{ userId: string; processId: string } | null>;
  updateStage(userId: string, stageId: string, input: UpdateStageInput): Promise<InterviewStage | null>;
  deleteStage(userId: string, stageId: string): Promise<boolean>;
  reorderStages(userId: string, processId: string, stageIds: string[]): Promise<InterviewProcess | null>;
}
