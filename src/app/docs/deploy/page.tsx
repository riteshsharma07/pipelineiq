import Link from "next/link";

export const metadata = {
  title: "Deploy PipelineIQ",
  description: "Deploy PipelineIQ to Vercel, configure environment variables, and verify production auth and CRUD.",
  alternates: { canonical: "/docs/deploy" },
};

export default function DeployPage() {
  return (
    <main className="min-h-screen bg-[#f6f5f0] px-4 py-10 text-[#16211d]">
      <article className="mx-auto max-w-3xl border border-[#d8d2c1] bg-white p-6">
        <Link className="text-sm font-semibold text-[#557a68]" href="/">PipelineIQ</Link>
        <h1 className="mt-4 text-3xl font-semibold">Deploy PipelineIQ</h1>
        <p className="mt-4 leading-7 text-[#607067]">
          Import the public GitHub repository into Vercel, keep the default Next.js build command, and set the app URL so canonical links, OpenGraph images, robots.txt, and the sitemap point at production.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Environment variables</h2>
        <dl className="mt-3 space-y-4 text-[#607067]">
          <div><dt className="font-semibold text-[#16211d]">NEXT_PUBLIC_APP_URL</dt><dd>The deployed absolute URL, for example https://pipelineiq-iota.vercel.app.</dd></div>
          <div><dt className="font-semibold text-[#16211d]">DATABASE_URL</dt><dd>Local SQLite path for development. Vercel demo requests fall back to a seeded runtime store when node:sqlite is unavailable.</dd></div>
        </dl>
        <h2 className="mt-8 text-xl font-semibold">Production verification</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[#607067]">
          <li>Open the live URL in a fresh browser session.</li>
          <li>Sign in with demo@pipelineiq.dev and demo1234.</li>
          <li>Create, edit, delete, search, filter, sort, and export a deal.</li>
          <li>Check /robots.txt, /sitemap.xml, and the social card image.</li>
        </ol>
      </article>
    </main>
  );
}
