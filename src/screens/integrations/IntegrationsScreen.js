// Bağlantılar Ekranı
// E-ticaret, fatura, kripto, sigorta, emlak bağlantıları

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
import integrationsManager from '../../utils/integrations/IntegrationsManager';

export default function IntegrationsScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [selectedIntegration, setSelectedIntegration] = useState(null);
  
  // State'ler
  const [integrations, setIntegrations] = useState({});
  const [connections, setConnections] = useState([]);
  const [syncHistory, setSyncHistory] = useState([]);
  const [connectionSummary, setConnectionSummary] = useState({});
  
  // Form state'leri
  const [apiKey, setApiKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [syncSettings, setSyncSettings] = useState({
    autoSync: false,
    syncInterval: 'daily',
    syncTime: '09:00'
  });

  const tabs = [
    { id: 'overview', label: 'Genel Bakış', icon: '📊' },
    { id: 'ecommerce', label: 'E-Ticaret', icon: '🛒' },
    { id: 'invoice', label: 'Fatura', icon: '📄' },
    { id: 'crypto', label: 'Kripto', icon: '₿' },
    { id: 'insurance', label: 'Sigorta', icon: '🛡️' },
    { id: 'realestate', label: 'Emlak', icon: '🏠' }
  ];

  const syncIntervals = [
    { value: 'hourly', label: 'Saatlik' },
    { value: 'daily', label: 'Günlük' },
    { value: 'weekly', label: 'Haftalık' },
    { value: 'monthly', label: 'Aylık' }
  ];

  useEffect(() => {
    loadIntegrationsData();
  }, []);

  const loadIntegrationsData = async () => {
    setRefreshing(true);
    try {
      const allIntegrations = integrationsManager.getAllIntegrations();
      setIntegrations(allIntegrations);
      setConnections(integrationsManager.connections);
      setSyncHistory(integrationsManager.syncHistory);
      setConnectionSummary(integrationsManager.getConnectionSummary());
    } catch (error) {
      console.error('Bağlantı veriler yüklenirken hata:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    await loadIntegrationsData();
  };

  const handleConnect = () => {
    if (!apiKey) {
      Alert.alert('Hata', 'API anahtarı gereklidir');
      return;
    }

    const result = integrationsManager.connectIntegration(
      selectedIntegration.id, 
      apiKey, 
      secretKey
    );

    if (result.success) {
      Alert.alert('Başarılı', result.message);
      setApiKey('');
      setSecretKey('');
      setShowModal(false);
      loadIntegrationsData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleDisconnect = (integrationId) => {
    const integration = integrationsManager.findIntegrationById(integrationId);
    if (!integration) return;

    Alert.alert(
      'Bağlantıyı Kes',
      `${integration.name} bağlantısını kesmek istediğinizden emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Kes', 
          style: 'destructive',
          onPress: () => {
            const result = integrationsManager.disconnectIntegration(integrationId);
            if (result.success) {
              Alert.alert('Başarılı', result.message);
              loadIntegrationsData();
            } else {
              Alert.alert('Hata', result.message);
            }
          }
        }
      ]
    );
  };

  const handleSync = (integrationId) => {
    const result = integrationsManager.syncData(integrationId);
    if (result.success) {
      Alert.alert('Başarılı', result.message);
      loadIntegrationsData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const renderOverview = () => (
    <View style={{ gap: 16 }}>
      {/* Bağlantı Özeti */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📊 Bağlantı Özeti
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Bağlantı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              {connectionSummary.totalIntegrations || 0} adet
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Bağlı Bağlantı
            </Text>
            <Text style={[styles.cardSubtitle, { color: '#4CDF20', fontWeight: '600' }]}>
              {connectionSummary.connectedIntegrations || 0} adet
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Bağlantı Oranı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              %{(connectionSummary.connectionRate || 0).toFixed(1)}
            </Text>
          </View>
        </View>
      </View>

      {/* Kategori Dağılımı */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📈 Kategori Dağılımı
        </Text>
        
        <View style={{ gap: 12 }}>
          {(connectionSummary.categories || []).map((category) => (
            <View key={category.name} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 20, marginRight: 12 }}>
                  {category.name === 'ecommerce' && '🛒'}
                  {category.name === 'invoice' && '📄'}
                  {category.name === 'crypto' && '₿'}
                  {category.name === 'insurance' && '🛡️'}
                  {category.name === 'realestate' && '🏠'}
                </Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                  {category.name === 'ecommerce' && 'E-Ticaret'}
                  {category.name === 'invoice' && 'Fatura'}
                  {category.name === 'crypto' && 'Kripto'}
                  {category.name === 'insurance' && 'Sigorta'}
                  {category.name === 'realestate' && 'Emlak'}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
                  {category.connected}/{category.total}
                </Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10 }]}>
                  Bağlı
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Son Senkronizasyonlar */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          🔄 Son Senkronizasyonlar
        </Text>
        
        {syncHistory.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz senkronizasyon yapılmamış
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {syncHistory.slice(0, 5).map((sync) => (
              <View key={sync.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 20, marginRight: 12 }}>
                      {sync.status === 'success' ? '✅' : '❌'}
                    </Text>
                    <View>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {sync.integrationName}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {new Date(sync.syncAt).toLocaleDateString('tr-TR')} {new Date(sync.syncAt).toLocaleTimeString('tr-TR')}
                      </Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: themed.textPrimary, fontSize: 14, fontWeight: '600' }}>
                      {sync.recordsSynced} kayıt
                    </Text>
                    <Text style={{ 
                      color: sync.status === 'success' ? '#4CDF20' : '#ff6b6b', 
                      fontSize: 12 
                    }}>
                      {sync.status === 'success' ? 'Başarılı' : 'Başarısız'}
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

  const renderIntegrationCategory = (categoryKey, categoryName, categoryIcon) => {
    const categoryData = integrations[categoryKey];
    if (!categoryData) return null;

    const items = categoryData.platforms || categoryData.providers || categoryData.exchanges || [];

    return (
      <View style={{ gap: 16 }}>
        <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
            {categoryIcon} {categoryName}
          </Text>

          {items.length === 0 ? (
            <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
              Henüz bağlantı eklenmemiş
            </Text>
          ) : (
            <View style={{ gap: 12 }}>
              {items.map((integration) => (
                <View key={integration.id} style={{
                  backgroundColor: themed.background,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 24, marginRight: 12 }}>
                        {integration.icon}
                      </Text>
                      <View>
                        <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                          {integration.name}
                        </Text>
                        <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                          {integration.description}
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ 
                        color: integration.connected ? '#4CDF20' : '#ff6b6b', 
                        fontSize: 12, 
                        fontWeight: '600' 
                      }}>
                        {integration.connected ? 'Bağlı' : 'Bağlı Değil'}
                      </Text>
                    </View>
                  </View>

                  {/* Özellikler */}
                  <View style={{ marginBottom: 12 }}>
                    <Text style={{ color: themed.textSecondary, fontSize: 12, marginBottom: 4 }}>
                      Özellikler:
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                      {integration.features.map((feature, index) => (
                        <View key={index} style={{
                          backgroundColor: themed.surface,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                          borderWidth: 1,
                          borderColor: themed.border
                        }}>
                          <Text style={{ color: themed.textSecondary, fontSize: 10 }}>
                            {feature}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Aksiyon Butonları */}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {integration.connected ? (
                      <>
                        <TouchableOpacity
                          onPress={() => handleSync(integration.id)}
                          style={{
                            flex: 1,
                            backgroundColor: themed.primary,
                            paddingVertical: 8,
                            borderRadius: 8,
                            alignItems: 'center'
                          }}
                        >
                          <Text style={{ color: '#000', fontSize: 12, fontWeight: '600' }}>
                            🔄 Senkronize Et
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDisconnect(integration.id)}
                          style={{
                            flex: 1,
                            backgroundColor: '#ff6b6b',
                            paddingVertical: 8,
                            borderRadius: 8,
                            alignItems: 'center'
                          }}
                        >
                          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                            ❌ Bağlantıyı Kes
                          </Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedIntegration(integration);
                          setModalType('connect');
                          setShowModal(true);
                        }}
                        style={{
                          flex: 1,
                          backgroundColor: '#4CDF20',
                          paddingVertical: 8,
                          borderRadius: 8,
                          alignItems: 'center'
                        }}
                      >
                        <Text style={{ color: '#000', fontSize: 12, fontWeight: '600' }}>
                          🔗 Bağlan
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderModal = () => (
    <Modal visible={showModal} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: themed.surface, borderRadius: 16, padding: 20 }}>
          <Text style={{ color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 20, textAlign: 'center' }}>
            {modalType === 'connect' && `${selectedIntegration?.name} Bağlantısı`}
            {modalType === 'settings' && 'Senkronizasyon Ayarları'}
          </Text>

          {modalType === 'connect' && (
            <View style={{ gap: 16 }}>
              <View style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 24, marginRight: 12 }}>
                    {selectedIntegration?.icon}
                  </Text>
                  <View>
                    <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                      {selectedIntegration?.name}
                    </Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                      {selectedIntegration?.description}
                    </Text>
                  </View>
                </View>
              </View>

              <TextInput
                placeholder="API Anahtarı"
                value={apiKey}
                onChangeText={setApiKey}
                secureTextEntry
                style={{
                  backgroundColor: themed.background,
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary
                }}
              />
              
              {selectedIntegration?.category === 'crypto' && (
                <TextInput
                  placeholder="Secret Key (Opsiyonel)"
                  value={secretKey}
                  onChangeText={setSecretKey}
                  secureTextEntry
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
              )}

              <View style={{
                backgroundColor: themed.background,
                padding: 12,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                  💡 API anahtarınızı {selectedIntegration?.name} platformundan alabilirsiniz. 
                  Güvenlik için anahtarınızı kimseyle paylaşmayın.
                </Text>
              </View>
            </View>
          )}

          {modalType === 'settings' && (
            <View style={{ gap: 16 }}>
              <View style={{ gap: 8 }}>
                <Text style={{ color: themed.textPrimary, fontWeight: '600' }}>Otomatik Senkronizasyon</Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity
                    onPress={() => setSyncSettings({ ...syncSettings, autoSync: true })}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 8,
                      backgroundColor: syncSettings.autoSync ? themed.primary : themed.background,
                      borderWidth: 1,
                      borderColor: themed.border,
                      alignItems: 'center'
                    }}
                  >
                    <Text style={{ 
                      color: syncSettings.autoSync ? '#000' : themed.textPrimary,
                      fontWeight: '600'
                    }}>
                      Açık
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setSyncSettings({ ...syncSettings, autoSync: false })}
                    style={{
                      flex: 1,
                      padding: 12,
                      borderRadius: 8,
                      backgroundColor: !syncSettings.autoSync ? themed.primary : themed.background,
                      borderWidth: 1,
                      borderColor: themed.border,
                      alignItems: 'center'
                    }}
                  >
                    <Text style={{ 
                      color: !syncSettings.autoSync ? '#000' : themed.textPrimary,
                      fontWeight: '600'
                    }}>
                      Kapalı
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Text style={{ color: themed.textPrimary, fontWeight: '600' }}>Senkronizasyon Sıklığı</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {syncIntervals.map((interval) => (
                    <TouchableOpacity
                      key={interval.value}
                      onPress={() => setSyncSettings({ ...syncSettings, syncInterval: interval.value })}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                        backgroundColor: syncSettings.syncInterval === interval.value ? themed.primary : themed.background,
                        borderWidth: 1,
                        borderColor: themed.border
                      }}
                    >
                      <Text style={{ 
                        color: syncSettings.syncInterval === interval.value ? '#000' : themed.textPrimary,
                        fontSize: 12,
                        fontWeight: '600'
                      }}>
                        {interval.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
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
                if (modalType === 'connect') handleConnect();
                if (modalType === 'settings') {
                  Alert.alert('Başarılı', 'Ayarlar kaydedildi');
                  setShowModal(false);
                }
              }}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 8,
                backgroundColor: themed.primary
              }}
            >
              <Text style={{ color: '#000', textAlign: 'center', fontWeight: '600' }}>
                {modalType === 'connect' ? 'Bağlan' : 'Kaydet'}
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
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'ecommerce' && renderIntegrationCategory('ecommerce', 'E-Ticaret', '🛒')}
          {activeTab === 'invoice' && renderIntegrationCategory('invoice', 'Fatura', '📄')}
          {activeTab === 'crypto' && renderIntegrationCategory('crypto', 'Kripto', '₿')}
          {activeTab === 'insurance' && renderIntegrationCategory('insurance', 'Sigorta', '🛡️')}
          {activeTab === 'realestate' && renderIntegrationCategory('realestate', 'Emlak', '🏠')}
        </View>
      </ScrollView>

      {/* Settings Button */}
      <TouchableOpacity
        onPress={() => {
          setModalType('settings');
          setShowModal(true);
        }}
        style={{
          position: 'absolute',
          bottom: 20,
          right: 20,
          backgroundColor: themed.primary,
          width: 56,
          height: 56,
          borderRadius: 28,
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 4,
          elevation: 5
        }}
      >
        <Text style={{ fontSize: 24 }}>⚙️</Text>
      </TouchableOpacity>

      {renderModal()}
    </View>
  );
}
