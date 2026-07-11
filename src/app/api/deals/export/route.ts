import { requireUser } from "@/lib/auth";
import { listDeals } from "@/lib/db";
import { dealQuerySchema } from "@/lib/validators";

export const runtime = "nodejs";

function cell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const user = await requireUser();
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const query = dealQuerySchema.parse({ ...params, page: 1 });
  const { rows } = listDeals(user, query);
  const csv = [
    ["Company", "Contact", "Value", "Stage", "Probability", "Close date", "Owner", "Next step"].map(cell).join(","),
    ...rows.map((deal) =>
      [deal.company, deal.contact, deal.value, deal.stage, `${deal.probability}%`, deal.closeDate, deal.ownerName, deal.nextStep]
        .map(cell)
        .join(","),
    ),
  ].join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="pipelineiq-deals.csv"',
    },
  });
}
