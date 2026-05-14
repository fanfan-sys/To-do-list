import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { message: "Hello, world!" },
    { headers: { 'Cache-Control': 'private, max-age=30, stale-while-revalidate=60' } }
  );
}