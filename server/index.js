import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import fetch from 'node-fetch';
import cron from 'node-cron';
import querystring from 'querystring';

const app = express();
app.use(cors());
app.use(express.json());

// In-memory store for demo (reset on restart)
const codes = { email: new Map(), phone: new Map() };

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

app.post('/auth/request-email-otp', (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: 'email required' });
  const code = generateCode();
  codes.email.set(email.toLowerCase(), code);
  console.log('[EMAIL OTP]', email, code);
  // Gerçekte e-posta servisine gönderilir
  res.json({ ok: true });
});

app.post('/auth/verify-email-otp', (req, res) => {
  const { email, code } = req.body || {};
  const ok = codes.email.get((email||'').toLowerCase()) === code;
  if (!ok) return res.status(400).json({ ok: false });
  codes.email.delete((email||'').toLowerCase());
  res.json({ ok: true });
});

app.post('/auth/request-phone-otp', (req, res) => {
  const { phone } = req.body || {};
  if (!phone) return res.status(400).json({ error: 'phone required' });
  const code = generateCode();
  codes.phone.set(phone, code);
  console.log('[SMS OTP]', phone, code);
  // Gerçekte SMS sağlayıcısına gönderilir
  res.json({ ok: true });
});

app.post('/auth/verify-phone-otp', (req, res) => {
  const { phone, code } = req.body || {};
  const ok = codes.phone.get(phone) === code;
  if (!ok) return res.status(400).json({ ok: false });
  codes.phone.delete(phone);
  res.json({ ok: true });
});

// Basit kural bazlı analiz (placeholder)
app.post('/ai/analyze_expense', (req, res) => {
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'text required' });
  // Basit regex/placeholder dönüş
  const amount = (text.match(/(\d+[\d\.]*\d*(?:,\d{1,2})?)/)?.[1] || null);
  res.json({
    ok: true,
    category: 'Diğer',
    amountTRY: amount ? parseFloat(amount.replace(/\./g,'').replace(',','.')) : null,
    date: new Date().toISOString().slice(0,10),
  });
});

// Basit forecast (son 30 gün ortalaması)
app.post('/ai/forecast', (req, res) => {
  const { transactions } = req.body || {};
  if (!Array.isArray(transactions)) return res.status(400).json({ error: 'transactions required' });
  const expenses = (transactions||[]).filter(t=>t.type==='Gider');
  const byDay = new Map();
  expenses.forEach(t=>{
    const d = (t.date||'').slice(0,10);
    byDay.set(d, (byDay.get(d)||0) + (t.amountTRY||0));
  });
  const days = Array.from(byDay.entries()).sort(([a],[b])=>a.localeCompare(b));
  const last30 = days.slice(-30).map(([,v])=>v);
  const avg = last30.length ? last30.reduce((a,b)=>a+b,0)/last30.length : 0;
  const points = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i + 1);
    return { date: d.toISOString().slice(0,10), value: avg };
  });
  res.json({ ok: true, points });
});

// Bank CSV/OFX import stub
app.post('/bank/import', (req, res) => {
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'text required' });
  // Çok basit CSV ayrıştırma: date,type,category,description,amountTRY
  const lines = text.trim().split(/\r?\n/).slice(1);
  const txs = lines.map(l => {
    const [date, type, category, description, amountTRY] = l.split(',');
    return { date, type, category, description, amountTRY: parseFloat(amountTRY||'0') };
  });
  res.json({ ok: true, transactions: txs });
});

// OCR fiş işleme (mock)
app.post('/ocr/receipt', (req, res) => {
  // Gerçekte OCR servisi (Google Vision, AWS Textract, vb.) kullanılır
  // Burada mock veri dönüyoruz
  const mockTransaction = {
    type: 'Gider',
    amountTRY: Math.floor(Math.random() * 500) + 50,
    description: 'Market alışverişi',
    category: 'Market',
    date: new Date().toISOString().slice(0,10),
  };
  res.json({ ok: true, transaction: mockTransaction });
});

