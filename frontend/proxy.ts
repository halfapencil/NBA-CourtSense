import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "./lib/auth";

export function proxy(req: NextRequest) {
  if (isAdmin(req.headers.get("authorization"))) return NextResponse.next();
  return new NextResponse("Sign in required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="CourtSense admin"' },
  });
}

export const config = { matcher: "/admin/:path*" };
