import { createServer } from "node:http";

const events = [
  { type: "task.queued", status: "queued" },
  { type: "task.started", status: "running" },
  { type: "task.checked", status: "running", checks: 3 },
  { type: "task.finished", status: "completed" },
];

const port = Number(process.argv[2] ?? "8080");
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error("Usage: node server.mjs [port]");
  process.exit(2);
}

const server = createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (request.method !== "GET" || url.pathname !== "/events") {
    response.writeHead(404).end("GET /events\n");
    return;
  }

  const rawCursor = request.headers["last-event-id"] ?? "0";
  const rawInterval = url.searchParams.get("interval") ?? "700";
  const cursor = Number(rawCursor);
  const interval = Number(rawInterval);

  if (!/^\d+$/.test(rawCursor) || cursor > events.length ||
      !/^\d+$/.test(rawInterval) || interval < 50 || interval > 10000) {
    response.writeHead(400).end("Invalid event ID or interval.\n");
    return;
  }
  if (cursor === events.length) {
    response.writeHead(204).end();
    return;
  }

  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache",
  });
  response.write("retry: 700\n\n");

  let index = cursor;
  const timer = setInterval(() => {
    const { type, ...data } = events[index];
    index++;
    response.write("id: " + index + "\nevent: " + type + "\ndata: " + JSON.stringify(data) + "\n\n");
    if (index === events.length) response.end();
  }, interval);
  response.once("close", () => clearInterval(timer));
});

server.listen(port, "127.0.0.1", () => {
  console.log("Listening on http://127.0.0.1:" + server.address().port);
});
