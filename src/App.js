import React, { useState, useRef } from 'react';
import { View, Modal, Text, TextInput, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColorScheme } from 'react-native';

// Components
import BottomNav from './components/ui/BottomNav';
import SideMenu from './components/ui/SideMenu';

// Screens - Main
import OnboardingScreen from './screens/main/OnboardingScreen';
import BudgetsScreen from './screens/main/BudgetsScreen';
import TransactionsScreen from './screens/main/TransactionsScreen';
import ReportsScreen from './screens/main/ReportsScreen';
import SettingsScreen from './screens/main/SettingsScreen';

// Screens - Features
import AnalyticsScreen from './screens/features/AnalyticsScreen';
import SocialScreen from './screens/features/SocialScreen';
import SecurityScreen from './screens/features/SecurityScreen';
import ChatScreen from './screens/features/ChatScreen';

// Screens - Integrations
import IntegrationsScreen from './screens/integrations/IntegrationsScreen';
import CryptoScreen from './screens/integrations/CryptoScreen';
import RealEstateScreen from './screens/integrations/RealEstateScreen';
import InsuranceScreen from './screens/integrations/InsuranceScreen';

// Context
import { AppProvider, useApp } from './context/AppContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { CloudSync, supabase } from '../supabaseConfig';
import ApiService from './services/ApiService';

// Constants
import { styles } from './constants/styles';

