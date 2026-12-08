import { useCallback, useEffect, useState } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getEmployeeUsers, getUsers } from "@/services/userService";

// Loads users (all users for admin, employee list for manager)
export default function useUsers(enabled = true) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const role = getCurrentUser()?.role;

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      setError("");
      setUsers([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setUsers(role === "manager" ? await getEmployeeUsers() : await getUsers());
    } catch (err) {
      setError(err.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [enabled, role]);

  useEffect(() => {
    load();
  }, [load]);

  return { users, loading, error, reload: load };
}
