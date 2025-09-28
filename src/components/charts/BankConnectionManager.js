// Banka Bağlantı Yönetimi Bileşeni
// Banka bağlantıları, senkronizasyon ve durum yönetimi

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, ScrollView, Modal } from 'react-native';
import { styles } from '../../constants/styles';
import { SUPPORTED_BANKS, CONNECTION_STATUS } from '../../utils/integrations/BankIntegration';
import { useLanguage } from '../../context/AppContext';
import { formatAmount } from '../../utils/helpers';

export default function BankConnectionManager({
  connections = [],
  onConnectBank,
  onDisconnectBank,
  onSyncTransactions,
  onRefreshConnections,
  themed,
  isDark
}) {
  const { t } = useLanguage();
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [selectedBank, setSelectedBank] = useState(null);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [isConnecting, setIsConnecting] = useState(false);
  const [syncingConnections, setSyncingConnections] = useState(new Set());

  const handleConnectBank = async () => {
    if (!selectedBank || !credentials.username || !credentials.password) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    setIsConnecting(true);
    try {
      await onConnectBank(selectedBank.id, credentials);
      setShowConnectModal(false);
      setSelectedBank(null);
      setCredentials({ username: '', password: '' });
      Alert.alert('Başarılı', 'Banka bağlantısı kuruldu');
    } catch (error) {
      Alert.alert('Hata', error.message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnectBank = (connectionId) => {
    Alert.alert(
      'Bağlantıyı Kes',
      'Bu banka bağlantısını kesmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Kes',
          style: 'destructive',
          onPress: async () => {
            try {
              await onDisconnectBank(connectionId);
              Alert.alert('Başarılı', 'Banka bağlantısı kesildi');
            } catch (error) {
              Alert.alert('Hata', error.message);
            }
          }
        }
      ]
    );
  };

  const handleSyncTransactions = async (connectionId) => {
    setSyncingConnections(prev => new Set(prev).add(connectionId));
    try {
      await onSyncTransactions(connectionId);
      Alert.alert('Başarılı', 'İşlemler senkronize edildi');
    } catch (error) {
      Alert.alert('Hata', error.message);
    } finally {
      setSyncingConnections(prev => {
        const newSet = new Set(prev);
        newSet.delete(connectionId);
        return newSet;
      });
    }
  };

  const handleRefreshAll = async () => {
    try {
      await onRefreshConnections();
      Alert.alert('Başarılı', 'Tüm bağlantılar yenilendi');
    } catch (error) {
      Alert.alert('Hata', error.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case CONNECTION_STATUS.CONNECTED:
        return '#4CAF50';
      case CONNECTION_STATUS.CONNECTING:
        return '#FF9800';
      case CONNECTION_STATUS.ERROR:
        return '#F44336';
      case CONNECTION_STATUS.EXPIRED:
        return '#9E9E9E';
      default:
        return '#9E9E9E';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case CONNECTION_STATUS.CONNECTED:
        return 'Bağlı';
      case CONNECTION_STATUS.CONNECTING:
        return 'Bağlanıyor';
      case CONNECTION_STATUS.ERROR:
        return 'Hata';
      case CONNECTION_STATUS.EXPIRED:
        return 'Süresi Dolmuş';
      default:
        return 'Bilinmiyor';
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Başlık ve İşlemler */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Text style={[styles.sectionTitle, { color: themed.text, fontSize: 20, fontWeight: '700' }]}>
          Banka Bağlantıları
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            onPress={handleRefreshAll}
            style={[styles.primaryBtn, { backgroundColor: '#4CAF50', paddingHorizontal: 12, paddingVertical: 8 }]}
          >
            <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 12 }]}>Yenile</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowConnectModal(true)}
            style={[styles.primaryBtn, { backgroundColor: themed.primary, paddingHorizontal: 12, paddingVertical: 8 }]}
          >
            <Text style={[styles.primaryBtnText, { fontSize: 12 }]}>Bağlan</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bağlantı Listesi */}
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {connections.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <Text style={[styles.emptyText, { color: themed.textSecondary, fontSize: 16, textAlign: 'center' }]}>
              Henüz banka bağlantısı yok
            </Text>
            <Text style={[styles.emptyText, { color: themed.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 8 }]}>
              Bağlan butonuna basarak başlayın
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {connections.map((connection) => (
              <View
                key={connection.id}
                style={[
                  styles.cardRow,
                  {
                    borderColor: themed.border,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 16,
                    backgroundColor: themed.card
                  }
                ]}
              >
                {/* Banka Bilgileri */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: SUPPORTED_BANKS[connection.bankId.toUpperCase()]?.color || '#2196F3',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12
                    }}
                  >
                    <Text style={{ fontSize: 24 }}>
                      {SUPPORTED_BANKS[connection.bankId.toUpperCase()]?.logo || '🏦'}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600' }]}>
                      {connection.bankName}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: getStatusColor(connection.status),
                          marginRight: 6
                        }}
                      />
                      <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                        {getStatusText(connection.status)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Hesap Bilgileri */}
                {connection.accounts && connection.accounts.length > 0 && (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 4 }]}>
                      Hesaplar:
                    </Text>
                    {connection.accounts.map((account, index) => (
                      <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                        <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 12 }]}>
                          {account.name} ({account.accountNumber})
                        </Text>
                        <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 12, fontWeight: '600' }]}>
                          {formatAmount(account.balance, account.currency)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Son Senkronizasyon */}
                {connection.lastSync && (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                      Son Senkronizasyon: {new Date(connection.lastSync).toLocaleDateString('tr-TR')} {new Date(connection.lastSync).toLocaleTimeString('tr-TR')}
                    </Text>
                  </View>
                )}

                {/* Hata Mesajı */}
                {connection.error && (
                  <View style={{ marginBottom: 12, padding: 8, backgroundColor: 'rgba(244, 67, 54, 0.1)', borderRadius: 8 }}>
                    <Text style={[styles.cardSubtitle, { color: '#F44336', fontSize: 12 }]}>
                      Hata: {connection.error}
                    </Text>
                  </View>
                )}

                {/* İşlem Butonları */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {connection.status === CONNECTION_STATUS.CONNECTED && (
                    <TouchableOpacity
                      onPress={() => handleSyncTransactions(connection.id)}
                      disabled={syncingConnections.has(connection.id)}
                      style={[
                        styles.primaryBtn,
                        {
                          backgroundColor: syncingConnections.has(connection.id) ? '#9E9E9E' : '#4CAF50',
                          flex: 1,
                          paddingVertical: 8
                        }
                      ]}
                    >
                      <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 12 }]}>
                        {syncingConnections.has(connection.id) ? 'Senkronize Ediliyor...' : 'Senkronize Et'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => handleDisconnectBank(connection.id)}
                    style={[
                      styles.primaryBtn,
                      {
                        backgroundColor: '#F44336',
                        flex: 1,
                        paddingVertical: 8
                      }
                    ]}
                  >
                    <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 12 }]}>
                      Bağlantıyı Kes
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Banka Bağlantı Modalı */}
      <Modal
        visible={showConnectModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowConnectModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: themed.background }}>
          {/* Modal Başlığı */}
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: themed.card,
                borderBottomColor: themed.border,
                borderBottomWidth: 1,
                paddingHorizontal: 16,
                paddingVertical: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between'
              }
            ]}
          >
            <Text style={[styles.modalTitle, { color: themed.text, fontSize: 18, fontWeight: '600' }]}>
              Banka Bağlantısı
            </Text>
            <TouchableOpacity onPress={() => setShowConnectModal(false)} style={{ padding: 8 }}>
              <Text style={[styles.closeButton, { color: themed.textSecondary, fontSize: 16 }]}>İptal</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1, padding: 16 }}>
            <View style={{ gap: 16 }}>
              {/* Banka Seçimi */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                  Banka Seçin
                </Text>
                <View style={{ gap: 8 }}>
                  {Object.values(SUPPORTED_BANKS).map((bank) => (
                    <TouchableOpacity
                      key={bank.id}
                      onPress={() => setSelectedBank(bank)}
                      style={[
                        styles.cardRow,
                        {
                          borderColor: selectedBank?.id === bank.id ? bank.color : themed.border,
                          borderWidth: 2,
                          borderRadius: 12,
                          padding: 16,
                          backgroundColor: selectedBank?.id === bank.id ? `${bank.color}20` : themed.card
                        }
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            backgroundColor: bank.color,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 12
                          }}
                        >
                          <Text style={{ fontSize: 20 }}>{bank.logo}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600' }]}>
                            {bank.name}
                          </Text>
                          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                            {bank.supportedFeatures.join(', ')}
                          </Text>
                        </View>
                        {selectedBank?.id === bank.id && (
                          <Text style={{ color: bank.color, fontSize: 20 }}>✓</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Kimlik Bilgileri */}
              {selectedBank && (
                <View style={{ gap: 12 }}>
                  <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600' }]}>
                    Kimlik Bilgileri
                  </Text>
                  
                  <View>
                    <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 14, fontWeight: '500', marginBottom: 4 }]}>
                      Kullanıcı Adı
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          color: themed.text,
                          backgroundColor: themed.card,
                          borderColor: themed.border,
                          borderWidth: 1,
                          borderRadius: 12,
                          padding: 16
                        }
                      ]}
                      value={credentials.username}
                      onChangeText={(text) => setCredentials(prev => ({ ...prev, username: text }))}
                      placeholder="Kullanıcı adınızı girin"
                      placeholderTextColor={themed.textSecondary}
                      autoCapitalize="none"
                    />
                  </View>

                  <View>
                    <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 14, fontWeight: '500', marginBottom: 4 }]}>
                      Şifre
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          color: themed.text,
                          backgroundColor: themed.card,
                          borderColor: themed.border,
                          borderWidth: 1,
                          borderRadius: 12,
                          padding: 16
                        }
                      ]}
                      value={credentials.password}
                      onChangeText={(text) => setCredentials(prev => ({ ...prev, password: text }))}
                      placeholder="Şifrenizi girin"
                      placeholderTextColor={themed.textSecondary}
                      secureTextEntry
                    />
                  </View>
                </View>
              )}

              {/* Bağlan Butonu */}
              {selectedBank && (
                <TouchableOpacity
                  onPress={handleConnectBank}
                  disabled={isConnecting || !credentials.username || !credentials.password}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: isConnecting ? '#9E9E9E' : selectedBank.color,
                      padding: 16,
                      borderRadius: 12,
                      opacity: isConnecting || !credentials.username || !credentials.password ? 0.5 : 1
                    }
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 16, fontWeight: '600' }]}>
                    {isConnecting ? 'Bağlanıyor...' : 'Bağlan'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
