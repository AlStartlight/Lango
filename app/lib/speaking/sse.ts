import "server-only";

import { toHttpError } from "@/lib/ai/deepseek";

/**
 * Minimal SSE writer for the speaking turn route.
 *
 * Event names follow FS-10: `meta`, `transcript`, `delta`, `coach`, `done`,
 * `error`. A heartbeat comment keeps proxies from buffering or timing out the
 * stream while the model is still thinking.
 */

const HEARTBEAT_MS = 15_000;

export interface SseSink {
  send(event: string, data: unknown): void;
  isClosed(): boolean;
}

export const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

export function createSseResponse(
  run: (sink: SseSink, signal: AbortSignal) => Promise<void>,
  requestSignal: AbortSignal,
): Response {
  const encoder = new TextEncoder();
  let closed = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };

      const sink: SseSink = {
        send(event, data) {
          write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        },
        isClosed: () => closed,
      };

      heartbeat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);

      try {
        await run(sink, requestSignal);
      } catch (error) {
        // After the headers are sent, the only honest channel is an event.
        const http = toHttpError(error);
        sink.send("error", {
          code: http.code,
          message: http.message,
          retryable: http.retryable,
        });
      } finally {
        if (heartbeat) clearInterval(heartbeat);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Already closed by the consumer.
          }
        }
      }
    },
    cancel() {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, { headers: SSE_HEADERS });
}
