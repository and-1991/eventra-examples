import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2, SQSEvent } from "aws-lambda";
import { tracker } from "./tracker";

// API Gateway (HTTP API) handler.
export async function http(event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> {
  const userId = event.requestContext.authorizer?.jwt?.claims?.sub?.toString() ?? "lambda_user";
  tracker.withUser(userId).track("lambda_http_request", { properties: { route: event.routeKey } });
  if (event.routeKey === "POST /export") {
    tracker.withUser(userId).track("lambda_export_clicked");
  }
  // Still await flush() before returning: the environment is frozen as soon as the handler resolves.
  const { delivered, pending } = await tracker.flush();
  return { statusCode: 200, body: JSON.stringify({ ok: true, delivered, pending }) };
}

// SQS handler: one event per message, one flush per batch.
export async function queue(event: SQSEvent): Promise<void> {
  for (const record of event.Records) {
    tracker.track("lambda_sqs_message", { userId: "lambda_worker", properties: { messageId: record.messageId } });
  }
  await tracker.flush();
}
