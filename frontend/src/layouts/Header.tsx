import { Bell, LogOut } from "lucide-react";

import type { DemoUser } from "../config/demoUsers";

interface HeaderProps {
  user: DemoUser;
  onLogout: () => void;
}

export default function Header({ user, onLogout }: HeaderProps) {
  return (
    <header
      className="flex items-center
      justify-between bg-white border-b
      border-slate-200 px-6 py-4"
    >
      {/* Welcome Section */}

      <div>
        <h1
          className="text-xl font-semibold
          text-slate-900"
        >
          Welcome back, {user.name.split(" ")[0]}
        </h1>

        <p className="text-sm text-slate-500">Corporate Spend Management</p>
      </div>

      {/* Right Header Section */}

      <div className="flex items-center gap-5">
        {/* Notification Icon */}

        <div className="p-2 text-slate-500">
          <Bell size={21} />
        </div>

        <div className="h-9 w-px bg-slate-200" />

        {/* User Profile */}

        <div className="flex items-center gap-3">
          <div
            className="flex items-center
            justify-center h-10 w-10
            rounded-full bg-blue-100
            text-blue-700 font-semibold"
          >
            {user.initials}
          </div>

          <div className="hidden sm:block">
            <p
              className="text-sm font-semibold
              text-slate-800"
            >
              {user.name}
            </p>

            <p className="text-xs text-slate-500">{user.roleLabel}</p>
          </div>
        </div>

        <div className="h-9 w-px bg-slate-200" />

        {/* Logout Button */}

        <button
          type="button"
          onClick={onLogout}
          title="Logout"
          className="flex items-center gap-2
            rounded-lg px-3 py-2 text-sm
            font-medium text-slate-600
            hover:bg-red-50 hover:text-red-600
            transition-colors"
        >
          <LogOut size={18} />

          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