// Toplu dosya içe aktarma (PDF/CSV)
app.post('/import/bulk', (req, res) => {
  // Gerçekte dosya ayrıştırma (PDF parser, CSV parser) kullanılır
  // Burada mock veri dönüyoruz
  const mockTransactions = [
    {
      type: 'Gider',
      amountTRY: 150,
      description: 'Restoran',
      category: 'Yemek & İçecek',
      date: new Date().toISOString().slice(0,10),
    },
    {
      type: 'Gelir',
      amountTRY: 5000,
      description: 'Maaş',
      category: 'Gelir',
      date: new Date().toISOString().slice(0,10),
    },
  ];
  res.json({ ok: true, transactions: mockTransactions });
});

// Otomatik banka sync cron (placeholder): her gün 03:00
cron.schedule('0 3 * * *', async () => {
  console.log('[CRON] Bank sync çalıştı (stub)');
  // Gerçekte bank API çağrısı ve DB güncellemesi
});

// Basit AI sohbet (kural + opsiyonel OpenAI)
app.post('/chat', async (req, res) => {
  try {
    const { message, transactions = [], budgets = [], goals = [], currency = 'TRY', rates = {} } = req.body || {};
    const text = (message||'').toLowerCase();
    if (!text) return res.json({ ok: true, reply: 'Bir şeyler yaz, yardımcı olayım.' });

    // Basit intent & entity çıkarımı
    const intents = {
      addBudget: /(bütçe|butce) (ekle|oluştur|olustur)/,
      addCategory: /(kategori) (ekle|oluştur|olustur)/,
      transfer: /(transfer|aktar)/,
      scheduleReminder: /(hatırlat|hatirlat|remind)/,
      schedulePayment: /(ödeme|odeme) (hatırlat|hatirlat|remind)/,
    };
    const amountMatch = text.match(/(\d+[\d\.]*\d*(?:,\d{1,2})?)/);
    const amountTRY = amountMatch ? parseFloat(amountMatch[1].replace(/\./g,'').replace(',','.')) : null;
    const categoryMatch = text.match(/kategori(?:\s*[:=])?\s*([\p{L}\s&/]+)$/u) || text.match(/(?:kategoriye|kategorisi)\s+([\p{L}\s&/]+)/u);
    const categoryName = categoryMatch ? (categoryMatch[1]||'').trim() : null;
    const nameMatch = text.match(/(?:ad[ıi]|isim)[:=]?\s*([\p{L}\s&/]+)/u);
    const name = nameMatch ? (nameMatch[1]||'').trim() : null;

    if (intents.addBudget.test(text)) {
      const payload = { name: name || 'Yeni Bütçe', limitTRY: amountTRY || 0 };
      return res.json({ ok: true, action: 'add_budget', payload, reply: `Bütçe oluştur: ${payload.name}${payload.limitTRY?` • limit ${payload.limitTRY} TL`:''}` });
    }
    if (intents.addCategory.test(text)) {
      const payload = { name: categoryName || name || 'Yeni Kategori' };
      return res.json({ ok: true, action: 'add_category', payload, reply: `Kategori oluştur: ${payload.name}` });
    }
    if (intents.transfer.test(text) && amountTRY) {
      const payload = { amountTRY };
      return res.json({ ok: true, action: 'transfer', payload, reply: `Transfer hazır: ${amountTRY.toFixed(2)} TL` });
    }

    if (intents.scheduleReminder.test(text)) {
      const messageMatch = text.match(/(?:hatırlat|hatirlat|remind)\s+(.+)/);
      const message = messageMatch ? messageMatch[1].trim() : 'Hatırlatma';
      const timeMatch = text.match(/(\d+)\s*(dakika|minute|saat|hour|gün|day)/);
      let minutes = 1;
      if (timeMatch) {
        const num = parseInt(timeMatch[1]);
        const unit = timeMatch[2];
        if (unit.includes('saat') || unit.includes('hour')) minutes = num * 60;
        else if (unit.includes('gün') || unit.includes('day')) minutes = num * 24 * 60;
        else minutes = num;
      }
      const payload = { message, minutes };
      return res.json({ ok: true, action: 'schedule_reminder', payload, reply: `${minutes} dakika sonra hatırlatacağım: "${message}"` });
    }

    if (intents.schedulePayment.test(text) && amountTRY) {
      const descMatch = text.match(/(?:ödeme|odeme)\s+(?:hatırlat|hatirlat|remind)\s+(.+?)(?:\s+\d+)/);
      const description = descMatch ? descMatch[1].trim() : 'Ödeme';
      const dayMatch = text.match(/(\d+)\s*(gün|day)/);
      const days = dayMatch ? parseInt(dayMatch[1]) : 1;
      const payload = { amount: amountTRY, description, days };
      return res.json({ ok: true, action: 'schedule_payment', payload, reply: `${days} gün sonra ödeme hatırlatması ayarlandı: ${description} - ${amountTRY} TL` });
    }

    // Rapor/Anomali
    if (/(haftalik|haftalık|aylik|aylık|özet|rapor)/.test(text)) {
      // Son 7/30 gün raporu
      const byDay = new Map();
      (transactions||[]).forEach(t => {
        const d = (t.date||'').slice(0,10);
        if (!d) return;
        const s = t.type === 'Gelir' ? (t.amountTRY||0) : -(t.amountTRY||0);
        byDay.set(d, (byDay.get(d)||0) + s);
      });
      const days = Array.from(byDay.entries()).sort(([a],[b])=>a.localeCompare(b));
      const last7 = days.slice(-7).reduce((a,[,v])=>a+v,0);
      const last30 = days.slice(-30).reduce((a,[,v])=>a+v,0);
      const reply = `Son 7 gün net: ${last7.toFixed(0)} TL, son 30 gün net: ${last30.toFixed(0)} TL.`;
      return res.json({ ok: true, reply });
    }

    if (/(anomali|alışılmadık|olağandışı|anormal)/.test(text)) {
      const byCat = {};
      (transactions||[]).filter(t=>t.type==='Gider').forEach(t=>{
        const k = t.category||'Diğer';
        byCat[k] = (byCat[k]||0) + (t.amountTRY||0);
      });
      const entries = Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
      const top = entries[0];
      if (!top) return res.json({ ok:true, reply:'Anomali için yeterli veri yok.' });
      const reply = `Olağandışı harcama en çok ${top[0]} kategorisinde görünüyor: ${top[1].toFixed(0)} TL.`;
      return res.json({ ok:true, reply });
    }

    if (/(tasarruf|öneri)/.test(text)) {
      const byCat = {};
      (transactions||[]).filter(t=>t.type==='Gider').forEach(t=>{
        const k = t.category||'Diğer';
        byCat[k] = (byCat[k]||0) + (t.amountTRY||0);
      });
      const entries = Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
      if (!entries.length) return res.json({ ok:true, reply:'Tasarruf önerisi için yeterli veri yok.' });
      const [cat, val] = entries[0];
      const save10 = val * 0.1;
      const reply = `${cat} harcamalarını %10 kısarsan ~${save10.toFixed(0)} TL tasarruf edebilirsin.`;
      return res.json({ ok:true, reply });
    }

    if (/(kur|döviz|usd|eur|çev(ir|rim))/i.test(text)) {
      const m = text.match(/(\d+[\d\.]*\d*(?:,\d{1,2})?)\s*(usd|eur|try)/i);
      if (m) {
        const val = parseFloat(m[1].replace(/\./g,'').replace(',','.'));
        const from = m[2].toUpperCase();
        const to = (currency||'TRY').toUpperCase();
        const rate = (rates && rates[from]) ? (rates[to] / rates[from]) : 1;
        const conv = val * rate;
        const reply = `${val} ${from} ≈ ${conv.toFixed(2)} ${to}`;
        return res.json({ ok:true, reply });
      }
    }

    if (text.includes('en çok nereye') || text.includes('hangi kategori')) {
      const by = {};
      for (const t of transactions) {
        if (t.type !== 'Gider') continue;
        const k = t.category || 'Diğer';
        by[k] = (by[k]||0) + (t.amountTRY||0);
      }
      const top = Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
      if (!top) return res.json({ ok: true, reply: 'Bu dönem için gider bulunamadı.' });
      return res.json({ ok: true, reply: `Bu ay en çok ${top[0]} kategorisine ${top[1].toFixed(0)} TL harcadın.` });
    }

    // OpenAI opsiyonel: OPENAI_API_KEY varsa kullan
    if (process.env.OPENAI_API_KEY) {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      
      // RAG context hazırla
      const context = [];
      if (transactions?.length) {
        const recent = transactions.slice(-10);
        context.push(`Son işlemler: ${recent.map(t => `${t.type} ${t.amountTRY}TL ${t.category} ${t.description}`).join(', ')}`);
      }
      if (budgets?.length) {
        context.push(`Bütçeler: ${budgets.map(b => `${b.name} ${b.limit}TL`).join(', ')}`);
      }
      if (goals?.length) {
        context.push(`Hedefler: ${goals.map(g => `${g.name} ${g.target}TL`).join(', ')}`);
      }
      
      const systemPrompt = `Sen bir finans asistanısın. Kullanıcının finansal verilerini analiz edip yardımcı oluyorsun.
      
Kullanıcı verileri:
${context.join('\n')}

Kurallar:
- Türkçe yanıt ver
- Kısa ve net ol
- Finansal tavsiyelerde dikkatli ol
- İşlem ekleme, bütçe oluşturma gibi eylemler için action döndür
- Kullanıcıya yardımcı olmaya odaklan`;

      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message }
          ],
          temperature: 0.7,
          max_tokens: 500
        })
      });
      const j = await r.json();
      const reply = j.choices?.[0]?.message?.content || 'Yanıt oluşturulamadı.';
      return res.json({ ok: true, reply });
    }

    return res.json({ ok: true, reply: 'Soru anlaşılamadı. Örn: "Bu ay en çok nereye harcadım?" yazabilirsin.' });
  } catch (e) {
    res.json({ ok: true, reply: 'Şu an yardımcı olamıyorum.' });
  }
});

