"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { TaxonomyCategory } from "@/types/listing";

export function TopBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [loggedIn, setLoggedIn] = useState(false);
  const [categories, setCategories] = useState<TaxonomyCategory[]>([]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => setLoggedIn(response.ok))
      .catch(() => setLoggedIn(false));
  }, []);

  useEffect(() => {
    fetch("/api/categories")
      .then(async (response) => response.ok ? response.json() as Promise<TaxonomyCategory[]> : [])
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  function updateParams(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    router.push(`/?${next.toString()}`);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateParams("q", query);
  }

  return (
    <>
    <header className="topbar">
      <button className="brand" onClick={() => router.push("/")} aria-label="Strona główna">
        notice
      </button>
      <form className="search" onSubmit={submit}>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Szukaj ogłoszeń"
          aria-label="Szukaj ogłoszeń"
        />
        <button type="submit">Szukaj</button>
      </form>
      {loggedIn ? (
        <>
          <button className="add-button" onClick={() => router.push("/add")}>Dodaj ogłoszenie</button>
          <button className="account-button" onClick={() => router.push("/account")}>Konto</button>
        </>
      ) : (
        <button className="add-button" onClick={() => router.push("/auth")}>Zaloguj się</button>
      )}
    </header>
    <nav className="category-bar" aria-label="Kategorie">
      <button
        type="button"
        className={!params.get("category") ? "active" : ""}
        onClick={() => updateParams("category", "")}
      >
        Wszystkie
      </button>
      {categories.map((category) => (
        <button
          type="button"
          key={category._id ?? category.name}
          className={params.get("category") === category.name ? "active" : ""}
          onClick={() => updateParams("category", category.name)}
        >
          {category.icon && (
            category.icon.startsWith("http") ? (
              <img src={category.icon} alt="" />
            ) : (
              <span aria-hidden="true">{category.icon}</span>
            )
          )}
          {category.name}
        </button>
      ))}
    </nav>
    </>
  );
}
