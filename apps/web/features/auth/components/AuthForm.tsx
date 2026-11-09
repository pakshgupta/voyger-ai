"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { safeNext } from "@/lib/next-path";
import { useLogin, useSignup } from "@/queries/auth";

import { getAuthErrorMessage, type AuthMode } from "../lib/auth-errors";
import {
  loginSchema,
  signupSchema,
  type LoginValues,
  type SignupValues,
} from "../schema";

const AFTER_LOGIN = "/home";
const AFTER_SIGNUP = "/onboarding";

type FormValues = LoginValues & Partial<Pick<SignupValues, "confirmPassword">>;

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  // Where to go after, e.g. back to an invite link; only paths on this site.
  const next = safeNext(useSearchParams().get("next"));
  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : "";

  const login = useLogin();
  const signup = useSignup();
  const mutation = isSignup ? signup : login;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(isSignup ? signupSchema : loginSchema),
    // Validate when leaving a field, then live once it has been touched.
    mode: "onTouched",
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit((values) => {
    mutation.reset();

    if (isSignup) {
      signup.mutate(
        {
          email: values.email,
          password: values.password,
          confirmPassword: values.confirmPassword ?? "",
        },
        { onSuccess: () => router.replace(next ?? AFTER_SIGNUP) },
      );
      return;
    }

    login.mutate(
      { email: values.email, password: values.password },
      { onSuccess: () => router.replace(next ?? AFTER_LOGIN) },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {mutation.isError && (
        <Alert variant="danger">
          {getAuthErrorMessage(mutation.error, mode)}
        </Alert>
      )}

      <Field label="Email" error={errors.email?.message}>
        {(control) => (
          <Input
            {...control}
            {...register("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
          />
        )}
      </Field>

      <Field
        label="Password"
        error={errors.password?.message}
        hint={isSignup ? "At least 8 characters." : undefined}
      >
        {(control) => (
          <PasswordInput
            {...control}
            {...register("password")}
            autoComplete={isSignup ? "new-password" : "current-password"}
            placeholder={isSignup ? "Create a password" : "Your password"}
          />
        )}
      </Field>

      {isSignup && (
        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          {(control) => (
            <PasswordInput
              {...control}
              {...register("confirmPassword")}
              autoComplete="new-password"
              placeholder="Re-enter your password"
            />
          )}
        </Field>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        loading={mutation.isPending}
      >
        {mutation.isPending
          ? isSignup
            ? "Creating your account…"
            : "Signing in…"
          : isSignup
            ? "Create account"
            : "Sign in"}
      </Button>

      <p className="text-center text-sm text-ink-soft">
        {isSignup ? "Already have an account? " : "New to Voyager? "}
        <Link
          href={`${isSignup ? "/login" : "/signup"}${nextQuery}`}
          className="rounded-sm font-semibold text-ocean-700 underline underline-offset-4 hover:text-ocean-800"
        >
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
