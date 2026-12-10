import { api } from "@/lib/api";

const toQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  });
  return query.toString();
};

export const getProjects = () => api("/projects");

export const getProjectsPage = (params) => api(`/projects?${toQuery(params)}`);

export const getProjectById = (id) => api(`/projects/${id}`);

export const createProject = (data) => api("/projects", { method: "POST", body: data });

export const updateProject = (id, data) => api(`/projects/${id}`, { method: "PUT", body: data });

export const deleteProject = (id) => api(`/projects/${id}`, { method: "DELETE" });
