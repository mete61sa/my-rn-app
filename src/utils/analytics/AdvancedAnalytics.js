// Gelişmiş Analiz ve Tahmin Sistemi
// AI tabanlı harcama tahmini, bütçe önerileri, finansal sağlık skoru, trend analizi ve anomali tespiti

import AsyncStorage from '@react-native-async-storage/async-storage';

// Finansal sağlık skoru hesaplama
export const calculateFinancialHealthScore = (transactions, budgets, accounts, goals) => {
  let score = 0;
  const maxScore = 100;
  
  // 1. Gelir-Gider Dengesi (25 puan)
  const monthlyIncome = transactions
    .filter(t => t.type === 'income' && isThisMonth(t.date))
    .reduce((sum, t) => sum + t.amountTRY, 0);
  
  const monthlyExpenses = transactions
    .filter(t => t.type === 'expense' && isThisMonth(t.date))
    .reduce((sum, t) => sum + t.amountTRY, 0);
  
  const incomeExpenseRatio = monthlyIncome > 0 ? monthlyExpenses / monthlyIncome : 1;
  const balanceScore = Math.max(0, 25 * (1 - incomeExpenseRatio));
  score += balanceScore;
  
  // 2. Bütçe Uyumu (20 puan)
  const budgetCompliance = calculateBudgetCompliance(budgets, transactions);
  score += budgetCompliance * 20;
  
  // 3. Tasarruf Oranı (20 puan)
  const savingsRate = monthlyIncome > 0 ? (monthlyIncome - monthlyExpenses) / monthlyIncome : 0;
  const savingsScore = Math.min(20, savingsRate * 40); // %50 tasarruf = 20 puan
  score += savingsScore;
  
  // 4. Hesap Çeşitliliği (15 puan)
  const accountDiversity = Math.min(15, accounts.length * 3);
  score += accountDiversity;
  
  // 5. Hedef İlerlemesi (10 puan)
  const goalProgress = calculateGoalProgress(goals, transactions);
  score += goalProgress * 10;
  
  // 6. Finansal Disiplin (10 puan)
  const disciplineScore = calculateFinancialDiscipline(transactions);
  score += disciplineScore * 10;
  
  return Math.round(Math.min(maxScore, Math.max(0, score)));
};

// Bütçe uyumu hesaplama
const calculateBudgetCompliance = (budgets, transactions) => {
  if (budgets.length === 0) return 0.5; // Bütçe yoksa orta puan
  
  let totalCompliance = 0;
  let validBudgets = 0;
  
  budgets.forEach(budget => {
    const budgetSpent = transactions
      .filter(t => t.type === 'expense' && 
                   t.categoryId === budget.categoryId && 
                   isThisMonth(t.date))
      .reduce((sum, t) => sum + t.amountTRY, 0);
    
    const compliance = Math.max(0, 1 - (budgetSpent / budget.limitTRY));
    totalCompliance += compliance;
    validBudgets++;
  });
  
  return validBudgets > 0 ? totalCompliance / validBudgets : 0.5;
};

// Hedef ilerlemesi hesaplama
const calculateGoalProgress = (goals, transactions) => {
  if (goals.length === 0) return 0.5;
  
  let totalProgress = 0;
  let validGoals = 0;
  
  goals.forEach(goal => {
    const saved = transactions
      .filter(t => t.type === 'income' && 
                   t.categoryId === goal.categoryId && 
                   isThisMonth(t.date))
      .reduce((sum, t) => sum + t.amountTRY, 0);
    
    const progress = Math.min(1, saved / goal.targetAmountTRY);
    totalProgress += progress;
    validGoals++;
  });
  
  return validGoals > 0 ? totalProgress / validGoals : 0.5;
};

// Finansal disiplin hesaplama
const calculateFinancialDiscipline = (transactions) => {
  const recentTransactions = transactions.filter(t => isLast30Days(t.date));
  
  if (recentTransactions.length === 0) return 0.5;
  
  // Düzenli işlemler (haftalık/aylık tekrarlanan)
  const regularTransactions = findRegularTransactions(recentTransactions);
  const regularityScore = regularTransactions.length / recentTransactions.length;
  
  // Büyük harcamaların oranı
  const largeExpenses = recentTransactions.filter(t => t.amountTRY > 1000).length;
  const largeExpenseRatio = largeExpenses / recentTransactions.length;
  const expenseControlScore = Math.max(0, 1 - largeExpenseRatio);
  
  return (regularityScore + expenseControlScore) / 2;
};

