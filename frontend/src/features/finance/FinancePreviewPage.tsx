import { useState, type FormEvent } from "react";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import {
  Wallet,
  Receipt,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Eye,
  CreditCard,
} from "lucide-react";

import { useAuth } from "../../auth/useAuth";

import { getApiErrorMessage } from "../../api/client";
import { getMasterData } from "../../api/masterDataApi";

import {
  getApprovedRequests,
  getFinanceSummary,
  getRequestInvoices,
  registerInvoice,
  getInvoicePayments,
  recordPayment,
} from "../../api/financeApi";

import RequestDetails from "../requests/RequestDetails";

import type { SpendRequestResponse } from "../requests/apiTypes";

import type {
  InvoiceResponse,
  InvoiceCreatePayload,
  PaymentCreatePayload,
} from "./apiTypes";

// =======================================
// Shared styling and utility functions
// =======================================

const cardClass = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-300 " +
  "bg-white px-3 py-2.5 text-sm outline-none " +
  "focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100";

const primaryButton =
  "inline-flex items-center justify-center gap-2 " +
  "rounded-lg bg-blue-600 px-4 py-2.5 text-sm " +
  "font-medium text-white hover:bg-blue-700 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center gap-2 rounded-lg border " +
  "border-slate-300 bg-white px-4 py-2.5 text-sm " +
  "hover:bg-slate-100 disabled:opacity-50";

