import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthPage } from "./pages/AuthPage";
import { PipelinePage } from "./pages/PipelinePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

export function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/app/pipeline" replace />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/app" element={<AppShell />}>
              <Route index element={<Navigate to="/app/pipeline" replace />} />
              <Route path="pipeline" element={<PipelinePage />} />
              <Route path="processes/:id" element={<PipelinePage />} />
              <Route path="companies" element={<PlaceholderPage title="Companies" />} />
              <Route path="calendar" element={<PlaceholderPage title="Calendar" />} />
              <Route path="insights" element={<PlaceholderPage title="Insights" />} />
              <Route path="settings" element={<PlaceholderPage title="Settings" />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
