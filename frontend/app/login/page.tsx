import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signedInEmail } from "@/app/api/_shared/authServer";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { LOGIN_COPY, type LoginProblem } from "@/features/auth/copy";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ problem?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  // Already signed in: the code form would only start a second sign-in. If the check itself fails, show the form anyway.
  const email = await signedInEmail().catch(() => null);
  if (email) redirect("/account");
  const { problem } = await searchParams;
  const key = Array.isArray(problem) ? problem[0] : problem;
  const known: LoginProblem | null = key !== undefined && Object.hasOwn(LOGIN_COPY.problems, key) ? (key as LoginProblem) : null;
  return <LoginForm problem={known} />;
}
