import { NextResponse } from "next/server";
import { inngest } from "../../../../../lib/inngest";

interface RouteContext {
  params: Promise<{ requestId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { requestId } = await context.params;
  const body: unknown = await request.json().catch(() => null);

  if (
    typeof body !== "object" ||
    body === null ||
    !("approved" in body) ||
    typeof body.approved !== "boolean"
  ) {
    return NextResponse.json(
      { error: "Choose whether to approve or reject this request." },
      { status: 400 },
    );
  }

  const reason =
    "reason" in body && typeof body.reason === "string"
      ? body.reason.trim()
      : "";

  if (!body.approved && !reason) {
    return NextResponse.json(
      { error: "Add a reason before rejecting this request." },
      { status: 400 },
    );
  }

  try {
    await inngest.send({
      name: "workflow/approval",
      data: { requestId, approved: body.approved, reason },
    });
  } catch (error) {
    console.error("Could not send workflow approval", error);
    return NextResponse.json(
      { error: "Could not send your decision. Check your Inngest configuration." },
      { status: 502 },
    );
  }

  return NextResponse.json({ requestId, approved: body.approved });
}
