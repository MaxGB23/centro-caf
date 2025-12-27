import { NextRequest, NextResponse } from "next/server";
import { getClientSessions } from "@/modules/sessions/queries/get-client-sessions";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sessions = await getClientSessions(id);
    return NextResponse.json(sessions);
  } catch (error) {
    console.error("Error fetching client sessions:", error);
    return NextResponse.json(
      { error: "Failed to fetch sessions" },
      { status: 500 }
    );
  }
}
