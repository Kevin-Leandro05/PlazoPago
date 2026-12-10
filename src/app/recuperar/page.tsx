import Link from "next/link";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LockIcon } from "@/components/ui/icons";

export default function RecoverPage() {
  return (
    <div className="auth-bg relative grid min-h-screen place-items-center px-4 py-10">
      <ThemeToggle className="absolute top-4 right-4 sm:top-6 sm:right-6" />
      <Card className="animate-fade-up w-full max-w-md p-6 text-center sm:p-8">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <LockIcon className="size-5" />
        </span>
        <h1 className="mt-4 text-xl font-bold tracking-tight">
          Recuperar contraseña
        </h1>
        <p className="mt-2 text-sm text-muted">
          Esta función estará disponible muy pronto. Por ahora, comunícate con
          el equipo de soporte de PlazoPago para restablecer tu acceso.
        </p>
        <Link href="/login" className="mt-6 block">
          <Button type="button" size="lg" fullWidth>
            Volver al inicio de sesión
          </Button>
        </Link>
      </Card>
    </div>
  );
}
