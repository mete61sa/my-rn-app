import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

// Backup and restore utilities
export class BackupManager {
  static async createBackup(data) {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupData = {
        version: '1.0.0',
        timestamp,
        data,
        metadata: {
          device: 'React Native App',
          platform: 'mobile',
        },
      };

      const backupJson = JSON.stringify(backupData, null, 2);
      const fileName = `finance_backup_${timestamp}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, backupJson);
      
      return {
        success: true,
        fileUri,
        fileName,
        size: backupJson.length,
      };
    } catch (error) {
      console.error('Backup creation failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async restoreBackup(fileUri) {
    try {
      const backupContent = await FileSystem.readAsStringAsync(fileUri);
      const backupData = JSON.parse(backupContent);

      // Validate backup format
      if (!backupData.version || !backupData.data) {
        throw new Error('Geçersiz yedek dosyası formatı');
      }

      // Check version compatibility
      if (backupData.version !== '1.0.0') {
        throw new Error('Yedek dosyası sürümü desteklenmiyor');
      }

      return {
        success: true,
        data: backupData.data,
        metadata: backupData.metadata,
        timestamp: backupData.timestamp,
      };
    } catch (error) {
      console.error('Backup restore failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async shareBackup(fileUri, fileName) {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Yedek Dosyasını Paylaş',
        });
        return { success: true };
      } else {
        throw new Error('Paylaşım özelliği mevcut değil');
      }
    } catch (error) {
      console.error('Backup sharing failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async pickBackupFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        return {
          success: true,
          fileUri: result.assets[0].uri,
          fileName: result.assets[0].name,
        };
      }

      return {
        success: false,
        error: 'Dosya seçilmedi',
      };
    } catch (error) {
      console.error('File picking failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async getBackupInfo(fileUri) {
    try {
      const backupContent = await FileSystem.readAsStringAsync(fileUri);
      const backupData = JSON.parse(backupContent);

      return {
        success: true,
        info: {
          version: backupData.version,
          timestamp: backupData.timestamp,
          device: backupData.metadata?.device,
          platform: backupData.metadata?.platform,
          dataSize: JSON.stringify(backupData.data).length,
        },
      };
    } catch (error) {
      console.error('Backup info failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Data export utilities
export class DataExporter {
  static async exportToCSV(data, type = 'transactions') {
    try {
      let csvContent = '';
      
      switch (type) {
        case 'transactions':
          csvContent = this.exportTransactionsToCSV(data);
          break;
        case 'budgets':
          csvContent = this.exportBudgetsToCSV(data);
          break;
        case 'all':
          csvContent = this.exportAllToCSV(data);
          break;
        default:
          throw new Error('Desteklenmeyen export türü');
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `finance_export_${type}_${timestamp}.csv`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, csvContent);
      
      return {
        success: true,
        fileUri,
        fileName,
        size: csvContent.length,
      };
    } catch (error) {
      console.error('CSV export failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static exportTransactionsToCSV(transactions) {
    const headers = ['Tarih', 'Tür', 'Kategori', 'Açıklama', 'Tutar (TL)', 'Hesap'];
    const rows = transactions.map(tx => [
      tx.date || '',
      tx.type || '',
      tx.category || '',
      tx.description || '',
      tx.amountTRY || 0,
      tx.account || '',
    ]);

    return [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
  }

  static exportBudgetsToCSV(budgets) {
    const headers = ['Ad', 'Kategori', 'Limit (TL)', 'Harcanan (TL)', 'Kalan (TL)', 'Durum'];
    const rows = budgets.map(budget => [
      budget.name || '',
      budget.category || '',
      budget.limitTRY || 0,
      budget.spent || 0,
      (budget.limitTRY || 0) - (budget.spent || 0),
      budget.status || 'Aktif',
    ]);

    return [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
  }

  static exportAllToCSV(data) {
    const { transactions = [], budgets = [], goals = [] } = data;
    
    let csvContent = '=== İŞLEMLER ===\n';
    csvContent += this.exportTransactionsToCSV(transactions);
    csvContent += '\n\n=== BÜTÇELER ===\n';
    csvContent += this.exportBudgetsToCSV(budgets);
    
    if (goals.length > 0) {
      csvContent += '\n\n=== HEDEFLER ===\n';
      const goalHeaders = ['Ad', 'Hedef (TL)', 'Birikim (TL)', 'Kalan (TL)', 'Tarih'];
      const goalRows = goals.map(goal => [
        goal.name || '',
        goal.target || 0,
        goal.saved || 0,
        (goal.target || 0) - (goal.saved || 0),
        goal.targetDate || '',
      ]);
      
      csvContent += [goalHeaders, ...goalRows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');
    }

    return csvContent;
  }

  static async exportToJSON(data) {
    try {
      const exportData = {
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        data,
        metadata: {
          device: 'React Native App',
          platform: 'mobile',
        },
      };

      const jsonContent = JSON.stringify(exportData, null, 2);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `finance_export_${timestamp}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, jsonContent);
      
