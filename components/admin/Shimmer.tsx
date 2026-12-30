export function ShimmerBlock({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return <div className={`${dark ? "shimmer-dark" : "shimmer"} rounded-md ${className}`} />;
}

/** Placeholder with the same shape as a RequirementRow card. */
export function RequirementRowSkeleton() {
  return (
    <div className="overflow-hidden rounded-[22px] border border-lx-fg/[0.07] bg-lx-card">
      <div className="flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:items-center">
        <div className="flex-1 space-y-3">
          <ShimmerBlock className="h-5 w-40 rounded-full" />
          <ShimmerBlock className="h-6 w-1/2" />
          <ShimmerBlock className="h-4 w-1/3" />
          <div className="flex gap-2">
            <ShimmerBlock className="h-7 w-28 rounded-full" />
            <ShimmerBlock className="h-7 w-20 rounded-full" />
          </div>
        </div>
        <div className="flex gap-1.5">
          <ShimmerBlock className="h-[3.6rem] w-[4.2rem] rounded-2xl" />
          <ShimmerBlock className="h-[3.6rem] w-[4.2rem] rounded-2xl" />
          <ShimmerBlock className="h-[3.6rem] w-[4.2rem] rounded-2xl" />
        </div>
      </div>
      <div className="flex items-center gap-4 border-t border-lx-fg/[0.06] px-5 py-3 sm:px-6">
        <div className="flex-1 space-y-1.5">
          <ShimmerBlock className="h-4 w-48" />
          <ShimmerBlock className="h-3 w-32" />
        </div>
        <ShimmerBlock className="h-8 w-8 rounded-lg" />
        <ShimmerBlock className="h-8 w-8 rounded-lg" />
      </div>
    </div>
  );
}

export function InventoryCardSkeleton() {
  return (
    <div className="rounded-2xl border border-lx-fg/5 bg-lx-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2.5">
          <ShimmerBlock className="h-5 w-1/2" />
          <ShimmerBlock className="h-3.5 w-1/3" />
        </div>
        <ShimmerBlock className="h-14 w-14 rounded-full" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <ShimmerBlock className="h-3 w-12" />
            <ShimmerBlock className="h-4 w-20" />
          </div>
        ))}
      </div>
      <ShimmerBlock className="mt-5 h-10 w-full rounded-xl" />
    </div>
  );
}
