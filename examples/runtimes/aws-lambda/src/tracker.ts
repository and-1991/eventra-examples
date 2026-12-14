import { Eventra } from "@eventra_dev/eventra-sdk";

// Created once per execution environment (outside the handler), reused by warm invocations.
// The SDK detects Lambda (AWS_LAMBDA_FUNCTION_NAME): a send starts on each track(), with retry,
// because a frozen environment never runs a batch timer.
export const tracker = new Eventra({
  apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server
  endpoint: process.env.EVENTRA_ENDPOINT ?? "http://localhost:4000/track",
  enabled: process.env.EVENTRA_ENABLED !== "false",
  defaultProperties: { example: "aws-lambda", functionName: process.env.AWS_LAMBDA_FUNCTION_NAME },
});
