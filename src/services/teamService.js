import { api } from "@/lib/api";

export const getTeams = (search = "") =>
  api(search ? `/teams?search=${encodeURIComponent(search)}` : "/teams");

export const getTeamById = (id) => api(`/teams/${id}`);

export const createTeam = (data) => api("/teams", { method: "POST", body: data });

export const updateTeam = (id, data) => api(`/teams/${id}`, { method: "PUT", body: data });

export const addTeamMember = (teamId, userId) =>
  api(`/teams/${teamId}/members`, { method: "POST", body: { userId } });

export const removeTeamMember = (teamId, userId) =>
  api(`/teams/${teamId}/members/${userId}`, { method: "DELETE" });

export const deleteTeam = (id) => api(`/teams/${id}`, { method: "DELETE" });
