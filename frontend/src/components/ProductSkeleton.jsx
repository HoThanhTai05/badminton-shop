export default function ProductSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-noir/5 bg-white p-3 shadow-sm"
        >
          <div className="shimmer aspect-[4/5] w-full rounded-xl" />
          <div className="mt-4 space-y-2.5 px-1 pb-2">
            <div className="shimmer h-3 w-20 rounded" />
            <div className="shimmer h-5 w-3/4 rounded" />
            <div className="shimmer h-4 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
