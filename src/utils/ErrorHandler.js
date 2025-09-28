// Hata Yönetimi ve Geri Dönüş Sistemi
// Hata yakalama, loglama ve kullanıcı bildirimleri

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

// Hata türleri
export const ERROR_TYPES = {
  NETWORK: 'network',
  AUTHENTICATION: 'authentication',
  VALIDATION: 'validation',
  PERMISSION: 'permission',
  STORAGE: 'storage',
  BANK_INTEGRATION: 'bank_integration',
  UNKNOWN: 'unknown'
};

// Hata seviyeleri
export const ERROR_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Hata kategorileri
export const ERROR_CATEGORIES = {
  USER_ERROR: 'user_error',
  SYSTEM_ERROR: 'system_error',
  EXTERNAL_ERROR: 'external_error',
  SECURITY_ERROR: 'security_error'
};

class ErrorHandler {
  constructor() {
    this.errorLogs = [];
    this.maxLogs = 1000;
    this.isInitialized = false;
  }

  // Hata yöneticisini başlat
  async initialize() {
    if (this.isInitialized) return;

    try {
      await this.loadErrorLogs();
      this.isInitialized = true;
    } catch (error) {
      console.error('Hata yöneticisi başlatılırken hata:', error);
    }
  }

  // Hata loglarını yükle
  async loadErrorLogs() {
    try {
      const stored = await AsyncStorage.getItem('error_logs');
      if (stored) {
        this.errorLogs = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Hata logları yüklenirken hata:', error);
      this.errorLogs = [];
    }
  }

  // Hata loglarını kaydet
  async saveErrorLogs() {
    try {
      // Son maxLogs kadar log'u sakla
      const logsToSave = this.errorLogs.slice(-this.maxLogs);
      await AsyncStorage.setItem('error_logs', JSON.stringify(logsToSave));
      this.errorLogs = logsToSave;
    } catch (error) {
      console.error('Hata logları kaydedilirken hata:', error);
    }
  }

  // Hata yakala ve işle
  async handleError(error, context = {}) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const errorInfo = this.analyzeError(error, context);
    await this.logError(errorInfo);
    
    // Kullanıcıya bildirim göster
    this.showUserNotification(errorInfo);
    
    return errorInfo;
  }

  // Hatayı analiz et
  analyzeError(error, context) {
    const timestamp = new Date().toISOString();
    const errorId = this.generateErrorId();
    
    let errorType = ERROR_TYPES.UNKNOWN;
    let errorLevel = ERROR_LEVELS.MEDIUM;
    let errorCategory = ERROR_CATEGORIES.SYSTEM_ERROR;
    let userMessage = 'Beklenmeyen bir hata oluştu';
    let technicalMessage = error.message || 'Bilinmeyen hata';
    let recoveryActions = [];

    // Hata türünü belirle
    if (error.message) {
      const message = error.message.toLowerCase();
      
      if (message.includes('network') || message.includes('fetch') || message.includes('timeout')) {
        errorType = ERROR_TYPES.NETWORK;
        errorLevel = ERROR_LEVELS.MEDIUM;
        userMessage = 'İnternet bağlantısı sorunu';
        recoveryActions = ['İnternet bağlantınızı kontrol edin', 'Tekrar deneyin'];
      } else if (message.includes('auth') || message.includes('login') || message.includes('token')) {
        errorType = ERROR_TYPES.AUTHENTICATION;
        errorLevel = ERROR_LEVELS.HIGH;
        userMessage = 'Kimlik doğrulama hatası';
        recoveryActions = ['Tekrar giriş yapın', 'Şifrenizi kontrol edin'];
      } else if (message.includes('permission') || message.includes('access')) {
        errorType = ERROR_TYPES.PERMISSION;
        errorLevel = ERROR_LEVELS.HIGH;
        userMessage = 'Yetki hatası';
        recoveryActions = ['Uygulama izinlerini kontrol edin'];
      } else if (message.includes('storage') || message.includes('database')) {
        errorType = ERROR_TYPES.STORAGE;
        errorLevel = ERROR_LEVELS.HIGH;
        userMessage = 'Veri depolama hatası';
        recoveryActions = ['Uygulamayı yeniden başlatın'];
      } else if (message.includes('bank') || message.includes('connection')) {
        errorType = ERROR_TYPES.BANK_INTEGRATION;
        errorLevel = ERROR_LEVELS.MEDIUM;
        userMessage = 'Banka bağlantı hatası';
        recoveryActions = ['Banka bağlantısını kontrol edin', 'Tekrar deneyin'];
      }
    }

    // Hata kategorisini belirle
    if (errorType === ERROR_TYPES.AUTHENTICATION || errorType === ERROR_TYPES.PERMISSION) {
      errorCategory = ERROR_CATEGORIES.SECURITY_ERROR;
    } else if (errorType === ERROR_TYPES.NETWORK) {
      errorCategory = ERROR_CATEGORIES.EXTERNAL_ERROR;
    }

    return {
      id: errorId,
      timestamp,
      type: errorType,
      level: errorLevel,
      category: errorCategory,
      userMessage,
      technicalMessage,
      recoveryActions,
      context,
      stack: error.stack,
      originalError: error
    };
  }

