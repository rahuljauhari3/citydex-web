import axios from "axios";

/**
 * Client for the CityDex Express API. Requests go to this site's own /api
 * path, which next.config.ts forwards to NEXT_PUBLIC_HTTP_SERVER.
 */
export const http = axios.create({
  withCredentials: true,
  timeout: 60000,
});

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Can't reach the server. Check your connection and try again.";
    if (error.response.status >= 502 && error.response.status <= 504)
      return "The server is waking up or unavailable. Wait a few seconds and try again.";
    return error.response.data?.message || error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export const isStatus = (error: unknown, status: number) =>
  axios.isAxiosError(error) && error.response?.status === status;
