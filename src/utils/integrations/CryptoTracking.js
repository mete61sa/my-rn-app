// Kripto Para Takibi Utility
// Bitcoin, Ethereum, diğer kripto paraların takibi, portföy yönetimi, fiyat alarmları

class CryptoTracking {
  constructor() {
    this.portfolio = [];
    this.watchlist = [];
    this.priceAlerts = [];
    this.transactions = [];
    this.marketData = {};
  }

  // Kripto para ekleme
  addCrypto(cryptoData) {
    const crypto = {
      id: Date.now().toString(),
      symbol: cryptoData.symbol,
      name: cryptoData.name,
      amount: cryptoData.amount || 0,
      buyPrice: cryptoData.buyPrice || 0,
      currentPrice: cryptoData.currentPrice || 0,
      totalValue: 0,
      profitLoss: 0,
      profitLossPercent: 0,
      dateAdded: new Date().toISOString(),
      ...cryptoData
    };
    
    this.portfolio.push(crypto);
    this.updateCryptoValue(crypto.id);
    return { success: true, data: crypto };
  }

  // Kripto para güncelleme
  updateCrypto(cryptoId, updateData) {
    const index = this.portfolio.findIndex(c => c.id === cryptoId);
    if (index === -1) {
      return { success: false, message: 'Kripto para bulunamadı' };
    }

    this.portfolio[index] = { ...this.portfolio[index], ...updateData };
    this.updateCryptoValue(cryptoId);
    return { success: true, data: this.portfolio[index] };
  }

  // Kripto para silme
  removeCrypto(cryptoId) {
    const index = this.portfolio.findIndex(c => c.id === cryptoId);
    if (index === -1) {
      return { success: false, message: 'Kripto para bulunamadı' };
    }

    this.portfolio.splice(index, 1);
    return { success: true, message: 'Kripto para kaldırıldı' };
  }

  // Kripto değer güncelleme
  updateCryptoValue(cryptoId) {
    const crypto = this.portfolio.find(c => c.id === cryptoId);
    if (!crypto) return;

    crypto.totalValue = crypto.amount * crypto.currentPrice;
    crypto.profitLoss = crypto.totalValue - (crypto.amount * crypto.buyPrice);
    crypto.profitLossPercent = crypto.buyPrice > 0 ? 
      ((crypto.currentPrice - crypto.buyPrice) / crypto.buyPrice) * 100 : 0;
  }

  // Tüm portföy değerini hesapla
  calculatePortfolioValue() {
    return this.portfolio.reduce((total, crypto) => total + crypto.totalValue, 0);
  }

  // Toplam kar/zarar hesapla
  calculateTotalProfitLoss() {
    return this.portfolio.reduce((total, crypto) => total + crypto.profitLoss, 0);
  }

  // Portföy performansı
  getPortfolioPerformance() {
    const totalValue = this.calculatePortfolioValue();
    const totalProfitLoss = this.calculateTotalProfitLoss();
    const totalInvested = this.portfolio.reduce((total, crypto) => 
      total + (crypto.amount * crypto.buyPrice), 0);
    
    const profitLossPercent = totalInvested > 0 ? 
      (totalProfitLoss / totalInvested) * 100 : 0;

    return {
      totalValue,
      totalProfitLoss,
      totalInvested,
      profitLossPercent,
      cryptoCount: this.portfolio.length
    };
  }

  // Watchlist'e ekleme
  addToWatchlist(cryptoData) {
    const watchlistItem = {
      id: Date.now().toString(),
      symbol: cryptoData.symbol,
      name: cryptoData.name,
      currentPrice: cryptoData.currentPrice || 0,
      change24h: cryptoData.change24h || 0,
      changePercent24h: cryptoData.changePercent24h || 0,
      marketCap: cryptoData.marketCap || 0,
      volume24h: cryptoData.volume24h || 0,
      dateAdded: new Date().toISOString()
    };

    this.watchlist.push(watchlistItem);
    return { success: true, data: watchlistItem };
  }

  // Watchlist'ten kaldırma
  removeFromWatchlist(cryptoId) {
    const index = this.watchlist.findIndex(c => c.id === cryptoId);
    if (index === -1) {
      return { success: false, message: 'Kripto para watchlist\'te bulunamadı' };
    }

    this.watchlist.splice(index, 1);
    return { success: true, message: 'Watchlist\'ten kaldırıldı' };
  }

