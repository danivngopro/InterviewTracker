import type { InterviewProcess, InterviewStage, ProcessLevel, ProcessStatus, StageStatus, WorkMode } from "../types/domain";

export const levelLabels: Record<ProcessLevel, string> = {
  entry: "Entry",
  junior: "Junior",
  mid: "Mid",
  senior: "Senior"
};

export const processStatusLabels: Record<ProcessStatus, string> = {
  active: "Active",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  accepted: "Accepted"
};

export const stageStatusLabels: Record<StageStatus, string> = {
  pending: "Pending",
  passed: "Passed",
  failed: "Failed"
};

export function formatWorkMode(workMode: WorkMode, hybridDays: number | null) {
  if (workMode === "hybrid") return `Hybrid - ${hybridDays ?? 0}d`;
  if (workMode === "onsite") return "On-site";
  return "Remote";
}

export function formatNextStage(process: InterviewProcess) {
  if (process.stages.length === 0) return "Not defined";
  const nextStage = process.stages.find((stage) => stage.status === "pending");
  if (!nextStage) return "Complete";
  return `Stage ${nextStage.order}: ${nextStage.name}`;
}

export function formatDate(value: string | null) {
  if (!value) return "No date";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

export function flattenStages(processes: InterviewProcess[]) {
  return processes.flatMap((process) =>
    process.stages.map((stage) => ({
      process,
      stage
    }))
  );
}

export function sortStagesByDate(items: Array<{ process: InterviewProcess; stage: InterviewStage }>) {
  return [...items].sort((a, b) => {
    const left = a.stage.scheduledAt ? new Date(a.stage.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
    const right = b.stage.scheduledAt ? new Date(b.stage.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
    return left - right || a.stage.order - b.stage.order;
  });
}
