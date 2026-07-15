export const Roles = {
  SUPER_ADMIN: "SUPER_ADMIN",
  APMC_ADMIN: "APMC_ADMIN",
  DALAL: "DALAL",
  FARMER: "FARMER",
  BUYER: "BUYER",
  STAFF: "STAFF"
} as const;

export type RoleName = (typeof Roles)[keyof typeof Roles];

export const ArrivalStatuses = {
  PENDING: "PENDING",
  READY_FOR_SALE: "READY_FOR_SALE",
  PARTIALLY_SOLD: "PARTIALLY_SOLD",
  SOLD: "SOLD",
  CANCELLED: "CANCELLED"
} as const;

export const PaymentStatuses = {
  PENDING: "PENDING",
  PARTIAL: "PARTIAL",
  PAID: "PAID",
  FAILED: "FAILED",
  OVERDUE: "OVERDUE"
} as const;
