import Link from "next/link";
import { BookOpen, Search, UserPlus, LogIn } from "lucide-react";

export const metadata = {
  title: "NEXUS — AI Safety Certification Authority",
  description:
    "Submit and track AI safety certification requests for AI systems and models under the National AI Safety Certification Authority.",
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      {/* Nav */}
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700">
              <span className="text-sm font-bold text-white">A</span>
            </div>
            <span className="text-base font-bold text-zinc-900 dark:text-zinc-50">
              NEXUS
            </span>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              href="/rulings"
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <Search size={15} /> Public Registry
            </Link>
            <Link
              href="/instructions"
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <BookOpen size={15} /> How to Apply
            </Link>
            <Link
              href="/sign-in"
              className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <LogIn size={15} /> Sign In
            </Link>
            <Link
              href="/sign-up"
              className="flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <UserPlus size={15} /> Register
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="flex flex-1 flex-col">
        <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-6 py-24 text-center">
          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-400">
            National AI Safety Certification Authority · NEXUS
          </span>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
            AI Safety Certification Portal
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-zinc-500 dark:text-zinc-400">
            Get an official safety clearance for your AI system or model before
            commercial or research deployment — issued by qualified NASCA officers.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/sign-up"
              className="rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-blue-800"
            >
              Apply for Certification
            </Link>
            <Link
              href="/rulings"
              className="rounded-lg border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-700 shadow hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              Search Public Registry
            </Link>
          </div>
        </section>

        {/* Feature cards */}
        <section className="mx-auto w-full max-w-6xl px-6 pb-24">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              {
                icon: "🤖",
                title: "Submit Your AI System",
                body: "Complete the certification form, upload technical documentation and safety evaluations — all from your browser.",
              },
              {
                icon: "🔬",
                title: "Expert Safety Review",
                body: "Your submission is evaluated by certified AI safety analysts and senior certifying officers following a rigorous review process.",
              },
              {
                icon: "✅",
                title: "Official Safety Certificate",
                body: "Receive a formal safety certificate with an ISO/IEC classification code that is legally recognised for deployment.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-800"
              >
                <div className="mb-3 text-3xl">{card.icon}</div>
                <h3 className="mb-1.5 font-semibold text-zinc-900 dark:text-zinc-50">
                  {card.title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {card.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-6 text-center text-xs text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900">
        © {new Date().getFullYear()} National AI Safety Certification Authority · NEXUS Portal
      </footer>
    </div>
  );
}
