import { useState, type FormEvent } from "react";

import { Link } from "react-router";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  ArrowLeft,
  ArrowDown,
  CheckCircle,
  ClipboardCheck,
  Loader2,
  Send,
  UserCheck,
} from "lucide-react";

import { useAuth } from "../../auth/useAuth";

import { getMasterData } from "../../api/masterDataApi";

import { previewSpendRequest, createSpendRequest } from "../../api/spendApi";

import { getApiErrorMessage } from "../../api/client";

import type {
  SpendRequestPayload,
  SpendRequestResponse,
  ApprovalPreviewResponse,
} from "./apiTypes";

// ---------------------------------------
// Form state
// ---------------------------------------

const initialForm = {
  title: "",
  amount: "",
  currency_code: "",
  category_id: "",
  supplier: "",
  project_id: "",
  trip_id: "",
  justification: "",
  quote_name: "",
  no_quote_reason: "",
};

type FormState = typeof initialForm;

const inputClass =
  "w-full rounded-lg border border-slate-300 " +
  "bg-white px-3 py-2.5 text-sm outline-none " +
  "focus:ring-2 focus:ring-blue-500";

const labelClass = "mb-2 block text-sm font-medium text-slate-700";

// ---------------------------------------
// Component
// ---------------------------------------

export default function CreateRequestPage() {
  const { user } = useAuth();

  const queryClient = useQueryClient();

  const [form, setForm] = useState<FormState>(initialForm);

  const [preview, setPreview] = useState<ApprovalPreviewResponse | null>(null);

  const [previewedPayload, setPreviewedPayload] =
    useState<SpendRequestPayload | null>(null);

  const [submitted, setSubmitted] = useState<SpendRequestResponse | null>(null);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  // ---------------------------------------
  // Load master data
  // ---------------------------------------

  const {
    data: masterData,
    isPending,
    isError,
    error: masterDataError,
    refetch,
  } = useQuery({
    queryKey: ["master-data", user?.id],

    queryFn: ({ signal }) => getMasterData(signal),

    enabled: !!user,

    staleTime: 5 * 60 * 1000,
  });

  const selectedCategory = masterData?.categories.find(
    (category) => category.id === form.category_id,
  );

  // ---------------------------------------
  // Update form values
  // ---------------------------------------

  function updateField(field: keyof FormState, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    // Any change invalidates the old preview.

    setPreview(null);
    setPreviewedPayload(null);
    setError("");
  }

  // ---------------------------------------
  // Build validated API payload
  // ---------------------------------------

  function buildPayload(): SpendRequestPayload {
    const amount = Number(form.amount);

    if (
      !/^\d+(\.\d{1,2})?$/.test(form.amount) ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > 100000000
    ) {
      throw new Error(
        "Enter a valid positive amount with up to two decimal places.",
      );
    }

    if (form.title.trim().length < 5) {
      throw new Error("Title must contain at least 5 characters.");
    }

    if (form.justification.trim().length < 10) {
      throw new Error("Justification must contain at least 10 characters.");
    }

    if (!form.category_id || !form.currency_code) {
      throw new Error("Select a category and currency.");
    }

    if (selectedCategory?.requires_project && !form.project_id) {
      throw new Error("A project is required for this category.");
    }

    if (selectedCategory?.requires_trip && !form.trip_id) {
      throw new Error("A trip is required for this category.");
    }

    if (!form.quote_name.trim() && form.no_quote_reason.trim().length < 5) {
      throw new Error(
        "Provide a quotation reference or explain why no quotation is available.",
      );
    }

    return {
      title: form.title.trim(),
      amount: form.amount,
      currency_code: form.currency_code,
      category_id: form.category_id,
      supplier: form.supplier.trim(),
      project_id: form.project_id || null,
      trip_id: form.trip_id || null,
      justification: form.justification.trim(),
      quote_name: form.quote_name.trim() || null,
      no_quote_reason: form.no_quote_reason.trim() || null,
    };
  }

  // ---------------------------------------
  // Preview approval workflow
  // ---------------------------------------

  async function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setError("");
    setPreview(null);
    setPreviewedPayload(null);

    let payload: SpendRequestPayload;

    try {
      payload = buildPayload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid request details.");

      return;
    }

    setBusy(true);

    try {
      const result = await previewSpendRequest(payload);

      setPreview(result);
      setPreviewedPayload(payload);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // ---------------------------------------
  // Submit request to PostgreSQL
  // ---------------------------------------

  async function handleSubmit() {
    if (busy || !preview || !previewedPayload) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const result = await createSpendRequest(previewedPayload);

      setSubmitted(result);

      setPreview(null);
      setPreviewedPayload(null);

      // Refresh related cached data.

      void queryClient.invalidateQueries({
        queryKey: ["dashboard"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["requests"],
      });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function resetForm() {
    setForm({ ...initialForm });

    setPreview(null);
    setPreviewedPayload(null);
    setSubmitted(null);
    setError("");
  }

  // ---------------------------------------
  // Authentication check
  // ---------------------------------------

  if (!user) {
    return null;
  }

  // ---------------------------------------
  // Loading state
  // ---------------------------------------

  if (isPending) {
    return (
      <div
        className="flex items-center
        justify-center gap-3 p-12 text-slate-500"
      >
        <Loader2 className="animate-spin" />
        Loading master data...
      </div>
    );
  }

  // ---------------------------------------
  // Master data error
  // ---------------------------------------

  if (isError || !masterData) {
    return (
      <div
        className="rounded-lg border
        border-red-200 bg-red-50 p-5"
      >
        <p className="text-red-700">{getApiErrorMessage(masterDataError)}</p>

        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 rounded-lg bg-blue-600
            px-4 py-2 text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  // ---------------------------------------
  // Success screen
  // ---------------------------------------

  if (submitted) {
    return (
      <div
        className="mx-auto max-w-2xl
        rounded-xl border border-slate-200
        bg-white p-8 text-center shadow-sm"
      >
        <CheckCircle size={56} className="mx-auto mb-5 text-green-600" />

        <h1
          className="text-2xl font-bold
          text-slate-900"
        >
          Request Submitted Successfully
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Your expenditure request has been saved and forwarded for approval.
        </p>

        <div
          className="mt-6 space-y-3
          rounded-lg bg-slate-50 p-5 text-left"
        >
          <p className="text-sm text-slate-500">Request ID</p>

          <p
            className="break-all text-sm
            font-medium text-slate-900"
          >
            {submitted.id}
          </p>

          <p className="font-semibold">{submitted.title}</p>

          <p className="text-lg font-bold">
            {submitted.currency_code}{" "}
            {Number(submitted.amount).toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>

          <span
            className="inline-block
            rounded-full bg-amber-100 px-3 py-1
            text-xs font-semibold text-amber-700"
          >
            {submitted.status.replaceAll("_", " ")}
          </span>

          {submitted.approval_tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center
                justify-between gap-3 border-t
                border-slate-200 pt-3 text-sm"
            >
              <span>{task.approver_name}</span>

              <span className="text-slate-500">{task.status}</span>
            </div>
          ))}
        </div>

        <div
          className="mt-6 flex flex-wrap
          justify-center gap-3"
        >
          <Link
            to="/dashboard"
            className="rounded-lg bg-blue-600
              px-4 py-2.5 text-sm text-white"
          >
            Back to Dashboard
          </Link>

          <button
            type="button"
            onClick={resetForm}
            className="rounded-lg border
              border-slate-300 px-4 py-2.5
              text-sm"
          >
            Create Another Request
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------
  // Create request form
  // ---------------------------------------

  return (
    <div
      className="mx-auto min-w-0
      max-w-5xl space-y-6"
    >
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2
          text-sm text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft size={16} />
        Back to Dashboard
      </Link>

      <div>
        <h1
          className="text-2xl font-bold
          text-slate-900"
        >
          Create Spend Request
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Submit an expenditure request for approval before committing company
          funds.
        </p>
      </div>

      {/* Requester information */}

      <div
        className="grid gap-4 rounded-xl
        border border-slate-200 bg-white
        p-5 sm:grid-cols-2"
      >
        <div>
          <p className="text-xs text-slate-500">Requested By</p>

          <p className="mt-1 font-semibold">{user.name}</p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Department</p>

          <p className="mt-1 font-semibold">{user.department}</p>
        </div>
      </div>

      <form onSubmit={handlePreview} className="space-y-6">
        <fieldset
          disabled={busy}
          className="space-y-6 rounded-xl
            border border-slate-200 bg-white p-6"
        >
          <h2 className="text-lg font-semibold">Expenditure Details</h2>

          {/* Title */}

          <div>
            <label htmlFor="title" className={labelClass}>
              Request Title *
            </label>

            <input
              id="title"
              className={inputClass}
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              placeholder="Annual ERP Software Subscription"
              minLength={5}
              maxLength={150}
              required
            />
          </div>

          <div
            className="grid gap-5
            md:grid-cols-2"
          >
            {/* Amount */}

            <div>
              <label htmlFor="amount" className={labelClass}>
                Amount *
              </label>

              <input
                id="amount"
                type="number"
                min="0.01"
                max="100000000"
                step="0.01"
                value={form.amount}
                onChange={(e) => updateField("amount", e.target.value)}
                className={inputClass}
                placeholder="8000.00"
                required
              />
            </div>

            {/* Currency */}

            <div>
              <label htmlFor="currency" className={labelClass}>
                Currency *
              </label>

              <select
                id="currency"
                className={inputClass}
                value={form.currency_code}
                onChange={(e) => updateField("currency_code", e.target.value)}
                required
              >
                <option value="">Select currency</option>

                {masterData.currencies.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.code} - {currency.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Category */}

            <div>
              <label htmlFor="category" className={labelClass}>
                Category *
              </label>

              <select
                id="category"
                className={inputClass}
                value={form.category_id}
                onChange={(e) => updateField("category_id", e.target.value)}
                required
              >
                <option value="">Select category</option>

                {masterData.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Supplier */}

            <div>
              <label htmlFor="supplier" className={labelClass}>
                Supplier
              </label>

              <input
                id="supplier"
                className={inputClass}
                value={form.supplier}
                onChange={(e) => updateField("supplier", e.target.value)}
                placeholder="Demo Software Solutions"
                maxLength={150}
              />
            </div>

            {/* Project */}

            <div>
              <label htmlFor="project" className={labelClass}>
                Project
                {selectedCategory?.requires_project ? " *" : " (Optional)"}
              </label>

              <select
                id="project"
                className={inputClass}
                value={form.project_id}
                onChange={(e) => updateField("project_id", e.target.value)}
                required={!!selectedCategory?.requires_project}
              >
                <option value="">Select project</option>

                {masterData.projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Trip */}

            <div>
              <label htmlFor="trip" className={labelClass}>
                Business Trip
                {selectedCategory?.requires_trip ? " *" : " (Optional)"}
              </label>

              <select
                id="trip"
                className={inputClass}
                value={form.trip_id}
                onChange={(e) => updateField("trip_id", e.target.value)}
                required={!!selectedCategory?.requires_trip}
              >
                <option value="">Select business trip</option>

                {masterData.trips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Business justification */}

          <div>
            <label htmlFor="justification" className={labelClass}>
              Business Justification *
            </label>

            <textarea
              id="justification"
              className={inputClass}
              rows={4}
              value={form.justification}
              onChange={(e) => updateField("justification", e.target.value)}
              placeholder="Explain why this expenditure is required..."
              minLength={10}
              maxLength={2000}
              required
            />
          </div>

          {/* Quotation reference */}

          <div>
            <label htmlFor="quote" className={labelClass}>
              Quotation Filename
            </label>

            <input
              id="quote"
              className={inputClass}
              value={form.quote_name}
              onChange={(e) => updateField("quote_name", e.target.value)}
              placeholder="ERP_Quotation.pdf"
              maxLength={255}
            />

            <p
              className="mt-2 text-xs
              text-slate-500"
            >
              Filename reference only. Document uploads are not yet enabled.
            </p>
          </div>

          {/* No quotation reason */}

          <div>
            <label htmlFor="no-quote-reason" className={labelClass}>
              Reason for No Quotation
              {!form.quote_name.trim() ? " *" : ""}
            </label>

            <textarea
              id="no-quote-reason"
              className={inputClass}
              rows={3}
              value={form.no_quote_reason}
              onChange={(e) => updateField("no_quote_reason", e.target.value)}
              maxLength={1000}
              required={!form.quote_name.trim()}
              minLength={form.quote_name.trim() ? undefined : 5}
              placeholder="Explain why no supplier quotation is available..."
            />
          </div>
        </fieldset>

        {/* Display API errors */}

        {error && (
          <div
            role="alert"
            className="rounded-lg border
              border-red-200 bg-red-50 p-4
              text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Approval Preview */}

        {preview && (
          <div
            className="rounded-xl border
            border-blue-200 bg-blue-50 p-6"
          >
            <div
              className="flex items-center
              gap-2 text-blue-900"
            >
              <ClipboardCheck size={22} />

              <h2 className="text-lg font-semibold">Approval Workflow</h2>
            </div>

            <p
              className="mt-2 text-sm
              text-slate-600"
            >
              Calculated by the backend using the current approval policy.
            </p>

            <div
              className="my-5 grid gap-4
              sm:grid-cols-2"
            >
              <div>
                <p className="text-xs text-slate-500">USD Equivalent</p>

                <p className="text-xl font-bold">
                  $
                  {Number(preview.amount_usd).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Large Spend Threshold</p>

                <p className="text-xl font-bold">
                  ${Number(preview.threshold_usd).toLocaleString("en-US")}
                </p>
              </div>
            </div>

            {preview.approvers.map((approver, index) => (
              <div key={approver.approver_id}>
                {index > 0 && (
                  <ArrowDown
                    size={18}
                    className="my-2 ml-5
                      text-slate-400"
                  />
                )}

                <div
                  className="flex items-center
                  gap-4 rounded-lg border
                  border-blue-200 bg-white p-4"
                >
                  <div
                    className="rounded-full
                    bg-blue-100 p-3 text-blue-700"
                  >
                    <UserCheck size={22} />
                  </div>

                  <div>
                    <p
                      className="text-xs
                      text-slate-500"
                    >
                      Approval Level {approver.sequence}
                    </p>

                    <p className="font-semibold">{approver.approver_name}</p>

                    <p
                      className="text-xs
                      text-slate-500"
                    >
                      {approver.approval_role.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Action buttons */}

        <div
          className="flex flex-wrap
          justify-end gap-3"
        >
          <Link
            to="/dashboard"
            className="rounded-lg border
              border-slate-300 bg-white
              px-5 py-2.5 text-sm"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center
              gap-2 rounded-lg border border-blue-600
              bg-white px-5 py-2.5 text-sm
              font-medium text-blue-700
              hover:bg-blue-50 disabled:opacity-50"
          >
            {busy && !preview ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <ClipboardCheck size={17} />
            )}
            Preview Approval
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={busy || !preview}
            className="inline-flex items-center
              gap-2 rounded-lg bg-blue-600
              px-5 py-2.5 text-sm font-medium
              text-white hover:bg-blue-700
              disabled:cursor-not-allowed
              disabled:opacity-50"
          >
            {busy && preview ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Send size={17} />
            )}
            Submit Request
          </button>
        </div>
      </form>
    </div>
  );
}
