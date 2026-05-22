import { Link } from "react-router-dom";
import { flattenStages, formatDate, stageStatusLabels } from "./dashboardUtils";
import { useProcesses } from "./useProcesses";

export function PrepRecapPage() {
  const { processes, isLoading, error } = useProcesses();
  const companies = processes
    .map((process) => {
      const sortedStages = [...process.stages].sort((left, right) => left.order - right.order);
      const nextStage = sortedStages.find((stage) => stage.status === "pending");
      const lessonStages = sortedStages.filter((stage) => stage.feedbackNotes.trim() || stage.lessonsLearned.trim());
      return { process, nextStage, lessonStages };
    })
    .filter(({ nextStage, lessonStages }) => nextStage || lessonStages.length > 0)
    .sort((left, right) => {
      const leftDate = left.nextStage?.scheduledAt ? new Date(left.nextStage.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
      const rightDate = right.nextStage?.scheduledAt ? new Date(right.nextStage.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
      return leftDate - rightDate;
    });

  const totalLessons = flattenStages(processes).filter(({ stage }) => stage.lessonsLearned.trim()).length;

  return (
    <main className="workspace single-column">
      <section className="pipeline-panel">
        <header className="topbar">
          <div>
            <h1>Prep recap</h1>
            <p>Company-level notes to review before the next interview stage.</p>
          </div>
        </header>

        {error ? <div className="form-alert">{error}</div> : null}
        {isLoading ? <div className="empty-state">Loading prep recap...</div> : null}
        {!isLoading ? (
          <div className="prep-layout">
            <section className="section-block prep-summary">
              <div>
                <span>Companies to review</span>
                <strong>{companies.length}</strong>
              </div>
              <div>
                <span>Lessons captured</span>
                <strong>{totalLessons}</strong>
              </div>
            </section>

            {companies.length > 0 ? (
              <div className="prep-list">
                {companies.map(({ process, nextStage, lessonStages }) => (
                  <article className="prep-card" key={process.id}>
                    <header className="learning-card-header">
                      <div>
                        <h2>{process.companyName}</h2>
                        <p>{process.positionName}</p>
                      </div>
                      <Link className="ghost-button compact" to={`/app/processes/${process.id}`}>
                        Open process
                      </Link>
                    </header>
                    <section className="next-stage-panel">
                      <span>Next stage</span>
                      <strong>{nextStage ? nextStage.name : "No pending stage"}</strong>
                      <p>{nextStage ? formatDate(nextStage.scheduledAt) : "This process has no pending interview step."}</p>
                    </section>
                    <div className="prep-notes">
                      {lessonStages.map((stage) => (
                        <section className="note-block" key={stage.id}>
                          <h3>
                            {stage.name} - {stageStatusLabels[stage.status]}
                          </h3>
                          {stage.feedbackNotes.trim() ? <p><strong>Feedback:</strong> {stage.feedbackNotes}</p> : null}
                          {stage.lessonsLearned.trim() ? <p><strong>Lesson:</strong> {stage.lessonsLearned}</p> : null}
                          {stage.noteTags.length > 0 ? <p><strong>Tags:</strong> {stage.noteTags.join(", ")}</p> : null}
                        </section>
                      ))}
                      {lessonStages.length === 0 ? <div className="empty-state small">No notes captured for this company yet.</div> : null}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">No prep recap data yet. Add stage notes or schedule upcoming stages.</div>
            )}
          </div>
        ) : null}
      </section>
    </main>
  );
}
