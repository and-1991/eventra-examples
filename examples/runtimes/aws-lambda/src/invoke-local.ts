// Runs both handlers locally with sample events, as `sam local invoke` would.
process.env.AWS_LAMBDA_FUNCTION_NAME ??= "eventra-example";
const { http, queue } = await import("./handler");

const result = await http({
  routeKey: "POST /export",
  requestContext: { authorizer: { jwt: { claims: { sub: "user_42" }, scopes: [] } } },
} as any);
console.log("http ->", result);

await queue({ Records: [{ messageId: "m1" }, { messageId: "m2" }] } as any);
console.log("queue -> done");

export {};
