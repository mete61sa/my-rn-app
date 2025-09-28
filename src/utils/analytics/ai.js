// AI Destekli Finans Yardımcısı
// Kural bazlı kategori atama, harcama analizi, tasarruf önerileri ve tahminleme

const CATEGORY_RULES = [
  { keywords: ['starbucks', 'kahve', 'cafe', 'restoran', 'yemek', 'burger', 'iftar', 'lunch', 'dinner', 'mc donald', 'mcdonald', 'kfc', 'dominos', 'pizza', 'lokanta', 'mutfak', 'aşçı', 'chef'], category: 'Yemek & İçecek', confidence: 0.9 },
  { keywords: ['metro', 'otobüs', 'dolmuş', 'taxi', 'taksi', 'uber', 'biTaksi', 'havabus', 'uçak', 'bilet', 'yol', 'akbil', 'istanbulkart', 'hgs', 'benzin', 'akaryakıt'], category: 'Ulaşım', confidence: 0.8 },
  { keywords: ['migros', 'carrefour', 'a101', 'bim', 'şok', 'sok', 'market', 'pazar', 'manav', 'bakkal', 'süpermarket'], category: 'Market', confidence: 0.9 },
  { keywords: ['fatur', 'elektrik', 'su', 'dogalgaz', 'doğalgaz', 'internet', 'telefon', 'gsm', 'turkcell', 'vodafone', 'turktelekom', 'superonline', 'millenicom'], category: 'Faturalar', confidence: 0.95 },
  { keywords: ['kira', 'rent', 'depozito', 'aidat', 'emlak', 'ev', 'daire'], category: 'Kira', confidence: 0.95 },
  { keywords: ['sinema', 'tiyatro', 'spotify', 'netflix', 'youtube', 'oyun', 'playstation', 'steam', 'konsol', 'eğlence'], category: 'Eğlence', confidence: 0.8 },
  { keywords: ['eczane', 'ilaç', 'doktor', 'hastane', 'checkup', 'sağlık', 'diş', 'göz', 'muayene'], category: 'Sağlık', confidence: 0.9 },
  { keywords: ['giyim', 'ayakkabı', 'zara', 'lcwaikiki', 'boyner', 'flo', 'kıyafet', 'pantolon', 'gömlek'], category: 'Giyim', confidence: 0.8 },
  { keywords: ['teknosa', 'vatan', 'mediamarkt', 'hepsiburada', 'n11', 'trendyol', 'amazon', 'alışveriş', 'elektronik'], category: 'Elektronik/Alışveriş', confidence: 0.7 },
  { keywords: ['shell', 'bp', 'opet', 'total', 'petrol', 'motor', 'araba', 'otomobil'], category: 'Araç & Yakıt', confidence: 0.85 },
  { keywords: ['kargo', 'aras', 'mng', 'yurtiçi', 'ptt kargo', 'gönderi'], category: 'Lojistik', confidence: 0.9 },
  { keywords: ['kırtasiye', 'defter', 'kalem', 'd&r', 'dr', 'idefix', 'kitap', 'okul'], category: 'Kitap & Kırtasiye', confidence: 0.8 },
  { keywords: ['otel', 'booking', 'airbnb', 'tatil', 'uçak bileti', 'pegasus', 'thy', 'seyahat', 'turizm'], category: 'Seyahat', confidence: 0.85 },
];

function normalizeText(text) {
  return (text || '').toString().trim().toLowerCase().replace(/\s+/g, ' ');
}

export function guessCategory(description) {
  const d = normalizeText(description);
  let bestMatch = null;
  let bestConfidence = 0;
  
  for (const rule of CATEGORY_RULES) {
    const matches = rule.keywords.filter(k => d.includes(k)).length;
    if (matches > 0) {
      const confidence = rule.confidence * (matches / rule.keywords.length);
      if (confidence > bestConfidence) {
        bestMatch = rule.category;
        bestConfidence = confidence;
      }
    }
  }
  
  return bestMatch || 'Diğer';
}

