// Gelişmiş Güvenlik Sistemi
// Biyometrik giriş, 2FA, şifreli yedekleme, güvenlik raporları, cihaz yönetimi

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
// Mock Notifications for Expo Go compatibility
const Notifications = {
  scheduleNotificationAsync: async (notification) => {
    console.log('Mock notification scheduled:', notification);
    return 'mock-notification-id';
  },
  cancelScheduledNotificationAsync: async (id) => {
    console.log('Mock notification cancelled:', id);
  },
  getAllScheduledNotificationsAsync: async () => {
    return [];
  },
  setNotificationHandler: (handler) => {
    console.log('Mock notification handler set');
  },
  getPermissionsAsync: async () => {
    return { status: 'granted' };
  },
  requestPermissionsAsync: async () => {
    return { status: 'granted' };
  }
};

// Biyometrik giriş sistemi
export class BiometricAuthManager {
  constructor() {
    this.isBiometricAvailable = false;
    this.biometricType = null;
    this.isEnabled = false;
    this.loadBiometricSettings();
  }

  async loadBiometricSettings() {
    try {
      const stored = await SecureStore.getItemAsync('biometricEnabled');
      this.isEnabled = stored === 'true';
      
      // Biyometrik özelliklerin mevcut olup olmadığını kontrol et
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
      
      this.isBiometricAvailable = hasHardware && isEnrolled;
      this.biometricType = supportedTypes.length > 0 ? supportedTypes[0] : null;
    } catch (error) {
      console.error('Biyometrik ayarlar yüklenemedi:', error);
      this.isBiometricAvailable = false;
      this.isEnabled = false;
    }
  }

  async saveBiometricSettings() {
    try {
      await SecureStore.setItemAsync('biometricEnabled', this.isEnabled.toString());
    } catch (error) {
      console.error('Biyometrik ayarlar kaydedilemedi:', error);
    }
  }

  async authenticateWithBiometric() {
    if (!this.isBiometricAvailable) {
      throw new Error('Biyometrik kimlik doğrulama mevcut değil');
    }

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Finans uygulamasına giriş yapın',
        fallbackLabel: 'Şifre kullan',
        cancelLabel: 'İptal'
      });

      if (result.success) {
        // Başarılı giriş - güvenlik logu ekle
        await this.logSecurityEvent('biometric_success', {
          timestamp: new Date().toISOString(),
          biometricType: this.biometricType
        });
        return true;
      } else {
        // Başarısız giriş - güvenlik logu ekle
        await this.logSecurityEvent('biometric_failed', {
          timestamp: new Date().toISOString(),
          error: result.error
        });
        return false;
      }
    } catch (error) {
      await this.logSecurityEvent('biometric_error', {
        timestamp: new Date().toISOString(),
        error: error.message
      });
      throw error;
    }
  }

  async enableBiometric() {
    if (!this.isBiometricAvailable) {
      throw new Error('Biyometrik kimlik doğrulama mevcut değil');
    }

    this.isEnabled = true;
    await this.saveBiometricSettings();
    
    await this.logSecurityEvent('biometric_enabled', {
      timestamp: new Date().toISOString(),
      biometricType: this.biometricType
    });
  }

  async disableBiometric() {
    this.isEnabled = false;
    await this.saveBiometricSettings();
    
    await this.logSecurityEvent('biometric_disabled', {
      timestamp: new Date().toISOString()
    });
  }

  getBiometricInfo() {
    return {
      isAvailable: this.isBiometricAvailable,
      isEnabled: this.isEnabled,
      type: this.biometricType,
      typeLabel: this.getBiometricTypeLabel()
    };
  }

  getBiometricTypeLabel() {
    switch (this.biometricType) {
      case LocalAuthentication.AuthenticationType.FINGERPRINT:
        return 'Parmak İzi';
      case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
        return 'Yüz Tanıma';
      case LocalAuthentication.AuthenticationType.IRIS:
        return 'İris Tanıma';
      default:
        return 'Biyometrik';
    }
  }

  async logSecurityEvent(eventType, data) {
    try {
      const event = {
        id: Date.now().toString(),
        type: eventType,
        timestamp: new Date().toISOString(),
        data
      };
      
      const existingLogs = await SecureStore.getItemAsync('securityLogs');
      const logs = existingLogs ? JSON.parse(existingLogs) : [];
      logs.push(event);
      
      // Son 1000 log'u tut
      if (logs.length > 1000) {
        logs.splice(0, logs.length - 1000);
      }
      
      await SecureStore.setItemAsync('securityLogs', JSON.stringify(logs));
    } catch (error) {
      console.error('Güvenlik logu kaydedilemedi:', error);
    }
  }
}

