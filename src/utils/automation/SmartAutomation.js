// Akıllı Otomasyon Sistemi
// Tekrarlayan işlemler, akıllı kategorileme, bütçe uyarıları, otomatik transferler, fatura hatırlatmaları

import AsyncStorage from '@react-native-async-storage/async-storage';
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

// Tekrarlayan işlemler sistemi
export class RecurringTransactionsManager {
  constructor() {
    this.recurringTransactions = [];
    this.loadRecurringTransactions();
  }

  async loadRecurringTransactions() {
    try {
      const stored = await AsyncStorage.getItem('recurringTransactions');
      this.recurringTransactions = stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Tekrarlayan işlemler yüklenemedi:', error);
      this.recurringTransactions = [];
    }
  }

  async saveRecurringTransactions() {
    try {
      await AsyncStorage.setItem('recurringTransactions', JSON.stringify(this.recurringTransactions));
    } catch (error) {
      console.error('Tekrarlayan işlemler kaydedilemedi:', error);
    }
  }

  addRecurringTransaction(transaction) {
    const recurringTransaction = {
      id: Date.now().toString(),
      ...transaction,
      createdAt: new Date().toISOString(),
      lastExecuted: null,
      nextExecution: this.calculateNextExecution(transaction.frequency, transaction.startDate),
      isActive: true
    };
    
    this.recurringTransactions.push(recurringTransaction);
    this.saveRecurringTransactions();
    this.scheduleNotification(recurringTransaction);
    
    return recurringTransaction;
  }

  updateRecurringTransaction(id, updates) {
    const index = this.recurringTransactions.findIndex(rt => rt.id === id);
    if (index !== -1) {
      this.recurringTransactions[index] = {
        ...this.recurringTransactions[index],
        ...updates,
        nextExecution: updates.frequency ? 
          this.calculateNextExecution(updates.frequency, updates.startDate || this.recurringTransactions[index].startDate) :
          this.recurringTransactions[index].nextExecution
      };
      this.saveRecurringTransactions();
      this.scheduleNotification(this.recurringTransactions[index]);
    }
  }

  deleteRecurringTransaction(id) {
    this.recurringTransactions = this.recurringTransactions.filter(rt => rt.id !== id);
    this.saveRecurringTransactions();
    this.cancelNotification(id);
  }

  getRecurringTransactions() {
    return this.recurringTransactions;
  }

  getActiveRecurringTransactions() {
    return this.recurringTransactions.filter(rt => rt.isActive);
  }

  checkAndExecuteRecurringTransactions() {
    const now = new Date();
    const toExecute = this.recurringTransactions.filter(rt => 
      rt.isActive && 
      new Date(rt.nextExecution) <= now
    );

    return toExecute.map(rt => {
      // Son çalıştırma tarihini güncelle
      rt.lastExecuted = now.toISOString();
      rt.nextExecution = this.calculateNextExecution(rt.frequency, rt.startDate);
      
      // Yeni işlem oluştur
      const newTransaction = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        type: rt.type,
        amountTRY: rt.amountTRY,
        categoryId: rt.categoryId,
        accountId: rt.accountId,
        description: rt.description,
        date: now.toISOString(),
        isRecurring: true,
        recurringTransactionId: rt.id
      };

      this.saveRecurringTransactions();
      return newTransaction;
    });
  }

  calculateNextExecution(frequency, startDate) {
    const start = new Date(startDate);
    const now = new Date();
    
    switch (frequency) {
      case 'daily':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
      case 'weekly':
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      case 'monthly':
        return new Date(now.getFullYear(), now.getMonth() + 1, start.getDate());
      case 'yearly':
        return new Date(now.getFullYear() + 1, start.getMonth(), start.getDate());
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  async scheduleNotification(recurringTransaction) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Tekrarlayan İşlem Hatırlatması',
          body: `${recurringTransaction.description} - ${recurringTransaction.amountTRY} TL`,
          data: { 
            type: 'recurring_transaction',
            id: recurringTransaction.id 
          },
        },
        trigger: {
          date: new Date(recurringTransaction.nextExecution),
        },
      });
    } catch (error) {
      console.error('Bildirim planlanamadı:', error);
    }
  }

  async cancelNotification(id) {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      const notificationToCancel = scheduledNotifications.find(
        notification => notification.content.data?.id === id
      );
      
      if (notificationToCancel) {
        await Notifications.cancelScheduledNotificationAsync(notificationToCancel.identifier);
      }
    } catch (error) {
      console.error('Bildirim iptal edilemedi:', error);
    }
  }
}

