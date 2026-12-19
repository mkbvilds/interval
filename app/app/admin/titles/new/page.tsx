import type { Metadata } from "next";
import TitleForm from "@/components/admin/TitleForm";

export const metadata: Metadata = { title: "Add a video link" };

export default function NewTitle() {
  return (
    <>
      <h1 className="mb-2 font-display text-3xl font-bold tracking-tight">Add a video link</h1>
      <p className="mb-8 max-w-2xl text-sm text-muted">
        For a film that lives at a direct video URL: your own Jellyfin, Plex or NAS stream, a file on your own web
        storage, or an openly licensed film. Films on this Mac are added automatically from the folders in Settings.
      </p>
      <TitleForm />
    </>
  );
}
