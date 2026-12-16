
import api from "../api/axios";

export const authAPI = {
  register: (data) => api.post("/api/auth/register", data),
  login: (data) => api.post("/api/auth/login", data),
  logout: () => api.post("/api/auth/logout"),
  getMe: () => api.get("/api/auth/me"),
};

export const projectAPI = {
  getAll: () => api.get("/api/projects"),
  create: (data) => api.post("/api/projects", data),
  getById: (id) => api.get(`/api/projects/${id}`),
  update: (id, data) => api.patch(`/api/projects/${id}`, data),
};

export const taskAPI = {
  getAll: () => api.get("/api/tasks"),
  create: (data) => api.post("/api/tasks", data),
  getById: (id) => api.get(`/api/tasks/${id}`),
  update: (id, data) => api.patch(`/api/tasks/${id}`, data),
};
