import { Download, Printer, Save } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { apiClient } from "../api/client";
import type { InterviewProcess, InterviewStage, StageStatus } from "../types/domain";
import { flattenStages, formatDate, levelLabels, processStatusLabels, stageStatusLabels } from "./dashboardUtils";
import { useProcesses } from "./useProcesses";

type InsightFilter = "all" | "passed" | "failed" | "hasFeedback" | "hasLessons";
type NoteKind = "all" | "feedback" | "lesson";
type NotesView = "cards" | "list";

const defaultTags = ["API", "System design", "Frontend", "Communication", "Preparation", "Culture", "Compensation"];

type StageEntry = { process: InterviewProcess; stage: InterviewStage };
type TaggedEntry = StageEntry & { tags: string[] };
type NoteItem = TaggedEntry & { id: string; kind: "Feedback" | "Lesson"; text: string };

export function InsightsPage() {
  const { processes, isLoading, error } = useProcesses();
  const [localProcesses, setLocalProcesses] = useState<InterviewProcess[]>([]);
  const [insightFilter, setInsightFilter] = useState<InsightFilter>("all");
  const [noteKind, setNoteKind] = useState<NoteKind>("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [notesView, setNotesView] = useState<NotesView>("cards");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setLocalProcesses(processes.map(normalizeProcess));
  }, [processes]);

  const stageEntries = flattenStages(localProcesses);
  const stages = stageEntries.map(({ stage }) => stage);
  const upcomingStages = stages.filter((stage) => stage.scheduledAt && new Date(stage.scheduledAt).getTime() >= Date.now()).length;
  const processStatuses = countBy(localProcesses, (process) => process.overallStatus);
  const stageStatuses = countBy(stages, (stage) => stage.status);
  const levels = countBy(localProcesses, (process) => process.level);
  const feedbackCount = stages.filter((stage) => stage.feedbackNotes.trim()).length;
  const lessonsCount = stages.filter((stage) => stage.lessonsLearned.trim()).length;
  const feedbackEntries = stageEntries
    .filter(({ stage }) => stage.feedbackNotes.trim() || stage.lessonsLearned.trim())
    .map((entry) => ({ ...entry, tags: normalizeTags(entry.stage.noteTags) }));
  const availableTags = [...new Set([...defaultTags, ...feedbackEntries.flatMap((entry) => entry.tags)])].sort();
  const filteredEntries = feedbackEntries.filter((entry) => matchesFilters(entry, insightFilter, tagFilter, query));
  const noteItems = filteredEntries.flatMap((entry) => toNoteItems(entry, noteKind));
  const tagCounts = countTags(feedbackEntries.flatMap((entry) => entry.tags));
  const trendBuckets = useMemo(() => buildTrendBuckets(stageEntries), [stageEntries]);

  async function handleSaveNotes(stageId: string, input: Pick<InterviewStage, "feedbackNotes" | "lessonsLearned" | "noteTags">) {
    const saved = await apiClient.updateStage(stageId, input);
    setLocalProcesses((current) =>
      current.map((process) =>
        process.id === saved.processId
          ? { ...process, stages: process.stages.map((stage) => (stage.id === saved.id ? { ...stage, ...saved } : stage)) }
          : process
      )
    );
  }

  return (
    <main className="workspace single-column">
      <section className="pipeline-panel">
        <header className="topbar">
          <div>
            <h1>Insights</h1>
            <p>High-signal counts, searchable notes, and interview learning patterns.</p>
          </div>
        </header>

        {error ? <div className="form-alert">{error}</div> : null}
        {isLoading ? <div className="empty-state">Loading insights...</div> : null}
        {!isLoading ? (
          <div className="insights-grid">
            <MetricCard label="Tracked processes" value={localProcesses.length} />
            <MetricCard label="Upcoming stages" value={upcomingStages} />
            <MetricCard label="Feedback notes" value={feedbackCount} />
            <MetricCard label="Lessons captured" value={lessonsCount} />

            <BreakdownCard title="Process status">
              {Object.entries(processStatusLabels).map(([status, label]) => (
                <BreakdownRow key={status} label={label} value={processStatuses[status] ?? 0} />
              ))}
            </BreakdownCard>
            <BreakdownCard title="Stage outcomes">
              {Object.entries(stageStatusLabels).map(([status, label]) => (
                <BreakdownRow key={status} label={label} value={stageStatuses[status] ?? 0} />
              ))}
            </BreakdownCard>
            <BreakdownCard title="Position levels">
              {Object.entries(levelLabels).map(([level, label]) => (
                <BreakdownRow key={level} label={label} value={levels[level] ?? 0} />
              ))}
            </BreakdownCard>
            <BreakdownCard title="Manual note tags">
              {availableTags.map((tag) => (
                <BreakdownRow key={tag} label={tag} value={tagCounts[tag] ?? 0} />
              ))}
            </BreakdownCard>

            <section className="section-block trend-card">
              <div className="section-title-row">
                <div>
                  <h2>Stage trends</h2>
                  <p>Outcome movement by scheduled month.</p>
                </div>
              </div>
              {trendBuckets.length > 0 ? (
                <div className="trend-list">
                  {trendBuckets.map((bucket) => (
                    <div className="trend-row" key={bucket.label}>
                      <span>{bucket.label}</span>
                      <TrendBar status="passed" value={bucket.passed} total={bucket.total} />
                      <TrendBar status="failed" value={bucket.failed} total={bucket.total} />
                      <TrendBar status="pending" value={bucket.pending} total={bucket.total} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state small">Add stage dates to see trends.</div>
              )}
            </section>

            <section className="section-block learning-log">
              <div className="section-title-row">
                <div>
                  <h2>Feedback and lessons</h2>
                  <p>Search, edit, tag, and export every note from one place.</p>
                </div>
                <div className="learning-actions">
                  <span className="status-pill stage-pending">{noteItems.length} notes</span>
                  <button className="ghost-button compact" type="button" onClick={() => exportMarkdown(noteItems)}>
                    <Download size={15} /> Markdown
                  </button>
                  <button className="ghost-button compact" type="button" onClick={() => exportCsv(noteItems)}>
                    <Download size={15} /> CSV
                  </button>
                  <button className="ghost-button compact" type="button" onClick={() => window.print()}>
                    <Printer size={15} /> PDF
                  </button>
                </div>
              </div>

              <div className="toolbar insight-controls" aria-label="Insight filters">
                <label>
                  Search notes
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search feedback, lessons, company, role..." />
                </label>
                <label>
                  Quick filter
                  <select value={insightFilter} onChange={(event) => setInsightFilter(event.target.value as InsightFilter)}>
                    <option value="all">All notes</option>
                    <option value="passed">Passed stages</option>
                    <option value="failed">Failed stages</option>
                    <option value="hasFeedback">Has feedback</option>
                    <option value="hasLessons">Has lessons</option>
                  </select>
                </label>
                <label>
                  Note type
                  <select value={noteKind} onChange={(event) => setNoteKind(event.target.value as NoteKind)}>
                    <option value="all">Feedback and lessons</option>
                    <option value="feedback">Feedback only</option>
                    <option value="lesson">Lessons only</option>
                  </select>
                </label>
                <label>
                  Tag
                  <select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)}>
                    <option value="all">All tags</option>
                    {availableTags.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  View
                  <select value={notesView} onChange={(event) => setNotesView(event.target.value as NotesView)}>
                    <option value="cards">Cards</option>
                    <option value="list">List</option>
                  </select>
                </label>
              </div>

              {noteItems.length > 0 ? (
                notesView === "cards" ? (
                  <div className="learning-list">
                    {filteredEntries.map((entry) => (
                      <LearningCard key={entry.stage.id} entry={entry} onSave={handleSaveNotes} />
                    ))}
                  </div>
                ) : (
                  <NotesTable notes={noteItems} />
                )
              ) : (
                <div className="empty-state small">No notes match these filters.</div>
              )}
            </section>
          </div>
        ) : null}
      </section>
    </main>
  );
}

function LearningCard({ entry, onSave }: { entry: TaggedEntry; onSave(stageId: string, input: Pick<InterviewStage, "feedbackNotes" | "lessonsLearned" | "noteTags">): Promise<void> }) {
  const { process, stage, tags } = entry;
  const [feedbackNotes, setFeedbackNotes] = useState(stage.feedbackNotes);
  const [lessonsLearned, setLessonsLearned] = useState(stage.lessonsLearned);
  const [tagText, setTagText] = useState(tags.join(", "));
  const [message, setMessage] = useState("");

  useEffect(() => {
    setFeedbackNotes(stage.feedbackNotes);
    setLessonsLearned(stage.lessonsLearned);
    setTagText(normalizeTags(stage.noteTags).join(", "));
  }, [stage]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSave(stage.id, { feedbackNotes, lessonsLearned, noteTags: parseTags(tagText) });
    setMessage("Saved.");
  }

  return (
    <form className="learning-card" onSubmit={handleSubmit}>
      <header className="learning-card-header">
        <div>
          <strong>{stage.name}</strong>
          <p>
            {process.companyName} - {process.positionName}
          </p>
        </div>
        <div className="learning-meta">
          <span className={`status-pill stage-${stage.status}`}>{stageStatusLabels[stage.status]}</span>
          <time dateTime={stage.scheduledAt ?? undefined}>{formatDate(stage.scheduledAt)}</time>
        </div>
      </header>
      <TagRow tags={parseTags(tagText)} />
      <div className="learning-columns editable">
        <label>
          Feedback notes
          <textarea value={feedbackNotes} onChange={(event) => setFeedbackNotes(event.target.value)} rows={5} />
        </label>
        <label>
          What I learned
          <textarea value={lessonsLearned} onChange={(event) => setLessonsLearned(event.target.value)} rows={5} />
        </label>
      </div>
      <label>
        Tags
        <input value={tagText} onChange={(event) => setTagText(event.target.value)} placeholder="API, Communication, System design" />
      </label>
      <div className="form-actions">
        {message ? <span className="save-message">{message}</span> : null}
        <button className="primary-button compact" type="submit">
          <Save size={15} /> Save notes
        </button>
      </div>
    </form>
  );
}

function NotesTable({ notes }: { notes: NoteItem[] }) {
  return (
    <div className="notes-table" role="table" aria-label="All feedback and lesson notes">
      <div className="notes-row notes-head" role="row">
        <span>Type</span>
        <span>Stage</span>
        <span>Context</span>
        <span>Tags</span>
        <span>Note</span>
      </div>
      {notes.map((item) => (
        <article className="notes-row" role="row" key={item.id}>
          <span className="status-pill stage-pending">{item.kind}</span>
          <div>
            <strong>{item.stage.name}</strong>
            <p>{formatDate(item.stage.scheduledAt)}</p>
          </div>
          <div>
            <strong>{item.process.companyName}</strong>
            <p>{item.process.positionName}</p>
          </div>
          <TagRow tags={item.tags} />
          <p>{item.text}</p>
        </article>
      ))}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function BreakdownCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="section-block breakdown-card">
      <h2>{title}</h2>
      <div>{children}</div>
    </article>
  );
}

function BreakdownRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="breakdown-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TrendBar({ status, value, total }: { status: StageStatus; value: number; total: number }) {
  const width = total > 0 ? Math.max((value / total) * 100, value > 0 ? 8 : 0) : 0;
  return (
    <div className="trend-bar-cell">
      <span className={`trend-bar stage-${status}`} style={{ width: `${width}%` }} />
      <strong>{value}</strong>
    </div>
  );
}

