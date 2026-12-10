import { api } from "@/lib/api";

export const getActivities = (limit = 20) => api(`/activities?limit=${limit}`);

export const getNotifications = (limit = 25) => api(`/notifications?limit=${limit}`);

export const markNotificationRead = (id) =>
  api(`/notifications/${id}/read`, { method: "PUT" });

export const markAllNotificationsRead = () =>
  api("/notifications/read-all", { method: "PUT" });
