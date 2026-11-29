//This separates API communication from the React UI components.
import { api } from "./client";

import type {
  SpendRequestPayload,
  SpendRequestResponse,
  ApprovalPreviewResponse,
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
// Get current user's requests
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
// Get spend request details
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
