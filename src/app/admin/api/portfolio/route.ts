import { createPortfolio, listAdminPortfolio } from "@/lib/content/admin-repository";
import { portfolioInputSchema } from "@/lib/content/validation";
import { adminJson, handleAdminError, parseJsonWithSchema, requireAdminMutation, requireAdminRead } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAdminRead(request);
    return adminJson({ items: await listAdminPortfolio() });
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminMutation(request);
    const input = await parseJsonWithSchema(request, portfolioInputSchema);
    const item = await createPortfolio(input);
    return adminJson({ item }, 201);
  } catch (error) {
    return handleAdminError(error);
  }
}
