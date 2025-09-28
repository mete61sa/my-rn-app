// Bağlantılar Utility
// E-ticaret, fatura, kripto, sigorta, emlak bağlantıları

class IntegrationsManager {
  constructor() {
    this.connections = [];
    this.syncHistory = [];
    this.apiKeys = {};
    this.syncSettings = {};
  }

  // E-ticaret bağlantıları
  getEcommerceIntegrations() {
    return {
      platforms: [
        {
          id: 'trendyol',
          name: 'Trendyol',
          icon: '🛒',
          description: 'Türkiye\'nin en büyük e-ticaret platformu',
          connected: false,
          features: ['Satış takibi', 'Stok yönetimi', 'Finansal raporlar'],
          apiEndpoint: 'https://api.trendyol.com',
          category: 'ecommerce'
        },
        {
          id: 'hepsiburada',
          name: 'Hepsiburada',
          icon: '📦',
          description: 'Geniş ürün yelpazesi ile e-ticaret',
          connected: false,
          features: ['Satış analizi', 'Komisyon takibi', 'Ödeme raporları'],
          apiEndpoint: 'https://api.hepsiburada.com',
          category: 'ecommerce'
        },
        {
          id: 'amazon',
          name: 'Amazon',
          icon: '📚',
          description: 'Global e-ticaret devi',
          connected: false,
          features: ['Çoklu pazar yeri', 'FBA takibi', 'Uluslararası satış'],
          apiEndpoint: 'https://api.amazon.com',
          category: 'ecommerce'
        },
        {
          id: 'n11',
          name: 'N11',
          icon: '🏪',
          description: 'Türk e-ticaret platformu',
          connected: false,
          features: ['Mağaza yönetimi', 'Satış raporları', 'Komisyon analizi'],
          apiEndpoint: 'https://api.n11.com',
          category: 'ecommerce'
        },
        {
          id: 'gittigidiyor',
          name: 'GittiGidiyor',
          icon: '🔍',
          description: 'Açık artırma ve alışveriş sitesi',
          connected: false,
          features: ['Açık artırma takibi', 'Satış geçmişi', 'Komisyon hesaplama'],
          apiEndpoint: 'https://api.gittigidiyor.com',
          category: 'ecommerce'
        }
      ]
    };
  }

  // Fatura bağlantıları
  getInvoiceIntegrations() {
    return {
      providers: [
        {
          id: 'efatura',
          name: 'E-Fatura',
          icon: '📄',
          description: 'Elektronik fatura sistemi',
          connected: false,
          features: ['Otomatik fatura oluşturma', 'Mali müşavir bağlantısı', 'Vergi beyanı'],
          apiEndpoint: 'https://api.efatura.gov.tr',
          category: 'invoice'
        },
        {
          id: 'earsiv',
          name: 'E-Arşiv',
          icon: '📋',
          description: 'Elektronik arşiv sistemi',
          connected: false,
          features: ['Fatura arşivleme', 'Muhasebe bağlantısı', 'Raporlama'],
          apiEndpoint: 'https://api.earsiv.gov.tr',
          category: 'invoice'
        },
        {
          id: 'eirsaliye',
          name: 'E-İrsaliye',
          icon: '🚚',
          description: 'Elektronik irsaliye sistemi',
          connected: false,
          features: ['Sevkiyat takibi', 'Lojistik bağlantısı', 'Teslimat raporları'],
          apiEndpoint: 'https://api.eirsaliye.gov.tr',
          category: 'invoice'
        }
      ]
    };
  }

  // Kripto bağlantıları
  getCryptoIntegrations() {
    return {
      exchanges: [
        {
          id: 'binance',
          name: 'Binance',
          icon: '₿',
          description: 'Dünyanın en büyük kripto borsası',
          connected: false,
          features: ['Portföy takibi', 'Otomatik trading', 'Fiyat alarmları'],
          apiEndpoint: 'https://api.binance.com',
          category: 'crypto'
        },
        {
          id: 'coinbase',
          name: 'Coinbase',
          icon: '🪙',
          description: 'Güvenilir kripto platformu',
          connected: false,
          features: ['Güvenli cüzdan', 'Kurumsal çözümler', 'Eğitim içerikleri'],
          apiEndpoint: 'https://api.coinbase.com',
          category: 'crypto'
        },
        {
          id: 'kraken',
          name: 'Kraken',
          icon: '🦑',
          description: 'Profesyonel kripto borsası',
          connected: false,
          features: ['Margin trading', 'Futures', 'Staking'],
          apiEndpoint: 'https://api.kraken.com',
          category: 'crypto'
        },
        {
          id: 'bittrex',
          name: 'Bittrex',
          icon: '🔷',
          description: 'Güvenli kripto alım-satım',
          connected: false,
          features: ['Çoklu coin desteği', 'API trading', 'Güvenlik'],
          apiEndpoint: 'https://api.bittrex.com',
          category: 'crypto'
        }
      ]
    };
  }

