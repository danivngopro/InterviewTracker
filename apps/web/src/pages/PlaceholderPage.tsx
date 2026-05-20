export function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className="workspace single-column">
      <section className="pipeline-panel">
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            <p>This route is reserved for the next production slice.</p>
          </div>
        </header>
        <div className="empty-state">Pipeline is the primary V1 workflow. This section can be expanded without changing the app shell.</div>
      </section>
    </main>
  );
}
