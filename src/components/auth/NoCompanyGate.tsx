"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Building2, Mail, LogOut } from "lucide-react";

interface Props {
  name: string | null;
  email: string;
}

const SUPPORT_EMAIL = "support@kiwihr.com";

export default function NoCompanyGate({ name, email }: Props) {
  return (
    <div className="h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-1 pb-4 items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-2">
            <Building2 className="w-6 h-6 text-indigo-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-center">No company linked yet</CardTitle>
          <CardDescription className="text-center">
            {name ? `Hi ${name.split(" ")[0]}, your` : "Your"} account isn&apos;t attached to an organization yet — you&apos;ll get access to the portal once your company&apos;s HR admin grants it.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-xl bg-gray-50 border border-gray-100 px-4 py-3.5">
            <p className="text-xs text-gray-500">Signed in as</p>
            <p className="text-sm font-medium text-gray-800">{email}</p>
          </div>

          <p className="text-sm text-center text-muted-foreground leading-relaxed">
            Reach out to your Kiwi HR Admin and ask them to grant access to your account from their portal. Once they do, you&apos;ll be able to sign in and see your dashboard.
          </p>

          <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Requesting access to KiwiHR")}&body=${encodeURIComponent(`Hi,\n\nMy account (${email}) isn't linked to my company yet. Could you please grant me access?\n\nThanks,\n${name ?? ""}`)}`}>
            <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
              <Mail className="w-4 h-4 mr-2" />
              Contact Kiwi HR Admin
            </Button>
          </a>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-gray-600 pt-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
