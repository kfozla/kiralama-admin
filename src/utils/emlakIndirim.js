/** [start, end) biçimindeki fiyat dönemlerine takvim indirimlerini uygular.
 * Orijinal fiyatlar değişmez. İndirimler üst üste binmemelidir (API engeller).
 */
export function applyCalendarDiscounts(priceRanges, discounts) {
  if (!Array.isArray(discounts) || discounts.length === 0) return priceRanges;
  const result = [];
  for (const range of priceRanges) {
    const applicable = discounts
      .filter(
        (d) => d.baslangicTarihi < range.end && d.bitisTarihi > range.start,
      )
      .sort((a, b) => a.baslangicTarihi.localeCompare(b.baslangicTarihi));
    if (!applicable.length) {
      result.push(range);
      continue;
    }
    let cursor = range.start;
    for (const d of applicable) {
      const start =
        d.baslangicTarihi > range.start ? d.baslangicTarihi : range.start;
      const end = d.bitisTarihi < range.end ? d.bitisTarihi : range.end;
      if (cursor < start) result.push({ ...range, start: cursor, end: start });
      if (start < end) {
        const amount =
          Math.round(
            ((range.price * (100 - Number(d.indirimYuzdesi))) / 100) * 100,
          ) / 100;
        result.push({
          ...range,
          start,
          end,
          price: amount,
          calendarDiscountPercentage: Number(d.indirimYuzdesi),
        });
        cursor = end;
      }
    }
    if (cursor < range.end)
      result.push({ ...range, start: cursor, end: range.end });
  }
  return result;
}