function AppContent() {
  const colorScheme = useColorScheme();
  const { t } = useLanguage();
  // Tema modu: system | light | dark
  const [activeTab, setActiveTab] = useState('budgets');
  
  // Kenar menü
  const [showSideMenu, setShowSideMenu] = useState(false);
  const [menuFromRight, setMenuFromRight] = useState(false);
  
  // Yatay kaydırma için
  const scrollViewRef = useRef(null);
  const screenWidth = Dimensions.get('window').width;
  
  const {
    showOnboarding,
    budgets,
    goals,
    transactions,
    categories,
    currency,
    rates,
    themeMode,
    userEmail,
    userPhone,
    addTransaction,
    addBudget,
    updateBudget,
    deleteBudget,
    addGoal,
    updateGoal,
    deleteGoal,
    addCategory,
    removeCategory,
    changeCurrency,
    changeThemeMode,
    changeRates,
    resetData,
    showOnboardingAgain,
    completeOnboarding,
    setUserEmail,
    setUserPhone,
  } = useApp();

  // Theme configuration (themeMode öncelikli)
  const effectiveDark = themeMode === 'system' ? (colorScheme === 'dark') : (themeMode === 'dark');
  const isDark = effectiveDark;
  const themed = {
    background: isDark ? '#1a1a1a' : '#ffffff',
    textPrimary: isDark ? '#ffffff' : '#333333',
    textSecondary: isDark ? '#cccccc' : '#666666',
    border: isDark ? '#333333' : '#e0e0e0',
    primary: '#4cdf20',
    surface: isDark ? '#2a2a2a' : '#f5f5f5',
  };

  const renderActiveScreen = () => {
    const screenProps = {
      themed,
      isDark,
      transactions,
      currency,
      rates,
      categories,
    };

    switch (activeTab) {
      case 'reports':
        return <ReportsScreen {...screenProps} />;
      case 'budgets':
        return (
          <BudgetsScreen
            {...screenProps}
            budgets={budgets}
            goals={goals}
            onAddBudget={addBudget}
            onUpdateBudget={updateBudget}
            onDeleteBudget={deleteBudget}
            onAddGoal={addGoal}
            onUpdateGoal={updateGoal}
            onDeleteGoal={deleteGoal}
            onOpenMenu={() => {
              setMenuFromRight(false);
              setShowSideMenu(true);
            }}
          />
        );
      case 'transactions':
        return (
          <TransactionsScreen
            {...screenProps}
            onAdd={addTransaction}
          />
        );
      case 'analytics':
        return (
          <AnalyticsScreen
            {...screenProps}
          />
        );
      case 'more':
        return (
          <View style={{ flex: 1, padding: 20, backgroundColor: themed.background }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 20 }]}>Daha Fazla</Text>
            
            <View style={{ gap: 12 }}>
              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('chat')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>🤖</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>AI Asistan</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Finansal danışmanlık ve sohbet</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('analytics')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>🔍</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Analiz</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>AI tabanlı finansal analiz</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('integrations')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>🔗</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bağlantılar</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Banka ve e-ticaret bağlantıları</Text>
                  </View>
                </View>
              </TouchableOpacity>


              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('settings')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>⚙️</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Ayarlar</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Uygulama ayarları</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'family':
        return (
          <SocialScreen
            {...screenProps}
          />
        );
      case 'crypto':
        return (
          <CryptoScreen
            {...screenProps}
          />
        );
      case 'realestate':
        return (
          <RealEstateScreen
            {...screenProps}
          />
        );
      case 'insurance':
        return (
          <InsuranceScreen
            {...screenProps}
          />
        );
      case 'chat':
        return (
          <ChatScreen
            {...screenProps}
            budgets={budgets}
            goals={goals}
            onAddTransaction={addTransaction}
            onAddBudget={addBudget}
            onAddCategory={addCategory}
          />
        );
      case 'social':
        return (
          <SocialScreen
            {...screenProps}
          />
        );
      case 'integrations':
        return (
          <IntegrationsScreen
            {...screenProps}
          />
        );
      case 'security':
        return (
          <SecurityScreen
            {...screenProps}
          />
        );
      case 'integrations':
        return (
          <IntegrationsScreen
            {...screenProps}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            {...screenProps}
            themeMode={themeMode}
            onChangeCurrency={changeCurrency}
            onChangeThemeMode={changeThemeMode}
            onChangeRates={changeRates}
            onAddCategory={addCategory}
            onRemoveCategory={removeCategory}
            onResetData={resetData}
            onShowOnboarding={showOnboardingAgain}
          />
        );
      default:
        return null;
    }
  };

  // Her sekme için uygun ekranı döndüren yardımcı
  const renderScreenFor = (tab) => {
    const screenProps = {
      themed,
      isDark,
      transactions,
      currency,
      rates,
      categories,
    };

    switch (tab) {
      case 'reports':
        return <ReportsScreen {...screenProps} />;
      case 'budgets':
        return (
          <BudgetsScreen
            {...screenProps}
            budgets={budgets}
            goals={goals}
            onAddBudget={addBudget}
            onUpdateBudget={updateBudget}
            onDeleteBudget={deleteBudget}
            onAddGoal={addGoal}
            onUpdateGoal={updateGoal}
            onDeleteGoal={deleteGoal}
            onOpenMenu={() => {
              setMenuFromRight(false);
              setShowSideMenu(true);
            }}
          />
        );
      case 'transactions':
        return (
          <TransactionsScreen
            {...screenProps}
            onAdd={addTransaction}
          />
        );
      case 'analytics':
        return (
          <AnalyticsScreen
            {...screenProps}
          />
        );
      case 'more':
        return (
          <View style={{ flex: 1, padding: 20, backgroundColor: themed.background }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 20 }]}>Daha Fazla</Text>
            
            <View style={{ gap: 12 }}>
              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('chat')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>🤖</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>AI Asistan</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Finansal danışmanlık ve sohbet</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('analytics')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>🔍</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Analiz</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>AI tabanlı finansal analiz</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('integrations')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>🔗</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Bağlantılar</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Banka ve e-ticaret bağlantıları</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}
                onPress={() => setActiveTab('settings')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 16 }}>⚙️</Text>
                  <View>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>Ayarlar</Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Uygulama ayarları</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 'family':
        return (
          <SocialScreen
            {...screenProps}
          />
        );
      case 'crypto':
        return (
          <CryptoScreen
            {...screenProps}
          />
        );
      case 'realestate':
        return (
          <RealEstateScreen
            {...screenProps}
          />
        );
      case 'insurance':
        return (
          <InsuranceScreen
            {...screenProps}
          />
        );
      case 'chat':
        return (
          <ChatScreen
            {...screenProps}
            budgets={budgets}
            goals={goals}
            onAddTransaction={addTransaction}
            onAddBudget={addBudget}
            onAddCategory={addCategory}
          />
        );
      case 'social':
        return (
          <SocialScreen
            {...screenProps}
          />
        );
      case 'integrations':
        return (
          <IntegrationsScreen
            {...screenProps}
          />
        );
      case 'security':
        return (
          <SecurityScreen
            {...screenProps}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            {...screenProps}
            themeMode={themeMode}
            onChangeCurrency={changeCurrency}
            onChangeThemeMode={changeThemeMode}
            onChangeRates={changeRates}
            onAddCategory={addCategory}
            onRemoveCategory={removeCategory}
            onResetData={resetData}
            onShowOnboarding={showOnboardingAgain}
          />
        );
      default:
        return null;
    }
  };

  const [emailInput, setEmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSideMenuNavigation = (tab) => {
    setActiveTab(tab);
  };

  // Yatay kaydırma için ekran sırası (alt menü)
  const screenOrder = ['budgets', 'transactions', 'reports', 'more'];
  const isPagedTab = screenOrder.includes(activeTab);
  const currentIndex = Math.max(0, screenOrder.indexOf(isPagedTab ? activeTab : 'more'));

  const handleScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / screenWidth);
    if (index >= 0 && index < screenOrder.length) {
      setActiveTab(screenOrder[index]);
    }
  };

  const scrollToScreen = (tab) => {
    const index = screenOrder.indexOf(tab);
    if (index >= 0 && scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        x: index * screenWidth,
        animated: true,
      });
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themed.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {isPagedTab ? (
          <ScrollView
            ref={scrollViewRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScroll}
            contentOffset={{ x: currentIndex * screenWidth, y: 0 }}
            style={{ flex: 1 }}
          >
            {screenOrder.map((tab) => (
              <View key={tab} style={{ width: screenWidth, flex: 1 }}>
                {renderScreenFor(tab)}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={{ width: screenWidth, flex: 1 }}>
            {renderScreenFor(activeTab)}
          </View>
        )}
      </View>
      <BottomNav active={activeTab} onChange={scrollToScreen} />
      
      {/* Kenar Menü */}
      <SideMenu
        isVisible={showSideMenu}
        onClose={() => setShowSideMenu(false)}
        onNavigate={handleSideMenuNavigation}
        themed={themed}
        isDark={isDark}
        menuFromRight={menuFromRight}
      />

      {/* Kayıt Olma Modalı */}
      <Modal transparent animationType="fade" visible={!userEmail && !userPhone}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: themed.surface, borderRadius: 16, padding: 24, borderWidth: 1, borderColor: themed.border, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 8, textAlign: 'center', fontSize: 24 }]}>📱 Kayıt Ol</Text>
            <Text style={{ color: themed.textSecondary, marginBottom: 24, textAlign: 'center', fontSize: 16, lineHeight: 22 }}>Finans uygulamasını kullanmaya başlamak için kayıt olun</Text>
            
            {/* Gmail ile Kayıt */}
            <TouchableOpacity
              onPress={async () => {
                setIsLoading(true);
                try {
                  // Gmail ile kayıt olma
                  const mockEmail = 'kullanici@gmail.com';
                  const password = `rn-${mockEmail}-pass`;
                  
                  try {
                    // API Servisi üzerinden (mock desteği ile) kayıt olmayı dene
                    const result = await ApiService.signUp(mockEmail, password);
                    if (result.success) {
                      setUserEmail(mockEmail);
                    } else {
                      // Kayıt başarısızsa giriş yapmayı dene
                      const signInResult = await ApiService.signIn(mockEmail, password);
                      if (signInResult.success) {
                        setUserEmail(mockEmail);
                      } else {
                        // Her iki durumda da başarısızsa yerel olarak kaydet
                        console.log('Supabase bağlantı hatası, yerel mod kullanılıyor');
                        setUserEmail(mockEmail);
                      }
                    }
                  } catch (error) {
                    // Ağ hatası durumunda yerel mod kullan
                    console.log('Ağ hatası, yerel mod kullanılıyor:', error.message);
                    setUserEmail(mockEmail);
                  }
                } catch (error) {
                  // Genel hata durumunda yerel mod kullan
                  console.log('Genel hata, yerel mod kullanılıyor:', error.message);
                  setUserEmail('kullanici@gmail.com');
                } finally {
                  setIsLoading(false);
                }
              }}
              disabled={isLoading}
              style={[styles.primaryBtn, { backgroundColor: '#4285f4', marginBottom: 16, opacity: isLoading ? 0.7 : 1 }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#ffffff', fontSize: 16 }]}>
                {isLoading ? '⏳ Kayıt olunuyor...' : '📧 Gmail ile Kayıt Ol'}
              </Text>
            </TouchableOpacity>

            {/* Telefon Numarası ile Kayıt */}
            <TouchableOpacity
              onPress={async () => {
                setIsLoading(true);
                try {
                  // Telefon numarası ile kayıt olma
                  const mockPhone = '5551234567';
                  setUserPhone(mockPhone);
                } catch {
                  // Mock phone for development
                  setUserPhone('5551234567');
                } finally {
                  setIsLoading(false);
                }
              }}
              disabled={isLoading}
              style={[styles.primaryBtn, { backgroundColor: '#25d366', marginBottom: 20, opacity: isLoading ? 0.7 : 1 }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#ffffff', fontSize: 16 }]}>
                {isLoading ? '⏳ Kayıt olunuyor...' : '📱 Telefon ile Kayıt Ol'}
              </Text>
            </TouchableOpacity>

            <View style={{ height: 1, backgroundColor: themed.border, marginVertical: 20 }} />
            
            {/* Manuel Giriş */}
            <Text style={{ color: themed.textSecondary, marginBottom: 16, textAlign: 'center', fontSize: 14 }}>Manuel giriş için:</Text>
            <TextInput
              style={[styles.input, { color: themed.textPrimary, marginBottom: 12, backgroundColor: themed.background, borderWidth: 1, borderColor: themed.border, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12 }]}
              placeholder="E-posta adresinizi girin"
              placeholderTextColor={themed.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              value={emailInput}
              onChangeText={setEmailInput}
              editable={!isLoading}
            />
            <Text style={{ color: themed.textSecondary, marginBottom: 12, fontSize: 12, textAlign: 'center' }}>veya</Text>
            <TextInput
              style={[styles.input, { color: themed.textPrimary, marginBottom: 20, backgroundColor: themed.background, borderWidth: 1, borderColor: themed.border, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12 }]}
              placeholder="Telefon numaranızı girin (5xx xxx xx xx)"
              placeholderTextColor={themed.textSecondary}
              keyboardType="phone-pad"
              value={phoneInput}
              onChangeText={setPhoneInput}
              editable={!isLoading}
            />
            <TouchableOpacity
              onPress={async () => {
                if (isLoading) return;
                
                setIsLoading(true);
                const email = (emailInput || '').trim();
                const phone = (phoneInput || '').replace(/\D/g, '');
                
                try {
                  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/i.test(email)) {
                    // E-posta ile otomatik kayıt/giriş
                    const password = `rn-${email}-pass`;
                    try {
                      // Önce kayıt olmayı dene (mock desteği ile)
                      const result = await ApiService.signUp(email, password);
                      if (result.success) {
                        setUserEmail(email);
                      } else {
                        // Kayıt başarısızsa giriş yapmayı dene
                        const signInResult = await ApiService.signIn(email, password);
                        if (signInResult.success) {
                          setUserEmail(email);
                        } else {
                          // Her iki durumda da başarısızsa yerel olarak kaydet
                          console.log('Supabase bağlantı hatası, yerel mod kullanılıyor');
                          setUserEmail(email);
                        }
                      }
                    } catch (error) {
                      // Ağ hatası durumunda yerel mod kullan
                      console.log('Ağ hatası, yerel mod kullanılıyor:', error.message);
                      setUserEmail(email);
                    }
                  } else if (phone.length >= 10) {
                    // Telefon numarasını yerel kimlik olarak kaydet
                    setUserPhone(phone);
                  } else {
                    // Geçersiz giriş
                    alert('Lütfen geçerli bir e-posta adresi veya telefon numarası girin.');
                  }
                } catch (error) {
                  // Genel hata durumunda yerel mod kullan
                  console.log('Genel hata, yerel mod kullanılıyor:', error.message);
                  if (email) setUserEmail(email);
                  if (phone) setUserPhone(phone);
                } finally {
                  setIsLoading(false);
                }
              }}
              disabled={isLoading}
              style={[styles.primaryBtn, { backgroundColor: themed.primary, opacity: isLoading ? 0.7 : 1 }]}
            >
              <Text style={styles.primaryBtnText}>
                {isLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <AppProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </AppProvider>
  );
}
