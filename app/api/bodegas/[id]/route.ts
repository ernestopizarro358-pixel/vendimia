import { borrar, editar } from "@/lib/crud";

export async function PATCH(req: Request, ctx: RouteContext<"/api/bodegas/[id]">) {
  return editar(req, "bodegas", (await ctx.params).id);
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/bodegas/[id]">) {
  return borrar(req, "bodegas", (await ctx.params).id);
}
