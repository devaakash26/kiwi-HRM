import OnboardHRForm from "@/components/super-admin/OnboardHRForm";
import { Building2, Mail, Shield } from "lucide-react";

export const metadata = { title: "Onboard HR — KiwiHR Super Admin" };

export default function OnboardPage() {
  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-8 h-16 flex items-center">
        <div>
          <h1 className="text-base font-semibold text-gray-900">
            Onboard HR Administrator
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Create a company and invite an HR admin in one step
          </p>
        </div>
      </header>

      <div className="px-8 py-8 max-w-5xl mx-auto">
        {/* Steps */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            {
              icon: Building2,
              label: "Company Details",
              desc: "Basic company info",
            },
            {
              icon: Shield,
              label: "HR Admin Account",
              desc: "Login credentials",
            },
            { icon: Mail, label: "Welcome Email", desc: "Sent automatically" },
          ].map(({ icon: Icon, label, desc }, i) => (
            <div
              key={i}
              className="bg-white rounded-xl border border-gray-100 px-5 py-4 flex items-center gap-4"
            >
              <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                <Icon size={16} className="text-indigo-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{label}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
              <div className="ml-auto text-xs font-bold text-indigo-400">
                0{i + 1}
              </div>
            </div>
          ))}
        </div>

        <OnboardHRForm />
      </div>
    </div>
  );
}
