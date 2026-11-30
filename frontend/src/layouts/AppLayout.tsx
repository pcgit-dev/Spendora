import { Outlet } from "react-router";

import Sidebar from "./Sidebar";
import Header from "./Header";

import { useAuth } from "../auth/useAuth";
import type { DemoUser } from "../config/demoUsers";

export default function AppLayout() {
  const { user: authenticatedUser, logout } = useAuth();

  if (!authenticatedUser) {
    return null;
  }

  const roleLabels = {
    EMPLOYEE: "Employee",
    MANAGER: "Line Manager",
    APPROVER: "Approval Authority",
    FINANCE: "Finance",
  };

  // Map authenticated user to existing DemoUser interface.

  const user: DemoUser = {
    id: authenticatedUser.id,

    name: authenticatedUser.name,

    role: authenticatedUser.role,

    department: authenticatedUser.department,

    initials: authenticatedUser.name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),

    roleLabel: roleLabels[authenticatedUser.role],
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar Navigation */}

      <Sidebar />

      {/* Main Application Area */}

      <div className="flex flex-1 min-w-0 flex-col">
        {/* Application Header */}

        <Header user={user} onLogout={logout} />

        {/* Page Content */}

        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet context={user} />
        </main>
      </div>
    </div>
  );
}
