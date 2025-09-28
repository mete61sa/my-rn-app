import React, { useState, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { View, Text, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { Share } from 'react-native';
import { printToFileAsync } from 'expo-print';
import { formatAmount, convertFromTRY } from '../../utils/helpers';
import { buildInsights } from '../../utils/analytics/ai';
import { useLanguage } from '../../context/AppContext';
import { styles } from '../../constants/styles';
import { 
  calculateQuickStats, 
  calculateCashFlowData, 
  calculateCategoryData, 
  calculateTrendData 
} from '../../utils/reports/ReportUtils';
import CashFlowChart from '../../components/charts/CashFlowChart';
import CategoryChart from '../../components/charts/CategoryChart';
import TrendChart from '../../components/charts/TrendChart';
import CatForecastList from '../../components/charts/CatForecastList';


export default function ReportsScreen({ themed, isDark, transactions = [], budgets = [], accounts = [], categories = [], currency = 'TL', rates = {} }) {
  const { t } = useLanguage();
  const { width: screenWidth } = useWindowDimensions();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState('monthly');
  const [accountFilter, setAccountFilter] = useState('all');
  const [chartType, setChartType] = useState('cashflow');

  const chartWidth = Math.min(screenWidth - 40, 400);

  const onRefresh = async () => {
    setIsRefreshing(true);
    // Refresh logic here
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const quickStats = useMemo(() => {
    return calculateQuickStats(transactions);
  }, [transactions]);

  const cashFlowData = useMemo(() => {
    return calculateCashFlowData(transactions);
  }, [transactions]);

  const categoryData = useMemo(() => {
    return calculateCategoryData(transactions);
  }, [transactions]);

  const trendData = useMemo(() => {
    return calculateTrendData(transactions);
  }, [transactions]);

  const insights = useMemo(() => {
    return buildInsights(transactions, budgets, accounts);
  }, [transactions, budgets, accounts]);

  const exportToPDF = async () => {
    try {
      const html = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              h1 { color: #333; }
              .stats { margin: 20px 0; }
              .stat { margin: 10px 0; }
            </style>
          </head>
          <body>
            <h1>Finansal Rapor</h1>
            <div class="stats">
              <div class="stat">Toplam İşlem: ${quickStats.totalTransactions}</div>
              <div class="stat">Ortalama İşlem: ${formatAmount(quickStats.avgTransaction, currency)}</div>
              <div class="stat">En Çok Harcama: ${quickStats.topCategory}</div>
            </div>
          </body>
        </html>
      `;
      
      const { uri } = await printToFileAsync({ html });
      await Share.share({ url: uri, title: 'Finansal Rapor' });
    } catch (error) {
      Alert.alert('Hata', 'PDF oluşturulamadı');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: themed.background }}>
      <ScrollView 
        contentContainerStyle={{ padding: 12, paddingBottom: 100 }} 
        showsVerticalScrollIndicator={true}
        style={{ backgroundColor: themed.background }}
        horizontal={false}
        pagingEnabled={false}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        bounces={true}
        alwaysBounceVertical={true}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={themed.primary}
            colors={[themed.primary]}
          />
        }
      >
      <View>
        {/* Başlık */}
        <View style={{ marginBottom: 12 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary, fontSize: 20, fontWeight: '700', textAlign: 'center' }]}>
            📊 Raporlar
          </Text>
        </View>

        {/* Hızlı İstatistikler */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12, padding: 12 }]}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 8 }]}>
            💡 Hızlı İstatistikler
          </Text>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Toplam İşlem</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>{quickStats.totalTransactions}</Text>
                </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Ortalama İşlem</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                {formatAmount(convertFromTRY(quickStats.avgTransaction, currency, rates), currency)}
              </Text>
              </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>En Çok Harcama</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>{quickStats.topCategory}</Text>
            </View>
          </View>
        </View>

          {/* Kontroller */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {/* Görünüm Modu */}
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 4 }]}>
                Görünüm Modu
                </Text>
              <View style={{ flexDirection: 'row', gap: 4 }}>
            <TouchableOpacity 
                  onPress={() => setViewMode('monthly')}
              style={{
                    flex: 1,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    backgroundColor: viewMode === 'monthly' ? themed.primary : themed.background,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{
                    color: viewMode === 'monthly' ? '#000' : themed.textPrimary,
                    fontSize: 10,
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Aylık
              </Text>
          </TouchableOpacity>
            <TouchableOpacity
                  onPress={() => setViewMode('yearly')}
              style={{
                  flex: 1,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    backgroundColor: viewMode === 'yearly' ? themed.primary : themed.background,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                <Text style={{ 
                    color: viewMode === 'yearly' ? '#000' : themed.textPrimary,
                    fontSize: 10,
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Yıllık
              </Text>
            </TouchableOpacity>
          </View>
        </View>

            {/* Hesap Filtresi */}
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 4 }]}>
                Hesap Filtresi
          </Text>
              <View style={{ flexDirection: 'row', gap: 4 }}>
            <TouchableOpacity
                  onPress={() => setAccountFilter('all')}
              style={{
                    flex: 1,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    backgroundColor: accountFilter === 'all' ? themed.primary : themed.background,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{
                    color: accountFilter === 'all' ? '#000' : themed.textPrimary,
                    fontSize: 10,
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Tümü
              </Text>
            </TouchableOpacity>
              <TouchableOpacity
                  onPress={() => setAccountFilter('bank')}
                style={{
                    flex: 1,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    backgroundColor: accountFilter === 'bank' ? themed.primary : themed.background,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{
                    color: accountFilter === 'bank' ? '#000' : themed.textPrimary,
                    fontSize: 10,
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Banka
                </Text>
              </TouchableOpacity>
          </View>
        </View>

            {/* Grafik Türü */}
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 4 }]}>
                Grafik Türü
          </Text>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                <TouchableOpacity
                  onPress={() => setChartType('cashflow')}
                  style={{
                    flex: 1,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    backgroundColor: chartType === 'cashflow' ? themed.primary : themed.background,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{ 
                    color: chartType === 'cashflow' ? '#000' : themed.textPrimary,
                    fontSize: 10,
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Nakit Akış
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setChartType('category')}
                  style={{
                    flex: 1,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    backgroundColor: chartType === 'category' ? themed.primary : themed.background,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{ 
                    color: chartType === 'category' ? '#000' : themed.textPrimary,
                    fontSize: 10,
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Kategori
                  </Text>
                </TouchableOpacity>
            </View>
          </View>
        </View>

          {/* Grafikler */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12, padding: 12 }]}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 8 }]}>
              📈 Grafikler
            </Text>
            
          {chartType === 'cashflow' && (
              <View style={{ alignItems: 'center' }}>
                <CashFlowChart data={cashFlowData} themed={themed} isDark={isDark} chartWidth={chartWidth} />
                <View style={{ marginTop: 10, alignItems: 'flex-start' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 2 }}>
                    <View style={{ width: 12, height: 12, backgroundColor: '#4cdf20', marginRight: 8, borderRadius: 2 }} />
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Gelir</Text>
        </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 2 }}>
                    <View style={{ width: 12, height: 12, backgroundColor: '#ff6b6b', marginRight: 8, borderRadius: 2 }} />
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Gider</Text>
            </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 2 }}>
                    <View style={{ width: 12, height: 12, backgroundColor: themed.primary, marginRight: 8, borderRadius: 2 }} />
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Net</Text>
        </View>
      </View>
                </View>
            )}

            {chartType === 'category' && (
              <View style={{ alignItems: 'center' }}>
                <CategoryChart data={categoryData} themed={themed} isDark={isDark} chartWidth={chartWidth} />
                <View style={{ marginTop: 10, gap: 4 }}>
                  {categoryData.slice(0, 5).map((item, index) => (
                    <View key={index} style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{ width: 12, height: 12, backgroundColor: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'][index], marginRight: 8, borderRadius: 2 }} />
                      <Text style={{ color: themed.textSecondary, fontSize: 12, flex: 1 }}>{item.category}</Text>
                      <Text style={{ color: themed.textPrimary, fontSize: 12, fontWeight: '600' }}>
                        {formatAmount(convertFromTRY(item.amount, currency, rates), currency)}
                    </Text>
                  </View>
                  ))}
                  </View>
                  </View>
          )}
            </View>

          {/* Trend Analizi */}
          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12, padding: 12 }]}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 8 }]}>
              📊 Trend Analizi
                </Text>
            <View style={{ alignItems: 'center' }}>
              <TrendChart data={trendData} themed={themed} isDark={isDark} chartWidth={chartWidth} />
                    </View>
                </View>

          {/* Kategori Tahminleri */}
          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12, padding: 12 }]}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 8 }]}>
              🔮 Kategori Tahminleri
            </Text>
            <CatForecastList themed={themed} isDark={isDark} currency={currency} rates={rates} transactions={transactions} />
              </View>

            {/* AI İçgörüleri */}
            {insights && insights.length > 0 && (
              <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8, padding: 10 }]}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 12, fontWeight: '600', marginBottom: 6 }]}>
                  🤖 AI İçgörüleri
                </Text>
                <View style={{ gap: 6 }}>
                  {insights.slice(0, 3).map((insight, i) => (
                    <View key={`insight-${i}`} style={{ 
                      flexDirection: 'row', 
                      alignItems: 'center', 
                      padding: 8, 
                      backgroundColor: isDark ? 'rgba(33,150,243,0.1)' : 'rgba(33,150,243,0.05)',
                      borderRadius: 6,
                      borderLeftWidth: 3,
                      borderLeftColor: '#2196F3'
                    }}>
                      <Text style={{ fontSize: 14, marginRight: 8 }}>💡</Text>
                      <Text style={{ 
                        color: themed.textPrimary, 
                        fontSize: 11, 
                        flex: 1,
                        lineHeight: 16
                      }}>
                        {insight}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

          {/* Export Butonu */}
          <TouchableOpacity
            onPress={exportToPDF}
            style={{
              backgroundColor: themed.primary,
              paddingVertical: 12,
              paddingHorizontal: 24,
              borderRadius: 8,
              alignItems: 'center',
              marginTop: 16
            }}
          >
            <Text style={{ color: '#000', fontSize: 16, fontWeight: '600' }}>
              📄 PDF Olarak Dışa Aktar
            </Text>
          </TouchableOpacity>
      </View>
      </ScrollView>
    </View>
  );
}