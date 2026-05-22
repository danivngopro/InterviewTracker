import { render, screen, waitFor, within } from "@testing-library/react";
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
      scheduledAt: "2026-06-01T09:00:00.000Z",
      feedbackNotes: "Panel wanted clearer API tradeoffs.",
      lessonsLearned: "Prepare shorter cache invalidation examples.",
      noteTags: ["API", "Communication"],
      createdAt: "2026-05-20T10:00:00.000Z",
      updatedAt: "2026-05-20T10:00:00.000Z"
    },
    {
      id: "stage-2",
      processId: "process-1",
      name: "Architecture Interview",
      order: 2,
      status: "pending",
      description: "System design",
      scheduledAt: "2026-06-05T10:00:00.000Z",
      feedbackNotes: "",
      lessonsLearned: "",
      noteTags: [],
      createdAt: "2026-05-20T10:00:00.000Z",
      updatedAt: "2026-05-20T10:00:00.000Z"
    }
  ]
};

function mockFetch() {
  let nextStageOrder = 3;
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

    if (url.endsWith("/api/settings") && method === "GET") {
      return response(200, { data: { theme: "light", density: "comfortable", currency: "ILS", calendarWindow: 60 } });
    }

    if (url.endsWith("/api/settings") && method === "PATCH") {
      const payload = JSON.parse(String(init?.body ?? "{}"));
      return response(200, { data: { theme: "light", density: "comfortable", currency: "ILS", calendarWindow: 60, ...payload } });
    }

    if (url.endsWith("/api/processes") && method === "POST") {
      return response(201, {
        data: {
          ...processPayload,
          id: "process-2",
          companyName: "Northwind AI",
          positionName: "Backend Engineer",
          stages: []
        }
      });
    }

    if (url.endsWith("/api/processes/process-1") && method === "GET") {
      return response(200, { data: processPayload });
    }

    if (url.endsWith("/api/processes/process-1") && method === "DELETE") {
      return new Response(null, { status: 204 });
    }

    if (url.endsWith("/api/processes/process-1/stages") && method === "POST") {
      const payload = JSON.parse(String(init?.body ?? "{}"));
      const order = nextStageOrder++;
      return response(201, {
        data: {
          id: `stage-${order}`,
          processId: "process-1",
          name: payload.name,
          order,
          status: payload.status ?? "pending",
          description: payload.description ?? "",
          scheduledAt: payload.scheduledAt ?? null,
          feedbackNotes: payload.feedbackNotes ?? "",
          lessonsLearned: payload.lessonsLearned ?? "",
          noteTags: payload.noteTags ?? [],
          createdAt: "2026-05-20T10:00:00.000Z",
          updatedAt: "2026-05-20T10:00:00.000Z"
        }
      });
    }

    if (url.endsWith("/api/stages/stage-1") && method === "PATCH") {
      const payload = JSON.parse(String(init?.body ?? "{}"));
      return response(200, {
        data: {
          ...processPayload.stages[0],
          ...payload,
          status: "passed",
          lessonsLearned: payload.lessonsLearned ?? "Prepare a shorter cache invalidation answer.",
          noteTags: payload.noteTags ?? processPayload.stages[0].noteTags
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
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("renders the authenticated pipeline and selected process detail panel", async () => {
    render(<App />);

    expect(await screen.findByText("StageFlow")).toBeInTheDocument();
    expect(await screen.findByText("Acme Cloud")).toBeInTheDocument();
    expect(screen.getByText("Frontend Engineer")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Technical Interview")).toBeInTheDocument();
    expect(screen.getByText("Stage 1: Technical Interview")).toBeInTheDocument();
    const firstStage = screen.getByDisplayValue("Technical Interview").closest("article");
    expect(firstStage).not.toBeNull();
    expect(within(firstStage as HTMLElement).getByLabelText("Stage date")).toHaveValue("2026-06-01");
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

    await screen.findByDisplayValue("Technical Interview");
    const firstStage = screen.getByDisplayValue("Technical Interview").closest("article");
    expect(firstStage).not.toBeNull();
    const stageControls = within(firstStage as HTMLElement);
    await userEvent.click(stageControls.getByRole("button", { name: /mark passed/i }));
    expect(stageControls.getByRole("button", { name: /mark passed/i })).toHaveClass("selected");
    await userEvent.click(stageControls.getByRole("button", { name: /mark failed/i }));
    expect(stageControls.getByRole("button", { name: /mark failed/i })).toHaveClass("selected");
    await userEvent.click(stageControls.getByRole("button", { name: /mark passed/i }));
    await userEvent.clear(stageControls.getByLabelText("What I learned"));
    await userEvent.type(stageControls.getByLabelText("What I learned"), "Prepare a shorter cache invalidation answer.");
    await userEvent.clear(stageControls.getByLabelText("Stage date"));
    await userEvent.type(stageControls.getByLabelText("Stage date"), "2026-06-10");
    await userEvent.click(stageControls.getByRole("button", { name: /save stage/i }));

    await waitFor(() => {
      expect(screen.getByText("Passed")).toBeInTheDocument();
    });
    expect(stageControls.getByLabelText("Stage date")).toHaveValue("2026-06-10");
  });

  it("closes the add-process panel after save and shows no-stage processes as not defined", async () => {
    render(<App />);

    await screen.findByText("Acme Cloud");
    await userEvent.click(screen.getByRole("button", { name: /add process/i }));
    expect(screen.getByRole("heading", { name: /add process/i })).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText("Company name"));
    await userEvent.type(screen.getByLabelText("Company name"), "Northwind AI");
    await userEvent.clear(screen.getByLabelText("Position name"));
    await userEvent.type(screen.getByLabelText("Position name"), "Backend Engineer");
    await userEvent.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: /add process/i })).not.toBeInTheDocument();
    });
    expect(screen.getByLabelText("Company name")).toHaveValue("Northwind AI");
    expect(screen.getByText("Not defined")).toBeInTheDocument();
  });

  it("shows companies, calendar, and insights routes from process data", async () => {
    render(<App />);

    await screen.findByText("Acme Cloud");
    await userEvent.click(screen.getByRole("link", { name: /companies/i }));
    expect(await screen.findByRole("heading", { name: "Companies" })).toBeInTheDocument();
    expect(screen.getByText("1 open process")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: /calendar/i }));
    expect(await screen.findByRole("heading", { name: "Calendar" })).toBeInTheDocument();
    expect(screen.getAllByText("Stage result").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Process status").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Technical Interview").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Architecture Interview").length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole("link", { name: /insights/i }));
    expect(await screen.findByRole("heading", { name: "Insights" })).toBeInTheDocument();
    expect(screen.getByText("Tracked processes")).toBeInTheDocument();
    expect(screen.getByText("Upcoming stages")).toBeInTheDocument();
    expect(screen.getAllByText("Feedback notes").length).toBeGreaterThan(0);
    expect(screen.getByText("Lessons captured")).toBeInTheDocument();
    expect(screen.getByText("Manual note tags")).toBeInTheDocument();
    expect(screen.getByText("Stage trends")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /markdown/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /csv/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /pdf/i })).toBeInTheDocument();
    expect(screen.getByText("Panel wanted clearer API tradeoffs.")).toBeInTheDocument();
    expect(screen.getByText("Prepare shorter cache invalidation examples.")).toBeInTheDocument();
    expect(screen.getAllByText("Communication").length).toBeGreaterThan(0);
    await userEvent.clear(screen.getByLabelText("Search notes"));
    await userEvent.type(screen.getByLabelText("Search notes"), "salary");
    expect(screen.getByText("No notes match these filters.")).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText("Search notes"));
    await userEvent.selectOptions(screen.getByLabelText("View"), "list");
    expect(screen.getByRole("table", { name: /all feedback and lesson notes/i })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Note type"), "lesson");
    expect(screen.getByText("Lesson")).toBeInTheDocument();
    expect(screen.queryByText("Panel wanted clearer API tradeoffs.")).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("View"), "cards");
    await userEvent.clear(screen.getByLabelText("Tags"));
    await userEvent.type(screen.getByLabelText("Tags"), "API, Preparation");
    await userEvent.click(screen.getByRole("button", { name: /save notes/i }));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: /prep/i }));
    expect(await screen.findByRole("heading", { name: "Prep recap" })).toBeInTheDocument();
    expect(screen.getByText("Next stage")).toBeInTheDocument();
    expect(screen.getByText("Prepare shorter cache invalidation examples.")).toBeInTheDocument();
  });

  it("filters calendar rows and shows upcoming reminders", async () => {
    render(<App />);

    await screen.findByText("Acme Cloud");
    await userEvent.click(screen.getByRole("link", { name: /calendar/i }));
    expect(await screen.findByRole("heading", { name: "Calendar" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /upcoming reminders/i })).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Stage result"), "passed");
    expect(screen.getByText("No scheduled stages match these filters.")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Stage result"), "all");
    await userEvent.selectOptions(screen.getByLabelText("Company"), "Acme Cloud");
    expect(screen.getAllByText("Technical Interview").length).toBeGreaterThan(0);
  });

  it("applies stage templates and deletes a process from the pipeline", async () => {
    vi.stubGlobal("confirm", vi.fn(() => true));
    render(<App />);

    await screen.findByDisplayValue("Technical Interview");
    await userEvent.click(screen.getByRole("button", { name: /standard tech/i }));

    expect(await screen.findByDisplayValue("Recruiter screen")).toBeInTheDocument();
    expect(screen.getByDisplayValue("VP round")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /delete process/i }));
    await waitFor(() => {
      expect(screen.queryByText("Acme Cloud")).not.toBeInTheDocument();
    });
    expect(screen.getByText("No interview processes match this view.")).toBeInTheDocument();
  });

  it("renders settings controls and persists account preferences", async () => {
    render(<App />);

    await screen.findByText("Acme Cloud");
    await userEvent.click(screen.getByRole("link", { name: /settings/i }));

    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getAllByText("dev@example.com").length).toBeGreaterThan(0);

    await userEvent.selectOptions(screen.getByLabelText("Theme"), "dark");
    await userEvent.selectOptions(screen.getByLabelText("Default currency"), "USD");
    await userEvent.selectOptions(screen.getByLabelText("Dashboard density"), "compact");
    await userEvent.click(screen.getByRole("button", { name: /save settings/i }));

    expect(await screen.findByText("Settings saved.")).toBeInTheDocument();
    expect(document.querySelector(".app-shell")).toHaveClass("theme-dark");
    expect(document.querySelector(".app-shell")).toHaveClass("density-compact");
  });
});
