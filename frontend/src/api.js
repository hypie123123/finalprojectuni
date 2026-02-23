const API = "http://127.0.0.1:8000";

/* =======================
   TOKEN HELPERS
======================= */
export function getToken() {
  return localStorage.getItem("token") || "";
}

export function setToken(token) {
  if (token) localStorage.setItem("token", token);
}

export function logout() {
  localStorage.removeItem("token");
}

/* =======================
   CORE REQUEST WRAPPER
======================= */
async function request(path, { method = "GET", body } = {}) {
  const token = getToken();

  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;

    if (data?.detail) {
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail)) {
        message = data.detail[0]?.msg || "Validation error";
      } else {
        message = JSON.stringify(data.detail);
      }
    }

    throw new Error(message);
  }

  return data;
}

/* =======================
   PUBLIC API
======================= */
export const api = {

  latestPlan: () => request("/plans/latest"),

  profileGet: () => request("/profile"),
profileUpdate: (payload) =>
  request("/profile", {
    method: "PUT",
    body: payload,
  }),


  /* -------- AUTH -------- */
  authLogin: async ({ email, password }) => {
   
    const res = await request("/auth/login", {
      method: "POST",
      body: { email, password },
    });

    if (res?.access_token) {
      setToken(res.access_token);
    }
    return res;
  },

 changePassword: ({ old_password, new_password }) =>
  request("/auth/change-password", {
    method: "POST",
    body: { old_password, new_password },
  }),


  authRegister: async ({ email, password }) => {
    const res = await request("/auth/signup", {
      method: "POST",
      body: { email, password },
    });

    if (res?.access_token) {
      setToken(res.access_token);
    }

    return res;
  },

  // ✅ Aliases (so LandingPage can call api.login/api.signup)
  login: (email, password) => api.authLogin({ email, password }),
  signup: (email, password) => api.authRegister({ email, password }),

  me: async () => {
  // try common “me” endpoints
  try {
    return await request("/me");
  } catch (e1) {
    try {
      return await request("/auth/me");
    } catch (e2) {
      try {
        return await request("/users/me");
      } catch (e3) {
        // bubble the original error
        throw e1;
      }
    }
  }
},


  /* -------- PROFILE / STREAK -------- */
  getProfile: () => request("/profile"),
  updateProfile: (payload) => request("/profile", { method: "PUT", body: payload }),
  getStreak: () => request("/streak"),

  /* -------- AI -------- */
  coachGenerate: (payload) =>
    request("/ai/coach/generate", {
      method: "POST",
      body: payload,
    }),
};
