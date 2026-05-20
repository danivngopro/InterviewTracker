import { FormEvent, useEffect, useMemo, useState } from "react";
import { Plus, Search, Save, Trash2 } from "lucide-react";
import { apiClient } from "../api/client";
import type { CreateProcessInput, InterviewProcess, InterviewStage, ProcessLevel, ProcessStatus, StageStatus, WorkMode } from "../types/domain";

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

const levelLabels: Record<ProcessLevel, string> = {
  entry: "Entry",
  junior: "Junior",
  mid: "Mid",
  senior: "Senior"
};

const statusLabels: Record<ProcessStatus, string> = {
  active: "Active",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  accepted: "Accepted"
};

const stageStatusLabels: Record<StageStatus, string> = {
  pending: "Pending",
  passed: "Passed",
  failed: "Failed"
};

export function PipelinePage() {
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
        setSelectedId((current) => current ?? loaded[0]?.id ?? null);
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
  }, []);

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

  async function handleAddStage(processId: string) {
    const stage = await apiClient.createStage(processId, { name: "New stage", status: "pending", description: "" });
    setProcesses((current) =>
      current.map((process) => (process.id === processId ? { ...process, stages: [...process.stages, stage] } : process))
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
              <span>{process.stages.find((stage) => stage.status === "pending")?.name ?? "Complete"}</span>
              <span className={`status-pill process-${process.overallStatus}`}>{statusLabels[process.overallStatus]}</span>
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
            onDeleteStage={handleDeleteStage}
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
  onDeleteStage
}: {
  process: InterviewProcess;
  onSaveProcess(input: Partial<CreateProcessInput>): Promise<void>;
  onSaveStage(stageId: string, input: Partial<InterviewStage>): Promise<void>;
  onAddStage(processId: string): Promise<void>;
  onDeleteStage(stage: InterviewStage): Promise<void>;
}) {
  return (
    <div className="detail-stack">
      <ProcessForm title="Role details" initialValue={process} onSave={onSaveProcess} />
      <section className="section-block">
        <div className="section-title-row">
          <div>
            <h2>Interview stages</h2>
            <p>Track outcomes and keep stage-specific learning notes.</p>
          </div>
          <button className="ghost-button" type="button" onClick={() => onAddStage(process.id)}>
            <Plus size={16} /> Stage
          </button>
        </div>
        <div className="stage-list">
          {process.stages.map((stage) => (
            <StageEditor key={stage.id} stage={stage} onSave={onSaveStage} onDelete={onDeleteStage} />
          ))}
          {process.stages.length === 0 ? <div className="empty-state small">No stages yet.</div> : null}
        </div>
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
          <p>{form.companyName || "New company"} · {form.positionName || "Position"}</p>
        </div>
        <button className="primary-button compact" type="submit">
          <Save size={16} /> Save
        </button>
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
      {onCancel ? (
        <button className="ghost-button" type="button" onClick={onCancel}>
          Cancel
        </button>
      ) : null}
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
          <input
            className="stage-name-input"
            aria-label="Stage name"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
          <span className={`status-pill stage-${draft.status}`}>{stageStatusLabels[draft.status]}</span>
        </div>
      </div>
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
        <button className="ghost-button" type="button" onClick={() => setDraft({ ...draft, status: "passed" })}>
          Mark passed
        </button>
        <button className="ghost-button danger" type="button" onClick={() => setDraft({ ...draft, status: "failed" })}>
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
  if (workMode === "hybrid") return `Hybrid · ${hybridDays ?? 0}d`;
  if (workMode === "onsite") return "On-site";
  return "Remote";
}

function formatSalary(process: InterviewProcess) {
  if (process.salaryMin && process.salaryMax) return `${process.salaryMin.toLocaleString()}-${process.salaryMax.toLocaleString()}`;
  if (process.salaryNotes) return process.salaryNotes;
  return "Not set";
}
