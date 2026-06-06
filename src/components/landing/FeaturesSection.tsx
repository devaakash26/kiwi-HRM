const features = [
  {
    title: "Payroll",
    desc: "Process salaries, reimbursements, and statutory compliance automatically. Zero manual errors.",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6v6m0 0v6m0-6h6m-6 0H6"
        />
        <circle
          cx="12"
          cy="12"
          r="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    accent: "text-emerald-600 bg-emerald-50 border-emerald-100",
  },
  {
    title: "Attendance",
    desc: "Track work hours, shifts, and overtime with biometric and mobile clock-in support.",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z"
        />
      </svg>
    ),
    accent: "text-blue-600 bg-blue-50 border-blue-100",
  },
  {
    title: "Leave management",
    desc: "Configurable leave types, approval flows, and real-time balance tracking for every employee.",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
    accent: "text-orange-600 bg-orange-50 border-orange-100",
  },
  {
    title: "Performance",
    desc: "Set goals, run appraisal cycles, collect 360° feedback, and recognise top performers.",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
        />
      </svg>
    ),
    accent: "text-indigo-600 bg-indigo-50 border-indigo-100",
  },
  {
    title: "Recruitment",
    desc: "End-to-end hiring — post jobs, track candidates through a visual pipeline, and onboard faster.",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M17 20h5v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2h5m10 0H7m5-9a4 4 0 100-8 4 4 0 000 8z"
        />
      </svg>
    ),
    accent: "text-pink-600 bg-pink-50 border-pink-100",
  },
  {
    title: "Analytics",
    desc: "Live dashboards showing headcount, attrition trends, payroll spend, and team productivity.",
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
    accent: "text-violet-600 bg-violet-50 border-violet-100",
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-widest mb-3">
            Platform
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
            One platform for every HR need
          </h2>
          <p className="text-base text-gray-500 mt-3 leading-relaxed">
            From the first offer letter to the last payslip — KiwiHR handles the
            full employee lifecycle so your HR team can spend less time on admin
            and more time on people.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-gray-200 p-6 hover:border-gray-300 hover:shadow-sm transition-all group"
            >
              <div
                className={`inline-flex p-2 rounded-lg border ${f.accent} mb-4`}
              >
                {f.icon}
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1.5">
                {f.title}
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
