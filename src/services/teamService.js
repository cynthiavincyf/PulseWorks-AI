import { api } from "@/lib/api";

export const getTeams = () => api("/teams");

export const createTeam = (data) => api("/teams", { method: "POST", body: data });

export const updateTeam = (id, data) => api(`/teams/${id}`, { method: "PUT", body: data });

export const deleteTeam = (id) => api(`/teams/${id}`, { method: "DELETE" });
