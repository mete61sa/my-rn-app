import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { parseExpenseFreeText, guessCategory } from '../../utils/analytics/ai';
import { formatAmount, convertFromTRY } from '../../utils/helpers';
import { styles } from '../../constants/styles';
import { useApp } from '../../context/AppContext';
import AccountSelector from '../../components/forms/AccountSelector';

export default function TransactionsScreen({ 
  themed, 
  isDark, 
  transactions, 
  currency, 
  rates, 
  onAdd, 
  categories, 
  largeExpenseThresholdTRY 
}) {
  const { accounts, getDefaultAccount } = useApp();
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0,7));
  const [typeFilter, setTypeFilter] = useState('Tümü');
  const [sortBy, setSortBy] = useState('Tarih (Yeni)');
  const [searchQuery, setSearchQuery] = useState('');

  const changeMonth = (delta) => {
    const [y, m] = selectedMonth.split('-').map((v) => parseInt(v,10));
    const d = new Date(y, m-1+delta, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  };

  // Filter transactions
  let monthTx = transactions.filter((t) => (t.date||'').slice(0,7) === selectedMonth);
  
  if (searchQuery.trim()) {
    monthTx = monthTx.filter(t => 
      (t.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.category || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  }
  
  monthTx = monthTx.filter((t) => typeFilter === 'Tümü' ? true : t.type === typeFilter);

  const sortedTx = [...monthTx].sort((a,b) => {
    if (sortBy === 'Tarih (Yeni)') return (b.date||'').localeCompare(a.date||'');
    return (b.amountTRY||0) - (a.amountTRY||0);
  });

  const incomeTRY = monthTx.filter(t=>t.type==='Gelir').reduce((s,t)=>s+(t.amountTRY||0),0);
  const expenseTRY = monthTx.filter(t=>t.type==='Gider').reduce((s,t)=>s+(t.amountTRY||0),0);
  const netTRY = incomeTRY - expenseTRY;

  return (
    <ScrollView 
      contentContainerStyle={styles.scrollContent} 
      showsVerticalScrollIndicator={true}
      style={{ backgroundColor: themed.background }}
      horizontal={false}
      pagingEnabled={false}
      keyboardShouldPersistTaps="always"
      keyboardDismissMode="on-drag"
      scrollEventThrottle={16}
      onScroll={(event) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        console.log('Transactions screen scroll offset:', offsetY);
      }}
      showsHorizontalScrollIndicator={false}
      bounces={true}
      alwaysBounceVertical={true}
    >
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>İşlem Ekle</Text>
        <AddTransactionForm 
          themed={themed} 
          isDark={isDark} 
          onAdd={onAdd} 
          currency={currency} 
          rates={rates} 
          categories={categories}
          accounts={accounts}
          getDefaultAccount={getDefaultAccount}
        />
        {/* Banka CSV/OFX içe aktarma (metin yapıştır) */}
        <View style={{ marginTop: 12 }}>
          <Text style={[styles.sectionSubtitle, { color: themed.textPrimary }]}>CSV/OFX İçe Aktar (metin)</Text>
          <ImportText themed={themed} isDark={isDark} onImported={(rows)=>{
            rows.forEach(onAdd);
          }} />
        </View>
      </View>

      <View style={styles.section}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <TouchableOpacity onPress={() => changeMonth(-1)} style={[styles.switchBox, { width: 36, height: 36 }]}>
            <Text style={{ textAlign: 'center' }}>‹</Text>
          </TouchableOpacity>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{selectedMonth}</Text>
          <TouchableOpacity onPress={() => changeMonth(1)} style={[styles.switchBox, { width: 36, height: 36 }]}>
            <Text style={{ textAlign: 'center' }}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Arama Çubuğu */}
        <View style={[styles.input, { backgroundColor: isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)', marginBottom: 12 }]}>
          <TextInput
            style={[styles.textInput, { color: themed.textPrimary, flex: 1 }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="İşlem ara..."
            placeholderTextColor={themed.textSecondary}
          />
        </View>

        {/* Filtreler */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 12 }}>
          {['Tümü', 'Gelir', 'Gider'].map((type) => (
            <TouchableOpacity
              key={type}
              onPress={() => setTypeFilter(type)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                marginHorizontal: 4,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border,
                backgroundColor: typeFilter === type ? themed.primary : 'transparent',
              }}
            >
              <Text style={{ color: typeFilter === type ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Sıralama */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 16 }}>
          {['Tarih (Yeni)', 'Tutar (Azalan)'].map((sort) => (
            <TouchableOpacity
              key={sort}
              onPress={() => setSortBy(sort)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                marginHorizontal: 4,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border,
                backgroundColor: sortBy === sort ? themed.primary : 'transparent',
              }}
            >
              <Text style={{ color: sortBy === sort ? '#000' : themed.textPrimary, fontWeight: '700', fontSize: 12 }}>
                {sort}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Özet */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>➕</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gelir</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {formatAmount(convertFromTRY(incomeTRY, currency, rates), currency)}
              </Text>
            </View>
          </View>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border }]}>
            <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
              <Text style={styles.iconText}>➖</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Gider</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {formatAmount(convertFromTRY(expenseTRY, currency, rates), currency)}
              </Text>
            </View>
          </View>
        </View>
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 16 }]}>
          <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
            <Text style={styles.iconText}>∑</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Net</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              {formatAmount(convertFromTRY(netTRY, currency, rates), currency)}
            </Text>
          </View>
        </View>

        {/* İşlem Listesi */}
        <Text style={[styles.sectionSubtitle, { color: themed.textPrimary }]}>İşlemler</Text>
        <View style={{ gap: 8 }}>
          {sortedTx.length === 0 ? (
            <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
              Bu ay için işlem bulunamadı.
            </Text>
          ) : (
            sortedTx.map((tx) => (
              <View key={tx.id} style={[styles.cardRow, { borderColor: themed.border }]}>
                <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(76,223,32,0.2)' : 'rgba(76,223,32,0.1)' }]}>
                  <Text style={styles.iconText}>{tx.type === 'Gelir' ? '➕' : '➖'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>
                    {tx.description || 'İşlem'}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                    {tx.category} • {tx.date}
                  </Text>
                </View>
                <Text style={[styles.cardTitle, { 
                  color: tx.type === 'Gelir' ? '#4cdf20' : '#ff6b6b',
                  textAlign: 'right'
                }]}>
                  {tx.type === 'Gelir' ? '+' : '-'}{formatAmount(convertFromTRY(tx.amountTRY, currency, rates), currency)}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}
function ImportText({ themed, isDark, onImported }) {
  const [text, setText] = useState('');
  const parse = async () => {
    try {
      const res = await fetch('http://localhost:4000/bank/import', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ text }) });
      const j = await res.json();
      if (j.ok) onImported(j.transactions || []);
    } catch {}
  };
  return (
    <View style={{ gap: 8 }}>
      <TextInput
        style={[styles.input, { color: themed.textPrimary, height: 100, textAlignVertical: 'top' }]}
        value={text}
        onChangeText={setText}
        placeholder="CSV/OFX metnini buraya yapıştırın"
        placeholderTextColor={themed.textSecondary}
        multiline
      />
      <TouchableOpacity onPress={parse} style={[styles.primaryBtn, { backgroundColor: themed.primary }]}>
        <Text style={styles.primaryBtnText}>İçe Aktar</Text>
      </TouchableOpacity>
    </View>
  );
}


// Basit işlem ekleme formu
function AddTransactionForm({ themed, isDark, onAdd, currency, rates, categories, accounts, getDefaultAccount }) {
  const [type, setType] = useState('Gider');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories?.[0]?.name || 'Diğer');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [freeText, setFreeText] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState(() => {
    const defaultAccount = getDefaultAccount();
    return defaultAccount?.id || '';
  });

  const handleSubmit = () => {
    if (!amount || !description || !selectedAccountId) return;
    
    const amountTRY = parseFloat(amount);
    if (isNaN(amountTRY)) return;

    onAdd({
      type,
      amountTRY,
      description,
      category,
      date,
      accountId: selectedAccountId,
    });

    // Formu temizle
    setAmount('');
    setDescription('');
  };

  return (
    <View style={{ gap: 12 }}>
      {/* Serbest Metin Girişi */}
      <View style={{ gap: 8 }}>
        <Text style={[styles.sectionSubtitle, { color: themed.textPrimary }]}>Serbest Metin (NLP)</Text>
        <TextInput
          style={[styles.input, { color: themed.textPrimary }]}
          value={freeText}
          onChangeText={setFreeText}
          placeholder="Örn: Dün Starbucks 75 TL"
          placeholderTextColor={themed.textSecondary}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            onPress={() => {
              if (!freeText.trim()) return;
              const parsed = parseExpenseFreeText(freeText);
              if (parsed.amountTRY != null) setAmount(String(parsed.amountTRY));
              if (parsed.description) setDescription(parsed.description);
              if (parsed.category) setCategory(parsed.category);
              if (parsed.date) setDate(parsed.date);
              if (parsed.type) setType(parsed.type);
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary, flex: 1 }]}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            delayPressIn={0}
            pressRetentionOffset={{ top: 16, bottom: 16, left: 16, right: 16 }}
          >
            <Text style={styles.primaryBtnText}>Metni Ayrıştır</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              // Açıklama veya serbest metinden kural tabanlı kategori öner
              const text = (description && description.trim()) || (freeText && freeText.trim()) || '';
              if (!text) return;
              const suggested = guessCategory(text);
              setCategory(suggested);
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            delayPressIn={0}
            pressRetentionOffset={{ top: 16, bottom: 16, left: 16, right: 16 }}
          >
            <Text style={styles.primaryBtnText}>Kategori Öner</Text>
          </TouchableOpacity>
        </View>
      </View>
      {/* Tip Seçimi */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {['Gelir', 'Gider'].map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setType(t)}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: type === t ? themed.primary : 'transparent',
              alignItems: 'center',
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            delayPressIn={0}
            pressRetentionOffset={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={{ color: type === t ? '#000' : themed.textPrimary, fontWeight: '700' }}>
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tutar */}
      <TextInput
        style={[styles.input, { color: themed.textPrimary }]}
        value={amount}
        onChangeText={setAmount}
        placeholder="Tutar"
        placeholderTextColor={themed.textSecondary}
        keyboardType="numeric"
      />

      {/* Açıklama */}
      <TextInput
        style={[styles.input, { color: themed.textPrimary }]}
        value={description}
        onChangeText={setDescription}
        placeholder="Açıklama"
        placeholderTextColor={themed.textSecondary}
      />

      {/* Kategori */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {categories?.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            onPress={() => setCategory(cat.name)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: themed.border,
              backgroundColor: category === cat.name ? themed.primary : 'transparent',
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            delayPressIn={0}
            pressRetentionOffset={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={{ color: category === cat.name ? '#000' : themed.textPrimary, fontSize: 12 }}>
              {cat.emoji} {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Hesap Seçimi */}
      <View style={{ gap: 8 }}>
        <Text style={[styles.sectionSubtitle, { color: themed.textPrimary }]}>Hesap</Text>
        <AccountSelector
          selectedAccountId={selectedAccountId}
          onSelectAccount={(account) => setSelectedAccountId(account.id)}
          accounts={accounts}
          themed={themed}
          isDark={isDark}
          placeholder="Hesap seçin"
        />
      </View>

      {/* Tarih */}
      <TextInput
        style={[styles.input, { color: themed.textPrimary }]}
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={themed.textSecondary}
      />

      {/* Ekle Butonu */}
      <TouchableOpacity
        onPress={handleSubmit}
        style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        delayPressIn={0}
        pressRetentionOffset={{ top: 16, bottom: 16, left: 16, right: 16 }}
      >
        <Text style={styles.primaryBtnText}>İşlem Ekle</Text>
      </TouchableOpacity>
    </View>
  );
}
