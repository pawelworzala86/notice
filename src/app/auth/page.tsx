"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body: Record<string, unknown> = {
      email: form.get("email"),
      password: form.get("password"),
    };
    if (mode === "register") {
      body.phone = form.get("phone");
      body.phoneVisible = form.get("phoneVisible") === "on";
    }

    const response = await fetch(`/api/auth/${mode === "login" ? "login" : "register"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) {
      setError(result.error ?? "Nie udało się kontynuować.");
      setSaving(false);
      return;
    }
    router.push("/account");
  }

  return (
    <main className="form-page auth-page">
      <form className="listing-form" onSubmit={submit}>
        <h1>{mode === "login" ? "Zaloguj się" : "Utwórz konto"}</h1>
        <div className="auth-tabs">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Logowanie</button>
          <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Rejestracja</button>
        </div>
        <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
        <label>Hasło<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : undefined} required /></label>
        {mode === "register" && (
          <>
            <label>Numer telefonu (opcjonalnie)<input name="phone" type="tel" autoComplete="tel" /></label>
            <label className="checkbox-label"><input name="phoneVisible" type="checkbox" /> Pokaż numer telefonu w moich ogłoszeniach</label>
          </>
        )}
        {error && <p className="form-error">{error}</p>}
        <button type="submit" disabled={saving}>{saving ? "Proszę czekać..." : mode === "login" ? "Zaloguj" : "Zarejestruj"}</button>
      </form>
    </main>
  );
}
