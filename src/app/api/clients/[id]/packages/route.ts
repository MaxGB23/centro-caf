import { NextRequest, NextResponse } from "next/server";
import { getClientPackages } from "@/modules/packages/queries/get-client-packages";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const packages = await getClientPackages(id);
    return NextResponse.json(packages);
  } catch (error) {
    console.error("Error fetching client packages:", error);
    return NextResponse.json(
      { error: "Failed to fetch packages" },
      { status: 500 }
    );
  }
}
