import { borrar, editar } from "@/lib/crud";

export async function PATCH(req: Request, ctx: RouteContext<"/api/parcelas/[id]">) {
  return editar(req, "parcelas", (await ctx.params).id);
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/parcelas/[id]">) {
  return borrar(req, "parcelas", (await ctx.params).id);
}
