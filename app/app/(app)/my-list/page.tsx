import type { Metadata } from "next";
import MyListView from "@/components/browse/MyListView";

export const metadata: Metadata = { title: "My List" };

export default function MyListPage() {
  return <MyListView />;
}
