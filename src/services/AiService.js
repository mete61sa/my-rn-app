// AI Service - Yapay zeka entegrasyonları
import { supabase } from '../../supabaseConfig';

class AiService {
  constructor() {
    this.isDev = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    this.mockApis = process.env.EXPO_PUBLIC_MOCK_APIS === 'true';
    this.openaiApiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
    this.anthropicApiKey = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
    // Anahtar yoksa otomatik olarak mock moda düş
    if (!this.openaiApiKey) {
      this.mockApis = true;
    }
  }

  // Finansal sağlık skoru hesaplama
  async calculateFinancialHealthScore(userId, transactions, budgets, goals) {
    if (this.mockApis) {
      return this.mockCalculateFinancialHealthScore(transactions, budgets, goals);
    }

    try {
      // AI modeline veri gönder
      const prompt = this.buildFinancialHealthPrompt(transactions, budgets, goals);
      const response = await this.callOpenAI(prompt);
      
      return {
        success: true,
        data: {
          score: response.score,
          factors: response.factors,
          recommendations: response.recommendations
        }
      };
    } catch (error) {
      console.error('Financial health score error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Harcama tahmini
  async predictExpenses(userId, historicalData, timeFrame = 'monthly') {
    if (this.mockApis) {
      return this.mockPredictExpenses(historicalData, timeFrame);
    }

    try {
      const prompt = this.buildExpensePredictionPrompt(historicalData, timeFrame);
      const response = await this.callOpenAI(prompt);
      
      return {
        success: true,
        data: {
          predictions: response.predictions,
          confidence: response.confidence,
          trends: response.trends
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Bütçe önerileri
  async generateBudgetRecommendations(userId, transactions, currentBudgets) {
    if (this.mockApis) {
      return this.mockGenerateBudgetRecommendations(transactions, currentBudgets);
    }

    try {
      const prompt = this.buildBudgetRecommendationPrompt(transactions, currentBudgets);
      const response = await this.callOpenAI(prompt);
      
      return {
        success: true,
        data: {
          recommendations: response.recommendations,
          reasoning: response.reasoning,
          priority: response.priority
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Anomali tespiti
  async detectAnomalies(userId, transactions) {
    if (this.mockApis) {
      return this.mockDetectAnomalies(transactions);
    }

    try {
      const prompt = this.buildAnomalyDetectionPrompt(transactions);
      const response = await this.callOpenAI(prompt);
      
      return {
        success: true,
        data: {
          anomalies: response.anomalies,
          severity: response.severity,
          explanations: response.explanations
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kategori önerisi
  async suggestCategory(description, amount, existingCategories) {
    if (this.mockApis) {
      return this.mockSuggestCategory(description, amount, existingCategories);
    }

    try {
      const prompt = this.buildCategorySuggestionPrompt(description, amount, existingCategories);
      const response = await this.callOpenAI(prompt);
      
      return {
        success: true,
        data: {
          suggestedCategory: response.category,
          confidence: response.confidence,
          reasoning: response.reasoning
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Finansal danışmanlık
  async getFinancialAdvice(userId, userProfile, financialData) {
    if (this.mockApis) {
      return this.mockGetFinancialAdvice(userProfile, financialData);
    }

    try {
      const prompt = this.buildFinancialAdvicePrompt(userProfile, financialData);
      const response = await this.callOpenAI(prompt);
      
      return {
        success: true,
        data: {
          advice: response.advice,
          actionItems: response.actionItems,
          timeline: response.timeline
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // AI Sohbet yanıtı
  async getChatResponse(message, context = {}) {
    if (this.mockApis) {
      return this.mockGetChatResponse(message, context);
    }

    try {
      const prompt = this.buildChatPrompt(message, context);
      const response = await this.callOpenAI(prompt);
      
      return {
        success: true,
        reply: response.reply,
        action: response.action,
        payload: response.payload
      };
    } catch (error) {
      return {
        success: false,
        reply: 'Üzgünüm, şu anda yanıt veremiyorum. Lütfen daha sonra tekrar deneyin.',
        error: error.message
      };
    }
  }

  // OpenAI API çağrısı
  async callOpenAI(prompt) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.openaiApiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4',
          messages: [
            {
              role: 'system',
              content: 'Sen bir finansal danışmansın. Kullanıcılara akıllı ve pratik finansal öneriler sunuyorsun.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 1000,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error('OpenAI API hatası');
      }

      const data = await response.json();
      return JSON.parse(data.choices[0].message.content);
    } catch (error) {
      throw new Error(`AI servis hatası: ${error.message}`);
    }
  }

  // Prompt oluşturma fonksiyonları
  buildFinancialHealthPrompt(transactions, budgets, goals) {
    return `
    Kullanıcının finansal durumunu analiz et:
    
    İşlemler: ${JSON.stringify(transactions.slice(0, 10))}
    Bütçeler: ${JSON.stringify(budgets)}
    Hedefler: ${JSON.stringify(goals)}
    
    Finansal sağlık skoru (0-100), faktörler ve öneriler ver.
    JSON formatında yanıtla: {"score": 85, "factors": [...], "recommendations": [...]}
    `;
  }

  buildExpensePredictionPrompt(historicalData, timeFrame) {
    return `
    Geçmiş harcama verilerine göre ${timeFrame} tahmini yap:
    
    Veriler: ${JSON.stringify(historicalData)}
    
    Tahminler, güven seviyesi ve trendler ver.
    JSON formatında yanıtla: {"predictions": [...], "confidence": 0.85, "trends": [...]}
    `;
  }

  buildBudgetRecommendationPrompt(transactions, currentBudgets) {
    return `
    Harcama kalıplarına göre bütçe önerileri:
    
    İşlemler: ${JSON.stringify(transactions)}
    Mevcut bütçeler: ${JSON.stringify(currentBudgets)}
    
    Öneriler, gerekçeler ve öncelik sırası ver.
    JSON formatında yanıtla: {"recommendations": [...], "reasoning": "...", "priority": [...]}
    `;
  }

  buildAnomalyDetectionPrompt(transactions) {
    return `
    İşlemlerde anomali tespit et:
    
    İşlemler: ${JSON.stringify(transactions)}
    
    Anomaliler, şiddet seviyesi ve açıklamalar ver.
    JSON formatında yanıtla: {"anomalies": [...], "severity": [...], "explanations": [...]}
    `;
  }

  buildCategorySuggestionPrompt(description, amount, existingCategories) {
    return `
    İşlem için kategori öner:
    
    Açıklama: ${description}
    Tutar: ${amount}
    Mevcut kategoriler: ${JSON.stringify(existingCategories)}
    
    En uygun kategori, güven seviyesi ve gerekçe ver.
    JSON formatında yanıtla: {"category": "...", "confidence": 0.9, "reasoning": "..."}
    `;
  }

  buildFinancialAdvicePrompt(userProfile, financialData) {
    return `
    Kişiselleştirilmiş finansal danışmanlık:
    
    Kullanıcı profili: ${JSON.stringify(userProfile)}
    Finansal veriler: ${JSON.stringify(financialData)}
    
    Danışmanlık, eylem planı ve zaman çizelgesi ver.
    JSON formatında yanıtla: {"advice": "...", "actionItems": [...], "timeline": [...]}
    `;
  }

  buildChatPrompt(message, context) {
    const { transactions = [], budgets = [], goals = [], currency = 'TRY', rates = {} } = context;
    
    return `
    Sen bir finansal asistanısın. Kullanıcının finansal verilerini analiz edip yardımcı oluyorsun.
    
    Kullanıcı mesajı: "${message}"
    
    Kullanıcı verileri:
    - Son işlemler: ${transactions.slice(-5).map(t => `${t.type} ${t.amount}${currency} ${t.category} ${t.description}`).join(', ')}
    - Bütçeler: ${budgets.map(b => `${b.name} ${b.limit}${currency}`).join(', ')}
    - Hedefler: ${goals.map(g => `${g.name} ${g.target}${currency}`).join(', ')}
    
    Kurallar:
    - Türkçe yanıt ver
    - Kısa ve net ol
    - Finansal tavsiyelerde dikkatli ol
    - İşlem ekleme, bütçe oluşturma gibi eylemler için action döndür
    - Kullanıcıya yardımcı olmaya odaklan
    
    Eğer kullanıcı işlem eklemek istiyorsa:
    - "add_transaction" action'ı ile payload: {amount, category, description, type}
    
    Eğer kullanıcı bütçe oluşturmak istiyorsa:
    - "add_budget" action'ı ile payload: {name, limit}
    
    Eğer kullanıcı kategori eklemek istiyorsa:
    - "add_category" action'ı ile payload: {name}
    
    JSON formatında yanıtla: {"reply": "...", "action": "action_name", "payload": {...}}
    `;
  }

  // Mock fonksiyonlar
  mockCalculateFinancialHealthScore(transactions, budgets, goals) {
    console.log('Mock financial health score calculation');
    return Promise.resolve({
      success: true,
      data: {
        score: 78,
        factors: [
          { name: 'Gelir-Gider Dengesi', score: 85, impact: 'positive' },
          { name: 'Tasarruf Oranı', score: 70, impact: 'neutral' },
          { name: 'Bütçe Uyumu', score: 80, impact: 'positive' }
        ],
        recommendations: [
          'Tasarruf oranınızı artırmayı düşünün',
          'Acil durum fonu oluşturun',
          'Yatırım portföyünüzü çeşitlendirin'
        ]
      }
    });
  }

  mockPredictExpenses(historicalData, timeFrame) {
    console.log('Mock expense prediction');
    return Promise.resolve({
      success: true,
      data: {
        predictions: [
          { category: 'Yemek', amount: 1200, confidence: 0.85 },
          { category: 'Ulaşım', amount: 800, confidence: 0.90 },
          { category: 'Alışveriş', amount: 1500, confidence: 0.75 }
        ],
        confidence: 0.83,
        trends: [
          { category: 'Yemek', trend: 'increasing', change: 5.2 },
          { category: 'Ulaşım', trend: 'stable', change: 0.1 }
        ]
      }
    });
  }

  mockGenerateBudgetRecommendations(transactions, currentBudgets) {
    console.log('Mock budget recommendations');
    return Promise.resolve({
      success: true,
      data: {
        recommendations: [
          {
            category: 'Yemek',
            suggestedLimit: 1500,
            currentSpending: 1800,
            reasoning: 'Son 3 ayda ortalama harcama limitinizi aşıyor'
          },
          {
            category: 'Eğlence',
            suggestedLimit: 500,
            currentSpending: 300,
            reasoning: 'Bu kategoride iyi kontrol sağlıyorsunuz'
          }
        ],
        reasoning: 'Harcama kalıplarınıza göre önerilen bütçe ayarlamaları',
        priority: ['Yemek', 'Ulaşım', 'Eğlence']
      }
    });
  }

  mockDetectAnomalies(transactions) {
    console.log('Mock anomaly detection');
    return Promise.resolve({
      success: true,
      data: {
        anomalies: [
          {
            id: 'anomaly-1',
            type: 'unusual_expense',
            amount: 2500,
            description: 'Olağandışı yüksek harcama',
            date: '2024-01-15',
            severity: 'medium'
          }
        ],
        severity: ['medium'],
        explanations: [
          'Bu ay normalden %150 daha fazla harcama yaptınız'
        ]
      }
    });
  }

  mockSuggestCategory(description, amount, existingCategories) {
    console.log('Mock category suggestion');
    const suggestions = {
      'market': 'Yemek',
      'benzin': 'Ulaşım',
      'maaş': 'Maaş',
      'kira': 'Faturalar'
    };

    const suggestedCategory = suggestions[description.toLowerCase()] || 'Diğer Gider';
    
    return Promise.resolve({
      success: true,
      data: {
        suggestedCategory,
        confidence: 0.85,
        reasoning: 'Açıklamaya göre en uygun kategori'
      }
    });
  }

  mockGetFinancialAdvice(userProfile, financialData) {
    console.log('Mock financial advice');
    return Promise.resolve({
      success: true,
      data: {
        advice: 'Finansal durumunuz genel olarak iyi. Tasarruf oranınızı artırmayı hedefleyin.',
        actionItems: [
          'Acil durum fonu oluşturun (3-6 aylık gider)',
          'Yatırım portföyünüzü çeşitlendirin',
          'Gereksiz abonelikleri iptal edin'
        ],
        timeline: [
          { action: 'Acil durum fonu', timeframe: '3 ay' },
          { action: 'Yatırım planı', timeframe: '6 ay' },
          { action: 'Bütçe optimizasyonu', timeframe: '1 ay' }
        ]
      }
    });
  }

  mockGetChatResponse(message, context) {
    console.log('Mock chat response for:', message);
    const { transactions = [], budgets = [], goals = [], currency = 'TRY' } = context;
    
    // Basit intent tanıma
    const text = message.toLowerCase();
    
    // Harcama analizi
    if (text.includes('harcama') || text.includes('harcadım') || text.includes('ne kadar')) {
      const totalExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      
      const totalIncome = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      
      const balance = totalIncome - totalExpense;
      
      // Kategori bazlı analiz
      const categoryExpenses = {};
      transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
          categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
        });
      
      const topCategory = Object.keys(categoryExpenses).reduce((a, b) => 
        categoryExpenses[a] > categoryExpenses[b] ? a : b, '');
      
      let reply = `📊 **Finansal Durumunuz:**\n\n`;
      reply += `💰 Toplam Gelir: ${totalIncome} ${currency}\n`;
      reply += `💸 Toplam Gider: ${totalExpense} ${currency}\n`;
      reply += `⚖️ Net Bakiye: ${balance} ${currency}\n\n`;
      
      if (topCategory) {
        reply += `🏆 En çok harcama: ${topCategory} (${categoryExpenses[topCategory]} ${currency})\n\n`;
      }
      
      if (balance < 0) {
        reply += `⚠️ **Uyarı:** Giderleriniz gelirinizi aşıyor. Harcamalarınızı gözden geçirin.\n\n`;
        reply += `💡 **Öneriler:**\n`;
        reply += `• Gereksiz harcamaları azaltın\n`;
        reply += `• Gelir artırıcı yollar arayın\n`;
        reply += `• Acil durum fonu oluşturun`;
      } else if (balance > totalIncome * 0.2) {
        reply += `✅ **Harika!** Tasarruf oranınız %${Math.round((balance/totalIncome)*100)}. Bu çok iyi bir seviye.\n\n`;
        reply += `💡 **Öneriler:**\n`;
        reply += `• Yatırım fırsatlarını değerlendirin\n`;
        reply += `• Emeklilik planınızı güçlendirin\n`;
        reply += `• Acil durum fonunuzu 6 aylık gidere çıkarın`;
      } else {
        reply += `👍 **İyi durumda!** Tasarruf oranınız %${Math.round((balance/totalIncome)*100)}. Biraz daha artırabilirsiniz.\n\n`;
        reply += `💡 **Öneriler:**\n`;
        reply += `• Küçük tasarruflar büyük fark yaratır\n`;
        reply += `• Aboneliklerinizi gözden geçirin\n`;
        reply += `• Market alışverişinde liste yapın`;
      }
      
      return Promise.resolve({
        success: true,
        reply,
        action: null,
        payload: null
      });
    }
    
    // Bütçe önerileri
    if (text.includes('bütçe') && (text.includes('öneri') || text.includes('nasıl'))) {
      const totalExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      
      let reply = `📋 **Bütçe Önerilerim:**\n\n`;
      reply += `💰 Toplam aylık gideriniz: ${totalExpense} ${currency}\n\n`;
      reply += `**50/30/20 Kuralı:**\n`;
      reply += `• %50 - Temel ihtiyaçlar (kira, faturalar, yemek)\n`;
      reply += `• %30 - Kişisel harcamalar (eğlence, alışveriş)\n`;
      reply += `• %20 - Tasarruf ve yatırım\n\n`;
      reply += `**Önerilen bütçe dağılımı:**\n`;
      reply += `• Temel ihtiyaçlar: ${Math.round(totalExpense * 0.5)} ${currency}\n`;
      reply += `• Kişisel harcamalar: ${Math.round(totalExpense * 0.3)} ${currency}\n`;
      reply += `• Tasarruf: ${Math.round(totalExpense * 0.2)} ${currency}\n\n`;
      reply += `💡 Bu dağılımı uygulamak için bütçe oluşturmamı ister misiniz?`;
      
      return Promise.resolve({
        success: true,
        reply,
        action: null,
        payload: null
      });
    }
    
    // Bütçe oluşturma
    if (text.includes('bütçe') && (text.includes('ekle') || text.includes('oluştur'))) {
      return Promise.resolve({
        success: true,
        reply: 'Hangi kategori için bütçe oluşturmak istiyorsunuz? Örneğin: "Yemek bütçesi 2000 TL"',
        action: 'add_budget',
        payload: { name: 'Yeni Bütçe', limit: 1000 }
      });
    }
    
    // İşlem ekleme
    if (text.includes('işlem') && (text.includes('ekle') || text.includes('kaydet'))) {
      return Promise.resolve({
        success: true,
        reply: 'Hangi işlemi eklemek istiyorsunuz? Örneğin: "Market alışverişi 150 TL"',
        action: 'add_transaction',
        payload: { amount: 150, category: 'Yemek', description: 'Market alışverişi', type: 'expense' }
      });
    }
    
    // Tasarruf önerileri
    if (text.includes('tasarruf') || text.includes('öneri') || text.includes('nasıl')) {
      let reply = `💡 **Akıllı Tasarruf Önerilerim:**\n\n`;
      reply += `🏠 **Ev:**\n`;
      reply += `• LED ampul kullanın (enerji tasarrufu)\n`;
      reply += `• Su tasarruflu duş başlığı\n`;
      reply += `• Termostat ayarlarını optimize edin\n\n`;
      reply += `🛒 **Alışveriş:**\n`;
      reply += `• Liste yapın, gereksiz alışverişten kaçının\n`;
      reply += `• İndirimli ürünleri takip edin\n`;
      reply += `• Toplu alışveriş yapın\n\n`;
      reply += `🚗 **Ulaşım:**\n`;
      reply += `• Toplu taşıma kullanın\n`;
      reply += `• Yürüyüş veya bisiklet tercih edin\n`;
      reply += `• Araç paylaşımı yapın\n\n`;
      reply += `📱 **Abonelikler:**\n`;
      reply += `• Kullanmadığınız abonelikleri iptal edin\n`;
      reply += `• Aile planlarını değerlendirin\n`;
      reply += `• Yıllık ödemelerde indirim arayın`;
      
      return Promise.resolve({
        success: true,
        reply,
        action: null,
        payload: null
      });
    }
    
    // Yatırım önerileri
    if (text.includes('yatırım') || text.includes('para') || text.includes('birikim')) {
      let reply = `📈 **Yatırım Önerilerim:**\n\n`;
      reply += `🎯 **Başlangıç için:**\n`;
      reply += `• Acil durum fonu (3-6 aylık gider)\n`;
      reply += `• Düşük riskli yatırımlar\n`;
      reply += `• Düzenli yatırım planı\n\n`;
      reply += `💼 **Orta vadeli:**\n`;
      reply += `• Borsa yatırım fonları (BEF)\n`;
      reply += `• Altın yatırımı\n`;
      reply += `• Emlak yatırımı\n\n`;
      reply += `🚀 **Uzun vadeli:**\n`;
      reply += `• Emeklilik planı (BES)\n`;
      reply += `• Hisse senedi portföyü\n`;
      reply += `• Kripto para (dikkatli)\n\n`;
      reply += `⚠️ **Unutmayın:** Yatırım risklidir, sadece kaybetmeyi göze alabileceğiniz parayı yatırın.`;
      
      return Promise.resolve({
        success: true,
        reply,
        action: null,
        payload: null
      });
    }
    
    // Borç yönetimi
    if (text.includes('borç') || text.includes('kredi') || text.includes('faiz')) {
      let reply = `💳 **Borç Yönetimi Önerilerim:**\n\n`;
      reply += `🎯 **Öncelik sırası:**\n`;
      reply += `• Yüksek faizli borçları önce ödeyin\n`;
      reply += `• Minimum ödemeleri aşın\n`;
      reply += `• Borç birleştirme seçeneklerini değerlendirin\n\n`;
      reply += `💡 **Stratejiler:**\n`;
      reply += `• Kar topu yöntemi (küçük borçlardan başlayın)\n`;
      reply += `• Avalanche yöntemi (yüksek faizli borçlardan başlayın)\n`;
      reply += `• Gelir artırıcı yollar arayın\n\n`;
      reply += `⚠️ **Dikkat:** Yeni borç almayın, mevcut borçları ödeyin.`;
      
      return Promise.resolve({
        success: true,
        reply,
        action: null,
        payload: null
      });
    }
    
    // Varsayılan yanıt - daha akıllı
    return Promise.resolve({
      success: true,
      reply: `🤖 **Size nasıl yardımcı olabilirim?**\n\n` +
             `📊 **Analiz:** "Bu ay ne kadar harcadım?"\n` +
             `💰 **Bütçe:** "Bütçe önerisi ver"\n` +
             `💡 **Tasarruf:** "Tasarruf önerileri"\n` +
             `📈 **Yatırım:** "Yatırım önerileri"\n` +
             `💳 **Borç:** "Borç yönetimi"\n` +
             `➕ **İşlem:** "Market alışverişi 150 TL ekle"\n\n` +
             `Hangi konuda yardım istiyorsunuz?`,
      action: null,
      payload: null
    });
  }
}

export default new AiService();
