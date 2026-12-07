import { api } from "@/lib/api";

// Upload or replace your profile image
export const uploadProfileImage = (file) => {
  const formData = new FormData();
  formData.append("image", file); // the backend expects the field name "image"

  return api("/profile/image", {
    method: "POST",
    body: formData,
    headers: { "Content-Type": "multipart/form-data" },
  });
};

// Delete your profile image
export const deleteProfileImage = () => api("/profile/image", { method: "DELETE" });