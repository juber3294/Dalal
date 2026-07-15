export type ExpenseInput = {
  label: string;
  amount: number;
};

const KG_PER_MANN = 20;

export type SaleTotalsInput = {
  /** Billed quantity in canonical KG. */
  quantity: number;
  sellingRate: number;
  /** Which unit sellingRate is quoted in — dalals commonly quote per mann (20kg), not per kg. */
  rateUnit?: "KG" | "MANN";
  /** Tara: containerCount * tareWeightPerContainerKg is removed from gross weight before pricing. */
  containerCount?: number;
  tareWeightPerContainerKg?: number;
  /** Post-tara % deduction for moisture/spoilage loss discovered at buyer re-weighment. */
  wastagePercent?: number;
  commissionRate: number;
  expenses?: ExpenseInput[];
};

export function calculateSaleTotals(input: SaleTotalsInput) {
  const tareWeightKg = (input.containerCount ?? 0) * (input.tareWeightPerContainerKg ?? 0);
  const netWeightKg = input.quantity - tareWeightKg;

  const wastagePercent = input.wastagePercent ?? 0;
  // Not clamped to zero on purpose: a non-positive billable weight here (tare/wastage consuming
  // the whole gross quantity) is a real input error the caller must reject, not silently zero out.
  const billableWeightKg = netWeightKg * (1 - wastagePercent / 100);
  const ratePerKg = input.rateUnit === "MANN" ? input.sellingRate / KG_PER_MANN : input.sellingRate;

  const grossAmount = roundMoney(billableWeightKg * ratePerKg);
  const commissionAmount = roundMoney((grossAmount * input.commissionRate) / 100);
  const expenseTotal = roundMoney((input.expenses ?? []).reduce((sum, expense) => sum + expense.amount, 0));
  const finalFarmerPayment = roundMoney(grossAmount - commissionAmount - expenseTotal);

  return {
    grossAmount,
    commissionAmount,
    expenseTotal,
    finalFarmerPayment,
    billableWeightKg: roundMoney(billableWeightKg)
  };
}

/** Labour/Tolam charge: ₹X per bag/crate */
export function calculateLabourCharge(bagCount: number, ratePerBag: number) {
  return roundMoney(bagCount * ratePerBag);
}

/** Tolai (weighment charge): flat ₹X per quintal (100 KG) */
export function calculateTolai(quantityKg: number, ratePerQuintal: number) {
  return roundMoney((quantityKg / 100) * ratePerQuintal);
}

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