// Akıllı kategorileme sistemi
export class SmartCategorizationManager {
  constructor() {
    this.categorizationRules = [];
    this.loadCategorizationRules();
  }

  async loadCategorizationRules() {
    try {
      const stored = await AsyncStorage.getItem('categorizationRules');
      this.categorizationRules = stored ? JSON.parse(stored) : this.getDefaultRules();
    } catch (error) {
      console.error('Kategorileme kuralları yüklenemedi:', error);
      this.categorizationRules = this.getDefaultRules();
    }
  }

  async saveCategorizationRules() {
    try {
      await AsyncStorage.setItem('categorizationRules', JSON.stringify(this.categorizationRules));
    } catch (error) {
      console.error('Kategorileme kuralları kaydedilemedi:', error);
    }
  }

  getDefaultRules() {
    return [
      {
        id: '1',
        name: 'Market Alışverişi',
        keywords: ['market', 'süpermarket', 'migros', 'a101', 'bim', 'şok', 'carrefour'],
        categoryId: 'food',
        priority: 1
      },
      {
        id: '2',
        name: 'Benzin',
        keywords: ['benzin', 'petrol', 'shell', 'bp', 'total', 'petrol ofisi'],
        categoryId: 'transport',
        priority: 1
      },
      {
        id: '3',
        name: 'Restoran',
        keywords: ['restoran', 'cafe', 'kahve', 'yemek', 'mcdonalds', 'burger king', 'kfc'],
        categoryId: 'food',
        priority: 1
      },
      {
        id: '4',
        name: 'Eczane',
        keywords: ['eczane', 'ilaç', 'sağlık', 'vitamin'],
        categoryId: 'health',
        priority: 1
      },
      {
        id: '5',
        name: 'Elektrik Faturası',
        keywords: ['elektrik', 'tedaş', 'aedas', 'enerji'],
        categoryId: 'utilities',
        priority: 1
      },
      {
        id: '6',
        name: 'Su Faturası',
        keywords: ['su', 'su faturası', 'iski', 'aski'],
        categoryId: 'utilities',
        priority: 1
      },
      {
        id: '7',
        name: 'İnternet Faturası',
        keywords: ['internet', 'turkcell', 'vodafone', 'turk telekom'],
        categoryId: 'utilities',
        priority: 1
      },
      {
        id: '8',
        name: 'Kira',
        keywords: ['kira', 'ev kirası', 'daire kirası'],
        categoryId: 'housing',
        priority: 1
      }
    ];
  }

  categorizeTransaction(transaction) {
    const description = transaction.description.toLowerCase();
    
    // Öncelik sırasına göre kuralları kontrol et
    const sortedRules = this.categorizationRules.sort((a, b) => b.priority - a.priority);
    
    for (const rule of sortedRules) {
      if (rule.keywords.some(keyword => description.includes(keyword.toLowerCase()))) {
        return {
          ...transaction,
          categoryId: rule.categoryId,
          autoCategorized: true,
          categorizationRule: rule.name
        };
      }
    }
    
    return transaction;
  }

  addCategorizationRule(rule) {
    const newRule = {
      id: Date.now().toString(),
      ...rule,
      createdAt: new Date().toISOString()
    };
    
    this.categorizationRules.push(newRule);
    this.saveCategorizationRules();
    return newRule;
  }