// Mock OAuth endpoints
app.post('/oauth/google', (req, res) => {
  // Gerçekte Google OAuth döngüsü olur; burada demo e-posta dönüyoruz
  res.json({ ok: true, email: 'user@gmail.com' });
});
app.post('/oauth/apple', (req, res) => {
  res.json({ ok: true, email: 'user@icloud.com' });
});

// Telefon OTP endpointleri zaten mevcut: /auth/request-phone-otp ve /auth/verify-phone-otp

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`AI backend listening on http://localhost:${port}`);
});

// ML proxy: FastAPI servis
app.post('/ml/forecast', async (req, res) => {
  try {
    const r = await fetch('http://127.0.0.1:8000/forecast', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(req.body||{}) });
    const j = await r.json();
    res.json(j);
  } catch (e) { res.status(500).json({ ok:false, error:'ml_unavailable' }); }
});

// Basit web arama (DuckDuckGo Instant Answer API)
async function webSearch(query) {
  try {
    const qs = querystring.stringify({ q: query, format: 'json', no_redirect: '1', no_html: '1', skip_disambig: '1' });
    const r = await fetch(`https://api.duckduckgo.com/?${qs}`);
    const j = await r.json();
    const results = [];
    if (j.AbstractText) results.push({ title: j.Heading || 'Özet', snippet: j.AbstractText, url: j.AbstractURL || '' });
    if (Array.isArray(j.RelatedTopics)) {
      for (const t of j.RelatedTopics.slice(0, 5)) {
        if (t.Text) results.push({ title: t.FirstURL || 'Bağlantı', snippet: t.Text, url: t.FirstURL || '' });
        if (Array.isArray(t.Topics)) {
          for (const tt of t.Topics.slice(0, 3)) {
            if (tt.Text) results.push({ title: tt.FirstURL || 'Bağlantı', snippet: tt.Text, url: tt.FirstURL || '' });
          }
        }
      }
    }
    return results.slice(0, 6);
  } catch {
    return [];
  }
}

app.post('/web/search', async (req, res) => {
  const { q } = req.body || {};
  if (!q) return res.status(400).json({ ok: false, error: 'q required' });
  const results = await webSearch(q);
  res.json({ ok: true, results });
});

app.post('/ml/train', async (req, res) => {
  try {
    const r = await fetch('http://127.0.0.1:8000/train', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(req.body||{}) });
    const j = await r.json();
    res.json(j);
  } catch (e) { res.status(500).json({ ok:false, error:'ml_unavailable' }); }
});

app.post('/ml/predict', async (req, res) => {
  try {
    const r = await fetch('http://127.0.0.1:8000/predict', { method:'POST' });
    const j = await r.json();
    res.json(j);
  } catch (e) { res.status(500).json({ ok:false, error:'ml_unavailable' }); }
});

app.post('/ml/forecast_by_category', async (req, res) => {
  try {
    const r = await fetch('http://127.0.0.1:8000/forecast_by_category', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(req.body||{}) });
    const j = await r.json();
    res.json(j);
  } catch (e) { res.status(500).json({ ok:false, error:'ml_unavailable' }); }
});



