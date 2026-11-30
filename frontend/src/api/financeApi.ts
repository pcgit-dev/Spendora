
import { api } from "./client";

import type {
  SpendRequestResponse,
} from "../features/requests/apiTypes";

import type {
  InvoiceCreatePayload,
  InvoiceResponse,
  PaymentCreatePayload,
  PaymentResponse,
  FinanceSummaryResponse,
} from "../features/finance/apiTypes";


// ---------------------------------------
// Retrieve approved expenditure requests
// ---------------------------------------

export async function getApprovedRequests(
  signal?: AbortSignal
): Promise<SpendRequestResponse[]> {

  const requests: SpendRequestResponse[] = [];

  const limit = 100;
  let offset = 0;

  while (true) {

    const response =
      await api.get<SpendRequestResponse[]>(
        "/finance/approved-requests",
        {
          params: { offset, limit },
          signal,
        }
      );

    requests.push(...response.data);

    if (response.data.length < limit) {
      break;
    }

    offset += limit;
  }

  return requests;
}


// ---------------------------------------
// Retrieve financial commitment summary
// ---------------------------------------

export async function getFinanceSummary(
  requestId: string,
  signal?: AbortSignal
): Promise<FinanceSummaryResponse> {

  const response =
    await api.get<FinanceSummaryResponse>(
      `/finance/requests/${encodeURIComponent(requestId)}/summary`,
      { signal }
    );

  return response.data;
}


// ---------------------------------------
// Retrieve invoices
// ---------------------------------------

export async function getRequestInvoices(
  requestId: string,
  signal?: AbortSignal
): Promise<InvoiceResponse[]> {

  const response =
    await api.get<InvoiceResponse[]>(
      `/finance/requests/${encodeURIComponent(requestId)}/invoices`,
      { signal }
    );

  return response.data;
}


// ---------------------------------------
// Register supplier invoice
// ---------------------------------------

export async function registerInvoice(
  requestId: string,
  payload: InvoiceCreatePayload
): Promise<InvoiceResponse> {

  const response =
    await api.post<InvoiceResponse>(
      `/finance/requests/${encodeURIComponent(requestId)}/invoices`,
      payload
    );

  return response.data;
}


// ---------------------------------------
// Retrieve payment history
// ---------------------------------------

export async function getInvoicePayments(
  invoiceId: string,
  signal?: AbortSignal
): Promise<PaymentResponse[]> {

  const response =
    await api.get<PaymentResponse[]>(
      `/finance/invoices/${encodeURIComponent(invoiceId)}/payments`,
      { signal }
    );

  return response.data;
}


// ---------------------------------------
// Record payment
// ---------------------------------------

export async function recordPayment(
  invoiceId: string,
  payload: PaymentCreatePayload
): Promise<PaymentResponse> {

  const response =
    await api.post<PaymentResponse>(
      `/finance/invoices/${encodeURIComponent(invoiceId)}/payments`,
      payload
    );

  return response.data;
}
