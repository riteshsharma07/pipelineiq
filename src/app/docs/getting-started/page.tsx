import Link from "next/link";

export const metadata = {
  title: "Getting Started",
  description: "Run PipelineIQ locally, sign in with the demo account, and review the deal workflow.",
  alternates: { canonical: "/docs/getting-started" },
};

export default function GettingStarted() {
  return (
    <main className="min-h-screen bg-[#f6f5f0] px-4 py-10 text-[#16211d]">
      <article className="mx-auto max-w-3xl border border-[#d8d2c1] bg-white p-6">
        <Link className="text-sm font-semibold text-[#557a68]" href="/">PipelineIQ</Link>
        <h1 className="mt-4 text-3xl font-semibold">Getting started with PipelineIQ</h1>
        <p className="mt-4 text-[#607067]">Install dependencies, copy `.env.example` to `.env`, then run `npm run dev` and sign in with demo@pipelineiq.dev / demo1234.</p>
        <h2 className="mt-8 text-xl font-semibold">Core workflow</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[#607067]">
          <li>Open the dashboard and review weighted forecast metrics.</li>
          <li>Create or edit a deal, assigning ownership to a team member.</li>
          <li>Search, filter, sort, and export the current view as CSV.</li>
          <li>Review the immutable activity feed in the right panel.</li>
        </ol>
        <h2 className="mt-8 text-xl font-semibold">FAQ</h2>
        <dl className="mt-3 space-y-4 text-[#607067]">
          <div><dt className="font-semibold text-[#16211d]">Does it use a real database?</dt><dd>Yes. It stores users, sessions, deals, and audit events in SQLite.</dd></div>
          <div><dt className="font-semibold text-[#16211d]">Can I deploy it?</dt><dd>Yes. Set `NEXT_PUBLIC_APP_URL` and a durable `DATABASE_URL` path on Vercel or another Node host.</dd></div>
        </dl>
      </article>
    </main>
  );
}
