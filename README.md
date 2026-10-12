# SSE Replay Kit

Replay a small task lifecycle over Server-Sent Events. Use the feed to test a progress indicator, inspect event ordering, or reproduce a reconnect without running your application backend.

## Start the server

Requires Node.js 22 or later. Run the script from the repository root.

    node server.mjs

It binds to 127.0.0.1:8080. Pass a port as the first argument to use another port. A zero port asks the OS to pick an available one.

## Watch events arrive

    curl -N 'http://127.0.0.1:8080/events?interval=250'

The interval is in milliseconds and accepts values from 50 to 10000. The default is 700 ms. Each event includes an ID, a named event type, and a JSON payload.

| ID | Event | Payload |
| --- | --- | --- |
| 1 | task.queued | status queued |
| 2 | task.started | status running |
| 3 | task.checked | status running and checks 3 |
| 4 | task.finished | status completed |

The server closes the stream after event 4. Browser clients can close their EventSource when task.finished arrives.

## Resume after a disconnect

    curl -N -H 'Last-Event-ID: 2' 'http://127.0.0.1:8080/events?interval=50'

The first event returned is ID 3. A request with ID 4 returns HTTP 204, which tells browser EventSource clients to stop reconnecting. Each client replays the same fixture at its own pace.

## Inspect a frame

The stream starts with a retry field that sets the browser reconnection delay to 700 ms. The interval query sets a separate delay between the fixture events.

    id: 3
    event: task.checked
    data: {"status":"running","checks":3}

A task interface can store the most recent ID and update its progress from event data. Test the resume path by doing an initial read, then opening another connection with the last observed ID.

## Check response codes

    curl -i -H 'Last-Event-ID: 4' http://127.0.0.1:8080/events
    curl -i 'http://127.0.0.1:8080/events?interval=0'

The first request returns 204 because the cursor has reached the end. The second returns 400 because the interval is below 50 ms. Unrecognized paths return 404.

## Use it while debugging

- Look for blank lines between SSE messages. Each blank line ends a frame.
- Use curl with -N to see frames as they arrive.
- Listen for the named event types in browser EventSource clients.
- Compare the event ID with the Last-Event-ID sent after disconnecting.

The fixture is in memory and repeats from the start for new clients. Use the recorded IDs when testing resumable streams.

[Server-Sent Events specification](https://html.spec.whatwg.org/multipage/server-sent-events.html)
