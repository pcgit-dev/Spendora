import { useQuery } from "@tanstack/react-query";

import {
  X,
  Clock,
  CheckCircle,
  XCircle,
  Circle,
  Loader2,
  History,
  ClipboardCheck,
} from "lucide-react";

import { useAuth } from "../../auth/useAuth";

import { getRequestDetails, getRequestHistory } from "../../api/spendApi";

import { getApiErrorMessage } from "../../api/client";

interface RequestDetailsProps {
  requestId: string;
  onClose: () => void;
}

const statusStyles: Record<string, string> = {
  PENDING_APPROVAL: "bg-amber-100 text-amber-700",

  PENDING: "bg-amber-100 text-amber-700",

  APPROVED: "bg-green-100 text-green-700",

  REJECTED: "bg-red-100 text-red-700",

  WAITING: "bg-slate-100 text-slate-600",

  CANCELLED: "bg-slate-100 text-slate-600",

  DRAFT: "bg-blue-100 text-blue-700",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAmount(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>

      <p
        className="mt-1 break-words
        text-sm font-medium text-slate-900"
      >
        {value || "—"}
      </p>
    </div>
  );
}

export default function RequestDetails({
  requestId,
  onClose,
}: RequestDetailsProps) {
  const { user } = useAuth();

  // Load request information.

  const {
    data: request,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["requests", user?.id, "detail", requestId],

    queryFn: ({ signal }) => getRequestDetails(requestId, signal),

    enabled: !!user && !!requestId,
  });

  // Load audit history.

  const historyQuery = useQuery({
    queryKey: ["requests", user?.id, "history", requestId],

    queryFn: ({ signal }) => getRequestHistory(requestId, signal),

    enabled: !!user && !!requestId,
  });

  return (
    <section
      className="min-w-0 space-y-6
      rounded-xl border border-slate-200
      bg-white p-5 shadow-sm md:p-6"
    >
      {/* Details header */}

      <div
        className="flex items-start
        justify-between gap-4"
      >
        <div>
          <h2
            className="text-xl font-bold
            text-slate-900"
          >
            Request Details
          </h2>

          <p
            className="mt-1 break-all
            text-xs text-slate-500"
          >
            {requestId}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close request details"
          className="rounded-lg p-2
            text-slate-500 hover:bg-slate-100"
        >
          <X size={21} />
        </button>
      </div>

      {/* Loading */}

      {isPending && (
        <div
          className="flex items-center
          justify-center gap-3 p-10
          text-slate-500"
        >
          <Loader2 className="animate-spin" />
          Loading request details...
        </div>
      )}

      {/* Error */}

      {isError && (
        <div
          className="rounded-lg bg-red-50
          p-4 text-sm text-red-700"
        >
          <p>{getApiErrorMessage(error)}</p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 font-medium underline"
          >
            Try Again
          </button>
        </div>
      )}

      {request && !isError && (
        <>
          {/* Request title and amount */}

          <div
            className="rounded-xl
            bg-slate-50 p-5"
          >
            <div
              className="flex flex-wrap
              items-center justify-between gap-3"
            >
              <h3
                className="break-words
                text-lg font-semibold"
              >
                {request.title}
              </h3>

              <span
                className={`rounded-full px-3 py-1
                  text-xs font-semibold
                  ${
                    statusStyles[request.status] ??
                    "bg-slate-100 text-slate-600"
                  }`}
              >
                {request.status.replaceAll("_", " ")}
              </span>
            </div>

            <p
              className="mt-4 text-3xl font-bold
              text-slate-900"
            >
              {formatAmount(request.amount, request.currency_code)}
            </p>

            <p
              className="mt-1 text-sm
              text-slate-500"
            >
              USD equivalent: {formatAmount(request.amount_usd, "USD")}
            </p>
          </div>

          {/* Request information */}

          <div
            className="grid gap-5
            sm:grid-cols-2 lg:grid-cols-3"
          >
            <DetailField label="Requested By" value={request.requester_name} />

            <DetailField label="Department" value={request.department} />

            <DetailField
              label="Request Version"
              value={String(request.version)}
            />

            <DetailField label="Category" value={request.category_name} />

            <DetailField label="Supplier" value={request.supplier} />

            <DetailField label="Project" value={request.project_name} />

            <DetailField label="Business Trip" value={request.trip_name} />

            <DetailField
              label="Submitted On"
              value={formatDate(request.created_at)}
            />

            <DetailField
              label="Last Updated"
              value={formatDate(request.updated_at)}
            />
          </div>

          {/* Justification */}

          <div
            className="border-t
            border-slate-200 pt-5"
          >
            <h3 className="mb-3 font-semibold">Business Justification</h3>

            <p
              className="whitespace-pre-wrap
              break-words text-sm text-slate-600"
            >
              {request.justification}
            </p>
          </div>

          {/* Quotation details */}

          <div
            className="grid gap-4
            rounded-lg bg-slate-50 p-4
            sm:grid-cols-2"
          >
            <DetailField
              label="Quotation Filename (reference only)"
              value={request.quote_name}
            />

            <DetailField
              label="Reason for No Quotation"
              value={request.no_quote_reason}
            />
          </div>

          {/* Approval workflow */}

          <div
            className="border-t
            border-slate-200 pt-5"
          >
            <div
              className="mb-5 flex
              items-center gap-2"
            >
              <ClipboardCheck size={21} className="text-blue-600" />

              <h3 className="font-semibold">Approval Workflow</h3>
            </div>

            {request.approval_tasks.length === 0 && (
              <p className="text-sm text-slate-500">
                No approval tasks available.
              </p>
            )}

            <div className="space-y-3">
              {[...request.approval_tasks]
                .sort((a, b) => a.sequence - b.sequence)
                .map((task) => {
                  const StatusIcon =
                    task.status === "APPROVED"
                      ? CheckCircle
                      : task.status === "REJECTED"
                        ? XCircle
                        : task.status === "PENDING"
                          ? Clock
                          : Circle;

                  const iconColor =
                    task.status === "APPROVED"
                      ? "text-green-600"
                      : task.status === "REJECTED"
                        ? "text-red-600"
                        : task.status === "PENDING"
                          ? "text-amber-600"
                          : "text-slate-400";

                  return (
                    <div
                      key={task.id}
                      className="rounded-lg border
                        border-slate-200 p-4"
                    >
                      <div
                        className="flex
                        flex-wrap items-center gap-3"
                      >
                        <StatusIcon size={27} className={iconColor} />

                        <div className="min-w-0 flex-1">
                          <p
                            className="text-xs
                            text-slate-500"
                          >
                            Level {task.sequence}
                          </p>

                          <p className="font-medium">{task.approver_name}</p>

                          <p
                            className="text-xs
                            text-slate-500"
                          >
                            {task.approval_role.replaceAll("_", " ")}
                          </p>
                        </div>

                        <span
                          className={`rounded-full
                            px-3 py-1 text-xs font-medium
                            ${
                              statusStyles[task.status] ??
                              "bg-slate-100 text-slate-600"
                            }`}
                        >
                          {task.status}
                        </span>
                      </div>

                      {task.decided_at && (
                        <p
                          className="mt-3
                          text-xs text-slate-500"
                        >
                          Decision recorded: {formatDate(task.decided_at)}
                        </p>
                      )}

                      {task.reason && (
                        <div
                          className="mt-3
                          rounded-md bg-slate-50 p-3
                          text-sm text-slate-700"
                        >
                          <p className="font-medium">Decision Comments</p>

                          <p
                            className="mt-1
                            whitespace-pre-wrap
                            break-words"
                          >
                            {task.reason}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Audit history */}

          <div
            className="border-t
            border-slate-200 pt-5"
          >
            <div
              className="mb-5 flex
              items-center gap-2"
            >
              <History size={21} className="text-blue-600" />

              <h3 className="font-semibold">Audit History</h3>
            </div>

            {historyQuery.isPending && (
              <p className="text-sm text-slate-500">Loading audit history...</p>
            )}

            {historyQuery.isError && (
              <div className="text-sm text-red-600">
                <p>{getApiErrorMessage(historyQuery.error)}</p>

                <button
                  type="button"
                  onClick={() => historyQuery.refetch()}
                  className="mt-2 underline"
                >
                  Retry
                </button>
              </div>
            )}

            {historyQuery.data?.length === 0 && (
              <p className="text-sm text-slate-500">
                No audit events available.
              </p>
            )}

            {!historyQuery.isError && (
              <div className="space-y-5">
                {historyQuery.data?.map((event) => {
                  const actorName =
                    event.actor_id === request.requester_id
                      ? request.requester_name
                      : (request.approval_tasks.find(
                          (task) => task.approver_id === event.actor_id,
                        )?.approver_name ?? event.actor_id);

                  const reason = event.event_details.reason;

                  return (
                    <div
                      key={event.id}
                      className="relative border-l-2
                        border-blue-200 pl-5 pb-2"
                    >
                      <div
                        className="absolute
                        -left-[5px] top-1.5 h-2 w-2
                        rounded-full bg-blue-600"
                      />

                      <p className="text-sm font-semibold">
                        {event.action.replaceAll("_", " ")}
                      </p>

                      <p
                        className="mt-1 text-sm
                        text-slate-600"
                      >
                        {actorName} · Version {event.request_version}
                      </p>

                      <p
                        className="mt-1 text-xs
                        text-slate-500"
                      >
                        {formatDate(event.created_at)}
                      </p>

                      {typeof reason === "string" && reason && (
                        <p
                          className="mt-2
                            break-words text-sm
                            text-slate-600"
                        >
                          {reason}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
