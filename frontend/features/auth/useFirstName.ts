"use client";

import { useEffect, useState } from "react";
import { readFirstName } from "@/features/auth/account";

export interface Person {
  signedIn: boolean;
  firstName: string | null;
}

/** Who is signed in; null while it is being read. */
export function useFirstName(): Person | null {
  const [person, setPerson] = useState<Person | null>(null);
  useEffect(() => {
    let live = true;
    readFirstName(fetch).then((next) => live && setPerson(next));
    return () => {
      live = false;
    };
  }, []);
  return person;
}
