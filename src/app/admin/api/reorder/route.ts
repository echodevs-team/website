import { reorderContent } from "@/lib/content/admin-repository";
import { reorderInputSchema } from "@/lib/content/validation";
import { adminJson, handleAdminError, parseJsonWithSchema, requireAdminMutation } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await requireAdminMutation(request);
    const input = await parseJsonWithSchema(request, reorderInputSchema);
    await reorderContent(input.entity, input.ids);
    return adminJson({ ok: true });
  } catch (error) {
    return handleAdminError(error);
  }
}