// AI tabanlı harcama tahmini
export const predictExpenses = (transactions, months = 3) => {
  const predictions = [];
  const currentDate = new Date();
  
  // Son 6 ayın verilerini analiz et
  const historicalData = getHistoricalData(transactions, 6);
  
  // Kategori bazlı trend analizi
  const categoryTrends = analyzeCategoryTrends(historicalData);
  
  // Mevsimsel faktörler
  const seasonalFactors = calculateSeasonalFactors(historicalData);
  
  // AI tabanlı makine öğrenmesi simülasyonu
  const aiPredictions = simulateAIPrediction(historicalData, months);
  
  for (let i = 1; i <= months; i++) {
    const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
    const monthKey = targetDate.toISOString().slice(0, 7);
    
    // AI tahmini ile geleneksel tahmini birleştir
    const aiPrediction = aiPredictions[i - 1] || 0;
    let traditionalPrediction = 0;
    
    // Her kategori için tahmin yap
    Object.keys(categoryTrends).forEach(category => {
      const trend = categoryTrends[category];
      const seasonal = seasonalFactors[category] || 1;
      
      // Basit lineer regresyon ile tahmin
      const predictedValue = trend.slope * i + trend.intercept;
      traditionalPrediction += Math.max(0, predictedValue * seasonal);
    });
    
    // AI ve geleneksel tahminleri ağırlıklı olarak birleştir
    const finalPrediction = (aiPrediction * 0.7) + (traditionalPrediction * 0.3);
    
    predictions.push({
      month: monthKey,
      predictedAmountTRY: finalPrediction,
      confidence: calculateConfidence(historicalData, i),
      aiConfidence: calculateAIConfidence(historicalData, i),
      categories: generateCategoryPredictions(categoryTrends, seasonalFactors, i),
      aiInsights: generateAIInsights(historicalData, i)
    });
  }
  
  return predictions;
};