  // Sigorta bağlantıları
  getInsuranceIntegrations() {
    return {
      providers: [
        {
          id: 'axa',
          name: 'AXA Sigorta',
          icon: '🛡️',
          description: 'Uluslararası sigorta şirketi',
          connected: false,
          features: ['Poliçe takibi', 'Hasar süreçleri', 'Prim ödemeleri'],
          apiEndpoint: 'https://api.axa.com.tr',
          category: 'insurance'
        },
        {
          id: 'allianz',
          name: 'Allianz Sigorta',
          icon: '🏛️',
          description: 'Alman sigorta devi',
          connected: false,
          features: ['Çoklu ürün desteği', 'Dijital çözümler', 'Müşteri hizmetleri'],
          apiEndpoint: 'https://api.allianz.com.tr',
          category: 'insurance'
        },
        {
          id: 'zurich',
          name: 'Zurich Sigorta',
          icon: '🏔️',
          description: 'İsviçre merkezli sigorta',
          connected: false,
          features: ['Kurumsal çözümler', 'Risk yönetimi', 'Yenilikçi ürünler'],
          apiEndpoint: 'https://api.zurich.com.tr',
          category: 'insurance'
        },
        {
          id: 'mapfre',
          name: 'Mapfre Sigorta',
          icon: '🗺️',
          description: 'İspanyol sigorta şirketi',
          connected: false,
          features: ['Geniş ürün yelpazesi', 'Dijital platform', 'Müşteri odaklı'],
          apiEndpoint: 'https://api.mapfre.com.tr',
          category: 'insurance'
        }
      ]
    };
  }

  // Emlak bağlantıları
  getRealEstateIntegrations() {
    return {
      platforms: [
        {
          id: 'sahibinden',
          name: 'Sahibinden',
          icon: '🏠',
          description: 'Türkiye\'nin en büyük emlak sitesi',
          connected: false,
          features: ['İlan yönetimi', 'Fiyat takibi', 'Pazar analizi'],
          apiEndpoint: 'https://api.sahibinden.com',
          category: 'realestate'
        },
        {
          id: 'emlakjet',
          name: 'Emlakjet',
          icon: '🏘️',
          description: 'Profesyonel emlak platformu',
          connected: false,
          features: ['Emlak danışmanlığı', 'Değerleme', 'Pazar raporları'],
          apiEndpoint: 'https://api.emlakjet.com',
          category: 'realestate'
        },
        {
          id: 'hurriyetemlak',
          name: 'Hürriyet Emlak',
          icon: '📰',
          description: 'Medya grubu emlak sitesi',
          connected: false,
          features: ['Haber bağlantısı', 'Pazar analizi', 'İlan yönetimi'],
          apiEndpoint: 'https://api.hurriyetemlak.com',
          category: 'realestate'
        },
        {
          id: 'hepsiemlak',
          name: 'Hepsiemlak',
          icon: '🏢',
          description: 'Geniş emlak portföyü',
          connected: false,
          features: ['Çoklu platform', 'Mobil uygulama', 'Müşteri takibi'],
          apiEndpoint: 'https://api.hepsiemlak.com',
          category: 'realestate'
        }
      ]
    };
  }

  // Tüm bağlantıları getir
  getAllIntegrations() {
    return {
      ecommerce: this.getEcommerceIntegrations(),
      invoice: this.getInvoiceIntegrations(),
      crypto: this.getCryptoIntegrations(),
      insurance: this.getInsuranceIntegrations(),
      realestate: this.getRealEstateIntegrations()
    };
  }

  // Bağlantı kurma
  connectIntegration(integrationId, apiKey, secretKey = '') {
    const integration = this.findIntegrationById(integrationId);
    if (!integration) {
      return { success: false, message: 'Bağlantı bulunamadı' };
    }

    // API anahtarlarını kaydet
    this.apiKeys[integrationId] = {
      apiKey,
      secretKey,
      connectedAt: new Date().toISOString()
    };

    // Bağlantı durumunu güncelle
    integration.connected = true;

    // Bağlantı kaydını ekle
    this.connections.push({
      id: Date.now().toString(),
      integrationId,
      integrationName: integration.name,
      connectedAt: new Date().toISOString(),
      status: 'active'
    });

    return { success: true, message: `${integration.name} başarıyla bağlandı` };
  }

