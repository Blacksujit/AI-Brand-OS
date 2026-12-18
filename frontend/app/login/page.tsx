import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { LOGIN_COPY, type LoginProblem } from "@/features/auth/copy";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

interface LoginPageProps {
  searchParams: Promise<{ problem?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { problem } = await searchParams;
  const key = Array.isArray(problem) ? problem[0] : problem;
  const known: LoginProblem | null = key !== undefined && Object.hasOwn(LOGIN_COPY.problems, key) ? (key as LoginProblem) : null;
  return <LoginForm problem={known} />;
}
