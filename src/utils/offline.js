import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

// Offline mode utilities
export class OfflineManager {
  static instance = null;
  static isOnline = true;
  static queue = [];
  static listeners = [];

  static getInstance() {
    if (!this.instance) {
      this.instance = new OfflineManager();
    }
    return this.instance;
  }

  constructor() {
    this.init();
  }

  async init() {
    // Check initial network state
    const netInfo = await NetInfo.fetch();
    OfflineManager.isOnline = netInfo.isConnected;

    // Listen for network changes
    NetInfo.addEventListener(state => {
      const wasOffline = !OfflineManager.isOnline;
      OfflineManager.isOnline = state.isConnected;

      if (wasOffline && state.isConnected) {
        this.processQueue();
      }

      this.notifyListeners();
    });
  }

  // Add action to queue when offline
  static addToQueue(action) {
    if (!this.isOnline) {
      this.queue.push({
        ...action,
        timestamp: Date.now(),
        id: Math.random().toString(36).substr(2, 9),
      });
      this.saveQueue();
    }
  }

  // Process queued actions when back online
  async processQueue() {
    if (this.queue.length === 0) return;

    const queue = [...this.queue];
    this.queue = [];

    for (const action of queue) {
      try {
        await this.executeAction(action);
      } catch (error) {
        console.error('Failed to execute queued action:', error);
        // Re-add to queue if it fails
        this.queue.push(action);
      }
    }

    this.saveQueue();
  }

  // Execute a queued action
  async executeAction(action) {
    switch (action.type) {
      case 'ADD_TRANSACTION':
        return this.addTransaction(action.data);
      case 'UPDATE_TRANSACTION':
        return this.updateTransaction(action.data);
      case 'DELETE_TRANSACTION':
        return this.deleteTransaction(action.data);
      case 'ADD_BUDGET':
        return this.addBudget(action.data);
      case 'UPDATE_BUDGET':
        return this.updateBudget(action.data);
      case 'DELETE_BUDGET':
        return this.deleteBudget(action.data);
      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  // API methods (these would normally call your backend)
  async addTransaction(data) {
    // Simulate API call
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('Transaction added:', data);
        resolve(data);
      }, 1000);
    });
  }

  async updateTransaction(data) {
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('Transaction updated:', data);
        resolve(data);
      }, 1000);
    });
  }

  async deleteTransaction(data) {
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('Transaction deleted:', data);
        resolve(data);
      }, 1000);
    });
  }

  async addBudget(data) {
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('Budget added:', data);
        resolve(data);
      }, 1000);
    });
  }

  async updateBudget(data) {
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('Budget updated:', data);
        resolve(data);
      }, 1000);
    });
  }

  async deleteBudget(data) {
    return new Promise(resolve => {
      setTimeout(() => {
        console.log('Budget deleted:', data);
        resolve(data);
      }, 1000);
    });
  }

  // Save queue to local storage
  async saveQueue() {
    try {
      await AsyncStorage.setItem('offline_queue', JSON.stringify(this.queue));
    } catch (error) {
      console.error('Failed to save offline queue:', error);
    }
  }

  // Load queue from local storage
  async loadQueue() {
    try {
      const queue = await AsyncStorage.getItem('offline_queue');
      if (queue) {
        this.queue = JSON.parse(queue);
      }
    } catch (error) {
      console.error('Failed to load offline queue:', error);
    }
  }

  // Clear queue
  async clearQueue() {
    this.queue = [];
    await this.saveQueue();
  }

  // Get queue status
  getQueueStatus() {
    return {
      isOnline: OfflineManager.isOnline,
      queueLength: this.queue.length,
      queue: this.queue,
    };
  }

  // Add listener for network state changes
  addListener(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  // Notify all listeners
  notifyListeners() {
    this.listeners.forEach(listener => {
      try {
        listener({
          isOnline: OfflineManager.isOnline,
          queueLength: this.queue.length,
        });
      } catch (error) {
        console.error('Error in offline listener:', error);
      }
    });
  }
}

// Offline storage utilities
export class OfflineStorage {
  static async save(key, data) {
    try {
      await AsyncStorage.setItem(`offline_${key}`, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error(`Failed to save offline data for key ${key}:`, error);
      return false;
    }
  }

  static async load(key) {
    try {
      const data = await AsyncStorage.getItem(`offline_${key}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Failed to load offline data for key ${key}:`, error);
      return null;
    }
  }

  static async remove(key) {
    try {
      await AsyncStorage.removeItem(`offline_${key}`);
      return true;
    } catch (error) {
      console.error(`Failed to remove offline data for key ${key}:`, error);
      return false;
    }
  }

  static async clear() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const offlineKeys = keys.filter(key => key.startsWith('offline_'));
      await AsyncStorage.multiRemove(offlineKeys);
      return true;
    } catch (error) {
      console.error('Failed to clear offline data:', error);
      return false;
    }
  }

  static async getAllKeys() {
    try {
      const keys = await AsyncStorage.getAllKeys();
      return keys.filter(key => key.startsWith('offline_'));
    } catch (error) {
      console.error('Failed to get offline keys:', error);
      return [];
    }
  }
}

// Offline sync utilities
export class OfflineSync {
  static async syncData(dataType, data) {
    const offlineManager = OfflineManager.getInstance();
    
    if (OfflineManager.isOnline) {
      try {
        // Try to sync immediately
        await this.syncToServer(dataType, data);
        return { success: true, synced: true };
      } catch (error) {
        // If sync fails, add to queue
        OfflineManager.addToQueue({
          type: `ADD_${dataType.toUpperCase()}`,
          data,
        });
        return { success: true, synced: false, queued: true };
      }
    } else {
      // Add to queue for later sync
      OfflineManager.addToQueue({
        type: `ADD_${dataType.toUpperCase()}`,
        data,
      });
      return { success: true, synced: false, queued: true };
    }
  }

  static async syncToServer(dataType, data) {
    // This would normally make an API call to your backend
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() > 0.1) { // 90% success rate
          resolve(data);
        } else {
          reject(new Error('Sync failed'));
        }
      }, 1000);
    });
  }

  static async getSyncStatus() {
    const offlineManager = OfflineManager.getInstance();
    return offlineManager.getQueueStatus();
  }
}

// Offline indicator component data
export function getOfflineStatus() {
  return {
    isOnline: OfflineManager.isOnline,
    queueLength: OfflineManager.queue.length,
    hasPendingChanges: OfflineManager.queue.length > 0,
  };
}

// Initialize offline manager
export function initOfflineMode() {
  const offlineManager = OfflineManager.getInstance();
  offlineManager.loadQueue();
  return offlineManager;
}
