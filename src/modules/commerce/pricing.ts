export interface PricedLineItem {
  unitPriceMinorUnits: number;
  qty: number;
}

export interface ServerOrderTotals {
  subtotalMinorUnits: number;
  gstMinorUnits: number;
  deliveryFeeMinorUnits: number;
  totalMinorUnits: number;
}

/**
 * Authoritative server-side price, GST, and delivery fee computation.
 * Never trusts client-provided totals or discounts.
 */
export function computeServerTotals(
  items: PricedLineItem[],
  options: {
    gstRate: number;
    freeDeliveryThresholdMinor: number;
    flatDeliveryFeeMinor: number;
  }
): ServerOrderTotals {
  const subtotalMinorUnits = items.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(item.qty));
    const unit = Math.max(0, Math.floor(item.unitPriceMinorUnits));
    return sum + unit * qty;
  }, 0);

  const gstMinorUnits = Math.round(subtotalMinorUnits * options.gstRate);
  const deliveryFeeMinorUnits =
    subtotalMinorUnits === 0 || subtotalMinorUnits >= options.freeDeliveryThresholdMinor
      ? 0
      : options.flatDeliveryFeeMinor;

  return {
    subtotalMinorUnits,
    gstMinorUnits,
    deliveryFeeMinorUnits,
    totalMinorUnits: subtotalMinorUnits + gstMinorUnits + deliveryFeeMinorUnits,
  };
}
