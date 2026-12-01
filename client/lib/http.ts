import axios from "axios";

export const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER?.replace(/\/$/, "") ?? "";

/** Client for the CityDex Express API. Sends the session cookie. */
export const http = axios.create({
  baseURL: HTTP_SERVER,
  withCredentials: true,
  timeout: 60000,
});

http.interceptors.request.use((config) => {
  if (!HTTP_SERVER) throw new Error("Set NEXT_PUBLIC_HTTP_SERVER to the CityDex API URL.");
  return config;
});

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Can't reach the server. Check your connection and try again.";
    return error.response.data?.message || error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export const isStatus = (error: unknown, status: number) =>
  axios.isAxiosError(error) && error.response?.status === status;
