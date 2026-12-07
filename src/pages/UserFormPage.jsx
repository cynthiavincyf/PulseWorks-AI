import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/States";
import UserForm from "@/components/users/UserForm";
import useUsers from "@/hooks/useUsers";
import { getCurrentUserId } from "@/lib/auth";
import { createUser, getUserById, updateUser } from "@/services/userService";

// One page for both /users/new (mode="create") and /users/:id/edit (mode="edit")
export default function UserFormPage({ mode = "create" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { users, loading: usersLoading, error: usersError, reload } = useUsers();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(mode === "edit");
  const [error, setError] = useState("");

  const loadUser = useCallback(async () => {
    if (mode !== "edit") return;
    setLoading(true);
    setError("");
    try {
      setUser(await getUserById(id));
    } catch (err) {
      setError(err.message || "Could not load this user.");
    } finally {
      setLoading(false);
    }
  }, [id, mode]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const myId = getCurrentUserId();
  const me = users.find((u) => u._id === myId);
  const isAdmin = me?.role === "admin";
  const notAllowed = mode === "edit" && !isAdmin && id !== myId;

  const retry = () => {
    if (error) loadUser();
    if (usersError) reload();
  };

  const busy = loading || usersLoading;
  const failure = error || usersError;

  return (
    <>
      <PageHeader
        eyebrow={mode === "edit" ? "Workspace / Edit user" : "Workspace / New user"}
        title={mode === "edit" ? "Edit" : "Add a"}
        accent={mode === "edit" ? "user." : "team member."}
        description={
          mode === "edit"
            ? "Update the details and save your changes."
            : "Create an account for a new team member."
        }
      />

      {busy && <LoadingState text="Loading..." />}
      {!busy && failure && <ErrorState message={failure} onRetry={retry} />}
      {!busy && !failure && notAllowed && (
        <ErrorState message="You can only edit your own account." />
      )}
      {!busy && !failure && !notAllowed && (mode === "create" || user) && (
        <UserForm
          key={user?._id ?? "new"}
          mode={mode}
          user={user}
          isAdmin={isAdmin}
          onSubmit={(data) => (mode === "edit" ? updateUser(id, data) : createUser(data))}
          onDone={() => navigate("/users")}
          onCancel={() => navigate("/users")}
        />
      )}
    </>
  );
}
