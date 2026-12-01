// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TracedLine } from "@/lib/live/report";

// A fake Langfuse: no network, no keys.
const calls: {
  name: string;
  body: Record<string, unknown>;
  opts: Record<string, unknown>;
  attrs: Record<string, unknown> | null;
  ended: Date | null;
}[] = [];
let currentAttrs: Record<string, unknown> | null = null;

vi.mock("@langfuse/tracing", () => ({
  propagateAttributes: (attrs: Record<string, unknown>, fn: () => void) => {
    currentAttrs = attrs;
    fn();
    currentAttrs = null;
  },
  startObservation: (
    name: string,
    body: Record<string, unknown>,
    opts: Record<string, unknown>,
  ) => {
    const call = {
      name,
      body,
      opts,
      attrs: currentAttrs,
      ended: null as Date | null,
    };
    calls.push(call);
    return { end: (d: Date) => (call.ended = d) };
  },
}));

const configured = vi.fn(() => true);
vi.mock("@/lib/ai/langfuse", () => ({
  isLangfuseConfigured: () => configured(),
  traceParent: async (id: string) => ({ traceId: `trace-${id}` }),
}));

import { traceLine } from "@/lib/cast/trace";

const line: TracedLine = {
  broadcastId: "b-1",
  gameId: "g1",
  line: 2,
  kind: "play",
  energy: "HUGE",
  update: "[HUGE MOMENT, go wild] Ada surges.",
  transcript: "What a swing!",
  usage: {} as TracedLine["usage"],
  sentAt: "2026-01-01T00:00:00.000Z",
  firstAudioAt: "2026-01-01T00:00:00.850Z",
  endedAt: "2026-01-01T00:00:03.000Z",
  latencyMs: 850,
  audioSeconds: 2.1,
  model: "gemini-3.8-live",
  voice: "Charon",
  persona: "Jonas",
  tokens: { input: 100, output: 190, total: 290 } as TracedLine["tokens"],
  cost: { input: 0.001, output: 0.002, total: 0.003 } as TracedLine["cost"],
};

describe("traceLine", () => {
  beforeEach(() => {
    calls.length = 0;
    configured.mockReturnValue(true);
  });

  it("sends nothing without Langfuse keys", async () => {
    configured.mockReturnValue(false);
    await traceLine(line);
    expect(calls).toHaveLength(0);
  });

  it("sends one commentary-line generation in the broadcast's trace and session", async () => {
    await traceLine(line);
    expect(calls).toHaveLength(1);
    const [c] = calls;
    expect(c.name).toBe("commentary-line");
    expect(c.opts).toMatchObject({
      asType: "generation",
      parentSpanContext: { traceId: "trace-b-1" },
    });
    expect(c.attrs).toEqual({ sessionId: "b-1", traceName: "broadcast" });
    expect(c.body).toMatchObject({
      model: "gemini-3.8-live",
      input: line.update,
      output: line.transcript,
      usageDetails: line.tokens,
      costDetails: line.cost,
      metadata: {
        gameId: "g1",
        line: 2,
        energy: "HUGE",
        persona: "Jonas",
        voice: "Charon",
        latencyMs: 850,
        audioSeconds: 2.1,
      },
    });
    expect(c.ended?.toISOString()).toBe(line.endedAt);
  });

  it("skips completionStartTime when no audio came", async () => {
    await traceLine({ ...line, firstAudioAt: null, latencyMs: null });
    expect(calls[0].body).not.toHaveProperty("completionStartTime");
  });
});
