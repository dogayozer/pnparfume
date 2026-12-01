// Müşteriye giden sipariş nesnelerinden Paraşüt alanlarını (fatura kimliği, hata metni, resmî numara) çıkarır;
// yerlerine yalnız "fatura hazır mı" bilgisini koyar. Fatura PDF'i ayrı, oturumlu rotadan indirilir.
export function withCustomerInvoiceInfo<T extends Record<string, unknown>>(order: T): Omit<T, `parasut${string}`> & { invoiceReady: boolean } {
  const rest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(order)) if (!k.startsWith('parasut')) rest[k] = v
  return { ...rest, invoiceReady: !!order.parasutIssuedAt } as Omit<T, `parasut${string}`> & { invoiceReady: boolean }
}
