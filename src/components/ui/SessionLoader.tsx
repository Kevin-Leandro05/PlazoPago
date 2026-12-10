export function SessionLoader() {
  return (
    <div className="grid min-h-screen place-items-center">
      <div className="flex flex-col items-center gap-3 text-muted">
        <span className="size-8 animate-spin rounded-full border-2 border-card-border border-t-accent" />
        <p className="text-sm">Verificando sesión…</p>
      </div>
    </div>
  );
}