  updateCategorizationRule(id, updates) {
    const index = this.categorizationRules.findIndex(rule => rule.id === id);
    if (index !== -1) {
      this.categorizationRules[index] = {
        ...this.categorizationRules[index],
        ...updates
      };
      this.saveCategorizationRules();
    }
  }

  deleteCategorizationRule(id) {
    this.categorizationRules = this.categorizationRules.filter(rule => rule.id !== id);
    this.saveCategorizationRules();
  }

  getCategorizationRules() {
    return this.categorizationRules;
  }

  getCategorizationStats(transactions) {
    const stats = {
      totalTransactions: transactions.length,
      autoCategorized: 0,
      manualCategorized: 0,
      uncategorized: 0,
      ruleUsage: {}
    };

    transactions.forEach(transaction => {
      if (transaction.autoCategorized) {
        stats.autoCategorized++;
        if (transaction.categorizationRule) {
          stats.ruleUsage[transaction.categorizationRule] = 
            (stats.ruleUsage[transaction.categorizationRule] || 0) + 1;
        }
      } else if (transaction.categoryId) {
        stats.manualCategorized++;
      } else {
        stats.uncategorized++;
      }
    });

    return stats;
  }
}

// Bütçe uyarıları sistemi
export class BudgetAlertsManager {
  constructor() {
    this.alertSettings = {};
    this.loadAlertSettings();
  }

  async loadAlertSettings() {
    try {
      const stored = await AsyncStorage.getItem('budgetAlertSettings');
      this.alertSettings = stored ? JSON.parse(stored) : this.getDefaultAlertSettings();
    } catch (error) {
      console.error('Bütçe uyarı ayarları yüklenemedi:', error);
      this.alertSettings = this.getDefaultAlertSettings();
    }
  }

  async saveAlertSettings() {
    try {
      await AsyncStorage.setItem('budgetAlertSettings', JSON.stringify(this.alertSettings));
    } catch (error) {
      console.error('Bütçe uyarı ayarları kaydedilemedi:', error);
    }
  }

  getDefaultAlertSettings() {
    return {
      enabled: true,
      thresholds: {
        warning: 0.8,    // %80
        critical: 0.95,  // %95
        exceeded: 1.0    // %100
      },
      notificationTypes: {
        push: true,
        email: false,
        sms: false
      },
      alertFrequency: 'daily' // daily, weekly, monthly
    };
  }

  checkBudgetAlerts(budgets, transactions) {
    const alerts = [];
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    budgets.forEach(budget => {
      const spent = transactions
        .filter(t => 
          t.type === 'expense' && 
          t.categoryId === budget.categoryId &&
          new Date(t.date).getMonth() === currentMonth &&
          new Date(t.date).getFullYear() === currentYear
        )
        .reduce((sum, t) => sum + t.amountTRY, 0);

      const spentPercentage = spent / budget.limitTRY;
      const remaining = budget.limitTRY - spent;

      if (spentPercentage >= this.alertSettings.thresholds.exceeded) {
        alerts.push({
          type: 'exceeded',
          budgetId: budget.id,
          budgetName: budget.name,
          spent,
          limit: budget.limitTRY,
          percentage: spentPercentage,
          message: `Bütçe aşıldı! ${budget.name} için ${spent} TL harcandı (limit: ${budget.limitTRY} TL)`,
          severity: 'critical',
          action: 'immediate'
        });
      } else if (spentPercentage >= this.alertSettings.thresholds.critical) {
        alerts.push({
          type: 'critical',
          budgetId: budget.id,
          budgetName: budget.name,
          spent,
          limit: budget.limitTRY,
          percentage: spentPercentage,
          remaining,
          message: `Kritik seviye! ${budget.name} bütçesinin %${Math.round(spentPercentage * 100)}'i kullanıldı. Kalan: ${remaining} TL`,
          severity: 'high',
          action: 'urgent'
        });
      } else if (spentPercentage >= this.alertSettings.thresholds.warning) {
        alerts.push({
          type: 'warning',
          budgetId: budget.id,
          budgetName: budget.name,
          spent,
          limit: budget.limitTRY,
          percentage: spentPercentage,
          remaining,
          message: `Uyarı! ${budget.name} bütçesinin %${Math.round(spentPercentage * 100)}'i kullanıldı. Kalan: ${remaining} TL`,
          severity: 'medium',
          action: 'monitor'
        });
      }
    });

    return alerts;
  }

