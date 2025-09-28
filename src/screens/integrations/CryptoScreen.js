// Kripto Para Takibi Ekranı
// Portföy yönetimi, fiyat takibi, alarmlar, işlem geçmişi

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Alert, 
  RefreshControl,
  Modal 
} from 'react-native';
import { styles } from '../../constants/styles';
import { useLanguage } from '../../context/AppContext';
import cryptoTracking from '../../utils/integrations/CryptoTracking';
import { formatAmount } from '../../utils/helpers';

export default function CryptoScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('portfolio');
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  
  // State'ler
  const [portfolio, setPortfolio] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [priceAlerts, setPriceAlerts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [marketData, setMarketData] = useState({});
  const [portfolioStats, setPortfolioStats] = useState({});
  
  // Form state'leri
  const [newCrypto, setNewCrypto] = useState({
    symbol: '',
    name: '',
    amount: '',
    buyPrice: '',
    currentPrice: ''
  });
  
  const [newAlert, setNewAlert] = useState({
    symbol: '',
    type: 'above',
    targetPrice: ''
  });

  const tabs = [
    { id: 'portfolio', label: 'Portföy', icon: '💼' },
    { id: 'watchlist', label: 'İzleme', icon: '👁️' },
    { id: 'alerts', label: 'Alarmlar', icon: '🔔' },
    { id: 'transactions', label: 'İşlemler', icon: '📊' },
    { id: 'market', label: 'Piyasa', icon: '📈' }
  ];

  useEffect(() => {
    loadCryptoData();
  }, []);

  const loadCryptoData = async () => {
    setRefreshing(true);
    try {
      setPortfolio(cryptoTracking.portfolio);
      setWatchlist(cryptoTracking.watchlist);
      setPriceAlerts(cryptoTracking.priceAlerts);
      setTransactions(cryptoTracking.transactions);
      setMarketData(cryptoTracking.getMarketData());
      setPortfolioStats(cryptoTracking.getPortfolioPerformance());
    } catch (error) {
      console.error('Kripto veriler yüklenirken hata:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    await loadCryptoData();
  };

  const handleAddCrypto = () => {
    if (!newCrypto.symbol || !newCrypto.name || !newCrypto.amount || !newCrypto.buyPrice) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    const result = cryptoTracking.addCrypto({
      symbol: newCrypto.symbol.toUpperCase(),
      name: newCrypto.name,
      amount: parseFloat(newCrypto.amount),
      buyPrice: parseFloat(newCrypto.buyPrice),
      currentPrice: parseFloat(newCrypto.currentPrice) || parseFloat(newCrypto.buyPrice)
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Kripto para portföye eklendi');
      setNewCrypto({ symbol: '', name: '', amount: '', buyPrice: '', currentPrice: '' });
      setShowModal(false);
      loadCryptoData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleAddAlert = () => {
    if (!newAlert.symbol || !newAlert.targetPrice) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    const result = cryptoTracking.addPriceAlert('', {
      symbol: newAlert.symbol.toUpperCase(),
      type: newAlert.type,
      targetPrice: parseFloat(newAlert.targetPrice)
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Fiyat alarmı eklendi');
      setNewAlert({ symbol: '', type: 'above', targetPrice: '' });
      setShowModal(false);
      loadCryptoData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const formatPrice = (price) => {
    if (price >= 1) {
      return formatAmount(price, 'USD');
    } else {
      return `$${price.toFixed(6)}`;
    }
  };

  const formatChange = (change, percent) => {
    const isPositive = change >= 0;
    const sign = isPositive ? '+' : '';
    return `${sign}${formatPrice(change)} (${sign}${percent.toFixed(2)}%)`;
  };

  const renderPortfolio = () => (
    <View style={{ gap: 16 }}>
      {/* Portföy Özeti */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          💼 Portföy Özeti
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Değer
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              {formatPrice(portfolioStats.totalValue || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Yatırım
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              {formatPrice(portfolioStats.totalInvested || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Kar/Zarar
            </Text>
            <Text style={[styles.cardSubtitle, { 
              color: (portfolioStats.totalProfitLoss || 0) >= 0 ? '#4CDF20' : '#ff6b6b', 
              fontWeight: '600' 
            }]}>
              {formatPrice(portfolioStats.totalProfitLoss || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Kar/Zarar %
            </Text>
            <Text style={[styles.cardSubtitle, { 
              color: (portfolioStats.profitLossPercent || 0) >= 0 ? '#4CDF20' : '#ff6b6b', 
              fontWeight: '600' 
            }]}>
              {(portfolioStats.profitLossPercent || 0).toFixed(2)}%
            </Text>
          </View>
        </View>
      </View>

      {/* Portföy Listesi */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            📊 Kripto Paralar
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addCrypto');
              setShowModal(true);
            }}
            style={{
              backgroundColor: themed.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8
            }}
          >
            <Text style={{ color: '#000', fontWeight: '600', fontSize: 14 }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>

        {portfolio.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz kripto para eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {portfolio.map((crypto) => (
              <View key={crypto.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, marginRight: 12 }}>₿</Text>
                    <View>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {crypto.symbol}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {crypto.name}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                    {formatPrice(crypto.totalValue)}
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Miktar: {crypto.amount} {crypto.symbol}
                  </Text>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Fiyat: {formatPrice(crypto.currentPrice)}
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Ortalama Alış: {formatPrice(crypto.buyPrice)}
                  </Text>
                  <Text style={{ 
                    color: crypto.profitLoss >= 0 ? '#4CDF20' : '#ff6b6b', 
                    fontSize: 12, 
                    fontWeight: '600' 
                  }}>
                    {crypto.profitLoss >= 0 ? '+' : ''}{formatPrice(crypto.profitLoss)} ({crypto.profitLossPercent.toFixed(2)}%)
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderWatchlist = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            👁️ İzleme Listesi
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addWatchlist');
              setShowModal(true);
            }}
            style={{
              backgroundColor: themed.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8
            }}
          >
            <Text style={{ color: '#000', fontWeight: '600', fontSize: 14 }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>

        {watchlist.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz izleme listesine eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {watchlist.map((crypto) => (
              <View key={crypto.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, marginRight: 12 }}>₿</Text>
                    <View>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {crypto.symbol}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {crypto.name}
                      </Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                      {formatPrice(crypto.currentPrice)}
                    </Text>
                    <Text style={{ 
                      color: crypto.change24h >= 0 ? '#4CDF20' : '#ff6b6b', 
                      fontSize: 12 
                    }}>
                      {formatChange(crypto.change24h, crypto.changePercent24h)}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderAlerts = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            🔔 Fiyat Alarmları
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addAlert');
              setShowModal(true);
            }}
            style={{
              backgroundColor: themed.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8
            }}
          >
            <Text style={{ color: '#000', fontWeight: '600', fontSize: 14 }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>

        {priceAlerts.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz fiyat alarmı eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {priceAlerts.map((alert) => (
              <View key={alert.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                      {alert.cryptoSymbol}
                    </Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                      {alert.alertType === 'above' ? 'Yukarı' : 'Aşağı'} - {formatPrice(alert.targetPrice)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: alert.isActive ? '#4CDF20' : '#ff6b6b', fontSize: 12 }}>
                      {alert.isActive ? 'Aktif' : 'Pasif'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        Alert.alert('Sil', 'Bu alarmı silmek istediğinizden emin misiniz?', [
                          { text: 'İptal', style: 'cancel' },
                          { 
                            text: 'Sil', 
                            style: 'destructive',
                            onPress: () => {
                              cryptoTracking.removePriceAlert(alert.id);
                              loadCryptoData();
                            }
                          }
                        ]);
                      }}
                    >
                      <Text style={{ color: '#ff6b6b', fontSize: 12 }}>Sil</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderTransactions = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📊 İşlem Geçmişi
        </Text>

        {transactions.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz işlem yapılmamış
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {transactions.map((transaction) => (
              <View key={transaction.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 20, marginRight: 12 }}>
                      {transaction.type === 'buy' ? '📈' : '📉'}
                    </Text>
                    <View>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {transaction.type === 'buy' ? 'Alış' : 'Satış'} - {transaction.cryptoSymbol}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {new Date(transaction.date).toLocaleDateString('tr-TR')}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                    {formatPrice(transaction.totalValue)}
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Miktar: {transaction.amount} {transaction.cryptoSymbol}
                  </Text>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Fiyat: {formatPrice(transaction.price)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderMarket = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📈 Piyasa Verileri
        </Text>

        <View style={{ gap: 12 }}>
          {Object.values(marketData).map((crypto, index) => (
            <View key={index} style={{
              backgroundColor: themed.background,
              padding: 16,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 24, marginRight: 12 }}>₿</Text>
                  <View>
                    <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                      {crypto.symbol}
                    </Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                      {crypto.name}
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                    {formatPrice(crypto.price)}
                  </Text>
                  <Text style={{ 
                    color: crypto.change24h >= 0 ? '#4CDF20' : '#ff6b6b', 
                    fontSize: 12 
                  }}>
                    {formatChange(crypto.change24h, crypto.changePercent24h)}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  const renderModal = () => (
    <Modal visible={showModal} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: themed.surface, borderRadius: 16, padding: 20 }}>
          <Text style={{ color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 20, textAlign: 'center' }}>
            {modalType === 'addCrypto' && 'Kripto Para Ekle'}
            {modalType === 'addAlert' && 'Fiyat Alarmı Ekle'}
            {modalType === 'addWatchlist' && 'İzleme Listesine Ekle'}
          </Text>

          {modalType === 'addCrypto' && (
            <View style={{ gap: 16 }}>
              <TextInput
                placeholder="Sembol (örn: BTC)"
                value={newCrypto.symbol}
                onChangeText={(text) => setNewCrypto({ ...newCrypto, symbol: text })}
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
              <TextInput
                placeholder="İsim (örn: Bitcoin)"
                value={newCrypto.name}
                onChangeText={(text) => setNewCrypto({ ...newCrypto, name: text })}
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
              <TextInput
                placeholder="Miktar"
                value={newCrypto.amount}
                onChangeText={(text) => setNewCrypto({ ...newCrypto, amount: text })}
                keyboardType="numeric"
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
              <TextInput
                placeholder="Alış Fiyatı"
                value={newCrypto.buyPrice}
                onChangeText={(text) => setNewCrypto({ ...newCrypto, buyPrice: text })}
                keyboardType="numeric"
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
              <TextInput
                placeholder="Güncel Fiyat (opsiyonel)"
                value={newCrypto.currentPrice}
                onChangeText={(text) => setNewCrypto({ ...newCrypto, currentPrice: text })}
                keyboardType="numeric"
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
            </View>
          )}

          {modalType === 'addAlert' && (
            <View style={{ gap: 16 }}>
              <TextInput
                placeholder="Sembol (örn: BTC)"
                value={newAlert.symbol}
                onChangeText={(text) => setNewAlert({ ...newAlert, symbol: text })}
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                  onPress={() => setNewAlert({ ...newAlert, type: 'above' })}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: newAlert.type === 'above' ? themed.primary : themed.background,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{ 
                    color: newAlert.type === 'above' ? '#000' : themed.textPrimary, 
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Yukarı
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setNewAlert({ ...newAlert, type: 'below' })}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: newAlert.type === 'below' ? themed.primary : themed.background,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{ 
                    color: newAlert.type === 'below' ? '#000' : themed.textPrimary, 
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    Aşağı
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                placeholder="Hedef Fiyat"
                value={newAlert.targetPrice}
                onChangeText={(text) => setNewAlert({ ...newAlert, targetPrice: text })}
                keyboardType="numeric"
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 8,
                backgroundColor: themed.background,
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ color: themed.textPrimary, textAlign: 'center', fontWeight: '600' }}>
                İptal
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (modalType === 'addCrypto') handleAddCrypto();
                if (modalType === 'addAlert') handleAddAlert();
              }}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 8,
                backgroundColor: themed.primary
              }}
            >
              <Text style={{ color: '#000', textAlign: 'center', fontWeight: '600' }}>
                Ekle
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={[styles.container, { backgroundColor: themed.background }]}>
      {/* Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: themed.surface, borderBottomColor: themed.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 8,
                  backgroundColor: activeTab === tab.id ? themed.primary : 'transparent',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Text style={{ marginRight: 6, fontSize: 16 }}>{tab.icon}</Text>
                <Text style={{ 
                  color: activeTab === tab.id ? '#000' : themed.textPrimary, 
                  fontWeight: '600',
                  fontSize: 14
                }}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView 
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        horizontal={false}
        pagingEnabled={false}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={true}
        showsHorizontalScrollIndicator={false}
        bounces={true}
        alwaysBounceVertical={true}
      >
        <View style={{ padding: 16 }}>
          {activeTab === 'portfolio' && renderPortfolio()}
          {activeTab === 'watchlist' && renderWatchlist()}
          {activeTab === 'alerts' && renderAlerts()}
          {activeTab === 'transactions' && renderTransactions()}
          {activeTab === 'market' && renderMarket()}
        </View>
      </ScrollView>

      {renderModal()}
    </View>
  );
}
