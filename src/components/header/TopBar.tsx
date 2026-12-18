"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const categories = ["IT", "Design", "Marketing", "Sprzedaż"];

export function TopBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => setLoggedIn(response.ok))
      .catch(() => setLoggedIn(false));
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
      <select
        className="category-select"
        value={params.get("category") ?? ""}
        onChange={(event) => updateParams("category", event.target.value)}
        aria-label="Kategoria"
      >
        <option value="">Wszystkie kategorii</option>
        {categories.map((category) => <option key={category}>{category}</option>)}
      </select>
      {loggedIn ? (
        <>
          <button className="account-button" onClick={() => router.push("/account")}>Konto</button>
          <button className="add-button" onClick={() => router.push("/add")}>Dodaj ogłoszenie</button>
        </>
      ) : (
        <button className="add-button" onClick={() => router.push("/auth")}>Zaloguj się</button>
      )}
    </header>
  );
}
