import { NextResponse } from "next/server";
import { loadProductLinks } from "@/lib/productLinks";

export const revalidate = 604800;

/** Read by custom-worker.js to answer 404 for products that don't exist; see lib/productLinks.ts. */
export async function GET() {
  // A failure throws, so an incomplete list is never cached.
  return NextResponse.json(await loadProductLinks());
}
