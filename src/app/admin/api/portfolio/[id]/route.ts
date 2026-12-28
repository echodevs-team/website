import { deletePortfolio, updatePortfolio } from "@/lib/content/admin-repository";
import { portfolioInputSchema } from "@/lib/content/validation";
import { adminError, adminJson, handleAdminError, parseAdminId, parseJsonWithSchema, requireAdminMutation } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    await requireAdminMutation(request);
    const id = parseAdminId((await params).id);
    const input = await parseJsonWithSchema(request, portfolioInputSchema);
    const item = await updatePortfolio(id, input);
    if (!item) return adminError(404, "not_found", "Portfolio item not found");
    return adminJson({ item });
  } catch (error) {
    return handleAdminError(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdminMutation(request);
    const id = parseAdminId((await params).id);
    const deleted = await deletePortfolio(id);
    if (!deleted) return adminError(404, "not_found", "Portfolio item not found");
    return adminJson({ ok: true });
  } catch (error) {
    return handleAdminError(error);
  }
}
