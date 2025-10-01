// Security Service - Güvenlik özellikleri
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '../../supabaseConfig';

class SecurityService {
  constructor() {
    this.isDev = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    this.mockApis = process.env.EXPO_PUBLIC_MOCK_APIS === 'true';
    this.encryptionKey = process.env.EXPO_PUBLIC_ENCRYPTION_KEY;
  }

  // Biyometrik kimlik doğrulama
  async authenticateWithBiometrics() {
    if (this.mockApis) {
      return this.mockBiometricAuth();
    }

    try {
      // Biyometrik özelliklerin mevcut olup olmadığını kontrol et
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        throw new Error('Biyometrik özellik desteklenmiyor');
      }

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) {
        throw new Error('Biyometrik veri kayıtlı değil');
      }

      // Biyometrik kimlik doğrulama
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Finans uygulamasına giriş yapın',
        cancelLabel: 'İptal',
        fallbackLabel: 'Şifre kullan'
      });

      if (result.success) {
        // Başarılı giriş logunu kaydet
        await this.logSecurityEvent('biometric_login', true, {
          method: 'biometric',
          timestamp: new Date().toISOString()
        });

        return {
          success: true,
          data: { authenticated: true }
        };
      } else {
        await this.logSecurityEvent('biometric_login', false, {
          method: 'biometric',
          reason: result.error
        });

        return {
          success: false,
          error: 'Biyometrik kimlik doğrulama başarısız'
        };
      }
    } catch (error) {
      console.error('Biometric auth error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 2FA (İki Faktörlü Kimlik Doğrulama)
  async enable2FA(userId) {
    if (this.mockApis) {
      return this.mockEnable2FA();
    }

    try {
      // 2FA secret key oluştur
      const secretKey = this.generate2FASecret();
      
      // Secret key'i güvenli şekilde sakla
      await SecureStore.setItemAsync(`2fa_secret_${userId}`, secretKey);
      
      // QR kod URL'i oluştur
      const qrCodeUrl = this.generate2FAQRCode(secretKey, userId);
      
      return {
        success: true,
        data: {
          secretKey,
          qrCodeUrl,
          backupCodes: this.generateBackupCodes()
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async verify2FA(userId, code) {
    if (this.mockApis) {
      return this.mockVerify2FA(code);
    }

    try {
      const secretKey = await SecureStore.getItemAsync(`2fa_secret_${userId}`);
      if (!secretKey) {
        throw new Error('2FA aktif değil');
      }

      const isValid = this.validate2FACode(secretKey, code);
      
      if (isValid) {
        await this.logSecurityEvent('2fa_verification', true, {
          userId,
          method: '2fa',
          timestamp: new Date().toISOString()
        });

        return { success: true };
      } else {
        await this.logSecurityEvent('2fa_verification', false, {
          userId,
          method: '2fa',
          reason: 'invalid_code'
        });

        return { success: false, error: 'Geçersiz kod' };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Şifreli yedekleme
  async createBackup(userId, data, backupName) {
    if (this.mockApis) {
      return this.mockCreateBackup(backupName);
    }

    try {
      // Veriyi şifrele
      const encryptedData = this.encryptData(JSON.stringify(data));
      
      // Yedekleme boyutunu hesapla
      const sizeBytes = new Blob([encryptedData]).size;
      
      // Veritabanına kaydet
      const { data: backup, error } = await supabase
        .from('backups')
        .insert({
          user_id: userId,
          name: backupName,
          type: 'full',
          size_bytes: sizeBytes,
          encrypted_data: encryptedData
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: backup
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async restoreBackup(userId, backupId) {
    if (this.mockApis) {
      return this.mockRestoreBackup(backupId);
    }

    try {
      // Yedekleme verisini al
      const { data: backup, error } = await supabase
        .from('backups')
        .select('*')
        .eq('id', backupId)
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      // Veriyi şifre çöz
      const decryptedData = this.decryptData(backup.encrypted_data);
      const data = JSON.parse(decryptedData);

      return {
        success: true,
        data
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Cihaz yönetimi
  async registerDevice(userId, deviceInfo) {
    if (this.mockApis) {
      return this.mockRegisterDevice(deviceInfo);
    }

    try {
      const { data: device, error } = await supabase
        .from('user_devices')
        .insert({
          user_id: userId,
          device_name: deviceInfo.name,
          device_type: deviceInfo.type,
          device_id: deviceInfo.id,
          is_trusted: false
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: device
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getTrustedDevices(userId) {
    if (this.mockApis) {
      return this.mockGetTrustedDevices();
    }

    try {
      const { data: devices, error } = await supabase
        .from('user_devices')
        .select('*')
        .eq('user_id', userId)
        .eq('is_trusted', true)
        .order('last_used', { ascending: false });

      if (error) throw error;

      return {
        success: true,
        data: devices || []
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Güvenlik logları
  async logSecurityEvent(eventType, success, details = {}) {
    if (this.mockApis) {
      return this.mockLogSecurityEvent(eventType, success, details);
    }

    try {
      const { error } = await supabase
        .from('security_logs')
        .insert({
          event_type: eventType,
          success,
          details,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('Security log error:', error);
      return { success: false, error: error.message };
    }
  }

  async getSecurityLogs(userId, limit = 50) {
    if (this.mockApis) {
      return this.mockGetSecurityLogs();
    }

    try {
      const { data: logs, error } = await supabase
        .from('security_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: logs || []
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Güvenlik skoru hesaplama
  async calculateSecurityScore(userId) {
    if (this.mockApis) {
      return this.mockCalculateSecurityScore();
    }

    try {
      // Güvenlik faktörlerini kontrol et
      const factors = await this.checkSecurityFactors(userId);
      
      // Skor hesapla
      let score = 0;
      const maxScore = 100;
      
      if (factors.has2FA) score += 30;
      if (factors.hasBiometric) score += 25;
      if (factors.hasStrongPassword) score += 20;
      if (factors.hasRecentBackup) score += 15;
      if (factors.hasTrustedDevices) score += 10;

      return {
        success: true,
        data: {
          score,
          maxScore,
          factors,
          level: this.getSecurityLevel(score)
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Yardımcı fonksiyonlar
  generate2FASecret() {
    // Gerçek uygulamada güvenli random string oluşturun
    return 'JBSWY3DPEHPK3PXP';
  }

  generate2FAQRCode(secret, userId) {
    const appName = 'Budget App';
    const accountName = userId;
    return `otpauth://totp/${appName}:${accountName}?secret=${secret}&issuer=${appName}`;
  }

  generateBackupCodes() {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      codes.push(Math.random().toString(36).substring(2, 8).toUpperCase());
    }
    return codes;
  }

  validate2FACode(secret, code) {
    // Gerçek uygulamada TOTP doğrulama kullanın
    return code === '123456'; // Mock validation
  }

  encryptData(data) {
    // Gerçek uygulamada güçlü şifreleme kullanın
    return btoa(data); // Base64 encoding (mock)
  }

  decryptData(encryptedData) {
    // Gerçek uygulamada güçlü şifre çözme kullanın
    return atob(encryptedData); // Base64 decoding (mock)
  }

  async checkSecurityFactors(userId) {
    // Güvenlik faktörlerini kontrol et
    const has2FA = await SecureStore.getItemAsync(`2fa_secret_${userId}`) !== null;
    const hasBiometric = await LocalAuthentication.isEnrolledAsync();
    
    return {
      has2FA,
      hasBiometric,
      hasStrongPassword: true, // Mock
      hasRecentBackup: true, // Mock
      hasTrustedDevices: true // Mock
    };
  }

  getSecurityLevel(score) {
    if (score >= 80) return 'excellent';
    if (score >= 60) return 'good';
    if (score >= 40) return 'fair';
    return 'poor';
  }

  // Mock fonksiyonlar
  mockBiometricAuth() {
    console.log('Mock biometric authentication');
    return Promise.resolve({
      success: true,
      data: { authenticated: true }
    });
  }

  mockEnable2FA() {
    console.log('Mock enable 2FA');
    return Promise.resolve({
      success: true,
      data: {
        secretKey: 'MOCK_SECRET_KEY',
        qrCodeUrl: 'otpauth://totp/Budget%20App:user?secret=MOCK_SECRET_KEY&issuer=Budget%20App',
        backupCodes: ['ABC123', 'DEF456', 'GHI789']
      }
    });
  }

  mockVerify2FA(code) {
    console.log('Mock verify 2FA:', code);
    return Promise.resolve({
      success: code === '123456'
    });
  }

  mockCreateBackup(backupName) {
    console.log('Mock create backup:', backupName);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-backup-id',
        name: backupName,
        size_bytes: 1024,
        created_at: new Date().toISOString()
      }
    });
  }

  mockRestoreBackup(backupId) {
    console.log('Mock restore backup:', backupId);
    return Promise.resolve({
      success: true,
      data: {
        transactions: [],
        budgets: [],
        accounts: []
      }
    });
  }

  mockRegisterDevice(deviceInfo) {
    console.log('Mock register device:', deviceInfo);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-device-id',
        device_name: deviceInfo.name,
        device_type: deviceInfo.type,
        is_trusted: false
      }
    });
  }

  mockGetTrustedDevices() {
    console.log('Mock get trusted devices');
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'device-1',
          device_name: 'iPhone 15',
          device_type: 'mobile',
          last_used: '2024-01-15T10:30:00Z'
        },
        {
          id: 'device-2',
          device_name: 'MacBook Pro',
          device_type: 'desktop',
          last_used: '2024-01-14T15:45:00Z'
        }
      ]
    });
  }

  mockLogSecurityEvent(eventType, success, details) {
    console.log('Mock security log:', eventType, success, details);
    return Promise.resolve({ success: true });
  }

  mockGetSecurityLogs() {
    console.log('Mock get security logs');
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'log-1',
          event_type: 'login',
          success: true,
          created_at: '2024-01-15T10:30:00Z'
        },
        {
          id: 'log-2',
          event_type: '2fa_verification',
          success: true,
          created_at: '2024-01-15T10:25:00Z'
        }
      ]
    });
  }

  mockCalculateSecurityScore() {
    console.log('Mock calculate security score');
    return Promise.resolve({
      success: true,
      data: {
        score: 85,
        maxScore: 100,
        factors: {
          has2FA: true,
          hasBiometric: true,
          hasStrongPassword: true,
          hasRecentBackup: true,
          hasTrustedDevices: true
        },
        level: 'excellent'
      }
    });
  }
}

export default new SecurityService();
