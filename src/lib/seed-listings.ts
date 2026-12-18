import type { IListing } from "@/types/listing";

export const seedListings: IListing[] = [
  {
    _id: "warsaw-1",
    title: "Senior Frontend Developer",
    description: "Zespół produktowy, React i nowoczesny TypeScript.",
    category: "IT",
    tags: ["React", "TypeScript"],
    location: { type: "Point", coordinates: [21.0122, 52.2297] },
    createdAt: "2026-12-18T10:00:00.000Z",
  },
  {
    _id: "krakow-1",
    title: "UX/UI Designer",
    description: "Projektowanie aplikacji dla klientów międzynarodowych.",
    category: "Design",
    tags: ["Figma", "UX"],
    location: { type: "Point", coordinates: [19.94498, 50.04968] },
    createdAt: "2026-12-17T10:00:00.000Z",
  },
  {
    _id: "gdansk-1",
    title: "Node.js Backend Engineer",
    description: "Wysokowydajne usługi i architektura event-driven.",
    category: "IT",
    tags: ["Node.js", "MongoDB"],
    location: { type: "Point", coordinates: [18.6466, 54.352] },
    createdAt: "2026-12-16T10:00:00.000Z",
  },
  {
    _id: "poznan-1",
    title: "Marketing Specialist",
    description: "Prowadzenie kampanii performance i analizy.",
    category: "Marketing",
    tags: ["SEO", "Paid Media"],
    location: { type: "Point", coordinates: [16.9252, 52.4064] },
    createdAt: "2026-12-15T10:00:00.000Z",
  },
];
