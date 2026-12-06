import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const csrfClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let csrfToken = null;
let csrfTokenRequest = null;

async function getCsrfToken() {
  if (csrfToken) {
    return csrfToken;
  }

  // Reuse an in-progress request if several API calls happen together.
  if (!csrfTokenRequest) {
    csrfTokenRequest = csrfClient
      .get("/api/auth/csrf")
      .then((response) => {
        const token = response.data?.csrfToken;

        if (typeof token !== "string" || token.length === 0) {
          throw new Error("The server did not return a CSRF token.");
        }

        csrfToken = token;
        return token;
      })
      .finally(() => {
        csrfTokenRequest = null;
      });
  }

  return csrfTokenRequest;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();
  const methodsThatChangeData = ["post", "put", "patch", "delete"];

  if (methodsThatChangeData.includes(method)) {
    const token = await getCsrfToken();
    config.headers.set("X-CSRF-Token", token);
  }

  return config;
});

api.interceptors.response.use((response) => {
  if (response.config.url === "/api/auth/logout") {
    csrfToken = null;
    return response;
  }

  const newCsrfToken = response.data?.csrfToken;

  if (typeof newCsrfToken === "string" && newCsrfToken.length > 0) {
    csrfToken = newCsrfToken;
  }

  return response;
});

export default api;
