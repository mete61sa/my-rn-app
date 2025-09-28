import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, PermissionsAndroid, Platform, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { styles } from '../../constants/styles';
import { buildInsights, parseExpenseFreeText } from '../../utils/analytics/ai';
import { API_BASE } from '../../utils/config';
import { formatAmount, convertFromTRY } from '../../utils/helpers';
import { useLanguage } from '../../context/AppContext';
import VoiceRecognition from '../../components/forms/VoiceRecognition';

export default function ChatbotScreen({ themed, isDark, transactions, currency, rates, onAddTx, onAddBudget, onAddCategory }) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Merhaba! Ben finans asistanınızım. Size nasıl yardımcı olabilirim?\n\n• İşlem ekleyebilirim: "Dün markete 250 TL harcadım"\n• Bütçe oluşturabilirim: "5000 TL limitli yemek bütçesi ekle"\n• Rapor verebilirim: "Bu ay özet ver"\n• Hatırlatma ayarlayabilirim: "5 dakika sonra bankaya git hatırlat"\n• Fiş fotoğrafı işleyebilirim: 📷 butonuna basın\n• Sesli komut kullanabilirsiniz: 🎤 (Standalone uygulamada)', ts: Date.now() }
  ]);
  const [typing, setTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sttAvailable, setSttAvailable] = useState(false);
  const [ttsAvailable, setTtsAvailable] = useState(false);
  const VoiceRef = useRef(null);
  const SpeechRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const [vadEnabled] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    // STT: react-native-voice (opsiyonel)
    (async () => {
      try {
        // Expo Go'da react-native-voice çalışmaz, alternatif çözüm kullan
        if (__DEV__) {
          console.log('Development mode: Voice recognition disabled');
          setSttAvailable(false);
          return;
        }

        const Voice = require('react-native-voice').default || require('react-native-voice');
        if (!mounted || !Voice) {
          setSttAvailable(false);
          return;
        }
        
        VoiceRef.current = Voice;
        
        // Dinleyiciler
        const handlePartial = (text) => {
          if (!text) return;
          setQuery(text);
          if (vadEnabled) {
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = setTimeout(async () => {
              try {
                if (recording && VoiceRef.current) {
                  await VoiceRef.current.stop();
                }
              } catch {}
            }, 1200);
          }
        };

        Voice.onSpeechResults = (e) => {
          const text = e?.value?.[0] || '';
          handlePartial(text);
        };
        Voice.onSpeechPartialResults = (e) => {
          const text = e?.value?.[0] || '';
          handlePartial(text);
        };
        Voice.onSpeechStart = () => setRecording(true);
        Voice.onSpeechEnd = async () => {
          setRecording(false);
          if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
        };
        Voice.onSpeechError = (e) => {
          setRecording(false);
          const msg = e?.error?.message || 'Ses tanıma hatası';
          setMessages((prev) => [...prev, { role: 'assistant', text: `Hata: ${msg}` }]);
        };
        
        try {
          const avail = await (Voice.isAvailable?.() || Promise.resolve(true));
          setSttAvailable(!!avail);
          if (!avail) {
            setMessages((prev) => [...prev, { role: 'assistant', text: 'Ses tanıma servisi mevcut değil' }]);
          }
        } catch {
          setSttAvailable(true);
        }
      } catch (e) {
        console.log('Voice recognition not available:', e.message);
        setSttAvailable(false);
      }
    })();

    // TTS: expo-speech (opsiyonel)
    (async () => {
      try {
        const Speech = await import('expo-speech');
        if (!mounted || !Speech) return;
        SpeechRef.current = Speech;
        setTtsAvailable(true);
      } catch (e) {
        setTtsAvailable(false);
      }
    })();

    // Bildirimler: expo-notifications (Expo Go uyumluluğu için devre dışı)
    // Not: Expo Go'da push notification desteği kaldırıldığı için devre dışı bırakıldı
    setNotificationsEnabled(false);

    return () => {
      mounted = false;
      try {
        if (VoiceRef.current) {
          VoiceRef.current.destroy().catch(()=>{});
          VoiceRef.current.removeAllListeners?.();
        }
      } catch {}
    };
  }, []);

  const answer = async (q) => {
    const text = (q || '').toLowerCase();
    
    // Intent: en çok nereye harcadım
    if (text.includes('en çok nereye') || text.includes('hangi kategori') || text.includes('nereye harcadım')) {
      const by = transactions.reduce((acc, t) => {
        if (t.type !== 'Gider') return acc;
        const k = t.category || 'Diğer';
        acc[k] = (acc[k]||0) + (t.amountTRY||0);
        return acc;
      }, {});
      const top = Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
      if (!top) return 'Bu dönem için gider bulunamadı.';
      return `Bu ay en çok ${top[0]} kategorisine ${formatAmount(convertFromTRY(top[1], currency, rates), currency)} harcadın.`;
    }
    
    // Intent: içgörüleri söyle
    if (text.includes('özet') || text.includes('içgörü') || text.includes('trend') || text.includes('analiz')) {
      const ins = buildInsights(transactions||[]);
      const all = ins.highlights.concat(ins.suggestions);
      return all.length ? all.join(' ') : 'Yeterli veri yok.';
    }
    
    // Intent: doğal dilden işlem ekle
    const parsed = parseExpenseFreeText(q);
    if (parsed && parsed.amountTRY) {
      onAddTx && onAddTx({
        type: parsed.type,
        amountTRY: parsed.amountTRY,
        description: parsed.description,
        category: parsed.category,
        date: parsed.date,
      });
      return `✅ İşlem eklendi: ${parsed.description} • ${parsed.category} • ${formatAmount(convertFromTRY(parsed.amountTRY, currency, rates), currency)} • ${parsed.date}`;
    }
    
    // Intent: bütçe ekle
    if (text.includes('bütçe') && text.includes('ekle')) {
      const budgetMatch = q.match(/(\d+)\s*tl?\s*limitli?\s*(\w+)\s*bütçe/i);
      if (budgetMatch) {
        const amount = parseInt(budgetMatch[1]);
        const category = budgetMatch[2];
        onAddBudget && onAddBudget({
          name: `${category} Bütçesi`,
          limit: amount,
          category: category
        });
        return `✅ Bütçe eklendi: ${category} - ${formatAmount(convertFromTRY(amount, currency, rates), currency)} limit`;
      }
    }
    
    // Intent: toplam harcama
    if (text.includes('toplam') || text.includes('ne kadar harcadım')) {
      const total = transactions
        .filter(t => t.type === 'Gider')
        .reduce((sum, t) => sum + (t.amountTRY || 0), 0);
      return `Bu ay toplam ${formatAmount(convertFromTRY(total, currency, rates), currency)} harcadın.`;
    }
    
    // Intent: kategoriler
    if (text.includes('kategori') || text.includes('kategoriler')) {
      const categories = [...new Set(transactions.map(t => t.category).filter(Boolean))];
      return `Kullanılan kategoriler: ${categories.join(', ')}`;
    }
    
    // Backend AI (opsiyonel)
    try {
      const res = await fetch(`${API_BASE}/chat`, { 
        method:'POST', 
        headers:{'Content-Type':'application/json'}, 
        body: JSON.stringify({ message: q, transactions }) 
      });
      const j = await res.json();
      if (j.ok && j.reply) return j.reply;
    } catch (error) {
      console.log('Backend AI not available, using local AI');
    }
    
    return 'Bunu tam anlayamadım. Örn: "Bu ay en çok nereye para harcadım?" veya "Dün markete 250 TL" yazabilirsin.';
  };

  const formatTime = (ms) => {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  };

  const send = async (customQuery = null) => {
    const messageToSend = customQuery || query;
    if (!messageToSend.trim()) return;
    
    const userMsg = { role: 'user', text: messageToSend, ts: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);
    
    // Kısa gecikme ile typing efekti
    setTimeout(async () => {
      let reply = await answer(messageToSend);
      
      const botMsg = { role: 'assistant', text: reply, ts: Date.now() };
      setMessages((prev) => [...prev, botMsg]);
      setTyping(false);
      
      // TTS (opsiyonel)
      try {
        if (ttsAvailable && SpeechRef.current?.speak) {
          SpeechRef.current.speak(reply, { language: language === 'tr' ? 'tr-TR' : 'en-US' });
        }
      } catch (error) {
        console.log('TTS error:', error);
      }
      
      setQuery('');
    }, 500);
  };

  const toggleRecord = async () => {
    if (!sttAvailable || !VoiceRef.current) {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Ses tanıma özelliği mevcut değil. Expo Go\'da çalışmaz, standalone uygulamada deneyin.' }]);
      return;
    }
    
    try {
      // Android: RECORD_AUDIO iznini iste
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          setMessages((prev) => [...prev, { role: 'assistant', text: 'Mikrofon izni gerekli' }]);
          return;
        }
        // Bazı cihazlarda Google Speech Service yoksa uyar
        try {
          const services = await (VoiceRef.current.getSpeechRecognitionServices?.() || Promise.resolve([]));
          if (Array.isArray(services) && services.length === 0) {
            setMessages((prev) => [...prev, { role: 'assistant', text: 'Google Speech Service mevcut değil' }]);
          }
        } catch {}
      }
      
      if (!recording) {
        setRecording(true);
        await VoiceRef.current.start(language === 'tr' ? 'tr-TR' : 'en-US');
        setMessages((prev) => [...prev, { role: 'assistant', text: '🎤 Dinliyorum... Konuşun' }]);
      } else {
        await VoiceRef.current.stop();
        setRecording(false);
        setMessages((prev) => [...prev, { role: 'assistant', text: '⏹️ Kayıt durduruldu' }]);
      }
    } catch (e) {
      setRecording(false);
      setMessages((prev) => [...prev, { role: 'assistant', text: `Ses kayıt hatası: ${e.message}` }]);
    }
  };


  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) {
        setUploading(true);
        const asset = result.assets[0];
        const formData = new FormData();
        formData.append('image', {
          uri: asset.uri,
          type: 'image/jpeg',
          name: 'receipt.jpg',
        });
        try {
          const res = await fetch(`${API_BASE}/ocr/receipt`, {
            method: 'POST',
            body: formData,
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          const j = await res.json();
          if (j.ok && j.transaction) {
            onAddTx && onAddTx(j.transaction);
            setMessages((prev) => [...prev, { role: 'assistant', text: `Fiş işlendi: ${j.transaction.description} • ${j.transaction.category} • ${j.transaction.amountTRY} TL`, ts: Date.now() }]);
          } else {
            setMessages((prev) => [...prev, { role: 'assistant', text: 'Fiş okunamadı. Lütfen daha net bir fotoğraf çekin.', ts: Date.now() }]);
          }
        } catch (e) {
          setMessages((prev) => [...prev, { role: 'assistant', text: 'Fiş işleme hatası.', ts: Date.now() }]);
        }
        setUploading(false);
      }
    } catch (e) {
      setUploading(false);
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/csv'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.[0]) {
        setUploading(true);
        const asset = result.assets[0];
        const formData = new FormData();
        formData.append('file', {
          uri: asset.uri,
          type: asset.mimeType,
          name: asset.name,
        });
        try {
          const res = await fetch(`${API_BASE}/import/bulk`, {
            method: 'POST',
            body: formData,
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          const j = await res.json();
          if (j.ok && j.transactions?.length) {
            j.transactions.forEach((tx) => onAddTx && onAddTx(tx));
            setMessages((prev) => [...prev, { role: 'assistant', text: `${j.transactions.length} işlem içe aktarıldı.`, ts: Date.now() }]);
          } else {
            setMessages((prev) => [...prev, { role: 'assistant', text: 'Dosya işlenemedi.', ts: Date.now() }]);
          }
        } catch (e) {
          setMessages((prev) => [...prev, { role: 'assistant', text: 'Dosya işleme hatası.', ts: Date.now() }]);
        }
        setUploading(false);
      }
    } catch (e) {
      setUploading(false);
    }
  };

  const scheduleReminder = async (message, delayMinutes = 1) => {
    // Expo Go'da bildirim desteği yok - sadece mesaj göster
    setMessages((prev) => [...prev, { role: 'assistant', text: `Hatırlatma kaydedildi: "${message}" (${delayMinutes} dakika sonra)`, ts: Date.now() }]);
  };

  const schedulePaymentReminder = async (amount, description, days = 1) => {
    // Expo Go'da bildirim desteği yok - sadece mesaj göster
    setMessages((prev) => [...prev, { role: 'assistant', text: `Ödeme hatırlatması kaydedildi: ${description} - ${amount} TL (${days} gün sonra)`, ts: Date.now() }]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: themed.background }}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>💬 AI Finans Asistanı</Text>
          <View style={{ gap: 8 }}>
            {messages.map((m, i) => (
              <View key={i} style={{
                alignSelf: m.role==='user' ? 'flex-end' : 'flex-start'
              }}>
                <View style={{
                  maxWidth: '85%',
                  padding: 12,
                  borderRadius: 16,
                  backgroundColor: m.role==='assistant' ? (isDark? '#2b2b2b':'#e9fbe6') : (isDark? '#3a3a3a':'#dff1ff'),
                  borderWidth: 1,
                  borderColor: themed.border,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2
                }}>
                  <Text style={{ color: themed.textPrimary, lineHeight: 20 }}>{m.text}</Text>
                  {!!m.ts && (
                    <Text style={{ color: themed.textSecondary, fontSize: 10, marginTop: 6, textAlign: 'right' }}>{formatTime(m.ts)}</Text>
                  )}
                </View>
              </View>
            ))}
            {typing && (
              <View style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, backgroundColor: isDark? '#2b2b2b':'#e9fbe6', borderRadius: 16, borderWidth: 1, borderColor: themed.border }}>
                <Text style={{ color: themed.textSecondary }}>🤖 Yazıyor...</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
      {!sttAvailable && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 168, padding: 10, backgroundColor: isDark ? '#2a2a2a' : '#f5f5f5', borderRadius: 8, borderWidth: 1, borderColor: themed.border }}>
          <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
            {t('networkError')}
          </Text>
        </View>
      )}
      <View style={{ padding: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            style={[styles.input, { color: themed.textPrimary, flex: 1, borderRadius: 20, paddingHorizontal: 16 }]}
            value={query}
            onChangeText={setQuery}
            placeholder="Mesajınızı yazın..."
            placeholderTextColor={themed.textSecondary}
            multiline
            maxLength={500}
          />
          <TouchableOpacity onPress={send} style={[styles.primaryBtn, { backgroundColor: themed.primary, borderRadius: 20, paddingHorizontal: 16 }]}> 
            <Text style={styles.primaryBtnText}>Gönder</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          <TouchableOpacity
            onPress={() => setQuery('Dün markete 250 TL harcadım')}
            style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: isDark ? '#333' : '#f0f0f0', borderRadius: 16 }}
          >
            <Text style={{ color: themed.textSecondary, fontSize: 11 }}>💳 İşlem Ekle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setQuery('Bu ay özet ver')}
            style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: isDark ? '#333' : '#f0f0f0', borderRadius: 16 }}
          >
            <Text style={{ color: themed.textSecondary, fontSize: 11 }}>📊 Özet</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setQuery('En çok nereye harcadım')}
            style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: isDark ? '#333' : '#f0f0f0', borderRadius: 16 }}
          >
            <Text style={{ color: themed.textSecondary, fontSize: 11 }}>🔍 Analiz</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setQuery('Toplam ne kadar harcadım')}
            style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: isDark ? '#333' : '#f0f0f0', borderRadius: 16 }}
          >
            <Text style={{ color: themed.textSecondary, fontSize: 11 }}>💰 Toplam</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Ses Tanıma Bileşeni */}
      <View style={{
        position: 'absolute',
        right: 16,
        bottom: 100,
        alignItems: 'center'
      }}>
        <VoiceRecognition
          onResult={(text) => {
            // Otomatik olarak mesajı gönder
            send(text);
          }}
          onError={(error) => {
            setMessages((prev) => [...prev, { role: 'assistant', text: `Ses tanıma hatası: ${error.message}` }]);
          }}
          language={language === 'tr' ? 'tr-TR' : 'en-US'}
          themed={themed}
          isDark={isDark}
        />
      </View>


      {/* Upload Controls */}
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 220, flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
        <TouchableOpacity onPress={pickImage} disabled={uploading} style={[styles.primaryBtn, { backgroundColor: uploading ? (isDark ? '#666' : '#ccc') : themed.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 }]}>
          <Text style={[styles.primaryBtnText, { color: uploading ? (isDark ? '#999' : '#666') : '#fff', fontSize: 12 }]}>📷 Fiş</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={pickDocument} disabled={uploading} style={[styles.primaryBtn, { backgroundColor: uploading ? (isDark ? '#666' : '#ccc') : (isDark ? 'rgba(76,223,32,0.3)' : 'rgba(76,223,32,0.2)'), paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 }]}>
          <Text style={[styles.primaryBtnText, { color: uploading ? (isDark ? '#999' : '#666') : themed.textPrimary, fontSize: 12 }]}>📄 İçe Aktar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => scheduleReminder('Bütçe kontrolü yap', 5)} style={[styles.primaryBtn, { backgroundColor: (isDark ? 'rgba(255,193,7,0.3)' : 'rgba(255,193,7,0.2)'), paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 }]}>
          <Text style={[styles.primaryBtnText, { color: themed.textPrimary, fontSize: 12 }]}>🔔 Hatırlat</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}


