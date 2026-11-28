import { requerirSesion } from "@/lib/auth";

export async function GET(req: Request) {
  const c = await requerirSesion(req);
  if (c instanceof Response) return c;
  return Response.json({
    user: { id: c.userId, email: c.email, nombre: c.nombre },
    miembro: c.miembro,
    finca: c.finca,
  });
}