// 2FA (İki faktörlü kimlik doğrulama) sistemi
export class TwoFactorAuthManager {
  constructor() {
    this.isEnabled = false;
    this.secretKey = null;
    this.backupCodes = [];
    this.load2FASettings();
  }

  async load2FASettings() {
    try {
      const stored = await SecureStore.getItemAsync('2faEnabled');
      this.isEnabled = stored === 'true';
      
      if (this.isEnabled) {
        this.secretKey = await SecureStore.getItemAsync('2faSecretKey');
        const storedCodes = await SecureStore.getItemAsync('2faBackupCodes');
        this.backupCodes = storedCodes ? JSON.parse(storedCodes) : [];
      }
    } catch (error) {
      console.error('2FA ayarları yüklenemedi:', error);
      this.isEnabled = false;
    }
  }

  async save2FASettings() {
    try {
      await SecureStore.setItemAsync('2faEnabled', this.isEnabled.toString());
      if (this.secretKey) {
        await SecureStore.setItemAsync('2faSecretKey', this.secretKey);
      }
      if (this.backupCodes.length > 0) {
        await SecureStore.setItemAsync('2faBackupCodes', JSON.stringify(this.backupCodes));
      }
    } catch (error) {
      console.error('2FA ayarları kaydedilemedi:', error);
    }
  }

  async generateSecretKey() {
    // Basit TOTP secret key oluşturma (gerçek uygulamada daha güvenli olmalı)
    const randomBytes = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      Date.now().toString() + Math.random().toString(),
      { encoding: Crypto.CryptoEncoding.BASE64 }
    );
    
