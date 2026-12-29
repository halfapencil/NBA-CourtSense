import "server-only";
import postgres from "postgres";
import { headers } from "next/headers";
import { isAdmin } from "./auth";

// SQLAlchemy URLs like postgresql+psycopg2:// need the driver part removed
const url = process.env.DATABASE_URL!.replace(/^postgres(ql)?(\+\w+)?:/, "postgresql:");
export const sql = postgres(url, { ssl: "require", prepare: false, max: 3 });

export async function requireAdmin() {
  if (!isAdmin((await headers()).get("authorization"))) throw new Error("Not authorised");
}
