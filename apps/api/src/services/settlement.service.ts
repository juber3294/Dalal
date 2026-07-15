import { Decimal } from "decimal.js";
import type { FarmerAdvance, Prisma } from "@prisma/client";

const MS_PER_DAY = 86_400_000;

export type InterestBreakdown = {
  advanceId: string;
  principal: number;
  interest: number;
  total: number;
  days: number;
};

export type SettlementResult = {
  /** Farmer payout remaining after outstanding advances (interest-then-principal) were cleared. */
  payoutAfterSettlement: number;
  /** Per-advance interest/principal breakdown for whatever portion was actually cleared this run. */
  breakdowns: InterestBreakdown[];
  totalCleared: number;
};

type AdvanceForInterest = Pick<FarmerAdvance, "id" | "amount" | "interestRatePa" | "interestType" | "createdAt">;

function round2(value: Decimal): number {
  return Number(value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP));
}

export const settlementService = {
  /**
   * Accrued interest on an advance's current outstanding principal as of `settlementDate`.
   * FLAT = simple interest (P * r/100 * days/365). COMPOUND_DAILY/COMPOUND_MONTHLY compound at
   * the given annual rate over the elapsed days. A rate of 0 (today's default) always returns
   * zero interest, so existing interest-free advances are unaffected.
   */
  calculateAccruedInterest(advance: AdvanceForInterest, settlementDate: Date): InterestBreakdown {
    const principal = new Decimal(advance.amount.toString());
    const rate = new Decimal(advance.interestRatePa.toString());
    const days = Math.max(0, Math.floor((settlementDate.getTime() - advance.createdAt.getTime()) / MS_PER_DAY));

    if (rate.isZero() || days === 0) {
      return { advanceId: advance.id, principal: round2(principal), interest: 0, total: round2(principal), days };
    }

    let interest: Decimal;
    if (advance.interestType === "FLAT") {
      interest = principal.mul(rate).div(100).mul(days).div(365);
    } else if (advance.interestType === "COMPOUND_DAILY") {
      const dailyRate = rate.div(100).div(365);
      interest = principal.mul(new Decimal(1).plus(dailyRate).pow(days)).minus(principal);
    } else {
      const months = days / 30;
      const monthlyRate = rate.div(100).div(12);
      interest = principal.mul(new Decimal(1).plus(monthlyRate).pow(months)).minus(principal);
    }

    return {
      advanceId: advance.id,
      principal: round2(principal),
      interest: round2(interest),
      total: round2(principal.plus(interest)),
      days
    };
  },

  /**
   * Clears a farmer's outstanding advances (oldest issue date first) against `availableAmount`,
   * interest before principal on each advance, inside the caller's transaction. Advances whose
   * principal + accrued interest are fully cleared get `settledAt` stamped; advances only
   * partially cleared have their stored `amount` reduced by the principal portion paid (interest
   * already paid this run is not re-charged, but interest continues accruing on the reduced
   * principal from the original `createdAt` on the next settlement — a deliberate simplification
   * since the schema has no separate interest-paid ledger).
   */
  async executeSettlement(
    tx: Prisma.TransactionClient,
    dalalId: string,
    farmerId: string,
    availableAmount: number,
    settlementDate: Date = new Date()
  ): Promise<SettlementResult> {
    const advances = await tx.farmerAdvance.findMany({
      where: { dalalId, farmerId, settledAt: null, deletedAt: null },
      orderBy: { createdAt: "asc" }
    });

    let remaining = new Decimal(availableAmount);
    let totalCleared = new Decimal(0);
    const breakdowns: InterestBreakdown[] = [];

    for (const advance of advances) {
      if (remaining.lte(0)) break;

      const breakdown = settlementService.calculateAccruedInterest(advance, settlementDate);
      const interestDue = new Decimal(breakdown.interest);
      const principalDue = new Decimal(breakdown.principal);

      const interestPaid = Decimal.min(remaining, interestDue);
      remaining = remaining.minus(interestPaid);
      totalCleared = totalCleared.plus(interestPaid);

      let principalPaid = new Decimal(0);
      if (remaining.gt(0)) {
        principalPaid = Decimal.min(remaining, principalDue);
        remaining = remaining.minus(principalPaid);
        totalCleared = totalCleared.plus(principalPaid);
      }

      breakdowns.push({
        advanceId: advance.id,
        principal: round2(principalPaid),
        interest: round2(interestPaid),
        total: round2(principalPaid.plus(interestPaid)),
        days: breakdown.days
      });

      const principalFullyCleared = principalDue.minus(principalPaid).lte(0.005);
      const interestFullyCleared = interestDue.minus(interestPaid).lte(0.005);

      if (principalFullyCleared && interestFullyCleared) {
        await tx.farmerAdvance.update({ where: { id: advance.id }, data: { settledAt: settlementDate } });
      } else if (principalPaid.gt(0)) {
        await tx.farmerAdvance.update({ where: { id: advance.id }, data: { amount: { decrement: round2(principalPaid) } } });
      }
    }

    return {
      payoutAfterSettlement: round2(new Decimal(availableAmount).minus(totalCleared)),
      breakdowns,
      totalCleared: round2(totalCleared)
    };
  }
};
