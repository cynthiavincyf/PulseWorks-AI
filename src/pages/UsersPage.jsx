import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Mail, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import useUsers from "@/hooks/useUsers";
import { getCurrentUserId } from "@/lib/auth";
import { formatDate, initialsOf } from "@/lib/formatters";
import { deleteProfileImage, uploadProfileImage } from "@/services/profileService";
import { deleteUser } from "@/services/userService";

const roleStyle = {
  admin: "bg-[#7B1D20] text-white",
  manager: "bg-[#7B1D20]/10 text-[#7B1D20]",
  employee: "bg-[#E5DDD5] text-[#625758]",
};

// Same limits as the backend (the backend checks them again)
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function UsersPage() {
  const navigate = useNavigate();
  const { users, loading, error, reload } = useUsers();
  const [query, setQuery] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileInputRef = useRef(null);

  const myId = getCurrentUserId();
  const me = users.find((u) => u._id === myId);
  const isAdmin = me?.role === "admin";
  const canManage = (u) => isAdmin || u._id === myId; // same rule as the backend

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(q));
  }, [users, query]);

  const confirmDelete = async () => {
    setDeleting(true);
    setActionError("");
    try {
      await deleteUser(toDelete._id);
      if (toDelete._id === myId) {
        // You deleted your own account, so log out
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }
      setToDelete(null);
      await reload();
    } catch (err) {
      setToDelete(null);
      setActionError(err.message || "Could not delete the user.");
    } finally {
      setDeleting(false);
    }
  };

  // Runs when you pick a file for your profile photo
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets you choose the same file again later
    if (!file) return;

    setActionError("");
    if (!IMAGE_TYPES.includes(file.type)) {
      setActionError("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setActionError("The image is too large. The maximum size is 2 MB.");
      return;
    }

    setPhotoBusy(true);
    try {
      await uploadProfileImage(file);
      await reload();
    } catch (err) {
      setActionError(err.message || "Could not upload the image.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setActionError("");
    setPhotoBusy(true);
    try {
      await deleteProfileImage();
      await reload();
    } catch (err) {
      setActionError(err.message || "Could not remove the image.");
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Team"
        title="Our"
        accent="team."
        description={!loading && !error ? `${users.length} team member${users.length === 1 ? "" : "s"}.` : "Manage your team members."}
      >
        <Button
          onClick={reload}
          disabled={loading}
          variant="outline"
          className="rounded-lg border-[#DED4CB] bg-white text-[#7B1D20] hover:bg-[#F6F2ED]"
        >
          <RefreshCw size={15} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
        <Button asChild className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]">
          <Link to="/users/new">
            <Plus size={15} className="mr-1.5" /> New user
          </Link>
        </Button>
      </PageHeader>

      {/* Hidden file picker, opened by the "Change photo" button */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="relative mb-6 w-full sm:max-w-xs">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A7770]" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, email or role"
          aria-label="Search users"
          className="h-10 rounded-lg border-[#E5DDD5] bg-white pl-9 text-[#292323]"
        />
      </div>

      {actionError && (
        <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {actionError}
        </p>
      )}

      {loading && <LoadingState text="Loading team..." />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && users.length === 0 && <EmptyState message="No users yet." />}
      {!loading && !error && users.length > 0 && visible.length === 0 && (
        <EmptyState message="No users match your search." />
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((u) => (
            <Card key={u._id} className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center gap-4">
                  {u.profileImage?.url ? (
                    <img
                      src={u.profileImage.url}
                      alt={`${u.name}'s profile`}
                      className="h-12 w-12 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#7B1D20] text-sm font-semibold text-white">
                      {initialsOf(u.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate font-serif text-xl text-[#292323]">
                      {u.name}
                      {u._id === myId && <span className="ml-2 text-xs font-sans text-[#9A7770]">(you)</span>}
                    </h2>
                    <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${roleStyle[u.role] ?? roleStyle.employee}`}>
                      {u.role}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 text-sm text-[#5C514D]">
                  <li className="flex items-center gap-2">
                    <Mail size={15} className="shrink-0 text-[#7B1D20]" />
                    <span className="truncate">{u.email}</span>
                  </li>
                </ul>

                {/* Photo controls: only on your own card */}
                {u._id === myId && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={photoBusy}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 py-1.5 text-xs font-medium text-[#7B1D20] transition hover:border-[#7B1D20] disabled:opacity-50"
                    >
                      <Camera size={14} />
                      {photoBusy ? "Working..." : u.profileImage?.url ? "Change photo" : "Add photo"}
                    </button>
                    {u.profileImage?.url && (
                      <button
                        onClick={handleRemovePhoto}
                        disabled={photoBusy}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 py-1.5 text-xs font-medium text-[#625758] transition hover:border-[#7B1D20] disabled:opacity-50"
                      >
                        <X size={14} /> Remove photo
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-[#F0EAE3] pt-4">
                  <span className="text-xs text-[#9A7770]">
                    {u.createdAt ? `Joined ${formatDate(String(u.createdAt).slice(0, 10))}` : ""}
                  </span>
                  {canManage(u) && (
                    <div className="flex items-center gap-1">
                      <Link
                        to={`/users/${u._id}/edit`}
                        aria-label={`Edit ${u.name}`}
                        className="rounded-lg p-2 text-[#7B1D20] transition hover:bg-[#7B1D20]/10"
                      >
                        <Pencil size={15} />
                      </Link>
                      <button
                        onClick={() => setToDelete(u)}
                        aria-label={`Delete ${u.name}`}
                        className="rounded-lg p-2 text-[#7B1D20] transition hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this user?"
        message={
          toDelete
            ? toDelete._id === myId
              ? "This will delete your own account and log you out."
              : `"${toDelete.name}" will be removed. Tasks assigned to them will show as Unassigned. This cannot be undone.`
            : ""
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}