    this.secretKey = randomBytes.substring(0, 32);
    return this.secretKey;
  }

  generateBackupCodes() {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      codes.push(code);
    }
    this.backupCodes = codes;
    return codes;
  }

  async enable2FA() {
    if (!this.secretKey) {
      await this.generateSecretKey();
    }
    
    if (this.backupCodes.length === 0) {
      this.generateBackupCodes();
    }
    
    this.isEnabled = true;
    await this.save2FASettings();
    
    await this.logSecurityEvent('2fa_enabled', {
      timestamp: new Date().toISOString()
    });
    
    return {
      secretKey: this.secretKey,
      backupCodes: this.backupCodes
    };
  }

  async disable2FA() {
    this.isEnabled = false;
    this.secretKey = null;
    this.backupCodes = [];
    await this.save2FASettings();
    
    await this.logSecurityEvent('2fa_disabled', {
      timestamp: new Date().toISOString()
    });
  }

  async verify2FACode(code) {
    if (!this.isEnabled) {
      throw new Error('2FA etkin değil');
    }

    // Backup kod kontrolü
    if (this.backupCodes.includes(code)) {
      // Backup kod kullanıldı, kaldır
      this.backupCodes = this.backupCodes.filter(c => c !== code);
      await this.save2FASettings();
      
      await this.logSecurityEvent('2fa_backup_code_used', {
        timestamp: new Date().toISOString(),
        code: code.substring(0, 2) + '****'
      });
      
      return true;
    }

    // TOTP kod kontrolü (basit implementasyon)
    const currentTime = Math.floor(Date.now() / 1000 / 30);
    const expectedCode = this.generateTOTPCode(currentTime);
    
    if (code === expectedCode) {
      await this.logSecurityEvent('2fa_success', {
        timestamp: new Date().toISOString()
      });
      return true;
    } else {
      await this.logSecurityEvent('2fa_failed', {
        timestamp: new Date().toISOString(),
        providedCode: code.substring(0, 2) + '****'
      });
      return false;
    }
  }

  generateTOTPCode(timestamp) {
    // Basit TOTP implementasyonu (gerçek uygulamada daha güvenli olmalı)
    const hash = Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      this.secretKey + timestamp.toString(),
      { encoding: Crypto.CryptoEncoding.HEX }
    );
    
    // Hash'ten 6 haneli kod oluştur
    const code = Math.abs(parseInt(hash.substring(0, 8), 16) % 1000000);
    return code.toString().padStart(6, '0');
  }

  getCurrentTOTPCode() {
    if (!this.isEnabled || !this.secretKey) {
      return null;
    }
    
    const currentTime = Math.floor(Date.now() / 1000 / 30);
    return this.generateTOTPCode(currentTime);
  }

  get2FAInfo() {
    return {
      isEnabled: this.isEnabled,
      hasSecretKey: !!this.secretKey,
      backupCodesCount: this.backupCodes.length,
      currentCode: this.getCurrentTOTPCode()
    };
  }

  async logSecurityEvent(eventType, data) {
    try {
      const event = {
        id: Date.now().toString(),
        type: eventType,
        timestamp: new Date().toISOString(),
        data
      };
      
      const existingLogs = await SecureStore.getItemAsync('securityLogs');
      const logs = existingLogs ? JSON.parse(existingLogs) : [];
      logs.push(event);
      
      if (logs.length > 1000) {
        logs.splice(0, logs.length - 1000);
      }
      
      await SecureStore.setItemAsync('securityLogs', JSON.stringify(logs));
    } catch (error) {
      console.error('Güvenlik logu kaydedilemedi:', error);
    }
  }
}

// Şifreli yedekleme sistemi
export class EncryptedBackupManager {
  constructor() {
    this.encryptionKey = null;
    this.backupSettings = {
      autoBackup: false,
      backupFrequency: 'daily',
      cloudBackup: false,
      localBackup: true
    };
    this.loadBackupSettings();
  }

  async loadBackupSettings() {
    try {
      const stored = await SecureStore.getItemAsync('backupSettings');
      if (stored) {
        this.backupSettings = JSON.parse(stored);
      }
      
      // Şifreleme anahtarını yükle veya oluştur
      this.encryptionKey = await SecureStore.getItemAsync('backupEncryptionKey');
      if (!this.encryptionKey) {
        this.encryptionKey = await this.generateEncryptionKey();
        await SecureStore.setItemAsync('backupEncryptionKey', this.encryptionKey);
      }
    } catch (error) {
      console.error('Yedekleme ayarları yüklenemedi:', error);
    }
  }

  async saveBackupSettings() {
    try {
      await SecureStore.setItemAsync('backupSettings', JSON.stringify(this.backupSettings));
    } catch (error) {
      console.error('Yedekleme ayarları kaydedilemedi:', error);
    }
  }

