import { BrandMark } from '@/components/ui/BrandMark'

export function RouteLoadingFallback() {
  return (
    <div
      className="min-h-screen bg-background text-foreground flex items-center justify-center px-4"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-3">
        <BrandMark />
        <p className="font-mono text-xs text-muted-foreground">Loading CareerTrack...</p>
      </div>
    </div>
  )
}

export function WorkspaceContentFallback() {
  return (
    <div
      className="min-h-[70vh] space-y-6"
      role="status"
      aria-live="polite"
      aria-label="Loading workspace content"
    >
      <div className="h-24 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 rounded-[var(--radius-card)] border border-border bg-secondary/60"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 h-80 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
        <div className="lg:col-span-4 h-80 rounded-[var(--radius-card)] border border-border bg-secondary/60" />
      </div>
    </div>
  )
}
