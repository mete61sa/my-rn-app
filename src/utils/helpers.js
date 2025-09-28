// Utility functions for the budget app

export function formatAmount(value, currency) {
  // Güvenli sayı kontrolü
  if (value === null || value === undefined || value === '') return '₺0,00';
  
  const numValue = parseFloat(value);
  if (isNaN(numValue)) return '₺0,00';
  
  // Negatif değerleri pozitife çevir
  const absValue = Math.abs(numValue);
  
  const formatters = {
    'TL': (v) => `₺${v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`,
    'USD': (v) => `$${v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
    'EUR': (v) => `€${v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`,
  };
  
  return formatters[currency] ? formatters[currency](absValue) : `₺${absValue.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function convertFromTRY(amountTRY, currency, rates) {
  if (currency === 'TL') return amountTRY || 0;
  
  // Güvenli sayı kontrolü
  if (amountTRY === null || amountTRY === undefined || amountTRY === '') return 0;
  
  const numAmount = parseFloat(amountTRY);
  if (isNaN(numAmount)) return 0;
  
  const rate = rates[currency] || 1;
  return numAmount / rate;
}

export function getMonthKey(dateStr) {
  return (dateStr || new Date().toISOString().slice(0, 10)).slice(0, 7);
}
