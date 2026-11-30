
import { api } from "./client";

import type {
  ApprovalQueueItem,
  ApprovalDecisionPayload,
} from "../features/approvals/apiTypes";

import type {
  SpendRequestResponse,
} from "../features/requests/apiTypes";


// ---------------------------------------
// Retrieve approvals with pagination
// ---------------------------------------

async function getApprovalQueue(
  endpoint: string,
  signal?: AbortSignal
): Promise<ApprovalQueueItem[]> {

  const approvals: ApprovalQueueItem[] = [];

  const limit = 100;
  let offset = 0;

  while (true) {

    const response =
      await api.get<ApprovalQueueItem[]>(
        endpoint,
        {
          params: {
            offset,
            limit,
          },
          signal,
        }
      );

    approvals.push(...response.data);

    if (response.data.length < limit) {
      break;
    }

    offset += limit;
  }

  return approvals;
}


// ---------------------------------------
// Retrieve pending approvals
// ---------------------------------------

export async function getPendingApprovals(
  signal?: AbortSignal
): Promise<ApprovalQueueItem[]> {

  return getApprovalQueue(
    "/approvals/pending",
    signal
  );
}


// ---------------------------------------
// Retrieve completed approvals
// ---------------------------------------

export async function getCompletedApprovals(
  signal?: AbortSignal
): Promise<ApprovalQueueItem[]> {

  return getApprovalQueue(
    "/approvals/completed",
    signal
  );
}


// ---------------------------------------
// Approve or reject expenditure request
// ---------------------------------------

export async function submitApprovalDecision(
  taskId: string,
  payload: ApprovalDecisionPayload
): Promise<SpendRequestResponse> {

  const response =
    await api.post<SpendRequestResponse>(
      `/approvals/${encodeURIComponent(taskId)}/decision`,
      payload
    );

  return response.data;
}