// Metinden tarih yakalama (TR tarihleri için basit yaklaşımlar)
function parseDateFromText(text) {
  const now = new Date();
  const d = normalizeText(text);

  if (d.includes('bugün')) return new Date().toISOString().slice(0,10);
  if (d.includes('dün')) {
    const t = new Date();
    t.setDate(t.getDate() - 1);
    return t.toISOString().slice(0,10);
  }

  // hafta içi günleri ve relative kalıplar: geçen/önceki/gelecek + gün adı
  const weekdayAliases = {
    pazartesi: 0,
    sali: 1, 'salı': 1,
    carsamba: 2, 'çarşamba': 2,
    persembe: 3, 'perşembe': 3,
    cuma: 4,
    cumartesi: 5,
    pazar: 6,
  };
  const weekdayRegex = /(gecen|geçen|onceki|önceki|gelecek)?\s*(pazartesi|sali|salı|carsamba|çarşamba|persembe|perşembe|cuma|cumartesi|pazar)/;
  const wd = d.match(weekdayRegex);
  if (wd) {
    const when = wd[1] || '';
    const dayName = wd[2];
    const targetIdx = weekdayAliases[dayName];
    const today = new Date();
    const todayIdx = (today.getDay() + 6) % 7; // pazartesi=0
    let delta = targetIdx - todayIdx;
    if (when.includes('gelecek')) {
      if (delta <= 0) delta += 7; // sonraki bu gün
    } else if (when.includes('gecen') || when.includes('geçen') || when.includes('onceki') || when.includes('önceki')) {
      if (delta >= 0) delta -= 7; // önceki bu gün
    } else {
      // sadece gün adı verilmişse en yakın geçmiş gün
      if (delta > 0) delta -= 7;
    }
    const t = new Date();
    t.setDate(t.getDate() + delta);
    return t.toISOString().slice(0,10);
  }

  // göreli ifadeler: geçen hafta/ay, bu hafta/ay, yarın/önümüzdeki hafta (yarın hariç tutulur)
  if (d.includes('gecen hafta') || d.includes('geçen hafta')) {
    const t = new Date();
    t.setDate(t.getDate() - 7);
    return t.toISOString().slice(0,10);
  }
  if (d.includes('gecen ay') || d.includes('geçen ay')) {
    const t = new Date();
    t.setMonth(t.getMonth() - 1);
    return new Date(t.getFullYear(), t.getMonth(), 1).toISOString().slice(0,10);
  }
  if (d.includes('bu hafta')) {
    const t = new Date();
    const day = t.getDay() || 7; // pazar 7
    t.setDate(t.getDate() - (day - 1));
    return t.toISOString().slice(0,10);
  }
  if (d.includes('bu ay')) {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), 1).toISOString().slice(0,10);
  }

  // YYYY-MM-DD
  const iso = d.match(/(20\d{2})[-\.\/]?(\d{1,2})[-\.\/]?(\d{1,2})/);
  if (iso) {
    const y = parseInt(iso[1], 10);
    const m = String(parseInt(iso[2], 10)).padStart(2,'0');
    const day = String(parseInt(iso[3], 10)).padStart(2,'0');
    return `${y}-${m}-${day}`;
  }

  // DD.MM.YYYY veya DD/MM
  const dmy = d.match(/(\d{1,2})[\.\/]?(\d{1,2})(?:[\.\/]?(20\d{2}))?/);
  if (dmy) {
    const day = String(parseInt(dmy[1],10)).padStart(2,'0');
    const month = String(parseInt(dmy[2],10)).padStart(2,'0');
    const year = dmy[3] ? parseInt(dmy[3],10) : now.getFullYear();
    return `${year}-${month}-${day}`;
  }

  // Türkçe ay adları: ocak, şubat, mart, nisan, mayıs, haziran, temmuz, ağustos, eylül, ekim, kasım, aralık
  const monthsTR = ['ocak','subat','şubat','mart','nisan','mayis','mayıs','haziran','temmuz','agustos','ağustos','eylul','eylül','ekim','kasim','kasım','aralik','aralık'];
  const mIdx = monthsTR.findIndex(m => d.includes(m));
  if (mIdx !== -1) {
    // ay adından ay-numarasını çıkar
    const map = {ocak:1, subat:2, 'şubat':2, mart:3, nisan:4, mayis:5, 'mayıs':5, haziran:6, temmuz:7, agustos:8, 'ağustos':8, eylul:9, 'eylül':9, ekim:10, kasim:11, 'kasım':11, aralik:12, 'aralık':12};
    const found = monthsTR[mIdx];
    const monthNum = map[found];
    const yearMatch = d.match(/20\d{2}/);
    const year = yearMatch ? parseInt(yearMatch[0],10) : now.getFullYear();
    return `${year}-${String(monthNum).padStart(2,'0')}-01`;
  }

  return new Date().toISOString().slice(0,10);
}

