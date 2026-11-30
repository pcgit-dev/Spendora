
export type RequestStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";


export interface SpendRequestPayload {
  title: string;
  amount: string;
  currency_code: string;
  category_id: string;
  supplier: string;
  project_id: string | null;
  trip_id: string | null;
  justification: string;
  quote_name: string | null;
  no_quote_reason: string | null;
}


export interface ApprovalPreviewItem {
  approver_id: string;
  approver_name: string;
  approval_role: string;
  sequence: number;
}


export interface ApprovalPreviewResponse {
  amount_usd: string;
  usd_rate: string;
  threshold_usd: string;
  approvers: ApprovalPreviewItem[];
}


export interface ApprovalTask {

  id: string;
  request_version: number;

  approver_id: string;
  approver_name: string;
  approval_role: string;

  sequence: number;

  status:
    | "WAITING"
    | "PENDING"
    | "APPROVED"
    | "REJECTED"
    | "CANCELLED";

  reason: string | null;
  decided_at: string | null;
}


export interface SpendRequestResponse {

  id: string;
  version: number;

  requester_id: string;
  requester_name: string;
  department: string;

  title: string;
  amount: string;
  currency_code: string;

  amount_usd: string;
  usd_rate: string;

  category_id: string;
  category_name: string;

  supplier: string;

  project_id: string | null;
  project_name: string | null;

  trip_id: string | null;
  trip_name: string | null;

  justification: string;

  quote_name: string | null;
  no_quote_reason: string | null;

  status: RequestStatus;

  created_at: string;
  updated_at: string;

  approval_tasks: ApprovalTask[];
}
export interface AuditEventResponse {
  id: string;
  request_id: string;
  request_version: number;
  actor_id: string;
  action: string;
  event_details: Record<string, unknown>;
  created_at: string;
}