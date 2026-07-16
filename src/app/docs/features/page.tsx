import Link from "next/link";

export const metadata = {
  title: "PipelineIQ Features",
  description: "Explore PipelineIQ auth, CRM deal management, forecasting analytics, audit logs, and role-based workflows.",
  alternates: { canonical: "/docs/features" },
};

export default function FeaturesPage() {
  const features = [
    ["Secure auth", "Email/password login, bcrypt password hashing, httpOnly session cookies, and a seeded demo account."],
    ["Deal CRUD", "Create, read, update, soft-delete, search, filter, sort, and export sales opportunities."],
    ["Forecasting", "Weighted pipeline metrics, stage totals, health scoring, and top weighted opportunities."],
    ["Roles", "Admin, member, and viewer roles are enforced on the server before mutations are accepted."],
    ["Auditability", "Every create, update, and delete writes a reviewable activity record."],
    ["Responsive UX", "Desktop tables, mobile cards, keyboard focus states, empty states, and a command palette."],
  ];

  return (
    <main className="min-h-screen bg-[#f6f5f0] px-4 py-10 text-[#16211d]">
      <article className="mx-auto max-w-4xl">
        <Link className="text-sm font-semibold text-[#557a68]" href="/">PipelineIQ</Link>
        <h1 className="mt-4 text-3xl font-semibold">PipelineIQ features</h1>
        <p className="mt-4 max-w-2xl text-[#607067]">
          PipelineIQ is a focused CRM workspace for B2B teams that need a usable sales pipeline, real auth, reliable data boundaries, and a forecast story a reviewer can understand quickly.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {features.map(([title, body]) => (
            <section key={title} className="border border-[#d8d2c1] bg-white p-5">
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-3 leading-7 text-[#607067]">{body}</p>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
