const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(value, { absolute = false } = {}) {
  const num = Number(value) || 0;
  const target = absolute ? Math.abs(num) : num;
  const hasDecimals = Math.round(target * 100) % 100 !== 0;
  return hasDecimals
    ? inrDecimalFormatter.format(target)
    : inrWholeFormatter.format(target);
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const datePart = String(isoDate).slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return datePart;
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${parts[2]} ${SHORT_MONTHS[monthIdx] || ''}`;
}

export function toInputDate(isoDate) {
  if (!isoDate) return new Date().toISOString().slice(0, 10);
  return String(isoDate).slice(0, 10);
}

export function formatMonthLabel(monthStr, short = false) {
  if (!monthStr) return '';
  const [year, month] = monthStr.split('-').map(Number);
  const names = short ? SHORT_MONTHS : FULL_MONTHS;
  return `${names[month - 1] || monthStr} ${year}`;
}

export function formatShortMonthOnly(monthStr) {
  if (!monthStr) return '';
  const [, month] = monthStr.split('-').map(Number);
  return SHORT_MONTHS[month - 1] || monthStr;
}

export function getMonthDateBounds(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const paddedMonth = String(month).padStart(2, '0');
  return {
    startDate: `${year}-${paddedMonth}-01`,
    endDate: `${year}-${paddedMonth}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function getCurrentYearMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getSelectableMonths(count = 12) {
  const now = new Date();
  const months = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({ value, label: formatMonthLabel(value) });
  }
  return months;
}
