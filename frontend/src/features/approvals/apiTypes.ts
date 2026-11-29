
import type {
  ApprovalTask,
  SpendRequestResponse,
} from "../requests/apiTypes";


export interface ApprovalQueueItem {
  task: ApprovalTask;
  request: SpendRequestResponse;
}


export type ApprovalDecision =
  | "APPROVED"
  | "REJECTED";


export interface ApprovalDecisionPayload {
  decision: ApprovalDecision;
  request_version: number;
  reason: string | null;
}