  async generateEncryptionKey() {
    const randomBytes = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      Date.now().toString() + Math.random().toString(),
      { encoding: Crypto.CryptoEncoding.BASE64 }
    );
    return randomBytes.substring(0, 32);
  }

  async encryptData(data) {
    try {
      const dataString = JSON.stringify(data);
      const hash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        dataString + this.encryptionKey,
        { encoding: Crypto.CryptoEncoding.BASE64 }
      );
      
      return {
        encrypted: hash,
        timestamp: new Date().toISOString(),
        version: '1.0'
      };
    } catch (error) {
      console.error('Veri şifrelenemedi:', error);
      throw error;
    }
  }

  async decryptData(encryptedData) {
    try {
      // Basit şifre çözme (gerçek uygulamada daha güvenli olmalı)
      if (encryptedData.version !== '1.0') {
        throw new Error('Desteklenmeyen şifreleme sürümü');
      }
      
      // Şifre çözme işlemi burada yapılacak
      return encryptedData;
    } catch (error) {
      console.error('Veri çözülemedi:', error);
      throw error;
    }
  }

  async createBackup(data) {
    try {
      const encryptedData = await this.encryptData(data);
      const backup = {
        id: Date.now().toString(),
        ...encryptedData,
        size: JSON.stringify(encryptedData).length,
        type: 'full_backup'
      };
      
      // Yerel yedekleme
      if (this.backupSettings.localBackup) {
        await this.saveLocalBackup(backup);
      }
      
      // Bulut yedekleme
      if (this.backupSettings.cloudBackup) {
        await this.saveCloudBackup(backup);
      }
      
      await this.logSecurityEvent('backup_created', {
        timestamp: new Date().toISOString(),
        backupId: backup.id,
        size: backup.size
      });
      
      return backup;
    } catch (error) {
      console.error('Yedekleme oluşturulamadı:', error);
      throw error;
    }
  }

  async saveLocalBackup(backup) {
    try {
      const existingBackups = await SecureStore.getItemAsync('localBackups');
      const backups = existingBackups ? JSON.parse(existingBackups) : [];
      backups.push(backup);
      
      // Son 10 yedekleme tut
      if (backups.length > 10) {
        backups.splice(0, backups.length - 10);
      }
      
      await SecureStore.setItemAsync('localBackups', JSON.stringify(backups));
    } catch (error) {
      console.error('Yerel yedekleme kaydedilemedi:', error);
      throw error;
    }
  }

  async saveCloudBackup(backup) {
    try {
      // Bulut yedekleme implementasyonu
      // Gerçek uygulamada AWS S3, Google Drive, iCloud vb. kullanılabilir
      console.log('Bulut yedekleme:', backup.id);
    } catch (error) {
      console.error('Bulut yedekleme kaydedilemedi:', error);
      throw error;
    }
  }

  async restoreBackup(backupId) {
    try {
      const existingBackups = await SecureStore.getItemAsync('localBackups');
      const backups = existingBackups ? JSON.parse(existingBackups) : [];
      const backup = backups.find(b => b.id === backupId);
      
      if (!backup) {
        throw new Error('Yedekleme bulunamadı');
      }
      
      const decryptedData = await this.decryptData(backup);
      
      await this.logSecurityEvent('backup_restored', {
        timestamp: new Date().toISOString(),
        backupId: backup.id
      });
      
      return decryptedData;
    } catch (error) {
      console.error('Yedekleme geri yüklenemedi:', error);
      throw error;
    }
  }

  async getBackups() {
    try {
      const existingBackups = await SecureStore.getItemAsync('localBackups');
      return existingBackups ? JSON.parse(existingBackups) : [];
    } catch (error) {
      console.error('Yedeklemeler yüklenemedi:', error);
      return [];
    }
  }

  async updateBackupSettings(settings) {
    this.backupSettings = { ...this.backupSettings, ...settings };
    await this.saveBackupSettings();
  }

  getBackupSettings() {
    return this.backupSettings;
  }

  async logSecurityEvent(eventType, data) {
    try {
      const event = {
        id: Date.now().toString(),
        type: eventType,
        timestamp: new Date().toISOString(),
        data
      };
      
      const existingLogs = await SecureStore.getItemAsync('securityLogs');
      const logs = existingLogs ? JSON.parse(existingLogs) : [];
      logs.push(event);
      
      if (logs.length > 1000) {
        logs.splice(0, logs.length - 1000);
      }
      
      await SecureStore.setItemAsync('securityLogs', JSON.stringify(logs));
    } catch (error) {
      console.error('Güvenlik logu kaydedilemedi:', error);
    }
  }
}

