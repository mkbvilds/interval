export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton h-[56.25vw] max-h-[92vh] min-h-[520px] w-full" />
      <div className="-mt-[8vw] space-y-10 px-(--gutter)">
        {[0, 1, 2].map((r) => (
          <div key={r}>
            <div className="skeleton mb-3 h-5 w-48 rounded" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className={`skeleton aspect-video rounded ${i > 1 ? "hidden sm:block" : ""} ${i > 3 ? "sm:hidden xl:block" : ""}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
