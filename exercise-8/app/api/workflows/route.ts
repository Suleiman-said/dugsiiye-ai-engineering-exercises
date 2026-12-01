import { NextResponse } from "next/server";
import { inngest } from "../../../lib/inngest";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const action =
    typeof body === "object" && body !== null && "action" in body
      ? body.action
      : undefined;

  if (typeof action !== "string" || action.trim().length === 0) {
    return NextResponse.json(
      { error: "Enter an action to submit for approval." },
      { status: 400 },
    );
  }

  if (action.trim().length > 500) {
    return NextResponse.json(
      { error: "Actions must be 500 characters or fewer." },
      { status: 400 },
    );
  }

  const requestId = crypto.randomUUID();

  try {
    await inngest.send({
      name: "workflow/start",
      data: { requestId, action: action.trim() },
    });
  } catch (error) {
    console.error("Could not start approval workflow", error);
    return NextResponse.json(
      { error: "Could not start the workflow. Check your Inngest configuration." },
      { status: 502 },
    );
  }

  return NextResponse.json(
    {
      requestId,
      action: action.trim(),
      status: "pending_approval",
      createdAt: new Date().toISOString(),
    },
    { status: 202 },
  );
}