// Güvenlik raporları sistemi
export class SecurityReportsManager {
  constructor() {
    this.securityLogs = [];
    this.securityMetrics = {};
    this.loadSecurityData();
  }

  async loadSecurityData() {
    try {
      const stored = await SecureStore.getItemAsync('securityLogs');
      this.securityLogs = stored ? JSON.parse(stored) : [];
      this.calculateSecurityMetrics();
    } catch (error) {
      console.error('Güvenlik verileri yüklenemedi:', error);
      this.securityLogs = [];
    }
  }

  calculateSecurityMetrics() {
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    this.securityMetrics = {
      totalEvents: this.securityLogs.length,
      last24Hours: this.securityLogs.filter(log => new Date(log.timestamp) > last24Hours).length,
      last7Days: this.securityLogs.filter(log => new Date(log.timestamp) > last7Days).length,
      last30Days: this.securityLogs.filter(log => new Date(log.timestamp) > last30Days).length,
      eventTypes: this.getEventTypeCounts(),
      riskLevel: this.calculateRiskLevel(),
      lastLogin: this.getLastLoginTime(),
      failedAttempts: this.getFailedAttempts()
    };
  }

  getEventTypeCounts() {
    const counts = {};
    this.securityLogs.forEach(log => {
      counts[log.type] = (counts[log.type] || 0) + 1;
    });
    return counts;
  }

