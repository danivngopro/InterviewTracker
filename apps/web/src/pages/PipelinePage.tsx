import { FormEvent, useEffect, useMemo, useState } from "react";
import { Plus, Search, Save, Trash2 } from "lucide-react";
import { useParams } from "react-router-dom";
import { apiClient } from "../api/client";
import type { CreateProcessInput, InterviewProcess, InterviewStage, ProcessLevel, ProcessStatus, WorkMode } from "../types/domain";
import { levelLabels, processStatusLabels, stageStatusLabels } from "./dashboardUtils";

const emptyProcessForm: CreateProcessInput = {
  companyName: "",
  positionName: "",
  level: "junior",
  description: "",
  workMode: "hybrid",
  hybridDays: 2,
  salaryMin: null,
  salaryMax: null,
  salaryNotes: "",
  overallStatus: "active"
};

const stageTemplates = [
  {
    id: "standard-tech",
    name: "Standard tech",
    stages: [
      ["Recruiter screen", "Initial fit, salary range, work mode, and timeline."],
      ["Technical interview", "Core role skills and hands-on problem solving."],
      ["Architecture interview", "System design, tradeoffs, and production judgment."],
      ["VP round", "Scope, ownership, communication, and seniority fit."],
      ["HR / offer", "References, compensation, and final logistics."]
    ]
  },
  {
    id: "frontend",
    name: "Frontend",
    stages: [
      ["Portfolio review", "Past frontend work, product thinking, and UI quality."],
      ["React deep dive", "Component design, state, data loading, and performance."],
      ["Frontend system design", "Design-system, routing, accessibility, and delivery tradeoffs."],
      ["Culture fit", "Collaboration style and team fit."]
    ]
  },
  {
    id: "leadership",
    name: "Leadership",
    stages: [
      ["Hiring manager", "Team needs, scope, and management expectations."],
      ["Architecture interview", "Technical strategy and long-term tradeoffs."],
      ["VP round", "Business alignment and leadership bar."],
      ["HR", "Compensation, notice period, and offer process."]
    ]
  }
] as const;

