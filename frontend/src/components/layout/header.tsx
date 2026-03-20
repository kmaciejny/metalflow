export function Header() {
  return (
    <header className="flex h-14 items-center justify-between border-b px-6">
      <h1 className="text-lg font-semibold">MetalFlow</h1>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">Jake Cumberland</span>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
          JC
        </div>
      </div>
    </header>
  );
}
