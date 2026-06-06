const logos = [
  "Thalassa",
  "TravelTriangle",
  "RVCJ Media",
  "iSprout",
  "XOXO Day",
  "GreenPark",
  "Shipyaari",
  "Indiabulls",
];

const stats = [
  { value: "10,000+", label: "Organizations" },
  { value: "1M+", label: "Employee records" },
  { value: "50+", label: "Countries" },
  { value: "99.9%", label: "Uptime" },
];

export default function StatsSection() {
  return (
    <section id="stats" className="border-y border-gray-200 bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
        {/* Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="text-3xl font-extrabold text-gray-900">
                {s.value}
              </div>
              <div className="text-sm text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-gray-200" />
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest whitespace-nowrap">
            Trusted by teams worldwide
          </p>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* Logos */}
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-3">
          {logos.map((name) => (
            <span
              key={name}
              className="text-sm font-semibold text-gray-400 tracking-wide"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
