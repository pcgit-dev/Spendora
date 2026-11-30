
import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL;

if (!baseURL) {
  throw new Error("VITE_API_BASE_URL is not configured");
}

export const api = axios.create({
  baseURL,
  timeout: 90000,
  headers: {
    "Content-Type": "application/json",
  },
});


// Store the JWT in browser memory.

let accessToken: string | null = null;

export function setAccessToken(
  token: string | null
) {
  accessToken = token;
}


// Attach JWT to outgoing requests.

api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization =
        `Bearer ${accessToken}`;
    }

    return config;
  }
);


// Handle expired or invalid sessions.

api.interceptors.response.use(
  (response) => response,

  (error) => {
    const requestToken =
      error.config?.headers?.get("Authorization");

    if (
      error.response?.status === 401 &&
      accessToken &&
      requestToken === `Bearer ${accessToken}`
    ) {
      setAccessToken(null);

      window.dispatchEvent(
        new Event("spendora:unauthorized")
      );
    }

    return Promise.reject(error);
  }
);


// Extract user-friendly API error messages.

export function getApiErrorMessage(
  error: unknown
): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join(", ");
    }

    if (!error.response) {
      return "Unable to connect to the backend. Please try again.";
    }

    return `Request failed (${error.response.status})`;
  }

  return "An unexpected error occurred.";
}
