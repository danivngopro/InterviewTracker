import type {
  CreateProcessInput,
  CreateStageInput,
  CreateUserInput,
  Database,
  UpdateProcessInput,
  UpdateUserSettingsInput,
  UpdateStageInput
} from "./database.js";
import { defaultUserSettings, type InterviewProcess, type InterviewStage, type User, type UserSettings } from "../processes/types.js";

export class InMemoryDatabase implements Database {
  private users = new Map<string, User>();
  private processes = new Map<string, InterviewProcess>();
  private stages = new Map<string, InterviewStage>();
  private sequence = 1;

  async createUser(input: CreateUserInput): Promise<User> {
    const now = timestamp();
    const user: User = {
      id: this.nextId("user"),
      email: input.email,
      passwordHash: input.passwordHash,
      settings: defaultUserSettings,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(user.id, user);
    return user;
  }

  async findUserByEmail(email: string): Promise<User | null> {
    return [...this.users.values()].find((user) => user.email === email) ?? null;
  }

  async findUserById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }

  async getUserSettings(userId: string): Promise<UserSettings | null> {
    const user = this.users.get(userId);
    return user ? user.settings : null;
  }

  async updateUserSettings(userId: string, input: UpdateUserSettingsInput): Promise<UserSettings | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    const settings = { ...user.settings, ...input };
    this.users.set(userId, { ...user, settings, updatedAt: timestamp() });
    return settings;
  }

  async listProcesses(userId: string): Promise<InterviewProcess[]> {
    return [...this.processes.values()]
      .filter((process) => process.userId === userId)
      .map((process) => this.hydrateProcess(process))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async createProcess(input: CreateProcessInput): Promise<InterviewProcess> {
    const now = timestamp();
    const process: InterviewProcess = {
      id: this.nextId("process"),
      userId: input.userId,
      companyName: input.companyName,
      positionName: input.positionName,
      level: input.level,
      description: input.description,
      workMode: input.workMode,
      hybridDays: input.hybridDays ?? null,
      salaryMin: input.salaryMin ?? null,
      salaryMax: input.salaryMax ?? null,
      salaryNotes: input.salaryNotes,
      overallStatus: input.overallStatus,
      createdAt: now,
      updatedAt: now,
      stages: []
    };
    this.processes.set(process.id, process);
    return this.hydrateProcess(process);
  }

  async findProcessById(userId: string, processId: string): Promise<InterviewProcess | null> {
    const process = this.processes.get(processId);
    if (!process || process.userId !== userId) return null;
    return this.hydrateProcess(process);
  }

  async updateProcess(userId: string, processId: string, input: UpdateProcessInput): Promise<InterviewProcess | null> {
    const process = this.processes.get(processId);
    if (!process || process.userId !== userId) return null;
    const updated = { ...process, ...input, updatedAt: timestamp() };
    this.processes.set(processId, updated);
    return this.hydrateProcess(updated);
  }

  async deleteProcess(userId: string, processId: string): Promise<boolean> {
    const process = this.processes.get(processId);
    if (!process || process.userId !== userId) return false;
    for (const stage of this.stages.values()) {
      if (stage.processId === processId) this.stages.delete(stage.id);
    }
    this.processes.delete(processId);
    return true;
  }

  async createStage(
    userId: string,
    processId: string,
    input: Omit<CreateStageInput, "processId">
  ): Promise<InterviewStage | null> {
    const process = this.processes.get(processId);
    if (!process || process.userId !== userId) return null;
    const now = timestamp();
    const existing = this.getStages(processId);
    const stage: InterviewStage = {
      id: this.nextId("stage"),
      processId,
      name: input.name,
      order: existing.length + 1,
      status: input.status,
      description: input.description,
      scheduledAt: input.scheduledAt ?? null,
      feedbackNotes: input.feedbackNotes,
      lessonsLearned: input.lessonsLearned,
      noteTags: input.noteTags ?? [],
      createdAt: now,
      updatedAt: now
    };
    this.stages.set(stage.id, stage);
    this.touchProcess(processId);
    return stage;
  }

  async findStageOwner(stageId: string): Promise<{ userId: string; processId: string } | null> {
    const stage = this.stages.get(stageId);
    if (!stage) return null;
    const process = this.processes.get(stage.processId);
    if (!process) return null;
    return { userId: process.userId, processId: process.id };
  }

  async updateStage(userId: string, stageId: string, input: UpdateStageInput): Promise<InterviewStage | null> {
    const owner = await this.findStageOwner(stageId);
    if (!owner || owner.userId !== userId) return null;
    const stage = this.stages.get(stageId);
    if (!stage) return null;
    const updated = { ...stage, ...input, updatedAt: timestamp() };
    this.stages.set(stageId, updated);
    this.touchProcess(stage.processId);
    return updated;
  }

  async deleteStage(userId: string, stageId: string): Promise<boolean> {
    const owner = await this.findStageOwner(stageId);
    if (!owner || owner.userId !== userId) return false;
    this.stages.delete(stageId);
    this.normalizeStageOrder(owner.processId);
    this.touchProcess(owner.processId);
    return true;
  }

  async reorderStages(userId: string, processId: string, stageIds: string[]): Promise<InterviewProcess | null> {
    const process = this.processes.get(processId);
    if (!process || process.userId !== userId) return null;
    const stages = this.getStages(processId);
    const stageSet = new Set(stages.map((stage) => stage.id));
    if (stageIds.length !== stages.length || stageIds.some((stageId) => !stageSet.has(stageId))) return null;
    stageIds.forEach((stageId, index) => {
      const stage = this.stages.get(stageId);
      if (stage) this.stages.set(stageId, { ...stage, order: index + 1, updatedAt: timestamp() });
    });
    this.touchProcess(processId);
    return this.findProcessById(userId, processId);
  }

  private hydrateProcess(process: InterviewProcess): InterviewProcess {
    return {
      ...process,
      stages: this.getStages(process.id)
    };
  }

  private getStages(processId: string): InterviewStage[] {
    return [...this.stages.values()].filter((stage) => stage.processId === processId).sort((a, b) => a.order - b.order);
  }

  private normalizeStageOrder(processId: string) {
    this.getStages(processId).forEach((stage, index) => {
      this.stages.set(stage.id, { ...stage, order: index + 1 });
    });
  }

  private touchProcess(processId: string) {
    const process = this.processes.get(processId);
    if (process) this.processes.set(processId, { ...process, updatedAt: timestamp() });
  }

  private nextId(prefix: string) {
    return `${prefix}-${this.sequence++}`;
  }
}

function timestamp() {
  return new Date().toISOString();
}
