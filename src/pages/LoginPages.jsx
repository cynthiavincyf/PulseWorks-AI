import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowUpRight, Check, ShieldCheck, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import AuthLayout from "@/components/AuthLayout";
import { api } from "@/lib/api";

export default function LoginPage() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      localStorage.removeItem("token");
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate(data.user.role === "admin" ? "/dashboard" : "/tasks");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Your workspace awaits"
      title={
        <>
          Make room for
          <br />
          <span className="italic text-[#E8C8B9]">meaningful work.</span>
        </>
      }
      description="Your tasks, your team, your progress. Everything comes together in one focused workspace."
      footer={
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
              <Users size={15} />
            </div>
            <p className="text-xs text-[#F0DCD5]/90">
              <span className="font-semibold text-white">Employees:</span> View all tasks & manage your own
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
              <ShieldCheck size={15} />
            </div>
            <p className="text-xs text-[#F0DCD5]/90">
              <span className="font-semibold text-white">Admins:</span> Assign tasks & build shared teams
            </p>
          </div>
        </div>
      }
    >
      <div className="mb-7">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
          Welcome back
        </p>
        <h2 className="font-serif text-4xl text-[#292323]">Sign in.</h2>
        <p className="mt-2.5 text-sm leading-6 text-[#776D68]">
          Sign in with your account. We’ll take you straight to your dashboard or task board.
        </p>
      </div>

      <Card className="border-0 bg-transparent shadow-none">
        <CardHeader className="hidden">
          <CardTitle>Login</CardTitle>
          <CardDescription>Sign in to your account</CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-[#413735]">
                Email Address
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl border-[#E5DDD5] bg-[#FAF7F4] text-[#292323] placeholder:text-[#A69A94] focus-visible:bg-white focus-visible:ring-[#7B1D20]"
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-[#413735]">
                Password
              </Label>

              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 rounded-xl border-[#E5DDD5] bg-[#FAF7F4] pr-12 text-[#292323] placeholder:text-[#A69A94] focus-visible:bg-white focus-visible:ring-[#7B1D20]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#887A74] transition hover:text-[#7B1D20]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Remember and Forgot Password */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-[#776D68]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#7B1D20]"
                />
                Remember me
              </label>

              <Link
                to="/forgot-password"
                className="font-medium text-[#7B1D20] transition hover:text-[#581215] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            {/* Server error */}
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-[#7B1D20] text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#641619] hover:shadow-md"
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <ArrowUpRight size={17} className="ml-2" />}
            </Button>
          </form>

          <div className="mt-7 flex items-center justify-center gap-1.5 border-t border-[#EFEAE4] pt-6 text-sm text-[#776D68]">
            <span>New to PulseWorks?</span>
            <Link
              to="/register"
              className="inline-flex items-center gap-1 font-semibold text-[#7B1D20] transition hover:text-[#581215] hover:underline"
            >
              Create an account <Check size={14} className="hidden" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
