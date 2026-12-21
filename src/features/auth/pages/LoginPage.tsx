import { useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import {
  Navigate,
  useLocation,
  useNavigate,
  type Location,
} from "react-router-dom";
import { ApiError } from "@/services/api-error";
import AuthLoadingScreen from "@/features/auth/components/AuthLoadingScreen";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/schemas/login-schema";

function getLoginErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "Unable to reach the server. Check your connection and try again.";
    }

    if (error.status >= 500) {
      return "The server is temporarily unavailable. Please try again in a moment.";
    }

    return error.message;
  }

  return "Unable to sign in. Please try again.";
}

export default function LoginPage() {
  const { login, isAuthenticated, isInitializing } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [apiError, setApiError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      userNameOrEmail: "",
      password: "",
    },
  });

  const fromLocation = (location.state as { from?: Location } | null)?.from;
  const from = fromLocation
    ? `${fromLocation.pathname ?? "/"}${fromLocation.search ?? ""}${
        fromLocation.hash ?? ""
      }`
    : "/";
  const notice = (location.state as { message?: string } | null)?.message;

  const onSubmit: SubmitHandler<LoginFormValues> = async (values) => {
    setApiError("");

    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (err) {
      setApiError(getLoginErrorMessage(err));
    }
  };

  if (isInitializing) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Welcome</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to manage your inventory.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex justify-center">
            <img
              src="/gsd-img.png"
              alt="Company logo"
              width={1024}
              height={1024}
              className="h-auto w-24 max-w-full object-contain sm:w-32"
            />
          </div>
          {/* <h2 className="text-lg font-semibold">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter your account credentials to continue.
          </p> */}

          {notice && (
            <div
              role="status"
              className="mt-6 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
            >
              {notice}
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-6 space-y-5"
            aria-busy={isSubmitting}
            noValidate
          >
            <div className="space-y-2">
              <label htmlFor="userNameOrEmail" className="text-sm font-medium">
                Username or email
              </label>
              <input
                id="userNameOrEmail"
                type="text"
                autoComplete="username"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.userNameOrEmail)}
                aria-describedby={
                  errors.userNameOrEmail ? "userNameOrEmail-error" : undefined
                }
                {...register("userNameOrEmail")}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Enter your username or email"
              />
              {errors.userNameOrEmail && (
                <p
                  id="userNameOrEmail-error"
                  className="text-sm text-destructive"
                >
                  {errors.userNameOrEmail.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                  {...register("password")}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 pr-10 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            {apiError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {apiError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Central Warehouse Inventory Management System.
        </p>
      </div>
    </main>
  );
}