  // Bağlantıyı kesme
  disconnectIntegration(integrationId) {
    const integration = this.findIntegrationById(integrationId);
    if (!integration) {
      return { success: false, message: 'Bağlantı bulunamadı' };
    }

    // API anahtarlarını sil
    delete this.apiKeys[integrationId];

    // Bağlantı durumunu güncelle
    integration.connected = false;

    // Bağlantı kaydını güncelle
    const connectionIndex = this.connections.findIndex(c => c.integrationId === integrationId);
    if (connectionIndex !== -1) {
      this.connections[connectionIndex].status = 'disconnected';
      this.connections[connectionIndex].disconnectedAt = new Date().toISOString();
    }

    return { success: true, message: `${integration.name} bağlantısı kesildi` };
  }

  // Bağlantı bulma
  findIntegrationById(integrationId) {
    const allIntegrations = this.getAllIntegrations();
    
    for (const category in allIntegrations) {
      const items = allIntegrations[category].platforms || allIntegrations[category].providers || allIntegrations[category].exchanges;
      const integration = items.find(item => item.id === integrationId);
      if (integration) {
        return integration;
      }
    }
    
    return null;
  }

  // Senkronizasyon ayarları
  setSyncSettings(integrationId, settings) {
    this.syncSettings[integrationId] = {
      ...settings,
      lastSync: new Date().toISOString()
    };
  }

  // Veri senkronizasyonu
  syncData(integrationId) {
    const integration = this.findIntegrationById(integrationId);
    if (!integration) {
      return { success: false, message: 'Bağlantı bulunamadı' };
    }

    if (!integration.connected) {
      return { success: false, message: 'Bağlantı kurulu değil' };
    }

    // Senkronizasyon kaydı ekle
    const syncRecord = {
      id: Date.now().toString(),
      integrationId,
      integrationName: integration.name,
      syncAt: new Date().toISOString(),
      status: 'success',
      recordsSynced: Math.floor(Math.random() * 100) + 1,
      errors: []
    };

    this.syncHistory.push(syncRecord);

    // Senkronizasyon ayarlarını güncelle
    if (this.syncSettings[integrationId]) {
      this.syncSettings[integrationId].lastSync = new Date().toISOString();
    }

    return { 
      success: true, 
      message: `${integration.name} verileri başarıyla senkronize edildi`,
      data: syncRecord
    };
  }

  // Bağlantı durumu özeti
  getConnectionSummary() {
    const allIntegrations = this.getAllIntegrations();
    let totalIntegrations = 0;
    let connectedIntegrations = 0;

    for (const category in allIntegrations) {
      const items = allIntegrations[category].platforms || allIntegrations[category].providers || allIntegrations[category].exchanges;
      totalIntegrations += items.length;
      connectedIntegrations += items.filter(item => item.connected).length;
    }

    return {
      totalIntegrations,
      connectedIntegrations,
      connectionRate: totalIntegrations > 0 ? (connectedIntegrations / totalIntegrations) * 100 : 0,
      categories: Object.keys(allIntegrations).map(category => ({
        name: category,
        total: (allIntegrations[category].platforms || allIntegrations[category].providers || allIntegrations[category].exchanges).length,
        connected: (allIntegrations[category].platforms || allIntegrations[category].providers || allIntegrations[category].exchanges).filter(item => item.connected).length
      }))
    };
  }

  // Son senkronizasyonlar
  getRecentSyncs(limit = 10) {
    return this.syncHistory
      .sort((a, b) => new Date(b.syncAt) - new Date(a.syncAt))
      .slice(0, limit);
  }

  // API anahtarı kontrolü
  validateApiKey(integrationId, apiKey) {
    // Mock validation - gerçek uygulamada API endpoint'ine istek gönderilir
    return {
      success: true,
      valid: apiKey && apiKey.length > 10,
      message: apiKey && apiKey.length > 10 ? 'API anahtarı geçerli' : 'API anahtarı geçersiz'
    };
  }

  // Bağlantı istatistikleri
  getIntegrationStats() {
    const summary = this.getConnectionSummary();
    const recentSyncs = this.getRecentSyncs(5);
    
    return {
      ...summary,
      recentSyncs,
      totalSyncs: this.syncHistory.length,
      successfulSyncs: this.syncHistory.filter(s => s.status === 'success').length,
      failedSyncs: this.syncHistory.filter(s => s.status === 'failed').length,
      lastSync: this.syncHistory.length > 0 ? 
        this.syncHistory.sort((a, b) => new Date(b.syncAt) - new Date(a.syncAt))[0].syncAt : null
    };
  }
}

export default new IntegrationsManager();
