import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { flattenStages, formatDate, processStatusLabels, sortStagesByDate, stageStatusLabels } from "./dashboardUtils";
import { useAppSettings } from "../settings/useAppSettings";
import type { ProcessStatus, StageStatus } from "../types/domain";
import { useProcesses } from "./useProcesses";

export function CalendarPage() {
  const { processes, isLoading, error } = useProcesses();
  const { settings } = useAppSettings();
  const [stageStatus, setStageStatus] = useState<"all" | StageStatus>("all");
  const [processStatus, setProcessStatus] = useState<"all" | ProcessStatus>("all");
  const [company, setCompany] = useState("all");
  const scheduledStages = sortStagesByDate(flattenStages(processes).filter(({ stage }) => stage.scheduledAt));
  const companyOptions = useMemo(() => [...new Set(processes.map((process) => process.companyName))].sort(), [processes]);
  const filteredStages = scheduledStages.filter(({ process, stage }) => {
    if (stageStatus !== "all" && stage.status !== stageStatus) return false;
    if (processStatus !== "all" && process.overallStatus !== processStatus) return false;
    if (company !== "all" && process.companyName !== company) return false;
    return true;
  });
  const reminders = scheduledStages
    .filter(({ stage }) => {
      if (!stage.scheduledAt) return false;
      const stageDate = new Date(stage.scheduledAt);
      const today = new Date();
      const limit = new Date(today);
      limit.setDate(today.getDate() + settings.calendarWindow);
      return stageDate >= startOfDay(today) && stageDate <= limit;
    })
    .slice(0, 5);

  return (
    <main className="workspace single-column">
      <section className="pipeline-panel">
        <header className="topbar">
          <div>
            <h1>Calendar</h1>
            <p>Scheduled interview stages sorted by date.</p>
          </div>
        </header>

        {error ? <div className="form-alert">{error}</div> : null}
        {isLoading ? <div className="empty-state">Loading calendar...</div> : null}
        {!isLoading && scheduledStages.length === 0 ? <div className="empty-state">No scheduled stage dates yet.</div> : null}

        <section className="reminder-strip" aria-label="Upcoming reminders">
          <div>
            <h2>Upcoming reminders</h2>
            <p>Next {settings.calendarWindow} days</p>
          </div>
          {reminders.length > 0 ? (
            reminders.map(({ process, stage }) => (
              <Link key={stage.id} className="reminder-item" to={`/app/processes/${process.id}`}>
                <strong>{formatDate(stage.scheduledAt)}</strong>
                <span>{process.companyName}</span>
                <span>{stage.name}</span>
              </Link>
            ))
          ) : (
            <span className="muted-inline">No upcoming scheduled stages.</span>
          )}
        </section>

        <div className="calendar-legend" aria-label="Calendar status legend">
          <span>
            <strong>Stage result</strong> is the outcome of that interview step.
          </span>
          <span>
            <strong>Process status</strong> is the overall company application state.
          </span>
        </div>

        <div className="toolbar calendar-filters" aria-label="Calendar filters">
          <label>
            Company
            <select value={company} onChange={(event) => setCompany(event.target.value)}>
              <option value="all">All companies</option>
              {companyOptions.map((companyName) => (
                <option key={companyName} value={companyName}>
                  {companyName}
                </option>
              ))}
            </select>
          </label>
          <label>
            Stage result
            <select value={stageStatus} onChange={(event) => setStageStatus(event.target.value as "all" | StageStatus)}>
              <option value="all">All results</option>
              <option value="pending">Pending</option>
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          <label>
            Process status
            <select value={processStatus} onChange={(event) => setProcessStatus(event.target.value as "all" | ProcessStatus)}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="offer">Offer</option>
              <option value="rejected">Rejected</option>
              <option value="withdrawn">Withdrawn</option>
              <option value="accepted">Accepted</option>
            </select>
          </label>
        </div>

        <div className="calendar-table" role="table" aria-label="Scheduled interview stages">
          {filteredStages.length > 0 ? (
            <div className="calendar-row calendar-head" role="row">
              <span>Date</span>
              <span>Stage</span>
              <span>Stage result</span>
              <span>Process status</span>
            </div>
          ) : null}
          {filteredStages.map(({ process, stage }) => (
            <Link className="calendar-row" role="row" key={stage.id} to={`/app/processes/${process.id}`}>
              <time dateTime={stage.scheduledAt ?? undefined}>{formatDate(stage.scheduledAt)}</time>
              <div>
                <strong>{stage.name}</strong>
                <p>
                  {process.companyName} - {process.positionName}
                </p>
              </div>
              <span className={`status-pill stage-${stage.status}`}>{stageStatusLabels[stage.status]}</span>
              <span className={`status-pill process-${process.overallStatus}`}>{processStatusLabels[process.overallStatus]}</span>
            </Link>
          ))}
          {!isLoading && scheduledStages.length > 0 && filteredStages.length === 0 ? (
            <div className="empty-state small">No scheduled stages match these filters.</div>
          ) : null}
        </div>
      </section>
    </main>
  );
}

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}