  // Hata logla
  async logError(errorInfo) {
    try {
      this.errorLogs.push(errorInfo);
      await this.saveErrorLogs();
      
      // Kritik hatalar için ek işlemler
      if (errorInfo.level === ERROR_LEVELS.CRITICAL) {
        await this.handleCriticalError(errorInfo);
      }
    } catch (error) {
      console.error('Hata loglama hatası:', error);
    }
  }

  // Kritik hata işle
  async handleCriticalError(errorInfo) {
    try {
      // Kritik hata bildirimi
      console.error('KRİTİK HATA:', errorInfo);
      
      // Gerekirse veri yedekleme
      if (errorInfo.type === ERROR_TYPES.STORAGE) {
        await this.backupCriticalData();
      }
    } catch (error) {
      console.error('Kritik hata işleme hatası:', error);
    }
  }

  // Kullanıcı bildirimi göster
  showUserNotification(errorInfo) {
    const { level, userMessage, recoveryActions } = errorInfo;
    
    // Düşük seviye hatalar için console log
    if (level === ERROR_LEVELS.LOW) {
      console.warn('Hata:', userMessage);
      return;
    }
    
    // Orta ve yüksek seviye hatalar için Alert
    const title = level === ERROR_LEVELS.HIGH || level === ERROR_LEVELS.CRITICAL 
      ? 'Hata' 
      : 'Bilgi';
    
    const message = recoveryActions.length > 0 
      ? `${userMessage}\n\nÖneriler:\n${recoveryActions.map(action => `• ${action}`).join('\n')}`
      : userMessage;
    
    Alert.alert(title, message, [
      { text: 'Tamam', style: 'default' }
    ]);
  }

