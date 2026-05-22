import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthPage } from "./pages/AuthPage";
import { CalendarPage } from "./pages/CalendarPage";
import { CompaniesPage } from "./pages/CompaniesPage";
import { InsightsPage } from "./pages/InsightsPage";
import { PipelinePage } from "./pages/PipelinePage";
import { PrepRecapPage } from "./pages/PrepRecapPage";
import { SettingsPage } from "./pages/SettingsPage";
import { AppSettingsProvider } from "./settings/AppSettingsContext";

export function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/app/pipeline" replace />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/app" element={<AppSettingsProvider><AppShell /></AppSettingsProvider>}>
              <Route index element={<Navigate to="/app/pipeline" replace />} />
              <Route path="pipeline" element={<PipelinePage />} />
              <Route path="processes/:id" element={<PipelinePage />} />
              <Route path="companies" element={<CompaniesPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="insights" element={<InsightsPage />} />
              <Route path="prep" element={<PrepRecapPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
