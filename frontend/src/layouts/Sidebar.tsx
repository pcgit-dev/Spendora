import {
  LayoutDashboard,
  FileText,
  ClipboardCheck,
  Wallet,
  PlusCircle,
} from "lucide-react";

import { NavLink } from "react-router";

import { useAuth } from "../auth/useAuth";

const navigation = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    roles: ["EMPLOYEE", "MANAGER", "APPROVER", "FINANCE"],
  },
  {
    name: "My Requests",
    path: "/requests",
    icon: FileText,
    roles: ["EMPLOYEE", "MANAGER", "APPROVER", "FINANCE"],
  },
  {
    name: "Create Request",
    path: "/requests/new",
    icon: PlusCircle,
    roles: ["EMPLOYEE", "MANAGER"],
  },
  {
    name: "Approvals",
    path: "/approvals",
    icon: ClipboardCheck,
    roles: ["MANAGER", "APPROVER"],
  },
  {
    name: "Finance",
    path: "/finance",
    icon: Wallet,
    roles: ["FINANCE"],
  },
];

export default function Sidebar() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  // Filter navigation based on authenticated user's role.

  const visibleNavigation = navigation.filter((item) =>
    item.roles.includes(user.role),
  );

  return (
    <aside
      className="flex w-full shrink-0 flex-col
                 bg-[#172554] text-white md:w-64"
    >
      {/* Application branding */}

      <div className="flex items-center gap-3 px-6 py-6">
        <Wallet className="h-8 w-8 text-blue-300" />

        <span className="text-2xl font-bold">spendora.</span>
      </div>

      {/* Workspace heading */}

      <div
        className="px-6 pb-3 text-xs font-semibold
                   tracking-wider text-slate-400"
      >
        WORKSPACE
      </div>

      {/* Role-based navigation menu */}

      <nav
        className="grid grid-cols-2 gap-1 px-3 pb-4
                   md:flex md:flex-1 md:flex-col"
      >
        {visibleNavigation.map((item) => (
          <NavLink
            key={item.path}

            to={item.path}

            end={item.path === "/requests"}

            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg
               px-4 py-3 text-sm transition-colors
               ${
                 isActive
                   ? "bg-blue-600 text-white"
                   : "text-slate-300 hover:bg-white/10"
               }`
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />

            {item.name}
          </NavLink>
        ))}
      </nav>

      {/* Application footer */}

      <div
        className="hidden border-t border-white/10
                   p-5 text-xs text-slate-400 md:block"
      >
        Spendora v0.1.0
        <br />
        Demo Environment
      </div>
    </aside>
  );
}
