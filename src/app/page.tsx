import { Suspense } from "react";
import { TopBar } from "@/components/header/TopBar";
import { ListingsExplorer } from "@/components/listings/ListingsExplorer";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="app-loading">Ładowanie...</div>}>
      <TopBar />
      <ListingsExplorer />
    </Suspense>
  );
}