// Metinden tutar yakalama (TRY odaklı, 75 tl, 1.250 TL vb.)
function parseAmountTRY(text) {
  const d = normalizeText(text).replace(',', '.');
  // ₺, lira, tl, try varyantları; 1.250,50 gibi virgül-nokta karışımları
  const match = d.match(/(\d+[\d\.]*\d*(?:\,\d{1,2})?)(?:\s?(?:₺|tl|try|lira))?/);
  if (!match) return null;
  const normalized = match[1].replace(/\./g, '').replace(',', '.');
  const val = parseFloat(normalized);
  return isNaN(val) ? null : val;
}

export function parseExpenseFreeText(input) {
  const text = normalizeText(input);
  const amountTRY = parseAmountTRY(text);
  const date = parseDateFromText(text);
  const type = text.includes('gelir') ? 'Gelir' : 'Gider';

  // Basit açıklama çıkarımı: rakam ve tarih ifadelerini temizle
  let description = input;
  description = description.replace(/\d+[\d\.,]*\s?(tl|try)?/ig, '').trim();
  description = description.replace(/bugün|dün/ig, '').trim();
  description = description.replace(/\b(\d{1,2}[\.\/]\d{1,2}(?:[\.\/]20\d{2})?)\b/ig, '').trim();
  description = description.replace(/\b20\d{2}[-\.\/]?\d{1,2}[-\.\/]?\d{1,2}\b/ig, '').trim();
  if (!description) description = 'İşlem';

  const category = guessCategory(description);

  return { type, amountTRY, description, category, date };
}

// Trend ve içgörü üretimi (son 3 ay için basit yüzde değişim)
export function buildInsights(transactions) {
  const byMonth = new Map(); // key: YYYY-MM -> { income, expense, byCategory }
  for (const tx of transactions || []) {
    const ym = (tx.date || '').slice(0,7);
    if (!ym) continue;
    if (!byMonth.has(ym)) byMonth.set(ym, { income: 0, expense: 0, byCategory: {} });
    const m = byMonth.get(ym);
    const sign = tx.type === 'Gelir' ? 1 : -1;
    if (tx.type === 'Gelir') m.income += tx.amountTRY || 0;
    else if (tx.type === 'Gider') m.expense += tx.amountTRY || 0;
    const cat = tx.category || 'Diğer';
    m.byCategory[cat] = (m.byCategory[cat] || 0) + (sign * (tx.amountTRY || 0));
  }

  const months = Array.from(byMonth.entries())
    .sort(([a],[b]) => a.localeCompare(b))
    .map(([,v]) => v);

  if (months.length < 2) return { highlights: [], suggestions: [] };

  const last = months[months.length - 1];
  const prev = months[months.length - 2];

  const pct = (a, b) => {
    if (!b || Math.abs(b) < 1e-6) return null;
    return ((a - b) / b) * 100;
  };

  const expenseChange = pct(last.expense, prev.expense);
  const incomeChange = pct(last.income, prev.income);

  const highlights = [];
  if (expenseChange !== null) {
    const sign = expenseChange > 0 ? 'arttı' : 'azaldı';
    highlights.push(`Son ay giderlerin %${Math.abs(expenseChange).toFixed(1)} ${sign}.`);
  }
  if (incomeChange !== null) {
    const sign = incomeChange > 0 ? 'arttı' : 'azaldı';
    highlights.push(`Son ay gelirlerin %${Math.abs(incomeChange).toFixed(1)} ${sign}.`);
  }

  // Gider kategorileri içinden en büyük 1-2 kalem ve tasarruf önerisi
  const expenseByCat = Object.entries(last.byCategory)
    .filter(([,v]) => v < 0)
    .map(([k,v]) => [k, Math.abs(v)])
    .sort((a,b) => b[1]-a[1]);

  const suggestions = [];
  if (expenseByCat.length) {
    const [cat, val] = expenseByCat[0];
    const save10 = val * 0.1;
    suggestions.push(`Eğer ${cat} harcamalarını %10 kısarsan yaklaşık ${save10.toFixed(0)} TL tasarruf edebilirsin.`);
  }

  return { highlights, suggestions };
}

// 🤖 Harcama Alışkanlığı Analizi
export function analyzeSpendingHabits(transactions) {
  const habits = {};
  const byWeekday = Array(7).fill(0); // Pazartesi=0
  const byHour = Array(24).fill(0);
  const byCategory = {};
  
  transactions.forEach(tx => {
    if (tx.type !== 'Gider') return;
    
    const date = new Date(tx.date);
    const weekday = (date.getDay() + 6) % 7; // Pazartesi=0
    const hour = date.getHours();
    const category = tx.category || 'Diğer';
    
    byWeekday[weekday] += tx.amountTRY || 0;
    byHour[hour] += tx.amountTRY || 0;
    byCategory[category] = (byCategory[category] || 0) + (tx.amountTRY || 0);
  });
  
  const weekdays = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const maxWeekday = byWeekday.indexOf(Math.max(...byWeekday));
  const maxHour = byHour.indexOf(Math.max(...byHour));
  
  return {
    mostExpensiveDay: weekdays[maxWeekday],
    mostExpensiveHour: `${maxHour}:00`,
    topCategories: Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat, amount]) => ({ category: cat, amount }))
  };
}

