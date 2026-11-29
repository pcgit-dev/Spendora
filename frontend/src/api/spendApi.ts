import { api } from "./client";

import type {
  SpendRequestPayload,
  SpendRequestResponse,
  ApprovalPreviewResponse,
  AuditEventResponse,
} from "../features/requests/apiTypes";


// ---------------------------------------
// Preview approval workflow
// ---------------------------------------

export async function previewSpendRequest(
  payload: SpendRequestPayload
): Promise<ApprovalPreviewResponse> {

  const response =
    await api.post<ApprovalPreviewResponse>(
      "/requests/preview",
      payload
    );

  return response.data;
}


// ---------------------------------------
// Submit spend request
// ---------------------------------------

export async function createSpendRequest(
  payload: SpendRequestPayload
): Promise<SpendRequestResponse> {

  const response =
    await api.post<SpendRequestResponse>(
      "/requests",
      payload
    );

  return response.data;
}


// ---------------------------------------
// Retrieve paginated requests
// ---------------------------------------

export async function getMyRequests(
  offset = 0,
  limit = 100,
  signal?: AbortSignal
): Promise<SpendRequestResponse[]> {

  const response =
    await api.get<SpendRequestResponse[]>(
      "/requests",
      {
        params: {
          offset,
          limit,
        },
        signal,
      }
    );

  return response.data;
}


// ---------------------------------------
// Retrieve all user's requests
// ---------------------------------------

export async function getAllMyRequests(
  signal?: AbortSignal
): Promise<SpendRequestResponse[]> {

  const requests: SpendRequestResponse[] = [];

  const limit = 100;
  let offset = 0;

  while (true) {

    const page = await getMyRequests(
      offset,
      limit,
      signal
    );

    requests.push(...page);

    if (page.length < limit) {
      break;
    }

    offset += limit;
  }

  return requests;
}


// ---------------------------------------
// Retrieve request details
// ---------------------------------------

export async function getRequestDetails(
  requestId: string,
  signal?: AbortSignal
): Promise<SpendRequestResponse> {

  const response =
    await api.get<SpendRequestResponse>(
      `/requests/${encodeURIComponent(requestId)}`,
      { signal }
    );

  return response.data;
}


// ---------------------------------------
// Retrieve audit history
// ---------------------------------------

export async function getRequestHistory(
  requestId: string,
  signal?: AbortSignal
): Promise<AuditEventResponse[]> {

  const response =
    await api.get<AuditEventResponse[]>(
      `/requests/${encodeURIComponent(requestId)}/history`,
      { signal }
    );

  return response.data;
}
