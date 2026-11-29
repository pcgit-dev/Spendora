import { useState } from "react";

import { Link } from "react-router";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Plus, Search, FileText, Eye, Loader2, RefreshCw } from "lucide-react";

import { useAuth } from "../../auth/useAuth";

import { getAllMyRequests } from "../../api/spendApi";

import { getApiErrorMessage } from "../../api/client";

import RequestDetails from "./RequestDetails";

// ---------------------------------------
// Status styling
// ---------------------------------------

const statusStyles: Record<string, string> = {
  PENDING_APPROVAL: "bg-amber-100 text-amber-700",

  APPROVED: "bg-green-100 text-green-700",

  REJECTED: "bg-red-100 text-red-700",

  CANCELLED: "bg-slate-100 text-slate-600",

  DRAFT: "bg-blue-100 text-blue-700",
};

function formatAmount(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ---------------------------------------
// My Requests Component
// ---------------------------------------

export default function RequestsPage() {
  const { user } = useAuth();

  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );

  // ---------------------------------------
  // Retrieve requests from backend
  // ---------------------------------------

  const {
    data: requests = [],
    isPending,
    isError,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["requests", user?.id, "list"],

    queryFn: ({ signal }) => getAllMyRequests(signal),

    enabled: !!user,
  });

  if (!user) {
    return null;
  }

  const canCreateRequest = user.role === "EMPLOYEE" || user.role === "MANAGER";

  // ---------------------------------------
  // Filter requests
  // ---------------------------------------

  const searchTerm = search.trim().toLowerCase();

  const filteredRequests = requests.filter((request) => {
    const matchesSearch = [
      request.id,
      request.title,
      request.supplier,
      request.category_name,
      request.currency_code,
    ].some((value) => value.toLowerCase().includes(searchTerm));

    const matchesStatus =
      statusFilter === "ALL" || request.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // ---------------------------------------
  // Calculate summary counts
  // ---------------------------------------

  const pendingCount = requests.filter(
    (request) => request.status === "PENDING_APPROVAL",
  ).length;

  const approvedCount = requests.filter(
    (request) => request.status === "APPROVED",
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "REJECTED",
  ).length;

  const summaryCards = [
    {
      label: "Total Requests",
      value: requests.length,
      color: "text-slate-900",
    },

    {
      label: "Pending Approval",
      value: pendingCount,
      color: "text-amber-600",
    },

    {
      label: "Approved",
      value: approvedCount,
      color: "text-green-600",
    },

    {
      label: "Rejected",
      value: rejectedCount,
      color: "text-red-600",
    },
  ];

  function refreshRequests() {
    void queryClient.invalidateQueries({
      queryKey: ["requests", user?.id],
    });
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Page heading */}

      <div
        className="flex flex-wrap
        items-center justify-between gap-4"
      >
        <div>
          <h1
            className="text-2xl font-bold
            text-slate-900"
          >
            My Requests
          </h1>

          <p
            className="mt-1 text-sm
            text-slate-500"
          >
            Track your expenditure requests and approval progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshRequests}
            disabled={isFetching}
            className="inline-flex items-center
              gap-2 rounded-lg border
              border-slate-300 bg-white px-4 py-2.5
              text-sm text-slate-700
              hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
            Refresh
          </button>

          {canCreateRequest && (
            <Link
              to="/requests/new"
              className="inline-flex items-center
                gap-2 rounded-lg bg-blue-600
                px-4 py-2.5 text-sm font-medium
                text-white hover:bg-blue-700"
            >
              <Plus size={18} />
              New Request
            </Link>
          )}
        </div>
      </div>

      {/* Loading state */}

      {isPending && (
        <div
          className="flex items-center
          justify-center gap-3 rounded-xl
          border border-slate-200 bg-white
          p-12 text-slate-500"
        >
          <Loader2 className="animate-spin" />
          Loading requests...
        </div>
      )}

      {/* Error state */}

      {isError && (
        <div
          role="alert"
          className="rounded-lg border
            border-red-200 bg-red-50 p-4
            text-sm text-red-700"
        >
          <p>{getApiErrorMessage(error)}</p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-md
              bg-red-600 px-4 py-2 text-white"
          >
            Try Again
          </button>
        </div>
      )}

      {!isPending && !isError && (
        <>
          {/* Summary cards */}

          <div
            className="grid gap-4
            sm:grid-cols-2 xl:grid-cols-4"
          >
            {summaryCards.map((card) => (
              <div
                key={card.label}
                className="rounded-xl border
                  border-slate-200 bg-white
                  p-5 shadow-sm"
              >
                <p
                  className="text-sm
                  text-slate-500"
                >
                  {card.label}
                </p>

                <p
                  className={`mt-2 text-2xl
                    font-bold ${card.color}`}
                >
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          {/* Selected request details */}

          {selectedRequestId && (
            <RequestDetails
              key={selectedRequestId}
              requestId={selectedRequestId}
              onClose={() => setSelectedRequestId(null)}
            />
          )}

          {/* Requests table */}

          <div
            className="min-w-0 rounded-xl
            border border-slate-200 bg-white
            shadow-sm"
          >
            {/* Search and status filters */}

            <div
              className="flex flex-wrap
              items-center gap-3 border-b
              border-slate-200 p-4"
            >
              <div
                className="relative
                min-w-[180px] flex-1"
              >
                <Search
                  size={18}
                  className="absolute left-3 top-3
                    text-slate-400"
                />

                <input
                  type="search"
                  aria-label="Search requests"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title, supplier or category..."
                  className="w-full rounded-lg
                    border border-slate-300 py-2.5
                    pl-10 pr-3 text-sm outline-none
                    focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                aria-label="Filter request status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border
                  border-slate-300 bg-white
                  px-3 py-2.5 text-sm"
              >
                <option value="ALL">All Statuses</option>

                <option value="PENDING_APPROVAL">Pending Approval</option>

                <option value="APPROVED">Approved</option>

                <option value="REJECTED">Rejected</option>

                <option value="DRAFT">Draft</option>

                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            {/* Empty state */}

            {filteredRequests.length === 0 ? (
              <div
                className="flex flex-col
                items-center justify-center
                gap-3 p-12 text-center"
              >
                <FileText size={44} className="text-slate-300" />

                <h3
                  className="font-semibold
                  text-slate-700"
                >
                  {requests.length === 0
                    ? "No expenditure requests yet"
                    : "No matching requests"}
                </h3>

                <p
                  className="text-sm
                  text-slate-500"
                >
                  {requests.length === 0
                    ? "Your submitted requests will appear here."
                    : "Try changing your search or status filter."}
                </p>

                {requests.length === 0 && canCreateRequest && (
                  <Link
                    to="/requests/new"
                    className="mt-2 rounded-lg
                        bg-blue-600 px-4 py-2
                        text-sm text-white"
                  >
                    Create First Request
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table
                  className="w-full
                  min-w-[850px] text-left text-sm"
                >
                  <thead
                    className="bg-slate-50
                    text-xs uppercase
                    text-slate-500"
                  >
                    <tr>
                      <th className="px-5 py-4">Request</th>

                      <th className="px-5 py-4">Category</th>

                      <th className="px-5 py-4">Amount</th>

                      <th className="px-5 py-4">Submitted</th>

                      <th className="px-5 py-4">Status</th>

                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody
                    className="divide-y
                    divide-slate-200"
                  >
                    {filteredRequests.map((request) => (
                      <tr
                        key={request.id}
                        className={
                          selectedRequestId === request.id
                            ? "bg-blue-50"
                            : "hover:bg-slate-50"
                        }
                      >
                        {/* Request title */}

                        <td className="px-5 py-4">
                          <p
                            className="font-medium
                            text-slate-900"
                          >
                            {request.title}
                          </p>

                          <p
                            className="mt-1 text-xs
                            text-slate-500"
                          >
                            {request.supplier || "No supplier specified"}
                          </p>
                        </td>

                        {/* Category */}

                        <td
                          className="px-5 py-4
                          text-slate-600"
                        >
                          {request.category_name}
                        </td>

                        {/* Amount */}

                        <td
                          className="whitespace-nowrap
                          px-5 py-4 font-semibold"
                        >
                          {formatAmount(request.amount, request.currency_code)}

                          <p
                            className="mt-1 text-xs
                            font-normal text-slate-500"
                          >
                            {request.currency_code}
                          </p>
                        </td>

                        {/* Created date */}

                        <td
                          className="whitespace-nowrap
                          px-5 py-4 text-slate-600"
                        >
                          {formatDate(request.created_at)}
                        </td>

                        {/* Request status */}

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex
                              whitespace-nowrap rounded-full
                              px-3 py-1 text-xs font-semibold
                              ${
                                statusStyles[request.status] ??
                                "bg-slate-100 text-slate-600"
                              }`}
                          >
                            {request.status.replaceAll("_", " ")}
                          </span>
                        </td>

                        {/* View details action */}

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedRequestId(request.id)}
                            className="inline-flex
                              items-center gap-2
                              rounded-md px-3 py-2
                              text-sm font-medium
                              text-blue-600
                              hover:bg-blue-50"
                          >
                            <Eye size={16} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Table footer */}

            <div
              className="border-t
              border-slate-200 px-5 py-4
              text-xs text-slate-500"
            >
              Showing {filteredRequests.length} of {requests.length} requests
            </div>
          </div>
        </>
      )}
    </div>
  );
}
