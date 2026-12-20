"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { CategoryGroup, TaxonomyCategory, GeoPoint } from "@/types/listing";
import { LocationPickerLoader } from "@/components/map/LocationPickerLoader";

export default function AddListingPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [categoryGroups, setCategoryGroups] = useState<CategoryGroup[]>([]);
  const [taxonomyCategories, setTaxonomyCategories] = useState<TaxonomyCategory[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<Record<string, string[]>>({});
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/category-groups"),
      fetch("/api/categories"),
    ]).then(async ([authResponse, groupsResponse, categoriesResponse]) => {
      if (!authResponse.ok) {
        router.push("/auth");
        return;
      }
      setCheckingAuth(false);
      if (groupsResponse.ok) setCategoryGroups(await groupsResponse.json() as CategoryGroup[]);
      if (categoriesResponse.ok) setTaxonomyCategories(await categoriesResponse.json() as TaxonomyCategory[]);
    });
  }, [router]);

  function toggleCategory(group: string, option: string) {
    setSelectedCategories((current) => {
      const selected = current[group] ?? [];
      const next = selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option];
      return { ...current, [group]: next };
    });
  }

  function addTag() {
    const tag = tagInput.trim();
    if (!tag || tags.includes(tag)) return;
    setTags((current) => [...current, tag]);
    setTagInput("");
  }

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
        tags,
        categories: selectedCategories,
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
    <main className="form-page add-page">
      <button className="back-button" onClick={() => router.push("/")}>← Wróć</button>
      <form className="listing-form" onSubmit={submit}>
        <h1>Dodaj ogłoszenie</h1>
        <label>Tytuł<input name="title" required /></label>
        <label>Opis<textarea name="description" required /></label>
        <label>
          Kategoria
          <select name="category" required defaultValue={taxonomyCategories[0]?.name ?? ""}>
            {taxonomyCategories.length === 0 && <option value="">Najpierw dodaj kategorię</option>}
            {taxonomyCategories.map((category) => (
              <option key={category._id ?? category.name} value={category.name}>{category.name}</option>
            ))}
          </select>
        </label>
        {categoryGroups.length > 0 && (
          <fieldset className="category-groups">
            <legend>Atrybuty</legend>
            {categoryGroups.map((group) => (
              <div className="category-group" key={group._id ?? group.name}>
                <strong>{group.name}</strong>
                <div className="category-options">
                  {group.options.map((option) => (
                    <label className="checkbox-label" key={option}>
                      <input
                        type="checkbox"
                        checked={(selectedCategories[group.name] ?? []).includes(option)}
                        onChange={() => toggleCategory(group.name, option)}
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>
        )}
        <div className="tag-editor">
          <strong>Tagi</strong>
          <div className="tag-editor-row">
            <input
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag();
                }
              }}
              placeholder="np. React"
              aria-label="Nowy tag"
            />
            <button type="button" onClick={addTag}>Dodaj tag</button>
          </div>
          <div className="tags">
            {tags.map((tag) => (
              <button
                type="button"
                key={tag}
                onClick={() => setTags((current) => current.filter((item) => item !== tag))}
                title={`Usuń tag ${tag}`}
              >
                {tag} ×
              </button>
            ))}
          </div>
        </div>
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
