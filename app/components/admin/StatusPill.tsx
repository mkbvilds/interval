export default function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ready: "bg-ok/15 text-ok",
    missing: "bg-yellow-400/15 text-yellow-300",
    draft: "bg-white/10 text-fg-2",
  };
  const label: Record<string, string> = { ready: "Showing", missing: "File missing", draft: "Hidden" };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${styles[status] ?? styles.draft}`}>{label[status] ?? status}</span>;
}

export function SourceLabel({ source }: { source: string }) {
  const label: Record<string, string> = { local: "This Mac", archive: "Internet Archive", web: "Web link" };
  return <>{label[source] ?? source}</>;
}