function formatAmount(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function today(): string {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function validAmount(amount: string): boolean {
  return (
    /^\d+(\.\d{1,2})?$/.test(amount) &&
    Number.isFinite(Number(amount)) &&
    Number(amount) > 0 &&
    Number(amount) <= 100000000
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    MATCHED: "bg-green-100 text-green-700",
    APPROVED: "bg-green-100 text-green-700",
    PAID: "bg-green-100 text-green-700",

    EXCEPTION: "bg-red-100 text-red-700",
    BLOCKED: "bg-red-100 text-red-700",

    UNPAID: "bg-slate-100 text-slate-700",
    PARTIALLY_PAID: "bg-amber-100 text-amber-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap
        rounded-full px-3 py-1 text-xs font-semibold
        ${styles[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function ErrorMessage({ error }: { error: unknown }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200
        bg-red-50 p-4 text-sm text-red-700"
    >
      {getApiErrorMessage(error)}
    </div>
  );
}

function LoadingMessage({ message }: { message: string }) {
  return (
    <div
      className="flex items-center
      justify-center gap-3 p-8 text-slate-500"
    >
      <Loader2 className="animate-spin" size={20} />

      {message}
    </div>
  );
}

// =======================================
// Payment Panel
// =======================================

function PaymentPanel({
  invoice,
  userId,
}: {
  invoice: InvoiceResponse;
  userId: string;
}) {
  const queryClient = useQueryClient();

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(today());

  const [reference, setReference] = useState("");
  const [validationError, setValidationError] = useState("");

  const [notice, setNotice] = useState("");

  // Retrieve payment history.

  const paymentsQuery = useQuery({
    queryKey: ["finance", userId, "payments", invoice.id],

    queryFn: ({ signal }) => getInvoicePayments(invoice.id, signal),
  });

  // Record payment mutation.

  const paymentMutation = useMutation({
    mutationFn: (payload: PaymentCreatePayload) =>
      recordPayment(invoice.id, payload),

    retry: false,

    onSuccess: (result) => {
      setNotice(
        `Payment of ${formatAmount(
          result.amount,
          result.currency_code,
        )} recorded successfully.`,
      );

      setAmount("");
      setReference("");
      setValidationError("");
    },

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["finance", userId],
        }),

        queryClient.invalidateQueries({
          queryKey: ["requests", userId],
        }),
      ]);
    },
  });

  const canRecordPayment =
    invoice.status === "MATCHED" && Number(invoice.outstanding_amount) > 0;

  function handlePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canRecordPayment || paymentMutation.isPending) {
      return;
    }

    setValidationError("");
    setNotice("");
    paymentMutation.reset();

    if (!validAmount(amount)) {
      setValidationError("Enter a valid positive payment amount.");

      return;
    }

    if (Number(amount) > Number(invoice.outstanding_amount)) {
      setValidationError("Payment exceeds the outstanding invoice balance.");

      return;
    }

    if (!reference.trim()) {
      setValidationError("Payment reference is mandatory.");

      return;
    }

    if (!paymentDate) {
      setValidationError("Payment date is mandatory.");

      return;
    }

    const confirmed = window.confirm(
      `Record payment of ${formatAmount(
        amount,
        invoice.currency_code,
      )} for invoice ${invoice.invoice_number}?`,
    );

    if (!confirmed) return;

    paymentMutation.mutate({
      amount,
      payment_date: paymentDate,
      payment_reference: reference.trim(),
    });
  }

  return (
    <section className={`${cardClass} space-y-5`}>
      <div
        className="flex flex-wrap
        items-center justify-between gap-3"
      >
        <div>
          <h2 className="text-lg font-semibold">
            Invoice {invoice.invoice_number}
          </h2>

          <p className="text-sm text-slate-500">{invoice.supplier}</p>
        </div>

        <StatusBadge status={invoice.payment_status} />
      </div>

      {/* Invoice financial details */}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Invoice Amount</p>
          <p className="mt-2 text-lg font-bold">
            {formatAmount(invoice.amount, invoice.currency_code)}
          </p>
        </div>

        <div className="rounded-lg bg-green-50 p-4">
          <p className="text-xs text-slate-500">Paid Amount</p>
          <p className="mt-2 text-lg font-bold text-green-700">
            {formatAmount(invoice.paid_amount, invoice.currency_code)}
          </p>
        </div>

        <div className="rounded-lg bg-amber-50 p-4">
          <p className="text-xs text-slate-500">Payable Outstanding</p>
          <p className="mt-2 text-lg font-bold text-amber-700">
            {invoice.status === "EXCEPTION"
              ? "Blocked"
              : formatAmount(invoice.outstanding_amount, invoice.currency_code)}
          </p>
        </div>
      </div>

      {/* Exception information */}

      {invoice.status === "EXCEPTION" && (
        <div
          className="flex items-start gap-3
          rounded-lg bg-red-50 p-4 text-red-700"
        >
          <AlertTriangle className="shrink-0" size={20} />

          <div>
            <p className="font-semibold">Payment Blocked</p>

            <p className="mt-1 text-sm">{invoice.exception_reason}</p>
          </div>
        </div>
      )}

      {/* Fully paid message */}

      {invoice.payment_status === "PAID" && (
        <div
          className="flex items-center gap-2
          rounded-lg bg-green-50 p-4
          text-sm text-green-700"
        >
          <CheckCircle size={20} />
          This invoice has been fully paid.
        </div>
      )}

      {/* Payment form */}

      {canRecordPayment && (
        <form
          onSubmit={handlePayment}
          className="space-y-4 border-t
            border-slate-200 pt-5"
        >
          <h3
            className="flex items-center
            gap-2 font-semibold"
          >
            <CreditCard size={20} />
            Record Payment
          </h3>

          <fieldset
            disabled={paymentMutation.isPending}
            className="grid gap-4 md:grid-cols-3"
          >
            <label className="text-sm font-medium">
              Payment Amount ({invoice.currency_code})
              <input
                type="number"
                min="0.01"
                max={invoice.outstanding_amount}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
                placeholder="2000.00"
              />
            </label>

            <label className="text-sm font-medium">
              Payment Date
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="text-sm font-medium">
              Payment Reference
              <input
                required
                maxLength={150}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className={inputClass}
                placeholder="BANK-TRANSFER-001"
              />
            </label>
          </fieldset>

          {validationError && (
            <p role="alert" className="text-sm text-red-600">
              {validationError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={paymentMutation.isPending}
              className={primaryButton}
            >
              {paymentMutation.isPending && (
                <Loader2 size={16} className="animate-spin" />
              )}

              {paymentMutation.isPending ? "Recording..." : "Record Payment"}
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Records an existing payment only. Does not initiate a bank transfer.
          </p>
        </form>
      )}

      {paymentMutation.isError && (
        <div className="space-y-2">
          <ErrorMessage error={paymentMutation.error} />
          <p className="text-xs text-slate-500">
            Verify the payment history before retrying.
          </p>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg bg-green-50
            p-4 text-sm text-green-700"
        >
          {notice}
        </div>
      )}

      {/* Payment history */}

      <div
        className="space-y-4 border-t
        border-slate-200 pt-5"
      >
        <h3 className="font-semibold">Payment History</h3>

        {paymentsQuery.isPending && (
          <LoadingMessage message="Loading payments..." />
        )}

        {paymentsQuery.isError && (
          <div className="space-y-2">
            <ErrorMessage error={paymentsQuery.error} />
            <button
              type="button"
              onClick={() => paymentsQuery.refetch()}
              className={secondaryButton}
            >
              Retry
            </button>
          </div>
        )}

        {paymentsQuery.isSuccess && paymentsQuery.data.length === 0 && (
          <p className="text-sm text-slate-500">No payments recorded.</p>
        )}

        {paymentsQuery.isSuccess && paymentsQuery.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead
                className="bg-slate-50
                text-xs text-slate-500"
              >
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Payment Date</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Recorded By</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {paymentsQuery.data.map((payment) => (
                  <tr key={payment.id}>
                    <td className="p-3 font-medium">
                      {payment.payment_reference}
                    </td>

                    <td className="p-3">{payment.payment_date}</td>

                    <td className="whitespace-nowrap p-3">
                      {formatAmount(payment.amount, payment.currency_code)}
                    </td>

                    <td className="p-3">{payment.recorded_by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

// =======================================
// Finance Workspace
// =======================================

function FinanceWorkspace({
  request,
  userId,
}: {
  request: SpendRequestResponse;
  userId: string;
}) {
  const queryClient = useQueryClient();

  const [showDetails, setShowDetails] = useState(false);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(
    null,
  );

  const [invoiceNumber, setInvoiceNumber] = useState("");

  const [supplier, setSupplier] = useState(request.supplier);

  const [invoiceDate, setInvoiceDate] = useState(today());

  const [amount, setAmount] = useState("");

  const [currency, setCurrency] = useState(request.currency_code);

  const [fileName, setFileName] = useState("");

  const [validationError, setValidationError] = useState("");

  const [notice, setNotice] = useState("");

  const [noticeIsException, setNoticeIsException] = useState(false);

  // Retrieve financial summary.

  const summaryQuery = useQuery({
    queryKey: ["finance", userId, "summary", request.id],

    queryFn: ({ signal }) => getFinanceSummary(request.id, signal),
  });

  // Retrieve registered invoices.

  const invoicesQuery = useQuery({
    queryKey: ["finance", userId, "invoices", request.id],

    queryFn: ({ signal }) => getRequestInvoices(request.id, signal),
  });

  // Retrieve supported currencies.

  const masterDataQuery = useQuery({
    queryKey: ["master-data", userId],

    queryFn: ({ signal }) => getMasterData(signal),

    staleTime: 5 * 60 * 1000,
  });

  // Register invoice mutation.

  const invoiceMutation = useMutation({
    mutationFn: (payload: InvoiceCreatePayload) =>
      registerInvoice(request.id, payload),

    retry: false,

    onSuccess: (result) => {
      const isException = result.status === "EXCEPTION";

      setNoticeIsException(isException);

      setNotice(
        isException
          ? `Invoice registered with exception: ${
              result.exception_reason ?? "Matching validation failed."
            }`
          : "Invoice registered and matched successfully.",
      );

      setSelectedInvoiceId(result.id);

      setInvoiceNumber("");
      setAmount("");
      setFileName("");
      setValidationError("");
    },

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["finance", userId],
        }),

        queryClient.invalidateQueries({
          queryKey: ["requests", userId],
        }),
      ]);
    },
  });

  function handleInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (invoiceMutation.isPending) return;

    setValidationError("");
    setNotice("");

    invoiceMutation.reset();

    if (!invoiceNumber.trim() || !supplier.trim()) {
      setValidationError("Invoice number and supplier are required.");

      return;
    }

    if (!validAmount(amount)) {
      setValidationError(
        "Enter a positive amount with up to two decimal places.",
      );

      return;
    }

    if (!invoiceDate || !currency) {
      setValidationError("Invoice date and currency are required.");

      return;
    }

    // Do not reject mismatched invoices here.
    // The backend must register them as exceptions.

    invoiceMutation.mutate({
      request_version: request.version,

      invoice_number: invoiceNumber.trim(),

      supplier: supplier.trim(),

      invoice_date: invoiceDate,

      amount,

      currency_code: currency,

      file_name: fileName.trim() || null,
    });
  }

  const summary = summaryQuery.data;

  const invoices = invoicesQuery.data ?? [];

  const selectedInvoice = invoices.find(
    (invoice) => invoice.id === selectedInvoiceId,
  );

  const metrics = summary
    ? [
        {
          label: "Approved Commitment",
          value: summary.approved_amount,
          color: "text-blue-700",
        },

        {
          label: "Matched Invoices",
          value: summary.invoiced_amount,
          color: "text-violet-700",
        },

        {
          label: "Total Paid",
          value: summary.paid_amount,
          color: "text-green-700",
        },

        {
          label: "Outstanding Invoices",
          value: summary.outstanding_amount,
          color: "text-amber-700",
        },

        {
          label: "Remaining Commitment",
          value: summary.remaining_commitment,
          color: "text-slate-900",
        },
      ]
    : [];

  const approvedAmount = Number(summary?.approved_amount ?? 0);

  const percentage = (value: string) =>
    approvedAmount > 0
      ? Math.max(0, Math.min(100, (Number(value) / approvedAmount) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Approved request information */}

      <section className={cardClass}>
        <div
          className="flex flex-wrap
          items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-xl font-semibold">{request.title}</h2>

            <p className="mt-1 text-sm text-slate-500">
              {request.requester_name}
              {" · "}
              {request.department}
              {" · Version "}
              {request.version}
            </p>

            <p className="mt-2 text-lg font-bold">
              {formatAmount(request.amount, request.currency_code)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={request.status} />

            <button
              type="button"
              onClick={() => setShowDetails(!showDetails)}
              className={secondaryButton}
            >
              <Eye size={16} />

              {showDetails ? "Hide Details" : "View Request"}
            </button>
          </div>
        </div>
      </section>

      {showDetails && (
        <RequestDetails
          requestId={request.id}
          onClose={() => setShowDetails(false)}
        />
      )}

      {/* Financial summary */}

      {summaryQuery.isPending && (
        <LoadingMessage message="Loading financial summary..." />
      )}

      {summaryQuery.isError && <ErrorMessage error={summaryQuery.error} />}

      {summary && !summaryQuery.isError && (
        <>
          <div
            className="grid gap-4
            sm:grid-cols-2 xl:grid-cols-3"
          >
            {metrics.map((metric) => (
              <div key={metric.label} className={cardClass}>
                <p className="text-sm text-slate-500">{metric.label}</p>

                <p
                  className={`mt-2 text-2xl
                  font-bold ${metric.color}`}
                >
                  {formatAmount(metric.value, summary.currency_code)}
                </p>
              </div>
            ))}

            <div className={cardClass}>
              <p className="text-sm text-slate-500">Invoice Exceptions</p>

              <p
                className="mt-2 text-2xl
                font-bold text-red-600"
              >
                {summary.exception_count}
              </p>
            </div>
          </div>

          {/* Commitment utilization */}

          <section className={`${cardClass} space-y-4`}>
            <div
              className="flex flex-wrap
              items-center justify-between gap-3"
            >
              <h3 className="font-semibold">Commitment Utilization</h3>

              <StatusBadge status={summary.payment_status} />
            </div>

            <div
              className="flex h-5 overflow-hidden
              rounded-full bg-slate-200"
            >
              <div
                className="bg-green-600"
                style={{
                  width: `${percentage(summary.paid_amount)}%`,
                }}
              />

              <div
                className="bg-amber-400"
                style={{
                  width: `${percentage(summary.outstanding_amount)}%`,
                }}
              />

              <div
                className="bg-slate-300"
                style={{
                  width: `${percentage(summary.remaining_commitment)}%`,
                }}
              />
            </div>

            <div
              className="flex flex-wrap
              gap-4 text-xs text-slate-600"
            >
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-green-600" />
                Paid
              </span>

              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-amber-400" />
                Invoiced but unpaid
              </span>

              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-slate-300" />
                Remaining commitment
              </span>
            </div>

            <p className="text-xs text-slate-500">
              {summary.matched_invoice_count} matched invoices
              {" · "}
              {summary.invoice_count} total invoices. Exception invoices are
              excluded from financial totals.
            </p>
          </section>
        </>
      )}

      {/* Invoice registration */}

      <section className={`${cardClass} space-y-5`}>
        <h2
          className="flex items-center gap-2
          text-lg font-semibold"
        >
          <Receipt size={22} className="text-blue-600" />
          Register Supplier Invoice
        </h2>

        {masterDataQuery.isError && (
          <div className="space-y-2">
            <ErrorMessage error={masterDataQuery.error} />

            <button
              type="button"
              onClick={() => masterDataQuery.refetch()}
              className={secondaryButton}
            >
              Retry Master Data
            </button>
          </div>
        )}

        <form onSubmit={handleInvoice} className="space-y-4">
          <fieldset
            disabled={invoiceMutation.isPending}
            className="grid gap-4 md:grid-cols-2"
          >
            <label className="text-sm font-medium">
              Invoice Number *
              <input
                required
                maxLength={100}
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className={inputClass}
                placeholder="ERP-INV-001"
              />
            </label>

            <label className="text-sm font-medium">
              Supplier *
              <input
                required
                maxLength={150}
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="text-sm font-medium">
              Invoice Date *
              <input
                type="date"
                required
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="text-sm font-medium">
              Invoice Amount *
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                max="100000000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
                placeholder="4000.00"
              />
            </label>

            <label className="text-sm font-medium">
              Currency *
              <select
                required
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className={inputClass}
              >
                <option value={request.currency_code}>
                  {request.currency_code}
                </option>

                {masterDataQuery.data?.currencies
                  .filter((item) => item.code !== request.currency_code)
                  .map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.code} - {item.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className="text-sm font-medium">
              Invoice Filename
              <input
                maxLength={255}
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className={inputClass}
                placeholder="ERP_Invoice.pdf"
              />
              <span
                className="mt-1 block text-xs
                font-normal text-slate-500"
              >
                Filename reference only. No file upload.
              </span>
            </label>
          </fieldset>

          {validationError && (
            <p role="alert" className="text-sm text-red-600">
              {validationError}
            </p>
          )}

          {invoiceMutation.isError && (
            <div className="space-y-2">
              <ErrorMessage error={invoiceMutation.error} />
              <p className="text-xs text-slate-500">
                Verify the invoice list before retrying.
              </p>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className={`rounded-lg p-4 text-sm
                ${
                  noticeIsException
                    ? "bg-amber-50 text-amber-800"
                    : "bg-green-50 text-green-700"
                }`}
            >
              {notice}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={
                invoiceMutation.isPending ||
                summaryQuery.isPending ||
                summaryQuery.isError ||
                invoicesQuery.isPending ||
                invoicesQuery.isError
              }
              className={primaryButton}
            >
              {invoiceMutation.isPending ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Receipt size={17} />
              )}

              {invoiceMutation.isPending
                ? "Registering Invoice..."
                : "Register Invoice"}
            </button>
          </div>
        </form>
      </section>

      {/* Registered invoices table */}

      <section className={`${cardClass} space-y-4`}>
        <h2 className="text-lg font-semibold">Registered Invoices</h2>

        {invoicesQuery.isPending && (
          <LoadingMessage message="Loading invoices..." />
        )}

        {invoicesQuery.isError && <ErrorMessage error={invoicesQuery.error} />}

        {invoicesQuery.isSuccess && invoices.length === 0 && (
          <p
            className="py-8 text-center
            text-sm text-slate-500"
          >
            No supplier invoices registered yet.
          </p>
        )}

        {invoicesQuery.isSuccess && invoices.length > 0 && (
          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[850px]
              text-left text-sm"
            >
              <thead
                className="bg-slate-50
                text-xs uppercase text-slate-500"
              >
                <tr>
                  <th className="p-3">Invoice</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Matching</th>
                  <th className="p-3">Paid</th>
                  <th className="p-3">Payment Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {invoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className={
                      selectedInvoiceId === invoice.id
                        ? "bg-blue-50"
                        : "hover:bg-slate-50"
                    }
                  >
                    <td className="p-3">
                      <p className="font-medium">{invoice.invoice_number}</p>

                      <p className="text-xs text-slate-500">
                        {invoice.supplier}
                      </p>

                      <p className="text-xs text-slate-500">
                        {invoice.invoice_date}
                      </p>
                    </td>

                    <td className="whitespace-nowrap p-3">
                      {formatAmount(invoice.amount, invoice.currency_code)}
                    </td>

                    <td className="p-3">
                      <StatusBadge status={invoice.status} />
                    </td>

                    <td className="whitespace-nowrap p-3">
                      {formatAmount(invoice.paid_amount, invoice.currency_code)}
                    </td>

                    <td className="p-3">
                      <StatusBadge status={invoice.payment_status} />
                    </td>

                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoiceId(invoice.id)}
                        className="inline-flex items-center
                          gap-2 font-medium text-blue-600
                          hover:underline"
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
      </section>

      {/* Selected invoice payment panel */}

      {selectedInvoice && invoicesQuery.isSuccess && (
        <PaymentPanel
          key={selectedInvoice.id}
          invoice={selectedInvoice}
          userId={userId}
        />
      )}
    </div>
  );
}

// =======================================
// Main Finance Page
// =======================================

export default function FinancePreviewPage() {
  const { user } = useAuth();

  const queryClient = useQueryClient();

  const [selectedRequestId, setSelectedRequestId] = useState("");

  const [search, setSearch] = useState("");

  const requestsQuery = useQuery({
    queryKey: ["finance", user?.id, "approved-requests"],

    queryFn: ({ signal }) => getApprovedRequests(signal),

    enabled: user?.role === "FINANCE",
  });

  if (!user) return null;

  if (user.role !== "FINANCE") {
    return (
      <div
        className="rounded-lg bg-red-50
        p-5 text-red-700"
      >
        You do not have permission to access Finance.
      </div>
    );
  }

  const requests = requestsQuery.data ?? [];

  const searchTerm = search.trim().toLowerCase();

  const filteredRequests = requests.filter((request) =>
    [
      request.title,
      request.supplier,
      request.requester_name,
      request.department,
      request.id,
    ].some((value) => value.toLowerCase().includes(searchTerm)),
  );

  const selectedRequest = requests.find(
    (request) => request.id === selectedRequestId,
  );

  function refreshFinance() {
    void queryClient.invalidateQueries({
      queryKey: ["finance", user?.id],
    });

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
          <h1 className="text-2xl font-bold text-slate-900">
            Finance Workspace
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage approved expenditure, supplier invoices and payment records.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshFinance}
          disabled={requestsQuery.isFetching}
          className={secondaryButton}
        >
          <RefreshCw
            size={17}
            className={requestsQuery.isFetching ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {requestsQuery.isPending && (
        <LoadingMessage message="Loading approved requests..." />
      )}

      {requestsQuery.isError && <ErrorMessage error={requestsQuery.error} />}

      {requestsQuery.isSuccess && (
        <>
          {/* Approved request count */}

          <section className={cardClass}>
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-blue-50 p-3">
                <Wallet size={26} className="text-blue-600" />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Approved Expenditure Requests
                </p>

                <p className="text-3xl font-bold">{requests.length}</p>
              </div>
            </div>
          </section>

          {/* Request selection */}

          <section className={`${cardClass} space-y-4`}>
            <label className="block text-sm font-medium">
              Search Approved Requests
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={inputClass}
                placeholder="Search by title, supplier or employee..."
              />
            </label>

            <label className="block text-sm font-medium">
              Select Approved Expenditure Request
              <select
                value={selectedRequestId}
                onChange={(e) => setSelectedRequestId(e.target.value)}
                className={inputClass}
              >
                <option value="">Select a request</option>

                {selectedRequest &&
                  !filteredRequests.some(
                    (item) => item.id === selectedRequest.id,
                  ) && (
                    <option value={selectedRequest.id}>
                      {selectedRequest.title}
                      {" — "}
                      {formatAmount(
                        selectedRequest.amount,
                        selectedRequest.currency_code,
                      )}
                    </option>
                  )}

                {filteredRequests.map((request) => (
                  <option key={request.id} value={request.id}>
                    {request.title}
                    {" — "}
                    {formatAmount(request.amount, request.currency_code)}
                    {" — "}
                    {request.requester_name}
                  </option>
                ))}
              </select>
            </label>

            {requests.length === 0 && (
              <p className="py-4 text-sm text-slate-500">
                No approved expenditure requests available. Requests will appear
                after all approvals are completed.
              </p>
            )}

            {requests.length > 0 && filteredRequests.length === 0 && (
              <p className="text-sm text-slate-500">
                No approved requests match your search.
              </p>
            )}
          </section>

          {/* Selected request workspace */}

          {selectedRequest && (
            <FinanceWorkspace
              key={`${selectedRequest.id}:${selectedRequest.version}`}
              request={selectedRequest}
              userId={user.id}
            />
          )}
        </>
      )}
    </div>
  );
}
