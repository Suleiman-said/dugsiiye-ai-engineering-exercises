# Flowstate — Approval workflows

A Next.js dashboard for submitting actions for approval and reviewing decisions. The Inngest function waits up to one hour for an approval event, then completes or rejects the workflow.

## Getting started

```bash
npm install
npm run dev
```

Configure Inngest to deliver `workflow/start` events and run the function at `/api/inngest`. During local development, start the Inngest Dev Server alongside Next.js:

```bash
npx inngest-cli@latest dev
```

Copy `.env.example` to `.env.local` so the SDK sends events to the local Dev Server.
The dashboard submits start and approval events through the Next.js API routes. Inngest configuration errors are surfaced in the dashboard. Request history is saved in the current browser's local storage; it is not shared between users or devices.

## Workflow

- `POST /api/workflows` validates an action and sends a `workflow/start` event.
- The `approval-workflow` function waits up to one hour for `workflow/approval` with the matching request ID.
- `POST /api/workflows/[requestId]/approval` sends an approve or reject decision.
- Approved actions are represented by the workflow's `execute-action` step; replace its logging/result with the actual application operation when integrating a real action.

## Production

Set `INNGEST_EVENT_KEY` for event delivery and configure the Inngest app to sync against the deployed `/api/inngest` endpoint. Add durable storage and authentication before using the browser-backed request list in a multi-user production workflow.
