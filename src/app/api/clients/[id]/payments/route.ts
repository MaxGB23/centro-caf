import { NextRequest, NextResponse } from "next/server";
import { getClientPayments } from "@/modules/payments/queries/get-client-payments";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const payments = await getClientPayments(id);
    return NextResponse.json(payments);
  } catch (error) {
    console.error("Error fetching client payments:", error);
    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 }
    );
  }
}
