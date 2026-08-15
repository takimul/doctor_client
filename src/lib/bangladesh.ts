export function formatBDT(amount: number | string) {
  const numericAmount = typeof amount === 'string' ? Number(amount) : amount;
  return `৳ ${Number.isFinite(numericAmount) ? numericAmount.toLocaleString('en-BD') : '0'}`;
}

export function formatBDPhone(phone?: string | null) {
  if (!phone) return 'Not available';

  const digits = phone.replace(/\D/g, '');

  if (!digits) return 'Not available';

  if (digits.startsWith('880')) return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5)}`;
  if (digits.startsWith('0')) return `+880 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;

  return `+880 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function formatBDDate(date: string | Date) {
  const value = date instanceof Date ? date : new Date(date);
  return value.toLocaleDateString('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isValidBDPhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return /^((\+88)?(01[3-9]\d{8}))$/.test(phone.trim()) || /^(01[3-9]\d{8})$/.test(digits);
}