  // Fiyat alarmı ekleme
  addPriceAlert(cryptoId, alertData) {
    const alert = {
      id: Date.now().toString(),
      cryptoId,
      cryptoSymbol: alertData.symbol,
      alertType: alertData.type, // 'above' | 'below'
      targetPrice: alertData.targetPrice,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    this.priceAlerts.push(alert);
    return { success: true, data: alert };
  }

  // Fiyat alarmı silme
  removePriceAlert(alertId) {
    const index = this.priceAlerts.findIndex(a => a.id === alertId);
    if (index === -1) {
      return { success: false, message: 'Alarm bulunamadı' };
    }

    this.priceAlerts.splice(index, 1);
    return { success: true, message: 'Alarm kaldırıldı' };
  }

  // İşlem ekleme
  addTransaction(transactionData) {
    const transaction = {
      id: Date.now().toString(),
      cryptoId: transactionData.cryptoId,
      cryptoSymbol: transactionData.symbol,
      type: transactionData.type, // 'buy' | 'sell'
      amount: transactionData.amount,
      price: transactionData.price,
      totalValue: transactionData.amount * transactionData.price,
      fee: transactionData.fee || 0,
      date: transactionData.date || new Date().toISOString(),
      notes: transactionData.notes || ''
    };

    this.transactions.push(transaction);
    return { success: true, data: transaction };
  }

  // Kripto para istatistikleri
  getCryptoStats(cryptoId) {
    const crypto = this.portfolio.find(c => c.id === cryptoId);
    if (!crypto) {
      return { success: false, message: 'Kripto para bulunamadı' };
    }

    const cryptoTransactions = this.transactions.filter(t => t.cryptoId === cryptoId);
    const buyTransactions = cryptoTransactions.filter(t => t.type === 'buy');
    const sellTransactions = cryptoTransactions.filter(t => t.type === 'sell');

    const totalBought = buyTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalSold = sellTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalInvested = buyTransactions.reduce((sum, t) => sum + t.totalValue, 0);
    const totalReceived = sellTransactions.reduce((sum, t) => sum + t.totalValue, 0);

    return {
      success: true,
      data: {
        ...crypto,
        totalBought,
        totalSold,
        totalInvested,
        totalReceived,
        transactionCount: cryptoTransactions.length,
        averageBuyPrice: totalBought > 0 ? totalInvested / totalBought : 0
      }
    };
  }

  // Mock market data
  getMarketData() {
    return {
      bitcoin: {
        symbol: 'BTC',
        name: 'Bitcoin',
        price: 45000,
        change24h: 1200,
        changePercent24h: 2.74,
        marketCap: 850000000000,
        volume24h: 25000000000
      },
      ethereum: {
        symbol: 'ETH',
        name: 'Ethereum',
        price: 3200,
        change24h: -80,
        changePercent24h: -2.44,
        marketCap: 380000000000,
        volume24h: 15000000000
      },
      cardano: {
        symbol: 'ADA',
        name: 'Cardano',
        price: 0.85,
        change24h: 0.02,
        changePercent24h: 2.41,
        marketCap: 28000000000,
        volume24h: 1200000000
      },
      solana: {
        symbol: 'SOL',
        name: 'Solana',
        price: 95,
        change24h: -3.5,
        changePercent24h: -3.55,
        marketCap: 40000000000,
        volume24h: 2000000000
      }
    };
  }

  // Popüler kripto paralar
  getPopularCryptos() {
    return [
      { symbol: 'BTC', name: 'Bitcoin', icon: '₿', price: 45000 },
      { symbol: 'ETH', name: 'Ethereum', icon: 'Ξ', price: 3200 },
      { symbol: 'ADA', name: 'Cardano', icon: '₳', price: 0.85 },
      { symbol: 'SOL', name: 'Solana', icon: '◎', price: 95 },
      { symbol: 'DOT', name: 'Polkadot', icon: '●', price: 25 },
      { symbol: 'MATIC', name: 'Polygon', icon: '⬟', price: 1.2 },
      { symbol: 'AVAX', name: 'Avalanche', icon: '🔺', price: 35 },
      { symbol: 'LINK', name: 'Chainlink', icon: '🔗', price: 18 }
    ];
  }
}

export default new CryptoTracking();
