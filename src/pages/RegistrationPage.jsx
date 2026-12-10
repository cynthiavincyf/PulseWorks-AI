import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowUpRight, Users, Layers, CheckCircle2 } from "lucide-react";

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

const inputClass =
  "h-11 rounded-xl border-[#E5DDD5] bg-[#FAF7F4] text-[#292323] placeholder:text-[#A69A94] focus-visible:bg-white focus-visible:ring-[#7B1D20]";
const labelClass = "text-xs font-semibold uppercase tracking-wider text-[#413735]";
const eyeClass =
  "absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#887A74] transition hover:text-[#7B1D20]";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const strongLength = password.length >= 8;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) return;

    setLoading(true);
    try {
      const data = await api("/auth/register", {
        method: "POST",
        body: { name: fullName.trim(), email: email.trim(), password },
      });
      localStorage.removeItem("token");
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const highlights = [
    { icon: Users, text: "Collaborate across shared tasks & teams" },
    { icon: CheckCircle2, text: "Track status, priority & deadlines" },
    { icon: Layers, text: "Keep everything organised in one place" },
  ];

  return (
    <AuthLayout
      minHeight="md:min-h-[750px]"
      eyebrow="Begin something better"
      title={
        <>
          Every great
          <br />
          workflow starts
          <br />
          <span className="italic text-[#E8C8B9]">somewhere.</span>
        </>
      }
      description="Create your employee account, join your team, and stay aligned on every task."
      footer={
        <div className="space-y-4">
          {highlights.map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <Icon size={15} />
              </div>
              <span className="text-xs text-[#F0DCD5]/90">{text}</span>
            </div>
          ))}
        </div>
      }
    >
      <div className="mb-7">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
          Get started
        </p>
        <h2 className="font-serif text-4xl text-[#292323]">Create account.</h2>
        <p className="mt-2.5 text-sm leading-6 text-[#776D68]">
          Set up your workspace account in seconds.
        </p>
      </div>

      <Card className="border-0 bg-transparent shadow-none">
        <CardHeader className="hidden">
          <CardTitle>Create an account</CardTitle>
          <CardDescription>Join PulseWorks AI</CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label htmlFor="fullname" className={labelClass}>Full Name</Label>
              <Input
                id="fullname"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className={labelClass}>Email Address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className={labelClass}>Password</Label>
                {password.length > 0 && (
                  <span className={`text-[11px] font-medium ${strongLength ? "text-emerald-700" : "text-[#9A7770]"}`}>
                    {strongLength ? "8+ chars ✓" : `${password.length}/8 chars`}
                  </span>
                )}
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={eyeClass}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className={labelClass}>
                Confirm Password
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm your password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  aria-invalid={mismatch}
                  className={`${inputClass} pr-12 ${
                    mismatch ? "border-red-500 focus-visible:ring-red-500" : ""
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className={eyeClass}
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {mismatch && (
                <p className="text-xs text-red-700">Passwords do not match.</p>
              )}
            </div>

            {/* Server error */}
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={mismatch || loading}
              className="mt-2 h-11 w-full rounded-xl bg-[#7B1D20] text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#641619] hover:shadow-md"
            >
              {loading ? "Creating account..." : "Create Account"}
              {!loading && <ArrowUpRight size={17} className="ml-2" />}
            </Button>
          </form>

          <div className="mt-7 border-t border-[#EFEAE4] pt-6 text-center">
            <p className="text-sm text-[#776D68]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#7B1D20] transition hover:text-[#581215] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