// 🤖 Tahminleme Algoritması
export function predictNextMonthSpending(transactions) {
  const monthlyData = {};
  
  transactions.forEach(tx => {
    if (tx.type !== 'Gider') return;
    const month = tx.date.slice(0, 7);
    monthlyData[month] = (monthlyData[month] || 0) + (tx.amountTRY || 0);
  });
  
  const amounts = Object.values(monthlyData);
  if (amounts.length < 2) return null;
  
  // Basit lineer trend
  const n = amounts.length;
  const sum = amounts.reduce((a, b) => a + b, 0);
  const avg = sum / n;
  
  // Son 3 ayın ortalaması (daha güncel trend)
  const recent = amounts.slice(-3);
  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
  
  // Trend hesabı
  const trend = amounts.length > 1 ? 
    (amounts[amounts.length - 1] - amounts[0]) / amounts.length : 0;
  
  const prediction = recentAvg + trend;
  
  return {
    predicted: Math.max(0, prediction),
    confidence: Math.min(0.9, amounts.length / 12), // 12 ay veri varsa %90 güven
    trend: trend > 0 ? 'artış' : 'azalış',
    trendPercentage: Math.abs(trend / avg * 100)
  };
}

// 🤖 Anomali Tespiti
export function detectAnomalies(transactions) {
  const anomalies = [];
  const byCategory = {};
  
  // Son 3 ay ortalamalarını hesapla
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  
  const recentTx = transactions.filter(tx => 
    new Date(tx.date) >= threeMonthsAgo && tx.type === 'Gider'
  );
  
  recentTx.forEach(tx => {
    const cat = tx.category || 'Diğer';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(tx.amountTRY || 0);
  });
  
  // Her kategori için anomali tespiti
  Object.entries(byCategory).forEach(([category, amounts]) => {
    if (amounts.length < 3) return;
    
    const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const stdDev = Math.sqrt(
      amounts.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / amounts.length
    );
    
    const threshold = avg + (2 * stdDev); // 2 standart sapma üstü anomali
    
    amounts.forEach(amount => {
      if (amount > threshold) {
        anomalies.push({
          category,
          amount,
          threshold,
          severity: amount > (avg + 3 * stdDev) ? 'yüksek' : 'orta'
        });
      }
    });
  });
  
  return anomalies;
}

// 🤖 Akıllı Tasarruf Önerileri
export function generateSavingsAdvice(transactions, budgets = []) {
  const advice = [];
  const monthlySpending = {};
  
  // Kategorilere göre harcamaları grupla
  transactions.forEach(tx => {
    if (tx.type !== 'Gider') return;
    const cat = tx.category || 'Diğer';
    monthlySpending[cat] = (monthlySpending[cat] || 0) + (tx.amountTRY || 0);
  });
  
  const sortedCategories = Object.entries(monthlySpending)
    .sort((a, b) => b[1] - a[1]);
  
  // En yüksek 3 kategori için öneriler
  sortedCategories.slice(0, 3).forEach(([category, amount]) => {
    const savingAmount = amount * 0.15; // %15 tasarruf hedefi
    
    const categoryAdvice = {
      'Yemek & İçecek': 'Evde yemek yaparak ve dışarıda yemek sıklığını azaltarak',
      'Ulaşım': 'Toplu taşıma kullanarak ve gereksiz yolculukları birleştirerek',
      'Eğlence': 'Ücretsiz etkinlikleri tercih ederek ve abonelikleri gözden geçirerek',
      'Giyim': 'İndirim dönemlerini bekleyerek ve gerçekten ihtiyacınız olanları alarak',
      'Market': 'Liste yaparak ve promosyonları takip ederek'
    };
    
    advice.push({
      category,
      currentSpending: amount,
      potentialSaving: savingAmount,
      suggestion: categoryAdvice[category] || 'Bu kategoride daha dikkatli harcama yaparak',
      priority: amount > 1000 ? 'yüksek' : 'orta'
    });
  });
  
  return advice;
}

export default {
  guessCategory,
  parseExpenseFreeText,
  buildInsights,
  analyzeSpendingHabits,
  predictNextMonthSpending,
  detectAnomalies,
  generateSavingsAdvice,
};