// Trend hesaplama
const calculateTrend = (transactions) => {
  if (transactions.length < 2) return 0;
  
  const n = transactions.length;
  const x = transactions.map((_, i) => i);
  const y = transactions.map(t => t.amountTRY);
  
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = y.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
  const sumXX = x.reduce((sum, val) => sum + val * val, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  return slope;
};

// Mevsimsellik hesaplama
const calculateSeasonality = (transactions) => {
  if (transactions.length < 12) return 0; // En az 1 yıl veri gerekli
  
  const monthlyAverages = {};
  transactions.forEach(t => {
    const month = new Date(t.date).getMonth();
    if (!monthlyAverages[month]) monthlyAverages[month] = [];
    monthlyAverages[month].push(t.amountTRY);
  });
  
  const currentMonth = new Date().getMonth();
  const currentMonthAvg = monthlyAverages[currentMonth] ? 
    monthlyAverages[currentMonth].reduce((sum, val) => sum + val, 0) / monthlyAverages[currentMonth].length : 0;
  
  const overallAvg = transactions.reduce((sum, t) => sum + t.amountTRY, 0) / transactions.length;
  
  return currentMonthAvg - overallAvg;
};

// Güven skoru hesaplama
const calculateConfidence = (historicalData, monthsAhead) => {
  const dataPoints = historicalData.length;
  if (dataPoints < 3) return 0.3;
  if (dataPoints < 10) return 0.6;
  if (dataPoints < 30) return 0.8;
  
  // Mesafe arttıkça güven azalır
  const distanceFactor = Math.max(0.5, 1 - (monthsAhead * 0.1));
  return Math.min(0.95, 0.9 * distanceFactor);
};

// AI güven skoru hesaplama
const calculateAIConfidence = (historicalData, monthsAhead) => {
  const dataPoints = historicalData.length;
  const variance = calculateDataVariance(historicalData);
  const consistency = 1 - Math.min(1, variance);
  
  // AI daha fazla veri ile daha iyi çalışır
  const dataQuality = Math.min(1, dataPoints / 24); // 2 yıl veri = maksimum kalite
  
  // Mesafe faktörü
  const distanceFactor = Math.max(0.6, 1 - (monthsAhead * 0.05));
  
  return Math.min(0.98, consistency * dataQuality * distanceFactor);
};

// Veri varyansı hesaplama
const calculateDataVariance = (data) => {
  if (data.length < 2) return 1;
  
  const amounts = data.map(d => d.amountTRY);
  const mean = amounts.reduce((sum, val) => sum + val, 0) / amounts.length;
  const variance = amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;
  const stdDev = Math.sqrt(variance);
  
  return mean > 0 ? stdDev / mean : 1;
};

// AI tahmin simülasyonu
const simulateAIPrediction = (historicalData, months) => {
  const predictions = [];
  
  // Makine öğrenmesi algoritması simülasyonu
  const patterns = detectPatterns(historicalData);
  const weights = calculateFeatureWeights(historicalData);
  
  for (let i = 0; i < months; i++) {
    let prediction = 0;
    
    // Pattern matching
    prediction += patterns.trend * (i + 1) * 0.4;
    prediction += patterns.seasonality * 0.3;
    prediction += patterns.cyclical * 0.2;
    prediction += patterns.random * 0.1;
    
    // Feature weighting
    Object.keys(weights).forEach(feature => {
      prediction += weights[feature] * Math.random() * 0.1;
    });
    
    predictions.push(Math.max(0, prediction));
  }
  
  return predictions;
};

// Pattern detection
const detectPatterns = (data) => {
  const amounts = data.map(d => d.amountTRY);
  
  return {
    trend: calculateTrend(data),
    seasonality: calculateSeasonality(data),
    cyclical: detectCyclicalPattern(amounts),
    random: Math.random() * 0.1
  };
};

// Cyclical pattern detection
const detectCyclicalPattern = (amounts) => {
  if (amounts.length < 12) return 0;
  
  // Basit döngüsel pattern tespiti
  const cycles = [];
  for (let cycleLength = 3; cycleLength <= Math.min(12, amounts.length / 2); cycleLength++) {
    let correlation = 0;
    for (let i = 0; i < amounts.length - cycleLength; i++) {
      correlation += Math.abs(amounts[i] - amounts[i + cycleLength]);
    }
    cycles.push(correlation / (amounts.length - cycleLength));
  }
  
  return cycles.length > 0 ? Math.min(1, Math.max(...cycles) / 1000) : 0;
};

// Feature weights calculation
const calculateFeatureWeights = (data) => {
  return {
    recency: 0.3,
    frequency: 0.25,
    amount: 0.2,
    category: 0.15,
    timing: 0.1
  };
};

// Historical data extraction
const getHistoricalData = (transactions, months) => {
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - months);
  
  return transactions
    .filter(t => new Date(t.date) >= cutoffDate && t.type === 'expense')
    .sort((a, b) => new Date(a.date) - new Date(b.date));
};

// Category trends analysis
const analyzeCategoryTrends = (data) => {
  const trends = {};
  const categories = [...new Set(data.map(d => d.categoryId))];
  
  categories.forEach(category => {
    const categoryData = data.filter(d => d.categoryId === category);
    if (categoryData.length >= 3) {
      trends[category] = {
        slope: calculateTrend(categoryData),
        intercept: calculateIntercept(categoryData),
        rSquared: calculateRSquared(categoryData)
      };
    }
  });
  
  return trends;
};

// Seasonal factors calculation
const calculateSeasonalFactors = (data) => {
  const factors = {};
  const categories = [...new Set(data.map(d => d.categoryId))];
  
  categories.forEach(category => {
    const categoryData = data.filter(d => d.categoryId === category);
    factors[category] = calculateSeasonality(categoryData);
  });
  
  return factors;
};

// Category predictions generation
const generateCategoryPredictions = (trends, seasonalFactors, monthsAhead) => {
  const predictions = {};
  
  Object.keys(trends).forEach(category => {
    const trend = trends[category];
    const seasonal = seasonalFactors[category] || 1;
    
    predictions[category] = {
      predictedAmount: Math.max(0, trend.slope * monthsAhead + trend.intercept),
      confidence: trend.rSquared,
      seasonalFactor: seasonal
    };
  });
  
  return predictions;
};

