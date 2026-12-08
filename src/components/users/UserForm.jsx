import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowUpRight, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialsOf } from "@/lib/formatters";

const ROLES = ["employee", "manager", "admin"];

// Same rules as the backend User model
const buildSchema = (mode) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Full name is required")
      .min(2, "Full name must be at least 2 characters")
      .max(60, "Full name must be at most 60 characters"),

    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .regex(/^\S+@\S+\.\S+$/, "Enter a valid email address"),

    // Required when creating. When editing, leave it empty to keep the old password.
    password:
      mode === "create"
        ? z.string().min(1, "Password is required").min(8, "Password must be at least 8 characters")
        : z.string().refine((v) => v === "" || v.length >= 8, "Password must be at least 8 characters"),

    role: z.string().refine((v) => ROLES.includes(v), "Invalid role"),
  });

/**
 * Props:
 *  - mode:     "create" | "edit"
 *  - user:     existing user (edit mode)
 *  - isAdmin:  only admins can choose a role
 *  - onSubmit: async (payload) => void  (throws on error)
 *  - onDone:   called after a successful save
 *  - onCancel: shows a Cancel button
 */
export default function UserForm({ mode = "create", user, isAdmin = false, onSubmit, onDone, onCancel }) {
  const [submitError, setSubmitError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const schema = useMemo(() => buildSchema(mode), [mode]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      password: "",
      role: user?.role ?? "employee",
    },
  });

  const values = watch();

  const submit = async (data) => {
    setSubmitError("");
    const payload = { name: data.name, email: data.email };
    if (data.password) payload.password = data.password;
    if (isAdmin) payload.role = data.role;

    try {
      await onSubmit(payload);
      onDone?.();
    } catch (err) {
      setSubmitError(err.message || "Could not save the user. Please try again.");
    }
  };

  const fieldClass =
    "h-11 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] text-[#292323] placeholder:text-[#A69B93] focus-visible:ring-2 focus-visible:ring-[#7B1D20]";
  const labelClass = "text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]";
  const errorClass = "text-xs text-red-700";

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submit)}
      className="mx-auto grid max-w-2xl grid-cols-1 gap-y-7 rounded-2xl border border-[#E5DDD5] bg-white p-6 shadow-2xs sm:p-8"
    >
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#7B1D20] text-base font-semibold text-white">
          {initialsOf(values.name) || "?"}
        </div>
        <div className="min-w-0">
          <p className="truncate font-serif text-2xl text-[#292323]">{values.name || "New team member"}</p>
          <p className="truncate text-xs text-[#9A7770]">{values.email || "email@example.com"}</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="name" className={labelClass}>01 / Full name</Label>
        <Input id="name" placeholder="Full name" autoComplete="name" {...register("name")} className={fieldClass} />
        {errors.name && <p className={errorClass}>{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="email" className={labelClass}>02 / Email</Label>
        <Input id="email" type="email" placeholder="name@company.com" autoComplete="email" {...register("email")} className={fieldClass} />
        {errors.email && <p className={errorClass}>{errors.email.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className={labelClass}>
          03 / Password{mode === "edit" && " (leave empty to keep the current one)"}
        </Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder={mode === "edit" ? "New password (optional)" : "At least 8 characters"}
            autoComplete="new-password"
            {...register("password")}
            className={`${fieldClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A7770] hover:text-[#7B1D20]"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.password && <p className={errorClass}>{errors.password.message}</p>}
      </div>

      {isAdmin && (
        <div className="space-y-3">
          <Label className={labelClass}>04 / Role</Label>
          <div className="grid grid-cols-3 gap-3">
            {ROLES.map((r) => (
              <label key={r} className="relative">
                <input type="radio" value={r} className="peer sr-only" {...register("role")} />
                <span className="flex cursor-pointer items-center justify-center rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-4 py-3 text-sm capitalize text-[#443532] transition hover:border-[#7B1D20] peer-checked:border-[#7B1D20] peer-checked:bg-[#7B1D20] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#7B1D20] peer-focus-visible:ring-offset-2">
                  {r}
                </span>
              </label>
            ))}
          </div>
          {errors.role && <p className={errorClass}>{errors.role.message}</p>}
        </div>
      )}

      {submitError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {submitError}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 flex-1 rounded-lg bg-[#7B1D20] text-white shadow-xs transition hover:bg-[#641619]"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={17} className="mr-2 animate-spin" /> Saving...
            </>
          ) : (
            <>
              {mode === "edit" ? "Save Changes" : "Create User"}
              <ArrowUpRight size={17} className="ml-2" />
            </>
          )}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
            className="h-11 rounded-lg border-[#DED4CB] sm:w-32"
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
