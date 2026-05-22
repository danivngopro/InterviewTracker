import { Link } from "react-router-dom";
import { formatNextStage, levelLabels, processStatusLabels } from "./dashboardUtils";
import { useProcesses } from "./useProcesses";

export function CompaniesPage() {
  const { processes, isLoading, error } = useProcesses();
  const companies = Array.from(
    processes
      .reduce((map, process) => {
        const existing = map.get(process.companyName) ?? [];
        existing.push(process);
        map.set(process.companyName, existing);
        return map;
      }, new Map<string, typeof processes>())
      .entries()
  ).sort(([left], [right]) => left.localeCompare(right));

  return (
    <main className="workspace single-column">
      <section className="pipeline-panel">
        <header className="topbar">
          <div>
            <h1>Companies</h1>
            <p>Company-level view of every role, process status, and next interview stage.</p>
          </div>
        </header>

        {error ? <div className="form-alert">{error}</div> : null}
        {isLoading ? <div className="empty-state">Loading companies...</div> : null}
        {!isLoading && companies.length === 0 ? <div className="empty-state">No companies tracked yet.</div> : null}

        <div className="company-list">
          {companies.map(([companyName, companyProcesses]) => {
            const openCount = companyProcesses.filter((process) => process.overallStatus === "active").length;
            return (
              <article className="company-card" key={companyName}>
                <div className="company-heading">
                  <div>
                    <h2>{companyName}</h2>
                    <p>
                      {companyProcesses.length} {companyProcesses.length === 1 ? "role" : "roles"} tracked
                    </p>
                  </div>
                  <span className="status-pill process-active">
                    {openCount} open {openCount === 1 ? "process" : "processes"}
                  </span>
                </div>
                <div className="compact-table" role="table" aria-label={`${companyName} roles`}>
                  {companyProcesses.map((process) => (
                    <Link className="compact-row" key={process.id} to={`/app/processes/${process.id}`}>
                      <strong>{process.positionName}</strong>
                      <span>{levelLabels[process.level]}</span>
                      <span>{formatNextStage(process)}</span>
                      <span className={`status-pill process-${process.overallStatus}`}>{processStatusLabels[process.overallStatus]}</span>
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