export function PipelinePage() {
  const { id: routeProcessId } = useParams();
  const [processes, setProcesses] = useState<InterviewProcess[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    let mounted = true;
    apiClient
      .listProcesses()
      .then((loaded) => {
        if (!mounted) return;
        setProcesses(loaded);
        setSelectedId((current) => current ?? getRouteProcessId(routeProcessId, loaded) ?? loaded[0]?.id ?? null);
      })
      .catch(() => {
        if (mounted) setError("Could not load interview processes.");
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [routeProcessId]);

  useEffect(() => {
    const routedId = getRouteProcessId(routeProcessId, processes);
    if (routedId) setSelectedId(routedId);
  }, [processes, routeProcessId]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return processes;
    return processes.filter((process) =>
      [process.companyName, process.positionName, process.level, process.overallStatus].some((value) =>
        value.toLowerCase().includes(normalized)
      )
    );
  }, [processes, query]);

  const selectedProcess = processes.find((process) => process.id === selectedId) ?? filtered[0] ?? null;

  function upsertProcess(process: InterviewProcess) {
    setProcesses((current) => {
      const exists = current.some((item) => item.id === process.id);
      if (exists) return current.map((item) => (item.id === process.id ? process : item));
      return [process, ...current];
    });
    setSelectedId(process.id);
  }

  function upsertStage(stage: InterviewStage) {
    setProcesses((current) =>
      current.map((process) =>
        process.id === stage.processId
          ? { ...process, stages: process.stages.map((item) => (item.id === stage.id ? stage : item)) }
          : process
      )
    );
  }

  async function handleCreateProcess(input: CreateProcessInput) {
    const created = await apiClient.createProcess(input);
    upsertProcess(created);
    setIsCreating(false);
  }

  async function handleUpdateProcess(input: Partial<CreateProcessInput>) {
    if (!selectedProcess) return;
    upsertProcess(await apiClient.updateProcess(selectedProcess.id, input));
  }

  async function handleStageSave(stageId: string, input: Partial<InterviewStage>) {
    upsertStage(await apiClient.updateStage(stageId, input));
  }

  async function handleAddStage(process: InterviewProcess) {
    const stage = await apiClient.createStage(process.id, { name: `Stage ${process.stages.length + 1}`, status: "pending", description: "" });
    setProcesses((current) =>
      current.map((item) => (item.id === process.id ? { ...item, stages: [...item.stages, stage] } : item))
    );
  }

  async function handleApplyStageTemplate(process: InterviewProcess, templateId: string) {
    const template = stageTemplates.find((item) => item.id === templateId);
    if (!template) return;
    const createdStages: InterviewStage[] = [];
    for (const [name, description] of template.stages) {
      createdStages.push(await apiClient.createStage(process.id, { name, description, status: "pending" }));
    }
    setProcesses((current) =>
      current.map((item) => (item.id === process.id ? { ...item, stages: [...item.stages, ...createdStages] } : item))
    );
  }

  async function handleDeleteStage(stage: InterviewStage) {
    await apiClient.deleteStage(stage.id);
    setProcesses((current) =>
      current.map((process) =>
        process.id === stage.processId ? { ...process, stages: process.stages.filter((item) => item.id !== stage.id) } : process
      )
    );
  }

  async function handleDeleteProcess(process: InterviewProcess) {
    const confirmed = window.confirm(`Delete ${process.companyName} - ${process.positionName}?`);
    if (!confirmed) return;
    await apiClient.deleteProcess(process.id);
    setProcesses((current) => {
      const remaining = current.filter((item) => item.id !== process.id);
      setSelectedId(remaining[0]?.id ?? null);
      return remaining;
    });
  }

  return (
    <main className="workspace">
      <section className="pipeline-panel">
        <header className="topbar">
          <div>
            <h1>Pipeline</h1>
            <p>{processes.length} tracked interview processes</p>
          </div>
          <button className="primary-button compact" type="button" onClick={() => setIsCreating(true)}>
            <Plus size={16} /> Add Process
          </button>
        </header>

        <div className="toolbar">
          <label className="search-field">
            <Search size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company, role, status..." />
          </label>
        </div>

        {error ? <div className="form-alert">{error}</div> : null}
        {isLoading ? <div className="empty-state">Loading pipeline...</div> : null}
        {!isLoading && filtered.length === 0 ? <div className="empty-state">No interview processes match this view.</div> : null}

        <div className="process-table" role="table" aria-label="Interview processes">
          <div className="process-row table-head" role="row">
            <span>Company</span>
            <span>Position</span>
            <span>Level</span>
            <span>Work</span>
            <span>Salary</span>
            <span>Next stage</span>
            <span>Status</span>
          </div>
          {filtered.map((process) => (
            <button
              key={process.id}
              type="button"
              className={`process-row ${process.id === selectedProcess?.id ? "selected" : ""}`}
              onClick={() => setSelectedId(process.id)}
            >
              <strong>{process.companyName}</strong>
              <span>{process.positionName}</span>
              <span>{levelLabels[process.level]}</span>
              <span>{formatWorkMode(process.workMode, process.hybridDays)}</span>
              <span>{formatSalary(process)}</span>
              <span>{formatNextStage(process)}</span>
              <span className={`status-pill process-${process.overallStatus}`}>{processStatusLabels[process.overallStatus]}</span>
            </button>
          ))}
        </div>
      </section>

      <aside className="detail-panel">
        {isCreating ? (
          <ProcessForm title="Add process" initialValue={emptyProcessForm} onCancel={() => setIsCreating(false)} onSave={handleCreateProcess} />
        ) : selectedProcess ? (
          <ProcessDetail
            process={selectedProcess}
            onSaveProcess={handleUpdateProcess}
            onSaveStage={handleStageSave}
            onAddStage={handleAddStage}
            onApplyStageTemplate={handleApplyStageTemplate}
            onDeleteStage={handleDeleteStage}
            onDeleteProcess={handleDeleteProcess}
          />
        ) : (
          <div className="empty-state">Select a process to inspect details.</div>
        )}
      </aside>
    </main>
  );
}

function ProcessDetail({
  process,
  onSaveProcess,
  onSaveStage,
  onAddStage,
  onApplyStageTemplate,
  onDeleteStage,
  onDeleteProcess
}: {
  process: InterviewProcess;
  onSaveProcess(input: Partial<CreateProcessInput>): Promise<void>;
  onSaveStage(stageId: string, input: Partial<InterviewStage>): Promise<void>;
  onAddStage(process: InterviewProcess): Promise<void>;
  onApplyStageTemplate(process: InterviewProcess, templateId: string): Promise<void>;
  onDeleteStage(stage: InterviewStage): Promise<void>;
  onDeleteProcess(process: InterviewProcess): Promise<void>;
}) {
  return (
    <div className="detail-stack">
      <ProcessForm title="Role details" initialValue={process} onSave={onSaveProcess} />
      <section className="section-block">
        <div className="section-title-row">
          <div>
            <h2>Interview process</h2>
            <p>Add the stages for this company in the order they happen.</p>
          </div>
          <button className="ghost-button" type="button" onClick={() => onAddStage(process)}>
            <Plus size={16} /> Stage
          </button>
        </div>
        <div className="template-strip" aria-label="Stage templates">
          {stageTemplates.map((template) => (
            <button key={template.id} className="ghost-button compact" type="button" onClick={() => onApplyStageTemplate(process, template.id)}>
              {template.name}
            </button>
          ))}
        </div>
        <div className="stage-list">
          {process.stages.map((stage) => (
            <StageEditor key={stage.id} stage={stage} onSave={onSaveStage} onDelete={onDeleteStage} />
          ))}
          {process.stages.length === 0 ? <div className="empty-state small">No stages yet.</div> : null}
        </div>
      </section>
      <section className="section-block danger-zone">
        <div>
          <h2>Process actions</h2>
          <p>Remove this company and all of its stages.</p>
        </div>
        <button className="ghost-button danger-button" type="button" onClick={() => onDeleteProcess(process)}>
          <Trash2 size={16} /> Delete process
        </button>
      </section>
    </div>
  );
}

function ProcessForm({
  title,
  initialValue,
  onSave,
  onCancel
}: {
  title: string;
  initialValue: CreateProcessInput;
  onSave(input: CreateProcessInput): Promise<void> | void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<CreateProcessInput>(() => normalizeProcessForm(initialValue));
  const [error, setError] = useState("");

  useEffect(() => {
    setForm(normalizeProcessForm(initialValue));
  }, [initialValue]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.companyName.trim() || !form.positionName.trim()) {
      setError("Company name and position name are required.");
      return;
    }
    setError("");
    await onSave(form);
  }

  return (
    <form className="section-block form-grid" onSubmit={handleSubmit}>
      <div className="section-title-row">
        <div>
          <h2>{title}</h2>
          <p>{form.companyName || "New company"} - {form.positionName || "Position"}</p>
        </div>
      </div>
      {error ? <div className="form-alert">{error}</div> : null}
      <label>
        Company name
        <input value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} />
      </label>
      <label>
        Position name
        <input value={form.positionName} onChange={(event) => setForm({ ...form, positionName: event.target.value })} />
      </label>
      <label>
        Position level
        <select value={form.level} onChange={(event) => setForm({ ...form, level: event.target.value as ProcessLevel })}>
          <option value="entry">Entry</option>
          <option value="junior">Junior</option>
          <option value="mid">Mid</option>
          <option value="senior">Senior</option>
        </select>
      </label>
      <label>
        Work mode
        <select value={form.workMode} onChange={(event) => setForm({ ...form, workMode: event.target.value as WorkMode })}>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">On-site</option>
        </select>
      </label>
      {form.workMode === "hybrid" ? (
        <label>
          Hybrid days
          <input
            type="number"
            min={0}
            max={7}
            value={form.hybridDays ?? ""}
            onChange={(event) => setForm({ ...form, hybridDays: event.target.value === "" ? null : Number(event.target.value) })}
          />
        </label>
      ) : null}
      <label>
        Overall status
        <select value={form.overallStatus} onChange={(event) => setForm({ ...form, overallStatus: event.target.value as ProcessStatus })}>
          <option value="active">Active</option>
          <option value="offer">Offer</option>
          <option value="rejected">Rejected</option>
          <option value="withdrawn">Withdrawn</option>
          <option value="accepted">Accepted</option>
        </select>
      </label>
      <label>
        Salary min
        <input
          type="number"
          value={form.salaryMin ?? ""}
          onChange={(event) => setForm({ ...form, salaryMin: event.target.value === "" ? null : Number(event.target.value) })}
        />
      </label>
      <label>
        Salary max
        <input
          type="number"
          value={form.salaryMax ?? ""}
          onChange={(event) => setForm({ ...form, salaryMax: event.target.value === "" ? null : Number(event.target.value) })}
        />
      </label>
      <label className="wide">
        Salary notes
        <input value={form.salaryNotes} onChange={(event) => setForm({ ...form, salaryNotes: event.target.value })} />
      </label>
      <label className="wide">
        Description
        <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={4} />
      </label>
      <div className="form-actions">
        {onCancel ? (
          <button className="ghost-button" type="button" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
        <button className="primary-button compact" type="submit">
          <Save size={16} /> Save
        </button>
      </div>
    </form>
  );
}

function StageEditor({
  stage,
  onSave,
  onDelete
}: {
  stage: InterviewStage;
  onSave(stageId: string, input: Partial<InterviewStage>): Promise<void>;
  onDelete(stage: InterviewStage): Promise<void>;
}) {
  const [draft, setDraft] = useState(stage);

  useEffect(() => {
    setDraft(stage);
  }, [stage]);

  return (
    <article className="stage-card">
      <div className="stage-line">
        <span className={`stage-index ${draft.status}`}>{draft.order}</span>
        <div>
          <label className="stage-order-label" htmlFor={`stage-name-${stage.id}`}>
            Stage {draft.order}
          </label>
          <input
            id={`stage-name-${stage.id}`}
            className="stage-name-input"
            aria-label="Stage name"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
          <span className={`status-pill stage-${draft.status}`}>{stageStatusLabels[draft.status]}</span>
        </div>
      </div>
      <label>
        Stage date
        <input
          type="date"
          value={toDateInputValue(draft.scheduledAt)}
          onChange={(event) => setDraft({ ...draft, scheduledAt: fromDateInputValue(event.target.value) })}
        />
      </label>
      <label>
        Stage description
        <textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} rows={3} />
      </label>
      <label>
        Feedback notes
        <textarea value={draft.feedbackNotes} onChange={(event) => setDraft({ ...draft, feedbackNotes: event.target.value })} rows={3} />
      </label>
      <label>
        What I learned
        <textarea value={draft.lessonsLearned} onChange={(event) => setDraft({ ...draft, lessonsLearned: event.target.value })} rows={3} />
      </label>
      <div className="stage-actions">
        <button
          className={`ghost-button outcome-button passed ${draft.status === "passed" ? "selected" : ""}`}
          type="button"
          aria-pressed={draft.status === "passed"}
          onClick={() => setDraft({ ...draft, status: "passed" })}
        >
          Mark passed
        </button>
        <button
          className={`ghost-button outcome-button failed ${draft.status === "failed" ? "selected" : ""}`}
          type="button"
          aria-pressed={draft.status === "failed"}
          onClick={() => setDraft({ ...draft, status: "failed" })}
        >
          Mark failed
        </button>
        <button className="primary-button compact" type="button" onClick={() => onSave(stage.id, draft)}>
          Save stage
        </button>
        <button className="icon-button" type="button" aria-label="Delete stage" onClick={() => onDelete(stage)}>
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

function normalizeProcessForm(input: CreateProcessInput): CreateProcessInput {
  return {
    companyName: input.companyName ?? "",
    positionName: input.positionName ?? "",
    level: input.level ?? "junior",
    description: input.description ?? "",
    workMode: input.workMode ?? "hybrid",
    hybridDays: input.hybridDays ?? null,
    salaryMin: input.salaryMin ?? null,
    salaryMax: input.salaryMax ?? null,
    salaryNotes: input.salaryNotes ?? "",
    overallStatus: input.overallStatus ?? "active"
  };
}

function formatWorkMode(workMode: WorkMode, hybridDays: number | null) {
  if (workMode === "hybrid") return `Hybrid - ${hybridDays ?? 0}d`;
  if (workMode === "onsite") return "On-site";
  return "Remote";
}

function formatNextStage(process: InterviewProcess) {
  if (process.stages.length === 0) return "Not defined";
  const nextStage = process.stages.find((stage) => stage.status === "pending");
  if (!nextStage) return "Complete";
  return `Stage ${nextStage.order}: ${nextStage.name}`;
}

function formatSalary(process: InterviewProcess) {
  if (process.salaryMin && process.salaryMax) return `${process.salaryMin.toLocaleString()}-${process.salaryMax.toLocaleString()}`;
  if (process.salaryNotes) return process.salaryNotes;
  return "Not set";
}

function toDateInputValue(value: string | null | undefined) {
  return value ? value.slice(0, 10) : "";
}

function fromDateInputValue(value: string) {
  return value ? `${value}T09:00:00.000Z` : null;
}

function getRouteProcessId(routeProcessId: string | undefined, processes: InterviewProcess[]) {
  if (!routeProcessId) return null;
  return processes.some((process) => process.id === routeProcessId) ? routeProcessId : null;
}
