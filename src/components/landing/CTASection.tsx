import Link from "next/link";

export default function CTASection() {
  return (
    <section className="py-20 bg-indigo-600">
      <div className="max-w-3xl mx-auto px-5 sm:px-8 text-center space-y-6">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Ready to modernise your HR?
        </h2>
        <p className="text-indigo-200 text-base leading-relaxed">
          Join thousands of companies that trust KiwiHR to manage their people.
          No credit card required. Cancel anytime.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center gap-2 bg-white text-indigo-700 font-semibold text-sm px-6 py-2.5 rounded-lg hover:bg-indigo-50 transition-colors"
          >
            Start for free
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
            href="/login"
            className="inline-flex items-center justify-center text-sm font-semibold text-indigo-100 border border-indigo-400 hover:border-indigo-200 px-6 py-2.5 rounded-lg transition-colors"
          >
            Sign in to your account
          </Link>
        </div>
      </div>
    </section>
  );
}
