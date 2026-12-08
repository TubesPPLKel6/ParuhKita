export default function parseWageAmount(value) {
  const source = String(value ?? '').trim();
  const match = source.match(/\d[\d.,]*/);
  if (!match) return '';

  let amount = match[0];
  const separatorIndex = Math.max(amount.lastIndexOf('.'), amount.lastIndexOf(','));
  if (separatorIndex !== -1) {
    const decimalDigits = amount.length - separatorIndex - 1;
    if (decimalDigits > 0 && decimalDigits <= 2) {
      amount = `${amount.slice(0, separatorIndex).replace(/[.,]/g, '')}.${amount.slice(separatorIndex + 1)}`;
    } else {
      amount = amount.replace(/[.,]/g, '');
    }
  }

  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount)) return '';

  const isNegative = /^\s*-\s*(?:(?:Rp|IDR)\.?\s*)?/i.test(source)
    || /^\s*(?:Rp|IDR)\.?\s*-/i.test(source);
  return `${isNegative ? '-' : ''}${Math.round(parsedAmount)}`;
}
