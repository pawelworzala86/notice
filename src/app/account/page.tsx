"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { IListing } from "@/types/listing";

type User = { _id: string; email: string; role: "super_admin" | "user"; phone?: string; phoneVisible: boolean };
type UserPreview = User & { createdAt: string };

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [listings, setListings] = useState<IListing[]>([]);
  const [users, setUsers] = useState<UserPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        if (!response.ok) {
          router.push("/auth");
          return null;
        }
        return response.json() as Promise<{ user: User }>;
      })
      .then(async (result) => {
        if (!result) return;
        setUser(result.user);
        const listingsResponse = await fetch("/api/listings?mine=1");
        if (listingsResponse.ok) setListings(await listingsResponse.json() as IListing[]);
        if (result.user.role === "super_admin") {
          const usersResponse = await fetch("/api/admin/users");
          if (usersResponse.ok) setUsers(await usersResponse.json() as UserPreview[]);
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: form.get("phone"),
        phoneVisible: form.get("phoneVisible") === "on",
      }),
    });
    const result = await response.json() as { user?: User; error?: string };
    if (!response.ok) setError(result.error ?? "Nie udało się zapisać ustawień.");
    else setUser(result.user ?? null);
    setSaving(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  if (loading) return <main className="app-loading">Ładowanie...</main>;
  if (!user) return null;

  return (
    <main className="account-page">
      <header className="account-header">
        <button className="back-button" onClick={() => router.push("/")}>← Wróć do ogłoszeń</button>
        <button className="logout-button" onClick={logout}>Wyloguj</button>
      </header>
      <div className="account-grid">
        <section>
          <h1>Moje konto</h1>
          <p className="account-email">{user.email}</p>
          <p className="role-badge">{user.role === "super_admin" ? "Super-administrator" : "Użytkownik"}</p>
          <form className="settings-form" onSubmit={saveSettings}>
            <h2>Ustawienia kontaktu</h2>
            <label>Numer telefonu<input name="phone" type="tel" defaultValue={user.phone ?? ""} /></label>
            <label className="checkbox-label"><input name="phoneVisible" type="checkbox" defaultChecked={user.phoneVisible} /> Pokaż numer w moich ogłoszeniach</label>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Zapisz ustawienia"}</button>
          </form>
        </section>
        <section className="account-listings">
          <h2>{user.role === "super_admin" ? "Podgląd wszystkich ogłoszeń" : "Moje ogłoszenia"} ({listings.length})</h2>
          {listings.map((listing) => (
            <article className="account-listing" key={listing._id}>
              <div><strong>{listing.title}</strong><span>{listing.category}</span></div>
              <p>{listing.ownerEmail}{listing.ownerPhone ? ` · ${listing.ownerPhone}` : ""}</p>
            </article>
          ))}
          {listings.length === 0 && <p className="muted">Brak ogłoszeń.</p>}
        </section>
        {user.role === "super_admin" && (
          <section className="account-users">
            <h2>Użytkownicy ({users.length})</h2>
            {users.map((item) => (
              <article className="account-user" key={item._id}>
                <strong>{item.email}</strong>
                <span>{item.role === "super_admin" ? "Super-administrator" : "Użytkownik"}</span>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
