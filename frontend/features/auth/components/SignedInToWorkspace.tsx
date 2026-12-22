"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { confirmSignIn } from "@/features/auth/account";
import { useSignedInHint } from "@/features/auth/useSignedInHint";

/**
 * Renders nothing. On the landing page, takes a signed-in visitor on to their workspace. Only the server's own yes
 * moves anyone: with an old cookie /home would answer with the sign-in page, and the landing page could not be reached.
 */
export function SignedInToWorkspace(): null {
  const hint = useSignedInHint();
  const router = useRouter();
  useEffect(() => {
    if (hint !== true) return;
    let live = true;
    void confirmSignIn(fetch, "").then((answer) => {
      if (live && answer.signedIn) router.replace("/home");
    });
    return () => {
      live = false;
    };
  }, [hint, router]);
  return null;
}