  async sendBudgetAlert(alert) {
    if (!this.alertSettings.enabled) return;

    try {
      if (this.alertSettings.notificationTypes.push) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Bütçe Uyarısı',
            body: alert.message,
            data: { 
              type: 'budget_alert',
              alertId: alert.budgetId,
              severity: alert.severity
            },
          },
          trigger: null, // Hemen gönder
        });
      }
    } catch (error) {
      console.error('Bütçe uyarısı gönderilemedi:', error);
    }
  }

  updateAlertSettings(settings) {
    this.alertSettings = { ...this.alertSettings, ...settings };
    this.saveAlertSettings();
  }

  getAlertSettings() {
    return this.alertSettings;
  }
}

// Otomatik transferler sistemi
export class AutoTransfersManager {
  constructor() {
    this.autoTransfers = [];
    this.loadAutoTransfers();
  }

  async loadAutoTransfers() {
    try {
      const stored = await AsyncStorage.getItem('autoTransfers');
      this.autoTransfers = stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Otomatik transferler yüklenemedi:', error);
      this.autoTransfers = [];
    }
  }

  async saveAutoTransfers() {
    try {
      await AsyncStorage.setItem('autoTransfers', JSON.stringify(this.autoTransfers));
    } catch (error) {
      console.error('Otomatik transferler kaydedilemedi:', error);
    }
  }

  addAutoTransfer(transfer) {
    const autoTransfer = {
      id: Date.now().toString(),
      ...transfer,
      createdAt: new Date().toISOString(),
      lastExecuted: null,
      nextExecution: this.calculateNextExecution(transfer.frequency, transfer.startDate),
      isActive: true
    };
    
    this.autoTransfers.push(autoTransfer);
    this.saveAutoTransfers();
    this.scheduleNotification(autoTransfer);
    
    return autoTransfer;
  }

  updateAutoTransfer(id, updates) {
    const index = this.autoTransfers.findIndex(at => at.id === id);
    if (index !== -1) {
      this.autoTransfers[index] = {
        ...this.autoTransfers[index],
        ...updates,
        nextExecution: updates.frequency ? 
          this.calculateNextExecution(updates.frequency, updates.startDate || this.autoTransfers[index].startDate) :
          this.autoTransfers[index].nextExecution
      };
      this.saveAutoTransfers();
      this.scheduleNotification(this.autoTransfers[index]);
    }
  }

  deleteAutoTransfer(id) {
    this.autoTransfers = this.autoTransfers.filter(at => at.id !== id);
    this.saveAutoTransfers();
    this.cancelNotification(id);
  }

  getAutoTransfers() {
    return this.autoTransfers;
  }

  getActiveAutoTransfers() {
    return this.autoTransfers.filter(at => at.isActive);
  }

