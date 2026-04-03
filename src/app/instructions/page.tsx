import Link from "next/link";
import { db } from "@/lib/db";
import { BookOpen, ArrowLeft, CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "How to Apply — NEXUS AI Safety Certification",
  description:
    "Step-by-step guide to submitting an AI system safety certification request with the National AI Safety Certification Authority (NASCA).",
};

const STEPS = [
  {
    step: 1,
    title: "Create an Account",
    body: "Register using your organisation email address. A one-time password (OTP) will be sent to verify your email before your account is activated.",
  },
  {
    step: 2,
    title: "Complete the Submission Form",
    body: "Fill in the submitter details, AI system information (system name, ISO/IEC classification code, country of development, developing organisation), and review jurisdiction. All required fields must be completed.",
  },
  {
    step: 3,
    title: "Upload Supporting Documentation",
    body: "Attach all relevant technical documents: model architecture overview, training data summary, safety evaluation report, intended use case description, and deployment plan. Accepted formats: PDF, JPEG, PNG, DOC, DOCX (max 10 MB each).",
  },
  {
    step: 4,
    title: "Submit Your Application",
    body: 'Review all information on the preview step, then click "Submit". You will receive a confirmation email with your submission reference number.',
  },
  {
    step: 5,
    title: "Track Your Submission",
    body: "Log in at any time to check your submission status. You will also receive email notifications whenever there is an update — such as acceptance, evidence requests, or a final decision.",
  },
  {
    step: 6,
    title: "Respond to Evidence Requests",
    body: "If the reviewing officer requests additional documentation, you will be notified by email. Log in, upload the requested files, and resubmit to continue the process.",
  },
  {
    step: 7,
    title: "Receive Your Safety Certificate",
    body: "Once your submission is approved, a formal Safety Certificate is issued with a certificate ID and ISO/IEC classification code. You can download the certificate PDF directly from the portal.",
  },
];

async function getInstructions(): Promise<string | null> {
  try {
    const meta = await db.metaProperty.findUnique({ where: { key: "instructions" } });
    if (!meta) return null;
    return typeof meta.value === "string" ? meta.value : String(meta.value);
  } catch {
    return null;
  }
}

export default async function InstructionsPage() {
  const customInstructions = await getInstructions();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Nav */}
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>
          <Link
            href="/sign-up"
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Register Now
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16">
        {/* Page heading */}
        <div className="mb-12 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-blue-100 p-3 dark:bg-blue-900/30">
            <BookOpen size={28} className="text-blue-700 dark:text-blue-400" />
          </div>
          <h1 className="mb-3 text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">
            How to Apply for an AI Safety Certificate
          </h1>
          <p className="mx-auto max-w-xl text-base text-zinc-500 dark:text-zinc-400">
            Follow the steps below to submit your AI system safety certification
            request through the NEXUS portal.
          </p>
        </div>

        {/* Custom instructions from DB (if set by admin) */}
        {customInstructions && (
          <div className="mb-10 rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm leading-relaxed text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
            {customInstructions}
          </div>
        )}

        {/* Step-by-step */}
        <ol className="space-y-5">
          {STEPS.map((item) => (
            <li
              key={item.step}
              className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800"
            >
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">
                {item.step}
              </div>
              <div>
                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-50">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {item.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Requirements box */}
        <div className="mt-10 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-700 dark:bg-zinc-800">
          <h2 className="mb-4 text-base font-semibold text-zinc-900 dark:text-zinc-50">
            What you will need
          </h2>
          <ul className="space-y-2">
            {[
              "Valid organisation email address",
              "Organisation name and ID (OID)",
              "AI system / model name and version",
              "Country of development and developing organisation",
              "Proposed ISO/IEC classification code (if known)",
              "Technical documentation: architecture spec, safety evaluation, intended use case",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0 text-green-600" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* CTA */}
        <div className="mt-10 text-center">
          <Link
            href="/sign-up"
            className="inline-block rounded-lg bg-blue-700 px-8 py-3 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Create an Account &amp; Apply
          </Link>
          <p className="mt-3 text-xs text-zinc-400">
            Already have an account?{" "}
            <Link href="/sign-in" className="text-blue-600 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6 text-center text-xs text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900">
        © {new Date().getFullYear()} National AI Safety Certification Authority (NASCA) · NEXUS Portal
      </footer>
    </div>
  );
}
