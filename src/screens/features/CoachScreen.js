import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { styles } from '../../constants/styles';
import { 
  buildInsights, 
  analyzeSpendingHabits, 
  predictNextMonthSpending, 
  detectAnomalies, 
  generateSavingsAdvice 
} from '../../utils/analytics/ai';
import { formatAmount, convertFromTRY } from '../../utils/helpers';
import { useLanguage } from '../../context/AppContext';

export default function CoachScreen({ themed, isDark, transactions, currency, rates, budgets = [], onUpdateBudget }) {
  const { t } = useLanguage();
  const insights = useMemo(() => buildInsights(transactions || []), [transactions]);
  
  // 🤖 AI Analizleri
  const spendingHabits = useMemo(() => analyzeSpendingHabits(transactions || []), [transactions]);
  const prediction = useMemo(() => predictNextMonthSpending(transactions || []), [transactions]);
  const anomalies = useMemo(() => detectAnomalies(transactions || []), [transactions]);
  const savingsAdvice = useMemo(() => generateSavingsAdvice(transactions || [], budgets), [transactions, budgets]);

  // Basit bütçe önerisi: son 3 ay ortalama gideri kategori bazlı paylaştır
  const avgExpense = useMemo(() => {
    const byMonth = new Map();
    for (const tx of transactions || []) {
      const ym = (tx.date || '').slice(0,7);
      if (!ym) continue;
      if (!byMonth.has(ym)) byMonth.set(ym, 0);
      if (tx.type === 'Gider') byMonth.set(ym, byMonth.get(ym) + (tx.amountTRY || 0));
    }
    const vals = Array.from(byMonth.values());
    if (!vals.length) return 0;
    const last3 = vals.slice(-3);
    const sum = last3.reduce((a,b)=>a+b,0);
    return sum / last3.length;
  }, [transactions]);

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>🤖 AI Finans Koçu</Text>
        <Text style={{ color: themed.textSecondary, marginBottom: 16 }}>
          Yapay zeka destekli kişisel finans analizi ve önerileri
        </Text>

        {/* 🔮 Tahminleme */}
        {prediction && (
          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12 }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>🔮</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gelecek Ay Tahmini</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                Yaklaşık {formatAmount(convertFromTRY(prediction.predicted, currency, rates), currency)} harcayacaksınız
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Güven: %{Math.round(prediction.confidence * 100)} • Trend: {prediction.trend}
              </Text>
            </View>
          </View>
        )}

        {/* 📊 Harcama Alışkanlıkları */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 12 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>📊</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Harcama Alışkanlıkları</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              En çok harcama: {spendingHabits.mostExpensiveDay} günleri, {spendingHabits.mostExpensiveHour}
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Top kategori: {spendingHabits.topCategories[0]?.category || 'Veri yok'}
            </Text>
          </View>
        </View>

        {/* ⚠️ Anomali Uyarıları */}
        {anomalies.length > 0 && (
          <View style={[styles.cardRow, { borderColor: '#ff6b6b', marginBottom: 12 }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(255,107,107,0.2)' : 'rgba(255,107,107,0.1)' }]}>
              <Text style={styles.iconText}>⚠️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: '#ff6b6b' }]}>Olağandışı Harcama Tespit Edildi</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {anomalies[0].category} kategorisinde normalin üzerinde harcama: {formatAmount(convertFromTRY(anomalies[0].amount, currency, rates), currency)}
              </Text>
            </View>
          </View>
        )}

        {/* 💡 Akıllı Tasarruf Önerileri */}
        {savingsAdvice.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary, fontSize: 16, marginBottom: 8 }]}>💡 Tasarruf Önerileri</Text>
            {savingsAdvice.slice(0, 2).map((advice, index) => (
              <View key={index} style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}>
                <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(255,193,7,0.2)' : 'rgba(255,193,7,0.1)' }]}>
                  <Text style={styles.iconText}>💰</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 14 }]}>{advice.category}</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    {advice.suggestion} {formatAmount(convertFromTRY(advice.potentialSaving, currency, rates), currency)} tasarruf edebilirsiniz
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Kullanım Rehberi */}
        <View style={{ gap: 8, marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Nasıl Kullanılır?</Text>
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>1) İşlem Ekle</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>İşlemler sekmesinde formu doldur ya da “Serbest Metin (NLP)” kutusuna örn. "Dün Starbucks 75 TL" yaz.</Text>
            </View>
          </View>
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>2) Raporları İncele</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Raporlar sekmesinde grafik türünü (Nakit Akışı/Kümülatif/Kategori/Tahmin) değiştir, dönem seç.</Text>
            </View>
          </View>
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>3) Akıllı Özetler ve Uyarılar</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Trendleri ve olası anomali uyarılarını oku; tasarruf önerilerini uygula.</Text>
            </View>
          </View>
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>4) Koç Önerilerini Uygula</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>“Öneriyi Uygula” butonu ile bütçe limitini tek dokunuşla güncelle.</Text>
            </View>
          </View>
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>5) Senkron ve Giriş</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Ayarlar’dan giriş yap, bulutla senkronize et; CSV/OFX metnini işlemlere içe aktar.</Text>
            </View>
          </View>
        </View>

        {/* İçgörüler */}
        <View style={{ gap: 8, marginBottom: 16 }}>
          {insights.highlights.concat(insights.suggestions).length === 0 ? (
            <Text style={{ color: themed.textSecondary }}>Yeterli veri yok.</Text>
          ) : (
            insights.highlights.concat(insights.suggestions).map((msg, idx) => (
              <View key={idx} style={[styles.cardRow, { borderColor: themed.border }]}>
                <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                  <Text style={styles.iconText}>🤖</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>{msg}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Bütçe Önerisi */}
        <View style={[styles.cardRow, { borderColor: themed.border }]}> 
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>📅</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Yeni Ay İçin Bütçe</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Önerilen toplam gider limiti: {formatAmount(convertFromTRY(avgExpense, currency, rates), currency)}
            </Text>
          </View>
          {onUpdateBudget && budgets?.length ? (
            <TouchableOpacity
              onPress={() => {
                // Basit uygulama: En yüksek limitli bütçeyi önerilen toplamla güncelle
                const target = [...budgets].sort((a,b)=> (b.limitTRY||0)-(a.limitTRY||0))[0];
                if (target) {
                  onUpdateBudget(target.id, { limitTRY: Math.round(avgExpense) });
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: themed.primary, height: 36, alignSelf: 'center' }]}
            >
              <Text style={styles.primaryBtnText}>Öneriyi Uygula</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}


