// Gelişmiş Analiz ve Tahmin Ekranı
// AI tabanlı harcama tahmini, bütçe önerileri, finansal sağlık skoru, trend analizi ve anomali tespiti

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/AppContext';
import { styles } from '../../constants/styles';
import { formatAmount } from '../../utils/helpers';
import advancedAnalytics from '../../utils/analytics/AdvancedAnalytics';

export default function AnalyticsScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const { 
    transactions, 
    budgets, 
    goals, 
    accounts, 
    categories,
    currency,
    rates
  } = useApp();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Analiz sonuçları
  const [financialHealthScore, setFinancialHealthScore] = useState(0);
  const [expensePredictions, setExpensePredictions] = useState([]);
  const [budgetRecommendations, setBudgetRecommendations] = useState([]);
  const [trends, setTrends] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  
  // App verisini AdvancedAnalytics'in beklediği şemaya dönüştür
  const normalizeTransactions = (txs) => {
    // category name -> id eşlemesi için sözlük
    const nameToId = categories.reduce((acc, c) => {
      if (c?.name) acc[(c.name || '').toLowerCase()] = c.id;
      return acc;
    }, {});
    return (txs || []).map((t) => {
      const isIncome = (t.type === 'income') || (t.type === 'Gelir');
      const isExpense = (t.type === 'expense') || (t.type === 'Gider');
      const categoryId = t.categoryId
        || (t.category && nameToId[(t.category || '').toLowerCase()])
        || 'other';
      return {
        id: t.id || String(Math.random()),
        date: t.date,
        type: isIncome ? 'income' : isExpense ? 'expense' : t.type,
        categoryId,
        amountTRY: Number(t.amountTRY || t.amount || 0),
      };
    });
  };

  const normalizeGoals = (gls) => {
    return (gls || []).map((g) => ({
      ...g,
      // AdvancedAnalytics goal.targetAmountTRY bekliyor
      targetAmountTRY: g.targetAmountTRY ?? g.targetTRY ?? g.target ?? 0,
    }));
  };

  const tabs = [
    { id: 'overview', label: 'Genel Bakış', icon: '📊' },
    { id: 'predictions', label: 'Tahminler', icon: '🔮' },
    { id: 'recommendations', label: 'Öneriler', icon: '💡' },
    { id: 'trends', label: 'Trendler', icon: '📈' },
    { id: 'anomalies', label: 'Anomaliler', icon: '⚠️' }
  ];

  useEffect(() => {
    loadAnalytics();
  }, [transactions, budgets, goals, accounts]);

  const loadAnalytics = async () => {
    setIsLoading(true);
    try {
      const stdTransactions = normalizeTransactions(transactions);
      const stdGoals = normalizeGoals(goals);

      // Finansal sağlık skoru
      const healthScore = advancedAnalytics.calculateFinancialHealthScore(
        stdTransactions, budgets, accounts, stdGoals
      );
      setFinancialHealthScore(healthScore);
      
      // Harcama tahminleri
      const predictions = advancedAnalytics.predictExpenses(stdTransactions);
      setExpensePredictions(predictions);
      
      // Bütçe önerileri
      const recommendations = advancedAnalytics.generateBudgetRecommendations(
        stdTransactions, budgets, accounts
      );
      setBudgetRecommendations(recommendations);
      
      // Trend analizi
      const trendAnalysis = advancedAnalytics.analyzeTrends(stdTransactions);
      setTrends(trendAnalysis);
      
      // Anomali tespiti
      const detectedAnomalies = advancedAnalytics.detectAnomalies(stdTransactions);
      setAnomalies(detectedAnomalies);
      
    } catch (error) {
      console.error('Analiz yüklenirken hata:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  const getHealthScoreColor = (score) => {
    if (score >= 80) return '#4CAF50'; // Yeşil
    if (score >= 60) return '#FF9800'; // Turuncu
    return '#F44336'; // Kırmızı
  };

  const getHealthScoreLabel = (score) => {
    if (score >= 80) return 'Mükemmel';
    if (score >= 60) return 'İyi';
    if (score >= 40) return 'Orta';
    return 'Zayıf';
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'increasing': return '📈';
      case 'decreasing': return '📉';
      default: return '➡️';
    }
  };

  const getTrendColor = (trend) => {
    switch (trend) {
      case 'increasing': return '#F44336'; // Kırmızı (artış)
      case 'decreasing': return '#4CAF50'; // Yeşil (azalış)
      default: return '#FF9800'; // Turuncu (stabil)
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#F44336';
      case 'medium': return '#FF9800';
      case 'low': return '#4CAF50';
      default: return '#9E9E9E';
    }
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : (typeof categoryId === 'string' ? categoryId : 'Bilinmeyen Kategori');
  };

  const renderOverview = () => (
    <View style={{ gap: 16 }}>
      {/* Finansal Sağlık Skoru */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontSize: 24, marginRight: 12 }}>🏥</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
              Finansal Sağlık Skoru
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Genel finansal durumunuz
            </Text>
          </View>
        </View>
        
        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: getHealthScoreColor(financialHealthScore),
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 12
          }}>
            <Text style={{ color: '#fff', fontSize: 32, fontWeight: 'bold' }}>
              {financialHealthScore}
            </Text>
          </View>
          <Text style={[styles.cardTitle, { color: getHealthScoreColor(financialHealthScore) }]}>
            {getHealthScoreLabel(financialHealthScore)}
          </Text>
        </View>
        
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Gelir-Gider Dengesi
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {financialHealthScore >= 80 ? '✅ Mükemmel' : 
               financialHealthScore >= 60 ? '⚠️ İyi' : '❌ Zayıf'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Bütçe Uyumu
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {financialHealthScore >= 80 ? '✅ Yüksek' : 
               financialHealthScore >= 60 ? '⚠️ Orta' : '❌ Düşük'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Tasarruf Oranı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {financialHealthScore >= 80 ? '✅ İyi' : 
               financialHealthScore >= 60 ? '⚠️ Orta' : '❌ Düşük'}
            </Text>
          </View>
        </View>
      </View>

      {/* Hızlı İstatistikler */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📊 Hızlı İstatistikler
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam İşlem Sayısı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {transactions.length}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Aktif Bütçe Sayısı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {budgets.length}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Hedef Sayısı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {goals.length}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Hesap Sayısı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {accounts.length}
            </Text>
          </View>
        </View>
      </View>

      {/* Son Anomaliler */}
      {anomalies.length > 0 && (
        <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
            ⚠️ Son Anomaliler
          </Text>
          
          <View style={{ gap: 8 }}>
            {anomalies.slice(0, 3).map((anomaly, index) => (
              <View key={index} style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 12,
                backgroundColor: themed.background,
                borderRadius: 8,
                borderLeftWidth: 4,
                borderLeftColor: getPriorityColor(anomaly.severity)
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    {getCategoryName(anomaly.categoryId)}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    {formatAmount(anomaly.amount, currency, rates)}
                  </Text>
                </View>
                <Text style={[styles.cardSubtitle, { color: getPriorityColor(anomaly.severity) }]}>
                  {anomaly.zScore}x
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  const renderPredictions = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          🔮 Gelecek 30 Gün Tahminleri
        </Text>
        
        {expensePredictions.length === 0 ? (
          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, textAlign: 'center' }]}>
            Tahmin için yeterli veri yok
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {expensePredictions.map((prediction, index) => (
              <View key={index} style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 12,
                backgroundColor: themed.background,
                borderRadius: 8
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    {getCategoryName(prediction.categoryId)}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    Güven: {Math.round(prediction.confidence * 100)}%
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    {formatAmount(prediction.predictedAmount, currency, rates)}
                  </Text>
                  <Text style={[styles.cardSubtitle, { 
                    color: getTrendColor(prediction.trend), 
                    fontSize: 12 
                  }]}>
                    {getTrendIcon(prediction.trend)} {prediction.trend}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderRecommendations = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          💡 Akıllı Öneriler
        </Text>
        
        {budgetRecommendations.length === 0 ? (
          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, textAlign: 'center' }]}>
            Şu anda öneri yok
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {budgetRecommendations.map((recommendation, index) => (
              <View key={index} style={{
                padding: 12,
                backgroundColor: themed.background,
                borderRadius: 8,
                borderLeftWidth: 4,
                borderLeftColor: getPriorityColor(recommendation.priority)
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    {recommendation.type === 'increase_budget' ? 'Bütçe Artır' :
                     recommendation.type === 'decrease_budget' ? 'Bütçe Azalt' :
                     recommendation.type === 'new_category' ? 'Yeni Kategori' :
                     'Tasarruf Hedefi'}
                  </Text>
                  <Text style={[styles.cardSubtitle, { 
                    color: getPriorityColor(recommendation.priority),
                    fontSize: 12
                  }]}>
                    {recommendation.priority.toUpperCase()}
                  </Text>
                </View>
                
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 8 }]}>
                  {recommendation.reason}
                </Text>
                
                {recommendation.recommendedLimit && (
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 14 }]}>
                    Önerilen: {formatAmount(recommendation.recommendedLimit, currency, rates)}
                  </Text>
                )}
                
                {recommendation.recommendedRate && (
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 14 }]}>
                    Önerilen Oran: %{Math.round(recommendation.recommendedRate * 100)}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderTrends = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📈 Trend Analizi
        </Text>
        
        {trends.length === 0 ? (
          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, textAlign: 'center' }]}>
            Trend analizi için yeterli veri yok
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {trends.map((trend, index) => (
              <View key={index} style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 12,
                backgroundColor: themed.background,
                borderRadius: 8
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    {getCategoryName(trend.categoryId)}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    Son 3 ay: {formatAmount(trend.recentSpending, currency, rates)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.cardSubtitle, { 
                    color: getTrendColor(trend.trend),
                    fontSize: 16,
                    fontWeight: 'bold'
                  }]}>
                    {trend.changePercent > 0 ? '+' : ''}{trend.changePercent}%
                  </Text>
                  <Text style={[styles.cardSubtitle, { 
                    color: getTrendColor(trend.trend), 
                    fontSize: 12 
                  }]}>
                    {getTrendIcon(trend.trend)} {trend.trend}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderAnomalies = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          ⚠️ Anomali Tespiti
        </Text>
        
        {anomalies.length === 0 ? (
          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, textAlign: 'center' }]}>
            Anomali tespit edilmedi
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {anomalies.map((anomaly, index) => (
              <View key={index} style={{
                padding: 12,
                backgroundColor: themed.background,
                borderRadius: 8,
                borderLeftWidth: 4,
                borderLeftColor: getPriorityColor(anomaly.severity)
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    {getCategoryName(anomaly.categoryId)}
                  </Text>
                  <Text style={[styles.cardSubtitle, { 
                    color: getPriorityColor(anomaly.severity),
                    fontSize: 12
                  }]}>
                    {anomaly.severity.toUpperCase()}
                  </Text>
                </View>
                
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 8 }]}>
                  {anomaly.description}
                </Text>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 14 }]}>
                    Tutar: {formatAmount(anomaly.amount, currency, rates)}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    Z-Score: {anomaly.zScore}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview': return renderOverview();
      case 'predictions': return renderPredictions();
      case 'recommendations': return renderRecommendations();
      case 'trends': return renderTrends();
      case 'anomalies': return renderAnomalies();
      default: return renderOverview();
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: themed.background }}>
        <Text style={{ color: themed.textPrimary, fontSize: 16 }}>Analiz yükleniyor...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: themed.background }}>
      {/* Tab Bar */}
      <View style={{
        flexDirection: 'row',
        backgroundColor: themed.surface,
        borderBottomWidth: 1,
        borderBottomColor: themed.border,
        paddingHorizontal: 16,
        paddingVertical: 8
      }}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 12,
              paddingHorizontal: 8,
              borderRadius: 8,
              backgroundColor: activeTab === tab.id ? themed.primary : 'transparent',
              flexDirection: 'row',
              justifyContent: 'center'
            }}
            activeOpacity={0.7}
            delayPressIn={0}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Text style={{ fontSize: 16, marginRight: 6 }}>{tab.icon}</Text>
            <Text style={{
              color: activeTab === tab.id ? '#000' : themed.textPrimary,
              fontSize: 12,
              fontWeight: activeTab === tab.id ? 'bold' : 'normal',
              textAlign: 'center'
            }}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[themed.primary]}
            tintColor={themed.primary}
          />
        }
        horizontal={false}
        pagingEnabled={false}
        scrollEventThrottle={16}
        onScroll={(event) => {
          const offsetY = event.nativeEvent.contentOffset.y;
          console.log('Analytics screen scroll offset:', offsetY);
        }}
        showsVerticalScrollIndicator={true}
        showsHorizontalScrollIndicator={false}
        bounces={true}
        alwaysBounceVertical={true}
      >
        {renderTabContent()}
      </ScrollView>
    </View>
  );
}
