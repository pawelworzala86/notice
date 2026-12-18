"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { GeoPoint } from "@/types/listing";
import { LocationPickerLoader } from "@/components/map/LocationPickerLoader";

export default function AddListingPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me").then((response) => {
      if (!response.ok) router.push("/auth");
      else setCheckingAuth(false);
    });
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);

    if (!location) {
      setError("Wybierz lokalizację klikając w mapę.");
      setSaving(false);
      return;
    }

    const response = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        category: form.get("category"),
        tags: String(form.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
        location,
      }),
    });

    if (!response.ok) {
      const result = await response.json() as { error?: string };
      setError(result.error ?? "Nie udało się zapisać ogłoszenia.");
      setSaving(false);
      return;
    }

    router.push("/");
  }

  if (checkingAuth) return <main className="app-loading">Sprawdzanie logowania...</main>;

  return (
    <main className="form-page">
      <button className="back-button" onClick={() => router.push("/")}>← Wróć</button>
      <form className="listing-form" onSubmit={submit}>
        <h1>Dodaj ogłoszenie</h1>
        <label>Tytuł<input name="title" required /></label>
        <label>Opis<textarea name="description" required /></label>
        <label>
          Kategoria
          <select name="category" required defaultValue="IT">
            <option>IT</option>
            <option>Design</option>
            <option>Marketing</option>
            <option>Sprzedaż</option>
          </select>
        </label>
        <label>Tagi (oddzielone przecinkami)<input name="tags" placeholder="React, TypeScript" /></label>
        <fieldset className="location-field">
          <legend>Lokalizacja</legend>
          <p>Kliknij w mapę, aby ustawić pozycję markerem.</p>
          <LocationPickerLoader value={location} onChange={setLocation} />
          {location ? (
            <div className="location-value">
              {location.coordinates[1].toFixed(6)}, {location.coordinates[0].toFixed(6)}
            </div>
          ) : (
            <div className="location-value muted">Nie wybrano lokalizacji</div>
          )}
        </fieldset>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Opublikuj"}</button>
      </form>
    </main>
  );
}
