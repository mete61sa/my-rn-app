// Locales Configuration
// Çoklu dil desteği için çeviri dosyaları

const translations = {
  tr: {
    // Ana menü
    budgets: 'Bütçeler',
    transactions: 'İşlemler',
    reports: 'Raporlar',
    coach: 'Koç',
    chat: 'Sohbet',
    settings: 'Ayarlar',
    
    // Genel
    add: 'Ekle',
    edit: 'Düzenle',
    delete: 'Sil',
    save: 'Kaydet',
    cancel: 'İptal',
    confirm: 'Onayla',
    loading: 'Yükleniyor...',
    error: 'Hata',
    success: 'Başarılı',
    
    // Bütçeler
    budget: 'Bütçe',
    budgetLimit: 'Bütçe Limiti',
    spent: 'Harcanan',
    remaining: 'Kalan',
    
    // İşlemler
    transaction: 'İşlem',
    income: 'Gelir',
    expense: 'Gider',
    amount: 'Tutar',
    category: 'Kategori',
    date: 'Tarih',
    description: 'Açıklama',
    
    // Raporlar
    report: 'Rapor',
    monthly: 'Aylık',
    yearly: 'Yıllık',
    totalIncome: 'Toplam Gelir',
    totalExpense: 'Toplam Gider',
    netIncome: 'Net Gelir',
    
    // Ayarlar
    language: 'Dil',
    currency: 'Para Birimi',
    theme: 'Tema',
    notifications: 'Bildirimler',
    backup: 'Yedekleme',
    restore: 'Geri Yükleme',
  },
  en: {
    // Main menu
    budgets: 'Budgets',
    transactions: 'Transactions',
    reports: 'Reports',
    coach: 'Coach',
    chat: 'Chat',
    settings: 'Settings',
    
    // General
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    
    // Budgets
    budget: 'Budget',
    budgetLimit: 'Budget Limit',
    spent: 'Spent',
    remaining: 'Remaining',
    
    // Transactions
    transaction: 'Transaction',
    income: 'Income',
    expense: 'Expense',
    amount: 'Amount',
    category: 'Category',
    date: 'Date',
    description: 'Description',
    
    // Reports
    report: 'Report',
    monthly: 'Monthly',
    yearly: 'Yearly',
    totalIncome: 'Total Income',
    totalExpense: 'Total Expense',
    netIncome: 'Net Income',
    
    // Settings
    language: 'Language',
    currency: 'Currency',
    theme: 'Theme',
    notifications: 'Notifications',
    backup: 'Backup',
    restore: 'Restore',
  }
};

export const getTranslations = (language) => {
  return translations[language] || translations.tr;
};

export const getAvailableLanguages = () => {
  return [
    { code: 'tr', name: 'Türkçe' },
    { code: 'en', name: 'English' }
  ];
};

export const getLanguageName = (code) => {
  const names = {
    tr: 'Türkçe',
    en: 'English'
  };
  return names[code] || code;
};