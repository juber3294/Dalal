import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useBillComputation } from "./DalalWorkspace";

const baseForm = {
  quantity: "0",
  containerCount: "0",
  tareWeightPerContainerKg: "0",
  wastagePercent: "0",
  rateUnit: "KG" as const,
  sellingRate: "0",
  commissionRate: "0",
  expenseAmount: "0"
};

describe("useBillComputation", () => {
  it("computes a plain KG-rate sale with no deductions", () => {
    const { result } = renderHook(() =>
      useBillComputation({ ...baseForm, quantity: "100", sellingRate: "25", commissionRate: "6" })
    );
    expect(result.current.netKg).toBe(100);
    expect(result.current.grossAmount).toBe(2500);
    expect(result.current.commission).toBe(150);
    expect(result.current.payable).toBe(2350);
  });

  it("converts a MANN rate (per 20kg) to the same per-KG result as the equivalent KG rate", () => {
    const { result } = renderHook(() =>
      useBillComputation({ ...baseForm, quantity: "100", rateUnit: "MANN", sellingRate: "500", commissionRate: "6" })
    );
    // Rs 500/mann == Rs 25/kg, so this should match the plain-KG-rate case above.
    expect(result.current.effectiveRate).toBe(25);
    expect(result.current.grossAmount).toBe(2500);
    expect(result.current.payable).toBe(2350);
  });

  it("deducts tare weight and wastage percent before pricing", () => {
    const { result } = renderHook(() =>
      useBillComputation({
        ...baseForm,
        quantity: "1000",
        containerCount: "10",
        tareWeightPerContainerKg: "2",
        wastagePercent: "5",
        sellingRate: "20",
        commissionRate: "6",
        expenseAmount: "200"
      })
    );
    expect(result.current.tare).toBe(20); // 10 containers * 2kg
    expect(result.current.netKg).toBeCloseTo(931); // (1000 - 20) * 0.95
    expect(result.current.grossAmount).toBeCloseTo(18620);
    expect(result.current.commission).toBeCloseTo(1117.2);
    expect(result.current.payable).toBeCloseTo(17302.8);
  });

  it("subtracts commission and custom expenses from the gross amount", () => {
    const { result } = renderHook(() =>
      useBillComputation({ ...baseForm, quantity: "100", sellingRate: "10", commissionRate: "10", expenseAmount: "50" })
    );
    expect(result.current.grossAmount).toBe(1000);
    expect(result.current.commission).toBe(100);
    expect(result.current.expenses).toBe(50);
    expect(result.current.payable).toBe(850);
  });
});
