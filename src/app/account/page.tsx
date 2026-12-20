"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { IListing } from "@/types/listing";
import type { CategoryGroup, TaxonomyCategory } from "@/types/listing";

type User = { _id: string; email: string; role: "super_admin" | "user"; phone?: string; phoneVisible: boolean };
type UserPreview = User & { createdAt: string };

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [listings, setListings] = useState<IListing[]>([]);
  const [users, setUsers] = useState<UserPreview[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<CategoryGroup[]>([]);
  const [taxonomyCategories, setTaxonomyCategories] = useState<TaxonomyCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState<"profile" | "listings" | "users" | "attributes" | "categories">("profile");
  const [editingGroup, setEditingGroup] = useState<CategoryGroup | null>(null);
  const [editingCategory, setEditingCategory] = useState<TaxonomyCategory | null>(null);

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
          const [groupsResponse, categoriesResponse] = await Promise.all([
            fetch("/api/category-groups"),
            fetch("/api/categories"),
          ]);
          if (groupsResponse.ok) setCategoryGroups(await groupsResponse.json() as CategoryGroup[]);
          if (categoriesResponse.ok) setTaxonomyCategories(await categoriesResponse.json() as TaxonomyCategory[]);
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

  async function addAttribute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("categoryName") ?? "").trim();
    const options = String(form.get("categoryOptions") ?? "")
      .split(/[\n,]/)
      .map((option) => option.trim())
      .filter(Boolean);
    const response = await fetch("/api/category-groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, options }),
    });
    const result = await response.json() as CategoryGroup & { error?: string };
    if (!response.ok) setError(result.error ?? "Nie udało się dodać atrybutu.");
    else {
      setCategoryGroups((current) => [...current, result]);
      event.currentTarget.reset();
    }
    setSaving(false);
  }

  async function deleteAttribute(group: CategoryGroup) {
    if (!group._id) return;
    const response = await fetch(`/api/category-groups/${group._id}`, { method: "DELETE" });
    if (response.ok) setCategoryGroups((current) => current.filter((item) => item._id !== group._id));
  }

  async function updateAttribute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingGroup?._id) return;
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("categoryName") ?? "").trim();
    const options = String(form.get("categoryOptions") ?? "")
      .split(/[\n,]/)
      .map((option) => option.trim())
      .filter(Boolean);
    const response = await fetch(`/api/category-groups/${editingGroup._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, options }),
    });
    const result = await response.json() as CategoryGroup & { error?: string };
    if (!response.ok) setError(result.error ?? "Nie udało się zaktualizować atrybutu.");
    else {
      setCategoryGroups((current) => current.map((group) =>
        group._id === editingGroup._id ? result : group
      ));
      setEditingGroup(null);
    }
    setSaving(false);
  }

  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("taxonomyName") ?? "").trim();
    const icon = String(form.get("taxonomyIcon") ?? "").trim();
    const parentId = String(form.get("taxonomyParent") ?? "").trim();
    const response = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, icon, parentId }),
    });
    const result = await response.json() as TaxonomyCategory & { error?: string };
    if (!response.ok) setError(result.error ?? "Nie udało się dodać kategorii.");
    else {
      setTaxonomyCategories((current) => [...current, result]);
      event.currentTarget.reset();
    }
    setSaving(false);
  }

  async function deleteCategory(category: TaxonomyCategory) {
    if (!category._id) return;
    const response = await fetch(`/api/categories/${category._id}`, { method: "DELETE" });
    if (response.ok) setTaxonomyCategories((current) => current.filter((item) => item._id !== category._id));
  }

  async function updateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingCategory?._id) return;
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("taxonomyName") ?? "").trim();
    const icon = String(form.get("taxonomyIcon") ?? "").trim();
    const parentId = String(form.get("taxonomyParent") ?? "").trim();
    const response = await fetch(`/api/categories/${editingCategory._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, icon, parentId }),
    });
    const result = await response.json() as TaxonomyCategory & { error?: string };
    if (!response.ok) setError(result.error ?? "Nie udało się zaktualizować kategorii.");
    else {
      setTaxonomyCategories((current) => current.map((category) =>
        category._id === editingCategory._id ? result : category
      ));
      setEditingCategory(null);
    }
    setSaving(false);
  }

  if (loading) return <main className="app-loading">Ładowanie...</main>;
  if (!user) return null;

  return (
    <main className="account-page">
      <header className="account-header">
        <button className="back-button" onClick={() => router.push("/")}>← Wróć do ogłoszeń</button>
        <button className="logout-button" onClick={logout}>Wyloguj</button>
      </header>
      <div className="account-layout">
        <aside className="account-sidebar" aria-label="Menu konta">
          <div>
            <h1>Moje konto</h1>
            <p className="account-email">{user.email}</p>
            <p className="role-badge">{user.role === "super_admin" ? "Super-administrator" : "Użytkownik"}</p>
          </div>
          <nav>
            <button type="button" className={activeSection === "profile" ? "active" : ""} onClick={() => setActiveSection("profile")}>Profil i kontakt</button>
            <button type="button" className={activeSection === "listings" ? "active" : ""} onClick={() => setActiveSection("listings")}>{user.role === "super_admin" ? "Wszystkie ogłoszenia" : "Moje ogłoszenia"}</button>
            {user.role === "super_admin" && (
              <>
                <button type="button" className={activeSection === "users" ? "active" : ""} onClick={() => setActiveSection("users")}>Użytkownicy</button>
                <button type="button" className={activeSection === "attributes" ? "active" : ""} onClick={() => setActiveSection("attributes")}>Atrybuty</button>
                <button type="button" className={activeSection === "categories" ? "active" : ""} onClick={() => setActiveSection("categories")}>Kategorie</button>
              </>
            )}
          </nav>
        </aside>
        <section className="account-content">
          {activeSection === "profile" && (
            <>
              <h2>Ustawienia profilu</h2>
              <form className="settings-form" onSubmit={saveSettings}>
                <label>Numer telefonu<input name="phone" type="tel" defaultValue={user.phone ?? ""} /></label>
                <label className="checkbox-label"><input name="phoneVisible" type="checkbox" defaultChecked={user.phoneVisible} /> Pokaż numer w moich ogłoszeniach</label>
                {error && <p className="form-error">{error}</p>}
                <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Zapisz ustawienia"}</button>
              </form>
            </>
          )}
          {activeSection === "listings" && (
            <>
              <h2>{user.role === "super_admin" ? "Podgląd wszystkich ogłoszeń" : "Moje ogłoszenia"} ({listings.length})</h2>
              {listings.map((listing) => (
                <article className="account-listing" key={listing._id}>
                  <div><strong>{listing.title}</strong><span>{listing.category}</span></div>
                  <p>{listing.ownerEmail}{listing.ownerPhone ? ` · ${listing.ownerPhone}` : ""}</p>
                </article>
              ))}
              {listings.length === 0 && <p className="muted">Brak ogłoszeń.</p>}
            </>
          )}
          {activeSection === "users" && user.role === "super_admin" && (
            <>
              <h2>Użytkownicy ({users.length})</h2>
              {users.map((item) => (
                <article className="account-user" key={item._id}>
                  <strong>{item.email}</strong>
                  <span>{item.role === "super_admin" ? "Super-administrator" : "Użytkownik"}</span>
                </article>
              ))}
            </>
          )}
          {activeSection === "attributes" && user.role === "super_admin" && (
            <>
              <h2>Atrybuty</h2>
              {editingGroup ? (
                <form className="category-form" onSubmit={updateAttribute}>
                  <label>Nazwa grupy<input name="categoryName" required defaultValue={editingGroup.name} /></label>
                  <label>Opcje (oddzielone przecinkami lub enterem)<textarea name="categoryOptions" required defaultValue={editingGroup.options.join("\n")} /></label>
                  {error && <p className="form-error">{error}</p>}
                  <div className="category-form-actions">
                    <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Zapisz"}</button>
                    <button type="button" className="secondary-button" onClick={() => setEditingGroup(null)}>Anuluj</button>
                  </div>
                </form>
              ) : (
                <form className="category-form" onSubmit={addAttribute}>
                  <label>Nazwa grupy<input name="categoryName" required placeholder="np. Doświadczenie" /></label>
                  <label>Opcje (oddzielone przecinkami lub enterem)<textarea name="categoryOptions" required placeholder={"Junior\nMid\nSenior"} /></label>
                  {error && <p className="form-error">{error}</p>}
                  <button type="submit" disabled={saving}>{saving ? "Dodawanie..." : "Dodaj atrybut"}</button>
                </form>
              )}
              <div className="category-manager-list">
                {categoryGroups.map((category) => (
                  <article className="category-manager" key={category._id ?? category.name}>
                    <div>
                      <strong>{category.name}</strong>
                      <span>{category.options.join(", ")}</span>
                    </div>
                    <div className="category-actions">
                      <button type="button" onClick={() => setEditingGroup(category)}>Edytuj</button>
                      <button type="button" className="delete-button" onClick={() => deleteAttribute(category)}>Usuń</button>
                    </div>
                  </article>
                ))}
                {categoryGroups.length === 0 && <p className="muted">Nie dodano jeszcze atrybutów.</p>}
              </div>
            </>
          )}
          {activeSection === "categories" && user.role === "super_admin" && (
            <>
              <h2>Kategorie</h2>
              {editingCategory ? (
                <form className="category-form" onSubmit={updateCategory}>
                  <label>Nazwa<input name="taxonomyName" required defaultValue={editingCategory.name} /></label>
                  <label>Miniaturka (emoji lub adres obrazu)<input name="taxonomyIcon" defaultValue={editingCategory.icon ?? ""} placeholder="np. 💼 lub https://..." /></label>
                  <label>
                    Kategoria nadrzędna
                    <select name="taxonomyParent" defaultValue={editingCategory.parentId ?? ""}>
                      <option value="">Brak — kategoria główna</option>
                      {taxonomyCategories.filter((category) => category._id !== editingCategory._id).map((category) => (
                        <option key={category._id} value={category._id}>{category.name}</option>
                      ))}
                    </select>
                  </label>
                  {error && <p className="form-error">{error}</p>}
                  <div className="category-form-actions">
                    <button type="submit" disabled={saving}>{saving ? "Zapisywanie..." : "Zapisz"}</button>
                    <button type="button" className="secondary-button" onClick={() => setEditingCategory(null)}>Anuluj</button>
                  </div>
                </form>
              ) : (
                <form className="category-form" onSubmit={addCategory}>
                  <label>Nazwa<input name="taxonomyName" required placeholder="np. IT" /></label>
                  <label>Miniaturka (emoji lub adres obrazu)<input name="taxonomyIcon" placeholder="np. 💼 lub https://..." /></label>
                  <label>
                    Kategoria nadrzędna
                    <select name="taxonomyParent" defaultValue="">
                      <option value="">Brak — kategoria główna</option>
                      {taxonomyCategories.map((category) => (
                        <option key={category._id} value={category._id}>{category.name}</option>
                      ))}
                    </select>
                  </label>
                  {error && <p className="form-error">{error}</p>}
                  <button type="submit" disabled={saving}>{saving ? "Dodawanie..." : "Dodaj kategorię"}</button>
                </form>
              )}
              <div className="category-manager-list">
                {taxonomyCategories.map((category) => (
                  <article className="category-manager" key={category._id ?? category.name}>
                    <div>
                      {category.icon && (
                        category.icon.startsWith("http") ? (
                          <img className="category-thumbnail" src={category.icon} alt="" />
                        ) : (
                          <span className="category-thumbnail" aria-hidden="true">{category.icon}</span>
                        )
                      )}
                      <strong>{category.name}</strong>
                      <span>{category.parentName ? `Taksonomia: ${category.parentName}` : "Kategoria główna"}</span>
                    </div>
                    <div className="category-actions">
                      <button type="button" onClick={() => setEditingCategory(category)}>Edytuj</button>
                      <button type="button" className="delete-button" onClick={() => deleteCategory(category)}>Usuń</button>
                    </div>
                  </article>
                ))}
                {taxonomyCategories.length === 0 && <p className="muted">Nie dodano jeszcze kategorii.</p>}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
