import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { BrandMark } from "../components/BrandMark";

const authSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.")
});

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const title = mode === "login" ? "Sign in" : "Create account";
  const alternate = useMemo(
    () =>
      mode === "login"
        ? { label: "Need an account?", to: "/register", action: "Create one" }
        : { label: "Already tracking?", to: "/login", action: "Sign in" },
    [mode]
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError("");
    const parsed = authSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }
    setErrors({});
    setIsSubmitting(true);
    try {
      if (mode === "login") await login(parsed.data.email, parsed.data.password);
      else await register(parsed.data.email, parsed.data.password);
      navigate("/app/pipeline", { replace: true });
    } catch (error) {
      setServerError(error instanceof ApiError ? error.message : "Authentication failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-heading">
          <BrandMark />
          <h1>{title}</h1>
          <p>Track every company, stage, result, and lesson in one focused workspace.</p>
        </div>
        {serverError ? <div className="form-alert">{serverError}</div> : null}
        <label>
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
          {errors.email ? <span className="field-error">{errors.email}</span> : null}
        </label>
        <label>
          Password
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
          {errors.password ? <span className="field-error">{errors.password}</span> : null}
        </label>
        <button className="primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Working..." : title}
        </button>
        <p className="auth-switch">
          {alternate.label} <Link to={alternate.to}>{alternate.action}</Link>
        </p>
      </form>
    </main>
  );
}
