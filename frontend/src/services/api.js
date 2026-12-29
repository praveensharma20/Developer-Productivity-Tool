
import api from "../api/axios";

export const authAPI = {
  register: (data) => api.post("/api/auth/register", data),
  login: (data) => api.post("/api/auth/login", data),
  googleLogin: (credential) =>
    api.post("/api/auth/google", { credential }),
  verifyTwoFactorLogin: (challenge_token, code) =>
    api.post("/api/auth/login/two-factor", { challenge_token, code }),
  getTwoFactorStatus: () => api.get("/api/auth/me/two-factor"),
  setupTwoFactor: () => api.post("/api/auth/me/two-factor/setup"),
  enableTwoFactor: (code) => api.post("/api/auth/me/two-factor/enable", { code }),
  disableTwoFactor: (code) => api.post("/api/auth/me/two-factor/disable", { code }),
  logout: () => api.post("/api/auth/logout"),
  getMe: () => api.get("/api/auth/me"),

  updateProfile: (data) => api.patch("/api/auth/me", data),

  getProfilePhoto: () =>
    api.get("/api/auth/me/photo", { responseType: "blob" }),

  uploadProfilePhoto: (file) => {
    const data = new FormData();
    data.append("file", file);
    return api.post("/api/auth/me/photo", data, {
      headers: { "Content-Type": undefined },
    });
  },

  deleteProfilePhoto: () => api.delete("/api/auth/me/photo"),

  requestPasswordReset: (email) =>
    api.post("/api/auth/password-reset/request", { email }),

  confirmPasswordReset: (token, new_password) =>
    api.post("/api/auth/password-reset/confirm", {
      token,
      new_password,
    }),
};

export const projectAPI = {
  getAll: () => api.get("/api/projects"),
  create: (data) => api.post("/api/projects", data),
  getById: (id) => api.get(`/api/projects/${id}`),
  update: (id, data) => api.patch(`/api/projects/${id}`, data),
  delete: (id) => api.delete(`/api/projects/${id}`),
  comments: (id) => api.get(`/api/projects/${id}/collaboration/comments`),
  addComment: (id, body) =>
    api.post(`/api/projects/${id}/collaboration/comments`, { body }),
  deleteComment: (id, commentId) =>
    api.delete(`/api/projects/${id}/collaboration/comments/${commentId}`),
  attachments: (id) =>
    api.get(`/api/projects/${id}/collaboration/attachments`),
  uploadAttachment: (id, file) => {
    const data = new FormData();
    data.append("file", file);
    return api.post(`/api/projects/${id}/collaboration/attachments`, data, {
      headers: { "Content-Type": undefined },
    });
  },
  downloadAttachment: (id, attachmentId) =>
    api.get(
      `/api/projects/${id}/collaboration/attachments/${attachmentId}`,
      { responseType: "blob" }
    ),
  deleteAttachment: (id, attachmentId) =>
    api.delete(
      `/api/projects/${id}/collaboration/attachments/${attachmentId}`
    ),
};

export const taskAPI = {
  getAll: () => api.get("/api/tasks"),
  create: (data) => api.post("/api/tasks", data),
  getById: (id) => api.get(`/api/tasks/${id}`),
  update: (id, data) => api.patch(`/api/tasks/${id}`, data),
  delete: (id) => api.delete(`/api/tasks/${id}`),
};

export const dashboardAPI = {
  getSummary: () => api.get("/api/dashboard/summary"),
};

export const workLogAPI = {
  getAll: (params) => api.get("/api/work-logs", { params }),
  create: (data) => api.post("/api/work-logs", data),
  update: (id, data) => api.patch(`/api/work-logs/${id}`, data),
  delete: (id) => api.delete(`/api/work-logs/${id}`),
};

export const snippetAPI = {
  getAll: () => api.get("/api/snippets"),
  create: (data) => api.post("/api/snippets", data),
  update: (id, data) => api.patch(`/api/snippets/${id}`, data),
  delete: (id) => api.delete(`/api/snippets/${id}`),
};

export const bugAPI = {
  getAll: () => api.get("/api/bugs"),
  getAssignees: () => api.get("/api/bugs/assignees"),
  create: (data) => api.post("/api/bugs", data),
  update: (id, data) => api.patch(`/api/bugs/${id}`, data),
  delete: (id) => api.delete(`/api/bugs/${id}`),
};

export const productivityAPI = {
  predictScore: (data) =>
    api.post("/api/ml/productivity-score/predict", data),
};

export const adminAPI = {
  getUsers: () => api.get("/api/admin/users"),
  updateRole: (userId, role) =>
    api.patch("/api/admin/users/" + userId + "/role", { role }),
  setUserTeam: (userId, team_id) =>
    api.patch("/api/admin/users/" + userId + "/team", { team_id }),
  getTeams: () => api.get("/api/admin/teams"),
  createTeam: (name) => api.post("/api/admin/teams", { name }),
  setTeamLeader: (teamId, leader_id) =>
    api.patch("/api/admin/teams/" + teamId + "/leader", { leader_id }),
  setProjectTeam: (projectId, team_id) =>
    api.patch("/api/admin/projects/" + projectId + "/team", { team_id }),
};

export const teamAPI = {
  getOverview: () => api.get("/api/team/overview"),
  assignProjectOwner: (projectId, owner_id) =>
    api.patch("/api/team/projects/" + projectId + "/owner", { owner_id }),
  assignTask: (taskId, assignee_id) =>
    api.patch("/api/team/tasks/" + taskId + "/assignee", { assignee_id }),
};

export const notificationAPI = {
  getAll: () => api.get("/api/notifications"),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`),
  markAllRead: () => api.patch("/api/notifications/read-all"),
};
