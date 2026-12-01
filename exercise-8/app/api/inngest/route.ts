import { serve } from "inngest/next";
import { approvalWorkflow } from "../../inngest/functions/approval-workflow";
import { inngest } from "../../../lib/inngest";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [approvalWorkflow],
});
