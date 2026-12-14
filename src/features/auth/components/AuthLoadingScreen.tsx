import { LoaderCircle } from "lucide-react"

export default function AuthLoadingScreen() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-foreground"
    >
      <LoaderCircle
        className="size-6 animate-spin text-muted-foreground"
        aria-hidden="true"
      />
      <p className="text-sm text-muted-foreground">Checking your session...</p>
    </main>
  )
}
