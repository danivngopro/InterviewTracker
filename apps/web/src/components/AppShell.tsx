import { BarChart3, BriefcaseBusiness, Building2, CalendarDays, ClipboardList, LogOut, Settings } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useAppSettings } from "../settings/useAppSettings";
import { BrandMark } from "./BrandMark";

export function AppShell() {
  const { user, logout } = useAuth();
  const { settings } = useAppSettings();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className={`app-shell theme-${settings.theme} density-${settings.density}`}>
      <aside className="sidebar">
        <div className="brand">
          <BrandMark />
          <div>
            <strong>StageFlow</strong>
            <span>{user?.email}</span>
          </div>
        </div>
        <nav className="nav-list" aria-label="Primary">
          <NavLink to="/app/pipeline">
            <BriefcaseBusiness size={18} /> Pipeline
          </NavLink>
          <NavLink to="/app/companies">
            <Building2 size={18} /> Companies
          </NavLink>
          <NavLink to="/app/calendar">
            <CalendarDays size={18} /> Calendar
          </NavLink>
          <NavLink to="/app/insights">
            <BarChart3 size={18} /> Insights
          </NavLink>
          <NavLink to="/app/prep">
            <ClipboardList size={18} /> Prep
          </NavLink>
          <NavLink to="/app/settings">
            <Settings size={18} /> Settings
          </NavLink>
        </nav>
        <button className="ghost-button logout-button" type="button" onClick={handleLogout}>
          <LogOut size={18} /> Sign out
        </button>
      </aside>
      <Outlet />
    </div>
  );
}
