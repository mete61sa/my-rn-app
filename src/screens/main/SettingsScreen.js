import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Switch, Alert, Modal } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/AppContext';
import { styles } from '../../constants/styles';
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS, ACCOUNT_TYPE_ICONS } from '../../utils/AccountManager';
import { formatAmount } from '../../utils/helpers';
import AccountTransfer from '../../components/forms/AccountTransfer';

export default function SettingsScreen({ 
  themed, 
  isDark, 
  currency, 
  onChangeCurrency, 
  themeMode, 
  onChangeThemeMode, 
  rates, 
  onChangeRates, 
  categories, 
  onAddCategory, 
  onRemoveCategory,
  onResetData,
  onShowOnboarding
}) {
  const { 
    userEmail, 
    setUserEmail, 
    userPhone, 
    setUserPhone, 
    hydrateApp, 
    signOut,
    accounts,
    addAccount,
    updateAccount,
    deleteAccount,
    transferBetweenAccounts,
    getAccountStats
  } = useApp();
  const { t, language, changeLanguage, getAvailableLanguages } = useLanguage();
  const [emailDraft, setEmailDraft] = useState(userEmail || '');
  const [phoneDraft, setPhoneDraft] = useState(userPhone || '');
  
  // Hesap yönetimi state'leri
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState(ACCOUNT_TYPES.CASH);
  const [newAccountBalance, setNewAccountBalance] = useState('');
  const [newAccountColor, setNewAccountColor] = useState('#2196F3');

  const currencies = ['TL', 'USD', 'EUR'];
  const themeModes = [
    { value: 'light', label: t('light') },
    { value: 'dark', label: t('dark') },
    { value: 'system', label: t('system') }
  ];
  const availableLanguages = getAvailableLanguages();

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    
    onAddCategory({
      id: String(Date.now()),
      name: newCatName.trim(),
      emoji: newCatEmoji,
    });
    
    setNewCatName('');
    setNewCatEmoji('📦');
  };

  const handleResetData = () => {
    Alert.alert(
      t('resetData'),
      t('resetDataConfirm'),
      [
        { text: t('cancel'), style: 'cancel' },
        { 
          text: t('resetData'), 
          style: 'destructive',
          onPress: () => {
            onResetData();
            Alert.alert(t('success'), t('resetDataSuccess'));
          }
        }
      ]
    );
  };

  const [newCatName, setNewCatName] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('📦');

  // Hesap yönetimi fonksiyonları
  const handleAddAccount = async () => {
    if (!newAccountName.trim()) {
      Alert.alert('Hata', 'Hesap adı gerekli');
      return;
    }

    try {
      await addAccount({
        name: newAccountName.trim(),
        type: newAccountType,
        balance: parseFloat(newAccountBalance) || 0,
        color: newAccountColor,
        currency: currency
      });
      
      setNewAccountName('');
      setNewAccountBalance('');
      setNewAccountType(ACCOUNT_TYPES.CASH);
      setNewAccountColor('#2196F3');
      setShowAccountModal(false);
      
      Alert.alert('Başarılı', 'Hesap eklendi');
    } catch (error) {
      Alert.alert('Hata', error.message);
    }
  };

  const handleEditAccount = (account) => {
    setEditingAccount(account);
    setNewAccountName(account.name);
    setNewAccountType(account.type);
    setNewAccountBalance(account.balance.toString());
    setNewAccountColor(account.color);
    setShowAccountModal(true);
  };

  const handleUpdateAccount = async () => {
    if (!editingAccount || !newAccountName.trim()) {
      Alert.alert('Hata', 'Hesap adı gerekli');
      return;
    }

    try {
      await updateAccount(editingAccount.id, {
        name: newAccountName.trim(),
        type: newAccountType,
        balance: parseFloat(newAccountBalance) || 0,
        color: newAccountColor
      });
      
      setEditingAccount(null);
      setNewAccountName('');
      setNewAccountBalance('');
      setNewAccountType(ACCOUNT_TYPES.CASH);
      setNewAccountColor('#2196F3');
      setShowAccountModal(false);
      
      Alert.alert('Başarılı', 'Hesap güncellendi');
    } catch (error) {
      Alert.alert('Hata', error.message);
    }
  };

  const handleDeleteAccount = async (account) => {
    Alert.alert(
      'Hesap Sil',
      `${account.name} hesabını silmek istediğinizden emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount(account.id);
              Alert.alert('Başarılı', 'Hesap silindi');
            } catch (error) {
              Alert.alert('Hata', error.message);
            }
          }
        }
      ]
    );
  };

  const accountStats = getAccountStats();

  return (
    <ScrollView 
      contentContainerStyle={styles.scrollContent} 
      showsVerticalScrollIndicator={true}
      style={{ backgroundColor: themed.background }}
      horizontal={false}
      pagingEnabled={false}
      scrollEventThrottle={16}
      onScroll={(event) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        console.log('Settings screen scroll offset:', offsetY);
      }}
      showsHorizontalScrollIndicator={false}
      bounces={true}
      alwaysBounceVertical={true}
    >
      {/* E-posta Yönetimi */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{t('sessionInfo')}</Text>
        {(userEmail || userPhone) ? (
          <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 8 }]}> 
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>{t('signedIn')}</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {userEmail ? `${t('email')}: ${userEmail}` : ''} {userPhone ? ` • ${t('phone')}: ${userPhone}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              onPress={signOut}
              style={[styles.primaryBtn, { backgroundColor: isDark ? 'rgba(255,107,107,0.3)' : 'rgba(255,107,107,0.2)' }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#000' }]}>{t('logout')}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        <TextInput
          style={[styles.input, { color: themed.textPrimary, marginBottom: 8 }]}
          value={emailDraft}
          onChangeText={setEmailDraft}
          placeholder="ornek@gmail.com"
          placeholderTextColor={themed.textSecondary}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <TouchableOpacity
            onPress={async () => {
              try {
                const v = (emailDraft||'').trim();
                if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/i.test(v)) return;
                await fetch('http://localhost:4000/auth/request-email-otp', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ email: v }) });
                Alert.alert('Gönderildi', 'E-posta OTP gönderildi.');
              } catch {}
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
          >
            <Text style={styles.primaryBtnText}>E-posta OTP Gönder</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={[styles.input, { color: themed.textPrimary, marginBottom: 8 }]}
          value={phoneDraft}
          onChangeText={setPhoneDraft}
          placeholder="5xx xxx xx xx"
          placeholderTextColor={themed.textSecondary}
          keyboardType="phone-pad"
        />
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <TouchableOpacity
            onPress={async () => {
              try {
                const p = (phoneDraft||'').replace(/\D/g,'');
                if (p.length < 10) return;
                await fetch('http://localhost:4000/auth/request-phone-otp', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ phone: p }) });
                Alert.alert('Gönderildi', 'SMS OTP gönderildi.');
              } catch {}
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
          >
            <Text style={styles.primaryBtnText}>SMS OTP Gönder</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            onPress={() => {
              const emailOk = /^[^@\s]+@gmail\.com$/i.test((emailDraft||'').trim());
              const phoneOk = ((phoneDraft||'').replace(/\D/g,'').length >= 10);
              if (emailOk) setUserEmail((emailDraft||'').trim());
              if (phoneOk) setUserPhone((phoneDraft||'').replace(/\D/g,''));
              if (!emailOk || !phoneOk) Alert.alert('Uyarı', 'Geçerli Gmail ve telefon giriniz.');
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
          >
            <Text style={styles.primaryBtnText}>Kaydet</Text>
          </TouchableOpacity>
          {(userEmail || userPhone) ? (
            <TouchableOpacity
              onPress={signOut}
              style={[styles.primaryBtn, { backgroundColor: isDark ? 'rgba(255,107,107,0.3)' : 'rgba(255,107,107,0.2)' }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#000' }]}>Kaldır</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Dil Seçimi */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{t('language')}</Text>
        <View style={{ gap: 8 }}>
          {availableLanguages.map((lang) => (
            <TouchableOpacity
              key={lang.code}
              onPress={() => changeLanguage(lang.code)}
              style={[styles.cardRow, { borderColor: themed.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{lang.name}</Text>
              </View>
              {language === lang.code && (
                <Text style={{ color: themed.primary, fontWeight: '700' }}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Para Birimi */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{t('currency')}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {currencies.map((curr) => (
            <TouchableOpacity
              key={curr}
              onPress={() => onChangeCurrency(curr)}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: themed.border,
                backgroundColor: currency === curr ? themed.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{ color: currency === curr ? '#000' : themed.textPrimary, fontWeight: '700' }}>
                {curr}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tema */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{t('theme')}</Text>
        <View style={{ gap: 8 }}>
          {themeModes.map((mode) => (
            <TouchableOpacity
              key={mode.value}
              onPress={() => onChangeThemeMode(mode.value)}
              style={[styles.cardRow, { borderColor: themed.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{mode.label}</Text>
              </View>
              {themeMode === mode.value && (
                <Text style={{ color: themed.primary, fontWeight: '700' }}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Kategoriler */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{t('categories')}</Text>
        <View style={{ gap: 12, marginBottom: 16 }}>
          <TextInput
            style={[styles.input, { color: themed.textPrimary }]}
            value={newCatName}
            onChangeText={setNewCatName}
            placeholder={t('categoryName')}
            placeholderTextColor={themed.textSecondary}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[styles.input, { color: themed.textPrimary, flex: 1 }]}
              value={newCatEmoji}
              onChangeText={setNewCatEmoji}
              placeholder={t('emoji')}
              placeholderTextColor={themed.textSecondary}
              maxLength={2}
            />
            <TouchableOpacity
              onPress={handleAddCategory}
              style={[styles.primaryBtn, { backgroundColor: themed.primary, paddingHorizontal: 16 }]}
            >
              <Text style={styles.primaryBtnText}>{t('add')}</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          {categories?.map((cat) => (
            <View key={cat.id} style={[styles.cardRow, { borderColor: themed.border }]}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ marginRight: 8 }}>{cat.emoji}</Text>
                <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{cat.name}</Text>
              </View>
              <TouchableOpacity
                onPress={() => onRemoveCategory(cat.id)}
                style={{ padding: 8 }}
              >
                <Text style={{ color: '#ff6b6b', fontWeight: '700' }}>{t('delete')}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>

      {/* Kur Ayarları */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{t('exchangeRates')}</Text>
        <View style={{ gap: 12 }}>
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>USD/TRY</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {rates?.USD || 30}
              </Text>
            </View>
            <TextInput
              style={[styles.input, { color: themed.textPrimary, width: 80, textAlign: 'center' }]}
              value={String(rates?.USD || 30)}
              onChangeText={(text) => {
                const value = parseFloat(text);
                if (!isNaN(value)) {
                  onChangeRates({ ...rates, USD: value });
                }
              }}
              keyboardType="numeric"
            />
          </View>
          <View style={[styles.cardRow, { borderColor: themed.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>EUR/TRY</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {rates?.EUR || 33}
              </Text>
            </View>
            <TextInput
              style={[styles.input, { color: themed.textPrimary, width: 80, textAlign: 'center' }]}
              value={String(rates?.EUR || 33)}
              onChangeText={(text) => {
                const value = parseFloat(text);
                if (!isNaN(value)) {
                  onChangeRates({ ...rates, EUR: value });
                }
              }}
              keyboardType="numeric"
            />
          </View>
        </View>
      </View>

      {/* Hesap Yönetimi */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Hesap Yönetimi</Text>
        
        {/* Hesap Özeti */}
        <View style={[styles.cardRow, { borderColor: themed.border, marginBottom: 16 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Toplam Net Varlık</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              {formatAmount(accountStats.totalNetWorth, currency)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Hesap Sayısı</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              {accountStats.totalAccounts}
            </Text>
          </View>
        </View>

        {/* Hesap Listesi */}
        <View style={{ gap: 8, marginBottom: 16 }}>
          {accounts.map((account) => (
            <View key={account.id} style={[styles.cardRow, { borderColor: themed.border }]}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: account.color,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12
                  }}
                >
                  <Text style={{ fontSize: 16 }}>
                    {ACCOUNT_TYPE_ICONS[account.type] || '💳'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>
                    {account.name}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                    {ACCOUNT_TYPE_LABELS[account.type]} • {formatAmount(account.balance, account.currency)}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => handleEditAccount(account)}
                  style={{ padding: 8 }}
                >
                  <Text style={{ color: themed.primary, fontWeight: '700' }}>Düzenle</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDeleteAccount(account)}
                  style={{ padding: 8 }}
                >
                  <Text style={{ color: '#ff6b6b', fontWeight: '700' }}>Sil</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* Hesap İşlemleri */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          <TouchableOpacity
            onPress={() => {
              setEditingAccount(null);
              setNewAccountName('');
              setNewAccountBalance('');
              setNewAccountType(ACCOUNT_TYPES.CASH);
              setNewAccountColor('#2196F3');
              setShowAccountModal(true);
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary, flex: 1 }]}
          >
            <Text style={styles.primaryBtnText}>Hesap Ekle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowTransferModal(true)}
            style={[styles.primaryBtn, { backgroundColor: '#4CAF50', flex: 1 }]}
          >
            <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>Transfer</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Veri Yönetimi */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>{t('dataManagement')}</Text>
        <View style={{ gap: 8 }}>
          {/* Supabase Login/Logout */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              onPress={async () => {
                const email = (emailDraft||'').trim();
                const pass = 'Password1!';
                if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/i.test(email)) { Alert.alert('Uyarı','Geçerli e-posta giriniz'); return; }
                // Mock authentication
                if (email) {
                  setUserEmail(email);
                  Alert.alert('Giriş', 'Mock oturum açıldı');
                } else {
                  Alert.alert('Uyarı', 'Geçerli e-posta giriniz');
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
            >
              <Text style={styles.primaryBtnText}>Supabase Giriş</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                // Mock sign out
                setUserEmail('');
                setUserPhone('');
                Alert.alert('Çıkış', 'Mock oturum kapatıldı');
              }}
              style={[styles.primaryBtn, { backgroundColor: isDark ? 'rgba(255,107,107,0.3)' : 'rgba(255,107,107,0.2)' }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#000' }]}>Supabase Çıkış</Text>
            </TouchableOpacity>
          </View>
          {/* Supabase Senkron */}
          <TouchableOpacity
            onPress={async () => {
              try {
                // Mock sync
                Alert.alert('Başarılı', 'Mock senkron tamamlandı.');
              } catch (e) { Alert.alert('Hata', 'Senkron yapılamadı'); }
            }}
            style={[styles.cardRow, { borderColor: themed.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bulutla Senkronize Et</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Supabase üzerinden verileri eşitle</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={async () => {
              try {
                // Mock fetch
                Alert.alert('Başarılı', 'Mock veri çekildi');
              } catch { Alert.alert('Hata', 'Veri çekilemedi'); }
            }}
            style={[styles.cardRow, { borderColor: themed.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Buluttan Çek</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Supabase’den verileri indir ve uygula</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleResetData}
            style={[styles.cardRow, { borderColor: '#ff6b6b' }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: '#ff6b6b' }]}>{t('resetData')}</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                {t('resetDataConfirm')}
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              onShowOnboarding();
              Alert.alert(t('success'), t('showOnboardingSuccess'));
            }}
            style={[styles.cardRow, { borderColor: themed.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{t('showOnboarding')}</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>{t('showOnboardingDesc')}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Hesap Ekleme/Düzenleme Modalı */}
      <Modal
        visible={showAccountModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAccountModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: themed.background }}>
          <View style={[styles.modalHeader, { backgroundColor: themed.card, borderBottomColor: themed.border, borderBottomWidth: 1, paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
            <Text style={[styles.modalTitle, { color: themed.text, fontSize: 18, fontWeight: '600' }]}>
              {editingAccount ? 'Hesap Düzenle' : 'Hesap Ekle'}
            </Text>
            <TouchableOpacity onPress={() => setShowAccountModal(false)} style={{ padding: 8 }}>
              <Text style={[styles.closeButton, { color: themed.textSecondary, fontSize: 16 }]}>İptal</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1, padding: 16 }}>
            <View style={{ gap: 16 }}>
              {/* Hesap Adı */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>Hesap Adı</Text>
                <TextInput
                  style={[styles.input, { color: themed.text, backgroundColor: themed.card, borderColor: themed.border, borderWidth: 1, borderRadius: 12, padding: 16 }]}
                  value={newAccountName}
                  onChangeText={setNewAccountName}
                  placeholder="Hesap adını girin"
                  placeholderTextColor={themed.textSecondary}
                />
              </View>

              {/* Hesap Türü */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>Hesap Türü</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {Object.entries(ACCOUNT_TYPES).map(([key, type]) => (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setNewAccountType(type)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: themed.border,
                        backgroundColor: newAccountType === type ? themed.primary : 'transparent',
                        flexDirection: 'row',
                        alignItems: 'center'
                      }}
                    >
                      <Text style={{ marginRight: 4, fontSize: 16 }}>
                        {ACCOUNT_TYPE_ICONS[type] || '💳'}
                      </Text>
                      <Text style={{ color: newAccountType === type ? '#000' : themed.text, fontSize: 12, fontWeight: '500' }}>
                        {ACCOUNT_TYPE_LABELS[type]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Başlangıç Bakiyesi */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>Başlangıç Bakiyesi</Text>
                <TextInput
                  style={[styles.input, { color: themed.text, backgroundColor: themed.card, borderColor: themed.border, borderWidth: 1, borderRadius: 12, padding: 16 }]}
                  value={newAccountBalance}
                  onChangeText={setNewAccountBalance}
                  placeholder="0.00"
                  placeholderTextColor={themed.textSecondary}
                  keyboardType="numeric"
                />
              </View>

              {/* Renk Seçimi */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>Renk</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {['#2196F3', '#4CAF50', '#FF9800', '#9C27B0', '#F44336', '#00BCD4', '#795548', '#607D8B'].map((color) => (
                    <TouchableOpacity
                      key={color}
                      onPress={() => setNewAccountColor(color)}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: color,
                        borderWidth: newAccountColor === color ? 3 : 0,
                        borderColor: '#FFFFFF'
                      }}
                    />
                  ))}
                </View>
              </View>

              {/* Kaydet Butonu */}
              <TouchableOpacity
                onPress={editingAccount ? handleUpdateAccount : handleAddAccount}
                style={[styles.primaryBtn, { backgroundColor: themed.primary, padding: 16, borderRadius: 12 }]}
              >
                <Text style={[styles.primaryBtnText, { fontSize: 16, fontWeight: '600' }]}>
                  {editingAccount ? 'Güncelle' : 'Ekle'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Transfer Modalı */}
      <Modal
        visible={showTransferModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowTransferModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: themed.background }}>
          <View style={[styles.modalHeader, { backgroundColor: themed.card, borderBottomColor: themed.border, borderBottomWidth: 1, paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
            <Text style={[styles.modalTitle, { color: themed.text, fontSize: 18, fontWeight: '600' }]}>Hesap Transferi</Text>
            <TouchableOpacity onPress={() => setShowTransferModal(false)} style={{ padding: 8 }}>
              <Text style={[styles.closeButton, { color: themed.textSecondary, fontSize: 16 }]}>Kapat</Text>
            </TouchableOpacity>
          </View>

          <AccountTransfer
            accounts={accounts}
            onTransfer={transferBetweenAccounts}
            themed={themed}
            isDark={isDark}
          />
        </View>
      </Modal>
    </ScrollView>
  );
}
