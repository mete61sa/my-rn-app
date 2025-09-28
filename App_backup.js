import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert, StyleSheet, Platform, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Share } from 'react-native';
import { printToFileAsync } from 'expo-print';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import * as Sentry from '@sentry/react-native';
import * as Clipboard from 'expo-clipboard';
import { useColorScheme } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Speech from 'expo-speech';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
// import * as Notifications from 'expo-notifications';
import { CloudSync } from './supabaseConfig';
import Svg, { Path, Circle, Line, Rect, Text as SvgText, G } from 'react-native-svg';
import { Camera } from 'expo-camera';

// Sentry initialization
// Sentry.init({
//   dsn: 'YOUR_SENTRY_DSN_HERE', // Gerçek DSN ile değiştirin
//   environment: __DEV__ ? 'development' : 'production',
// });

function ReportsScreen({ themed, isDark, transactions, currency, rates, accounts = [] }) {
  const [selectedPeriod, setSelectedPeriod] = useState(() => new Date().toISOString().slice(0,7)); // YYYY-MM
  const [viewMode, setViewMode] = useState('monthly'); // monthly | weekly | yearly
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [chartType, setChartType] = useState('cashflow'); // cashflow | cumulative | sankey | pie
  
  const changePeriod = (delta) => {
    if (viewMode === 'monthly') {
      const [y, m] = selectedPeriod.split('-').map((v) => parseInt(v,10));
      const d = new Date(y, m-1+delta, 1);
      setSelectedPeriod(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
    } else if (viewMode === 'yearly') {
      setSelectedYear(prev => prev + delta);
    }
  };

  // Filter transactions based on view mode
  let filteredTx = [];
  let periodLabel = '';
  
  if (viewMode === 'monthly') {
    filteredTx = transactions.filter((t) => (t.date||'').slice(0,7) === selectedPeriod);
    periodLabel = selectedPeriod;
  } else if (viewMode === 'weekly') {
    const startDate = new Date(selectedPeriod + '-01');
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    filteredTx = transactions.filter((t) => {
      const txDate = new Date(t.date || '');
      return txDate >= startDate && txDate <= endDate;
    });
    periodLabel = `${startDate.toLocaleDateString('tr-TR')} - ${endDate.toLocaleDateString('tr-TR')}`;
  } else if (viewMode === 'yearly') {
    filteredTx = transactions.filter((t) => (t.date||'').slice(0,4) === String(selectedYear));
    periodLabel = String(selectedYear);
  }

  const byCategory = filteredTx.reduce((acc, t) => {
    const key = t.category || 'Diğer';
    const sign = t.type === 'Gelir' ? 1 : -1;
    acc[key] = (acc[key] || 0) + sign * (t.amountTRY || 0);
    return acc;
  }, {});

  const entries = Object.entries(byCategory).sort((a,b) => Math.abs(b[1]) - Math.abs(a[1]));
  const incomeTRY = filteredTx.filter(t=>t.type==='Gelir').reduce((s,t)=>s+(t.amountTRY||0),0);
  const expenseTRY = filteredTx.filter(t=>t.type==='Gider').reduce((s,t)=>s+(t.amountTRY||0),0);
  const netTRY = incomeTRY - expenseTRY;

  // Grafik verilerini hazırla
  const prepareChartData = () => {
    if (chartType === 'cashflow') {
      // Nakit akışı grafiği için günlük veriler
      const dailyData = {};
      filteredTx.forEach(tx => {
        const date = tx.date || '';
        if (!dailyData[date]) {
          dailyData[date] = { income: 0, expense: 0, net: 0 };
        }
        if (tx.type === 'Gelir') {
          dailyData[date].income += tx.amountTRY || 0;
        } else if (tx.type === 'Gider') {
          dailyData[date].expense += tx.amountTRY || 0;
        }
        dailyData[date].net = dailyData[date].income - dailyData[date].expense;
      });
      
      return Object.entries(dailyData)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({ date, ...data }));
    }
    
    if (chartType === 'cumulative') {
      // Kümülatif eğri için
      let cumulative = 0;
      return filteredTx
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
        .map(tx => {
          if (tx.type === 'Gelir') cumulative += tx.amountTRY || 0;
          else if (tx.type === 'Gider') cumulative -= tx.amountTRY || 0;
          return { date: tx.date, amount: tx.amountTRY || 0, type: tx.type, cumulative };
        });
    }
    
    if (chartType === 'pie') {
      // Kategori dağılımı için
      const categoryData = {};
      filteredTx.forEach(tx => {
        if (tx.type === 'Gider') {
          const category = tx.category || 'Diğer';
          categoryData[category] = (categoryData[category] || 0) + (tx.amountTRY || 0);
        }
      });
      
      const total = Object.values(categoryData).reduce((sum, val) => sum + val, 0);
      return Object.entries(categoryData)
        .map(([category, amount]) => ({
          category,
          amount,
          percentage: (amount / total) * 100
        }))
        .sort((a, b) => b.amount - a.amount);
    }
    
    return [];
  };

  const chartData = prepareChartData();

  // simple bar lengths (visual)
  const maxAbs = Math.max(1, ...entries.map(([,v]) => Math.abs(v)));

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <TouchableOpacity onPress={() => changePeriod(-1)} style={[styles.switchBox, { width: 36, height: 36 }]}><Text style={{ textAlign: 'center' }}>‹</Text></TouchableOpacity>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{periodLabel}</Text>
          <TouchableOpacity onPress={() => changePeriod(1)} style={[styles.switchBox, { width: 36, height: 36 }]}><Text style={{ textAlign: 'center' }}>›</Text></TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 12 }}>
          {['monthly', 'weekly', 'yearly'].map((mode) => (
            <TouchableOpacity
              key={mode}
              onPress={() => setViewMode(mode)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                marginHorizontal: 4,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border,
                backgroundColor: viewMode === mode ? themed.primary : 'transparent',
              }}
            >
              <Text style={{ color: viewMode === mode ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                {mode === 'monthly' ? 'Aylık' : mode === 'weekly' ? 'Haftalık' : 'Yıllık'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Grafik Türü Seçimi */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 16 }}>
          {[
            { value: 'cashflow', label: 'Nakit Akışı', icon: '📊' },
            { value: 'cumulative', label: 'Kümülatif', icon: '📈' },
            { value: 'pie', label: 'Kategori', icon: '🥧' }
          ].map((type) => (
            <TouchableOpacity
              key={type.value}
              onPress={() => setChartType(type.value)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                marginHorizontal: 4,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border,
                backgroundColor: chartType === type.value ? themed.primary : 'transparent',
                flexDirection: 'row',
                alignItems: 'center'
              }}
            >
              <Text style={{ marginRight: 4 }}>{type.icon}</Text>
              <Text style={{ color: chartType === type.value ? '#000' : themed.textPrimary, fontWeight: '700', fontSize: 12 }}>
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Grafik Alanı */}
        <View style={{ 
          height: 200, 
          backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)', 
          borderRadius: 12, 
          marginBottom: 16,
          padding: 16
        }}>
          {chartType === 'cashflow' && (
            <CashFlowChart data={chartData} themed={themed} isDark={isDark} />
          )}
          {chartType === 'cumulative' && (
            <CumulativeChart data={chartData} themed={themed} isDark={isDark} />
          )}
          {chartType === 'pie' && (
            <PieChart data={chartData} themed={themed} isDark={isDark} />
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}><Text style={styles.iconText}>➕</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gelir</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{formatAmount(convertFromTRY(incomeTRY, currency, rates), currency)}</Text>
            </View>
          </View>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}><Text style={styles.iconText}>➖</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gider</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{formatAmount(convertFromTRY(expenseTRY, currency, rates), currency)}</Text>
            </View>
          </View>
        </View>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}><Text style={styles.iconText}>∑</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Net</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{formatAmount(convertFromTRY(netTRY, currency, rates), currency)}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          <TouchableOpacity onPress={async () => {
            const header = 'Tarih,Tur,Kategori,Aciklama,TutarTRY';
            const rows = filteredTx.map(t => `${t.date},${t.type},${(t.category||'')},${(t.description||'')},${t.amountTRY}`);
            const csv = [header, ...rows].join('\n');
            try { await Share.share({ message: csv }); } catch {}
          }} style={[styles.primaryBtn, { backgroundColor: themed.primary, height: 40 }]}> 
            <Text style={styles.primaryBtnText}>CSV Dışa Aktar</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={async () => {
            try {
              const html = `<!doctype html><html><head><meta charset="utf-8" /><title>Rapor</title></head><body><h1>Rapor (${periodLabel})</h1><p>Gelir: ${formatAmount(convertFromTRY(incomeTRY, currency, rates), currency)}<br/>Gider: ${formatAmount(convertFromTRY(expenseTRY, currency, rates), currency)}<br/>Net: ${formatAmount(convertFromTRY(netTRY, currency, rates), currency)}</p></body></html>`;
              const file = await printToFileAsync({ html, base64: false });
              await Share.share({ url: file.uri, message: `Rapor (${periodLabel})` });
            } catch (e) { Alert.alert('Hata', 'PDF oluşturulamadı'); }
          }} style={[styles.primaryBtn, { backgroundColor: themed.primary, height: 40 }]}> 
            <Text style={styles.primaryBtnText}>PDF Dışa Aktar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Kategori Dağılımı</Text>
        <View style={{ gap: 8 }}>
          {entries.length === 0 ? (
            <Text style={{ color: themed.textSecondary }}>Bu ay için veri yok.</Text>
          ) : (
            entries.map(([cat, val]) => {
              const pct = Math.round((Math.abs(val)/maxAbs)*100);
              return (
                <View key={cat} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>{cat}</Text>
                    <Text style={{ color: themed.textPrimary }}>{formatAmount(convertFromTRY(Math.abs(val), currency, rates), currency)} {val>=0?'(Gelir)':'(Gider)'}</Text>
                  </View>
                  <View style={{ height: 10, backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.15)', borderRadius: 6, overflow: 'hidden' }}>
                    <View style={{ width: `${pct}%`, height: '100%', backgroundColor: themed.primary }} />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>
    </ScrollView>
  );
}
function TransactionsScreen({ themed, isDark, transactions, currency, rates, onAdd, categories, largeExpenseThresholdTRY, tags = [], onAddTag = () => {}, onDeleteTag = () => {}, onAddTagToTransaction = () => {}, onRemoveTagFromTransaction = () => {}, onSearchTransactions = () => [], savedSearches = [], onSaveSearch = () => {}, onDeleteSavedSearch = () => {}, searchHistory = [] }) {
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0,7)); // YYYY-MM
  const [typeFilter, setTypeFilter] = useState('Tümü'); // Tümü | Gelir | Gider
  const [sortBy, setSortBy] = useState('Tarih (Yeni)'); // Tarih (Yeni) | Tutar (Azalan)
  
  // Arama ve etiketleme state'leri
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchFilters, setShowSearchFilters] = useState(false);
  const [searchFilters, setSearchFilters] = useState({});
  const [showTagManager, setShowTagManager] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#4cdf20');

  const changeMonth = (delta) => {
    const [y, m] = selectedMonth.split('-').map((v) => parseInt(v,10));
    const d = new Date(y, m-1+delta, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  };

  // Filter transactions - önce arama sonuçları, sonra ay/tip filtreleri
  let monthTx = searchQuery.trim() 
    ? onSearchTransactions(searchQuery, searchFilters)
    : transactions.filter((t) => (t.date||'').slice(0,7) === selectedMonth);
    
  monthTx = monthTx.filter((t) => typeFilter === 'Tümü' ? true : t.type === typeFilter);

  const sortedTx = [...monthTx].sort((a,b) => {
    if (sortBy === 'Tarih (Yeni)') return (b.date||'').localeCompare(a.date||'');
    return (b.amountTRY||0) - (a.amountTRY||0);
  });

  const incomeTRY = monthTx.filter(t=>t.type==='Gelir').reduce((s,t)=>s+(t.amountTRY||0),0);
  const expenseTRY = monthTx.filter(t=>t.type==='Gider').reduce((s,t)=>s+(t.amountTRY||0),0);
  const netTRY = incomeTRY - expenseTRY;

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>İşlem Ekle</Text>
        <AddTransactionScreen themed={themed} isDark={isDark} onAdd={onAdd} currency={currency} rates={rates} categories={categories} largeExpenseThresholdTRY={largeExpenseThresholdTRY} />
      </View>

      <RecurringSection themed={themed} isDark={isDark} categories={categories} />

      <View style={styles.section}>
        {/* Arama Çubuğu */}
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', marginBottom: 12 }]}>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary, flex: 1 }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="İşlem ara... (açıklama, kategori, hesap)"
            placeholderTextColor={themed.textSecondary}
          />
          <TouchableOpacity
            onPress={() => setShowSearchFilters(!showSearchFilters)}
            style={{
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: showSearchFilters ? themed.primary : themed.border,
              marginLeft: 8
            }}
          >
            <Text style={{ color: showSearchFilters ? '#000' : themed.textPrimary, fontSize: 12, fontWeight: '600' }}>
              Filtre
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowTagManager(true)}
            style={{
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: themed.border,
              marginLeft: 4
            }}
          >
            <Text style={{ color: themed.textPrimary, fontSize: 12, fontWeight: '600' }}>
              🏷️
            </Text>
          </TouchableOpacity>
        </View>

        {/* Gelişmiş Arama Filtreleri */}
        {showSearchFilters && (
          <View style={{ marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)' }}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary, marginBottom: 8 }]}>Gelişmiş Filtreler</Text>
            
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <TouchableOpacity
                onPress={() => setSearchFilters({ ...searchFilters, type: searchFilters.type === 'Gelir' ? undefined : 'Gelir' })}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: searchFilters.type === 'Gelir' ? themed.primary : themed.border
                }}
              >
                <Text style={{ color: searchFilters.type === 'Gelir' ? '#000' : themed.textPrimary, fontSize: 12, fontWeight: '600' }}>
                  Gelir
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={() => setSearchFilters({ ...searchFilters, type: searchFilters.type === 'Gider' ? undefined : 'Gider' })}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: searchFilters.type === 'Gider' ? themed.primary : themed.border
                }}
              >
                <Text style={{ color: searchFilters.type === 'Gider' ? '#000' : themed.textPrimary, fontSize: 12, fontWeight: '600' }}>
                  Gider
                </Text>
              </TouchableOpacity>
            </View>

            {/* Kayıtlı aramalar */}
            {savedSearches.length > 0 && (
              <View style={{ marginTop: 8 }}>
                <Text style={[styles.inputLabel, { color: themed.textPrimary, fontSize: 12 }]}>Kayıtlı Aramalar:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
                  {savedSearches.map((search) => (
                    <TouchableOpacity
                      key={search.id}
                      onPress={() => {
                        setSearchQuery(search.query);
                        setSearchFilters(search.filters);
                      }}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: themed.border,
                        marginRight: 8
                      }}
                    >
                      <Text style={{ color: themed.textPrimary, fontSize: 11 }}>{search.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Arama geçmişi */}
            {searchHistory.length > 0 && (
              <View style={{ marginTop: 8 }}>
                <Text style={[styles.inputLabel, { color: themed.textPrimary, fontSize: 12 }]}>Son Aramalar:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
                  {searchHistory.map((query, index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => setSearchQuery(query)}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: themed.border,
                        marginRight: 8
                      }}
                    >
                      <Text style={{ color: themed.textPrimary, fontSize: 11 }}>{query}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <TouchableOpacity onPress={() => changeMonth(-1)} style={[styles.switchBox, { width: 36, height: 36 }]}><Text style={{ textAlign: 'center' }}>‹</Text></TouchableOpacity>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{searchQuery.trim() ? 'Arama Sonuçları' : selectedMonth}</Text>
          <TouchableOpacity onPress={() => changeMonth(1)} style={[styles.switchBox, { width: 36, height: 36 }]}><Text style={{ textAlign: 'center' }}>›</Text></TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 12 }}>
          <TouchableOpacity
            onPress={() => setTypeFilter('Tümü')}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              marginHorizontal: 4,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: typeFilter === 'Tümü' ? themed.primary : 'transparent',
            }}
          >
            <Text style={{ color: typeFilter === 'Tümü' ? '#000' : themed.textPrimary, fontWeight: '700' }}>Tümü</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTypeFilter('Gelir')}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              marginHorizontal: 4,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: typeFilter === 'Gelir' ? themed.primary : 'transparent',
            }}
          >
            <Text style={{ color: typeFilter === 'Gelir' ? '#000' : themed.textPrimary, fontWeight: '700' }}>Gelir</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTypeFilter('Gider')}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              marginHorizontal: 4,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: typeFilter === 'Gider' ? themed.primary : 'transparent',
            }}
          >
            <Text style={{ color: typeFilter === 'Gider' ? '#000' : themed.textPrimary, fontWeight: '700' }}>Gider</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}><Text style={styles.iconText}>➕</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gelir</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{formatAmount(convertFromTRY(incomeTRY, currency, rates), currency)}</Text>
            </View>
          </View>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}><Text style={styles.iconText}>➖</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gider</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{formatAmount(convertFromTRY(expenseTRY, currency, rates), currency)}</Text>
            </View>
          </View>
        </View>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}><Text style={styles.iconText}>∑</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Net</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{formatAmount(convertFromTRY(netTRY, currency, rates), currency)}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['Tümü','Gelir','Gider'].map((f) => (
              <TouchableOpacity key={f} onPress={() => setTypeFilter(f)} style={{ paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, borderRadius: 12, borderWidth: 1, borderColor: themed.border, backgroundColor: typeFilter === f ? themed.primary : 'transparent' }}>
                <Text style={{ color: typeFilter === f ? '#000' : themed.textPrimary, fontWeight: '700' }}>{f}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['Tarih (Yeni)','Tutar (Azalan)'].map((s) => (
              <TouchableOpacity key={s} onPress={() => setSortBy(s)} style={{ paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8, borderRadius: 12, borderWidth: 1, borderColor: themed.border, backgroundColor: sortBy === s ? themed.primary : 'transparent' }}>
                <Text style={{ color: sortBy === s ? '#000' : themed.textPrimary, fontWeight: '700' }}>{s}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 8 }]}>Son İşlemler</Text>
        <View style={{ gap: 8 }}>
          {sortedTx.length === 0 ? (
            <Text style={{ color: themed.textSecondary }}>Bu ay için sonuç yok.</Text>
          ) : (
            sortedTx.map((t) => (
              <View key={t.id} style={[styles.cardRow, { borderColor: themed.border }]}> 
                <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                  <Text style={styles.iconText}>{t.type === 'Gelir' ? '➕' : '➖'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{t.description || t.category || 'İşlem'}</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{t.date}</Text>
                  {/* Etiketler */}
                  {t.tags && t.tags.length > 0 && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4, gap: 4 }}>
                      {t.tags.map((tagId) => {
                        const tag = tags.find(tag => tag.id === tagId);
                        return tag ? (
                          <View
                            key={tagId}
                            style={{
                              paddingHorizontal: 6,
                              paddingVertical: 2,
                              borderRadius: 8,
                              backgroundColor: tag.color + '40', // 25% opacity
                              borderWidth: 1,
                              borderColor: tag.color
                            }}
                          >
                            <Text style={{ color: themed.textPrimary, fontSize: 10, fontWeight: '600' }}>
                              {tag.name}
                            </Text>
                          </View>
                        ) : null;
                      })}
                    </View>
                  )}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>
                    {formatAmount(convertFromTRY(t.amountTRY, currency, rates), currency)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      // Hızlı etiket ekleme menüsü
                      if (tags.length > 0) {
                        Alert.alert(
                          'Etiket Ekle',
                          'Bu işleme etiket eklemek ister misiniz?',
                          [
                            { text: 'İptal', style: 'cancel' },
                            ...tags.slice(0, 3).map(tag => ({
                              text: tag.name,
                              onPress: () => onAddTagToTransaction(t.id, tag.id)
                            })),
                            { text: 'Tümünü Gör', onPress: () => setShowTagManager(true) }
                          ]
                        );
                      }
                    }}
                    style={{
                      paddingHorizontal: 4,
                      paddingVertical: 2,
                      marginTop: 4
                    }}
                  >
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>🏷️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      {/* Etiket Yöneticisi */}
      {showTagManager && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Etiket Yöneticisi</Text>
          
          {/* Yeni etiket ekleme */}
          <View style={{ marginBottom: 16 }}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Yeni Etiket</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', flex: 1 }]}>
                <TextInput
                  style={[styles.textInput, { color: themed.textPrimary }]}
                  value={newTagName}
                  onChangeText={setNewTagName}
                  placeholder="Etiket adı"
                  placeholderTextColor={themed.textSecondary}
                />
              </View>
              
              <TouchableOpacity
                onPress={() => {
                  const colors = ['#4cdf20', '#ef4444', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'];
                  const currentIndex = colors.indexOf(newTagColor);
                  const nextIndex = (currentIndex + 1) % colors.length;
                  setNewTagColor(colors[nextIndex]);
                }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  backgroundColor: newTagColor,
                  borderWidth: 2,
                  borderColor: themed.border,
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>🎨</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={() => {
                  if (newTagName.trim()) {
                    onAddTag({ name: newTagName.trim(), color: newTagColor });
                    setNewTagName('');
                    Alert.alert('Başarılı', 'Etiket eklendi');
                  }
                }}
                style={[styles.primaryBtn, { paddingHorizontal: 16, backgroundColor: themed.primary }]}
              >
                <Text style={styles.primaryBtnText}>Ekle</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Mevcut etiketler */}
          <Text style={[styles.inputLabel, { color: themed.textPrimary, marginBottom: 8 }]}>Mevcut Etiketler</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {tags.map((tag) => (
              <View
                key={tag.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: tag.color + '40',
                  borderWidth: 1,
                  borderColor: tag.color
                }}
              >
                <Text style={{ color: themed.textPrimary, fontSize: 12, fontWeight: '600', marginRight: 6 }}>
                  {tag.name}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    Alert.alert('Etiketi Sil', `"${tag.name}" etiketini silmek istediğinizden emin misiniz?`, [
                      { text: 'İptal', style: 'cancel' },
                      { text: 'Sil', style: 'destructive', onPress: () => onDeleteTag(tag.id) }
                    ]);
                  }}
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: '#ef4444',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          <TouchableOpacity
            onPress={() => setShowTagManager(false)}
            style={[styles.primaryBtn, { backgroundColor: themed.border }]}
          >
            <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>Kapat</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

// Grafik Bileşenleri
function CashFlowChart({ data, themed, isDark }) {
  if (!data || data.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: themed.textSecondary }}>Veri bulunamadı</Text>
      </View>
    );
  }

  const width = 300;
  const height = 150;
  const padding = 20;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxAmount = Math.max(...data.map(d => Math.max(d.income, d.expense)));
  const minAmount = Math.min(...data.map(d => d.net));

  const getY = (value) => {
    const range = maxAmount - minAmount;
    return padding + chartHeight - ((value - minAmount) / range) * chartHeight;
  };

  const getX = (index) => {
    return padding + (index / (data.length - 1)) * chartWidth;
  };

  return (
    <Svg width={width} height={height}>
      {/* Grid lines */}
      <Line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke={themed.border} strokeWidth={1} />
      <Line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke={themed.border} strokeWidth={1} />
      
      {/* Income bars */}
      {data.map((d, index) => (
        <Rect
          key={`income-${index}`}
          x={getX(index) - 8}
          y={getY(d.income)}
          width={8}
          height={getY(0) - getY(d.income)}
          fill="#4cdf20"
          opacity={0.7}
        />
      ))}
      
      {/* Expense bars */}
      {data.map((d, index) => (
        <Rect
          key={`expense-${index}`}
          x={getX(index)}
          y={getY(0)}
          width={8}
          height={getY(d.expense) - getY(0)}
          fill="#ef4444"
          opacity={0.7}
        />
      ))}
      
      {/* Net line */}
      <Path
        d={data.map((d, index) => 
          `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(d.net)}`
        ).join(' ')}
        stroke={themed.textPrimary}
        strokeWidth={2}
        fill="none"
      />
    </Svg>
  );
}

function CumulativeChart({ data, themed, isDark }) {
  if (!data || data.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: themed.textSecondary }}>Veri bulunamadı</Text>
      </View>
    );
  }

  const width = 300;
  const height = 150;
  const padding = 20;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxCumulative = Math.max(...data.map(d => d.cumulative));
  const minCumulative = Math.min(...data.map(d => d.cumulative));

  const getY = (value) => {
    const range = maxCumulative - minCumulative;
    return padding + chartHeight - ((value - minCumulative) / range) * chartHeight;
  };

  const getX = (index) => {
    return padding + (index / (data.length - 1)) * chartWidth;
  };

  return (
    <Svg width={width} height={height}>
      {/* Grid lines */}
      <Line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke={themed.border} strokeWidth={1} />
      <Line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke={themed.border} strokeWidth={1} />
      
      {/* Zero line */}
      <Line x1={padding} y1={getY(0)} x2={width - padding} y2={getY(0)} stroke={themed.textSecondary} strokeWidth={1} strokeDasharray="5,5" />
      
      {/* Cumulative line */}
      <Path
        d={data.map((d, index) => 
          `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(d.cumulative)}`
        ).join(' ')}
        stroke={themed.primary}
        strokeWidth={3}
        fill="none"
      />
      
      {/* Data points */}
      {data.map((d, index) => (
        <Circle
          key={index}
          cx={getX(index)}
          cy={getY(d.cumulative)}
          r={3}
          fill={d.cumulative >= 0 ? '#4cdf20' : '#ef4444'}
        />
      ))}
    </Svg>
  );
}

