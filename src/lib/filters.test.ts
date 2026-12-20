import { describe, expect, it } from "vitest";
import { filterListings } from "./filters";
import type { IListing } from "@/types/listing";

const listing: IListing = {
  title: "Frontend Developer",
  description: "Praca z React i TypeScript",
  category: "IT",
  tags: ["React", "TypeScript"],
  categories: {
    "Doświadczenie": ["Senior"],
    "Tryb pracy": ["Zdalnie"],
  },
  location: { type: "Point", coordinates: [19.9, 50.06] },
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("filterListings", () => {
  it("filtruje po frazie, kategorii i tagach", () => {
    expect(filterListings([listing], {
      q: "react",
      category: "IT",
      tags: ["TypeScript"],
    })).toEqual([listing]);
  });

  it("łączenie opcji w tej samej grupie działa przez OR", () => {
    expect(filterListings([listing], {
      categories: { "Doświadczenie": ["Junior", "Senior"] },
    })).toEqual([listing]);
  });

  it("wymaga dopasowania każdej grupy filtrów", () => {
    expect(filterListings([listing], {
      categories: {
        "Doświadczenie": ["Senior"],
        "Tryb pracy": ["Stacjonarnie"],
      },
    })).toEqual([]);
  });
});
