import { useState } from "react";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import {
  ClipboardCheck,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  RefreshCw,
  Loader2,
  Search,
} from "lucide-react";

import { useAuth } from "../../auth/useAuth";

import {
  getPendingApprovals,
  getCompletedApprovals,
  submitApprovalDecision,
} from "../../api/approvalsApi";

import { getApiErrorMessage } from "../../api/client";

import RequestDetails from "../requests/RequestDetails";

import type { ApprovalDecision, ApprovalDecisionPayload } from "./apiTypes";

// ---------------------------------------
// Utility functions
// ---------------------------------------

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PENDING_APPROVAL: "bg-amber-100 text-amber-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  WAITING: "bg-slate-100 text-slate-600",
  CANCELLED: "bg-slate-100 text-slate-600",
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

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap
        rounded-full px-3 py-1 text-xs font-semibold
        ${statusStyles[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

// ---------------------------------------
// Approvals Page
// ---------------------------------------

export default function ApprovalsPage() {
  const { user } = useAuth();

  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"pending" | "completed">(
    "pending",
  );

  const [search, setSearch] = useState("");

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const [reason, setReason] = useState("");

  const [notice, setNotice] = useState("");

  const [validationError, setValidationError] = useState("");

  const canApprove = user?.role === "MANAGER" || user?.role === "APPROVER";

  // ---------------------------------------
  // Pending approval query
  // ---------------------------------------

  const pendingQuery = useQuery({
    queryKey: ["approvals", user?.id, "pending"],

    queryFn: ({ signal }) => getPendingApprovals(signal),

    enabled: !!user && canApprove,
  });

  // ---------------------------------------
  // Completed approval query
  // ---------------------------------------

  const completedQuery = useQuery({
    queryKey: ["approvals", user?.id, "completed"],

    queryFn: ({ signal }) => getCompletedApprovals(signal),

    enabled: !!user && canApprove,
  });

  // ---------------------------------------
  // Approval decision mutation
  // ---------------------------------------

  const decisionMutation = useMutation({
    mutationFn: ({
      taskId,
      payload,
    }: {
      taskId: string;
      payload: ApprovalDecisionPayload;
    }) => submitApprovalDecision(taskId, payload),

    retry: false,

    onSuccess: (result, variables) => {
      const decision = variables.payload.decision;

      setNotice(
        `Decision ${decision.toLowerCase()} recorded successfully. ` +
          `Current request status: ${result.status.replaceAll("_", " ")}.`,
      );

      setSelectedTaskId(null);
      setReason("");
      setValidationError("");
    },

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["approvals"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["requests"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["dashboard"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["finance"],
        }),
      ]);
    },
  });

  // ---------------------------------------
  // Access control
  // ---------------------------------------

  if (!user) {
    return null;
  }

  if (!canApprove) {
    return (
      <div
        className="rounded-lg border
        border-red-200 bg-red-50 p-6
        text-red-700"
      >
        You do not have permission to access the Approvals workspace.
      </div>
    );
  }

  const pending = pendingQuery.data ?? [];

  const completed = completedQuery.data ?? [];

  const activeQuery = activeTab === "pending" ? pendingQuery : completedQuery;

  const approvalItems = activeTab === "pending" ? pending : completed;

  const isBusy = decisionMutation.isPending;

  const isRefreshing = pendingQuery.isFetching || completedQuery.isFetching;

  // ---------------------------------------
  // Search and filtering
  // ---------------------------------------

  const searchTerm = search.trim().toLowerCase();

  const filteredItems = approvalItems.filter(({ request }) => {
    return [
      request.id,
      request.title,
      request.requester_name,
      request.department,
      request.category_name,
      request.supplier,
    ].some((value) => value.toLowerCase().includes(searchTerm));
  });

  const selectedItem = approvalItems.find(
    (item) => item.task.id === selectedTaskId,
  );

  // ---------------------------------------
  // Page actions
  // ---------------------------------------

  function changeTab(tab: "pending" | "completed") {
    if (isBusy) return;

    setActiveTab(tab);
    setSelectedTaskId(null);
    setSearch("");
    setReason("");
    setValidationError("");

    decisionMutation.reset();
  }

  function reviewRequest(taskId: string) {
    if (isBusy) return;

    setSelectedTaskId(taskId);
    setReason("");
    setNotice("");
    setValidationError("");

    decisionMutation.reset();
  }

  function closeDetails() {
    if (isBusy) return;

    setSelectedTaskId(null);
    setReason("");
    setValidationError("");

    decisionMutation.reset();
  }

  function refreshApprovals() {
    void queryClient.invalidateQueries({
      queryKey: ["approvals"],
    });

    void queryClient.invalidateQueries({
      queryKey: ["requests"],
    });
  }

  // ---------------------------------------
  // Approve or reject request
  // ---------------------------------------

  function handleDecision(decision: ApprovalDecision) {
    if (!selectedItem || isBusy || activeTab !== "pending") {
      return;
    }

    setValidationError("");
    setNotice("");

    decisionMutation.reset();

    if (
      selectedItem.task.status !== "PENDING" ||
      selectedItem.request.status !== "PENDING_APPROVAL"
    ) {
      setValidationError(
        "This request is no longer pending approval. Please refresh.",
      );

      return;
    }

    if (decision === "REJECTED" && !reason.trim()) {
      setValidationError("A rejection reason is mandatory.");

      return;
    }

    if (reason.trim().length > 2000) {
      setValidationError("Comments cannot exceed 2000 characters.");

      return;
    }

    const confirmed = window.confirm(
      `${decision === "APPROVED" ? "Approve" : "Reject"} ` +
        `"${selectedItem.request.title}" for ` +
        `${formatAmount(
          selectedItem.request.amount,
          selectedItem.request.currency_code,
        )}?`,
    );

    if (!confirmed) return;

    decisionMutation.mutate({
      taskId: selectedItem.task.id,

      payload: {
        decision,

        request_version: selectedItem.task.request_version,

        reason: reason.trim() || null,
      },
    });
  }

  // ---------------------------------------
  // Page layout
  // ---------------------------------------

  return (
    <div className="min-w-0 space-y-6">
      {/* Page header */}

      <div
        className="flex flex-wrap
        items-center justify-between gap-4"
      >
        <div>
          <h1
            className="text-2xl font-bold
            text-slate-900"
          >
            Approvals
          </h1>

          <p
            className="mt-1 text-sm
            text-slate-500"
          >
            Review and manage expenditure requests assigned to you.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshApprovals}
          disabled={isRefreshing || isBusy}
          className="inline-flex items-center
            gap-2 rounded-lg border
            border-slate-300 bg-white
            px-4 py-2.5 text-sm
            hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={17} className={isRefreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Summary cards */}

      <div className="grid gap-4 sm:grid-cols-2">
        <div
          className="flex items-center
          justify-between rounded-xl
          border border-slate-200
          bg-white p-6 shadow-sm"
        >
          <div>
            <p className="text-sm text-slate-500">Pending Approvals</p>

            <p
              className="mt-2 text-3xl
              font-bold text-amber-600"
            >
              {pendingQuery.isPending || pendingQuery.isError
                ? "—"
                : pending.length}
            </p>
          </div>

          <div
            className="rounded-xl
            bg-amber-50 p-3"
          >
            <Clock size={27} className="text-amber-600" />
          </div>
        </div>

        <div
          className="flex items-center
          justify-between rounded-xl
          border border-slate-200
          bg-white p-6 shadow-sm"
        >
          <div>
            <p className="text-sm text-slate-500">Completed Approvals</p>

            <p
              className="mt-2 text-3xl
              font-bold text-green-600"
            >
              {completedQuery.isPending || completedQuery.isError
                ? "—"
                : completed.length}
            </p>
          </div>

          <div
            className="rounded-xl
            bg-green-50 p-3"
          >
            <ClipboardCheck size={27} className="text-green-600" />
          </div>
        </div>
      </div>

      {/* Success notification */}

      {notice && (
        <div
          role="status"
          className="flex items-center gap-3
            rounded-lg border border-green-200
            bg-green-50 p-4 text-sm
            text-green-700"
        >
          <CheckCircle size={20} className="shrink-0" />

          {notice}
        </div>
      )}

      {/* Decision API error */}

      {decisionMutation.isError && (
        <div
          role="alert"
          className="rounded-lg border
            border-red-200 bg-red-50
            p-4 text-sm text-red-700"
        >
          <p>{getApiErrorMessage(decisionMutation.error)}</p>

          <p className="mt-2">
            Refresh the approval queue and verify the current status before
            retrying.
          </p>
        </div>
      )}

      {/* Approval tabs */}

      <div
        className="flex flex-wrap gap-2
        border-b border-slate-200 pb-3"
      >
        <button
          type="button"
          disabled={isBusy}
          onClick={() => changeTab("pending")}
          className={`rounded-lg px-4 py-2.5
            text-sm font-medium
            ${
              activeTab === "pending"
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }
            disabled:opacity-50`}
        >
          Pending Approvals
          {!pendingQuery.isPending &&
            !pendingQuery.isError &&
            ` (${pending.length})`}
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => changeTab("completed")}
          className={`rounded-lg px-4 py-2.5
            text-sm font-medium
            ${
              activeTab === "completed"
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }
            disabled:opacity-50`}
        >
          Completed Approvals
          {!completedQuery.isPending &&
            !completedQuery.isError &&
            ` (${completed.length})`}
        </button>
      </div>

      {/* Loading state */}

      {activeQuery.isPending && (
        <div
          className="flex items-center
          justify-center gap-3 rounded-xl
          border border-slate-200
          bg-white p-12 text-slate-500"
        >
          <Loader2 className="animate-spin" />
          Loading approvals...
        </div>
      )}

      {/* Queue error */}

      {activeQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border
            border-red-200 bg-red-50
            p-4 text-sm text-red-700"
        >
          <p>{getApiErrorMessage(activeQuery.error)}</p>

          <button
            type="button"
            onClick={() => activeQuery.refetch()}
            className="mt-3 font-medium underline"
          >
            Try Again
          </button>
        </div>
      )}

      {!activeQuery.isPending && !activeQuery.isError && (
        <div
          className="rounded-xl
          border border-slate-200
          bg-white shadow-sm"
        >
          {/* Search */}

          <div
            className="border-b
            border-slate-200 p-4"
          >
            <div className="relative max-w-lg">
              <Search
                size={18}
                className="absolute left-3
                  top-3 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search approval requests"
                placeholder="Search request, employee or department..."
                className="w-full rounded-lg
                  border border-slate-300
                  py-2.5 pl-10 pr-3 text-sm
                  outline-none focus:ring-2
                  focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Empty state */}

          {filteredItems.length === 0 ? (
            <div
              className="flex flex-col
              items-center justify-center
              gap-3 p-12 text-center"
            >
              <ClipboardCheck size={46} className="text-slate-300" />

              <h3
                className="font-semibold
                text-slate-700"
              >
                {approvalItems.length === 0
                  ? activeTab === "pending"
                    ? "No pending approvals"
                    : "No completed approvals"
                  : "No matching requests"}
              </h3>

              <p
                className="text-sm
                text-slate-500"
              >
                {approvalItems.length === 0
                  ? "Requests assigned to you will appear here."
                  : "Try changing your search."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table
                className="w-full
                min-w-[950px] text-left text-sm"
              >
                <thead
                  className="bg-slate-50
                  text-xs uppercase text-slate-500"
                >
                  <tr>
                    <th className="px-5 py-4">Request</th>

                    <th className="px-5 py-4">Requested By</th>

                    <th className="px-5 py-4">Amount</th>

                    <th className="px-5 py-4">Submitted</th>

                    <th className="px-5 py-4">My Decision</th>

                    <th className="px-5 py-4">Request Status</th>

                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody
                  className="divide-y
                  divide-slate-200"
                >
                  {filteredItems.map(({ task, request }) => (
                    <tr
                      key={task.id}
                      className={
                        selectedTaskId === task.id
                          ? "bg-blue-50"
                          : "hover:bg-slate-50"
                      }
                    >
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
                          {request.category_name}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium">{request.requester_name}</p>

                        <p
                          className="mt-1 text-xs
                          text-slate-500"
                        >
                          {request.department}
                        </p>
                      </td>

                      <td
                        className="whitespace-nowrap
                        px-5 py-4 font-semibold"
                      >
                        {formatAmount(request.amount, request.currency_code)}

                        <p
                          className="mt-1 text-xs
                          font-normal text-slate-500"
                        >
                          USD equivalent:{" "}
                          {formatAmount(request.amount_usd, "USD")}
                        </p>
                      </td>

                      <td
                        className="whitespace-nowrap
                        px-5 py-4 text-slate-600"
                      >
                        {formatDate(request.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={task.status} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={request.status} />
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => reviewRequest(task.id)}
                          className="inline-flex
                            items-center gap-2
                            rounded-md px-3 py-2
                            font-medium text-blue-600
                            hover:bg-blue-100
                            disabled:opacity-50"
                        >
                          <Eye size={16} />

                          {activeTab === "pending" ? "Review" : "View"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div
            className="border-t
            border-slate-200 px-5 py-4
            text-xs text-slate-500"
          >
            Showing {filteredItems.length} of {approvalItems.length} approval
            tasks
          </div>
        </div>
      )}

      {/* Request review section */}

      {selectedItem && (
        <div className="space-y-4">
          <RequestDetails
            key={selectedItem.request.id}
            requestId={selectedItem.request.id}
            onClose={closeDetails}
          />

          {/* Decision panel */}

          <section
            className="space-y-5
            rounded-xl border border-slate-200
            bg-white p-6 shadow-sm"
          >
            <div>
              <h2
                className="text-lg font-semibold
                text-slate-900"
              >
                Your Approval Decision
              </h2>

              <p
                className="mt-1 text-sm
                text-slate-500"
              >
                Approval Level {selectedItem.task.sequence}
                {" · "}
                Request Version {selectedItem.task.request_version}
              </p>
            </div>

            {activeTab === "pending" &&
            selectedItem.task.status === "PENDING" &&
            selectedItem.request.status === "PENDING_APPROVAL" ? (
              <>
                <div>
                  <label
                    htmlFor="decision-reason"
                    className="mb-2 block text-sm
                      font-medium text-slate-700"
                  >
                    Decision Comments
                  </label>

                  <textarea
                    id="decision-reason"
                    value={reason}
                    disabled={isBusy}
                    onChange={(e) => {
                      setReason(e.target.value);
                      setValidationError("");
                    }}
                    rows={4}
                    maxLength={2000}
                    placeholder="Enter approval comments or rejection reason..."
                    className="w-full rounded-lg
                      border border-slate-300 p-3
                      text-sm outline-none
                      focus:ring-2 focus:ring-blue-500
                      disabled:bg-slate-100"
                  />

                  <p
                    className="mt-2 text-xs
                    text-slate-500"
                  >
                    Comments are optional for approval and mandatory for
                    rejection.
                  </p>
                </div>

                {validationError && (
                  <div
                    role="alert"
                    className="rounded-lg
                      bg-red-50 p-3
                      text-sm text-red-700"
                  >
                    {validationError}
                  </div>
                )}

                <div
                  className="flex flex-wrap
                  justify-end gap-3"
                >
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDecision("REJECTED")}
                    className="inline-flex items-center
                      gap-2 rounded-lg border
                      border-red-600 px-5 py-2.5
                      text-sm font-medium
                      text-red-600 hover:bg-red-50
                      disabled:opacity-50"
                  >
                    <XCircle size={18} />
                    Reject Request
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDecision("APPROVED")}
                    className="inline-flex items-center
                      gap-2 rounded-lg bg-green-600
                      px-5 py-2.5 text-sm
                      font-medium text-white
                      hover:bg-green-700
                      disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <CheckCircle size={18} />
                    )}

                    {isBusy ? "Processing..." : "Approve Request"}
                  </button>
                </div>
              </>
            ) : (
              <div
                className="space-y-3
                rounded-lg bg-slate-50 p-4"
              >
                <StatusBadge status={selectedItem.task.status} />

                {selectedItem.task.decided_at && (
                  <p
                    className="text-sm
                    text-slate-500"
                  >
                    Decision recorded on{" "}
                    {new Date(selectedItem.task.decided_at).toLocaleString()}
                  </p>
                )}

                {selectedItem.task.reason && (
                  <p
                    className="whitespace-pre-wrap
                    break-words text-sm
                    text-slate-700"
                  >
                    {selectedItem.task.reason}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
