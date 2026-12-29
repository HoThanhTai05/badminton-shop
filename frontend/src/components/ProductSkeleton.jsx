export default function ProductSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="aspect-[4/3] shimmer" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 rounded shimmer" />
        <div className="h-4 w-5/6 rounded shimmer" />
        <div className="h-3 w-1/2 rounded shimmer" />
        <div className="flex items-center justify-between pt-3">
          <div className="h-5 w-24 rounded shimmer" />
          <div className="h-8 w-16 rounded-xl shimmer" />
        </div>
      </div>
    </div>
  );
}
