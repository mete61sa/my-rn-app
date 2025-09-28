// Gelişmiş Güvenlik Ekranı
// Biyometrik giriş, 2FA, şifreli yedekleme, güvenlik raporları, cihaz yönetimi

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, Modal, TextInput, Switch } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/AppContext';
import { styles } from '../../constants/styles';
import { formatAmount } from '../../utils/helpers';
import advancedSecurity from '../../utils/security/AdvancedSecurity';

export default function SecurityScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const { 
    transactions, 
    budgets, 
    accounts, 
    categories,
    currency,
    rates
  } = useApp();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Güvenlik verileri
  const [securityStatus, setSecurityStatus] = useState({});
  const [securityScore, setSecurityScore] = useState(0);
  const [securityLogs, setSecurityLogs] = useState([]);
  const [registeredDevices, setRegisteredDevices] = useState([]);
  const [backups, setBackups] = useState([]);
  
  // Modal state'leri
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  
  // Form state'leri
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [backupName, setBackupName] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [deviceType, setDeviceType] = useState('mobile');
  
  const tabs = [
    { id: 'overview', label: 'Genel Bakış', icon: '🛡️' },
    { id: 'biometric', label: 'Biyometrik', icon: '👆' },
    { id: 'twofactor', label: '2FA', icon: '🔐' },
    { id: 'backup', label: 'Yedekleme', icon: '💾' },
    { id: 'reports', label: 'Raporlar', icon: '📊' },
    { id: 'devices', label: 'Cihazlar', icon: '📱' }
  ];

  useEffect(() => {
    loadSecurityData();
  }, []);

  const loadSecurityData = async () => {
    setIsLoading(true);
    try {
      await advancedSecurity.initializeSecurity();
      
      setSecurityStatus(advancedSecurity.getSecurityStatus());
      setSecurityScore(advancedSecurity.calculateSecurityScore());
      setSecurityLogs(advancedSecurity.securityReports.getSecurityLogs());
      setRegisteredDevices(advancedSecurity.deviceManagement.getRegisteredDevices());
      setBackups(await advancedSecurity.encryptedBackup.getBackups());
      
    } catch (error) {
      console.error('Güvenlik verileri yüklenirken hata:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSecurityData();
    setRefreshing(false);
  };

  const getSecurityScoreColor = (score) => {
    if (score >= 80) return '#4CAF50'; // Yeşil
    if (score >= 60) return '#FF9800'; // Turuncu
    return '#F44336'; // Kırmızı
  };

  const getSecurityScoreLabel = (score) => {
    if (score >= 80) return 'Mükemmel';
    if (score >= 60) return 'İyi';
    if (score >= 40) return 'Orta';
    return 'Zayıf';
  };

  const getRiskLevelColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return '#4CAF50';
      case 'medium': return '#FF9800';
      case 'high': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  const getRiskLevelLabel = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return 'Düşük';
      case 'medium': return 'Orta';
      case 'high': return 'Yüksek';
      default: return 'Bilinmeyen';
    }
  };

  const renderOverview = () => (
    <View style={{ gap: 16 }}>
      {/* Güvenlik Skoru */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontSize: 24, marginRight: 12 }}>🛡️</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
              Güvenlik Skoru
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Genel güvenlik durumunuz
            </Text>
          </View>
        </View>
        
        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: getSecurityScoreColor(securityScore),
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 12
          }}>
            <Text style={{ color: '#fff', fontSize: 32, fontWeight: 'bold' }}>
              {securityScore}
            </Text>
          </View>
          <Text style={[styles.cardTitle, { color: getSecurityScoreColor(securityScore) }]}>
            {getSecurityScoreLabel(securityScore)}
          </Text>
        </View>
        
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Biyometrik Giriş
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.biometric?.isEnabled ? '✅ Aktif' : '❌ Pasif'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              2FA
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.twoFactor?.isEnabled ? '✅ Aktif' : '❌ Pasif'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Otomatik Yedekleme
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.backup?.autoBackup ? '✅ Aktif' : '❌ Pasif'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Güvenlik Riski
            </Text>
            <Text style={[styles.cardSubtitle, { 
              color: getRiskLevelColor(securityStatus.reports?.riskLevel) 
            }]}>
              {getRiskLevelLabel(securityStatus.reports?.riskLevel)}
            </Text>
          </View>
        </View>
      </View>

      {/* Hızlı İşlemler */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          ⚡ Hızlı İşlemler
        </Text>
        
        <View style={{ gap: 12 }}>
          <TouchableOpacity
            onPress={async () => {
              try {
                if (securityStatus.biometric?.isEnabled) {
                  await advancedSecurity.biometricAuth.disableBiometric();
                } else {
                  await advancedSecurity.biometricAuth.enableBiometric();
                }
                await loadSecurityData();
              } catch (error) {
                Alert.alert('Hata', error.message);
              }
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 12,
              backgroundColor: themed.background,
              borderRadius: 8
            }}
          >
            <Text style={{ fontSize: 20, marginRight: 12 }}>👆</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                {securityStatus.biometric?.isEnabled ? 'Biyometrik Girişi Kapat' : 'Biyometrik Girişi Aç'}
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                {securityStatus.biometric?.typeLabel || 'Biyometrik kimlik doğrulama'}
              </Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={() => setShow2FAModal(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 12,
              backgroundColor: themed.background,
              borderRadius: 8
            }}
          >
            <Text style={{ fontSize: 20, marginRight: 12 }}>🔐</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                {securityStatus.twoFactor?.isEnabled ? '2FA Ayarları' : '2FA Etkinleştir'}
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                İki faktörlü kimlik doğrulama
              </Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={() => setShowBackupModal(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 12,
              backgroundColor: themed.background,
              borderRadius: 8
            }}
          >
            <Text style={{ fontSize: 20, marginRight: 12 }}>💾</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                Yedekleme Oluştur
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Şifreli veri yedekleme
              </Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={() => setShowReportModal(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 12,
              backgroundColor: themed.background,
              borderRadius: 8
            }}
          >
            <Text style={{ fontSize: 20, marginRight: 12 }}>📊</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                Güvenlik Raporu
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Detaylı güvenlik analizi
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Son Güvenlik Olayları */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📱 Son Güvenlik Olayları
        </Text>
        
        <View style={{ gap: 8 }}>
          {securityLogs.slice(0, 5).map((log) => (
            <View key={log.id} style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 12,
              backgroundColor: themed.background,
              borderRadius: 8
            }}>
              <Text style={{ fontSize: 16, marginRight: 12 }}>
                {log.type.includes('success') ? '✅' : 
                 log.type.includes('failed') ? '❌' : 'ℹ️'}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 12 }]}>
                  {getEventDescription(log.type)}
                </Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10 }]}>
                  {new Date(log.timestamp).toLocaleDateString('tr-TR')} {new Date(log.timestamp).toLocaleTimeString('tr-TR')}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  const renderBiometric = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          👆 Biyometrik Giriş
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              Durum
            </Text>
            <Switch
              value={securityStatus.biometric?.isEnabled || false}
              onValueChange={async (value) => {
                try {
                  if (value) {
                    await advancedSecurity.biometricAuth.enableBiometric();
                  } else {
                    await advancedSecurity.biometricAuth.disableBiometric();
                  }
                  await loadSecurityData();
                } catch (error) {
                  Alert.alert('Hata', error.message);
                }
              }}
              trackColor={{ false: themed.border, true: themed.primary }}
              thumbColor={securityStatus.biometric?.isEnabled ? '#fff' : themed.textSecondary}
            />
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Mevcut
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.biometric?.isAvailable ? '✅ Evet' : '❌ Hayır'}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Tür
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.biometric?.typeLabel || 'Bilinmeyen'}
            </Text>
          </View>
        </View>
        
        {securityStatus.biometric?.isEnabled && (
          <TouchableOpacity
            onPress={async () => {
              try {
                const result = await advancedSecurity.biometricAuth.authenticateWithBiometric();
                Alert.alert('Sonuç', result ? 'Biyometrik doğrulama başarılı!' : 'Biyometrik doğrulama başarısız!');
              } catch (error) {
                Alert.alert('Hata', error.message);
              }
            }}
            style={[styles.primaryBtn, { backgroundColor: themed.primary, marginTop: 16 }]}
          >
            <Text style={[styles.primaryBtnText, { color: '#000' }]}>
              Biyometrik Doğrulama Test Et
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderTwoFactor = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          🔐 İki Faktörlü Kimlik Doğrulama (2FA)
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              Durum
            </Text>
            <Switch
              value={securityStatus.twoFactor?.isEnabled || false}
              onValueChange={async (value) => {
                try {
                  if (value) {
                    const result = await advancedSecurity.twoFactorAuth.enable2FA();
                    Alert.alert('2FA Etkinleştirildi', 
                      `Gizli Anahtar: ${result.secretKey}\n\nYedek Kodlar:\n${result.backupCodes.join('\n')}`
                    );
                  } else {
                    await advancedSecurity.twoFactorAuth.disable2FA();
                    Alert.alert('2FA Devre Dışı', 'İki faktörlü kimlik doğrulama kapatıldı.');
                  }
                  await loadSecurityData();
                } catch (error) {
                  Alert.alert('Hata', error.message);
                }
              }}
              trackColor={{ false: themed.border, true: themed.primary }}
              thumbColor={securityStatus.twoFactor?.isEnabled ? '#fff' : themed.textSecondary}
            />
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Gizli Anahtar
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.twoFactor?.hasSecretKey ? '✅ Mevcut' : '❌ Yok'}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Yedek Kodlar
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.twoFactor?.backupCodesCount || 0} adet
            </Text>
          </View>
          
          {securityStatus.twoFactor?.currentCode && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                Mevcut Kod
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontFamily: 'monospace' }]}>
                {securityStatus.twoFactor.currentCode}
              </Text>
            </View>
          )}
        </View>
        
        {securityStatus.twoFactor?.isEnabled && (
          <View style={{ marginTop: 16, gap: 12 }}>
            <TextInput
              style={[styles.input, { color: themed.textPrimary, marginBottom: 12 }]}
              placeholder="6 haneli kod girin"
              placeholderTextColor={themed.textSecondary}
              keyboardType="numeric"
              maxLength={6}
              value={twoFactorCode}
              onChangeText={setTwoFactorCode}
            />
            
            <TouchableOpacity
              onPress={async () => {
                try {
                  const result = await advancedSecurity.twoFactorAuth.verify2FACode(twoFactorCode);
                  Alert.alert('Sonuç', result ? '2FA doğrulama başarılı!' : '2FA doğrulama başarısız!');
                  setTwoFactorCode('');
                } catch (error) {
                  Alert.alert('Hata', error.message);
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#000' }]}>
                2FA Doğrulama Test Et
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );

  const renderBackup = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
            💾 Şifreli Yedekleme
          </Text>
          <TouchableOpacity
            onPress={() => setShowBackupModal(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 6
            }}
          >
            <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>+ Yedekle</Text>
          </TouchableOpacity>
        </View>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Otomatik Yedekleme
            </Text>
            <Switch
              value={securityStatus.backup?.autoBackup || false}
              onValueChange={async (value) => {
                try {
                  await advancedSecurity.encryptedBackup.updateBackupSettings({ autoBackup: value });
                  await loadSecurityData();
                } catch (error) {
                  Alert.alert('Hata', error.message);
                }
              }}
              trackColor={{ false: themed.border, true: themed.primary }}
              thumbColor={securityStatus.backup?.autoBackup ? '#fff' : themed.textSecondary}
            />
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Yerel Yedekleme
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.backup?.localBackup ? '✅ Aktif' : '❌ Pasif'}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Bulut Yedekleme
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.backup?.cloudBackup ? '✅ Aktif' : '❌ Pasif'}
            </Text>
          </View>
        </View>
      </View>

      {/* Yedeklemeler Listesi */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📋 Yedeklemeler
        </Text>
        
        {backups.length === 0 ? (
          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, textAlign: 'center' }]}>
            Yedekleme bulunmuyor
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {backups.map((backup) => (
              <View key={backup.id} style={{
                padding: 12,
                backgroundColor: themed.background,
                borderRadius: 8
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    Yedekleme #{backup.id.substring(0, 8)}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    {new Date(backup.timestamp).toLocaleDateString('tr-TR')}
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    Boyut: {backup.size} bytes
                  </Text>
                  <TouchableOpacity
                    onPress={async () => {
                      try {
                        await advancedSecurity.encryptedBackup.restoreBackup(backup.id);
                        Alert.alert('Başarılı', 'Yedekleme geri yüklendi!');
                      } catch (error) {
                        Alert.alert('Hata', error.message);
                      }
                    }}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      backgroundColor: themed.primary,
                      borderRadius: 4
                    }}
                  >
                    <Text style={{ color: '#000', fontSize: 10, fontWeight: 'bold' }}>Geri Yükle</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderReports = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📊 Güvenlik Raporları
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Olay
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.reports?.totalEvents || 0}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Son 24 Saat
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.reports?.last24Hours || 0}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Son 7 Gün
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.reports?.last7Days || 0}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Başarısız Deneme
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.reports?.failedAttempts || 0}
            </Text>
          </View>
        </View>
        
        <TouchableOpacity
          onPress={async () => {
            try {
              const report = await advancedSecurity.securityReports.generateSecurityReport('30days');
              Alert.alert('Güvenlik Raporu', 
                `Dönem: ${report.period}\nToplam Olay: ${report.totalEvents}\nRisk Seviyesi: ${report.riskLevel}\nÖneriler: ${report.recommendations.length} adet`
              );
            } catch (error) {
              Alert.alert('Hata', error.message);
            }
          }}
          style={[styles.primaryBtn, { backgroundColor: themed.primary, marginTop: 16 }]}
        >
          <Text style={[styles.primaryBtnText, { color: '#000' }]}>
            Detaylı Rapor Oluştur
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderDevices = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
            📱 Kayıtlı Cihazlar
          </Text>
          <TouchableOpacity
            onPress={() => setShowDeviceModal(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 6
            }}
          >
            <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Cihaz
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.devices?.total || 0}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Aktif Cihaz
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.devices?.active || 0}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Güvenilir Cihaz
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              {securityStatus.devices?.trusted || 0}
            </Text>
          </View>
        </View>
      </View>

      {/* Cihazlar Listesi */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📋 Cihaz Listesi
        </Text>
        
        {registeredDevices.length === 0 ? (
          <Text style={[styles.cardSubtitle, { color: themed.textSecondary, textAlign: 'center' }]}>
            Kayıtlı cihaz bulunmuyor
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {registeredDevices.map((device) => (
              <View key={device.id} style={{
                padding: 12,
                backgroundColor: themed.background,
                borderRadius: 8,
                borderLeftWidth: 4,
                borderLeftColor: device.isActive ? '#4CAF50' : '#9E9E9E'
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
                    {device.name || 'Bilinmeyen Cihaz'}
                  </Text>
                  <Text style={[styles.cardSubtitle, { 
                    color: device.isActive ? '#4CAF50' : '#9E9E9E',
                    fontSize: 12
                  }]}>
                    {device.isActive ? 'Aktif' : 'Pasif'}
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    Tür: {device.type || 'Bilinmeyen'}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    {device.isTrusted ? '✅ Güvenilir' : '❌ Güvenilir Değil'}
                  </Text>
                </View>
                
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                  Son Görülme: {new Date(device.lastSeen).toLocaleDateString('tr-TR')} {new Date(device.lastSeen).toLocaleTimeString('tr-TR')}
                </Text>
                
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TouchableOpacity
                    onPress={async () => {
                      try {
                        await advancedSecurity.deviceManagement.trustDevice(device.id);
                        await loadSecurityData();
                        Alert.alert('Başarılı', 'Cihaz güvenilir olarak işaretlendi!');
                      } catch (error) {
                        Alert.alert('Hata', error.message);
                      }
                    }}
                    style={{
                      flex: 1,
                      paddingVertical: 6,
                      backgroundColor: themed.primary,
                      borderRadius: 4,
                      alignItems: 'center'
                    }}
                  >
                    <Text style={{ color: '#000', fontSize: 10, fontWeight: 'bold' }}>Güven</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    onPress={async () => {
                      try {
                        await advancedSecurity.deviceManagement.removeDevice(device.id);
                        await loadSecurityData();
                        Alert.alert('Başarılı', 'Cihaz kaldırıldı!');
                      } catch (error) {
                        Alert.alert('Hata', error.message);
                      }
                    }}
                    style={{
                      flex: 1,
                      paddingVertical: 6,
                      backgroundColor: '#F44336',
                      borderRadius: 4,
                      alignItems: 'center'
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>Kaldır</Text>
                  </TouchableOpacity>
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
      case 'biometric': return renderBiometric();
      case 'twofactor': return renderTwoFactor();
      case 'backup': return renderBackup();
      case 'reports': return renderReports();
      case 'devices': return renderDevices();
      default: return renderOverview();
    }
  };

  const getEventDescription = (eventType) => {
    const descriptions = {
      'biometric_success': 'Biyometrik giriş başarılı',
      'biometric_failed': 'Biyometrik giriş başarısız',
      '2fa_success': '2FA doğrulama başarılı',
      '2fa_failed': '2FA doğrulama başarısız',
      'backup_created': 'Yedekleme oluşturuldu',
      'backup_restored': 'Yedekleme geri yüklendi',
      'login_success': 'Giriş başarılı',
      'login_failed': 'Giriş başarısız'
    };
    
    return descriptions[eventType] || 'Bilinmeyen olay';
  };

  const renderModals = () => (
    <>
      {/* Yedekleme Modal */}
      <Modal
        visible={showBackupModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBackupModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: themed.surface, borderRadius: 16, padding: 20, maxHeight: '80%' }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
              💾 Yedekleme Oluştur
            </Text>
            
            <TextInput
              style={[styles.input, { color: themed.textPrimary, marginBottom: 20 }]}
              placeholder="Yedekleme adı"
              placeholderTextColor={themed.textSecondary}
              value={backupName}
              onChangeText={setBackupName}
            />
            
            <TouchableOpacity
              onPress={async () => {
                try {
                  const backupData = {
                    transactions,
                    budgets,
                    accounts,
                    categories
                  };
                  
                  const backup = await advancedSecurity.encryptedBackup.createBackup(backupData);
                  setBackups(await advancedSecurity.encryptedBackup.getBackups());
                  setShowBackupModal(false);
                  setBackupName('');
                  Alert.alert('Başarılı', 'Yedekleme oluşturuldu!');
                } catch (error) {
                  Alert.alert('Hata', error.message);
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: themed.primary, marginTop: 16 }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#000' }]}>Yedekleme Oluştur</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => setShowBackupModal(false)}
              style={{ marginTop: 16, padding: 12, alignItems: 'center' }}
            >
              <Text style={{ color: themed.textSecondary }}>İptal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Cihaz Ekleme Modal */}
      <Modal
        visible={showDeviceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDeviceModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: themed.surface, borderRadius: 16, padding: 20, maxHeight: '80%' }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
              📱 Cihaz Ekle
            </Text>
            
            <TextInput
              style={[styles.input, { color: themed.textPrimary, marginBottom: 12 }]}
              placeholder="Cihaz adı"
              placeholderTextColor={themed.textSecondary}
              value={deviceName}
              onChangeText={setDeviceName}
            />
            
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
              <TouchableOpacity
                onPress={() => setDeviceType('mobile')}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: deviceType === 'mobile' ? themed.primary : themed.background,
                  borderWidth: 1,
                  borderColor: themed.border
                }}
              >
                <Text style={{ color: deviceType === 'mobile' ? '#000' : themed.textPrimary, textAlign: 'center' }}>
                  📱 Mobil
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setDeviceType('tablet')}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: deviceType === 'tablet' ? themed.primary : themed.background,
                  borderWidth: 1,
                  borderColor: themed.border
                }}
              >
                <Text style={{ color: deviceType === 'tablet' ? '#000' : themed.textPrimary, textAlign: 'center' }}>
                  📱 Tablet
                </Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity
              onPress={async () => {
                try {
                  const deviceInfo = {
                    name: deviceName,
                    type: deviceType,
                    model: 'Unknown',
                    os: 'Unknown',
                    version: '1.0.0'
                  };
                  
                  await advancedSecurity.deviceManagement.registerDevice(deviceInfo);
                  setRegisteredDevices(advancedSecurity.deviceManagement.getRegisteredDevices());
                  setShowDeviceModal(false);
                  setDeviceName('');
                  setDeviceType('mobile');
                  Alert.alert('Başarılı', 'Cihaz eklendi!');
                } catch (error) {
                  Alert.alert('Hata', error.message);
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: themed.primary, marginTop: 16 }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#000' }]}>Cihaz Ekle</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => setShowDeviceModal(false)}
              style={{ marginTop: 16, padding: 12, alignItems: 'center' }}
            >
              <Text style={{ color: themed.textSecondary }}>İptal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: themed.background }}>
        <Text style={{ color: themed.textPrimary, fontSize: 16 }}>Güvenlik verileri yükleniyor...</Text>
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
          console.log('Security screen scroll offset:', offsetY);
        }}
        showsVerticalScrollIndicator={true}
        showsHorizontalScrollIndicator={false}
      >
        {renderTabContent()}
      </ScrollView>

      {renderModals()}
    </View>
  );
}
