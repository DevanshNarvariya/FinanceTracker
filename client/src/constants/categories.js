export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Income', 'Other'];

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Food',
  'Travel',
  'Bills',
  'Healthcare',
  'Shopping',
  'Other',
];

export const ALL_CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES.filter((c) => !EXPENSE_CATEGORIES.includes(c)),
];

export const CATEGORY_COLORS = {
  Rent: '#171717',
  Food: '#6B8E78',
  Travel: '#64748B',
  Bills: '#C27862',
  Healthcare: '#4B7F52',
  Shopping: '#8B7E74',
  Other: '#D6C7B2',
  Salary: '#15803D',
  Freelance: '#6B8E78',
  Investments: '#171717',
  Income: '#15803D',
};

const FALLBACK_PALETTE = ['#171717', '#6B8E78', '#64748B', '#C27862', '#D6C7B2'];

export function getCategoryColor(category, index = 0) {
  return CATEGORY_COLORS[category] || FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}