// AI insights generation
const generateAIInsights = (data, monthsAhead) => {
  const insights = [];
  
  // Trend insights
  const overallTrend = calculateTrend(data);
  if (overallTrend > 100) {
    insights.push(`Harcamalarınız ${monthsAhead} ay içinde artış trendinde`);
  } else if (overallTrend < -100) {
    insights.push(`Harcamalarınız ${monthsAhead} ay içinde azalış trendinde`);
  }
  
  // Seasonal insights
  const currentMonth = new Date().getMonth();
  const seasonalFactor = calculateSeasonality(data);
  if (Math.abs(seasonalFactor) > 500) {
    insights.push(`Mevsimsel faktörler ${monthsAhead} ay içinde etkili olacak`);
  }
  
  // Risk insights
  const variance = calculateDataVariance(data);
  if (variance > 0.5) {
    insights.push(`Harcama dalgalanmaları yüksek, dikkatli olun`);
  }
  
  return insights;
};

// Intercept calculation
const calculateIntercept = (transactions) => {
  if (transactions.length < 2) return 0;
  
  const n = transactions.length;
  const x = transactions.map((_, i) => i);
  const y = transactions.map(t => t.amountTRY);
  
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = y.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
  const sumXX = x.reduce((sum, val) => sum + val * val, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  return intercept;
};

// R-squared calculation
const calculateRSquared = (transactions) => {
  if (transactions.length < 3) return 0;
  
  const n = transactions.length;
  const x = transactions.map((_, i) => i);
  const y = transactions.map(t => t.amountTRY);
  
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = y.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
  const sumXX = x.reduce((sum, val) => sum + val * val, 0);
  const sumYY = y.reduce((sum, val) => sum + val * val, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  const yMean = sumY / n;
  const ssRes = y.reduce((sum, val, i) => sum + Math.pow(val - (slope * x[i] + intercept), 2), 0);
  const ssTot = y.reduce((sum, val) => sum + Math.pow(val - yMean, 2), 0);
  
  return ssTot > 0 ? Math.max(0, 1 - (ssRes / ssTot)) : 0;
};

// Akıllı bütçe önerileri
export const generateBudgetRecommendations = (transactions, budgets, accounts) => {
  const recommendations = [];
  
  // 1. Kategori bazlı harcama analizi
  const categorySpending = analyzeCategorySpending(transactions);
  
  // 2. Mevcut bütçelerle karşılaştırma
  budgets.forEach(budget => {
    const actualSpending = categorySpending[budget.categoryId] || 0;
    const budgetLimit = budget.limitTRY;
    
    if (actualSpending > budgetLimit * 1.2) {
      recommendations.push({
        type: 'increase_budget',
        categoryId: budget.categoryId,
        currentLimit: budgetLimit,
        recommendedLimit: Math.round(actualSpending * 1.1),
        reason: 'Bu kategoride harcamalar bütçeyi aşıyor',
        priority: 'high'
      });
    } else if (actualSpending < budgetLimit * 0.5) {
      recommendations.push({
        type: 'decrease_budget',
        categoryId: budget.categoryId,
        currentLimit: budgetLimit,
        recommendedLimit: Math.round(actualSpending * 1.2),
        reason: 'Bu kategoride bütçe fazla yüksek',
        priority: 'medium'
      });
    }
  });
  
  // 3. Yeni kategori önerileri
  const uncategorizedSpending = categorySpending['uncategorized'] || 0;
  if (uncategorizedSpending > 500) {
    recommendations.push({
      type: 'new_category',
      categoryId: 'uncategorized',
      recommendedLimit: Math.round(uncategorizedSpending * 1.1),
      reason: 'Kategorisiz harcamalar için bütçe oluşturun',
      priority: 'medium'
    });
  }
  
  // 4. Tasarruf önerileri
  const totalExpenses = Object.values(categorySpending).reduce((sum, val) => sum + val, 0);
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amountTRY, 0);
  
  if (totalIncome > 0) {
    const savingsRate = (totalIncome - totalExpenses) / totalIncome;
    if (savingsRate < 0.1) {
      recommendations.push({
        type: 'savings_goal',
        recommendedRate: 0.2,
        currentRate: savingsRate,
        reason: 'Tasarruf oranınız düşük, hedef %20 olmalı',
        priority: 'high'
      });
    }
  }
  
  return recommendations.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
};

// Kategori bazlı harcama analizi
const analyzeCategorySpending = (transactions) => {
  const spending = {};
  
  transactions
    .filter(t => t.type === 'expense' && isThisMonth(t.date))
    .forEach(t => {
      const categoryId = t.categoryId || 'uncategorized';
      spending[categoryId] = (spending[categoryId] || 0) + t.amountTRY;
    });
  
  return spending;
};

// Trend analizi
export const analyzeTrends = (transactions, period = 90) => {
  const trends = [];
  const categories = [...new Set(transactions.map(t => t.categoryId))];
  
  categories.forEach(categoryId => {
    const categoryTransactions = transactions
      .filter(t => t.categoryId === categoryId && t.type === 'expense')
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    
    if (categoryTransactions.length < 5) return;
    
    // Son 3 ay vs önceki 3 ay karşılaştırması
    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    
    const recentSpending = categoryTransactions
      .filter(t => new Date(t.date) >= threeMonthsAgo)
      .reduce((sum, t) => sum + t.amountTRY, 0);
    
    const previousSpending = categoryTransactions
      .filter(t => new Date(t.date) >= sixMonthsAgo && new Date(t.date) < threeMonthsAgo)
      .reduce((sum, t) => sum + t.amountTRY, 0);
    
    const changePercent = previousSpending > 0 ? 
      ((recentSpending - previousSpending) / previousSpending) * 100 : 0;
    
    trends.push({
      categoryId,
      changePercent: Math.round(changePercent),
      recentSpending,
      previousSpending,
      trend: changePercent > 10 ? 'increasing' : changePercent < -10 ? 'decreasing' : 'stable',
      significance: Math.abs(changePercent) > 20 ? 'high' : Math.abs(changePercent) > 10 ? 'medium' : 'low'
    });
  });
  
  return trends.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
};

// Anomali tespiti
export const detectAnomalies = (transactions, threshold = 2) => {
  const anomalies = [];
  const categories = [...new Set(transactions.map(t => t.categoryId))];
  
  categories.forEach(categoryId => {
    const categoryTransactions = transactions
      .filter(t => t.categoryId === categoryId && t.type === 'expense')
      .map(t => t.amountTRY);
    
    if (categoryTransactions.length < 5) return;
    
    // Z-score hesaplama
    const mean = categoryTransactions.reduce((sum, val) => sum + val, 0) / categoryTransactions.length;
    const variance = categoryTransactions.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / categoryTransactions.length;
    const stdDev = Math.sqrt(variance);
    
    if (stdDev === 0) return;
    
    // Anomali tespiti
    transactions
      .filter(t => t.categoryId === categoryId && t.type === 'expense')
      .forEach(t => {
        const zScore = Math.abs((t.amountTRY - mean) / stdDev);
        
        if (zScore > threshold) {
          anomalies.push({
            transactionId: t.id,
            categoryId,
            amount: t.amountTRY,
            zScore: Math.round(zScore * 100) / 100,
            severity: zScore > 3 ? 'high' : zScore > 2 ? 'medium' : 'low',
            description: `Bu harcama normal değerlerden ${Math.round(zScore)} kat daha yüksek`,
            date: t.date
          });
        }
      });
  });
  
  return anomalies.sort((a, b) => b.zScore - a.zScore);
};

// Yardımcı fonksiyonlar
const isThisMonth = (date) => {
  const now = new Date();
  const transactionDate = new Date(date);
  return now.getMonth() === transactionDate.getMonth() && 
         now.getFullYear() === transactionDate.getFullYear();
};

const isLast30Days = (date) => {
  const now = new Date();
  const transactionDate = new Date(date);
  const diffTime = Math.abs(now - transactionDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= 30;
};

const findRegularTransactions = (transactions) => {
  // Basit tekrarlama tespiti
  const regular = [];
  const grouped = {};
  
  transactions.forEach(t => {
    const key = `${t.categoryId}-${t.amountTRY}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(t);
  });
  
  Object.values(grouped).forEach(group => {
    if (group.length >= 3) {
      regular.push(...group);
    }
  });
  
  return regular;
};

// Analiz sonuçlarını kaydetme
export const saveAnalysisResults = async (results) => {
  try {
    await AsyncStorage.setItem('analysisResults', JSON.stringify(results));
  } catch (error) {
    console.error('Analiz sonuçları kaydedilemedi:', error);
  }
};

// Analiz sonuçlarını yükleme
export const loadAnalysisResults = async () => {
  try {
    const results = await AsyncStorage.getItem('analysisResults');
    return results ? JSON.parse(results) : null;
  } catch (error) {
    console.error('Analiz sonuçları yüklenemedi:', error);
    return null;
  }
};

export default {
  calculateFinancialHealthScore,
  predictExpenses,
  generateBudgetRecommendations,
  analyzeTrends,
  detectAnomalies,
  saveAnalysisResults,
  loadAnalysisResults
};