  checkAndExecuteAutoTransfers() {
    const now = new Date();
    const toExecute = this.autoTransfers.filter(at => 
      at.isActive && 
      new Date(at.nextExecution) <= now
    );

    return toExecute.map(at => {
      // Son çalıştırma tarihini güncelle
      at.lastExecuted = now.toISOString();
      at.nextExecution = this.calculateNextExecution(at.frequency, at.startDate);
      
      // Yeni transfer oluştur
      const newTransfer = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        fromAccountId: at.fromAccountId,
        toAccountId: at.toAccountId,
        amountTRY: at.amountTRY,
        description: at.description,
        date: now.toISOString(),
        isAutoTransfer: true,
        autoTransferId: at.id
      };

      this.saveAutoTransfers();
      return newTransfer;
    });
  }

  calculateNextExecution(frequency, startDate) {
    const start = new Date(startDate);
    const now = new Date();
    
    switch (frequency) {
      case 'daily':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
      case 'weekly':
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      case 'monthly':
        return new Date(now.getFullYear(), now.getMonth() + 1, start.getDate());
      case 'yearly':
        return new Date(now.getFullYear() + 1, start.getMonth(), start.getDate());
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  async scheduleNotification(autoTransfer) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Otomatik Transfer Hatırlatması',
          body: `${autoTransfer.description} - ${autoTransfer.amountTRY} TL`,
          data: { 
            type: 'auto_transfer',
            id: autoTransfer.id 
          },
        },
        trigger: {
          date: new Date(autoTransfer.nextExecution),
        },
      });
    } catch (error) {
      console.error('Bildirim planlanamadı:', error);
    }
  }

  async cancelNotification(id) {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      const notificationToCancel = scheduledNotifications.find(
        notification => notification.content.data?.id === id
      );
      
      if (notificationToCancel) {
        await Notifications.cancelScheduledNotificationAsync(notificationToCancel.identifier);
      }
    } catch (error) {
      console.error('Bildirim iptal edilemedi:', error);
    }
  }
}

// Fatura hatırlatmaları sistemi
export class BillRemindersManager {
  constructor() {
    this.billReminders = [];
    this.loadBillReminders();
  }

  async loadBillReminders() {
    try {
      const stored = await AsyncStorage.getItem('billReminders');
      this.billReminders = stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Fatura hatırlatmaları yüklenemedi:', error);
      this.billReminders = [];
    }
  }

  async saveBillReminders() {
    try {
      await AsyncStorage.setItem('billReminders', JSON.stringify(this.billReminders));
    } catch (error) {
      console.error('Fatura hatırlatmaları kaydedilemedi:', error);
    }
  }

  addBillReminder(reminder) {
    const billReminder = {
      id: Date.now().toString(),
      ...reminder,
      createdAt: new Date().toISOString(),
      lastReminded: null,
      nextReminder: this.calculateNextReminder(reminder.dueDate, reminder.reminderDays),
      isActive: true
    };
    
    this.billReminders.push(billReminder);
    this.saveBillReminders();
    this.scheduleNotification(billReminder);
    
    return billReminder;
  }

  updateBillReminder(id, updates) {
    const index = this.billReminders.findIndex(br => br.id === id);
    if (index !== -1) {
      this.billReminders[index] = {
        ...this.billReminders[index],
        ...updates,
        nextReminder: updates.dueDate ? 
          this.calculateNextReminder(updates.dueDate, updates.reminderDays || this.billReminders[index].reminderDays) :
          this.billReminders[index].nextReminder
      };
      this.saveBillReminders();
      this.scheduleNotification(this.billReminders[index]);
    }
  }

  deleteBillReminder(id) {
    this.billReminders = this.billReminders.filter(br => br.id !== id);
    this.saveBillReminders();
    this.cancelNotification(id);
  }

  getBillReminders() {
    return this.billReminders;
  }

  getActiveBillReminders() {
    return this.billReminders.filter(br => br.isActive);
  }

  checkAndSendBillReminders() {
    const now = new Date();
    const toRemind = this.billReminders.filter(br => 
      br.isActive && 
      new Date(br.nextReminder) <= now
    );

    return toRemind.map(br => {
      // Son hatırlatma tarihini güncelle
      br.lastReminded = now.toISOString();
      br.nextReminder = this.calculateNextReminder(br.dueDate, br.reminderDays);
      
      this.saveBillReminders();
      return br;
    });
  }

