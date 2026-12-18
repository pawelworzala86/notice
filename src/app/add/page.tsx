"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function AddListingPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);

    const response = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        category: form.get("category"),
        tags: String(form.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
        location: {
          type: "Point",
          coordinates: [Number(form.get("lng")), Number(form.get("lat"))],
        },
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
        <div className="coordinate-grid">
          <label>Długość geograficzna (lng)<input name="lng" type="number" step="0.000001" min="-180" max="180" defaultValue="21.0122" required /></label>
          <label>Szerokość geograficzna (lat)<input name="lat" type="number" step="0.000001" min="-90" max="90" defaultValue="52.2297" required /></label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Opublikuj"}</button>
      </form>
    </main>
  );
}
