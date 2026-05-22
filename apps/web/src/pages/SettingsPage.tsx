import { FormEvent, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { useAppSettings } from "../settings/useAppSettings";
import type { UserSettings } from "../types/domain";

export function SettingsPage() {
  const { user } = useAuth();
  const { settings: savedSettings, isLoading, saveSettings } = useAppSettings();
  const [settings, setSettings] = useState<UserSettings>(savedSettings);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSettings(savedSettings);
  }, [savedSettings]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await saveSettings(settings);
    setMessage("Settings saved.");
  }

  return (
    <main className="workspace single-column">
      <section className="pipeline-panel">
        <header className="topbar">
          <div>
            <h1>Settings</h1>
            <p>Local workspace preferences and account context.</p>
          </div>
        </header>

        <div className="settings-layout">
          <form className="section-block form-grid" onSubmit={handleSubmit}>
            <div className="section-title-row">
              <div>
                <h2>Workspace preferences</h2>
                <p>These settings follow your account across local and Docker runs.</p>
              </div>
            </div>
            {isLoading ? <div className="empty-state small">Loading settings...</div> : null}
            {message ? <div className="form-alert success-alert">{message}</div> : null}
            <label>
              Theme
              <select
                value={settings.theme}
                onChange={(event) => setSettings({ ...settings, theme: event.target.value as UserSettings["theme"] })}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
            <label>
              Default currency
              <select
                value={settings.currency}
                onChange={(event) => setSettings({ ...settings, currency: event.target.value as UserSettings["currency"] })}
              >
                <option value="ILS">ILS</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </label>
            <label>
              Dashboard density
              <select
                value={settings.density}
                onChange={(event) => setSettings({ ...settings, density: event.target.value as UserSettings["density"] })}
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </label>
            <label>
              Calendar lookahead
              <select
                value={settings.calendarWindow}
                onChange={(event) => setSettings({ ...settings, calendarWindow: Number(event.target.value) as UserSettings["calendarWindow"] })}
              >
                <option value={30}>30 days</option>
                <option value={60}>60 days</option>
                <option value={90}>90 days</option>
              </select>
            </label>
            <div className="form-actions">
              <button className="primary-button compact" type="submit">
                <Save size={16} /> Save settings
              </button>
            </div>
          </form>

          <section className="section-block account-card">
            <div>
              <h2>Account</h2>
              <p>Signed in as</p>
            </div>
            <strong>{user?.email}</strong>
            <div className="settings-meta">
              <span>Auth mode</span>
              <strong>Email and password</strong>
            </div>
            <div className="settings-meta">
              <span>API route</span>
              <strong>/api</strong>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