  calculateNextReminder(dueDate, reminderDays) {
    const due = new Date(dueDate);
    const reminderDate = new Date(due.getTime() - (reminderDays * 24 * 60 * 60 * 1000));
    return reminderDate;
  }

  async scheduleNotification(billReminder) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Fatura Hatırlatması',
          body: `${billReminder.name} - ${billReminder.amount} TL (Vade: ${new Date(billReminder.dueDate).toLocaleDateString('tr-TR')})`,
          data: { 
            type: 'bill_reminder',
            id: billReminder.id 
          },
        },
        trigger: {
          date: new Date(billReminder.nextReminder),
        },
      });
    } catch (error) {
      console.error('Bildirim planlanamadı:', error);
    }
  }

  async cancelNotification(id) {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      const notificationToCancel = scheduledNotifications.find(
        notification => notification.content.data?.id === id
      );
      
      if (notificationToCancel) {
        await Notifications.cancelScheduledNotificationAsync(notificationToCancel.identifier);
      }
    } catch (error) {
      console.error('Bildirim iptal edilemedi:', error);
    }
  }
}

// Ana otomasyon yöneticisi
export class SmartAutomationManager {
  constructor() {
    this.recurringTransactions = new RecurringTransactionsManager();
    this.smartCategorization = new SmartCategorizationManager();
    this.budgetAlerts = new BudgetAlertsManager();
    this.autoTransfers = new AutoTransfersManager();
    this.billReminders = new BillRemindersManager();
  }

  // Tüm otomasyonları başlat
  async initializeAutomation() {
    await this.recurringTransactions.loadRecurringTransactions();
    await this.smartCategorization.loadCategorizationRules();
    await this.budgetAlerts.loadAlertSettings();
    await this.autoTransfers.loadAutoTransfers();
    await this.billReminders.loadBillReminders();
  }

  // Günlük otomasyon kontrolü
  async runDailyAutomation(transactions, budgets, accounts) {
    const results = {
      newTransactions: [],
      newTransfers: [],
      billReminders: [],
      budgetAlerts: []
    };

    // Tekrarlayan işlemleri kontrol et
    const recurringTransactions = this.recurringTransactions.checkAndExecuteRecurringTransactions();
    results.newTransactions.push(...recurringTransactions);

    // Otomatik transferleri kontrol et
    const autoTransfers = this.autoTransfers.checkAndExecuteAutoTransfers();
    results.newTransfers.push(...autoTransfers);

    // Fatura hatırlatmalarını kontrol et
    const billReminders = this.billReminders.checkAndSendBillReminders();
    results.billReminders.push(...billReminders);

    // Bütçe uyarılarını kontrol et
    const budgetAlerts = this.budgetAlerts.checkBudgetAlerts(budgets, transactions);
    results.budgetAlerts.push(...budgetAlerts);

    // Bütçe uyarılarını gönder
    for (const alert of budgetAlerts) {
      await this.budgetAlerts.sendBudgetAlert(alert);
    }

    return results;
  }

  // İşlemi akıllı kategorile
  categorizeTransaction(transaction) {
    return this.smartCategorization.categorizeTransaction(transaction);
  }

  // Otomasyon istatistikleri
  getAutomationStats() {
    return {
      recurringTransactions: this.recurringTransactions.getRecurringTransactions().length,
      activeRecurringTransactions: this.recurringTransactions.getActiveRecurringTransactions().length,
      categorizationRules: this.smartCategorization.getCategorizationRules().length,
      autoTransfers: this.autoTransfers.getAutoTransfers().length,
      activeAutoTransfers: this.autoTransfers.getActiveAutoTransfers().length,
      billReminders: this.billReminders.getBillReminders().length,
      activeBillReminders: this.billReminders.getActiveBillReminders().length
    };
  }
}

// Singleton instance
export const smartAutomation = new SmartAutomationManager();

export default smartAutomation;
