import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";

import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  ClipboardCheck,
  Wallet,
  Loader2,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { useAuth } from "../../auth/useAuth";

import { api, getApiErrorMessage } from "../../api/client";

// ---------------------------------------
// Backend Response Interface
// ---------------------------------------

interface DashboardRequest {
  id: string;
  title: string;
  status: string;
  amount: string;
  amount_usd: string;
  currency_code: string;
  created_at: string;
}

// ---------------------------------------
// Retrieve Spend Requests
// ---------------------------------------

async function getDashboardRequests(
  signal?: AbortSignal,
): Promise<DashboardRequest[]> {
  const requests: DashboardRequest[] = [];

  const limit = 100;
  let offset = 0;

  while (true) {
    const response = await api.get<DashboardRequest[]>("/requests", {
      params: {
        offset,
        limit,
      },
      signal,
    });

    requests.push(...response.data);

    if (response.data.length < limit) {
      break;
    }

    offset += limit;
  }

  return requests;
}

// ---------------------------------------
// Currency Formatter
// ---------------------------------------

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

// ---------------------------------------
// Prepare Monthly Chart Data
// ---------------------------------------

function getMonthlyData(requests: DashboardRequest[]) {
  const today = new Date();

  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5 + index, 1),
    );

    const amount = requests
      .filter((request) => {
        const createdAt = new Date(request.created_at);

        return (
          request.status === "APPROVED" &&
          createdAt.getUTCMonth() === date.getUTCMonth() &&
          createdAt.getUTCFullYear() === date.getUTCFullYear()
        );
      })
      .reduce((total, request) => total + Number(request.amount_usd), 0);

    return {
      month: date.toLocaleString("en-US", {
        month: "short",
        timeZone: "UTC",
      }),
      amount,
    };
  });
}

// ---------------------------------------
// Dashboard Component
// ---------------------------------------