      return {
        success: true,
        fileUri,
        fileName,
        size: jsonContent.length,
      };
    } catch (error) {
      console.error('JSON export failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Data import utilities
export class DataImporter {
  static async importFromCSV(fileUri, type = 'transactions') {
    try {
      const csvContent = await FileSystem.readAsStringAsync(fileUri);
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        throw new Error('CSV dosyası boş veya geçersiz');
      }

      const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
      const rows = lines.slice(1).map(line => 
        line.split(',').map(cell => cell.replace(/"/g, '').trim())
      );

      let importedData = [];

      switch (type) {
        case 'transactions':
          importedData = this.parseTransactionsFromCSV(headers, rows);
          break;
        case 'budgets':
          importedData = this.parseBudgetsFromCSV(headers, rows);
          break;
        default:
          throw new Error('Desteklenmeyen import türü');
      }

      return {
        success: true,
        data: importedData,
        count: importedData.length,
      };
    } catch (error) {
      console.error('CSV import failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static parseTransactionsFromCSV(headers, rows) {
    const transactions = [];
    
    rows.forEach((row, index) => {
      try {
        const transaction = {
          id: `imported_${Date.now()}_${index}`,
          date: row[0] || new Date().toISOString().slice(0, 10),
          type: row[1] || 'Gider',
          category: row[2] || 'Diğer',
          description: row[3] || 'İçe aktarılan işlem',
          amountTRY: parseFloat(row[4]) || 0,
          account: row[5] || 'Nakit',
        };
        
        transactions.push(transaction);
      } catch (error) {
        console.error(`Error parsing transaction row ${index}:`, error);
      }
    });

    return transactions;
  }

  static parseBudgetsFromCSV(headers, rows) {
    const budgets = [];
    
    rows.forEach((row, index) => {
      try {
        const budget = {
          id: `imported_budget_${Date.now()}_${index}`,
          name: row[0] || 'İçe aktarılan bütçe',
          category: row[1] || 'Diğer',
          limitTRY: parseFloat(row[2]) || 0,
          spent: parseFloat(row[3]) || 0,
          status: row[5] || 'Aktif',
        };
        
        budgets.push(budget);
      } catch (error) {
        console.error(`Error parsing budget row ${index}:`, error);
      }
    });

    return budgets;
  }

  static async importFromJSON(fileUri) {
    try {
      const jsonContent = await FileSystem.readAsStringAsync(fileUri);
      const importData = JSON.parse(jsonContent);

      // Validate import format
      if (!importData.data) {
        throw new Error('Geçersiz import dosyası formatı');
      }

      return {
        success: true,
        data: importData.data,
        metadata: importData.metadata,
        timestamp: importData.timestamp,
      };
    } catch (error) {
      console.error('JSON import failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// Auto backup utilities
export class AutoBackup {
  static async scheduleAutoBackup(data, interval = 24 * 60 * 60 * 1000) { // 24 hours
    try {
      const lastBackup = await AsyncStorage.getItem('last_auto_backup');
      const now = Date.now();
      
      if (!lastBackup || (now - parseInt(lastBackup)) > interval) {
        const result = await BackupManager.createBackup(data);
        
        if (result.success) {
          await AsyncStorage.setItem('last_auto_backup', now.toString());
          return {
            success: true,
            message: 'Otomatik yedek oluşturuldu',
          };
        }
      }
      
      return {
        success: false,
        message: 'Yedek gerekmiyor',
      };
    } catch (error) {
      console.error('Auto backup failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async getBackupHistory() {
    try {
      const history = await AsyncStorage.getItem('backup_history');
      return history ? JSON.parse(history) : [];
    } catch (error) {
      console.error('Failed to get backup history:', error);
      return [];
    }
  }

  static async addToBackupHistory(backupInfo) {
    try {
      const history = await this.getBackupHistory();
      history.unshift({
        ...backupInfo,
        timestamp: new Date().toISOString(),
      });
      
      // Keep only last 10 backups
      const limitedHistory = history.slice(0, 10);
      await AsyncStorage.setItem('backup_history', JSON.stringify(limitedHistory));
    } catch (error) {
      console.error('Failed to add to backup history:', error);
    }
  }
}
