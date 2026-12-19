import type { Metadata } from "next";
import { Suspense } from "react";
import FilmsBrowser from "@/components/browse/FilmsBrowser";

export const metadata: Metadata = { title: "Films" };

export default function FilmsPage() {
  return (
    <Suspense>
      <FilmsBrowser />
    </Suspense>
  );
}
