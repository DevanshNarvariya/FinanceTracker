import { toInputDate } from './formatters.js';

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(transactions) {
  const headers = ['Date', 'Title', 'Type', 'Category', 'Amount', 'Notes'];
  const rows = transactions.map((tx) => [
    toInputDate(tx.date),
    tx.title || '',
    tx.type || '',
    tx.category || '',
    tx.amount ?? '',
    tx.notes || '',
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadTransactionsCsv(transactions, filename) {
  const csvContent = buildTransactionsCsv(transactions);
  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
