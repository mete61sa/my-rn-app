// Rapor hesaplama yardımcı fonksiyonları

export const calculateQuickStats = (transactions) => {
  const totalTransactions = transactions.length;
  const avgTransaction = totalTransactions > 0 ? 
    transactions.reduce((sum, t) => sum + Math.abs(t.amount || 0), 0) / totalTransactions : 0;
  
  const categoryTotals = {};
  transactions.forEach(t => {
    if (t.amount < 0) {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount || 0);
    }
  });
  
  const topCategory = Object.keys(categoryTotals).reduce((a, b) => 
    categoryTotals[a] > categoryTotals[b] ? a : b, 'N/A');

  return {
    totalTransactions,
    avgTransaction,
    topCategory
  };
};

export const calculateCashFlowData = (transactions) => {
  const monthlyData = {};
  
  transactions.forEach(transaction => {
    const date = new Date(transaction.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = { income: 0, expense: 0, net: 0 };
    }
    
    if (transaction.amount > 0) {
      monthlyData[monthKey].income += transaction.amount || 0;
    } else {
      monthlyData[monthKey].expense += Math.abs(transaction.amount || 0);
    }
  });

  return Object.keys(monthlyData)
    .sort()
    .slice(-6)
    .map(month => ({
      month,
      ...monthlyData[month],
      net: monthlyData[month].income - monthlyData[month].expense
    }));
};

export const calculateCategoryData = (transactions) => {
  const categoryTotals = {};
  
  transactions.forEach(transaction => {
    if (transaction.amount < 0) {
      const category = transaction.category || 'Diğer';
      categoryTotals[category] = (categoryTotals[category] || 0) + Math.abs(transaction.amount || 0);
    }
  });

  return Object.keys(categoryTotals)
    .map(category => ({
      category,
      amount: categoryTotals[category]
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);
};

export const calculateTrendData = (transactions) => {
  const monthlyTotals = {};
  
  transactions.forEach(transaction => {
    const date = new Date(transaction.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyTotals[monthKey]) {
      monthlyTotals[monthKey] = 0;
    }
    
    monthlyTotals[monthKey] += Math.abs(transaction.amount || 0);
  });

  return Object.keys(monthlyTotals)
    .sort()
    .slice(-12)
    .map(month => ({
      month,
      value: monthlyTotals[month]
    }));
};
