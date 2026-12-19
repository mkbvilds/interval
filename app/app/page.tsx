import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/dal";

export default async function Home() {
  await requireOwner(); // first launch goes to /setup
  redirect("/browse");
}
