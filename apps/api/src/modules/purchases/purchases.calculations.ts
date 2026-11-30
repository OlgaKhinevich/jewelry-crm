import Decimal from 'decimal.js'

export interface LineInput {
  materialId: number
  qty: number
  lineTotal: number
}

export function calculatePurchase(lines: LineInput[], deliveryTotal: number) {
  const normalized = lines.map((line) => {
    const qty = new Decimal(line.qty)
    const lineSubtotal = new Decimal(line.lineTotal)
    const unitPrice = qty.gt(0) ? lineSubtotal.div(qty).toDecimalPlaces(4) : new Decimal(0)
    return { ...line, qty, unitPrice, lineSubtotal }
  })

  const subtotal = normalized.reduce(
    (sum, line) => sum.plus(line.lineSubtotal),
    new Decimal(0),
  )
  const delivery = new Decimal(deliveryTotal)
  let allocated = new Decimal(0)

  const calculatedLines = normalized.map((line, index) => {
    const isLast = index === normalized.length - 1
    let deliveryShare = new Decimal(0)

    if (subtotal.gt(0)) {
      deliveryShare = isLast
        ? delivery.minus(allocated)
        : delivery.mul(line.lineSubtotal).div(subtotal).toDecimalPlaces(2)
    }

    allocated = allocated.plus(deliveryShare)

    const landedTotal = line.lineSubtotal.plus(deliveryShare)
    const landedUnitCost = line.qty.gt(0)
      ? landedTotal.div(line.qty).toDecimalPlaces(4)
      : new Decimal(0)

    return {
      materialId: line.materialId,
      qty: line.qty.toNumber(),
      unitPrice: line.unitPrice.toNumber(),
      lineSubtotal: line.lineSubtotal.toNumber(),
      deliveryShare: deliveryShare.toNumber(),
      landedTotal: landedTotal.toNumber(),
      landedUnitCost: landedUnitCost.toNumber(),
    }
  })

  return {
    subtotal: subtotal.toNumber(),
    total: subtotal.plus(delivery).toNumber(),
    lines: calculatedLines,
  }
}