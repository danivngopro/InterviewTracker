import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const processPayload = {
  id: "process-1",
  companyName: "Acme Cloud",
  positionName: "Frontend Engineer",
  level: "mid",
  description: "Product platform role",
  workMode: "hybrid",
  hybridDays: 2,
  salaryMin: 18000,
  salaryMax: 24000,
  salaryNotes: "ILS monthly",
  overallStatus: "active",
  createdAt: "2026-05-20T10:00:00.000Z",
  updatedAt: "2026-05-20T10:00:00.000Z",
  stages: [
    {
      id: "stage-1",
      processId: "process-1",
      name: "Technical Interview",
      order: 1,
      status: "pending",
      description: "React and API design",
      scheduledAt: null,
      feedbackNotes: "",
      lessonsLearned: "",
      createdAt: "2026-05-20T10:00:00.000Z",
      updatedAt: "2026-05-20T10:00:00.000Z"
    }
  ]
};

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";

    if (url.endsWith("/api/auth/me")) {
      return response(200, { data: { id: "user-1", email: "dev@example.com" } });
    }

    if (url.endsWith("/api/auth/login") && method === "POST") {
      return response(200, { data: { id: "user-1", email: "dev@example.com" } });
    }

    if (url.endsWith("/api/processes") && method === "GET") {
      return response(200, { data: [processPayload] });
    }

    if (url.endsWith("/api/processes/process-1") && method === "GET") {
      return response(200, { data: processPayload });
    }

    if (url.endsWith("/api/stages/stage-1") && method === "PATCH") {
      return response(200, {
        data: {
          ...processPayload.stages[0],
          status: "passed",
          lessonsLearned: "Prepare a shorter cache invalidation answer."
        }
      });
    }

    return response(404, { error: { code: "NOT_FOUND", message: "Missing mock" } });
  });
}

function response(status: number, body: unknown) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" }
    })
  );
}

describe("InterviewTracker web app", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch());
    window.history.pushState({}, "", "/app/pipeline");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the authenticated pipeline and selected process detail panel", async () => {
    render(<App />);

    expect(await screen.findByText("Acme Cloud")).toBeInTheDocument();
    expect(screen.getByText("Frontend Engineer")).toBeInTheDocument();
    expect(screen.getByText("Technical Interview")).toBeInTheDocument();
    expect(screen.getByLabelText("Company name")).toHaveValue("Acme Cloud");
  });

  it("validates login fields before submitting", async () => {
    window.history.pushState({}, "", "/login");
    render(<App />);

    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 8 characters.")).toBeInTheDocument();
  });

  it("updates stage status and lessons learned from the detail panel", async () => {
    render(<App />);

    await screen.findByText("Technical Interview");
    await userEvent.click(screen.getByRole("button", { name: /mark passed/i }));
    await userEvent.clear(screen.getByLabelText("What I learned"));
    await userEvent.type(screen.getByLabelText("What I learned"), "Prepare a shorter cache invalidation answer.");
    await userEvent.click(screen.getByRole("button", { name: /save stage/i }));

    await waitFor(() => {
      expect(screen.getByText("Passed")).toBeInTheDocument();
    });
  });
});
