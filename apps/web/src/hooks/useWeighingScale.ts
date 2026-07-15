import { useCallback, useEffect, useRef, useState } from "react";

export type ScaleStatus = "disconnected" | "connecting" | "connected" | "reading" | "stableWeight" | "error";

export type ScaleUnit = "kg" | "quintal" | "ton";

export type ScaleReading = { weight: number; unit: ScaleUnit; stable: boolean };

const RECONNECT_DELAY_MS = 2000;

/**
 * Reads live weight from an electronic weighing scale over the Web Serial API. Most mandi-yard
 * scales emit continuous ASCII frames like `ST,GS,+  0154.5kg` (ST=stable/US=unstable, GS=gross)
 * over RS232-to-USB — this parses that stream and exposes just the latest reading + a small
 * state machine, so a form only needs to watch `reading` for a `stable: true` value.
 */
export function useWeighingScale(options?: { mock?: boolean }) {
  const [status, setStatus] = useState<ScaleStatus>("disconnected");
  const [reading, setReading] = useState<ScaleReading | null>(null);
  const [error, setError] = useState("");

  const portRef = useRef<SerialPort | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const mockCleanupRef = useRef<(() => void) | null>(null);
  const stoppedRef = useRef(false);

  const isSupported = typeof navigator !== "undefined" && "serial" in navigator;

  const handleLine = useCallback((line: string) => {
    const parsed = parseScaleFrame(line);
    if (!parsed || Number.isNaN(parsed.weight)) return;
    setReading(parsed);
    setStatus(parsed.stable ? "stableWeight" : "reading");
  }, []);

  const readLoop = useCallback(
    async (port: SerialPort) => {
      const readable = port.readable;
      if (!readable) return;
      // TS's lib.dom TextDecoderStream types are stricter than what ReadableStream<Uint8Array>
      // from the Web Serial spec actually satisfies at runtime — safe to bridge with a cast.
      const textStream = readable.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).pipeThrough(new TransformStream(new LineBreakTransformer()));
      const reader = textStream.getReader();
      readerRef.current = reader;

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) handleLine(value);
        }
      } catch (err) {
        if (stoppedRef.current) return;
        setStatus("error");
        setError(err instanceof Error ? err.message : "Scale connection dropped unexpectedly");
        scheduleReconnect(port);
      }
    },
    [handleLine]
  );

  const scheduleReconnect = useCallback(
    (port: SerialPort) => {
      if (stoppedRef.current) return;
      setTimeout(async () => {
        if (stoppedRef.current) return;
        try {
          await port.open({ baudRate: 9600 });
          portRef.current = port;
          setStatus("connected");
          setError("");
          readLoop(port);
        } catch {
          scheduleReconnect(port);
        }
      }, RECONNECT_DELAY_MS);
    },
    [readLoop]
  );

  const connect = useCallback(async () => {
    setError("");
    stoppedRef.current = false;

    if (options?.mock) {
      setStatus("connected");
      mockCleanupRef.current = startMockScaleStream(handleLine);
      return;
    }

    if (!isSupported) {
      setStatus("error");
      setError("Web Serial API is not supported in this browser.");
      return;
    }

    try {
      setStatus("connecting");
      const port = await navigator.serial!.requestPort();
      await port.open({ baudRate: 9600 });
      portRef.current = port;
      setStatus("connected");
      readLoop(port);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Failed to connect to scale");
    }
  }, [handleLine, isSupported, options?.mock, readLoop]);

  const disconnect = useCallback(async () => {
    stoppedRef.current = true;
    mockCleanupRef.current?.();
    mockCleanupRef.current = null;

    await readerRef.current?.cancel().catch(() => undefined);
    readerRef.current = null;

    await portRef.current?.close().catch(() => undefined);
    portRef.current = null;

    setStatus("disconnected");
    setReading(null);
  }, []);

  // Web Serial fires a global 'disconnect' event (e.g. USB cable unplugged) — catch that for our
  // own port specifically and kick off the same reconnect loop used for a mid-read failure.
  useEffect(() => {
    if (!isSupported) return;
    const serial = navigator.serial!;
    const onDisconnect = (event: Event) => {
      if (event.target !== portRef.current) return;
      setStatus("disconnected");
      const port = portRef.current;
      portRef.current = null;
      if (port) scheduleReconnect(port);
    };
    serial.addEventListener("disconnect", onDisconnect);
    return () => serial.removeEventListener("disconnect", onDisconnect);
  }, [isSupported, scheduleReconnect]);

  useEffect(() => () => void disconnect(), [disconnect]);

  return { status, reading, error, isSupported, connect, disconnect };
}

/** Buffers raw decoded text and emits one event per complete line (`\r\n` or `\n` terminated). */
class LineBreakTransformer implements Transformer<string, string> {
  private buffer = "";

  transform(chunk: string, controller: TransformStreamDefaultController<string>) {
    this.buffer += chunk;
    const lines = this.buffer.split(/\r\n|\n/);
    this.buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length > 0) controller.enqueue(trimmed);
    }
  }

  flush(controller: TransformStreamDefaultController<string>) {
    const trimmed = this.buffer.trim();
    if (trimmed.length > 0) controller.enqueue(trimmed);
  }
}

/**
 * Parses a standard indicator frame, e.g. `ST,GS,+  0154.5kg`. `ST` = stable, `US` = unstable;
 * the second field (`GS`/`NT`/...) is the measurement mode and isn't otherwise used here.
 * Returns null for lines that don't match — noise/partial frames are simply dropped.
 */
export function parseScaleFrame(line: string): ScaleReading | null {
  const match = line.match(/^(ST|US)\s*,\s*(\w+)\s*,\s*([+-]?)\s*(\d+(?:\.\d+)?)\s*(kgs?|q(?:uintal)?|t(?:on)?)?/i);
  if (!match) return null;
  const [, stability, , sign, digits] = match;
  const unitRaw = match[5];
  const weight = Number(digits) * (sign === "-" ? -1 : 1);
  return { weight, unit: normalizeUnit(unitRaw), stable: stability.toUpperCase() === "ST" };
}

function normalizeUnit(raw?: string): ScaleUnit {
  const normalized = (raw ?? "kg").toLowerCase();
  if (normalized.startsWith("q")) return "quintal";
  if (normalized.startsWith("t")) return "ton";
  return "kg";
}

/** Emits a realistic settle-to-stable sequence (a few noisy US frames, then repeated ST frames) so the hook can be exercised without physical hardware. */
export function startMockScaleStream(onLine: (line: string) => void, targetWeightKg = 40 + Math.random() * 120) {
  let tick = 0;
  const interval = setInterval(() => {
    tick += 1;
    const settled = tick >= 4;
    const jitter = settled ? 0 : (Math.random() - 0.5) * 6;
    const value = Math.max(0, targetWeightKg + jitter).toFixed(1);
    onLine(`${settled ? "ST" : "US"},GS,+${value.padStart(8, " ")}kg`);
  }, 500);
  return () => clearInterval(interval);
}