  // Hata ID'si oluştur
  generateErrorId() {
    return `ERR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Kritik veri yedekle
  async backupCriticalData() {
    try {
      // Önemli verileri yedekle
      const criticalData = {
        timestamp: new Date().toISOString(),
        userSettings: await AsyncStorage.getItem('user_settings'),
        appState: await AsyncStorage.getItem('app_state')
      };
      
      await AsyncStorage.setItem('critical_backup', JSON.stringify(criticalData));
    } catch (error) {
      console.error('Kritik veri yedekleme hatası:', error);
    }
  }

  // Hata istatistikleri
  getErrorStats() {
    const stats = {
      total: this.errorLogs.length,
      byType: {},
      byLevel: {},
      byCategory: {},
      recent: this.errorLogs.slice(-10),
      critical: this.errorLogs.filter(log => log.level === ERROR_LEVELS.CRITICAL).length
    };
    
    // Tür bazında sayım
    this.errorLogs.forEach(log => {
      stats.byType[log.type] = (stats.byType[log.type] || 0) + 1;
      stats.byLevel[log.level] = (stats.byLevel[log.level] || 0) + 1;
      stats.byCategory[log.category] = (stats.byCategory[log.category] || 0) + 1;
    });
    
    return stats;
  }

  // Hata loglarını temizle
  async clearErrorLogs() {
    try {
      this.errorLogs = [];
      await AsyncStorage.removeItem('error_logs');
    } catch (error) {
      console.error('Hata logları temizleme hatası:', error);
    }
  }

  // Belirli türdeki hataları filtrele
  getErrorsByType(type) {
    return this.errorLogs.filter(log => log.type === type);
  }

  // Belirli seviyedeki hataları filtrele
  getErrorsByLevel(level) {
    return this.errorLogs.filter(log => log.level === level);
  }

  // Son N günün hatalarını getir
  getRecentErrors(days = 7) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return this.errorLogs.filter(log => 
      new Date(log.timestamp) >= cutoffDate
    );
  }

  // Hata raporu oluştur
  generateErrorReport() {
    const stats = this.getErrorStats();
    const recentErrors = this.getRecentErrors(30);
    
    return {
      generatedAt: new Date().toISOString(),
      summary: {
        totalErrors: stats.total,
        criticalErrors: stats.critical,
        recentErrors: recentErrors.length
      },
      breakdown: {
        byType: stats.byType,
        byLevel: stats.byLevel,
        byCategory: stats.byCategory
      },
      recentErrors: recentErrors.slice(-20),
      recommendations: this.getErrorRecommendations(stats)
    };
  }

  // Hata önerileri
  getErrorRecommendations(stats) {
    const recommendations = [];
    
    if (stats.byType[ERROR_TYPES.NETWORK] > 10) {
      recommendations.push('İnternet bağlantısı sorunları yaşanıyor. Bağlantıyı kontrol edin.');
    }
    
    if (stats.byType[ERROR_TYPES.AUTHENTICATION] > 5) {
      recommendations.push('Kimlik doğrulama sorunları var. Şifrenizi kontrol edin.');
    }
    
    if (stats.byType[ERROR_TYPES.STORAGE] > 3) {
      recommendations.push('Veri depolama sorunları var. Uygulamayı yeniden başlatın.');
    }
    
    if (stats.critical > 0) {
      recommendations.push('Kritik hatalar tespit edildi. Uygulama desteği ile iletişime geçin.');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Hata durumu normal seviyede.');
    }
    
    return recommendations;
  }

  // Hata kurtarma
  async recoverFromError(errorType) {
    try {
      switch (errorType) {
        case ERROR_TYPES.STORAGE:
          await this.recoverStorage();
          break;
        case ERROR_TYPES.AUTHENTICATION:
          await this.recoverAuthentication();
          break;
        case ERROR_TYPES.NETWORK:
          await this.recoverNetwork();
          break;
        default:
          await this.recoverGeneric();
      }
    } catch (error) {
      console.error('Hata kurtarma hatası:', error);
    }
  }

  // Depolama kurtarma
  async recoverStorage() {
    try {
      // Kritik veri yedekten geri yükle
      const backup = await AsyncStorage.getItem('critical_backup');
      if (backup) {
        const data = JSON.parse(backup);
        // Gerekli verileri geri yükle
        console.log('Depolama kurtarma başlatıldı');
      }
    } catch (error) {
      console.error('Depolama kurtarma hatası:', error);
    }
  }

  // Kimlik doğrulama kurtarma
  async recoverAuthentication() {
    try {
      // Oturum bilgilerini temizle
      await AsyncStorage.removeItem('user_token');
      await AsyncStorage.removeItem('user_session');
      console.log('Kimlik doğrulama kurtarma başlatıldı');
    } catch (error) {
      console.error('Kimlik doğrulama kurtarma hatası:', error);
    }
  }

  // Ağ kurtarma
  async recoverNetwork() {
    try {
      // Ağ durumunu kontrol et
      console.log('Ağ kurtarma başlatıldı');
    } catch (error) {
      console.error('Ağ kurtarma hatası:', error);
    }
  }

  // Genel kurtarma
  async recoverGeneric() {
    try {
      // Genel kurtarma işlemleri
      console.log('Genel kurtarma başlatıldı');
    } catch (error) {
      console.error('Genel kurtarma hatası:', error);
    }
  }
}

// Singleton instance
const errorHandler = new ErrorHandler();

export default errorHandler;
