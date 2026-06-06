import type { Metadata } from "next";
import SignupForm from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Get started free — KiwiHR",
};

export default function SignupPage() {
  return <SignupForm />;
}
