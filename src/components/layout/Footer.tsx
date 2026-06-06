import Link from "next/link";

const cols = [
  {
    title: "Product",
    links: [
      "People",
      "Payroll",
      "Attendance",
      "Leave",
      "Performance",
      "Analytics",
    ],
  },
  {
    title: "Company",
    links: ["About us", "Careers", "Blog", "Press kit"],
  },
  {
    title: "Resources",
    links: ["Documentation", "API Reference", "Help center", "Status"],
  },
  {
    title: "Legal",
    links: ["Privacy policy", "Terms of service", "Security", "GDPR"],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10">
          <div className="col-span-2 md:col-span-1 space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4.5v15m7.5-7.5h-15"
                  />
                </svg>
              </span>
              <span className="text-[15px] font-bold text-gray-900">
                kiwi<span className="text-indigo-600">hr</span>
              </span>
            </Link>
            <p className="text-sm text-gray-500 leading-relaxed max-w-50">
              The people platform for modern companies.
            </p>
          </div>

          {cols.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-semibold text-gray-900 uppercase tracking-wider mb-4">
                {col.title}
              </p>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link}>
                    <Link
                      href="#"
                      className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
          <span>
            © {new Date().getFullYear()} KiwiHR Technologies Pvt. Ltd.
          </span>
          <span>Made for people who build great teams</span>
        </div>
      </div>
    </footer>
  );
}
