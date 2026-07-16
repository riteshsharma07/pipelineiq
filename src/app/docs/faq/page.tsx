import Link from "next/link";

export const metadata = {
  title: "PipelineIQ FAQ",
  description: "Answers about PipelineIQ pricing, persistence, demo login, roles, exports, and deployment.",
  alternates: { canonical: "/docs/faq" },
};

const faqs = [
  ["Is PipelineIQ free to use?", "Yes. The trial version is a free portfolio product with no paid plan."],
  ["Does PipelineIQ have authentication?", "Yes. It supports sign up, login, httpOnly sessions, bcrypt password hashing, and a demo login."],
  ["Does it use a real database?", "Local development uses SQLite tables for users, sessions, deals, and audit logs. Production demo requests use the same repository functions with a seeded Vercel-safe runtime store when SQLite is unavailable."],
  ["Can I export data?", "Yes. Authenticated users can export the current deal view as a CSV file."],
  ["What roles are supported?", "PipelineIQ supports admin, member, and viewer roles with server-side authorization for write actions."],
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <main className="min-h-screen bg-[#f6f5f0] px-4 py-10 text-[#16211d]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="mx-auto max-w-3xl border border-[#d8d2c1] bg-white p-6">
        <Link className="text-sm font-semibold text-[#557a68]" href="/">PipelineIQ</Link>
        <h1 className="mt-4 text-3xl font-semibold">PipelineIQ FAQ</h1>
        <dl className="mt-8 space-y-6">
          {faqs.map(([question, answer]) => (
            <div key={question}>
              <dt className="text-lg font-semibold">{question}</dt>
              <dd className="mt-2 leading-7 text-[#607067]">{answer}</dd>
            </div>
          ))}
        </dl>
      </article>
    </main>
  );
}
