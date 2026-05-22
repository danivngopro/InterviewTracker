import type { CreateProcessInput, InterviewProcess, InterviewStage, User, UserSettings } from "../types/domain";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

interface ApiEnvelope<T> {
  data: T;
}

interface ApiErrorEnvelope {
  error?: {
    code: string;
    message: string;
    issues?: Array<{ path: string; message: string }>;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly issues: Array<{ path: string; message: string }> = []
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {})
    },
    ...options
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiErrorEnvelope;
    throw new ApiError(body.error?.message ?? "Request failed.", response.status, body.error?.code ?? "REQUEST_FAILED", body.error?.issues ?? []);
  }

  if (response.status === 204) return undefined as T;
  const body = (await response.json()) as ApiEnvelope<T>;
  return body.data;
}

export const apiClient = {
  me: () => request<User>("/auth/me"),
  login: (email: string, password: string) => request<User>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (email: string, password: string) =>
    request<User>("/auth/register", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  listProcesses: () => request<InterviewProcess[]>("/processes"),
  getProcess: (id: string) => request<InterviewProcess>(`/processes/${id}`),
  createProcess: (input: CreateProcessInput) => request<InterviewProcess>("/processes", { method: "POST", body: JSON.stringify(input) }),
  updateProcess: (id: string, input: Partial<CreateProcessInput>) =>
    request<InterviewProcess>(`/processes/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteProcess: (id: string) => request<void>(`/processes/${id}`, { method: "DELETE" }),
  createStage: (processId: string, input: Partial<InterviewStage>) =>
    request<InterviewStage>(`/processes/${processId}/stages`, { method: "POST", body: JSON.stringify(input) }),
  updateStage: (stageId: string, input: Partial<InterviewStage>) =>
    request<InterviewStage>(`/stages/${stageId}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteStage: (stageId: string) => request<void>(`/stages/${stageId}`, { method: "DELETE" }),
  getSettings: () => request<UserSettings>("/settings"),
  updateSettings: (input: Partial<UserSettings>) => request<UserSettings>("/settings", { method: "PATCH", body: JSON.stringify(input) })
};
