import type { Metadata } from "next";
import { WaitlistPage } from "@/features/waitlist/components/WaitlistPage";

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Early invites for Plainspoke are going out. Leave your email and we'll send yours.",
};

export default function Waitlist() {
  return <WaitlistPage />;
}
