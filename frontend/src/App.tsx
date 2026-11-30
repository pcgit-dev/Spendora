import { Routes, Route, Navigate, Link } from "react-router";

import type { ReactNode } from "react";

import AppLayout from "@/layouts/AppLayout";

import DashboardPage from "@/features/dashboard/DashboardPage";
import CreateRequestPage from "@/features/requests/CreateRequestPage";
import RequestsPage from "@/features/requests/RequestsPage";
import ApprovalsPage from "@/features/approvals/ApprovalsPage";
import FinancePreviewPage from "@/features/finance/FinancePreviewPage";

import { Card, CardContent } from "@/components/ui/card";

import LoginPage from "./features/auth/LoginPage";

import ProtectedRoute from "./auth/ProtectedRoute";

import { useAuth } from "./auth/useAuth";

import type { UserRole } from "./auth/types";

// ---------------------------------------
// Placeholder Page
// ---------------------------------------

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>

      <Card>
        <CardContent className="p-10 text-center">
          <h2 className="text-lg font-semibold">{title} Module</h2>

          <p className="mt-2 text-sm text-slate-500">
            This module will be implemented in an upcoming step.
          </p>

          <Link
            to="/dashboard"
            className="mt-4 inline-block text-sm text-blue-600"
          >
            Back to Dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------------------------------------
// Role-Based Route Protection
// ---------------------------------------

function RoleGuard({
  children,
  allowedRoles,
}: {
  children: ReactNode;
  allowedRoles: UserRole[];
}) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ---------------------------------------
// Application Routes
// ---------------------------------------

export default function App() {
  return (
    <Routes>
      {/* PUBLIC ROUTE - Outside ProtectedRoute */}

      <Route path="/login" element={<LoginPage />} />

      {/* PROTECTED APPLICATION ROUTES */}

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {/* Default Route */}

        <Route index element={<Navigate to="/dashboard" replace />} />

        {/* Dashboard */}

        <Route path="dashboard" element={<DashboardPage />} />

        {/* My Requests */}

        <Route path="requests" element={<RequestsPage />} />

        {/* Create Spend Request */}

        <Route
          path="requests/new"
          element={
            <RoleGuard allowedRoles={["EMPLOYEE", "MANAGER"]}>
              <CreateRequestPage />
            </RoleGuard>
          }
        />

        {/* Approvals */}

        <Route
          path="approvals"
          element={
            <RoleGuard allowedRoles={["MANAGER", "APPROVER"]}>
              <ApprovalsPage />
            </RoleGuard>
          }
        />

        {/* Finance */}

        <Route
          path="finance"
          element={
            <RoleGuard allowedRoles={["FINANCE"]}>
              <FinancePreviewPage />
            </RoleGuard>
          }
        />

        {/* Upcoming Modules */}

        <Route path="reports" element={<PlaceholderPage title="Reports" />} />

        <Route
          path="delegations"
          element={<PlaceholderPage title="Delegation" />}
        />

        <Route
          path="audit"
          element={<PlaceholderPage title="Audit History" />}
        />

        <Route path="settings" element={<PlaceholderPage title="Settings" />} />

        {/* Page Not Found */}

        <Route path="*" element={<PlaceholderPage title="Page Not Found" />} />
      </Route>
    </Routes>
  );
}
