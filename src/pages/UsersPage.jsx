import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import { getCurrentUser, getCurrentUserId } from "@/lib/auth";
import { formatDate, initialsOf } from "@/lib/formatters";
import { deleteProfileImage, uploadProfileImage } from "@/services/profileService";
import {
  deleteUser,
  getEmployeeUsers,
  getUsersPage,
  setUserStatus,
} from "@/services/userService";

const PAGE_SIZE = 9; // three rows of three cards

const roleStyle = {
  admin: "bg-[#7B1D20] text-white",
  manager: "bg-[#7B1D20]/10 text-[#7B1D20]",
  employee: "bg-[#E5DDD5] text-[#625758]",
};

const roleOptions = [
  ["", "All roles"],
  ["admin", "Admin"],
  ["manager", "Manager"],
  ["employee", "Employee"],
];

const statusOptions = [
  ["", "All"],
  ["active", "Active"],
  ["inactive", "Inactive"],
];

// Same limits as the backend (the backend checks them again)
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// A row of filter buttons
function FilterChips({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7770]">{label}</span>
      {options.map(([key, text]) => (
        <button
          key={key || "all"}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
            value === key
              ? "border-[#7B1D20] bg-[#7B1D20] text-white"
              : "border-[#E5DDD5] bg-white text-[#443532] hover:border-[#7B1D20]"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export default function UsersPage() {
  const navigate = useNavigate();
  const role = getCurrentUser()?.role;
  const myId = getCurrentUserId();
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const canView = isAdmin || isManager;

  // Filters and paging
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  // Data
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);

  // Actions
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toDeactivate, setToDeactivate] = useState(null);
  const [togglingId, setTogglingId] = useState("");
  const [actionError, setActionError] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileInputRef = useRef(null);

  // Wait until the person stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }

    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");
    try {
      let data;
      if (isAdmin) {
        data = await getUsersPage({
          search: debouncedSearch,
          role: roleFilter,
          status: statusFilter,
          page,
          limit: PAGE_SIZE,
        });
      } else {
        // Managers see the employee list (no paging needed, so search is done here)
        const list = await getEmployeeUsers();
        const q = debouncedSearch.toLowerCase();
        const filtered = q ? list.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q)) : list;
        data = { data: filtered, page: 1, total: filtered.length, totalPages: 1 };
      }

      if (requestId !== latestRequest.current) return; // a newer request replaced this one

      // The last user on the last page was removed: go back one page
      if (data.data.length === 0 && data.page > 1) {
        setPage(data.totalPages);
        return;
      }
      setResult(data);
    } catch (err) {
      if (requestId === latestRequest.current) setError(err.message || "Could not load users.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [canView, isAdmin, debouncedSearch, roleFilter, statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const filtersActive = Boolean(debouncedSearch || roleFilter || statusFilter);
  const canManage = (u) => isAdmin || u._id === myId; // same rule as the backend
  const isActive = (u) => u.isActive !== false; // older accounts have no value and count as active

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
      await load();
    } catch (err) {
      setToDelete(null);
      setActionError(err.message || "Could not delete the user.");
    } finally {
      setDeleting(false);
    }
  };

  // Activate or deactivate an account (admin only)
  const changeStatus = async (user, nextActive) => {
    setTogglingId(user._id);
    setActionError("");
    try {
      await setUserStatus(user._id, nextActive);
      setToDeactivate(null);
      await load();
    } catch (err) {
      setToDeactivate(null);
      setActionError(err.message || "Could not change the account status.");
    } finally {
      setTogglingId("");
    }
  };

  // Reactivating is safe, so it happens at once. Deactivating asks first.
  const handleToggle = (user) => {
    if (isActive(user)) setToDeactivate(user);
    else changeStatus(user, true);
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
      await load();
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
      await load();
    } catch (err) {
      setActionError(err.message || "Could not remove the image.");
    } finally {
      setPhotoBusy(false);
    }
  };

  if (!canView) {
    return (
      <>
        <PageHeader eyebrow="Workspace / Team" title="Our" accent="team." />
        <ErrorState message="You do not have access to this page." />
      </>
    );
  }

  const firstLoad = loading && result.data.length === 0;
  const from = result.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = from + result.data.length - 1;

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Team"
        title="Our"
        accent="team."
        description={
          !error
            ? `${result.total} ${isManager ? "employee" : "team member"}${result.total === 1 ? "" : "s"}${filtersActive ? " match your filters" : ""}.`
            : "Manage your team members."
        }
      >
        <Button
          onClick={load}
          disabled={loading}
          variant="outline"
          className="rounded-lg border-[#DED4CB] bg-white text-[#7B1D20] hover:bg-[#F6F2ED]"
        >
          <RefreshCw size={15} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
        {isAdmin && (
          <Button asChild className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]">
            <Link to="/users/new">
              <Plus size={15} className="mr-1.5" /> New user
            </Link>
          </Button>
        )}
      </PageHeader>

      {/* Hidden file picker, opened by the "Change photo" button */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Search and filters */}
      <div className="mb-6 space-y-4 rounded-2xl border border-[#E5DDD5] bg-white p-4 shadow-2xs">
        <div className="relative w-full sm:max-w-sm">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A7770]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            aria-label="Search users"
            className="h-10 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] pl-9 text-[#292323]"
          />
        </div>

        {isAdmin && (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-8">
            <FilterChips label="Role" options={roleOptions} value={roleFilter} onChange={changeFilter(setRoleFilter)} />
            <FilterChips label="Status" options={statusOptions} value={statusFilter} onChange={changeFilter(setStatusFilter)} />
          </div>
        )}
      </div>

      {actionError && (
        <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {actionError}
        </p>
      )}

      {firstLoad && <LoadingState text="Loading team..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && result.total === 0 && (
        <EmptyState message={filtersActive ? "No users match your search or filters." : "No users yet."}>
          {filtersActive && (
            <Button variant="outline" onClick={clearFilters} className="rounded-lg border-[#DED4CB] text-[#7B1D20]">
              Clear filters
            </Button>
          )}
        </EmptyState>
      )}

      {!error && result.data.length > 0 && (
        <div
          className={`grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
            loading ? "pointer-events-none opacity-60" : ""
          }`}
        >
          {result.data.map((u) => {
            const active = isActive(u);
            return (
              <Card
                key={u._id}
                className={`rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  active ? "" : "bg-[#FAF7F4] opacity-80"
                }`}
              >
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-center gap-4">
                    {u.profileImage?.url ? (
                      <img
                        src={u.profileImage.url}
                        alt={`${u.name}'s profile`}
                        className={`h-12 w-12 shrink-0 rounded-full object-cover ${active ? "" : "grayscale"}`}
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
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${roleStyle[u.role] ?? roleStyle.employee}`}>
                          {u.role}
                        </span>
                        {!active && (
                          <span className="inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-red-700">
                            Inactive
                          </span>
                        )}
                      </div>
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

                  {/* Activate / deactivate: admins only, never on your own account */}
                  {isAdmin && u._id !== myId && (
                    <div className="flex items-center justify-between rounded-xl border border-[#EFE8E1] bg-[#FAF7F4] px-3 py-2">
                      <span className="text-xs font-medium text-[#443532]">
                        {active ? "Account active" : "Account inactive"}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={active}
                        aria-label={active ? `Deactivate ${u.name}` : `Activate ${u.name}`}
                        disabled={togglingId === u._id}
                        onClick={() => handleToggle(u)}
                        className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${
                          active ? "bg-[#7B1D20]" : "bg-[#CFC2B9]"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                            active ? "left-[22px]" : "left-0.5"
                          }`}
                        />
                      </button>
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
            );
          })}
        </div>
      )}

      {/* Pagination (admin) */}
      {isAdmin && !error && result.total > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#746967]">
            Showing {from} to {to} of {result.total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="h-9 rounded-lg border-[#DED4CB] bg-white text-xs text-[#7B1D20]"
            >
              <ChevronLeft size={14} className="mr-1" /> Previous
            </Button>
            <span className="px-2 text-xs text-[#443532]">
              Page {page} of {result.totalPages}
            </span>
            <Button
              variant="outline"
              disabled={page >= result.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="h-9 rounded-lg border-[#DED4CB] bg-white text-xs text-[#7B1D20]"
            >
              Next <ChevronRight size={14} className="ml-1" />
            </Button>
          </div>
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

      <ConfirmDialog
        open={Boolean(toDeactivate)}
        title="Deactivate this account?"
        message={
          toDeactivate
            ? `${toDeactivate.name} will not be able to log in, and any open session stops working. You can activate the account again at any time.`
            : ""
        }
        confirmText="Deactivate"
        loading={Boolean(toDeactivate) && togglingId === toDeactivate._id}
        onConfirm={() => changeStatus(toDeactivate, false)}
        onCancel={() => setToDeactivate(null)}
      />
    </>
  );
}