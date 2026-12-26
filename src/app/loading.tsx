export default function Loading() {
  return (
    <div className="min-h-screen bg-midnight text-ivory pt-28 pb-24 px-6 md:px-12 lg:px-24 animate-pulse">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
        <div className="lg:col-span-6">
          <div className="aspect-[3/4] w-full max-w-md bg-midnight-surface border border-bronze/15" />
        </div>
        <div className="lg:col-span-6 space-y-6">
          <div className="h-3 w-36 bg-midnight-surface" />
          <div className="h-16 w-4/5 bg-midnight-surface" />
          <div className="h-4 w-full max-w-md bg-midnight-surface" />
          <div className="h-4 w-2/3 max-w-md bg-midnight-surface" />
          <div className="flex gap-4 pt-4">
            <div className="h-14 w-48 bg-midnight-surface border border-bronze/20" />
            <div className="h-14 w-32 bg-midnight-surface" />
          </div>
        </div>
      </div>
    </div>
  );
}
