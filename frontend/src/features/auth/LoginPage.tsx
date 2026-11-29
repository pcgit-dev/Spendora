import { useState, type FormEvent } from "react";

import { Navigate } from "react-router";

import { Wallet, ShieldCheck, CheckCircle, Loader2 } from "lucide-react";

import { useAuth } from "../../auth/useAuth";

import { getApiErrorMessage } from "../../api/client";

export default function LoginPage() {
  const { user, login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    const destination =
      user.role === "FINANCE"
        ? "/finance"
        : user.role === "MANAGER" || user.role === "APPROVER"
          ? "/approvals"
          : "/dashboard";

    return <Navigate to={destination} replace />;
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left branding section */}

      <div
        className="hidden lg:flex flex-col
        justify-between bg-[#172554] text-white p-16"
      >
        <div className="flex items-center gap-3">
          <Wallet size={34} />

          <span className="text-3xl font-semibold">Spendora</span>
        </div>

        <div className="space-y-8">
          <h1
            className="text-5xl font-semibold
            leading-tight"
          >
            Smarter spending.
            <br />
            Better control.
          </h1>

          <p className="text-slate-300 text-lg">
            Manage expenditure requests, approvals and financial commitments in
            one place.
          </p>

          <div className="space-y-4">
            {[
              "Streamlined approvals",
              "Financial transparency",
              "Complete audit history",
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3">
                <CheckCircle className="text-blue-300" size={20} />

                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-400">
          Corporate Spend Management Platform
        </p>
      </div>

      {/* Right login section */}

      <div
        className="flex items-center
        justify-center bg-slate-50 p-6"
      >
        <div
          className="w-full max-w-md
          bg-white border border-slate-200
          rounded-xl p-8 shadow-sm"
        >
          <div
            className="flex items-center
            gap-2 mb-6 text-blue-700"
          >
            <Wallet size={26} />

            <span className="text-xl font-semibold">Spendora</span>
          </div>

          <h2
            className="text-3xl font-semibold
            text-slate-900"
          >
            Welcome back
          </h2>

          <p className="text-slate-500 mt-2 mb-8">
            Sign in to your Spendora account.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm
                  font-medium mb-2"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your work email"
                autoComplete="username"
                required
                className="w-full border
                  border-slate-300 rounded-lg
                  px-4 py-3 outline-none
                  focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm
                  font-medium mb-2"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="w-full border
                  border-slate-300 rounded-lg
                  px-4 py-3 outline-none
                  focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="bg-red-50 border
                  border-red-200 rounded-lg
                  p-3 text-red-700 text-sm"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center
                justify-center gap-2 rounded-lg
                bg-blue-600 hover:bg-blue-700
                text-white py-3 font-medium
                disabled:opacity-60"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}

              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div
            className="flex items-center
            justify-center gap-2 text-xs
            text-slate-500 mt-6"
          >
            <ShieldCheck size={15} />
            Secure account access
          </div>
        </div>
      </div>
    </div>
  );
}
