// Constants for the budget app

export const defaultBudgets = [
  { id: '1', title: 'Yemek', limitTRY: 2000, categoryId: 'food', type: 'envelope', rollover: false },
  { id: '2', title: 'Ulaşım', limitTRY: 800, categoryId: 'transport', type: 'category', rollover: true },
  { id: '3', title: 'Eğlence', limitTRY: 500, categoryId: 'entertainment', type: 'envelope', rollover: false },
];

export const defaultGoals = [
  { id: '1', title: 'Tatil', targetTRY: 10000, months: 12 },
  { id: '2', title: 'Araba', targetTRY: 150000, months: 24 },
];

export const defaultCategories = [
  { id: 'food', name: 'Yemek', emoji: '🍽️' },
  { id: 'transport', name: 'Ulaşım', emoji: '🚗' },
  { id: 'entertainment', name: 'Eğlence', emoji: '🎬' },
  { id: 'shopping', name: 'Alışveriş', emoji: '🛍️' },
  { id: 'health', name: 'Sağlık', emoji: '🏥' },
  { id: 'education', name: 'Eğitim', emoji: '📚' },
  { id: 'other', name: 'Diğer', emoji: '📦' },
];

export const defaultTransactions = [
  { id: '1', date: '2024-01-15', type: 'Gelir', category: 'Maaş', description: 'Aylık maaş', amountTRY: 15000 },
  { id: '2', date: '2024-01-16', type: 'Gider', category: 'Yemek', description: 'Market alışverişi', amountTRY: 250 },
  { id: '3', date: '2024-01-17', type: 'Gider', category: 'Ulaşım', description: 'Benzin', amountTRY: 150 },
];
