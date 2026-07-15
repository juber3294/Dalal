import { describe, expect, it } from "vitest";
import { cn, currency } from "./utils";

describe("currency", () => {
  it("formats a whole rupee amount with the ₹ symbol and thousands separator", () => {
    expect(currency(2500)).toBe("₹2,500");
  });

  it("rounds off fractional paise since maximumFractionDigits is 0", () => {
    expect(currency(2350.8)).toBe("₹2,351");
  });

  it("formats zero", () => {
    expect(currency(0)).toBe("₹0");
  });
});

describe("cn", () => {
  it("merges class names, letting the later conflicting Tailwind class win", () => {
    expect(cn("h-8 bg-white", "bg-leaf")).toBe("h-8 bg-leaf");
  });

  it("drops falsy values", () => {
    expect(cn("a", false, undefined, null, "b")).toBe("a b");
  });
});
