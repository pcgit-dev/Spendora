
export type InvoiceStatus =
  | "MATCHED"
  | "EXCEPTION";

export type PaymentStatus =
  | "UNPAID"
  | "PARTIALLY_PAID"
  | "PAID"
  | "BLOCKED";


// ---------------------------------------
// Register Invoice Request
// ---------------------------------------

export interface InvoiceCreatePayload {
  request_version: number;

  invoice_number: string;
  supplier: string;
  invoice_date: string;

  amount: string;
  currency_code: string;

  file_name: string | null;
}


// ---------------------------------------
// Invoice Response
// ---------------------------------------

export interface InvoiceResponse {
  id: string;
  request_id: string;
  request_version: number;

  invoice_number: string;
  supplier: string;
  invoice_date: string;

  amount: string;
  currency_code: string;

  file_name: string | null;

  status: InvoiceStatus;
  exception_reason: string | null;

  paid_amount: string;
  outstanding_amount: string;
  payment_status: PaymentStatus;

  created_by: string;
  created_at: string;
}


// ---------------------------------------
// Record Payment Request
// ---------------------------------------

export interface PaymentCreatePayload {
  amount: string;
  payment_date: string;
  payment_reference: string;
}


// ---------------------------------------
// Payment Response
// ---------------------------------------

export interface PaymentResponse {
  id: string;
  invoice_id: string;

  amount: string;
  currency_code: string;

  payment_date: string;
  payment_reference: string;

  recorded_by: string;
  recorded_at: string;
}


// ---------------------------------------
// Financial Commitment Summary
// ---------------------------------------

export interface FinanceSummaryResponse {
  request_id: string;
  request_version: number;

  currency_code: string;

  approved_amount: string;
  invoiced_amount: string;
  paid_amount: string;
  outstanding_amount: string;
  remaining_commitment: string;

  invoice_count: number;
  matched_invoice_count: number;
  exception_count: number;

  payment_status: PaymentStatus;
}