export default function DashboardPage() {
  const { user } = useAuth();

  const {
    data: requests = [],
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["dashboard", "my-requests", user?.id],

    queryFn: ({ signal }) => getDashboardRequests(signal),

    enabled: !!user,
  });

  if (!user) {
    return null;
  }

  const firstName = user.name.trim().split(/\s+/)[0];

  const dashboardDescriptions = {
    EMPLOYEE: "Here is your spending and request overview.",

    MANAGER: "Manage your spend requests and review pending approvals.",

    APPROVER: "Review expenditure requests requiring your approval.",

    FINANCE: "Access approved expenditure, invoices and payment records.",
  };

  // ---------------------------------------
  // Calculate Dashboard Metrics
  // ---------------------------------------

  const totalRequests = requests.length;

  const pendingRequests = requests.filter(
    (request) => request.status === "PENDING_APPROVAL",
  ).length;

  const approvedSpend = requests
    .filter((request) => request.status === "APPROVED")
    .reduce((total, request) => total + Number(request.amount_usd), 0);

  const rejectedRequests = requests.filter(
    (request) => request.status === "REJECTED",
  ).length;

  const monthlyData = getMonthlyData(requests);

  const canCreateRequest = user.role === "EMPLOYEE" || user.role === "MANAGER";

  const canApprove = user.role === "MANAGER" || user.role === "APPROVER";

  const metrics = [
    {
      title: "My Requests",
      value: totalRequests.toString(),
      icon: FileText,
      iconColor: "text-blue-600",
      iconBackground: "bg-blue-50",
    },

    {
      title: "Pending Approval",
      value: pendingRequests.toString(),
      icon: Clock,
      iconColor: "text-amber-600",
      iconBackground: "bg-amber-50",
    },

    {
      title: "Approved Spend",
      value: formatCurrency(approvedSpend),
      icon: CheckCircle,
      iconColor: "text-green-600",
      iconBackground: "bg-green-50",
    },

    {
      title: "Rejected Requests",
      value: rejectedRequests.toString(),
      icon: XCircle,
      iconColor: "text-red-600",
      iconBackground: "bg-red-50",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      {/* Dashboard Header */}

      <div
        className="flex flex-wrap items-center
        justify-between gap-4"
      >
        <div>
          <h1
            className="text-2xl font-bold
            text-slate-900"
          >
            Welcome, {firstName}
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {dashboardDescriptions[user.role]}
          </p>
        </div>

        {/* Role-Based Action Buttons */}

        <div className="flex flex-wrap gap-2">
          {canCreateRequest && (
            <Link
              to="/requests/new"
              className="inline-flex items-center
                gap-2 rounded-lg bg-blue-600
                px-4 py-2.5 text-sm font-medium
                text-white hover:bg-blue-700"
            >
              <Plus size={17} />
              New Request
            </Link>
          )}

          {canApprove && (
            <Link
              to="/approvals"
              className="inline-flex items-center
                gap-2 rounded-lg border
                border-slate-300 bg-white px-4 py-2.5
                text-sm font-medium text-slate-700
                hover:bg-slate-100"
            >
              <ClipboardCheck size={17} />
              View Approvals
            </Link>
          )}

          {user.role === "FINANCE" && (
            <Link
              to="/finance"
              className="inline-flex items-center
                gap-2 rounded-lg bg-blue-600
                px-4 py-2.5 text-sm font-medium
                text-white hover:bg-blue-700"
            >
              <Wallet size={17} />
              Finance Workspace
            </Link>
          )}
        </div>
      </div>

      {/* Loading State */}

      {isPending && (
        <Card>
          <CardContent
            className="flex items-center
            justify-center gap-3 p-12 text-slate-500"
          >
            <Loader2 className="animate-spin" size={22} />
            Loading dashboard...
          </CardContent>
        </Card>
      )}

      {/* Error State */}

      {isError && (
        <div
          role="alert"
          className="rounded-lg border
            border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm text-red-700">{getApiErrorMessage(error)}</p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-md
              bg-red-600 px-3 py-2
              text-sm text-white"
          >
            Try Again
          </button>
        </div>
      )}

      {!isPending && !isError && (
        <>
          {/* Metrics Heading */}

          <div>
            <h2
              className="text-sm font-semibold
              text-slate-700"
            >
              My Spending Overview
            </h2>

            <p className="text-xs text-slate-500">
              Your submitted expenditure requests. Amounts shown in USD
              equivalent.
            </p>
          </div>

          {/* Dashboard Metrics */}

          <div
            className="grid grid-cols-1 gap-4
            sm:grid-cols-2 xl:grid-cols-4"
          >
            {metrics.map((metric) => (
              <Card key={metric.title} className="border-slate-200 shadow-sm">
                <CardContent
                  className="flex
                  items-center justify-between p-6"
                >
                  <div className="min-w-0">
                    <p
                      className="text-sm
                      text-slate-500"
                    >
                      {metric.title}
                    </p>

                    <p
                      className="mt-2 text-2xl
                      font-bold text-slate-900"
                    >
                      {metric.value}
                    </p>
                  </div>

                  <div
                    className={`flex h-12 w-12
                      shrink-0 items-center
                      justify-center rounded-xl
                      ${metric.iconBackground}`}
                  >
                    <metric.icon size={23} className={metric.iconColor} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Monthly Expenditure Chart */}

          <Card
            className="min-w-0 border-slate-200
            shadow-sm"
          >
            <CardHeader>
              <CardTitle
                className="text-lg
                font-semibold text-slate-900"
              >
                Monthly Approved Expenditure
              </CardTitle>

              <p className="text-sm text-slate-500">
                Your approved requests by submission month over the last six
                months.
              </p>
            </CardHeader>

            <CardContent>
              {approvedSpend === 0 ? (
                <div
                  className="flex h-[300px]
                  flex-col items-center justify-center
                  gap-3 text-slate-500"
                >
                  <Wallet size={38} className="text-slate-300" />

                  <p className="text-sm">No approved expenditure yet.</p>
                </div>
              ) : (
                <div
                  className="h-[320px] w-full
                  min-w-0"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />

                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => `$${value / 1000}k`}
                        axisLine={false}
                        tickLine={false}
                      />

                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        cursor={{
                          fill: "#f1f5f9",
                        }}
                      />

                      <Bar
                        dataKey="amount"
                        name="Approved Spend"
                        fill="#2563EB"
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
