import { PrismaClient } from "@prisma/client";
import type {
  CreateProcessInput,
  CreateStageInput,
  CreateUserInput,
  Database,
  UpdateProcessInput,
  UpdateStageInput
} from "./database.js";
import type { InterviewProcess, InterviewStage, User } from "../processes/types.js";

export class PrismaDatabase implements Database {
  private prisma = new PrismaClient();

  async createUser(input: CreateUserInput): Promise<User> {
    const user = await this.prisma.user.create({ data: input });
    return mapUser(user);
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    return user ? mapUser(user) : null;
  }

  async findUserById(id: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? mapUser(user) : null;
  }

  async listProcesses(userId: string): Promise<InterviewProcess[]> {
    const processes = await this.prisma.interviewProcess.findMany({
      where: { userId },
      include: { stages: { orderBy: { order: "asc" } } },
      orderBy: { updatedAt: "desc" }
    });
    return processes.map(mapProcess);
  }

  async createProcess(input: CreateProcessInput): Promise<InterviewProcess> {
    const process = await this.prisma.interviewProcess.create({
      data: input,
      include: { stages: { orderBy: { order: "asc" } } }
    });
    return mapProcess(process);
  }

  async findProcessById(userId: string, processId: string): Promise<InterviewProcess | null> {
    const process = await this.prisma.interviewProcess.findFirst({
      where: { id: processId, userId },
      include: { stages: { orderBy: { order: "asc" } } }
    });
    return process ? mapProcess(process) : null;
  }

  async updateProcess(userId: string, processId: string, input: UpdateProcessInput): Promise<InterviewProcess | null> {
    const existing = await this.findProcessById(userId, processId);
    if (!existing) return null;
    const process = await this.prisma.interviewProcess.update({
      where: { id: processId },
      data: input,
      include: { stages: { orderBy: { order: "asc" } } }
    });
    return mapProcess(process);
  }

  async deleteProcess(userId: string, processId: string): Promise<boolean> {
    const existing = await this.findProcessById(userId, processId);
    if (!existing) return false;
    await this.prisma.interviewProcess.delete({ where: { id: processId } });
    return true;
  }

  async createStage(
    userId: string,
    processId: string,
    input: Omit<CreateStageInput, "processId">
  ): Promise<InterviewStage | null> {
    const existing = await this.findProcessById(userId, processId);
    if (!existing) return null;
    const count = await this.prisma.interviewStage.count({ where: { processId } });
    const stage = await this.prisma.interviewStage.create({
      data: {
        ...input,
        processId,
        order: count + 1,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null
      }
    });
    return mapStage(stage);
  }

  async findStageOwner(stageId: string): Promise<{ userId: string; processId: string } | null> {
    const stage = await this.prisma.interviewStage.findUnique({
      where: { id: stageId },
      include: { process: true }
    });
    if (!stage) return null;
    return { userId: stage.process.userId, processId: stage.processId };
  }

  async updateStage(userId: string, stageId: string, input: UpdateStageInput): Promise<InterviewStage | null> {
    const owner = await this.findStageOwner(stageId);
    if (!owner || owner.userId !== userId) return null;
    const stage = await this.prisma.interviewStage.update({
      where: { id: stageId },
      data: {
        ...input,
        scheduledAt: input.scheduledAt === undefined ? undefined : input.scheduledAt ? new Date(input.scheduledAt) : null
      }
    });
    return mapStage(stage);
  }

  async deleteStage(userId: string, stageId: string): Promise<boolean> {
    const owner = await this.findStageOwner(stageId);
    if (!owner || owner.userId !== userId) return false;
    await this.prisma.interviewStage.delete({ where: { id: stageId } });
    await this.normalizeStageOrder(owner.processId);
    return true;
  }

  async reorderStages(userId: string, processId: string, stageIds: string[]): Promise<InterviewProcess | null> {
    const process = await this.findProcessById(userId, processId);
    if (!process) return null;
    const existing = process.stages.map((stage) => stage.id);
    if (stageIds.length !== existing.length || stageIds.some((stageId) => !existing.includes(stageId))) return null;
    await this.prisma.$transaction(
      stageIds.map((stageId, index) =>
        this.prisma.interviewStage.update({
          where: { id: stageId },
          data: { order: index + 1 }
        })
      )
    );
    return this.findProcessById(userId, processId);
  }

  private async normalizeStageOrder(processId: string) {
    const stages = await this.prisma.interviewStage.findMany({ where: { processId }, orderBy: { order: "asc" } });
    await this.prisma.$transaction(
      stages.map((stage, index) =>
        this.prisma.interviewStage.update({
          where: { id: stage.id },
          data: { order: index + 1 }
        })
      )
    );
  }
}

function mapUser(user: any): User {
  return {
    id: user.id,
    email: user.email,
    passwordHash: user.passwordHash,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
  };
}

function mapProcess(process: any): InterviewProcess {
  return {
    id: process.id,
    userId: process.userId,
    companyName: process.companyName,
    positionName: process.positionName,
    level: process.level,
    description: process.description,
    workMode: process.workMode,
    hybridDays: process.hybridDays,
    salaryMin: process.salaryMin,
    salaryMax: process.salaryMax,
    salaryNotes: process.salaryNotes,
    overallStatus: process.overallStatus,
    createdAt: process.createdAt.toISOString(),
    updatedAt: process.updatedAt.toISOString(),
    stages: (process.stages ?? []).map(mapStage)
  };
}

function mapStage(stage: any): InterviewStage {
  return {
    id: stage.id,
    processId: stage.processId,
    name: stage.name,
    order: stage.order,
    status: stage.status,
    description: stage.description,
    scheduledAt: stage.scheduledAt ? stage.scheduledAt.toISOString() : null,
    feedbackNotes: stage.feedbackNotes,
    lessonsLearned: stage.lessonsLearned,
    createdAt: stage.createdAt.toISOString(),
    updatedAt: stage.updatedAt.toISOString()
  };
}
