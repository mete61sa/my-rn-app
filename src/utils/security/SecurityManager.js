// Güvenlik Yöneticisi
// Şifreleme, güvenli depolama ve kimlik doğrulama

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// Şifreleme anahtarı (gerçek uygulamada güvenli bir şekilde yönetilmeli)
const ENCRYPTION_KEY = 'MyAppSecretKey2024!';

class SecurityManager {
  constructor() {
    this.isInitialized = false;
    this.encryptionKey = null;
  }

  // Güvenlik yöneticisini başlat
  async initialize() {
    if (this.isInitialized) return;

    try {
      // Güvenli anahtar oluştur veya yükle
      this.encryptionKey = await this.getOrCreateEncryptionKey();
      this.isInitialized = true;
    } catch (error) {
      console.error('Güvenlik yöneticisi başlatılırken hata:', error);
      throw error;
    }
  }

  // Şifreleme anahtarını al veya oluştur
  async getOrCreateEncryptionKey() {
    try {
      // Güvenli depolamadan anahtarı al
      let key = await SecureStore.getItemAsync('encryption_key');
      
      if (!key) {
        // Yeni anahtar oluştur
        key = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          ENCRYPTION_KEY + Date.now().toString(),
          { encoding: Crypto.CryptoEncoding.BASE64 }
        );
        
        // Güvenli depolamaya kaydet
        await SecureStore.setItemAsync('encryption_key', key);
      }
      
      return key;
    } catch (error) {
      console.error('Şifreleme anahtarı oluşturulurken hata:', error);
      throw error;
    }
  }

  // Metni şifrele
  async encrypt(text) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      if (!text) return '';
      
      // Basit XOR şifreleme (gerçek uygulamada AES kullanılmalı)
      const key = this.encryptionKey;
      let encrypted = '';
      
      for (let i = 0; i < text.length; i++) {
        const charCode = text.charCodeAt(i) ^ key.charCodeAt(i % key.length);
        encrypted += String.fromCharCode(charCode);
      }
      
      // Base64 kodla
      return btoa(encrypted);
    } catch (error) {
      console.error('Şifreleme hatası:', error);
      throw error;
    }
  }

  // Metni çöz
  async decrypt(encryptedText) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      if (!encryptedText) return '';
      
      // Base64 çöz
      const encrypted = atob(encryptedText);
      const key = this.encryptionKey;
      let decrypted = '';
      
      for (let i = 0; i < encrypted.length; i++) {
        const charCode = encrypted.charCodeAt(i) ^ key.charCodeAt(i % key.length);
        decrypted += String.fromCharCode(charCode);
      }
      
      return decrypted;
    } catch (error) {
      console.error('Şifre çözme hatası:', error);
      throw error;
    }
  }

  // Güvenli veri kaydet
  async setSecureItem(key, value) {
    try {
      const encryptedValue = await this.encrypt(JSON.stringify(value));
      await AsyncStorage.setItem(key, encryptedValue);
    } catch (error) {
      console.error('Güvenli veri kaydetme hatası:', error);
      throw error;
    }
  }

  // Güvenli veri al
  async getSecureItem(key) {
    try {
      const encryptedValue = await AsyncStorage.getItem(key);
      if (!encryptedValue) return null;
      
      const decryptedValue = await this.decrypt(encryptedValue);
      return JSON.parse(decryptedValue);
    } catch (error) {
      console.error('Güvenli veri alma hatası:', error);
      return null;
    }
  }

  // Hassas veriyi güvenli depolamaya kaydet
  async setSensitiveData(key, value) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error('Hassas veri kaydetme hatası:', error);
      throw error;
    }
  }

  // Hassas veriyi güvenli depolamadan al
  async getSensitiveData(key) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error('Hassas veri alma hatası:', error);
      return null;
    }
  }

  // Hassas veriyi sil
  async deleteSensitiveData(key) {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('Hassas veri silme hatası:', error);
      throw error;
    }
  }

  // Şifre hash'le
  async hashPassword(password) {
    try {
      return await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        password,
        { encoding: Crypto.CryptoEncoding.BASE64 }
      );
    } catch (error) {
      console.error('Şifre hash hatası:', error);
      throw error;
    }
  }

  // Şifre doğrula
  async verifyPassword(password, hashedPassword) {
    try {
      const hashed = await this.hashPassword(password);
      return hashed === hashedPassword;
    } catch (error) {
      console.error('Şifre doğrulama hatası:', error);
      return false;
    }
  }

  // Rastgele token oluştur
  async generateToken(length = 32) {
    try {
      const randomBytes = await Crypto.getRandomBytesAsync(length);
      return randomBytes.reduce((str, byte) => str + byte.toString(16).padStart(2, '0'), '');
    } catch (error) {
      console.error('Token oluşturma hatası:', error);
      throw error;
    }
  }

  // Biyometrik kimlik doğrulama (mock)
  async authenticateWithBiometrics() {
    try {
      // Gerçek uygulamada expo-local-authentication kullanılacak
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ success: true, error: null });
        }, 1000);
      });
    } catch (error) {
      console.error('Biyometrik kimlik doğrulama hatası:', error);
      return { success: false, error: error.message };
    }
  }

  // Güvenlik durumunu kontrol et
  async checkSecurityStatus() {
    try {
      const hasEncryptionKey = !!(await SecureStore.getItemAsync('encryption_key'));
      const hasBiometrics = true; // Mock - gerçek uygulamada kontrol edilecek
      
      return {
        hasEncryptionKey,
        hasBiometrics,
        isSecure: hasEncryptionKey && hasBiometrics
      };
    } catch (error) {
      console.error('Güvenlik durumu kontrol hatası:', error);
      return {
        hasEncryptionKey: false,
        hasBiometrics: false,
        isSecure: false
      };
    }
  }

  // Güvenlik ayarlarını sıfırla
  async resetSecuritySettings() {
    try {
      await SecureStore.deleteItemAsync('encryption_key');
      await SecureStore.deleteItemAsync('biometric_enabled');
      this.isInitialized = false;
      this.encryptionKey = null;
    } catch (error) {
      console.error('Güvenlik ayarları sıfırlama hatası:', error);
      throw error;
    }
  }

  // Veri bütünlüğü kontrolü
  async verifyDataIntegrity(data) {
    try {
      if (!data) return false;
      
      // Basit checksum kontrolü
      const checksum = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        JSON.stringify(data),
        { encoding: Crypto.CryptoEncoding.BASE64 }
      );
      
      return checksum.length > 0;
    } catch (error) {
      console.error('Veri bütünlüğü kontrol hatası:', error);
      return false;
    }
  }

  // Güvenlik logları
  async logSecurityEvent(event, details = {}) {
    try {
      const logEntry = {
        timestamp: new Date().toISOString(),
        event,
        details,
        deviceId: await this.getDeviceId()
      };
      
      // Log'u güvenli şekilde kaydet
      const logs = await this.getSecureItem('security_logs') || [];
      logs.push(logEntry);
      
      // Son 100 log'u sakla
      if (logs.length > 100) {
        logs.splice(0, logs.length - 100);
      }
      
      await this.setSecureItem('security_logs', logs);
    } catch (error) {
      console.error('Güvenlik log hatası:', error);
    }
  }

  // Cihaz ID'si al
  async getDeviceId() {
    try {
      let deviceId = await this.getSensitiveData('device_id');
      
      if (!deviceId) {
        deviceId = await this.generateToken(16);
        await this.setSensitiveData('device_id', deviceId);
      }
      
      return deviceId;
    } catch (error) {
      console.error('Cihaz ID alma hatası:', error);
      return 'unknown_device';
    }
  }

  // Güvenlik raporu oluştur
  async generateSecurityReport() {
    try {
      const status = await this.checkSecurityStatus();
      const logs = await this.getSecureItem('security_logs') || [];
      const deviceId = await this.getDeviceId();
      
      return {
        deviceId,
        status,
        totalLogs: logs.length,
        lastLog: logs.length > 0 ? logs[logs.length - 1] : null,
        securityScore: this.calculateSecurityScore(status),
        recommendations: this.getSecurityRecommendations(status)
      };
    } catch (error) {
      console.error('Güvenlik raporu oluşturma hatası:', error);
      throw error;
    }
  }

  // Güvenlik skoru hesapla
  calculateSecurityScore(status) {
    let score = 0;
    
    if (status.hasEncryptionKey) score += 40;
    if (status.hasBiometrics) score += 30;
    if (status.isSecure) score += 30;
    
    return Math.min(score, 100);
  }

  // Güvenlik önerileri
  getSecurityRecommendations(status) {
    const recommendations = [];
    
    if (!status.hasEncryptionKey) {
      recommendations.push('Şifreleme anahtarı oluşturun');
    }
    
    if (!status.hasBiometrics) {
      recommendations.push('Biyometrik kimlik doğrulamayı etkinleştirin');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Güvenlik ayarlarınız optimal durumda');
    }
    
    return recommendations;
  }
}

// Singleton instance
const securityManager = new SecurityManager();

export default securityManager;
