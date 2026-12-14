// A one-purpose listener for scripts/test-branches.sh: answers the CLI's upload and appends the body's
// `branch` (or "-" when the CLI left it out) to the file given as the second argument.
import http from "node:http";
import { appendFileSync } from "node:fs";

const [port, outFile] = process.argv.slice(2);
http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const json = JSON.parse(body);
        appendFileSync(outFile, `${json.branch ?? "-"} ${(json.events ?? []).length}\n`);
      } catch {
        appendFileSync(outFile, "unparsable\n");
      }
      res.writeHead(200, { "content-type": "application/json" }).end('{"ok":true}');
    });
  })
  .listen(Number(port), "127.0.0.1");
