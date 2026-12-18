import type { IListing, ListingFilters } from "@/types/listing";

export function filterListings(listings: IListing[], filters: ListingFilters): IListing[] {
  const query = filters.q?.trim().toLowerCase();

  return listings.filter((listing) => {
    const matchesQuery =
      !query ||
      listing.title.toLowerCase().includes(query) ||
      listing.description.toLowerCase().includes(query) ||
      listing.tags.some((tag) => tag.toLowerCase().includes(query));
    const matchesCategory = !filters.category || listing.category === filters.category;
    const matchesTags =
      !filters.tags?.length || filters.tags.every((tag) => listing.tags.includes(tag));
    const matchesCategories = Object.entries(filters.categories ?? {}).every(([group, options]) => {
      const listingOptions = listing.categories?.[group] ?? [];
      return options.some((option) => listingOptions.includes(option));
    });
    return matchesQuery && matchesCategory && matchesTags && matchesCategories;
  });
}