function TagRow({ tags }: { tags: string[] }) {
  const displayTags = tags.length > 0 ? tags : ["General"];
  return (
    <div className="tag-row">
      {displayTags.map((tag) => (
        <span className="tag-chip" key={tag}>
          {tag}
        </span>
      ))}
    </div>
  );
}

function countBy<T>(items: T[], getKey: (item: T) => string) {
  return items.reduce<Record<string, number>>((counts, item) => {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
}

function countTags(tags: string[]) {
  return tags.reduce<Record<string, number>>((counts, tag) => {
    counts[tag] = (counts[tag] ?? 0) + 1;
    return counts;
  }, {});
}

function matchesFilters(entry: TaggedEntry, insightFilter: InsightFilter, tagFilter: string, query: string) {
  const { process, stage, tags } = entry;
  if (insightFilter === "passed" && stage.status !== "passed") return false;
  if (insightFilter === "failed" && stage.status !== "failed") return false;
  if (insightFilter === "hasFeedback" && !stage.feedbackNotes.trim()) return false;
  if (insightFilter === "hasLessons" && !stage.lessonsLearned.trim()) return false;
  if (tagFilter !== "all" && !tags.includes(tagFilter)) return false;
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return [
    process.companyName,
    process.positionName,
    stage.name,
    stage.feedbackNotes,
    stage.lessonsLearned,
    ...tags
  ].some((value) => value.toLowerCase().includes(normalizedQuery));
}

function toNoteItems(entry: TaggedEntry, noteKind: NoteKind): NoteItem[] {
  const items: NoteItem[] = [];
  if ((noteKind === "all" || noteKind === "feedback") && entry.stage.feedbackNotes.trim()) {
    items.push({ ...entry, id: `${entry.stage.id}-feedback`, kind: "Feedback", text: entry.stage.feedbackNotes.trim() });
  }
  if ((noteKind === "all" || noteKind === "lesson") && entry.stage.lessonsLearned.trim()) {
    items.push({ ...entry, id: `${entry.stage.id}-lesson`, kind: "Lesson", text: entry.stage.lessonsLearned.trim() });
  }
  return items;
}

function buildTrendBuckets(items: StageEntry[]) {
  const buckets = new Map<string, { label: string; passed: number; failed: number; pending: number; total: number }>();
  for (const { stage } of items) {
    if (!stage.scheduledAt) continue;
    const date = new Date(stage.scheduledAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(date);
    const bucket = buckets.get(key) ?? { label, passed: 0, failed: 0, pending: 0, total: 0 };
    bucket[stage.status] += 1;
    bucket.total += 1;
    buckets.set(key, bucket);
  }
  return [...buckets.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([, bucket]) => bucket);
}

function exportMarkdown(notes: NoteItem[]) {
  downloadText("interview-notes.md", "text/markdown;charset=utf-8", [
    "# Interview Notes",
    "",
    ...notes.flatMap((note) => [
      `## ${note.kind}: ${note.process.companyName} - ${note.stage.name}`,
      "",
      `- Position: ${note.process.positionName}`,
      `- Date: ${formatDate(note.stage.scheduledAt)}`,
      `- Status: ${stageStatusLabels[note.stage.status]}`,
      `- Tags: ${note.tags.join(", ") || "General"}`,
      "",
      note.text,
      ""
    ])
  ].join("\n"));
}

function exportCsv(notes: NoteItem[]) {
  const rows = [
    ["type", "company", "position", "stage", "date", "status", "tags", "note"],
    ...notes.map((note) => [
      note.kind,
      note.process.companyName,
      note.process.positionName,
      note.stage.name,
      formatDate(note.stage.scheduledAt),
      stageStatusLabels[note.stage.status],
      note.tags.join("; "),
      note.text
    ])
  ];
  downloadText("interview-notes.csv", "text/csv;charset=utf-8", rows.map((row) => row.map(csvCell).join(",")).join("\n"));
}

function downloadText(filename: string, type: string, content: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, "\"\"")}"`;
}

function normalizeProcess(process: InterviewProcess): InterviewProcess {
  return {
    ...process,
    stages: process.stages.map((stage) => ({ ...stage, noteTags: normalizeTags(stage.noteTags) }))
  };
}

function normalizeTags(tags: string[] | undefined) {
  return parseTags((tags ?? []).join(", "));
}

function parseTags(value: string) {
  return [...new Set(value.split(",").map((tag) => tag.trim()).filter(Boolean))].slice(0, 12);
}
