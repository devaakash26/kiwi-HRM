import Link from "next/link";

function AppMockup() {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white shadow-xl overflow-hidden">
      {/* Window bar */}
      <div className="flex items-center gap-1.5 px-4 py-3 border-b border-gray-100 bg-gray-50">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-green-400" />
        <span className="ml-3 text-xs text-gray-400 font-medium">
          KiwiHR · Dashboard
        </span>
      </div>

      <div className="p-5 space-y-4">
        {/* Header row */}
        <div>
          <p className="text-[11px] text-gray-400 font-medium uppercase tracking-wide">
            Good morning
          </p>
          <p className="text-sm font-semibold text-gray-800 mt-0.5">
            Rahul Sharma 👋
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3">
          {[
            {
              label: "Employees",
              value: "1,284",
              change: "+12 this month",
              color: "bg-indigo-50 text-indigo-600",
            },
            {
              label: "On leave today",
              value: "18",
              change: "3 pending approval",
              color: "bg-amber-50 text-amber-600",
            },
            {
              label: "Payroll due",
              value: "₹42L",
              change: "In 4 days",
              color: "bg-emerald-50 text-emerald-600",
            },
            {
              label: "Open positions",
              value: "7",
              change: "24 applicants",
              color: "bg-rose-50 text-rose-600",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-gray-100 p-3"
            >
              <div
                className={`inline-flex text-[10px] font-semibold px-1.5 py-0.5 rounded ${s.color} mb-2`}
              >
                {s.label}
              </div>
              <div className="text-base font-bold text-gray-900">{s.value}</div>
              <div className="text-[11px] text-gray-400 mt-0.5">{s.change}</div>
            </div>
          ))}
        </div>

        {/* Recent activity */}
        <div>
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">
            Recent activity
          </p>
          <div className="space-y-2">
            {[
              {
                text: "Leave approved — Priya Menon",
                time: "2m ago",
                dot: "bg-green-400",
              },
              {
                text: "New hire added — Arjun Das",
                time: "1h ago",
                dot: "bg-indigo-400",
              },
              {
                text: "Payroll processed — May 2026",
                time: "Yesterday",
                dot: "bg-emerald-400",
              },
            ].map((a) => (
              <div
                key={a.text}
                className="flex items-center gap-2.5 text-xs text-gray-500"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${a.dot}`}
                />
                <span className="flex-1 truncate">{a.text}</span>
                <span className="text-gray-300 shrink-0">{a.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeroSection() {
  return (
    <section className="bg-white pt-16 pb-20 lg:pt-20 lg:pb-28 overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          {/* Left */}
          <div className="space-y-7 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              Trusted by 10,000+ organizations
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-gray-900 leading-[1.1]">
                Everything you need to{" "}
                <span className="text-indigo-600">build a great company</span>
              </h1>
              <p className="text-lg text-gray-500 leading-relaxed">
                KiwiHR is your people enabler. Manage payroll, attendance,
                leaves, and performance from one place — so you can focus on
                growing your team.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition-colors"
              >
                Get free trial
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                  />
                </svg>
              </Link>
              <Link
                href="#features"
                className="inline-flex items-center justify-center text-sm font-semibold text-gray-700 border border-gray-300 hover:border-gray-400 px-6 py-2.5 rounded-lg transition-colors"
              >
                Take a tour
              </Link>
            </div>

            {/* Rating strip */}
            <div className="flex items-center gap-5 pt-1">
              {[
                { name: "G2", rating: "4.5" },
                { name: "Capterra", rating: "4.4" },
              ].map((r) => (
                <div key={r.name} className="flex items-center gap-1.5">
                  <div className="flex gap-0.5">
                    {[...Array(4)].map((_, i) => (
                      <svg
                        key={i}
                        className="w-3.5 h-3.5 text-amber-400 fill-amber-400"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                    <svg
                      className="w-3.5 h-3.5 text-amber-400"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                    >
                      <path
                        d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                        strokeWidth={1}
                      />
                    </svg>
                  </div>
                  <span className="text-xs text-gray-500 font-medium">
                    {r.rating} on {r.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right — app mockup */}
          <div className="hidden lg:flex justify-end">
            <AppMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
