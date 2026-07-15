import { describe, expect, it, vi } from "vitest";
import { parseScaleFrame, startMockScaleStream } from "./useWeighingScale";

describe("parseScaleFrame", () => {
  it("parses a stable frame", () => {
    expect(parseScaleFrame("ST,GS,+  0154.5kg")).toEqual({ weight: 154.5, unit: "kg", stable: true });
  });

  it("parses an unstable frame", () => {
    expect(parseScaleFrame("US,GS,+0032.0kg")).toEqual({ weight: 32, unit: "kg", stable: false });
  });

  it("parses a negative reading", () => {
    expect(parseScaleFrame("ST,NT,-0005.0kg")).toEqual({ weight: -5, unit: "kg", stable: true });
  });

  it("normalizes quintal and ton units", () => {
    expect(parseScaleFrame("ST,GS,+0002.5q")?.unit).toBe("quintal");
    expect(parseScaleFrame("ST,GS,+0001.0ton")?.unit).toBe("ton");
  });

  it("defaults to kg when no unit is present", () => {
    expect(parseScaleFrame("ST,GS,+0010.0")?.unit).toBe("kg");
  });

  it("returns null for noise/garbage lines", () => {
    expect(parseScaleFrame("garbage line 12345")).toBeNull();
    expect(parseScaleFrame("")).toBeNull();
  });
});

describe("startMockScaleStream", () => {
  it("emits unstable frames first, then converges to a stable reading at the target weight", () => {
    vi.useFakeTimers();
    const lines: string[] = [];
    const stop = startMockScaleStream((line) => lines.push(line), 100);

    vi.advanceTimersByTime(500 * 5);
    stop();
    vi.useRealTimers();

    expect(lines.length).toBe(5);
    expect(lines.slice(0, 3).every((line) => line.startsWith("US,"))).toBe(true);
    const last = parseScaleFrame(lines[lines.length - 1]);
    expect(last?.stable).toBe(true);
    expect(last?.weight).toBeCloseTo(100, 0);
  });
});
