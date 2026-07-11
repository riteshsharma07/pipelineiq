import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f5f0] px-4">
      <section className="max-w-md border border-[#d8d2c1] bg-white p-6 text-center">
        <p className="text-sm font-semibold text-[#607067]">404</p>
        <h1 className="mt-2 text-2xl font-semibold">This route is not in the pipeline.</h1>
        <p className="mt-3 text-[#607067]">Return to the dashboard and keep the revenue review moving.</p>
        <Link className="primary-button mt-5" href="/">Back to PipelineIQ</Link>
      </section>
    </main>
  );
}
