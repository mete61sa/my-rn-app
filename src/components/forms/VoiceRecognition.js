import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Alert, Platform, TextInput } from 'react-native';
import { styles } from '../../constants/styles';

// Expo Go uyumlu ses tanıma alternatifi
export default function VoiceRecognition({ 
  onResult, 
  onError, 
  language = 'tr-TR',
  themed,
  isDark = false 
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isAvailable, setIsAvailable] = useState(false);
  const [error, setError] = useState(null);
  const [devText, setDevText] = useState('');

  useEffect(() => {
    // Expo Go'da ses tanıma mevcut değil, chatbot simülasyonu kullan
    if (__DEV__) {
      setIsAvailable(true);
      setError(null);
      return;
    }

    // Standalone uygulamada react-native-voice kullan
    checkVoiceAvailability();
  }, []);

  const checkVoiceAvailability = async () => {
    try {
      const Voice = require('react-native-voice').default || require('react-native-voice');
      if (Voice) {
        const available = await Voice.isAvailable();
        setIsAvailable(available);
        if (!available) {
          setError('Ses tanıma servisi mevcut değil');
        }
      } else {
        setIsAvailable(false);
        setError('Ses tanıma kütüphanesi yüklenemedi');
      }
    } catch (error) {
      setIsAvailable(false);
      setError('Ses tanıma başlatılamadı');
    }
  };

  const startRecording = async () => {
    if (!isAvailable) {
      Alert.alert(
        'Ses Tanıma Mevcut Değil',
        'Bu özellik sadece standalone uygulamada çalışır. Expo Go\'da test edemezsiniz.',
        [{ text: 'Tamam' }]
      );
      return;
    }

    // Expo Go'da chatbot simülasyonu
    if (__DEV__) {
      // Geliştirme modunda rastgele metin yerine kullanıcının girdiği metni aktar
      setIsRecording(true);
      setError(null);
      return;
    }

    try {
      const Voice = require('react-native-voice').default || require('react-native-voice');
      
      // Event listeners
      Voice.onSpeechStart = () => {
        setIsRecording(true);
        setError(null);
      };

      Voice.onSpeechResults = (e) => {
        const result = e.value?.[0];
        if (result) {
          onResult?.(result);
        }
        stopRecording();
      };

      Voice.onSpeechError = (e) => {
        setError(e.error?.message || 'Ses tanıma hatası');
        stopRecording();
        onError?.(e);
      };

      Voice.onSpeechEnd = () => {
        stopRecording();
      };

      // Start recording
      await Voice.start(language);
    } catch (error) {
      setError('Ses kaydı başlatılamadı');
      onError?.(error);
    }
  };

  const stopRecording = async () => {
    try {
      if (__DEV__) {
        setIsRecording(false);
        return;
      }
      
      const Voice = require('react-native-voice').default || require('react-native-voice');
      await Voice.stop();
      setIsRecording(false);
    } catch (error) {
      console.error('Stop recording error:', error);
    }
  };

  // Chatbot simülasyonu - tutar içeren akıllı yanıtlar
  const generateChatbotResponse = () => {
    const responses = [
      'Dün markete 250 TL harcadım',
      'Bu ay özet ver',
      'En çok nereye harcadım',
      'Toplam ne kadar harcadım',
      '5000 TL limitli yemek bütçesi ekle',
      'Migros\'tan 180 TL alışveriş yaptım',
      'Benzin istasyonunda 320 TL ödedim',
      'Restoranda 450 TL hesap ödedim',
      'Online alışverişte 1200 TL harcadım',
      'Eczaneden 85 TL ilaç aldım',
      'Kafede 45 TL kahve içtim',
      'Sinemada 120 TL bilet aldım',
      'Spor salonu üyeliği 800 TL',
      'Elektrik faturası 350 TL',
      'Su faturası 120 TL',
      'İnternet faturası 180 TL',
      'Telefon faturası 250 TL',
      'Kira ödemesi 5000 TL',
      'Maaşım 15000 TL yattı',
      'Freelance işten 3000 TL kazandım'
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <View style={{ alignItems: 'center' }}>
      <TouchableOpacity
        onPress={toggleRecording}
        disabled={!isAvailable}
        style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: isRecording 
            ? (isDark ? 'rgba(255,0,0,0.9)' : '#ff3b30')
            : (isAvailable ? (themed?.primary || '#4cdf20') : '#ccc'),
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 6,
          borderWidth: 2,
          borderColor: isDark ? '#333' : '#fff'
        }}
      >
        <Text style={{ fontSize: 32 }}>
          {isRecording ? '⏹️' : (isAvailable ? '🎤' : '🔇')}
        </Text>
      </TouchableOpacity>

      <Text style={{
        color: themed?.textPrimary || (isDark ? '#fff' : '#333'),
        fontSize: 14,
        fontWeight: '600',
        marginTop: 8,
        textAlign: 'center'
      }}>
        {isRecording ? 'Dinliyorum...' : (isAvailable ? (__DEV__ ? 'Chatbot' : 'Konuş') : 'Mevcut Değil')}
      </Text>

      {error && (
        <Text style={{
          color: '#ff6b6b',
          fontSize: 12,
          marginTop: 4,
          textAlign: 'center',
          maxWidth: 200
        }}>
          {error}
        </Text>
      )}

      {__DEV__ && isAvailable && (
        <Text style={{
          color: themed?.textSecondary || (isDark ? '#b0b0b0' : '#666'),
          fontSize: 10,
          marginTop: 4,
          textAlign: 'center',
          maxWidth: 200
        }}>
          Geliştirme modu - akıllı yanıtlar
        </Text>
      )}
      
      {/* Geliştirme modu: metni elle gir ve birebir sohbete aktar */}
      {__DEV__ && isRecording && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <TextInput
            value={devText}
            onChangeText={setDevText}
            placeholder="Söyleyeceğiniz metni yazın"
            placeholderTextColor={themed?.textSecondary || '#888'}
            style={{
              minWidth: 180,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: themed?.border || '#ccc',
              color: themed?.textPrimary || (isDark ? '#fff' : '#000'),
              backgroundColor: isDark ? '#2b2b2b' : '#fff'
            }}
          />
          <TouchableOpacity
            onPress={() => {
              const text = (devText || '').trim();
              if (!text) return;
              onResult?.(text);
              setDevText('');
              setIsRecording(false);
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8,
              backgroundColor: themed?.primary || '#4cdf20',
              borderWidth: 1,
              borderColor: themed?.border || '#ccc'
            }}
          >
            <Text style={{ color: '#000', fontWeight: '600' }}>Gönder</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {!isAvailable && (
        <Text style={{
          color: themed?.textSecondary || (isDark ? '#b0b0b0' : '#666'),
          fontSize: 10,
          marginTop: 4,
          textAlign: 'center',
          maxWidth: 200
        }}>
          Standalone uygulamada deneyin
        </Text>
      )}
    </View>
  );
}

