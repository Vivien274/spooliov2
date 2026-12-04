export default function AdminLoading() {
  return (
    <div className="w-full space-y-6 animate-pulse p-2 sm:p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-zinc-200/80 rounded-xl" />
          <div className="h-4 w-80 max-w-full bg-zinc-200/50 rounded-lg" />
        </div>
        <div className="h-10 w-36 bg-zinc-200/70 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white border border-[#E4E4E0] rounded-2xl p-5 space-y-3"
          >
            <div className="h-3.5 w-24 bg-zinc-200/70 rounded" />
            <div className="h-7 w-20 bg-zinc-200/90 rounded-lg" />
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E4E4E0] rounded-2xl p-5 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-12 w-full bg-zinc-100/90 rounded-xl"
          />
        ))}
      </div>
    </div>
  );
}