function PieChart({ data, themed, isDark }) {
  if (!data || data.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: themed.textSecondary }}>Veri bulunamadı</Text>
      </View>
    );
  }

  const colors = ['#4cdf20', '#ef4444', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#10b981', '#f97316'];
  const centerX = 150;
  const centerY = 100;
  const radius = 60;

  let currentAngle = 0;
  const total = data.reduce((sum, item) => sum + item.amount, 0);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Svg width={200} height={200}>
        {data.map((item, index) => {
          const percentage = (item.amount / total) * 100;
          const angle = (percentage / 100) * 360;
          const startAngle = currentAngle;
          const endAngle = currentAngle + angle;
          
          const x1 = centerX + radius * Math.cos((startAngle * Math.PI) / 180);
          const y1 = centerY + radius * Math.sin((startAngle * Math.PI) / 180);
          const x2 = centerX + radius * Math.cos((endAngle * Math.PI) / 180);
          const y2 = centerY + radius * Math.sin((endAngle * Math.PI) / 180);
          
          const largeArcFlag = angle > 180 ? 1 : 0;
          
          const pathData = [
            `M ${centerX} ${centerY}`,
            `L ${x1} ${y1}`,
            `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
            'Z'
          ].join(' ');
          
          currentAngle += angle;
          
          return (
            <Path
              key={index}
              d={pathData}
              fill={colors[index % colors.length]}
              stroke={themed.background}
              strokeWidth={2}
            />
          );
        })}
      </Svg>
      
      {/* Legend */}
      <View style={{ flex: 1, paddingLeft: 16 }}>
        {data.slice(0, 5).map((item, index) => (
          <View key={index} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <View
              style={{
                width: 12,
                height: 12,
                backgroundColor: colors[index % colors.length],
                borderRadius: 6,
                marginRight: 8
              }}
            />
            <Text style={{ color: themed.textPrimary, fontSize: 12, flex: 1 }}>
              {item.category}
            </Text>
            <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
              {item.percentage.toFixed(1)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const COLORS = {
  primary: '#4cdf20',
  backgroundLight: '#f6f8f6',
  backgroundDark: '#152111',
  textLightOnDark: '#f6f8f6',
  textDarkOnLight: '#152111',
};

function formatAmount(value, currency) {
  try {
    const nf = new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: currency === 'TL' ? 'TRY' : currency,
      maximumFractionDigits: 0,
    });
    return nf.format(Number(value || 0));
  } catch (e) {
    const n = Number(value || 0).toLocaleString('tr-TR');
    const symbol = currency === 'TL' ? 'TL' : currency;
    return `${n} ${symbol}`;
  }
}

function convertFromTRY(amountTRY, currency, rates) {
  if (!amountTRY) return 0;
  if (currency === 'TL') return amountTRY;
  const rate = rates?.[currency] || 1;
  if (!rate) return amountTRY;
  return amountTRY / rate;
}

// Budgets are stored in TRY base values
const defaultBudgets = [
  { id: 'food', title: 'Yemek', categoryId: 'food', limitTRY: 3000, type: 'envelope', rollover: true },
  { id: 'transport', title: 'Ulaşım', categoryId: 'transport', limitTRY: 2000, type: 'envelope', rollover: false },
  { id: 'entertainment', title: 'Eğlence', categoryId: 'entertainment', limitTRY: 1500, type: 'category', rollover: false },
  { id: 'shopping', title: 'Alışveriş', categoryId: 'shopping', limitTRY: 2500, type: 'envelope', rollover: true },
];

// Goals: store target in TRY and months
const defaultGoals = [
  { id: 'vacation', title: 'Tatil', targetTRY: 10000, months: 3 },
  { id: 'phone', title: 'Yeni Telefon', targetTRY: 5000, months: 6 },
];

const defaultCategories = [
  { id: 'food', name: 'Yemek', emoji: '🍽️' },
  { id: 'transport', name: 'Ulaşım', emoji: '🚌' },
  { id: 'entertainment', name: 'Eğlence', emoji: '🎬' },
  { id: 'shopping', name: 'Alışveriş', emoji: '🛍️' },
  { id: 'rent', name: 'Kira', emoji: '🏠' },
];

function getMonthKey(dateStr) {
  return (dateStr || new Date().toISOString().slice(0, 10)).slice(0, 7);
}

function SectionCard({ title, subtitle, emoji }) {
  return (
    <View style={styles.cardRow}>
      <View style={styles.iconBox}>
        <Text style={styles.iconText}>{emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.cardSubtitle}>{subtitle}</Text>}
      </View>
    </View>
  );
}

function AddBudgetForm({ themed, isDark, categories, onCancel, onSave }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [catId, setCatId] = useState(categories?.[0]?.id || 'food');
  const [budgetType, setBudgetType] = useState('envelope');
  const [rollover, setRollover] = useState(false);
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Yeni Bütçe</Text>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Başlık</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={title}
            onChangeText={setTitle}
            placeholder="Örn: Yemek"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
          />
        </View>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tutar</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <Text style={[styles.inputPrefix, { color: 'rgba(21,33,17,0.7)' }]}>₺</Text>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            keyboardType="numeric"
            inputMode="decimal"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
          />
        </View>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {categories.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => setCatId(c.id)} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8, borderColor: themed.border, backgroundColor: catId === c.id ? themed.primary : 'transparent' }}>
              <Text style={{ color: catId === c.id ? '#000' : themed.textPrimary, fontWeight: '700' }}>{c.emoji} {c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Bütçe Türü</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          <TouchableOpacity onPress={() => setBudgetType('envelope')} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8, borderColor: themed.border, backgroundColor: budgetType === 'envelope' ? themed.primary : 'transparent' }}>
            <Text style={{ color: budgetType === 'envelope' ? '#000' : themed.textPrimary, fontWeight: '700' }}>📮 Zarf</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setBudgetType('category')} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8, borderColor: themed.border, backgroundColor: budgetType === 'category' ? themed.primary : 'transparent' }}>
            <Text style={{ color: budgetType === 'category' ? '#000' : themed.textPrimary, fontWeight: '700' }}>📂 Kategori</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {budgetType === 'envelope' && (
        <View style={styles.switchRow}>
          <Text style={{ color: themed.textPrimary, fontSize: 16 }}>Artığı Devret</Text>
          <TouchableOpacity
            onPress={() => setRollover((r) => !r)}
            style={[styles.switchBox, { backgroundColor: rollover ? themed.primary : isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}
          >
            <View style={[styles.switchDot, { transform: [{ translateX: rollover ? 20 : 0 }] }]} />
          </TouchableOpacity>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: themed.primary, flex: 1 }]} onPress={() => {
          if (!title || !amount) return;
          onSave({ title, amount, categoryId: catId, type: budgetType, rollover });
        }}>
          <Text style={styles.primaryBtnText}>Kaydet</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: 'rgba(127,127,127,0.2)', flex: 1 }]} onPress={onCancel}>
          <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>Vazgeç</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function AddGoalForm({ themed, isDark, onCancel, onSave }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [months, setMonths] = useState('');
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Yeni Hedef</Text>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Başlık</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={title}
            onChangeText={setTitle}
            placeholder="Örn: Tatil"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
          />
        </View>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tutar</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <Text style={[styles.inputPrefix, { color: 'rgba(21,33,17,0.7)' }]}>₺</Text>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            keyboardType="numeric"
            inputMode="decimal"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
          />
        </View>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Ay</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={months}
            onChangeText={setMonths}
            placeholder="3"
            keyboardType="numeric"
            inputMode="numeric"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
          />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: themed.primary, flex: 1 }]} onPress={() => {
          if (!title || !amount || !months) return;
          onSave(title, amount, months);
        }}>
          <Text style={styles.primaryBtnText}>Kaydet</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: 'rgba(127,127,127,0.2)', flex: 1 }]} onPress={onCancel}>
          <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>Vazgeç</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
function Header({ title, onBackPress }) {
  return (
    <View style={styles.header}>
      {onBackPress ? (
        <TouchableOpacity style={styles.headerBackBtn} onPress={onBackPress}>
          <Text style={styles.headerBackText}>‹</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.headerBackBtn} />
      )}
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 40 }} />
    </View>
  );
}

function BottomNav({ active, onChange }) {
  return (
    <View style={styles.bottomNavWrapper}>
      <View style={styles.bottomNav}>
        <NavItem icon="🏠" label="Ana Sayfa" onPress={() => onChange('home')} active={active === 'home'} />
        <NavItem icon="🧾" label="Hareketler" onPress={() => onChange('transactions')} active={active === 'transactions'} />
        <NavItem icon="💰" label="Bütçeler" onPress={() => onChange('budgets')} active={active === 'budgets'} />
        <NavItem icon="📊" label="Raporlar" onPress={() => onChange('reports')} active={active === 'reports'} />
        <NavItem icon="⚙️" label="Ayarlar" onPress={() => onChange('settings')} active={active === 'settings'} />
      </View>
      <View style={{ height: 20 }} />
    </View>
  );
}

function NavItem({ label, icon, active = false, onPress }) {
  return (
    <TouchableOpacity style={styles.navItem} onPress={onPress}>
      <Text style={[styles.navIconEmoji, active && styles.navIconEmojiActive]}>{icon}</Text>
      <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function SettingsScreen({ themed, isDark, currency, onChangeCurrency, themeMode, onChangeThemeMode, rates, onChangeRates, onFetchRates, categories, onAddCategory, onRemoveCategory, largeExpenseThresholdTRY, onChangeThreshold, budgetWarnPct, onChangeBudgetWarnPct, lastRateUpdate, onImportCsvText, onImportCsvFile, onResetData, onShowOnboarding, onExportJSON, onImportJSON, isCloudEnabled, isLoggedIn, userEmail, isSyncing, onCloudLogin, onCloudSignup, onCloudLogout, onSyncToCloud, onSyncFromCloud, sharedBudgets = [], budgetInvites = [], onCreateSharedBudget = () => {}, onAcceptBudgetInvite = () => {}, onDeclineBudgetInvite = () => {}, onRemoveSharedBudgetMember = () => {}, onDeleteSharedBudget = () => {}, subscriptions = [], onAddSubscription = () => {}, onRemoveSubscription = () => {}, onPostponeSubscription = () => {}, budgets = [], onTestVoiceCommand = () => {}, automationRules = [], onAddAutomationRule = () => {}, onUpdateAutomationRule = () => {}, onDeleteAutomationRule = () => {}, notificationSettings = {}, onUpdateNotificationSettings = () => {}, accounts = [], onAddAccount = () => {}, onUpdateAccountBalance = () => {}, onDeleteAccount = () => {}, transfers = [], onCreateTransfer = () => {}, bankRules = [], onAddBankRule = () => {}, onUpdateBankRule = () => {}, onDeleteBankRule = () => {}, bankImports = [], onProcessBankFile = () => {}, onImportBankTransactions = () => {}, securitySettings = {}, onUpdateSecuritySettings = () => {}, onAuthenticateWithBiometric = () => {}, onSetPinCode = () => {}, onToggleHiddenMode = () => {}, performanceMetrics = {}, onTrackScreenLoad = () => {}, onTrackError = () => {}, onRunPerformanceTest = () => {}, onGeneratePerformanceReport = () => {} }) {
  const currencies = ['TL', 'USD', 'EUR'];
  const [newCatName, setNewCatName] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('📦');
  const [subName, setSubName] = useState('');
  const [subAmount, setSubAmount] = useState('');
  const [subCycle, setSubCycle] = useState('Aylık');
  const [subStartDate, setSubStartDate] = useState(new Date().toISOString().slice(0,10));
  const [subCategoryId, setSubCategoryId] = useState(categories?.[0]?.id || 'other');
  
  // Otomasyon kuralları state'leri
  const [showAddRule, setShowAddRule] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [ruleTriggerType, setRuleTriggerType] = useState('transaction_added');
  const [ruleCondition, setRuleCondition] = useState('');
  const [ruleActionType, setRuleActionType] = useState('categorize');
  const [ruleActionParams, setRuleActionParams] = useState('');
  
  // Bildirim ayarları state'leri
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  
  // Çoklu hesap state'leri
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountType, setAccountType] = useState('bank');
  const [initialBalance, setInitialBalance] = useState('');
  const [transferFromAccount, setTransferFromAccount] = useState('');
  const [transferToAccount, setTransferToAccount] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferFee, setTransferFee] = useState('');
  const [transferDescription, setTransferDescription] = useState('');
  
  // Banka entegrasyonu state'leri
  const [showBankImport, setShowBankImport] = useState(false);
  const [showBankRules, setShowBankRules] = useState(false);
  const [bankRuleName, setBankRuleName] = useState('');
  const [bankRuleConditions, setBankRuleConditions] = useState([]);
  const [bankRuleActions, setBankRuleActions] = useState([]);

  // Güvenlik state'leri
  const [showSecuritySettings, setShowSecuritySettings] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Genel</Text>
        <View style={[styles.cardRow, { borderColor: themed.border }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>💱</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Para Birimi</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{currency}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {currencies.map((c) => (
              <TouchableOpacity key={c} onPress={() => onChangeCurrency(c)} style={{ paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8, borderRadius: 12, borderWidth: 1, borderColor: themed.border, backgroundColor: currency === c ? themed.primary : 'transparent' }}>
                <Text style={{ color: currency === c ? '#000' : themed.textPrimary, fontWeight: '700' }}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Görünüm</Text>
        <View style={[styles.cardRow, { borderColor: themed.border }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🌓</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Tema</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Mod: {themeMode === 'system' ? 'Sistem' : themeMode === 'dark' ? 'Koyu' : 'Açık'}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['system', 'light', 'dark'].map((m) => (
              <TouchableOpacity key={m} onPress={() => onChangeThemeMode(m)} style={{ paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8, borderRadius: 12, borderWidth: 1, borderColor: themed.border, backgroundColor: themeMode === m ? themed.primary : 'transparent' }}>
                <Text style={{ color: themeMode === m ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                  {m === 'system' ? 'Sistem' : m === 'dark' ? 'Koyu' : 'Açık'}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Kur</Text>
        <TouchableOpacity onPress={onFetchRates} style={[styles.primaryBtn, { backgroundColor: themed.primary, marginBottom: 8 }]}>
          <Text style={styles.primaryBtnText}>Kurları Güncelle</Text>
        </TouchableOpacity>
        {lastRateUpdate && (
          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, textAlign: 'center', marginBottom: 8 }]}>
            Son güncelleme: {new Date(lastRateUpdate).toLocaleString('tr-TR')}
          </Text>
        )}
        <TouchableOpacity onPress={async () => {
          try {
            const res = await DocumentPicker.getDocumentAsync({ type: 'text/csv', multiple: false });
            if (res.canceled) return;
            const uri = res.assets?.[0]?.uri;
            if (!uri) return;
            const text = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
            const added = await onImportCsvFile(text);
            Alert.alert('Tamamlandı', `${added} satır eklendi.`);
          } catch (e) {
            Alert.alert('Hata', 'CSV içe aktarma başarısız.');
          }
        }} style={[styles.primaryBtn, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', marginBottom: 8 }]}>
          <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>CSV İçe Aktar (Dosya)</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={async () => {
          try {
            const { getStringAsync } = await import('expo-clipboard');
            const text = await getStringAsync();
            if (!text || !text.includes(',')) { Alert.alert('Hata', 'Panoda geçerli CSV bulunamadı.'); return; }
            const added = await onImportCsvText(text);
            Alert.alert('Tamamlandı', `${added} satır eklendi.`);
          } catch (e) {
            Alert.alert('Hata', 'Panodan okuma başarısız.');
          }
        }} style={[styles.primaryBtn, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', marginBottom: 8 }]}>
          <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>CSV İçe Aktar (Yapıştır)</Text>
        </TouchableOpacity>
        {['USD', 'EUR'].map((ccy) => (
          <View key={ccy} style={[styles.cardRow, { borderColor: themed.border, marginTop: 8 }]}> 
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>{ccy}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{ccy} kuru</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>1 {ccy} = {rates[ccy]} TRY</Text>
            </View>
            <View style={[styles.input, { backgroundColor: 'transparent', paddingVertical: 0, paddingHorizontal: 0 }]}> 
              <Text style={[styles.inputPrefix, { color: themed.textSecondary }]}>TRY</Text>
              <TextInput
                style={[styles.textInput, { color: themed.textPrimary, minWidth: 80, textAlign: 'right' }]}
                value={String(rates[ccy] ?? '')}
                onChangeText={(v) => {
                  const num = Number(v);
                  if (!isNaN(num) && num > 0) onChangeRates((prev) => ({ ...prev, [ccy]: num }));
                }}
                keyboardType="numeric"
                placeholderTextColor={themed.textSecondary}
              />
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Abonelikler</Text>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}> 
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}> 
            <Text style={styles.iconText}>🔁</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Yeni Abonelik</Text>
            <View style={{ marginTop: 6 }}>
              <TextInput
                style={[styles.textInput, { color: themed.textPrimary, borderWidth: 1, borderColor: themed.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8 }]}
                placeholder="Ad (Netflix, Spotify...)"
                placeholderTextColor={themed.textSecondary}
                value={subName}
                onChangeText={setSubName}
              />
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                  <TextInput
                    style={[styles.textInput, { color: themed.textPrimary, borderWidth: 1, borderColor: themed.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }]}
                    placeholder="Tutar (TRY)"
                    placeholderTextColor={themed.textSecondary}
                    value={subAmount}
                    onChangeText={setSubAmount}
                    keyboardType="numeric"
                  />
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {['Haftalık','Aylık','Yıllık'].map(c => (
                    <TouchableOpacity key={c} onPress={() => setSubCycle(c)} style={{ paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8, borderRadius: 12, borderWidth: 1, borderColor: themed.border, backgroundColor: subCycle === c ? themed.primary : 'transparent' }}>
                      <Text style={{ color: subCycle === c ? '#000' : themed.textPrimary, fontWeight: '700' }}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                  <TextInput
                    style={[styles.textInput, { color: themed.textPrimary, borderWidth: 1, borderColor: themed.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }]}
                    placeholder="Başlangıç tarihi (YYYY-MM-DD)"
                    placeholderTextColor={themed.textSecondary}
                    value={subStartDate}
                    onChangeText={setSubStartDate}
                  />
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {categories.map(c => (
                    <TouchableOpacity key={c.id} onPress={() => setSubCategoryId(c.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8, borderRadius: 12, borderWidth: 1, borderColor: themed.border, backgroundColor: subCategoryId === c.id ? themed.primary : 'transparent' }}>
                      <Text style={{ color: subCategoryId === c.id ? '#000' : themed.textPrimary, fontWeight: '700' }}>{c.emoji} {c.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <TouchableOpacity
                onPress={() => {
                  if (!subName || !subAmount) { Alert.alert('Hata', 'Ad ve tutar zorunludur.'); return; }
                  onAddSubscription({ name: subName, amountTRY: Number(subAmount), cycle: subCycle, firstDate: subStartDate, categoryId: subCategoryId });
                  setSubName(''); setSubAmount(''); setSubCycle('Aylık'); setSubStartDate(new Date().toISOString().slice(0,10)); setSubCategoryId(categories?.[0]?.id || 'other');
                }}
                style={[styles.primaryBtn, { backgroundColor: themed.primary, marginTop: 4 }]}
              >
                <Text style={styles.primaryBtnText}>Abonelik Ekle</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {subscriptions && subscriptions.length > 0 && (
          <>
            {subscriptions.map(s => (
              <View key={s.id} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}> 
                <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}> 
                  <Text style={styles.iconText}>💳</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{s.name} • {s.cycle}</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Tutar: {s.amountTRY} TRY • Sonraki: {s.nextDate}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity onPress={() => onPostponeSubscription(s.id)} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }}>
                    <Text style={{ color: themed.textPrimary, fontSize: 12, fontWeight: '700' }}>Ertele</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => onRemoveSubscription(s.id)} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(255,0,0,0.1)' }}>
                    <Text style={{ color: '#ff0000', fontSize: 12, fontWeight: '700' }}>Sil</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Uyarı Eşikleri</Text>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}> 
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>⚠️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Büyük harcama eşiği (TRY)</Text>
            <View style={[styles.input, { backgroundColor: 'transparent', paddingHorizontal: 0, paddingVertical: 0 }]}> 
              <TextInput
                style={[styles.textInput, { color: themed.textPrimary }]}
                value={String(largeExpenseThresholdTRY)}
                onChangeText={(v) => { const n = Number(v); if (!isNaN(n)) onChangeThreshold(n); }}
                keyboardType="numeric"
                placeholderTextColor={themed.textSecondary}
              />
            </View>
          </View>
        </View>
        <View style={[styles.cardRow, { borderColor: themed.border }]}> 
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>📈</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bütçe uyarı yüzdesi (%)</Text>
            <View style={[styles.input, { backgroundColor: 'transparent', paddingHorizontal: 0, paddingVertical: 0 }]}> 
              <TextInput
                style={[styles.textInput, { color: themed.textPrimary }]}
                value={String(Math.round(budgetWarnPct * 100))}
                onChangeText={(v) => { const n = Number(v); if (!isNaN(n)) onChangeBudgetWarnPct(Math.min(100, Math.max(0, n)) / 100); }}
                keyboardType="numeric"
                placeholderTextColor={themed.textSecondary}
              />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Kategoriler</Text>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}> 
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>{newCatEmoji || '📦'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={[styles.input, { backgroundColor: 'transparent', paddingHorizontal: 0, paddingVertical: 0 }]}> 
              <TextInput
                style={[styles.textInput, { color: themed.textPrimary }]}
                value={newCatEmoji}
                onChangeText={setNewCatEmoji}
                placeholder="Emoji"
                maxLength={4}
                placeholderTextColor={themed.textSecondary}
              />
            </View>
            <View style={[styles.input, { backgroundColor: 'transparent', paddingHorizontal: 0, paddingVertical: 0 }]}> 
              <TextInput
                style={[styles.textInput, { color: themed.textPrimary }]}
                value={newCatName}
                onChangeText={setNewCatName}
                placeholder="Kategori adı"
                placeholderTextColor={themed.textSecondary}
              />
            </View>
          </View>
          <TouchableOpacity onPress={() => { if (!newCatName) return; onAddCategory({ name: newCatName, emoji: newCatEmoji || '📦' }); setNewCatName(''); }} style={[styles.switchBox, { width: 64, height: 40, alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontWeight: '700' }}>Ekle</Text>
          </TouchableOpacity>
        </View>
        <View style={{ gap: 8 }}>
          {categories.map((c) => (
            <View key={c.id} style={[styles.cardRow, { borderColor: themed.border }]}> 
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>{c.emoji || '📦'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{c.name}</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{c.id}</Text>
              </View>
              <TouchableOpacity onPress={() => onRemoveCategory(c.id)} style={[styles.switchBox, { width: 64, height: 36, alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ fontWeight: '700' }}>Sil</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Otomasyon</Text>
        
        {/* Otomasyon Kuralları */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🤖</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Otomasyon Kuralları</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{automationRules.length} aktif kural</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAddRule(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Ekle</Text>
          </TouchableOpacity>
        </View>

        {/* Bildirim Ayarları */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔔</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bildirim Ayarları</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Push bildirimlerini yönet</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowNotificationSettings(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Ayarla</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Hesaplar & Transferler</Text>
        
        {/* Hesap Yönetimi */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>💳</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Hesap Yönetimi</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{accounts.length} hesap</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAddAccount(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Ekle</Text>
          </TouchableOpacity>
        </View>

        {/* Transfer İşlemi */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔄</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Para Transferi</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Hesaplar arası transfer</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowTransfer(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Transfer</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Banka Entegrasyonu</Text>
        
        {/* Banka Dosyası İçe Aktarma */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🏦</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Dosya İçe Aktarma</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>CSV/OFX dosyalarını işle</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowBankImport(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>İçe Aktar</Text>
          </TouchableOpacity>
        </View>

        {/* Banka Kuralları */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>⚙️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Otomatik Kurallar</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{bankRules.length} kural aktif</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowBankRules(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Kurallar</Text>
          </TouchableOpacity>
        </View>

        {/* İçe Aktarma Geçmişi */}
        {bankImports.length > 0 && (
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>📊</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>İçe Aktarma Geçmişi</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {bankImports.length} dosya işlendi
              </Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Güvenlik</Text>
        
        {/* Biyometrik Kimlik Doğrulama */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔐</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Biyometrik Kimlik Doğrulama</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              <Text>{securitySettings.biometricEnabled ? 'Aktif' : 'Pasif'}</Text>
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (securitySettings.biometricEnabled) {
                onUpdateSecuritySettings({ ...securitySettings, biometricEnabled: false });
              } else {
                onAuthenticateWithBiometric().then(success => {
                  if (success) {
                    onUpdateSecuritySettings({ ...securitySettings, biometricEnabled: true });
                  }
                });
              }
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: securitySettings.biometricEnabled ? themed.primary : themed.border,
            }}
          >
            <Text style={{ color: securitySettings.biometricEnabled ? '#000' : themed.textPrimary, fontWeight: '700' }}>
              {securitySettings.biometricEnabled ? 'Kapat' : 'Aktif Et'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* PIN Kodu */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔢</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>PIN Kodu</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              <Text>{securitySettings.pinEnabled ? 'Aktif' : 'Pasif'}</Text>
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (securitySettings.pinEnabled) {
                onUpdateSecuritySettings({ ...securitySettings, pinEnabled: false });
              } else {
                setShowPinSetup(true);
              }
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: securitySettings.pinEnabled ? themed.primary : themed.border,
            }}
          >
            <Text style={{ color: securitySettings.pinEnabled ? '#000' : themed.textPrimary, fontWeight: '700' }}>
              {securitySettings.pinEnabled ? 'Kapat' : 'Ayarla'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Gizli Mod */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>👁️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gizli Mod</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Tutarları gizle
            </Text>
          </View>
          <TouchableOpacity
            onPress={onToggleHiddenMode}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: securitySettings.hiddenModeEnabled ? themed.primary : themed.border,
            }}
          >
            <Text style={{ color: securitySettings.hiddenModeEnabled ? '#000' : themed.textPrimary, fontWeight: '700' }}>
              {securitySettings.hiddenModeEnabled ? 'Açık' : 'Kapalı'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Otomatik Kilit */}
        <View style={[styles.cardRow, { borderColor: themed.border }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>⏰</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Otomatik Kilit</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              {securitySettings.autoLockMinutes} dakika
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Sesli Komutlar</Text>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🎤</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Sesli Komut Testi</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Sesli komutları test et</Text>
          </View>
          <TouchableOpacity
            onPress={async () => {
              try {
                await Speech.speak('Sesli komut sistemi aktif. Test harcaması ekleniyor.');
                // Test harcaması ekle
                const testTransaction = await VoiceCommandHandler.addExpenseByVoice('50', 'Test', 'Sesli komut testi');
                if (testTransaction) {
                  Alert.alert('Başarılı', 'Test harcaması eklendi!');
                }
              } catch (error) {
                Alert.alert('Hata', 'Sesli komut testi başarısız.');
              }
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Test Et</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>📱</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Siri Shortcuts</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>iOS için Siri entegrasyonu</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              VoiceCommandHandler.setupSiriShortcuts();
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: 'transparent',
            }}
          >
            <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>Kur</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🤖</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Google Assistant</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Android için Google entegrasyonu</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              VoiceCommandHandler.setupGoogleActions();
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: 'transparent',
            }}
          >
            <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>Kur</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔗</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Deep Link Test</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Manuel deep link testi</Text>
          </View>
          <TouchableOpacity
            onPress={async () => {
              try {
                const testUrl = 'budgetapp://add-expense?amount=75&category=Test&note=Deep link testi';
                const result = await VoiceCommandHandler.addExpenseByDeepLink(testUrl);
                if (result) {
                  Alert.alert('Başarılı', 'Deep link testi başarılı!');
                } else {
                  Alert.alert('Hata', 'Deep link testi başarısız.');
                }
              } catch (error) {
                Alert.alert('Hata', 'Deep link testi başarısız.');
              }
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: 'transparent',
            }}
          >
            <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>Test</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Test ve Kalite</Text>
        
        {/* Performans İzleme */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>📊</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Performans İzleme</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Hata: {performanceMetrics.errorCount} | Crash: {performanceMetrics.crashCount}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onGeneratePerformanceReport}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Rapor</Text>
          </TouchableOpacity>
        </View>

        {/* Performans Testi */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>⚡</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Performans Testi</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Uygulama performansını test et
            </Text>
          </View>
          <TouchableOpacity
            onPress={onRunPerformanceTest}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Test Et</Text>
          </TouchableOpacity>
        </View>

        {/* Hata İzleme */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🐛</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Hata İzleme</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Sentry ile hata takibi aktif
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              // Test hatası oluştur
              try {
                throw new Error('Test hatası - Sentry testi');
              } catch (error) {
                onTrackError(error, { component: 'SettingsScreen', action: 'test_error' });
              }
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: '#ef4444',
            }}
          >
            <Text style={{ color: 'white', fontWeight: '700' }}>Test Hata</Text>
          </TouchableOpacity>
        </View>

        {/* E2E Test */}
        <View style={[styles.cardRow, { borderColor: themed.border }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🧪</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>E2E Test</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              End-to-end test senaryoları
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              Alert.alert('E2E Test', 'E2E testler geliştirme ortamında çalıştırılır');
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: themed.primary,
            }}
          >
            <Text style={{ color: '#000', fontWeight: '700' }}>Çalıştır</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Bulut Senkronizasyonu</Text>
        {!isLoggedIn ? (
          <>
            <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>☁️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bulut Girişi</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Mevcut hesabınızla giriş yapın</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  Alert.prompt(
                    'E-posta',
                    'E-posta adresinizi girin:',
                    [
                      { text: 'İptal', style: 'cancel' },
                      {
                        text: 'Devam',
                        onPress: (email) => {
                          Alert.prompt(
                            'Şifre',
                            'Şifrenizi girin:',
                            [
                              { text: 'İptal', style: 'cancel' },
                              {
                                text: 'Giriş',
                                onPress: (password) => {
                                  if (email && password) {
                                    onCloudLogin(email, password);
                                  }
                                }
                              }
                            ],
                            'secure-text'
                          );
                        }
                      }
                    ],
                    'email-address'
                  );
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border,
                  backgroundColor: themed.primary,
                }}
              >
                <Text style={{ color: '#000', fontWeight: '700' }}>Giriş</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>📝</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Hesap Oluştur</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Yeni hesap oluşturun</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  Alert.prompt(
                    'E-posta',
                    'E-posta adresinizi girin:',
                    [
                      { text: 'İptal', style: 'cancel' },
                      {
                        text: 'Devam',
                        onPress: (email) => {
                          Alert.prompt(
                            'Şifre',
                            'Şifrenizi girin (en az 6 karakter):',
                            [
                              { text: 'İptal', style: 'cancel' },
                              {
                                text: 'Kayıt',
                                onPress: (password) => {
                                  if (email && password && password.length >= 6) {
                                    onCloudSignup(email, password);
                                  } else {
                                    Alert.alert('Hata', 'Şifre en az 6 karakter olmalı.');
                                  }
                                }
                              }
                            ],
                            'secure-text'
                          );
                        }
                      }
                    ],
                    'email-address'
                  );
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border,
                  backgroundColor: 'transparent',
                }}
              >
                <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>Kayıt</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>👤</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Giriş Yapılmış</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{userEmail}</Text>
              </View>
              <TouchableOpacity
                onPress={onCloudLogout}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border,
                  backgroundColor: 'transparent',
                }}
              >
                <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>Çıkış</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>⬆️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Buluta Yükle</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Verileri buluta senkronize et</Text>
              </View>
              <TouchableOpacity
                onPress={onSyncToCloud}
                disabled={isSyncing}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border,
                  backgroundColor: isSyncing ? themed.border : themed.primary,
                }}
              >
                <Text style={{ color: isSyncing ? themed.textSecondary : '#000', fontWeight: '700' }}>
                  {isSyncing ? 'Yükleniyor...' : 'Yükle'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>⬇️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Buluttan İndir</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Verileri buluttan senkronize et</Text>
              </View>
              <TouchableOpacity
                onPress={onSyncFromCloud}
                disabled={isSyncing}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border,
                  backgroundColor: isSyncing ? themed.border : 'transparent',
                }}
              >
                <Text style={{ color: isSyncing ? themed.textSecondary : themed.textPrimary, fontWeight: '700' }}>
                  {isSyncing ? 'İndiriliyor...' : 'İndir'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Paylaşımlı Bütçeler</Text>
        {!isLoggedIn ? (
          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>👥</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Giriş Gerekli</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Paylaşımlı bütçeler için bulut girişi yapın</Text>
            </View>
          </View>
        ) : (
          <>
            <TouchableOpacity
              onPress={() => {
                Alert.prompt(
                  'Paylaşımlı Bütçe Oluştur',
                  'Bütçe adını girin:',
                  [
                    { text: 'İptal', style: 'cancel' },
                    {
                      text: 'Devam',
                      onPress: (budgetName) => {
                        if (budgetName) {
                          Alert.prompt(
                            'Üye E-posta Adresleri',
                            'Paylaşmak istediğiniz kişilerin e-posta adreslerini virgülle ayırarak girin:',
                            [
                              { text: 'İptal', style: 'cancel' },
                              {
                                text: 'Oluştur',
                                onPress: (emails) => {
                                  if (emails) {
                                    const emailList = emails.split(',').map(email => email.trim()).filter(Boolean);
                                    if (emailList.length > 0) {
                                      // İlk bütçeyi seç (gerçek uygulamada bütçe seçici olacak)
                                      const budgetId = budgets[0]?.id || 'default';
                                      onCreateSharedBudget(budgetId, budgetName, emailList);
                                    }
                                  }
                                }
                              }
                            ]
                          );
                        }
                      }
                    }
                  ]
                );
              }}
              style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}
            >
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>➕</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Paylaşımlı Bütçe Oluştur</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Yeni paylaşımlı bütçe oluştur</Text>
              </View>
            </TouchableOpacity>

            {sharedBudgets.length > 0 && (
              <>
                <Text style={[styles.sectionSubtitle, { color: themed.textSecondary, marginTop: 16, marginBottom: 8 }]}>Paylaşımlı Bütçelerim</Text>
                {sharedBudgets.map((sharedBudget) => (
                  <View key={sharedBudget.id} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
                    <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                      <Text style={styles.iconText}>👥</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{sharedBudget.name}</Text>
                      <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                        {sharedBudget.members.length} üye • {sharedBudget.ownerEmail === userEmail ? 'Sahip' : 'Üye'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => onDeleteSharedBudget(sharedBudget.id)}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: 'rgba(255,0,0,0.1)',
                      }}
                    >
                      <Text style={{ color: '#ff0000', fontSize: 12, fontWeight: '700' }}>Sil</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}

            {budgetInvites.filter(inv => inv.inviteeEmail === userEmail && inv.status === 'pending').length > 0 && (
              <>
                <Text style={[styles.sectionSubtitle, { color: themed.textSecondary, marginTop: 16, marginBottom: 8 }]}>Bekleyen Davetler</Text>
                {budgetInvites
                  .filter(inv => inv.inviteeEmail === userEmail && inv.status === 'pending')
                  .map((invite) => (
                    <View key={invite.id} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
                      <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                        <Text style={styles.iconText}>📨</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{invite.budgetName}</Text>
                        <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                          {invite.inviterEmail} tarafından davet edildiniz
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          onPress={() => onAcceptBudgetInvite(invite.id)}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                            backgroundColor: themed.primary,
                          }}
                        >
                          <Text style={{ color: '#000', fontSize: 12, fontWeight: '700' }}>Kabul</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => onDeclineBudgetInvite(invite.id)}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                            backgroundColor: 'rgba(255,0,0,0.1)',
                          }}
                        >
                          <Text style={{ color: '#ff0000', fontSize: 12, fontWeight: '700' }}>Reddet</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
              </>
            )}
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Güvenlik</Text>
        
        {/* Biyometrik Kimlik Doğrulama */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔐</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Biyometrik Kimlik Doğrulama</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              <Text>{securitySettings.biometricEnabled ? 'Aktif' : 'Pasif'}</Text>
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (securitySettings.biometricEnabled) {
                onUpdateSecuritySettings({ ...securitySettings, biometricEnabled: false });
              } else {
                onAuthenticateWithBiometric().then(success => {
                  if (success) {
                    onUpdateSecuritySettings({ ...securitySettings, biometricEnabled: true });
                  }
                });
              }
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: securitySettings.biometricEnabled ? themed.primary : themed.border,
            }}
          >
            <Text style={{ color: securitySettings.biometricEnabled ? '#000' : themed.textPrimary, fontWeight: '700' }}>
              {securitySettings.biometricEnabled ? 'Kapat' : 'Aktif Et'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* PIN Kodu */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔢</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>PIN Kodu</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              <Text>{securitySettings.pinEnabled ? 'Aktif' : 'Pasif'}</Text>
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (securitySettings.pinEnabled) {
                onUpdateSecuritySettings({ ...securitySettings, pinEnabled: false });
              } else {
                setShowPinSetup(true);
              }
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: securitySettings.pinEnabled ? themed.primary : themed.border,
            }}
          >
            <Text style={{ color: securitySettings.pinEnabled ? '#000' : themed.textPrimary, fontWeight: '700' }}>
              {securitySettings.pinEnabled ? 'Kapat' : 'Ayarla'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Gizli Mod */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>👁️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gizli Mod</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Tutarları gizle
            </Text>
          </View>
          <TouchableOpacity
            onPress={onToggleHiddenMode}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: securitySettings.hiddenModeEnabled ? themed.primary : themed.border,
            }}
          >
            <Text style={{ color: securitySettings.hiddenModeEnabled ? '#000' : themed.textPrimary, fontWeight: '700' }}>
              {securitySettings.hiddenModeEnabled ? 'Açık' : 'Kapalı'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Otomatik Kilit */}
        <View style={[styles.cardRow, { borderColor: themed.border }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>⏰</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Otomatik Kilit</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              {securitySettings.autoLockMinutes} dakika
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Sesli Komutlar</Text>
        <TouchableOpacity
          onPress={onTestVoiceCommand}
          style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}
        >
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🎤</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Sesli Komut Testi</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Sesli komutları test et</Text>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => {
            Alert.alert(
              'Siri Shortcuts Kurulumu',
              'iOS Ayarlar > Siri & Arama > Kısayollar > Bütçe Uygulaması\'ndan "Gider Ekle" kısayolunu ekleyebilirsiniz.\n\nÖrnek: "Hey Siri, 50 lira yemek harcaması ekle"',
              [{ text: 'Tamam' }]
            );
          }}
          style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}
        >
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🍎</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Siri Shortcuts Kurulum</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>iOS için Siri entegrasyonu</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            Alert.alert(
              'Google Assistant Kurulumu',
              'Android cihazında Google Assistant ile şu komutları kullanabilirsiniz:\n\n• "Bütçe uygulamasında 50 lira yemek harcaması ekle"\n• "Gider ekle: 100 TL market"\n• "Harcama kaydet: 25 TL kahve"',
              [{ text: 'Tamam' }]
            );
          }}
          style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}
        >
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🤖</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Google Assistant Kurulum</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Android için Google Assistant entegrasyonu</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            Alert.alert(
              'Deep Link Test',
              'Test URL: budgetapp://add-expense?amount=100&category=Yemek&note=Test harcaması\n\nBu URL\'yi tarayıcıda açarak deep link testi yapabilirsiniz.',
              [{ text: 'Tamam' }]
            );
          }}
          style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}
        >
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🔗</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Deep Link Test</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Deep link entegrasyonunu test et</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Yedekleme</Text>
        <TouchableOpacity onPress={onExportJSON} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>📤</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>JSON Yedek Dışa Aktar</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Tüm verileri JSON olarak kaydet</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={onImportJSON} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>📥</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>JSON Yedek İçe Aktar</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>JSON dosyasından veri yükle</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Diğer</Text>
        <TouchableOpacity onPress={onShowOnboarding} style={[styles.cardRow, { borderColor: themed.border }]}> 
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>👋</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Onboarding'i yeniden göster</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Karşılama ekranına geri dön</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={onResetData} style={[styles.cardRow, { borderColor: themed.border, marginTop: 8 }]}> 
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>🗑️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Verileri sıfırla</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Bütçeler ve hedefleri sıfırla</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Otomasyon kuralı ekleme formu */}
      {showAddRule && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Yeni Otomasyon Kuralı</Text>
          
          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Kural Adı</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={ruleName} 
                onChangeText={setRuleName} 
                placeholder="Örn: Kahve harcamalarını kategorize et" 
                placeholderTextColor={themed.textSecondary} 
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tetikleyici</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              {['transaction_added'].map((v) => (
                <TouchableOpacity 
                  key={v} 
                  onPress={() => setRuleTriggerType(v)} 
                  style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 10, 
                    borderRadius: 12, 
                    borderWidth: 1, 
                    marginRight: 8, 
                    borderColor: themed.border, 
                    backgroundColor: ruleTriggerType === v ? themed.primary : 'transparent' 
                  }}
                >
                  <Text style={{ color: ruleTriggerType === v ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                    {v === 'transaction_added' ? 'İşlem Eklendiğinde' : v}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Koşul (Anahtar Kelime)</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={ruleCondition} 
                onChangeText={setRuleCondition} 
                placeholder="Örn: kahve" 
                placeholderTextColor={themed.textSecondary} 
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Eylem</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              {['categorize', 'alert'].map((v) => (
                <TouchableOpacity 
                  key={v} 
                  onPress={() => setRuleActionType(v)} 
                  style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 10, 
                    borderRadius: 12, 
                    borderWidth: 1, 
                    marginRight: 8, 
                    borderColor: themed.border, 
                    backgroundColor: ruleActionType === v ? themed.primary : 'transparent' 
                  }}
                >
                  <Text style={{ color: ruleActionType === v ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                    {v === 'categorize' ? 'Kategorize Et' : v === 'alert' ? 'Uyarı Ver' : v}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>
              {ruleActionType === 'categorize' ? 'Hedef Kategori' : 'Uyarı Mesajı'}
            </Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={ruleActionParams} 
                onChangeText={setRuleActionParams} 
                placeholder={ruleActionType === 'categorize' ? "Örn: Yemek" : "Örn: Kahve harcaması tespit edildi"} 
                placeholderTextColor={themed.textSecondary} 
              />
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
            <TouchableOpacity 
              onPress={() => {
                setShowAddRule(false);
                setRuleName('');
                setRuleCondition('');
                setRuleActionParams('');
              }}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: themed.border }]}
            >
              <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>İptal</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => {
                if (!ruleName || !ruleCondition || !ruleActionParams) {
                  Alert.alert('Eksik bilgi', 'Lütfen tüm alanları doldurun');
                  return;
                }
                
                const rule = {
                  name: ruleName,
                  enabled: true,
                  trigger: {
                    type: ruleTriggerType,
                    condition: { keyword: ruleCondition }
                  },
                  action: {
                    type: ruleActionType,
                    params: ruleActionType === 'categorize' 
                      ? { category: ruleActionParams }
                      : { message: ruleActionParams }
                  }
                };
                
                onAddAutomationRule(rule);
                setShowAddRule(false);
                setRuleName('');
                setRuleCondition('');
                setRuleActionParams('');
                Alert.alert('Başarılı', 'Otomasyon kuralı eklendi');
              }}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: themed.primary }]}
            >
              <Text style={styles.primaryBtnText}>Kaydet</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Bildirim ayarları formu */}
      {showNotificationSettings && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Bildirim Ayarları</Text>
          
          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>💰</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bütçe Uyarıları</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Bütçe limitine yaklaştığında bildir</Text>
            </View>
            <TouchableOpacity
              onPress={() => onUpdateNotificationSettings({
                ...notificationSettings,
                budgetAlerts: !notificationSettings.budgetAlerts
              })}
              style={{
                width: 50,
                height: 28,
                borderRadius: 14,
                backgroundColor: notificationSettings.budgetAlerts ? themed.primary : themed.border,
                justifyContent: 'center',
                alignItems: notificationSettings.budgetAlerts ? 'flex-end' : 'flex-start',
                paddingHorizontal: 2
              }}
            >
              <View style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: '#fff'
              }} />
            </TouchableOpacity>
          </View>

          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>🚨</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Büyük Harcama Uyarıları</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Belirlenen eşiği aşan harcamalar için bildir</Text>
            </View>
            <TouchableOpacity
              onPress={() => onUpdateNotificationSettings({
                ...notificationSettings,
                largeExpenseAlerts: !notificationSettings.largeExpenseAlerts
              })}
              style={{
                width: 50,
                height: 28,
                borderRadius: 14,
                backgroundColor: notificationSettings.largeExpenseAlerts ? themed.primary : themed.border,
                justifyContent: 'center',
                alignItems: notificationSettings.largeExpenseAlerts ? 'flex-end' : 'flex-start',
                paddingHorizontal: 2
              }}
            >
              <View style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: '#fff'
              }} />
            </TouchableOpacity>
          </View>

          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>🔄</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Abonelik Hatırlatmaları</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Abonelik yenileme zamanında bildir</Text>
            </View>
            <TouchableOpacity
              onPress={() => onUpdateNotificationSettings({
                ...notificationSettings,
                subscriptionReminders: !notificationSettings.subscriptionReminders
              })}
              style={{
                width: 50,
                height: 28,
                borderRadius: 14,
                backgroundColor: notificationSettings.subscriptionReminders ? themed.primary : themed.border,
                justifyContent: 'center',
                alignItems: notificationSettings.subscriptionReminders ? 'flex-end' : 'flex-start',
                paddingHorizontal: 2
              }}
            >
              <View style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: '#fff'
              }} />
            </TouchableOpacity>
          </View>

          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>📊</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Haftalık Raporlar</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Haftalık harcama özetleri al</Text>
            </View>
            <TouchableOpacity
              onPress={() => onUpdateNotificationSettings({
                ...notificationSettings,
                weeklyReports: !notificationSettings.weeklyReports
              })}
              style={{
                width: 50,
                height: 28,
                borderRadius: 14,
                backgroundColor: notificationSettings.weeklyReports ? themed.primary : themed.border,
                justifyContent: 'center',
                alignItems: notificationSettings.weeklyReports ? 'flex-end' : 'flex-start',
                paddingHorizontal: 2
              }}
            >
              <View style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: '#fff'
              }} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            onPress={() => setShowNotificationSettings(false)}
            style={[styles.primaryBtn, { backgroundColor: themed.primary, marginTop: 16 }]}
          >
            <Text style={styles.primaryBtnText}>Tamam</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Hesap ekleme formu */}
      {showAddAccount && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Yeni Hesap Ekle</Text>
          
          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Hesap Adı</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={accountName} 
                onChangeText={setAccountName} 
                placeholder="Örn: Ana Banka Hesabım" 
                placeholderTextColor={themed.textSecondary} 
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Hesap Türü</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              {[
                { value: 'cash', label: '💵 Nakit', icon: '💵' },
                { value: 'bank', label: '🏦 Banka', icon: '🏦' },
                { value: 'card', label: '💳 Kart', icon: '💳' },
                { value: 'wallet', label: '👛 Cüzdan', icon: '👛' }
              ].map((type) => (
                <TouchableOpacity 
                  key={type.value} 
                  onPress={() => setAccountType(type.value)} 
                  style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 10, 
                    borderRadius: 12, 
                    borderWidth: 1, 
                    marginRight: 8, 
                    borderColor: themed.border, 
                    backgroundColor: accountType === type.value ? themed.primary : 'transparent' 
                  }}
                >
                  <Text style={{ color: accountType === type.value ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Başlangıç Bakiyesi (₺)</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={initialBalance} 
                onChangeText={setInitialBalance} 
                placeholder="0" 
                placeholderTextColor={themed.textSecondary} 
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
            <TouchableOpacity 
              onPress={() => {
                setShowAddAccount(false);
                setAccountName('');
                setInitialBalance('');
                setAccountType('bank');
              }}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: themed.border }]}
            >
              <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>İptal</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => {
                if (!accountName) {
                  Alert.alert('Eksik bilgi', 'Hesap adı gerekli');
                  return;
                }
                
                onAddAccount({
                  name: accountName,
                  type: accountType,
                  initialBalance: parseFloat(initialBalance) || 0
                });
                
                setShowAddAccount(false);
                setAccountName('');
                setInitialBalance('');
                setAccountType('bank');
                Alert.alert('Başarılı', 'Hesap eklendi');
              }}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: themed.primary }]}
            >
              <Text style={styles.primaryBtnText}>Kaydet</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Transfer formu */}
      {showTransfer && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Para Transferi</Text>
          
          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Gönderen Hesap</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              {accounts.map((account) => (
                <TouchableOpacity 
                  key={account.id} 
                  onPress={() => setTransferFromAccount(account.id)} 
                  style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 10, 
                    borderRadius: 12, 
                    borderWidth: 1, 
                    marginRight: 8, 
                    borderColor: themed.border, 
                    backgroundColor: transferFromAccount === account.id ? themed.primary : 'transparent' 
                  }}
                >
                  <Text style={{ color: transferFromAccount === account.id ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                    {account.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Alıcı Hesap</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              {accounts.filter(acc => acc.id !== transferFromAccount).map((account) => (
                <TouchableOpacity 
                  key={account.id} 
                  onPress={() => setTransferToAccount(account.id)} 
                  style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 10, 
                    borderRadius: 12, 
                    borderWidth: 1, 
                    marginRight: 8, 
                    borderColor: themed.border, 
                    backgroundColor: transferToAccount === account.id ? themed.primary : 'transparent' 
                  }}
                >
                  <Text style={{ color: transferToAccount === account.id ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                    {account.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Transfer Tutarı (₺)</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={transferAmount} 
                onChangeText={setTransferAmount} 
                placeholder="0" 
                placeholderTextColor={themed.textSecondary} 
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Transfer Ücreti (₺)</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={transferFee} 
                onChangeText={setTransferFee} 
                placeholder="0" 
                placeholderTextColor={themed.textSecondary} 
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Açıklama</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput 
                style={[styles.textInput, { color: themed.textPrimary }]} 
                value={transferDescription} 
                onChangeText={setTransferDescription} 
                placeholder="Transfer açıklaması (isteğe bağlı)" 
                placeholderTextColor={themed.textSecondary} 
              />
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
            <TouchableOpacity 
              onPress={() => {
                setShowTransfer(false);
                setTransferFromAccount('');
                setTransferToAccount('');
                setTransferAmount('');
                setTransferFee('');
                setTransferDescription('');
              }}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: themed.border }]}
            >
              <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>İptal</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => {
                if (!transferFromAccount || !transferToAccount || !transferAmount) {
                  Alert.alert('Eksik bilgi', 'Gönderen hesap, alıcı hesap ve tutar gerekli');
                  return;
                }
                
                const amount = parseFloat(transferAmount) || 0;
                const fee = parseFloat(transferFee) || 0;
                
                if (amount <= 0) {
                  Alert.alert('Hata', 'Transfer tutarı 0\'dan büyük olmalı');
                  return;
                }
                
                const result = onCreateTransfer({
                  fromAccountId: transferFromAccount,
                  toAccountId: transferToAccount,
                  amount,
                  fee,
                  description: transferDescription
                });
                
                if (result) {
                  setShowTransfer(false);
                  setTransferFromAccount('');
                  setTransferToAccount('');
                  setTransferAmount('');
                  setTransferFee('');
                  setTransferDescription('');
                  Alert.alert('Başarılı', 'Transfer tamamlandı');
                } else {
                  Alert.alert('Hata', 'Transfer yapılamadı');
                }
              }}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: themed.primary }]}
            >
              <Text style={styles.primaryBtnText}>Transfer Et</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Banka dosyası içe aktarma formu */}
      {showBankImport && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Banka Dosyası İçe Aktarma</Text>
          
          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>CSV Dosyası</Text>
            <Text style={[styles.inputLabel, { color: themed.textSecondary, fontSize: 12, marginTop: 4 }]}>
              Desteklenen formatlar: CSV, OFX
            </Text>
            <TouchableOpacity
              onPress={async () => {
                try {
                  const result = await DocumentPicker.getDocumentAsync({
                    type: ['text/csv', 'application/vnd.ms-excel'],
                    copyToCacheDirectory: true
                  });
                  
                  if (!result.canceled && result.assets?.[0]) {
                    const fileContent = await FileSystem.readAsStringAsync(result.assets[0].uri);
                    const fileName = result.assets[0].name;
                    
                    const processedTransactions = await onProcessBankFile(fileContent, fileName);
                    const importedCount = await onImportBankTransactions(processedTransactions);
                    
                    Alert.alert(
                      'Başarılı', 
                      `${importedCount} işlem başarıyla içe aktarıldı`,
                      [{ text: 'Tamam', onPress: () => setShowBankImport(false) }]
                    );
                  }
                } catch (error) {
                  Alert.alert('Hata', 'Dosya işlenirken hata oluştu');
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: themed.primary, marginTop: 8 }]}
            >
              <Text style={styles.primaryBtnText}>Dosya Seç</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Örnek CSV Formatı</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)' }]}>
              <Text style={[styles.textInput, { color: themed.textSecondary, fontSize: 12 }]}>
                tarih,açıklama,tutar{'\n'}
                2024-01-15,Market alışverişi,-150.50{'\n'}
                2024-01-16,Maaş,+5000.00
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => setShowBankImport(false)}
            style={[styles.secondaryBtn, { borderColor: themed.border }]}
          >
            <Text style={[styles.secondaryBtnText, { color: themed.textPrimary }]}>İptal</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Banka kuralları formu */}
      {showBankRules && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Banka Kuralları</Text>
          
          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Kural Adı</Text>
            <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
              <TextInput
                style={[styles.textInput, { color: themed.textPrimary }]}
                value={bankRuleName}
                onChangeText={setBankRuleName}
                placeholder="Örn: Market Kategorisi"
                placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Koşullar</Text>
            <Text style={[styles.inputLabel, { color: themed.textSecondary, fontSize: 12, marginTop: 4 }]}>
              Açıklama alanında "market" içeren işlemler
            </Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Aksiyonlar</Text>
            <Text style={[styles.inputLabel, { color: themed.textSecondary, fontSize: 12, marginTop: 4 }]}>
              Kategoriyi "Alışveriş" olarak ayarla
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              if (bankRuleName.trim()) {
                const newRule = {
                  name: bankRuleName,
                  enabled: true,
                  conditions: [
                    { field: 'açıklama', operator: 'contains', value: 'market' }
                  ],
                  actions: [
                    { type: 'setCategory', params: { category: 'Alışveriş' } }
                  ]
                };
                onAddBankRule(newRule);
                setBankRuleName('');
                Alert.alert('Başarılı', 'Kural eklendi');
              }
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
          >
            <Text style={styles.primaryBtnText}>Kural Ekle</Text>
          </TouchableOpacity>

          {/* Mevcut kurallar */}
          {bankRules.length > 0 && (
            <View style={styles.formGroup}>
              <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Mevcut Kurallar</Text>
              {bankRules.map((rule) => (
                <View key={rule.id} style={[styles.cardRow, { borderColor: themed.border, marginTop: 8 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{rule.name}</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                      {rule.enabled ? 'Aktif' : 'Pasif'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => onDeleteBankRule(rule.id)}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 8,
                      backgroundColor: '#ef4444',
                    }}
                  >
                    <Text style={{ color: 'white', fontSize: 12 }}>Sil</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            onPress={() => setShowBankRules(false)}
            style={[styles.secondaryBtn, { borderColor: themed.border }]}
          >
            <Text style={[styles.secondaryBtnText, { color: themed.textPrimary }]}>Kapat</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Aktif hesaplar listesi */}
      {accounts.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Hesaplarım</Text>
          {accounts.map((account) => {
            const accountIcon = {
              cash: '💵',
              bank: '🏦', 
              card: '💳',
              wallet: '👛'
            }[account.type] || '💰';
            
            return (
              <View key={account.id} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
                <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                  <Text style={styles.iconText}>{accountIcon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{account.name}</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                    Bakiye: {formatAmount(account.balance)} {account.currency}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    Alert.alert('Hesabı Sil', 'Bu hesabı silmek istediğinizden emin misiniz?', [
                      { text: 'İptal', style: 'cancel' },
                      { text: 'Sil', style: 'destructive', onPress: () => onDeleteAccount(account.id) }
                    ]);
                  }}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8,
                    backgroundColor: '#ef4444'
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Sil</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      {/* Aktif otomasyon kuralları listesi */}
      {automationRules.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Aktif Kurallar</Text>
          {automationRules.map((rule) => (
            <View key={rule.id} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                <Text style={styles.iconText}>{rule.enabled ? '✅' : '❌'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{rule.name}</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                  {rule.trigger.condition.keyword} → {rule.action.type === 'categorize' ? rule.action.params.category : 'Uyarı'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => onUpdateAutomationRule(rule.id, { enabled: !rule.enabled })}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                  backgroundColor: rule.enabled ? themed.border : themed.primary,
                  marginRight: 8
                }}
              >
                <Text style={{ color: rule.enabled ? themed.textPrimary : '#000', fontSize: 12, fontWeight: '600' }}>
                  {rule.enabled ? 'Durdur' : 'Başlat'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  Alert.alert('Kuralı Sil', 'Bu kuralı silmek istediğinizden emin misiniz?', [
                    { text: 'İptal', style: 'cancel' },
                    { text: 'Sil', style: 'destructive', onPress: () => onDeleteAutomationRule(rule.id) }
                  ]);
                }}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                  backgroundColor: '#ef4444'
                }}
              >
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Sil</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
function WelcomeOnboardingScreen({ themed, isDark, onContinue, onSignIn }) {
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleGmailLogin = () => {
    // Gmail ile giriş simülasyonu
    Alert.alert('Gmail Girişi', 'Gmail ile giriş yapılıyor...', [
      { text: 'Tamam', onPress: () => onSignIn() }
    ]);
  };

  const handleEmailLogin = () => {
    if (!email || !password) {
      Alert.alert('Hata', 'E-posta ve şifre gerekli');
      return;
    }
    Alert.alert('Giriş Başarılı', `Hoş geldin ${email}!`, [
      { text: 'Tamam', onPress: () => onSignIn() }
    ]);
  };

  if (showLoginForm) {
    return (
      <View style={{ flex: 1, backgroundColor: themed.background }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 48 }}>
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: themed.textPrimary, marginBottom: 8 }}>Giriş Yap</Text>
            <Text style={{ fontSize: 16, color: themed.textSecondary, textAlign: 'center' }}>
              Bütçe uygulamasına hoş geldin
            </Text>
          </View>

          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: themed.textPrimary, marginBottom: 8 }}>E-posta</Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: themed.border,
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                color: themed.textPrimary,
                backgroundColor: themed.cardBackground,
              }}
              placeholder="ornek@gmail.com"
              placeholderTextColor={themed.textSecondary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={{ marginBottom: 32 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: themed.textPrimary, marginBottom: 8 }}>Şifre</Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: themed.border,
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                color: themed.textPrimary,
                backgroundColor: themed.cardBackground,
              }}
              placeholder="••••••••"
              placeholderTextColor={themed.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            onPress={handleEmailLogin}
            style={{
              backgroundColor: themed.primary,
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Text style={{ color: '#000', fontSize: 16, fontWeight: '700' }}>Giriş Yap</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleGmailLogin}
            style={{
              borderWidth: 1,
              borderColor: themed.border,
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
              marginBottom: 16,
              flexDirection: 'row',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 20, marginRight: 8 }}>📧</Text>
            <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>Gmail ile Giriş</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowLoginForm(false)}
            style={{ alignItems: 'center', marginTop: 16 }}
          >
            <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Geri Dön</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 48 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 160, backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }} />
        <View style={{ marginTop: 12 }}>
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', left: 8, top: -16, padding: 8, borderRadius: 12, backgroundColor: themed.background, elevation: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                  <Text style={{ color: '#fff', fontSize: 12 }}>-</Text>
                </View>
                <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>$120</Text>
              </View>
            </View>

            <View style={{ padding: 16, borderRadius: 16, backgroundColor: themed.background, elevation: 4, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ color: COLORS.backgroundDark, fontSize: 18, fontWeight: '700' }}>+</Text>
              </View>
              <View>
                <Text style={{ color: isDark ? 'rgba(246,248,246,0.6)' : 'rgba(21,33,17,0.6)', fontSize: 13 }}>Gelir</Text>
                <Text style={{ color: themed.textPrimary, fontWeight: '800', fontSize: 18 }}>$2,500</Text>
              </View>
            </View>

            <View style={{ position: 'absolute', right: 8, top: 8, padding: 8, borderRadius: 12, backgroundColor: themed.background, elevation: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                  <Text style={{ color: '#fff', fontSize: 12 }}>-</Text>
                </View>
                <Text style={{ color: themed.textPrimary, fontWeight: '700' }}>$30</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 8, paddingVertical: 24, alignItems: 'center' }}>
          <Text style={{ color: themed.textPrimary, fontSize: 28, fontWeight: '800' }}>Paranı Yönet</Text>
          <Text style={{ marginTop: 8, color: isDark ? 'rgba(246,248,246,0.7)' : 'rgba(21,33,17,0.7)', textAlign: 'center' }}>
            Gelir ve giderlerini takip ederek finanslarını kontrol altına al.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <TouchableOpacity onPress={() => setShowLoginForm(true)} style={[styles.primaryBtn, { backgroundColor: COLORS.primary, height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 16, marginRight: 8 }}>✉️</Text>
            <Text style={styles.primaryBtnText}>E-posta ile Kayıt Ol</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleGmailLogin} style={[styles.primaryBtn, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 16, marginRight: 8 }}>📧</Text>
            <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>Gmail ile Devam Et</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onContinue} style={[styles.primaryBtn, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 16, marginRight: 8 }}>🍎</Text>
            <Text style={[styles.primaryBtnText, { color: themed.textPrimary }]}>Apple ile Devam Et</Text>
          </TouchableOpacity>
        </View>

        <View style={{ marginTop: 16, alignItems: 'center' }}>
          <TouchableOpacity onPress={() => setShowLoginForm(true)}>
            <Text style={{ color: COLORS.primary, fontWeight: '700' }}>Zaten hesabın var mı? Giriş Yap</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={{ paddingVertical: 16, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 24, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, marginRight: 6 }} />
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', marginRight: 6 }} />
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }} />
        </View>
      </View>
    </View>
  );
}

function AddTransactionScreen({ themed, isDark, onAdd, currency, rates, categories, largeExpenseThresholdTRY }) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [category, setCategory] = useState('');
  const [account, setAccount] = useState('');
  const [type, setType] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [repeat, setRepeat] = useState(false);
  const [txCurrency, setTxCurrency] = useState(currency || 'TL');
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // OCR ve fatura analizi state'leri
  const [showOCRScanner, setShowOCRScanner] = useState(false);
  const [ocrResults, setOcrResults] = useState(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);

  // Otomatik kategorileme 2.0: basit kural tabanlı öneri
  useEffect(() => {
    if (!description || category) return;
    const text = description.toLowerCase();
    const rules = [
      { keys: ['market','bim','a101','migros','carrefour','alışveriş'], name: 'Alışveriş' },
      { keys: ['yemek','restoran','cafe','kahve','lahmacun','döner','burger'], name: 'Yemek' },
      { keys: ['otobüs','metro','dolmuş','yol','taksi','yolculuk'], name: 'Ulaşım' },
      { keys: ['sinema','oyun','netflix','spotify','steam','eğlence'], name: 'Eğlence' },
      { keys: ['kira','aidat','fatura','elektrik','su','doğalgaz','internet'], name: 'Faturalar' },
    ];
    for (const r of rules) {
      if (r.keys.some(k => text.includes(k))) {
        const cat = categories.find(c => c.name === r.name);
        if (cat) setCategory(cat.name);
        break;
      }
    }
  }, [description]);

  // OCR ve fatura analizi fonksiyonları
  const processReceiptOCR = async (imageUri) => {
    setIsProcessingOCR(true);
    try {
      // Basit OCR simülasyonu - gerçek uygulamada Google Vision API veya benzeri kullanılır
      const mockOCRResults = {
        totalAmount: Math.floor(Math.random() * 500) + 50,
        date: new Date().toISOString().slice(0, 10),
        merchant: ['Migros', 'BIM', 'A101', 'Carrefour', 'Teknosa', 'MediaMarkt'][Math.floor(Math.random() * 6)],
        items: [
          { name: 'Ürün 1', price: Math.floor(Math.random() * 100) + 10 },
          { name: 'Ürün 2', price: Math.floor(Math.random() * 50) + 5 }
        ],
        vat: Math.floor(Math.random() * 20) + 5,
        confidence: Math.floor(Math.random() * 30) + 70
      };
      
      // Simüle edilmiş işleme süresi
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setOcrResults(mockOCRResults);
      
      // Otomatik form doldurma
      setAmount(mockOCRResults.totalAmount.toString());
      setDescription(`${mockOCRResults.merchant} alışverişi`);
      setDateStr(mockOCRResults.date);
      setType('Gider');
      
      // Kategori önerisi
      const merchantCategory = {
        'Migros': 'Alışveriş',
        'BIM': 'Alışveriş', 
        'A101': 'Alışveriş',
        'Carrefour': 'Alışveriş',
        'Teknosa': 'Teknoloji',
        'MediaMarkt': 'Teknoloji'
      };
      
      const suggestedCategory = merchantCategory[mockOCRResults.merchant] || 'Alışveriş';
      const categoryObj = categories.find(c => c.name === suggestedCategory);
      if (categoryObj) {
        setCategory(categoryObj.name);
      }
      
      Alert.alert(
        'OCR Tamamlandı', 
        `Toplam: ${mockOCRResults.totalAmount} TL\nTarih: ${mockOCRResults.date}\nGüven: %${mockOCRResults.confidence}`,
        [{ text: 'Tamam' }]
      );
      
    } catch (error) {
      console.error('OCR hatası:', error);
      Alert.alert('Hata', 'Fatura analizi başarısız oldu');
    } finally {
      setIsProcessingOCR(false);
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { Alert.alert('İzin gerekli', 'Galeriye erişim için izin verin.'); return; }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
      if (!res.canceled) {
        const asset = res.assets?.[0];
        if (asset?.uri) {
          setReceiptUrl(asset.uri);
          // OCR işlemini başlat
          await processReceiptOCR(asset.uri);
        }
      }
    } catch (e) {
      Alert.alert('Hata', 'Görsel seçilemedi');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await Camera.requestCameraPermissionsAsync();
      if (status !== 'granted') { Alert.alert('İzin gerekli', 'Kameraya erişim için izin verin.'); return; }
      
      const res = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (!res.canceled) {
        const asset = res.assets?.[0];
        if (asset?.uri) {
          setReceiptUrl(asset.uri);
          // OCR işlemini başlat
          await processReceiptOCR(asset.uri);
        }
      }
    } catch (e) {
      Alert.alert('Hata', 'Fotoğraf çekilemedi');
    }
  };

  const pillBase = {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  };

  const renderPill = (value, selectedValue, setter) => (
    <TouchableOpacity
      key={value}
      onPress={() => setter(value)}
      style={[pillBase, { borderColor: themed.border, backgroundColor: selectedValue === value ? themed.primary : 'transparent' }]}
    >
      <Text style={{ color: selectedValue === value ? '#000' : themed.textPrimary, fontWeight: '600' }}>{value}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tutar</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <Text style={[styles.inputPrefix, { color: 'rgba(21,33,17,0.7)' }]}>{txCurrency === 'TL' ? '₺' : txCurrency}</Text>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
            inputMode="decimal"
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Para Birimi</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {['TL','USD','EUR'].map((ccy) => (
            <TouchableOpacity
              key={ccy}
              onPress={() => setTxCurrency(ccy)}
              style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8, borderColor: themed.border, backgroundColor: txCurrency === ccy ? themed.primary : 'transparent' }}
            >
              <Text style={{ color: txCurrency === ccy ? '#000' : themed.textPrimary, fontWeight: '700' }}>{ccy}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Açıklama</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Örn: Market alışverişi"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
          />
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Fiş/Makbuz Ekleme</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary }]}
            value={receiptUrl}
            onChangeText={setReceiptUrl}
            placeholder="https://... veya fotoğraf çekin"
            placeholderTextColor={isDark ? 'rgba(246,248,246,0.5)' : 'rgba(21,33,17,0.5)'}
            inputMode="url"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <TouchableOpacity 
            onPress={pickImage} 
            disabled={isProcessingOCR}
            style={[styles.primaryBtn, { backgroundColor: isProcessingOCR ? themed.border : themed.primary, flex: 1 }]}
          >
            <Text style={styles.primaryBtnText}>
              {isProcessingOCR ? 'İşleniyor...' : 'Galeriden Seç'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={takePhoto} 
            disabled={isProcessingOCR}
            style={[styles.primaryBtn, { backgroundColor: isProcessingOCR ? themed.border : themed.primary, flex: 1 }]}
          >
            <Text style={styles.primaryBtnText}>
              {isProcessingOCR ? 'İşleniyor...' : 'Fotoğraf Çek'}
            </Text>
          </TouchableOpacity>
        </View>
        
        {/* OCR Sonuçları */}
        {ocrResults && (
          <View style={{ 
            backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)', 
            borderRadius: 12, 
            padding: 12, 
            marginTop: 12 
          }}>
            <Text style={{ color: themed.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 8 }}>
              OCR Analiz Sonuçları
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Toplam Tutar:</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 12, fontWeight: '600' }}>
                {ocrResults.totalAmount} TL
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Tarih:</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 12 }}>{ocrResults.date}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>İşyeri:</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 12 }}>{ocrResults.merchant}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>KDV:</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 12 }}>%{ocrResults.vat}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Güven:</Text>
              <Text style={{ color: themed.textPrimary, fontSize: 12 }}>%{ocrResults.confidence}</Text>
            </View>
            
            {/* Ürün Listesi */}
            {ocrResults.items && ocrResults.items.length > 0 && (
              <View style={{ marginTop: 8 }}>
                <Text style={{ color: themed.textSecondary, fontSize: 12, marginBottom: 4 }}>Ürünler:</Text>
                {ocrResults.items.map((item, index) => (
                  <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                    <Text style={{ color: themed.textPrimary, fontSize: 11 }}>{item.name}</Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 11 }}>{item.price} TL</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {categories.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => setCategory(c.name)}
              style={[pillBase, { borderColor: themed.border, backgroundColor: category === c.name ? themed.primary : 'transparent' }]}
            >
              <Text style={{ color: category === c.name ? '#000' : themed.textPrimary, fontWeight: '600' }}>{c.emoji} {c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Hesap</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {['Vadesiz', 'Birikim', 'Kredi Kartı'].map((v) => renderPill(v, account, setAccount))}
        </ScrollView>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tür</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {['Gider', 'Gelir'].map((v) => renderPill(v, type, setType))}
        </ScrollView>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tarih</Text>
        <TouchableOpacity onPress={() => setShowDatePicker(true)} style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <Text style={{ color: themed.textPrimary }}>
            {dateStr || 'Tarih seçiniz'}
          </Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={dateStr ? new Date(dateStr) : new Date()}
            mode="date"
            display="default"
            onChange={(e, d) => {
              setShowDatePicker(false);
              if (d) {
                const yyyy = d.getFullYear();
                const mm = String(d.getMonth()+1).padStart(2,'0');
                const dd = String(d.getDate()).padStart(2,'0');
                setDateStr(`${yyyy}-${mm}-${dd}`);
              }
            }}
          />
        )}
      </View>

      <View style={styles.switchRow}>
        <Text style={{ color: themed.textPrimary, fontSize: 16 }}>Tekrar Et</Text>
        <TouchableOpacity
          onPress={() => setRepeat((r) => !r)}
          style={[styles.switchBox, { backgroundColor: repeat ? themed.primary : isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}
        >
          <View style={[styles.switchDot, { transform: [{ translateX: repeat ? 20 : 0 }] }]} />
        </TouchableOpacity>
      </View>

      <View style={{ height: 16 }} />
      <TouchableOpacity
        style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
        onPress={() => {
          if (!amount || !type) {
            Alert.alert('Eksik bilgi', 'Lütfen tutar ve tür seçiniz.');
            return;
          }
          // Save transaction in TRY base; convert if needed
          try {
            const value = Number(amount);
            const amountTRY = txCurrency === 'TL' ? value : value * (rates?.[txCurrency] || 1);
            const tx = {
              id: String(Date.now()),
              amountTRY,
              description,
              receiptUrl,
              category,
              account,
              type,
              date: dateStr || new Date().toISOString().slice(0, 10),
              currency: txCurrency,
            };
            onAdd && onAdd(tx);
            
            // Büyük harcama uyarısı
            if (type === 'Gider' && amountTRY >= largeExpenseThresholdTRY) {
              Alert.alert(
                '🚨 Büyük Harcama Uyarısı', 
                `${formatAmount(amountTRY, 'TL')} tutarında büyük bir harcama yaptınız. Bu tutar belirlediğiniz eşiğin (${formatAmount(largeExpenseThresholdTRY, 'TL')}) üzerinde.`,
                [{ text: 'Tamam', style: 'default' }]
              );
            } else {
              Alert.alert('Kaydedildi', 'İşlem başarıyla kaydedildi.');
            }
            
            // Otomasyon kurallarını çalıştır
            // executeAutomationRules('transaction_added', tx);
            setAmount('');
            setDescription('');
            setCategory('');
            setAccount('');
            setType('');
            setDateStr('');
          } catch (e) {
            Alert.alert('Hata', 'İşlem kaydedilemedi');
          }
        }}
      >
        <Text style={styles.primaryBtnText}>Kaydet</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function RecurringSection({ themed, isDark, categories }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('Gider');
  const [every, setEvery] = useState('Aylık');
  const [categoryId, setCategoryId] = useState('food');
  const [nextDate, setNextDate] = useState(new Date().toISOString().slice(0,10));

  // access app-level setters via global state is not trivial here; we provide event commands
  // user will use Settings in future; for now write into AsyncStorage directly
  const saveRecurring = async () => {
    try {
      const rec = await AsyncStorage.getItem('data.recurrings');
      const list = rec ? JSON.parse(rec) : [];
      list.push({ id: String(Date.now()), title, amountTRY: Number(amount), type, categoryId, every, nextDate, account: '' });
      await AsyncStorage.setItem('data.recurrings', JSON.stringify(list));
      Alert.alert('Kaydedildi', 'Tekrarlayan işlem eklendi. Uygulamayı yeniden açtığınızda uygulanır.');
      setTitle(''); setAmount('');
    } catch (e) {
      Alert.alert('Hata', 'Tekrarlayan işlem kaydedilemedi');
    }
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Tekrarlayan İşlem</Text>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Başlık</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput style={[styles.textInput, { color: themed.textPrimary }]} value={title} onChangeText={setTitle} placeholder="Örn: İnternet" placeholderTextColor={themed.textSecondary} />
        </View>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tutar (₺)</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput style={[styles.textInput, { color: themed.textPrimary }]} value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0" placeholderTextColor={themed.textSecondary} />
        </View>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Tür</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {['Gider','Gelir'].map((v) => (
            <TouchableOpacity key={v} onPress={() => setType(v)} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8, borderColor: themed.border, backgroundColor: type === v ? themed.primary : 'transparent' }}>
              <Text style={{ color: type === v ? '#000' : themed.textPrimary, fontWeight: '700' }}>{v}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {categories.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => setCategoryId(c.id)} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8, borderColor: themed.border, backgroundColor: categoryId === c.id ? themed.primary : 'transparent' }}>
              <Text style={{ color: categoryId === c.id ? '#000' : themed.textPrimary, fontWeight: '700' }}>{c.emoji} {c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Periyot</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {['Aylık','Haftalık'].map((v) => (
            <TouchableOpacity key={v} onPress={() => setEvery(v)} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8, borderColor: themed.border, backgroundColor: every === v ? themed.primary : 'transparent' }}>
              <Text style={{ color: every === v ? '#000' : themed.textPrimary, fontWeight: '700' }}>{v}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <View style={styles.formGroup}>
        <Text style={[styles.inputLabel, { color: themed.textPrimary }]}>Sonraki Tarih</Text>
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)' }]}>
          <TextInput style={[styles.textInput, { color: themed.textPrimary }]} value={nextDate} onChangeText={setNextDate} placeholder="YYYY-MM-DD" placeholderTextColor={themed.textSecondary} />
        </View>
      </View>
      <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: themed.primary }]} onPress={saveRecurring}>
        <Text style={styles.primaryBtnText}>Tekrarlayan Ekle</Text>
      </TouchableOpacity>
    </View>
  );
}
export default function App() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [activeTab, setActiveTab] = useState('budgets');
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [budgets, setBudgets] = useState(defaultBudgets);
  const [goals, setGoals] = useState(defaultGoals);
  const [showAddBudget, setShowAddBudget] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [rates, setRates] = useState({ USD: 34, EUR: 36 }); // simple static defaults
  const [lastRateUpdate, setLastRateUpdate] = useState(null);
  const [currency, setCurrency] = useState('TL');
  const [themeMode, setThemeMode] = useState('system'); // 'system' | 'light' | 'dark'
  const [categories, setCategories] = useState(defaultCategories);
  const [recurrings, setRecurrings] = useState([]); // {id, title, amountTRY, type, categoryId, account, every: 'Aylık'|'Haftalık', nextDate}
  const [largeExpenseThresholdTRY, setLargeExpenseThresholdTRY] = useState(5000);
  const [budgetWarnPct, setBudgetWarnPct] = useState(0.8);

  // Bulut senkronizasyonu state'leri
  const [isCloudEnabled, setIsCloudEnabled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  // Paylaşımlı bütçeler state'leri
  const [sharedBudgets, setSharedBudgets] = useState([]); // {id, name, ownerEmail, members: [{email, role: 'admin'|'member'}], budgetId, createdAt}
  const [budgetInvites, setBudgetInvites] = useState([]); // {id, budgetId, budgetName, inviterEmail, inviteeEmail, status: 'pending'|'accepted'|'declined', createdAt}

  // Abonelik takibi state'i
  const [subscriptions, setSubscriptions] = useState([]); // {id, name, amountTRY, cycle: 'Aylık'|'Yıllık'|'Haftalık', nextDate: 'YYYY-MM-DD', categoryId}

  // Kural tabanlı otomasyon state'i
  const [automationRules, setAutomationRules] = useState([]); // {id, name, enabled, trigger: {type, condition}, action: {type, params}, createdAt}

  // Push bildirimleri state'i
  const [notificationSettings, setNotificationSettings] = useState({
    budgetAlerts: true,
    largeExpenseAlerts: true,
    subscriptionReminders: true,
    weeklyReports: false
  });

  // Çoklu hesap/cüzdan state'i
  const [accounts, setAccounts] = useState([
    { id: 'cash', name: 'Nakit', type: 'cash', balance: 0, currency: 'TL' },
    { id: 'bank1', name: 'Banka Hesabı', type: 'bank', balance: 0, currency: 'TL' },
    { id: 'card1', name: 'Kredi Kartı', type: 'card', balance: 0, currency: 'TL' }
  ]); // {id, name, type: 'cash'|'bank'|'card'|'wallet', balance, currency}
  
  const [transfers, setTransfers] = useState([]); // {id, fromAccountId, toAccountId, amountTRY, description, date, fee?}

  // Gelişmiş etiketleme ve arama state'i
  const [tags, setTags] = useState([]); // {id, name, color}
  const [savedSearches, setSavedSearches] = useState([]); // {id, name, query, filters}
  const [searchHistory, setSearchHistory] = useState([]); // son aramalar

  // Banka entegrasyonu state'i
  const [bankRules, setBankRules] = useState([]); // {id, name, enabled, conditions: [{field, operator, value}], actions: [{type, params}]}
  const [bankImports, setBankImports] = useState([]); // {id, fileName, date, status, transactions: []}
  const [showBankImport, setShowBankImport] = useState(false);
  const [showBankRules, setShowBankRules] = useState(false);

  // Widget ve hızlı ekleme state'i
  const [quickActions, setQuickActions] = useState([
    { id: 'coffee', name: 'Kahve', amount: 15, category: 'Yemek & İçecek', icon: '☕' },
    { id: 'lunch', name: 'Öğle Yemeği', amount: 50, category: 'Yemek & İçecek', icon: '🍽️' },
    { id: 'gas', name: 'Benzin', amount: 200, category: 'Ulaşım', icon: '⛽' },
    { id: 'parking', name: 'Otopark', amount: 10, category: 'Ulaşım', icon: '🅿️' }
  ]);
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  // Güvenlik state'i
  const [securitySettings, setSecuritySettings] = useState({
    biometricEnabled: false,
    pinEnabled: false,
    hiddenModeEnabled: false,
    autoLockMinutes: 5
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isSettingPin, setIsSettingPin] = useState(false);

  // Offline-first senkronizasyon state'i
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState([]); // Bekleyen senkronizasyon işlemleri
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [syncInProgress, setSyncInProgress] = useState(false);
  const [conflictResolution, setConflictResolution] = useState({
    strategy: 'last_wins', // last_wins, manual, merge
    autoResolve: true
  });

  // Test ve kalite state'i
  const [performanceMetrics, setPerformanceMetrics] = useState({
    appStartTime: Date.now(),
    screenLoadTimes: {},
    errorCount: 0,
    crashCount: 0
  });
  const [showPerformanceMonitor, setShowPerformanceMonitor] = useState(false);

  // Monetizasyon state'i
  const [subscriptionPlan, setSubscriptionPlan] = useState('free'); // free, pro, premium
  const [subscriptionStatus, setSubscriptionStatus] = useState({
    isActive: false,
    plan: 'free',
    expiresAt: null,
    features: {
      unlimitedBudgets: false,
      advancedReports: false,
      cloudSync: false,
      bankIntegration: false,
      ocr: false,
      automation: false,
      prioritySupport: false
    }
  });
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('pro');

  // Abonelik yenileme kontrolü (uygulama açılışında)
  useEffect(() => {
    const today = new Date().toISOString().slice(0,10);
    let changed = false;
    const updated = subscriptions.map((s) => {
      let next = s.nextDate || today;
      while (next <= today) {
        // Otomatik gider işlemi oluştur
        setTransactions((prev) => [
          {
            id: `${s.id}-${next}`,
            amountTRY: s.amountTRY,
            description: `${s.name} abonelik yenilemesi`,
            category: categories.find(c=>c.id===s.categoryId)?.name || 'Diğer',
            account: '',
            type: 'Gider',
            date: next,
            currency: 'TL'
          },
          ...prev,
        ]);
        changed = true;
        const d = new Date(next);
        if (s.cycle === 'Haftalık') d.setDate(d.getDate()+7);
        else if (s.cycle === 'Yıllık') d.setFullYear(d.getFullYear()+1);
        else d.setMonth(d.getMonth()+1); // Aylık varsayılan
        next = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      }
      return { ...s, nextDate: next };
    });
    if (changed) setSubscriptions(updated);
  }, []);

  // Abonelik CRUD yardımcıları
  const addSubscription = ({ name, amountTRY, cycle = 'Aylık', firstDate, categoryId }) => {
    const id = String(Date.now());
    const nextDate = firstDate || new Date().toISOString().slice(0,10);
    const sub = { id, name, amountTRY: Number(amountTRY)||0, cycle, nextDate, categoryId: categoryId || 'other' };
    setSubscriptions(prev => [sub, ...prev]);
  };

  const removeSubscription = (id) => {
    setSubscriptions(prev => prev.filter(s => s.id !== id));
  };

  const postponeSubscription = (id) => {
    setSubscriptions(prev => prev.map(s => {
      if (s.id !== id) return s;
      const d = new Date(s.nextDate || new Date().toISOString().slice(0,10));
      if (s.cycle === 'Haftalık') d.setDate(d.getDate()+7);
      else if (s.cycle === 'Yıllık') d.setFullYear(d.getFullYear()+1);
      else d.setMonth(d.getMonth()+1);
      const next = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      return { ...s, nextDate: next };
    }));
  };

  // Çoklu hesap fonksiyonları
  const addAccount = ({ name, type, initialBalance = 0, currency = 'TL' }) => {
    const id = `account-${Date.now()}`;
    const newAccount = { id, name, type, balance: initialBalance, currency };
    setAccounts(prev => [...prev, newAccount]);
    return id;
  };

  const updateAccountBalance = (accountId, newBalance) => {
    setAccounts(prev => prev.map(acc => 
      acc.id === accountId ? { ...acc, balance: newBalance } : acc
    ));
  };

  const deleteAccount = (accountId) => {
    setAccounts(prev => prev.filter(acc => acc.id !== accountId));
  };

  // Transfer fonksiyonları
  const createTransfer = ({ fromAccountId, toAccountId, amount, description = '', fee = 0 }) => {
    const transfer = {
      id: `transfer-${Date.now()}`,
      fromAccountId,
      toAccountId,
      amountTRY: amount,
      description: description || `Transfer: ${accounts.find(a => a.id === fromAccountId)?.name} → ${accounts.find(a => a.id === toAccountId)?.name}`,
      date: new Date().toISOString().slice(0, 10),
      fee
    };

    // Hesap bakiyelerini güncelle
    const fromAccount = accounts.find(a => a.id === fromAccountId);
    const toAccount = accounts.find(a => a.id === toAccountId);
    
    if (fromAccount && toAccount) {
      updateAccountBalance(fromAccountId, fromAccount.balance - amount - fee);
      updateAccountBalance(toAccountId, toAccount.balance + amount);
      
      setTransfers(prev => [transfer, ...prev]);
      
      // İşlem kayıtlarına ekle
      const transferOutTransaction = {
        id: `${transfer.id}-out`,
        amountTRY: amount + fee,
        description: `Transfer çıkışı: ${toAccount.name}${fee > 0 ? ` (${formatAmount(fee)} komisyon)` : ''}`,
        category: 'Transfer',
        account: fromAccount.name,
        type: 'Gider',
        date: transfer.date,
        currency: 'TL'
      };
      
      const transferInTransaction = {
        id: `${transfer.id}-in`,
        amountTRY: amount,
        description: `Transfer girişi: ${fromAccount.name}`,
        category: 'Transfer',
        account: toAccount.name,
        type: 'Gelir',
        date: transfer.date,
        currency: 'TL'
      };
      
      setTransactions(prev => [transferInTransaction, transferOutTransaction, ...prev]);
      
      return transfer.id;
    }
    
    return null;
  };

  // Etiketleme ve arama fonksiyonları
  const addTag = ({ name, color = '#4cdf20' }) => {
    const id = `tag-${Date.now()}`;
    const newTag = { id, name, color };
    setTags(prev => [...prev, newTag]);
    return id;
  };

  const deleteTag = (tagId) => {
    setTags(prev => prev.filter(tag => tag.id !== tagId));
    // İşlemlerden de etiketleri kaldır
    setTransactions(prev => prev.map(tx => ({
      ...tx,
      tags: tx.tags ? tx.tags.filter(id => id !== tagId) : []
    })));
  };

  const addTagToTransaction = (transactionId, tagId) => {
    setTransactions(prev => prev.map(tx => {
      if (tx.id === transactionId) {
        const currentTags = tx.tags || [];
        if (!currentTags.includes(tagId)) {
          return { ...tx, tags: [...currentTags, tagId] };
        }
      }
      return tx;
    }));
  };

  const removeTagFromTransaction = (transactionId, tagId) => {
    setTransactions(prev => prev.map(tx => {
      if (tx.id === transactionId) {
        const currentTags = tx.tags || [];
        return { ...tx, tags: currentTags.filter(id => id !== tagId) };
      }
      return tx;
    }));
  };

  const saveSearch = ({ name, query, filters }) => {
    const id = `search-${Date.now()}`;
    const newSearch = { id, name, query, filters, createdAt: new Date().toISOString() };
    setSavedSearches(prev => [newSearch, ...prev]);
    return id;
  };

  const deleteSavedSearch = (searchId) => {
    setSavedSearches(prev => prev.filter(search => search.id !== searchId));
  };

  const addToSearchHistory = (query) => {
    if (!query.trim()) return;
    
    setSearchHistory(prev => {
      const filtered = prev.filter(item => item !== query);
      return [query, ...filtered].slice(0, 10); // Son 10 arama
    });
  };

  const searchTransactions = (query, filters = {}) => {
    addToSearchHistory(query);
    
    let results = transactions;
    
    // Metin araması
    if (query.trim()) {
      const searchTerms = query.toLowerCase().split(' ');
      results = results.filter(tx => {
        const searchText = `${tx.description || ''} ${tx.category || ''} ${tx.account || ''}`.toLowerCase();
        return searchTerms.every(term => searchText.includes(term));
      });
    }
    
    // Filtreler
    if (filters.category) {
      results = results.filter(tx => tx.category === filters.category);
    }
    
    if (filters.type) {
      results = results.filter(tx => tx.type === filters.type);
    }
    
    if (filters.account) {
      results = results.filter(tx => tx.account === filters.account);
    }
    
    if (filters.tags && filters.tags.length > 0) {
      results = results.filter(tx => {
        const txTags = tx.tags || [];
        return filters.tags.some(tagId => txTags.includes(tagId));
      });
    }
    
    if (filters.dateFrom) {
      results = results.filter(tx => (tx.date || '') >= filters.dateFrom);
    }
    
    if (filters.dateTo) {
      results = results.filter(tx => (tx.date || '') <= filters.dateTo);
    }
    
    if (filters.amountMin) {
      results = results.filter(tx => (tx.amountTRY || 0) >= filters.amountMin);
    }
    
    if (filters.amountMax) {
      results = results.filter(tx => (tx.amountTRY || 0) <= filters.amountMax);
    }
    
    return results;
  };

  // Banka entegrasyonu fonksiyonları
  const addBankRule = (rule) => {
    const newRule = { ...rule, id: Date.now().toString() };
    setBankRules(prev => [...prev, newRule]);
    saveData('bankRules', [...bankRules, newRule]);
  };

  const updateBankRule = (id, updates) => {
    const updated = bankRules.map(r => r.id === id ? { ...r, ...updates } : r);
    setBankRules(updated);
    saveData('bankRules', updated);
  };

  const deleteBankRule = (id) => {
    const filtered = bankRules.filter(r => r.id !== id);
    setBankRules(filtered);
    saveData('bankRules', filtered);
  };

  const processBankFile = async (fileContent, fileName) => {
    try {
      // CSV parsing (basit)
      const lines = fileContent.split('\n');
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      
      const bankTransactions = [];
      for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim()) {
          const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
          if (values.length >= headers.length) {
            const tx = {};
            headers.forEach((header, index) => {
              tx[header.toLowerCase()] = values[index];
            });
            bankTransactions.push(tx);
          }
        }
      }

      // Banka kurallarını uygula
      const processedTransactions = bankTransactions.map(bankTx => {
        let processedTx = { ...bankTx };
        
        // Kuralları kontrol et
        for (const rule of bankRules) {
          if (!rule.enabled) continue;
          
          let matches = true;
          for (const condition of rule.conditions) {
            const fieldValue = bankTx[condition.field]?.toLowerCase() || '';
            const conditionValue = condition.value.toLowerCase();
            
            switch (condition.operator) {
              case 'contains':
                if (!fieldValue.includes(conditionValue)) matches = false;
                break;
              case 'equals':
                if (fieldValue !== conditionValue) matches = false;
                break;
              case 'startsWith':
                if (!fieldValue.startsWith(conditionValue)) matches = false;
                break;
            }
            
            if (!matches) break;
          }
          
          if (matches) {
            // Aksiyonları uygula
            for (const action of rule.actions) {
              switch (action.type) {
                case 'setCategory':
                  processedTx.category = action.params.category;
                  break;
                case 'setDescription':
                  processedTx.description = action.params.description;
                  break;
                case 'setAccount':
                  processedTx.account = action.params.account;
                  break;
                case 'addTag':
                  processedTx.tags = [...(processedTx.tags || []), action.params.tag];
                  break;
              }
            }
          }
        }
        
        return processedTx;
      });

      // Import kaydı oluştur
      const importRecord = {
        id: Date.now().toString(),
        fileName,
        date: new Date().toISOString(),
        status: 'completed',
        transactions: processedTransactions
      };

      setBankImports(prev => [...prev, importRecord]);
      saveData('bankImports', [...bankImports, importRecord]);

      return processedTransactions;
      
    } catch (error) {
      console.error('Banka dosyası işleme hatası:', error);
      throw error;
    }
  };

  const importBankTransactions = async (processedTransactions) => {
    const newTransactions = processedTransactions.map(tx => ({
      id: Date.now().toString() + Math.random(),
      type: parseFloat(tx.amount || tx.tutar || tx.miktar) > 0 ? 'Gelir' : 'Gider',
      amountTRY: Math.abs(parseFloat(tx.amount || tx.tutar || tx.miktar) || 0),
      description: tx.description || tx.aciklama || tx.description || 'Banka işlemi',
      category: tx.category || 'Diğer',
      date: tx.date || tx.tarih || new Date().toISOString().slice(0, 10),
      account: tx.account || 'Banka Hesabı',
      tags: tx.tags || [],
      receiptUrl: '',
      createdAt: new Date().toISOString()
    }));

    const updated = [...transactions, ...newTransactions];
    setTransactions(updated);
    saveData('transactions', updated);
    
    return newTransactions.length;
  };

  // Widget ve hızlı ekleme fonksiyonları
  const addQuickTransaction = (action) => {
    const newTransaction = {
      id: Date.now().toString(),
      type: 'Gider',
      amountTRY: action.amount,
      description: action.name,
      category: action.category,
      date: new Date().toISOString().slice(0, 10),
      account: 'Nakit',
      tags: [],
      receiptUrl: '',
      createdAt: new Date().toISOString()
    };

    const updated = [...transactions, newTransaction];
    setTransactions(updated);
    saveData('transactions', updated);
    
    Alert.alert('Başarılı', `${action.name} harcaması eklendi`);
  };

  const getTodaySummary = () => {
    const today = new Date().toISOString().slice(0, 10);
    const todayTransactions = transactions.filter(t => t.date === today);
    
    const income = todayTransactions.filter(t => t.type === 'Gelir').reduce((sum, t) => sum + t.amountTRY, 0);
    const expense = todayTransactions.filter(t => t.type === 'Gider').reduce((sum, t) => sum + t.amountTRY, 0);
    
    return {
      income,
      expense,
      net: income - expense,
      count: todayTransactions.length
    };
  };

  const getWeekSummary = () => {
    const today = new Date();
    const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
    const weekEnd = new Date(today.setDate(today.getDate() + 6));
    
    const weekTransactions = transactions.filter(t => {
      const txDate = new Date(t.date);
      return txDate >= weekStart && txDate <= weekEnd;
    });
    
    const income = weekTransactions.filter(t => t.type === 'Gelir').reduce((sum, t) => sum + t.amountTRY, 0);
    const expense = weekTransactions.filter(t => t.type === 'Gider').reduce((sum, t) => sum + t.amountTRY, 0);
    
    return {
      income,
      expense,
      net: income - expense,
      count: weekTransactions.length
    };
  };

  // Güvenlik fonksiyonları
  const authenticateWithBiometric = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (!hasHardware || !isEnrolled) {
        Alert.alert('Hata', 'Biyometrik kimlik doğrulama mevcut değil');
        return false;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Uygulamaya erişim için kimlik doğrulama yapın',
        fallbackLabel: 'PIN kullan',
        cancelLabel: 'İptal'
      });

      if (result.success) {
        setIsAuthenticated(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Biyometrik kimlik doğrulama hatası:', error);
      return false;
    }
  };

  const authenticateWithPin = async (pin) => {
    try {
      const storedPin = await SecureStore.getItemAsync('app_pin');
      if (storedPin === pin) {
        setIsAuthenticated(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('PIN doğrulama hatası:', error);
      return false;
    }
  };

  const setupPinCode = async (pin) => {
    try {
      await SecureStore.setItemAsync('app_pin', pin);
      setSecuritySettings(prev => ({ ...prev, pinEnabled: true }));
      Alert.alert('Başarılı', 'PIN kodu ayarlandı');
      return true;
    } catch (error) {
      console.error('PIN ayarlama hatası:', error);
      Alert.alert('Hata', 'PIN kodu ayarlanamadı');
      return false;
    }
  };

  const toggleHiddenMode = () => {
    setSecuritySettings(prev => ({ ...prev, hiddenModeEnabled: !prev.hiddenModeEnabled }));
  };

  const formatAmountSecure = (amount) => {
    if (securitySettings.hiddenModeEnabled && !isAuthenticated) {
      return '••••';
    }
    return formatAmount(amount);
  };

  const requireAuthentication = async () => {
    if (securitySettings.biometricEnabled) {
      return await authenticateWithBiometric();
    } else if (securitySettings.pinEnabled) {
      setShowPinModal(true);
      return false; // PIN modal açıldığında false döner, doğrulama modal içinde yapılır
    }
    return true; // Güvenlik ayarları kapalıysa direkt erişim
  };

  // Offline-first senkronizasyon fonksiyonları
  const addToPendingSync = (operation) => {
    const syncItem = {
      id: Date.now().toString(),
      operation,
      timestamp: new Date().toISOString(),
      retryCount: 0
    };
    setPendingSync(prev => [...prev, syncItem]);
  };

  const syncPendingOperations = async () => {
    if (!isOnline || syncInProgress || pendingSync.length === 0) return;

    setSyncInProgress(true);
    const operations = [...pendingSync];
    
    for (const syncItem of operations) {
      try {
        await executeSyncOperation(syncItem.operation);
        setPendingSync(prev => prev.filter(item => item.id !== syncItem.id));
      } catch (error) {
        console.error('Senkronizasyon hatası:', error);
        // Retry logic
        if (syncItem.retryCount < 3) {
          setPendingSync(prev => 
            prev.map(item => 
              item.id === syncItem.id 
                ? { ...item, retryCount: item.retryCount + 1 }
                : item
            )
          );
        } else {
          // Max retry reached, remove from pending
          setPendingSync(prev => prev.filter(item => item.id !== syncItem.id));
        }
      }
    }
    
    setLastSyncTime(new Date().toISOString());
    setSyncInProgress(false);
  };

  const executeSyncOperation = async (operation) => {
    switch (operation.type) {
      case 'add_transaction':
        // Supabase'e transaction ekle
        break;
      case 'update_transaction':
        // Supabase'de transaction güncelle
        break;
      case 'delete_transaction':
        // Supabase'den transaction sil
        break;
      case 'add_budget':
        // Supabase'e budget ekle
        break;
      case 'update_budget':
        // Supabase'de budget güncelle
        break;
      case 'delete_budget':
        // Supabase'den budget sil
        break;
      default:
        console.log('Bilinmeyen senkronizasyon işlemi:', operation.type);
    }
  };

  const resolveConflict = (localData, remoteData) => {
    switch (conflictResolution.strategy) {
      case 'last_wins':
        return new Date(localData.updatedAt) > new Date(remoteData.updatedAt) 
          ? localData 
          : remoteData;
      case 'manual':
        // Kullanıcıya çakışma çözümü için modal göster
        return null;
      case 'merge':
        // Verileri birleştir (karmaşık logic)
        return { ...localData, ...remoteData };
      default:
        return localData;
    }
  };

  const handleOfflineOperation = (operation, data) => {
    if (isOnline) {
      // Online: direkt işle
      executeSyncOperation({ type: operation, data });
    } else {
      // Offline: pending'e ekle
      addToPendingSync({ type: operation, data });
    }
  };

  // Test ve kalite fonksiyonları
  const trackScreenLoad = (screenName) => {
    const loadTime = Date.now() - performanceMetrics.appStartTime;
    setPerformanceMetrics(prev => ({
      ...prev,
      screenLoadTimes: {
        ...prev.screenLoadTimes,
        [screenName]: loadTime
      }
    }));
    
    // Sentry'ye performans metrikleri gönder
    Sentry.addBreadcrumb({
      message: `Screen ${screenName} loaded`,
      category: 'navigation',
      data: { loadTime }
    });
  };

  const trackError = (error, context = {}) => {
    setPerformanceMetrics(prev => ({
      ...prev,
      errorCount: prev.errorCount + 1
    }));

    // Sentry'ye hata gönder
    Sentry.captureException(error, {
      tags: {
        component: context.component || 'unknown',
        action: context.action || 'unknown'
      },
      extra: context
    });
  };

  const trackCrash = (error) => {
    setPerformanceMetrics(prev => ({
      ...prev,
      crashCount: prev.crashCount + 1
    }));

    // Sentry'ye crash gönder
    Sentry.captureException(error, {
      level: 'fatal'
    });
  };

  const runPerformanceTest = () => {
    const startTime = Date.now();
    
    // Simüle edilmiş performans testi
    const testOperations = [
      () => transactions.filter(t => t.type === 'Gider'),
      () => budgets.map(b => ({ ...b, spent: 0 })),
      () => categories.map(c => ({ ...c, count: 0 }))
    ];

    testOperations.forEach((operation, index) => {
      const opStart = Date.now();
      operation();
      const opEnd = Date.now();
      
      console.log(`Performance Test ${index + 1}: ${opEnd - opStart}ms`);
    });

    const totalTime = Date.now() - startTime;
    Alert.alert('Performans Testi', `Toplam süre: ${totalTime}ms`);
  };

  const generatePerformanceReport = () => {
    const report = {
      appUptime: Date.now() - performanceMetrics.appStartTime,
      screenLoadTimes: performanceMetrics.screenLoadTimes,
      errorCount: performanceMetrics.errorCount,
      crashCount: performanceMetrics.crashCount,
      transactionCount: transactions.length,
      budgetCount: budgets.length,
      categoryCount: categories.length
    };

    console.log('Performance Report:', report);
    Alert.alert('Performans Raporu', `Hata sayısı: ${report.errorCount}\nCrash sayısı: ${report.crashCount}\nİşlem sayısı: ${report.transactionCount}`);
  };

  // Monetizasyon fonksiyonları
  const checkFeatureAccess = (feature) => {
    return subscriptionStatus.features[feature] || false;
  };

  const showUpgradePrompt = (feature) => {
    Alert.alert(
      'Pro Özellik',
      `${feature} özelliği Pro plan gerektirir. Yükseltmek ister misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Yükselt', onPress: () => setShowUpgradeModal(true) }
      ]
    );
  };

  const purchaseSubscription = async (plan) => {
    try {
      // Simüle edilmiş satın alma işlemi
      const newStatus = {
        isActive: true,
        plan: plan,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 gün
        features: getPlanFeatures(plan)
      };

      setSubscriptionStatus(newStatus);
      setSubscriptionPlan(plan);
      setShowUpgradeModal(false);

      Alert.alert('Başarılı', `${plan} planı başarıyla satın alındı!`);
      
      // Sentry'ye satın alma eventi gönder
      Sentry.addBreadcrumb({
        message: `Subscription purchased: ${plan}`,
        category: 'monetization',
        data: { plan, timestamp: new Date().toISOString() }
      });

    } catch (error) {
      trackError(error, { component: 'Monetization', action: 'purchase_subscription' });
      Alert.alert('Hata', 'Satın alma işlemi başarısız oldu');
    }
  };

  const getPlanFeatures = (plan) => {
    const features = {
      unlimitedBudgets: plan !== 'free',
      advancedReports: plan !== 'free',
      cloudSync: plan !== 'free',
      bankIntegration: plan === 'premium',
      ocr: plan === 'premium',
      automation: plan === 'premium',
      prioritySupport: plan === 'premium'
    };
    return features;
  };

  const getPlanPrice = (plan) => {
    const prices = {
      free: 0,
      pro: 29.99,
      premium: 49.99
    };
    return prices[plan];
  };

  const getPlanDescription = (plan) => {
    const descriptions = {
      free: 'Temel özellikler',
      pro: 'Gelişmiş raporlar ve bulut senkronizasyonu',
      premium: 'Tüm özellikler + banka entegrasyonu + OCR'
    };
    return descriptions[plan];
  };

  // Kural tabanlı otomasyon fonksiyonları
  const addAutomationRule = (rule) => {
    const newRule = {
      id: `rule-${Date.now()}`,
      ...rule,
      createdAt: new Date().toISOString()
    };
    setAutomationRules(prev => [...prev, newRule]);
  };

  const updateAutomationRule = (id, updates) => {
    setAutomationRules(prev => prev.map(rule => 
      rule.id === id ? { ...rule, ...updates } : rule
    ));
  };

  const deleteAutomationRule = (id) => {
    setAutomationRules(prev => prev.filter(rule => rule.id !== id));
  };

  const executeAutomationRules = (triggerType, triggerData) => {
    automationRules
      .filter(rule => rule.enabled && rule.trigger.type === triggerType)
      .forEach(rule => {
        try {
          if (rule.trigger.type === 'transaction_added') {
            if (rule.action.type === 'categorize') {
              // Otomatik kategori atama
              const category = categories.find(c => c.name === rule.action.params.category);
              if (category && triggerData.description?.toLowerCase().includes(rule.trigger.condition.keyword?.toLowerCase())) {
                // Kategoriyi güncelle
                setTransactions(prev => prev.map(t => 
                  t.id === triggerData.id ? { ...t, category: rule.action.params.category } : t
                ));
              }
            } else if (rule.action.type === 'alert') {
              // Bildirim gönder
              if (notificationSettings.budgetAlerts) {
                // Notifications.scheduleNotificationAsync({
                //   content: {
                //     title: 'Otomatik Uyarı',
                //     body: rule.action.params.message
                //   },
                //   trigger: null
                // });
              }
            }
          }
        } catch (error) {
          console.error('Otomasyon kuralı hatası:', error);
        }
      });
  };

  // Push bildirimleri fonksiyonları
  const scheduleBudgetAlert = (budget, spent, limit) => {
    if (!notificationSettings.budgetAlerts) return;
    
    const percentage = (spent / limit) * 100;
    if (percentage >= 80) {
      // Notifications.scheduleNotificationAsync({
      //   content: {
      //     title: 'Bütçe Uyarısı',
      //     body: `${budget.title} bütçenizin %${Math.round(percentage)}'i kullanıldı`
      //   },
      //   trigger: null
      // });
    }
  };

  const scheduleLargeExpenseAlert = (amount, description) => {
    if (!notificationSettings.largeExpenseAlerts) return;
    
    if (amount >= largeExpenseThresholdTRY) {
      // Notifications.scheduleNotificationAsync({
      //   content: {
      //     title: 'Büyük Harcama',
      //     body: `${formatAmount(amount)} ${description} harcaması yapıldı`
      //   },
      //   trigger: null
      // });
    }
  };

  // Bildirim izinlerini ayarla
  useEffect(() => {
    const setupNotifications = async () => {
      // Disabled for Expo Go compatibility
      console.log('Notifications disabled for Expo Go compatibility');
    };

    setupNotifications();
  }, []);

  // Sesli komut ile gider ekleme fonksiyonu
  const handleVoiceExpense = async (amount, category, note) => {
    try {
      const newTransaction = await VoiceCommandHandler.addExpenseByVoice(amount, category, note);
      if (newTransaction) {
        setTransactions((prev) => [newTransaction, ...prev]);
        await Speech.speak('Harcama başarıyla eklendi!');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Sesli komut hatası:', error);
      await Speech.speak('Harcama eklenirken hata oluştu.');
      return false;
    }
  };

  // Sesli komut test fonksiyonu
  const testVoiceCommand = async () => {
    try {
      await Speech.speak('Sesli komut testi başlıyor. Lütfen bekleyin.');
      
      // Test komutu
      const result = await VoiceCommandHandler.testVoiceCommand('50', 'Yemek', 'Test harcaması');
      
      if (result) {
        setTransactions((prev) => [result, ...prev]);
        await Speech.speak('Test başarılı! 50 TL yemek harcaması eklendi.');
      } else {
        await Speech.speak('Test başarısız oldu.');
      }
    } catch (error) {
      console.error('Sesli komut test hatası:', error);
      await Speech.speak('Test sırasında hata oluştu.');
    }
  };

  // Deep link listener kurulumu
  useEffect(() => {
    const subscription = VoiceCommandHandler.setupDeepLinkListener((transaction) => {
      setTransactions((prev) => [transaction, ...prev]);
    });

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, []);

  // Paylaşımlı bütçeler fonksiyonları
  const createSharedBudget = async (budgetId, budgetName, memberEmails) => {
    try {
      if (!isLoggedIn) {
        Alert.alert('Hata', 'Paylaşımlı bütçe oluşturmak için giriş yapmalısınız.');
        return false;
      }

      const newSharedBudget = {
        id: String(Date.now()),
        name: budgetName,
        ownerEmail: userEmail,
        members: [
          { email: userEmail, role: 'admin' },
          ...memberEmails.map(email => ({ email, role: 'member' }))
        ],
        budgetId,
        createdAt: new Date().toISOString()
      };

      setSharedBudgets(prev => [...prev, newSharedBudget]);

      // Davet gönder
      const invites = memberEmails.map(email => ({
        id: String(Date.now() + Math.random()),
        budgetId,
        budgetName,
        inviterEmail: userEmail,
        inviteeEmail: email,
        status: 'pending',
        createdAt: new Date().toISOString()
      }));

      setBudgetInvites(prev => [...prev, ...invites]);

      Alert.alert('Başarılı', `${budgetName} paylaşımlı bütçesi oluşturuldu ve davetler gönderildi!`);
      return true;
    } catch (error) {
      Alert.alert('Hata', 'Paylaşımlı bütçe oluşturulurken hata oluştu.');
      return false;
    }
  };

  const acceptBudgetInvite = async (inviteId) => {
    try {
      const invite = budgetInvites.find(inv => inv.id === inviteId);
      if (!invite) return false;

      // Daveti kabul et
      setBudgetInvites(prev => 
        prev.map(inv => 
          inv.id === inviteId 
            ? { ...inv, status: 'accepted' }
            : inv
        )
      );

      // Paylaşımlı bütçeye ekle
      const sharedBudget = sharedBudgets.find(sb => sb.budgetId === invite.budgetId);
      if (sharedBudget) {
        setSharedBudgets(prev =>
          prev.map(sb =>
            sb.id === sharedBudget.id
              ? {
                  ...sb,
                  members: [...sb.members, { email: userEmail, role: 'member' }]
                }
              : sb
          )
        );
      }

      Alert.alert('Başarılı', `${invite.budgetName} daveti kabul edildi!`);
      return true;
    } catch (error) {
      Alert.alert('Hata', 'Davet kabul edilirken hata oluştu.');
      return false;
    }
  };

  const declineBudgetInvite = async (inviteId) => {
    try {
      setBudgetInvites(prev =>
        prev.map(inv =>
          inv.id === inviteId
            ? { ...inv, status: 'declined' }
            : inv
        )
      );

      Alert.alert('Başarılı', 'Davet reddedildi.');
      return true;
    } catch (error) {
      Alert.alert('Hata', 'Davet reddedilirken hata oluştu.');
      return false;
    }
  };

  const removeSharedBudgetMember = async (sharedBudgetId, memberEmail) => {
    try {
      if (!isLoggedIn) return false;

      setSharedBudgets(prev =>
        prev.map(sb =>
          sb.id === sharedBudgetId
            ? {
                ...sb,
                members: sb.members.filter(member => member.email !== memberEmail)
              }
            : sb
        )
      );

      Alert.alert('Başarılı', 'Üye paylaşımlı bütçeden çıkarıldı.');
      return true;
    } catch (error) {
      Alert.alert('Hata', 'Üye çıkarılırken hata oluştu.');
      return false;
    }
  };

  const deleteSharedBudget = async (sharedBudgetId) => {
    try {
      Alert.alert(
        'Paylaşımlı Bütçeyi Sil',
        'Bu paylaşımlı bütçeyi silmek istediğinizden emin misiniz?',
        [
          { text: 'İptal', style: 'cancel' },
          {
            text: 'Sil',
            style: 'destructive',
            onPress: () => {
              setSharedBudgets(prev => prev.filter(sb => sb.id !== sharedBudgetId));
              Alert.alert('Başarılı', 'Paylaşımlı bütçe silindi.');
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Hata', 'Paylaşımlı bütçe silinirken hata oluştu.');
    }
  };

  // Bulut senkronizasyonu fonksiyonları
  const handleCloudLogin = async (email, password) => {
    try {
      setIsSyncing(true);
      const { data, error } = await CloudSync.signIn(email, password);
      
      if (error) {
        Alert.alert('Hata', error.message);
        return false;
      }
      
      setIsLoggedIn(true);
      setUserEmail(email);
      setIsCloudEnabled(true);
      
      // Verileri buluttan çek
      await syncFromCloud();
      
      Alert.alert('Başarılı', 'Bulut senkronizasyonu aktif!');
      return true;
    } catch (error) {
      Alert.alert('Hata', 'Giriş yapılırken hata oluştu.');
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCloudSignup = async (email, password) => {
    try {
      setIsSyncing(true);
      const { data, error } = await CloudSync.signUp(email, password);
      
      if (error) {
        Alert.alert('Hata', error.message);
        return false;
      }
      
      setIsLoggedIn(true);
      setUserEmail(email);
      setIsCloudEnabled(true);
      
      // Mevcut verileri buluta yükle
      await syncToCloud();
      
      Alert.alert('Başarılı', 'Hesap oluşturuldu ve veriler senkronize edildi!');
      return true;
    } catch (error) {
      Alert.alert('Hata', 'Kayıt olurken hata oluştu.');
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCloudLogout = async () => {
    try {
      await CloudSync.signOut();
      setIsLoggedIn(false);
      setUserEmail('');
      setIsCloudEnabled(false);
      Alert.alert('Başarılı', 'Çıkış yapıldı.');
    } catch (error) {
      Alert.alert('Hata', 'Çıkış yapılırken hata oluştu.');
    }
  };

  const syncToCloud = async () => {
    if (!isLoggedIn) return;
    
    try {
      setIsSyncing(true);
      const appData = {
        budgets,
        goals,
        transactions,
        categories,
        recurrings,
        settings: {
          currency,
          themeMode,
          rates,
          lastRateUpdate,
          largeExpenseThresholdTRY,
          budgetWarnPct
        }
      };
      
      const result = await CloudSync.syncAllData(appData);
      
      if (result.success) {
        Alert.alert('Başarılı', 'Veriler buluta senkronize edildi!');
      } else {
        Alert.alert('Hata', 'Senkronizasyon hatası: ' + result.error.message);
      }
    } catch (error) {
      Alert.alert('Hata', 'Senkronizasyon hatası: ' + error.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const syncFromCloud = async () => {
    if (!isLoggedIn) return;
    
    try {
      setIsSyncing(true);
      const result = await CloudSync.fetchAllData();
      
      if (result.success) {
        const { data } = result;
        
        // Verileri güncelle
        setBudgets(data.budgets || []);
        setGoals(data.goals || []);
        setTransactions(data.transactions || []);
        setCategories(data.categories || defaultCategories);
        setRecurrings(data.recurrings || []);
        
        if (data.settings) {
          setCurrency(data.settings.currency || 'TL');
          setThemeMode(data.settings.themeMode || 'system');
          setRates(data.settings.rates || { USD: 34, EUR: 36 });
          setLastRateUpdate(data.settings.lastRateUpdate || null);
          setLargeExpenseThresholdTRY(data.settings.largeExpenseThresholdTRY || 5000);
          setBudgetWarnPct(data.settings.budgetWarnPct || 0.8);
        }
        
        Alert.alert('Başarılı', 'Veriler buluttan senkronize edildi!');
      } else {
        Alert.alert('Hata', 'Senkronizasyon hatası: ' + result.error.message);
      }
    } catch (error) {
      Alert.alert('Hata', 'Senkronizasyon hatası: ' + error.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // JSON yedekleme fonksiyonları
  const exportToJSON = async () => {
    try {
      const backupData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        budgets,
        goals,
        transactions,
        categories,
        recurrings,
        settings: {
          currency,
          themeMode,
          rates,
          lastRateUpdate,
          largeExpenseThresholdTRY,
          budgetWarnPct
        }
      };

      const jsonString = JSON.stringify(backupData, null, 2);
      const fileName = `budget_backup_${new Date().toISOString().slice(0,10)}.json`;
      const fileUri = FileSystem.documentDirectory + fileName;
      
      await FileSystem.writeAsStringAsync(fileUri, jsonString);
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Bütçe Yedeği Paylaş'
        });
      } else {
        Alert.alert('Başarılı', `Yedek dosyası oluşturuldu: ${fileName}`);
      }
    } catch (error) {
      Alert.alert('Hata', 'Yedek oluşturulurken hata oluştu.');
    }
  };

  const importFromJSON = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true
      });

      if (!result.canceled && result.assets[0]) {
        const fileUri = result.assets[0].uri;
        const jsonString = await FileSystem.readAsStringAsync(fileUri);
        const backupData = JSON.parse(jsonString);

        // Veri doğrulama
        if (backupData.version && backupData.budgets && backupData.transactions) {
          Alert.alert(
            'Yedek Yükle',
            'Bu işlem mevcut verilerinizi değiştirecek. Devam etmek istiyor musunuz?',
            [
              { text: 'İptal', style: 'cancel' },
              {
                text: 'Yükle',
                onPress: () => {
                  setBudgets(backupData.budgets || []);
                  setGoals(backupData.goals || []);
                  setTransactions(backupData.transactions || []);
                  setCategories(backupData.categories || defaultCategories);
                  setRecurrings(backupData.recurrings || []);
                  
                  if (backupData.settings) {
                    setCurrency(backupData.settings.currency || 'TL');
                    setThemeMode(backupData.settings.themeMode || 'system');
                    setRates(backupData.settings.rates || { USD: 34, EUR: 36 });
                    setLastRateUpdate(backupData.settings.lastRateUpdate || null);
                    setLargeExpenseThresholdTRY(backupData.settings.largeExpenseThresholdTRY || 5000);
                    setBudgetWarnPct(backupData.settings.budgetWarnPct || 0.8);
                  }
                  
                  Alert.alert('Başarılı', 'Yedek başarıyla yüklendi!');
                }
              }
            ]
          );
        } else {
          Alert.alert('Hata', 'Geçersiz yedek dosyası.');
        }
      }
    } catch (error) {
      Alert.alert('Hata', 'Yedek yüklenirken hata oluştu.');
    }
  };

  // CSV import functions
  const parseCsvText = (text) => {
    if (!text || !text.includes(',')) return [];
    const lines = text.trim().split(/\r?\n/).filter(Boolean);
    const start = lines[0].toLowerCase().includes('tarih') ? 1 : 0;
    const parsed = lines.slice(start).map((ln) => {
      const [date, type, category, description, amountTRY] = ln.split(',');
      return { 
        id: String(Date.now()) + Math.random(), 
        date: (date||'').slice(0,10), 
        type: (type||'').trim(), 
        category: (category||'').trim(), 
        description: (description||'').trim(), 
        amountTRY: Number(amountTRY||0), 
        currency: 'TL' 
      };
    }).filter(t => !!t.date && !!t.type && !isNaN(t.amountTRY));
    
    // Auto-categorize based on description keywords
    const catNames = categories.map(c => c.name);
    parsed.forEach(p => {
      if (!catNames.includes(p.category)) {
        const desc = p.description.toLowerCase();
        if (desc.includes('yemek') || desc.includes('market') || desc.includes('restoran')) p.category = 'Yemek';
        else if (desc.includes('ulaşım') || desc.includes('otobüs') || desc.includes('metro')) p.category = 'Ulaşım';
        else if (desc.includes('eğlence') || desc.includes('sinema') || desc.includes('oyun')) p.category = 'Eğlence';
        else if (desc.includes('alışveriş') || desc.includes('mağaza')) p.category = 'Alışveriş';
        else if (desc.includes('kira') || desc.includes('ev')) p.category = 'Kira';
        else p.category = 'Diğer';
      }
    });
    
    return parsed;
  };

  const onImportCsvText = async (text) => {
    const parsed = parseCsvText(text);
    if (parsed.length === 0) return 0;
    setTransactions(prev => [...parsed, ...prev]);
    return parsed.length;
  };

  const onImportCsvFile = async (text) => {
    return await onImportCsvText(text);
  };

  // load settings once
  useEffect(() => {
    (async () => {
      try {
        const [c, t, seen, tx, rs, cats, rec, thr, warn, lastUpdate, tags, searches, history, rules, imports, quick, security] = await Promise.all([
          AsyncStorage.getItem('settings.currency'),
          AsyncStorage.getItem('settings.themeMode'),
          AsyncStorage.getItem('settings.hasSeenOnboarding'),
          AsyncStorage.getItem('data.transactions'),
          AsyncStorage.getItem('settings.rates'),
          AsyncStorage.getItem('data.categories'),
          AsyncStorage.getItem('data.recurrings'),
          AsyncStorage.getItem('settings.largeExpenseThresholdTRY'),
          AsyncStorage.getItem('settings.budgetWarnPct'),
          AsyncStorage.getItem('settings.lastRateUpdate'),
          AsyncStorage.getItem('data.tags'),
          AsyncStorage.getItem('data.savedSearches'),
          AsyncStorage.getItem('data.searchHistory'),
          AsyncStorage.getItem('data.bankRules'),
          AsyncStorage.getItem('data.bankImports'),
          AsyncStorage.getItem('data.quickActions'),
          AsyncStorage.getItem('settings.security'),
        ]);
        if (c) setCurrency(c);
        if (t) setThemeMode(t);
        if (seen === 'true') setShowOnboarding(false);
        if (tx) setTransactions(JSON.parse(tx));
        if (rs) setRates(JSON.parse(rs));
        if (cats) setCategories(JSON.parse(cats));
        if (rec) setRecurrings(JSON.parse(rec));
        if (thr) setLargeExpenseThresholdTRY(Number(thr));
        if (warn) setBudgetWarnPct(Number(warn));
        if (lastUpdate) setLastRateUpdate(lastUpdate);
        if (tags) setTags(JSON.parse(tags));
        if (searches) setSavedSearches(JSON.parse(searches));
        if (history) setSearchHistory(JSON.parse(history));
        if (rules) setBankRules(JSON.parse(rules));
        if (imports) setBankImports(JSON.parse(imports));
        if (quick) setQuickActions(JSON.parse(quick));
        if (security) setSecuritySettings(JSON.parse(security));
      } catch {}
    })();
  }, []);

  // Network durumu izleme
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected);
      
      // Online olduğunda bekleyen senkronizasyon işlemlerini çalıştır
      if (state.isConnected && pendingSync.length > 0) {
        syncPendingOperations();
      }
    });

    return () => unsubscribe();
  }, [isOnline, pendingSync]);

  // persist settings
  useEffect(() => {
    AsyncStorage.setItem('settings.currency', currency).catch(() => {});
  }, [currency]);

  useEffect(() => {
    AsyncStorage.setItem('settings.themeMode', themeMode).catch(() => {});
  }, [themeMode]);

  useEffect(() => {
    AsyncStorage.setItem('settings.hasSeenOnboarding', (!showOnboarding).toString()).catch(() => {});
  }, [showOnboarding]);

  useEffect(() => {
    AsyncStorage.setItem('data.transactions', JSON.stringify(transactions)).catch(() => {});
  }, [transactions]);

  useEffect(() => {
    AsyncStorage.setItem('settings.rates', JSON.stringify(rates)).catch(() => {});
  }, [rates]);

  useEffect(() => {
    AsyncStorage.setItem('data.categories', JSON.stringify(categories)).catch(() => {});
  }, [categories]);

  useEffect(() => {
    AsyncStorage.setItem('data.recurrings', JSON.stringify(recurrings)).catch(() => {});
  }, [recurrings]);

  useEffect(() => {
    AsyncStorage.setItem('settings.largeExpenseThresholdTRY', String(largeExpenseThresholdTRY)).catch(() => {});
  }, [largeExpenseThresholdTRY]);

  useEffect(() => {
    AsyncStorage.setItem('settings.budgetWarnPct', String(budgetWarnPct)).catch(() => {});
  }, [budgetWarnPct]);

  useEffect(() => {
    AsyncStorage.setItem('settings.lastRateUpdate', lastRateUpdate || '').catch(() => {});
  }, [lastRateUpdate]);

  // Apply due recurring items (simple once at launch)
  useEffect(() => {
    const today = new Date().toISOString().slice(0,10);
    let changed = false;
    const updated = recurrings.map((r) => {
      let next = r.nextDate || today;
      while (next <= today) {
        setTransactions((prev) => [
          { id: `${r.id}-${next}`, amountTRY: r.amountTRY, description: r.title, category: categories.find(c=>c.id===r.categoryId)?.name || 'Diğer', account: r.account || '', type: r.type, date: next, currency: 'TL' },
          ...prev,
        ]);
        changed = true;
        const d = new Date(next);
        if (r.every === 'Haftalık') d.setDate(d.getDate()+7); else d.setMonth(d.getMonth()+1);
        next = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      }
      return { ...r, nextDate: next };
    });
    if (changed) setRecurrings(updated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const effectiveDark = themeMode === 'system' ? isDark : themeMode === 'dark';

  const themed = useMemo(
    () => ({
      background: effectiveDark ? COLORS.backgroundDark : COLORS.backgroundLight,
      textPrimary: effectiveDark ? COLORS.textLightOnDark : COLORS.textDarkOnLight,
      textSecondary: effectiveDark ? 'rgba(246,248,246,0.7)' : 'rgba(21,33,17,0.7)',
      border: effectiveDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)',
      primary: COLORS.primary,
    }),
    [effectiveDark]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themed.background }]}>
      <StatusBar style={effectiveDark ? 'light' : 'dark'} />
      <View style={[styles.container, { backgroundColor: themed.background }]}>
        {showOnboarding ? (
          <WelcomeOnboardingScreen
            themed={themed}
            isDark={isDark}
            onContinue={() => setShowOnboarding(false)}
            onSignIn={() => setShowOnboarding(false)}
          />
        ) : (
          <>
            <Header
              title={
                activeTab === 'transactions'
                  ? 'İşlem Ekle'
                  : activeTab === 'reports'
                  ? 'Raporlar'
                  : activeTab === 'settings'
                  ? 'Ayarlar'
                  : showAddBudget
                  ? 'Bütçe Ekle'
                  : showAddGoal
                  ? 'Hedef Ekle'
                  : 'Bütçeler'
              }
              onBackPress={
                activeTab === 'transactions'
                  ? () => setActiveTab('budgets')
                  : showAddBudget || showAddGoal
                  ? () => {
                      setShowAddBudget(false);
                      setShowAddGoal(false);
                    }
                  : undefined
              }
            />
            {activeTab === 'transactions' ? (
              <TransactionsScreen
                themed={themed}
                isDark={effectiveDark}
                transactions={transactions}
                currency={currency}
                rates={rates}
                categories={categories}
                largeExpenseThresholdTRY={largeExpenseThresholdTRY}
                onAdd={(tx) => setTransactions((prev) => [tx, ...prev])}
                tags={tags}
                onAddTag={addTag}
                onDeleteTag={deleteTag}
                onAddTagToTransaction={addTagToTransaction}
                onRemoveTagFromTransaction={removeTagFromTransaction}
                onSearchTransactions={searchTransactions}
                savedSearches={savedSearches}
                onSaveSearch={saveSearch}
                onDeleteSavedSearch={deleteSavedSearch}
                searchHistory={searchHistory}
              />
            ) : activeTab === 'reports' ? (
              <ReportsScreen
                themed={themed}
                isDark={effectiveDark}
                transactions={transactions}
                currency={currency}
                rates={rates}
                accounts={accounts}
              />
            ) : activeTab === 'settings' ? (
              <SettingsScreen
                themed={themed}
                isDark={effectiveDark}
                currency={currency}
                onChangeCurrency={setCurrency}
                themeMode={themeMode}
                onChangeThemeMode={setThemeMode}
                rates={rates}
                onChangeRates={setRates}
                onFetchRates={async () => {
                  try {
                    const res = await fetch('https://api.exchangerate.host/latest?base=TRY&symbols=USD,EUR');
                    const data = await res.json();
                    if (data && data.rates) {
                      // API baz TRY olduğunda rates USD/EUR karşılıkları; bizim oran TRY/CCY, yani 1 CCY = x TRY için ters çevrilmeli
                      const inv = {
                        USD: data.rates.USD ? 1 / data.rates.USD : rates.USD,
                        EUR: data.rates.EUR ? 1 / data.rates.EUR : rates.EUR,
                      };
                      setRates(inv);
                      setLastRateUpdate(new Date().toISOString());
                      Alert.alert('Başarılı', 'Kurlar güncellendi.');
                    } else {
                      Alert.alert('Hata', 'Kur bilgisi alınamadı');
                    }
                  } catch (e) {
                    Alert.alert('Hata', 'Kur servisine ulaşılamadı');
                  }
                }}
                categories={categories}
                onAddCategory={(cat) => {
                  const id = cat.name.toLowerCase().replace(/\s+/g,'-') + '-' + Date.now();
                  setCategories((prev) => [{ id, name: cat.name, emoji: cat.emoji || '📦' }, ...prev]);
                }}
                onRemoveCategory={(id) => setCategories((prev) => prev.filter(c => c.id !== id))}
                largeExpenseThresholdTRY={largeExpenseThresholdTRY}
                onChangeThreshold={setLargeExpenseThresholdTRY}
                budgetWarnPct={budgetWarnPct}
                onChangeBudgetWarnPct={setBudgetWarnPct}
                lastRateUpdate={lastRateUpdate}
                onImportCsvText={onImportCsvText}
                onImportCsvFile={onImportCsvFile}
                onResetData={() => {
                  setBudgets(defaultBudgets);
                  setGoals(defaultGoals);
                  Alert.alert('Sıfırlandı', 'Veriler varsayılanlara sıfırlandı.');
                }}
                onShowOnboarding={() => setShowOnboarding(true)}
                onExportJSON={exportToJSON}
                onImportJSON={importFromJSON}
                isCloudEnabled={isCloudEnabled}
                isLoggedIn={isLoggedIn}
                userEmail={userEmail}
                isSyncing={isSyncing}
                onCloudLogin={handleCloudLogin}
                onCloudSignup={handleCloudSignup}
                onCloudLogout={handleCloudLogout}
                onSyncToCloud={syncToCloud}
                onSyncFromCloud={syncFromCloud}
                sharedBudgets={sharedBudgets}
                budgetInvites={budgetInvites}
                onCreateSharedBudget={createSharedBudget}
                onAcceptBudgetInvite={acceptBudgetInvite}
                onDeclineBudgetInvite={declineBudgetInvite}
                onRemoveSharedBudgetMember={removeSharedBudgetMember}
                onDeleteSharedBudget={deleteSharedBudget}
                subscriptions={subscriptions}
                onAddSubscription={addSubscription}
                onRemoveSubscription={removeSubscription}
                onPostponeSubscription={postponeSubscription}
                budgets={budgets}
                onTestVoiceCommand={testVoiceCommand}
                automationRules={automationRules}
                onAddAutomationRule={addAutomationRule}
                onUpdateAutomationRule={updateAutomationRule}
                onDeleteAutomationRule={deleteAutomationRule}
                notificationSettings={notificationSettings}
                onUpdateNotificationSettings={setNotificationSettings}
                accounts={accounts}
                onAddAccount={addAccount}
                onUpdateAccountBalance={updateAccountBalance}
                onDeleteAccount={deleteAccount}
                transfers={transfers}
                onCreateTransfer={createTransfer}
                bankRules={bankRules}
                onAddBankRule={addBankRule}
                onUpdateBankRule={updateBankRule}
                onDeleteBankRule={deleteBankRule}
                bankImports={bankImports}
                onProcessBankFile={processBankFile}
                onImportBankTransactions={importBankTransactions}
                securitySettings={securitySettings}
                onUpdateSecuritySettings={setSecuritySettings}
                onAuthenticateWithBiometric={authenticateWithBiometric}
                onSetPinCode={setupPinCode}
                onToggleHiddenMode={toggleHiddenMode}
                performanceMetrics={performanceMetrics}
                onTrackScreenLoad={trackScreenLoad}
                onTrackError={trackError}
                onRunPerformanceTest={runPerformanceTest}
                onGeneratePerformanceReport={generatePerformanceReport}
              />
            ) : (
              <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {!showAddBudget && !showAddGoal && (
                <>
                {/* Offline durumu göstergesi */}
                {!isOnline && (
                  <View style={[styles.section, { backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.05)' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
                      <Text style={{ fontSize: 16, marginRight: 8 }}>📡</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, { color: '#ef4444' }]}>Offline Mod</Text>
                        <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                          {pendingSync.length} işlem bekliyor
                        </Text>
                      </View>
                      {pendingSync.length > 0 && (
                        <TouchableOpacity
                          onPress={syncPendingOperations}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                            backgroundColor: '#ef4444'
                          }}
                        >
                          <Text style={{ color: 'white', fontSize: 12 }}>Senkronize Et</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}

                {/* Widget ve Hızlı Ekleme */}
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Bugünkü Özet</Text>
                  
                  {/* Günlük özet kartları */}
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                    <View style={[styles.cardRow, { borderColor: themed.border, flex: 1, backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)' }]}>
                      <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                        <Text style={styles.iconText}>📈</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 14 }]}>Gelir</Text>
                        <Text style={[styles.cardSubtitle, { color: '#4cdf20', fontSize: 16, fontWeight: '700' }]}>
                          {formatAmount(getTodaySummary().income)} {currency}
                        </Text>
                      </View>
                    </View>
                    
                    <View style={[styles.cardRow, { borderColor: themed.border, flex: 1, backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.05)' }]}>
                      <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.1)' }]}>
                        <Text style={styles.iconText}>📉</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 14 }]}>Gider</Text>
                        <Text style={[styles.cardSubtitle, { color: '#ef4444', fontSize: 16, fontWeight: '700' }]}>
                          {formatAmount(getTodaySummary().expense)} {currency}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Hızlı ekleme butonları */}
                  <View style={{ marginBottom: 16 }}>
                    <Text style={[styles.inputLabel, { color: themed.textPrimary, marginBottom: 8 }]}>Hızlı Ekleme</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {quickActions.map((action) => (
                        <TouchableOpacity
                          key={action.id}
                          onPress={() => addQuickTransaction(action)}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: themed.border,
                            backgroundColor: themed.primary,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          <Text style={{ fontSize: 16 }}>{action.icon}</Text>
                          <Text style={{ color: '#000', fontWeight: '600', fontSize: 12 }}>
                            {action.name}
                          </Text>
                          <Text style={{ color: '#000', fontSize: 12 }}>
                            {action.amount}₺
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Haftalık özet */}
                  <View style={[styles.cardRow, { borderColor: themed.border, backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)' }]}>
                    <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                      <Text style={styles.iconText}>📊</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bu Hafta</Text>
                      <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                        Gelir: {formatAmount(getWeekSummary().income)} {currency} | 
                        Gider: {formatAmount(getWeekSummary().expense)} {currency} | 
                        Net: {formatAmount(getWeekSummary().net)} {currency}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Aylık Bütçeler</Text>
                  <View style={styles.sectionList}>
                    {budgets.map((b) => {
                      const catName = categories.find(c=>c.id===b.categoryId)?.name || b.title;
                      const spentTRY = transactions.filter(t => t.type==='Gider' && (t.category||'')===catName && getMonthKey(t.date)===getMonthKey(new Date().toISOString().slice(0,10))).reduce((s,t)=>s+(t.amountTRY||0),0);
                      const leftTRY = Math.max(0, (b.limitTRY||0) - spentTRY);
                      const warn = spentTRY >= (b.limitTRY||0) * budgetWarnPct;
                      const over = spentTRY >= (b.limitTRY||0);
                      return (
                        <View
                          key={b.id}
                          style={[
                            styles.cardRow,
                            { borderColor: themed.border, backgroundColor: themed.background },
                          ]}
                        >
                          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                            <Text style={styles.iconText}>{categories.find(c=>c.id===b.categoryId)?.emoji || '💸'}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                             <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{b.title}</Text>
                            <Text style={[styles.cardSubtitle, { color: warn ? (over ? 'red' : themed.textPrimary) : themed.textSecondary }]}>
                              {formatAmount(convertFromTRY(leftTRY, currency, rates), currency)} kaldı / limit {formatAmount(convertFromTRY(b.limitTRY||0, currency, rates), currency)}
                            </Text>
                            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 11 }]}>
                              {b.type === 'envelope' ? '📮 Zarf' : '📂 Kategori'} {b.rollover ? '• Artık devreder' : ''}
                            </Text>
                            {over && <Text style={{ color: 'red', fontSize: 12, fontWeight: '700' }}>Bütçe aşıldı!</Text>}
                            {!over && warn && <Text style={{ color: themed.textPrimary, fontSize: 12, fontWeight: '700' }}>%{Math.round(budgetWarnPct*100)} eşiğine yaklaşıldı</Text>}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
                    onPress={() => setShowAddBudget(true)}
                  > 
                    <Text style={styles.primaryBtnText}>Bütçe Ekle</Text>
                  </TouchableOpacity>
                </View>
                )}

                {!showAddBudget && !showAddGoal && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Birikim Hedefleri</Text>
                  <View style={styles.sectionList}>
                    {goals.map((g) => (
                      <View
                        key={g.id}
                        style={[
                          styles.cardRow,
                          { borderColor: themed.border, backgroundColor: themed.background },
                        ]}
                      >
                        <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                          <Text style={styles.iconText}>🎯</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{g.title}</Text>
                          <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                            {g.months} ayda {formatAmount(convertFromTRY(g.targetTRY, currency, rates), currency)} biriktir
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
                    onPress={() => setShowAddGoal(true)}
                  > 
                    <Text style={styles.primaryBtnText}>Hedef Ekle</Text>
                  </TouchableOpacity>
                </View>
                )}

                {showAddBudget && (
                  <AddBudgetForm themed={themed} isDark={effectiveDark} categories={categories} onCancel={() => setShowAddBudget(false)} onSave={({ title, amount, categoryId, type, rollover }) => {
                    const newItem = { id: String(Date.now()), title, categoryId, limitTRY: Number(amount), type: type || 'envelope', rollover: rollover || false };
                    setBudgets((prev) => [newItem, ...prev]);
                    setShowAddBudget(false);
                  }} />
                )}

                {showAddGoal && (
                  <AddGoalForm themed={themed} isDark={effectiveDark} onCancel={() => setShowAddGoal(false)} onSave={(title, amount, months) => {
                    const newItem = { id: String(Date.now()), title, targetTRY: Number(amount), months: Number(months) };
                    setGoals((prev) => [newItem, ...prev]);
                    setShowAddGoal(false);
                  }} />
                )}

                <RecurringSection themed={themed} isDark={effectiveDark} categories={categories} />
                </>
                )}
              </ScrollView>
            )}
            <BottomNav active={activeTab} onChange={setActiveTab} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

// Sesli Komut Fonksiyonları
const VoiceCommandHandler = {
  // Sesli komut ile gider ekleme
  addExpenseByVoice: async (amount, category, note = '') => {
    try {
      // Tutarı sayıya çevir
      const numericAmount = parseFloat(amount.replace(/[^\d.,]/g, '').replace(',', '.'));
      
      if (isNaN(numericAmount) || numericAmount <= 0) {
        await Speech.speak('Geçersiz tutar. Lütfen tekrar deneyin.');
        return false;
      }

      // Kategoriyi bul veya varsayılan olarak ayarla
      const validCategory = category || 'Diğer';
      
      // Yeni işlem oluştur
      const newTransaction = {
        id: String(Date.now()),
        type: 'Gider',
        amountTRY: numericAmount,
        category: validCategory,
        description: note || `${validCategory} harcaması`,
        date: new Date().toISOString().slice(0, 10),
        source: 'voice_command'
      };

      // Başarılı sesli yanıt
      await Speech.speak(`${numericAmount} TL ${validCategory} harcaman eklendi.`);
      
      return newTransaction;
    } catch (error) {
      await Speech.speak('Harcama eklenirken bir hata oluştu.');
      return false;
    }
  },

  // Deep Link ile gider ekleme (Android/iOS)
  addExpenseByDeepLink: async (url) => {
    try {
      // URL'yi parse et
      const urlObj = new URL(url);
      if (urlObj.host === 'add-expense') {
        const params = new URLSearchParams(urlObj.search);
        const amount = params.get('amount');
        const category = params.get('category');
        const note = params.get('note');
        return await VoiceCommandHandler.addExpenseByVoice(amount, category, note);
      }
      return false;
    } catch (error) {
      console.error('Deep link hatası:', error);
      return false;
    }
  },

  // Siri Shortcuts için iOS entegrasyonu
  setupSiriShortcuts: async () => {
    if (Platform.OS === 'ios') {
      try {
        // iOS için Siri Shortcuts kurulumu
        const shortcutData = {
          title: 'Gider Ekle',
          subtitle: 'Bütçe uygulamasında harcama ekle',
          userInfo: {
            action: 'add-expense'
          },
          phrase: 'Gider ekle',
          suggestedInvocationPhrase: 'Hey Siri, gider ekle'
        };
        
        // Siri Shortcuts API'si burada kullanılacak
        console.log('Siri Shortcuts kurulumu:', shortcutData);
        
        // Kullanıcıya rehber göster
        Alert.alert(
          'Siri Shortcuts Kurulumu',
          'iOS Ayarlar > Siri & Arama > Kısayollar > Bütçe Uygulaması\'ndan "Gider Ekle" kısayolunu ekleyebilirsiniz.\n\nÖrnek: "Hey Siri, 50 lira yemek harcaması ekle"',
          [{ text: 'Tamam' }]
        );
      } catch (error) {
        console.error('Siri Shortcuts kurulum hatası:', error);
      }
    }
  },

  // Google App Actions için Android entegrasyonu
  setupGoogleActions: async () => {
    if (Platform.OS === 'android') {
      try {
        // Android için Google App Actions kurulumu
        const actionData = {
          action: 'actions.intent.ADD_EXPENSE',
          parameters: {
            amount: 'number',
            category: 'string',
            note: 'string'
          }
        };
        
        console.log('Google App Actions kurulumu:', actionData);
        
        // Kullanıcıya rehber göster
        Alert.alert(
          'Google Assistant Kurulumu',
          'Android cihazında Google Assistant ile şu komutları kullanabilirsiniz:\n\n• "Bütçe uygulamasında 50 lira yemek harcaması ekle"\n• "Gider ekle: 100 TL market"\n• "Harcama kaydet: 25 TL kahve"',
          [{ text: 'Tamam' }]
        );
      } catch (error) {
        console.error('Google App Actions kurulum hatası:', error);
      }
    }
  },

  // Sesli komut test fonksiyonu
  testVoiceCommand: async (amount, category, note) => {
    const result = await VoiceCommandHandler.addExpenseByVoice(amount, category, note);
    return result;
  },

  // Deep link listener kurulumu
  setupDeepLinkListener: (onExpenseAdded) => {
    const handleDeepLink = (url) => {
      VoiceCommandHandler.addExpenseByDeepLink(url).then((transaction) => {
        if (transaction && onExpenseAdded) {
          onExpenseAdded(transaction);
        }
      });
    };

    // Mevcut URL'i kontrol et
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    // Yeni URL'leri dinle
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return subscription;
  }
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerBackBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  headerBackText: {
    fontSize: 28,
    color: COLORS.textDarkOnLight,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textDarkOnLight,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionList: {
    gap: 8,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textDarkOnLight,
  },
  cardSubtitle: {
    fontSize: 13,
    marginTop: 2,
    color: 'rgba(21,33,17,0.7)',
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  formGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputPrefix: {
    marginRight: 8,
    fontWeight: '700',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  switchBox: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    justifyContent: 'center',
  },
  switchDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  bottomNavWrapper: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(76,223,32,0.2)',
    paddingVertical: 8,
    backgroundColor: 'transparent',
  },
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconEmoji: {
    fontSize: 18,
    marginBottom: 4,
    opacity: 0.7,
  },
  navIconEmojiActive: {
    opacity: 1,
  },
  navLabel: {
    fontSize: 11,
    color: 'rgba(21,33,17,0.7)',
    fontWeight: '600',
  },
  navLabelActive: {
    color: COLORS.primary,
  },
});
