import { crear } from "@/lib/crud";

export const POST = (req: Request) => crear(req, "parcelas");
