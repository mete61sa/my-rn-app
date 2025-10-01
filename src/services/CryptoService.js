// Crypto Service - Kripto para entegrasyonları
import { supabase } from '../../supabaseConfig';

class CryptoService {
  constructor() {
    this.isDev = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    this.mockApis = process.env.EXPO_PUBLIC_MOCK_APIS === 'true';
    this.coinmarketcapApiKey = process.env.EXPO_PUBLIC_COINMARKETCAP_API_KEY;
    this.coingeckoApiKey = process.env.EXPO_PUBLIC_COINGECKO_API_KEY;
  }

  // Kripto para fiyatlarını getir
  async getCryptoPrices(symbols = ['BTC', 'ETH', 'ADA', 'DOT']) {
    if (this.mockApis) {
      return this.mockGetCryptoPrices(symbols);
    }

    try {
      const response = await fetch(
        `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=${symbols.join(',')}`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.coinmarketcapApiKey,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Kripto fiyatları alınamadı');
      }

      const data = await response.json();
      const prices = {};

      Object.values(data.data).forEach(crypto => {
        prices[crypto.symbol] = {
          name: crypto.name,
          symbol: crypto.symbol,
          price: crypto.quote.USD.price,
          change24h: crypto.quote.USD.percent_change_24h,
          marketCap: crypto.quote.USD.market_cap,
          volume24h: crypto.quote.USD.volume_24h
        };
      });

      return {
        success: true,
        data: prices
      };
    } catch (error) {
      console.error('Crypto prices error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto portföy ekleme
  async addCryptoToPortfolio(userId, cryptoData) {
    if (this.mockApis) {
      return this.mockAddCryptoToPortfolio(cryptoData);
    }

    try {
      const { data: crypto, error } = await supabase
        .from('crypto_portfolio')
        .insert({
          user_id: userId,
          symbol: cryptoData.symbol,
          name: cryptoData.name,
          amount: cryptoData.amount,
          buy_price: cryptoData.buyPrice,
          current_price: cryptoData.currentPrice,
          total_value: cryptoData.amount * cryptoData.currentPrice
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: crypto
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto portföy getirme
  async getCryptoPortfolio(userId) {
    if (this.mockApis) {
      return this.mockGetCryptoPortfolio();
    }

    try {
      const { data: portfolio, error } = await supabase
        .from('crypto_portfolio')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Güncel fiyatları güncelle
      const symbols = portfolio.map(item => item.symbol);
      const prices = await this.getCryptoPrices(symbols);

      if (prices.success) {
        const updatedPortfolio = portfolio.map(item => {
          const currentPrice = prices.data[item.symbol]?.price || item.current_price;
          const totalValue = item.amount * currentPrice;
          const profitLoss = totalValue - (item.amount * item.buy_price);
          const profitLossPercent = ((currentPrice - item.buy_price) / item.buy_price) * 100;

          return {
            ...item,
            current_price: currentPrice,
            total_value: totalValue,
            profit_loss: profitLoss,
            profit_loss_percent: profitLossPercent
          };
        });

        return {
          success: true,
          data: updatedPortfolio
        };
      }

      return {
        success: true,
        data: portfolio
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto portföy güncelleme
  async updateCryptoPortfolio(userId, cryptoId, updates) {
    if (this.mockApis) {
      return this.mockUpdateCryptoPortfolio(cryptoId, updates);
    }

    try {
      const { data: crypto, error } = await supabase
        .from('crypto_portfolio')
        .update(updates)
        .eq('id', cryptoId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: crypto
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto portföy silme
  async removeCryptoFromPortfolio(userId, cryptoId) {
    if (this.mockApis) {
      return this.mockRemoveCryptoFromPortfolio(cryptoId);
    }

    try {
      const { error } = await supabase
        .from('crypto_portfolio')
        .delete()
        .eq('id', cryptoId)
        .eq('user_id', userId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto portföy özeti
  async getPortfolioSummary(userId) {
    if (this.mockApis) {
      return this.mockGetPortfolioSummary();
    }

    try {
      const portfolio = await this.getCryptoPortfolio(userId);
      if (!portfolio.success) {
        throw new Error('Portföy alınamadı');
      }

      const totalValue = portfolio.data.reduce((sum, item) => sum + item.total_value, 0);
      const totalInvested = portfolio.data.reduce((sum, item) => sum + (item.amount * item.buy_price), 0);
      const totalProfitLoss = totalValue - totalInvested;
      const totalProfitLossPercent = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;

      const topPerformers = portfolio.data
        .sort((a, b) => b.profit_loss_percent - a.profit_loss_percent)
        .slice(0, 3);

      const worstPerformers = portfolio.data
        .sort((a, b) => a.profit_loss_percent - b.profit_loss_percent)
        .slice(0, 3);

      return {
        success: true,
        data: {
          totalValue,
          totalInvested,
          totalProfitLoss,
          totalProfitLossPercent,
          topPerformers,
          worstPerformers,
          assetCount: portfolio.data.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto para arama
  async searchCrypto(query) {
    if (this.mockApis) {
      return this.mockSearchCrypto(query);
    }

    try {
      const response = await fetch(
        `https://pro-api.coinmarketcap.com/v1/cryptocurrency/search?query=${query}`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.coinmarketcapApiKey,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Kripto para arama başarısız');
      }

      const data = await response.json();
      const results = data.data.map(crypto => ({
        id: crypto.id,
        name: crypto.name,
        symbol: crypto.symbol,
        rank: crypto.rank
      }));

      return {
        success: true,
        data: results
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto para detayları
  async getCryptoDetails(symbol) {
    if (this.mockApis) {
      return this.mockGetCryptoDetails(symbol);
    }

    try {
      const response = await fetch(
        `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=${symbol}`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.coinmarketcapApiKey,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Kripto detayları alınamadı');
      }

      const data = await response.json();
      const crypto = Object.values(data.data)[0];

      return {
        success: true,
        data: {
          name: crypto.name,
          symbol: crypto.symbol,
          price: crypto.quote.USD.price,
          change24h: crypto.quote.USD.percent_change_24h,
          change7d: crypto.quote.USD.percent_change_7d,
          marketCap: crypto.quote.USD.market_cap,
          volume24h: crypto.quote.USD.volume_24h,
          circulatingSupply: crypto.circulating_supply,
          totalSupply: crypto.total_supply,
          maxSupply: crypto.max_supply
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kripto para grafik verileri
  async getCryptoChartData(symbol, period = '7d') {
    if (this.mockApis) {
      return this.mockGetCryptoChartData(symbol, period);
    }

    try {
      const response = await fetch(
        `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/historical?symbol=${symbol}&time_period=${period}`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.coinmarketcapApiKey,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Grafik verileri alınamadı');
      }

      const data = await response.json();
      const chartData = data.data.map(item => ({
        timestamp: item.timestamp,
        price: item.quote.USD.price,
        volume: item.quote.USD.volume_24h
      }));

      return {
        success: true,
        data: chartData
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Mock fonksiyonlar
  mockGetCryptoPrices(symbols) {
    console.log('Mock get crypto prices:', symbols);
    const mockPrices = {
      BTC: {
        name: 'Bitcoin',
        symbol: 'BTC',
        price: 45000.00,
        change24h: 2.5,
        marketCap: 850000000000,
        volume24h: 25000000000
      },
      ETH: {
        name: 'Ethereum',
        symbol: 'ETH',
        price: 3200.00,
        change24h: -1.2,
        marketCap: 380000000000,
        volume24h: 15000000000
      },
      ADA: {
        name: 'Cardano',
        symbol: 'ADA',
        price: 0.45,
        change24h: 5.8,
        marketCap: 15000000000,
        volume24h: 800000000
      },
      DOT: {
        name: 'Polkadot',
        symbol: 'DOT',
        price: 8.50,
        change24h: -0.5,
        marketCap: 10000000000,
        volume24h: 500000000
      }
    };

    const result = {};
    symbols.forEach(symbol => {
      if (mockPrices[symbol]) {
        result[symbol] = mockPrices[symbol];
      }
    });

    return Promise.resolve({
      success: true,
      data: result
    });
  }

  mockAddCryptoToPortfolio(cryptoData) {
    console.log('Mock add crypto to portfolio:', cryptoData);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-crypto-id',
        symbol: cryptoData.symbol,
        name: cryptoData.name,
        amount: cryptoData.amount,
        buy_price: cryptoData.buyPrice,
        current_price: cryptoData.currentPrice,
        total_value: cryptoData.amount * cryptoData.currentPrice
      }
    });
  }

  mockGetCryptoPortfolio() {
    console.log('Mock get crypto portfolio');
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'crypto-1',
          symbol: 'BTC',
          name: 'Bitcoin',
          amount: 0.5,
          buy_price: 40000.00,
          current_price: 45000.00,
          total_value: 22500.00,
          profit_loss: 2500.00,
          profit_loss_percent: 12.5
        },
        {
          id: 'crypto-2',
          symbol: 'ETH',
          name: 'Ethereum',
          amount: 2.0,
          buy_price: 3000.00,
          current_price: 3200.00,
          total_value: 6400.00,
          profit_loss: 400.00,
          profit_loss_percent: 6.67
        }
      ]
    });
  }

  mockUpdateCryptoPortfolio(cryptoId, updates) {
    console.log('Mock update crypto portfolio:', cryptoId, updates);
    return Promise.resolve({
      success: true,
      data: {
        id: cryptoId,
        ...updates
      }
    });
  }

  mockRemoveCryptoFromPortfolio(cryptoId) {
    console.log('Mock remove crypto from portfolio:', cryptoId);
    return Promise.resolve({ success: true });
  }

  mockGetPortfolioSummary() {
    console.log('Mock get portfolio summary');
    return Promise.resolve({
      success: true,
      data: {
        totalValue: 28900.00,
        totalInvested: 26000.00,
        totalProfitLoss: 2900.00,
        totalProfitLossPercent: 11.15,
        topPerformers: [
          {
            symbol: 'BTC',
            name: 'Bitcoin',
            profit_loss_percent: 12.5
          }
        ],
        worstPerformers: [
          {
            symbol: 'ETH',
            name: 'Ethereum',
            profit_loss_percent: 6.67
          }
        ],
        assetCount: 2
      }
    });
  }

  mockSearchCrypto(query) {
    console.log('Mock search crypto:', query);
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 1,
          name: 'Bitcoin',
          symbol: 'BTC',
          rank: 1
        },
        {
          id: 2,
          name: 'Ethereum',
          symbol: 'ETH',
          rank: 2
        }
      ]
    });
  }

  mockGetCryptoDetails(symbol) {
    console.log('Mock get crypto details:', symbol);
    return Promise.resolve({
      success: true,
      data: {
        name: 'Bitcoin',
        symbol: 'BTC',
        price: 45000.00,
        change24h: 2.5,
        change7d: 8.2,
        marketCap: 850000000000,
        volume24h: 25000000000,
        circulatingSupply: 19000000,
        totalSupply: 21000000,
        maxSupply: 21000000
      }
    });
  }

  mockGetCryptoChartData(symbol, period) {
    console.log('Mock get crypto chart data:', symbol, period);
    const chartData = [];
    const now = new Date();
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      chartData.push({
        timestamp: date.toISOString(),
        price: 45000 + Math.random() * 1000 - 500,
        volume: 25000000000 + Math.random() * 5000000000
      });
    }

    return Promise.resolve({
      success: true,
      data: chartData.reverse()
    });
  }
}

export default new CryptoService();
