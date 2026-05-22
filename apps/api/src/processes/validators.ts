import { z } from "zod";
import { currencies, dashboardDensities, processLevels, processStatuses, stageStatuses, themes, workModes } from "./types.js";

const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

export const registerSchema = z.object({
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(128)
});

export const loginSchema = registerSchema;

const processShape = {
  companyName: z.string().trim().min(1).max(160),
  positionName: z.string().trim().min(1).max(160),
  level: z.enum(processLevels),
  description: z.string().trim().max(4000).optional().default(""),
  workMode: z.enum(workModes),
  hybridDays: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(7).nullable().optional()),
  salaryMin: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).nullable().optional()),
  salaryMax: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).nullable().optional()),
  salaryNotes: z.string().trim().max(1000).optional().default(""),
  overallStatus: z.enum(processStatuses).optional().default("active")
};

const processRules = (value: { workMode?: string; hybridDays?: number | null; salaryMin?: number | null; salaryMax?: number | null }, ctx: z.RefinementCtx) => {
    if (value.workMode !== "hybrid" && value.hybridDays != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hybridDays"],
        message: "Hybrid days can only be set for hybrid roles."
      });
    }
    if (value.salaryMin != null && value.salaryMax != null && value.salaryMin > value.salaryMax) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["salaryMax"],
        message: "Salary max must be greater than or equal to salary min."
      });
    }
};

export const createProcessSchema = z.object(processShape).superRefine(processRules);

export const updateProcessSchema = z.object(processShape).partial().superRefine(processRules);

export const createStageSchema = z.object({
  name: z.string().trim().min(1).max(160),
  status: z.enum(stageStatuses).optional().default("pending"),
  description: z.string().trim().max(4000).optional().default(""),
  scheduledAt: z.string().datetime().nullable().optional(),
  feedbackNotes: z.string().trim().max(4000).optional().default(""),
  lessonsLearned: z.string().trim().max(4000).optional().default(""),
  noteTags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([])
});

export const updateStageSchema = createStageSchema.partial();

export const reorderStagesSchema = z.object({
  stageIds: z.array(z.string().min(1)).min(1)
});

export const updateSettingsSchema = z.object({
  theme: z.enum(themes).optional(),
  density: z.enum(dashboardDensities).optional(),
  currency: z.enum(currencies).optional(),
  calendarWindow: z.union([z.literal(30), z.literal(60), z.literal(90)]).optional()
});
