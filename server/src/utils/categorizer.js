import CategoryRule from '../models/CategoryRule.js';

export const BUILT_IN_MERCHANT_RULES = [
  // Food & Groceries
  { keyword: 'swiggy', category: 'Food' },
  { keyword: 'zomato', category: 'Food' },
  { keyword: 'blinkit', category: 'Food' },
  { keyword: 'zepto', category: 'Food' },
  { keyword: 'instamart', category: 'Food' },
  { keyword: 'bigbasket', category: 'Food' },
  { keyword: 'dunzo', category: 'Food' },
  { keyword: 'dominos', category: 'Food' },
  { keyword: 'mcdonalds', category: 'Food' },
  { keyword: 'kfc', category: 'Food' },
  { keyword: 'starbucks', category: 'Food' },
  { keyword: 'third wave', category: 'Food' },
  { keyword: 'blue tokai', category: 'Food' },
  { keyword: 'freshtohome', category: 'Food' },
  { keyword: 'licious', category: 'Food' },
  { keyword: 'haldiram', category: 'Food' },
  { keyword: 'restaurant', category: 'Food' },
  { keyword: 'cafe', category: 'Food' },
  { keyword: 'bakery', category: 'Food' },

  // Travel & Commute
  { keyword: 'uber', category: 'Travel' },
  { keyword: 'ola', category: 'Travel' },
  { keyword: 'rapido', category: 'Travel' },
  { keyword: 'irctc', category: 'Travel' },
  { keyword: 'indigo', category: 'Travel' },
  { keyword: 'airindia', category: 'Travel' },
  { keyword: 'air india', category: 'Travel' },
  { keyword: 'vistara', category: 'Travel' },
  { keyword: 'akasa', category: 'Travel' },
  { keyword: 'makemytrip', category: 'Travel' },
  { keyword: 'goibibo', category: 'Travel' },
  { keyword: 'redbus', category: 'Travel' },
  { keyword: 'namma metro', category: 'Travel' },
  { keyword: 'dmrc', category: 'Travel' },
  { keyword: 'metro', category: 'Travel' },
  { keyword: 'fastag', category: 'Travel' },
  { keyword: 'hpcl', category: 'Travel' },
  { keyword: 'bpcl', category: 'Travel' },
  { keyword: 'iocl', category: 'Travel' },
  { keyword: 'petrol', category: 'Travel' },

  // Bills & Utilities
  { keyword: 'jio', category: 'Bills' },
  { keyword: 'airtel', category: 'Bills' },
  { keyword: 'vodafone', category: 'Bills' },
  { keyword: 'bsnl', category: 'Bills' },
  { keyword: 'bescom', category: 'Bills' },
  { keyword: 'tatapower', category: 'Bills' },
  { keyword: 'tata power', category: 'Bills' },
  { keyword: 'adani electricity', category: 'Bills' },
  { keyword: 'indane', category: 'Bills' },
  { keyword: 'bharatgas', category: 'Bills' },
  { keyword: 'hp gas', category: 'Bills' },
  { keyword: 'act fibernet', category: 'Bills' },
  { keyword: 'broadband', category: 'Bills' },
  { keyword: 'electricity', category: 'Bills' },
  { keyword: 'tataplay', category: 'Bills' },
  { keyword: 'recharge', category: 'Bills' },

  // Shopping
  { keyword: 'amazon', category: 'Shopping' },
  { keyword: 'flipkart', category: 'Shopping' },
  { keyword: 'myntra', category: 'Shopping' },
  { keyword: 'ajio', category: 'Shopping' },
  { keyword: 'nykaa', category: 'Shopping' },
  { keyword: 'meesho', category: 'Shopping' },
  { keyword: 'croma', category: 'Shopping' },
  { keyword: 'reliance digital', category: 'Shopping' },
  { keyword: 'decathlon', category: 'Shopping' },
  { keyword: 'ikea', category: 'Shopping' },
  { keyword: 'dmart', category: 'Shopping' },
  { keyword: 'zudio', category: 'Shopping' },

  // Healthcare
  { keyword: 'apollo', category: 'Healthcare' },
  { keyword: 'pharmeasy', category: 'Healthcare' },
  { keyword: '1mg', category: 'Healthcare' },
  { keyword: 'netmeds', category: 'Healthcare' },
  { keyword: 'practo', category: 'Healthcare' },
  { keyword: 'medplus', category: 'Healthcare' },
  { keyword: 'pharmacy', category: 'Healthcare' },
  { keyword: 'hospital', category: 'Healthcare' },

  // Entertainment
  { keyword: 'netflix', category: 'Entertainment' },
  { keyword: 'spotify', category: 'Entertainment' },
  { keyword: 'hotstar', category: 'Entertainment' },
  { keyword: 'bookmyshow', category: 'Entertainment' },
  { keyword: 'pvr', category: 'Entertainment' },
  { keyword: 'inox', category: 'Entertainment' },

  // Rent
  { keyword: 'nobroker', category: 'Rent' },
  { keyword: 'nestaway', category: 'Rent' },
  { keyword: 'rent', category: 'Rent' },
];

export async function loadUserCategoryRules(userId) {
  if (!userId) return [];
  return CategoryRule.find({ userId })
    .sort({ createdAt: -1 })
    .lean();
}

export async function categorizeMerchant({
  merchant = '',
  title = '',
  notes = '',
  userId,
  customRules,
}) {
  const searchText = `${merchant} ${title} ${notes}`.toLowerCase().trim();
  if (!searchText) {
    return { category: 'Uncategorized', needsReview: true };
  }

  const rules = customRules ?? (await loadUserCategoryRules(userId));
  // Prefer longer, more specific custom keywords first
  const sortedRules = [...rules].sort(
    (a, b) => b.keyword.length - a.keyword.length
  );

  for (const rule of sortedRules) {
    const kw = String(rule.keyword || '').trim().toLowerCase();
    if (kw && searchText.includes(kw)) {
      return {
        category: rule.category,
        needsReview: false,
        matchedBy: 'rule',
        keyword: kw,
      };
    }
  }

  for (const entry of BUILT_IN_MERCHANT_RULES) {
    if (searchText.includes(entry.keyword)) {
      return {
        category: entry.category,
        needsReview: false,
        matchedBy: 'builtin',
        keyword: entry.keyword,
      };
    }
  }

  return { category: 'Uncategorized', needsReview: true };
}