  calculateRiskLevel() {
    const failedAttempts = this.getFailedAttempts();
    const last24Hours = this.securityMetrics.last24Hours;
    
    if (failedAttempts > 5 || last24Hours > 20) {
      return 'high';
    } else if (failedAttempts > 2 || last24Hours > 10) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  getLastLoginTime() {
    const loginEvents = this.securityLogs.filter(log => 
      log.type === 'biometric_success' || log.type === '2fa_success'
    );
    
    if (loginEvents.length > 0) {
      return loginEvents[loginEvents.length - 1].timestamp;
    }
    
    return null;
  }

  getFailedAttempts() {
    return this.securityLogs.filter(log => 
      log.type === 'biometric_failed' || 
      log.type === '2fa_failed' ||
      log.type === 'login_failed'
    ).length;
  }

  async generateSecurityReport(period = '30days') {
    const now = new Date();
    let startDate;
    
    switch (period) {
      case '24hours':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7days':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30days':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    
    const filteredLogs = this.securityLogs.filter(log => 
      new Date(log.timestamp) > startDate
    );
    
    const report = {
      period,
      startDate: startDate.toISOString(),
      endDate: now.toISOString(),
      totalEvents: filteredLogs.length,
      eventTypes: this.getEventTypeCountsForPeriod(filteredLogs),
      riskLevel: this.calculateRiskLevelForPeriod(filteredLogs),
      recommendations: this.generateRecommendations(filteredLogs),
      timeline: this.generateTimeline(filteredLogs)
    };
    
    return report;
  }

  getEventTypeCountsForPeriod(logs) {
    const counts = {};
    logs.forEach(log => {
      counts[log.type] = (counts[log.type] || 0) + 1;
    });
    return counts;
  }

  calculateRiskLevelForPeriod(logs) {
    const failedAttempts = logs.filter(log => 
      log.type === 'biometric_failed' || 
      log.type === '2fa_failed' ||
      log.type === 'login_failed'
    ).length;
    
    if (failedAttempts > 10) {
      return 'high';
    } else if (failedAttempts > 5) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  generateRecommendations(logs) {
    const recommendations = [];
    const failedAttempts = logs.filter(log => 
      log.type === 'biometric_failed' || 
      log.type === '2fa_failed'
    ).length;
    
    if (failedAttempts > 5) {
      recommendations.push({
        type: 'security',
        priority: 'high',
        title: 'Çok Fazla Başarısız Giriş',
        description: 'Son dönemde çok fazla başarısız giriş denemesi tespit edildi. Şifrenizi değiştirmeyi düşünün.'
      });
    }
    
    const lastBackup = logs.filter(log => log.type === 'backup_created').pop();
    if (!lastBackup || new Date(lastBackup.timestamp) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) {
      recommendations.push({
        type: 'backup',
        priority: 'medium',
        title: 'Yedekleme Güncel Değil',
        description: 'Son yedekleme 7 günden eski. Yeni yedekleme oluşturmayı düşünün.'
      });
    }
    
    return recommendations;
  }

  generateTimeline(logs) {
    return logs
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 50)
      .map(log => ({
        timestamp: log.timestamp,
        type: log.type,
        description: this.getEventDescription(log.type),
        severity: this.getEventSeverity(log.type)
      }));
  }

  getEventDescription(eventType) {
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
  }

  getEventSeverity(eventType) {
    const severities = {
      'biometric_success': 'info',
      'biometric_failed': 'warning',
      '2fa_success': 'info',
      '2fa_failed': 'warning',
      'backup_created': 'info',
      'backup_restored': 'info',
      'login_success': 'info',
      'login_failed': 'error'
    };
    
    return severities[eventType] || 'info';
  }

  getSecurityMetrics() {
    return this.securityMetrics;
  }

  getSecurityLogs() {
    return this.securityLogs;
  }
}

// Cihaz yönetimi sistemi
export class DeviceManagementManager {
  constructor() {
    this.registeredDevices = [];
    this.deviceSettings = {
      maxDevices: 5,
      allowNewDevices: true,
      requireApproval: false
    };
    this.loadDeviceData();
  }

  async loadDeviceData() {
    try {
      const stored = await SecureStore.getItemAsync('registeredDevices');
      this.registeredDevices = stored ? JSON.parse(stored) : [];
      
      const settings = await SecureStore.getItemAsync('deviceSettings');
      if (settings) {
        this.deviceSettings = JSON.parse(settings);
      }
    } catch (error) {
      console.error('Cihaz verileri yüklenemedi:', error);
      this.registeredDevices = [];
    }
  }

  async saveDeviceData() {
    try {
      await SecureStore.setItemAsync('registeredDevices', JSON.stringify(this.registeredDevices));
      await SecureStore.setItemAsync('deviceSettings', JSON.stringify(this.deviceSettings));
    } catch (error) {
      console.error('Cihaz verileri kaydedilemedi:', error);
    }
  }

  async registerDevice(deviceInfo) {
    const device = {
      id: Date.now().toString(),
      ...deviceInfo,
      registeredAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
      isActive: true,
      isTrusted: false
    };
    
    // Maksimum cihaz sayısı kontrolü
    if (this.registeredDevices.length >= this.deviceSettings.maxDevices) {
      throw new Error('Maksimum cihaz sayısına ulaşıldı');
    }
    
    this.registeredDevices.push(device);
    await this.saveDeviceData();
    
    await this.logSecurityEvent('device_registered', {
      timestamp: new Date().toISOString(),
      deviceId: device.id,
      deviceName: device.name
    });
    
    return device;
  }

  async updateDeviceStatus(deviceId, status) {
    const device = this.registeredDevices.find(d => d.id === deviceId);
    if (device) {
      device.isActive = status;
      device.lastSeen = new Date().toISOString();
      await this.saveDeviceData();
      
      await this.logSecurityEvent('device_status_updated', {
        timestamp: new Date().toISOString(),
        deviceId: device.id,
        status: status ? 'active' : 'inactive'
      });
    }
  }

  async removeDevice(deviceId) {
    const deviceIndex = this.registeredDevices.findIndex(d => d.id === deviceId);
    if (deviceIndex !== -1) {
      const device = this.registeredDevices[deviceIndex];
      this.registeredDevices.splice(deviceIndex, 1);
      await this.saveDeviceData();
      
      await this.logSecurityEvent('device_removed', {
        timestamp: new Date().toISOString(),
        deviceId: device.id,
        deviceName: device.name
      });
      
      return device;
    }
    return null;
  }

  async trustDevice(deviceId) {
    const device = this.registeredDevices.find(d => d.id === deviceId);
    if (device) {
      device.isTrusted = true;
      await this.saveDeviceData();
      
      await this.logSecurityEvent('device_trusted', {
        timestamp: new Date().toISOString(),
        deviceId: device.id,
        deviceName: device.name
      });
    }
  }

  getRegisteredDevices() {
    return this.registeredDevices;
  }

  getActiveDevices() {
    return this.registeredDevices.filter(d => d.isActive);
  }

  getTrustedDevices() {
    return this.registeredDevices.filter(d => d.isTrusted);
  }

  async updateDeviceSettings(settings) {
    this.deviceSettings = { ...this.deviceSettings, ...settings };
    await this.saveDeviceData();
  }

  getDeviceSettings() {
    return this.deviceSettings;
  }

  async logSecurityEvent(eventType, data) {
    try {
      const event = {
        id: Date.now().toString(),
        type: eventType,
        timestamp: new Date().toISOString(),
        data
      };
      
      const existingLogs = await SecureStore.getItemAsync('securityLogs');
      const logs = existingLogs ? JSON.parse(existingLogs) : [];
      logs.push(event);
      
      if (logs.length > 1000) {
        logs.splice(0, logs.length - 1000);
      }
      
      await SecureStore.setItemAsync('securityLogs', JSON.stringify(logs));
    } catch (error) {
      console.error('Güvenlik logu kaydedilemedi:', error);
    }
  }
}

// Ana güvenlik yöneticisi
export class AdvancedSecurityManager {
  constructor() {
    this.biometricAuth = new BiometricAuthManager();
    this.twoFactorAuth = new TwoFactorAuthManager();
    this.encryptedBackup = new EncryptedBackupManager();
    this.securityReports = new SecurityReportsManager();
    this.deviceManagement = new DeviceManagementManager();
  }

  // Tüm güvenlik özelliklerini başlat
  async initializeSecurity() {
    await this.biometricAuth.loadBiometricSettings();
    await this.twoFactorAuth.load2FASettings();
    await this.encryptedBackup.loadBackupSettings();
    await this.securityReports.loadSecurityData();
    await this.deviceManagement.loadDeviceData();
  }

  // Güvenlik durumu
  getSecurityStatus() {
    return {
      biometric: this.biometricAuth.getBiometricInfo(),
      twoFactor: this.twoFactorAuth.get2FAInfo(),
      backup: this.encryptedBackup.getBackupSettings(),
      reports: this.securityReports.getSecurityMetrics(),
      devices: {
        total: this.deviceManagement.getRegisteredDevices().length,
        active: this.deviceManagement.getActiveDevices().length,
        trusted: this.deviceManagement.getTrustedDevices().length
      }
    };
  }

  // Güvenlik skoru
  calculateSecurityScore() {
    let score = 0;
    const maxScore = 100;
    
    // Biyometrik giriş (25 puan)
    if (this.biometricAuth.isEnabled) {
      score += 25;
    }
    
    // 2FA (25 puan)
    if (this.twoFactorAuth.isEnabled) {
      score += 25;
    }
    
    // Yedekleme (20 puan)
    if (this.encryptedBackup.backupSettings.autoBackup) {
      score += 20;
    }
    
    // Cihaz yönetimi (15 puan)
    const trustedDevices = this.deviceManagement.getTrustedDevices().length;
    if (trustedDevices > 0) {
      score += 15;
    }
    
    // Güvenlik raporları (15 puan)
    const riskLevel = this.securityReports.getSecurityMetrics().riskLevel;
    if (riskLevel === 'low') {
      score += 15;
    } else if (riskLevel === 'medium') {
      score += 10;
    } else {
      score += 5;
    }
    
    return Math.min(maxScore, score);
  }
}

// Singleton instance
export const advancedSecurity = new AdvancedSecurityManager();

export default advancedSecurity;
