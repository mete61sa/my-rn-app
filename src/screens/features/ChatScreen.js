import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { styles, chatStyles } from '../../constants/styles';
import AiService from '../../services/AiService';
import { parseExpenseFreeText } from '../../utils/analytics/ai';

const { width } = Dimensions.get('window');

export default function ChatScreen({ 
  themed, 
  isDark, 
  transactions = [], 
  budgets = [], 
  goals = [], 
  currency = 'TRY',
  rates = {},
  onAddTransaction,
  onAddBudget,
  onAddCategory
}) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      type: 'ai',
      content: 'Merhaba! Ben finansal asistanınızım. Size nasıl yardımcı olabilirim?',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef(null);

  // Mesaj gönderme
  const sendMessage = async (textParam) => {
    const text = (textParam ?? inputText).trim();
    if (!text || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Kullanıcı metninden otomatik işlem çıkar ve ekle
      try {
        const parsed = parseExpenseFreeText(text);
        if (parsed && parsed.amountTRY != null && parsed.type) {
          const tx = {
            type: parsed.type,
            amountTRY: parsed.amountTRY,
            description: parsed.description,
            category: parsed.category,
            date: parsed.date
          };
          if (typeof onAddTransaction === 'function') {
            onAddTransaction(tx);
            addSystemMessage(`İşlem eklendi: ${tx.description} • ${tx.category} • ${tx.amountTRY} TL • ${tx.date}`);
          }
        }
      } catch {}

      // AI servisinden yanıt al
      const response = await AiService.getChatResponse(
        text,
        {
          transactions,
          budgets,
          goals,
          currency,
          rates
        }
      );

      const aiMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: response.reply || 'Üzgünüm, yanıt veremiyorum.',
        timestamp: new Date(),
        action: response.action,
        payload: response.payload
      };

      setMessages(prev => [...prev, aiMessage]);

      // Eğer AI bir eylem öneriyorsa, kullanıcıya sor
      if (response.action && response.payload) {
        handleAIAction(response.action, response.payload);
      }

    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // AI eylemlerini işle
  const handleAIAction = (action, payload) => {
    switch (action) {
      case 'add_transaction':
        Alert.alert(
          'İşlem Ekle',
          `Bu işlemi eklemek istiyor musunuz?\n\nTutar: ${payload.amount} ${currency}\nKategori: ${payload.category}\nAçıklama: ${payload.description}`,
          [
            { text: 'İptal', style: 'cancel' },
            { 
              text: 'Ekle', 
              onPress: () => {
                onAddTransaction(payload);
                addSystemMessage('İşlem başarıyla eklendi!');
              }
            }
          ]
        );
        break;
      case 'add_budget':
        Alert.alert(
          'Bütçe Ekle',
          `Bu bütçeyi oluşturmak istiyor musunuz?\n\nİsim: ${payload.name}\nLimit: ${payload.limit} ${currency}`,
          [
            { text: 'İptal', style: 'cancel' },
            { 
              text: 'Oluştur', 
              onPress: () => {
                onAddBudget(payload);
                addSystemMessage('Bütçe başarıyla oluşturuldu!');
              }
            }
          ]
        );
        break;
      case 'add_category':
        Alert.alert(
          'Kategori Ekle',
          `Bu kategoriyi eklemek istiyor musunuz?\n\nİsim: ${payload.name}`,
          [
            { text: 'İptal', style: 'cancel' },
            { 
              text: 'Ekle', 
              onPress: () => {
                onAddCategory(payload.name);
                addSystemMessage('Kategori başarıyla eklendi!');
              }
            }
          ]
        );
        break;
    }
  };

  // Sistem mesajı ekle
  const addSystemMessage = (content) => {
    const systemMessage = {
      id: Date.now().toString(),
      type: 'system',
      content,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, systemMessage]);
  };

  // Mesaj render etme
  const renderMessage = (message) => {
    const isUser = message.type === 'user';
    const isSystem = message.type === 'system';
    
    return (
      <View
        key={message.id}
        style={[
          chatStyles.messageContainer,
          {
            alignSelf: isUser ? 'flex-end' : 'flex-start',
            backgroundColor: isUser 
              ? themed.primary 
              : isSystem 
                ? themed.surface 
                : themed.background,
            borderColor: themed.border,
            borderWidth: 1,
            maxWidth: width * 0.8
          }
        ]}
      >
        <Text
          style={[
            chatStyles.messageText,
            {
              color: isUser 
                ? '#ffffff' 
                : isSystem 
                  ? themed.textSecondary 
                  : themed.textPrimary
            }
          ]}
        >
          {message.content}
        </Text>
        <Text
          style={[
            chatStyles.messageTime,
            {
              color: isUser 
                ? 'rgba(255,255,255,0.7)' 
                : themed.textSecondary
            }
          ]}
        >
          {message.timestamp.toLocaleTimeString('tr-TR', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
    );
  };

  // Hızlı komutlar
  const quickCommands = [
    { text: 'Bu ay ne kadar harcadım?', icon: '📊' },
    { text: 'Bütçe önerisi ver', icon: '💰' },
    { text: 'Tasarruf önerileri', icon: '💡' },
    { text: 'Yatırım önerileri', icon: '📈' },
    { text: 'Borç yönetimi', icon: '💳' },
    { text: 'Market alışverişi 150 TL ekle', icon: '➕' }
  ];

  // Scroll'u en alta taşı
  useEffect(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1, backgroundColor: themed.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Mesajlar */}
      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1, padding: 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="on-drag"
      >
        {messages.map(renderMessage)}
        
        {isLoading && (
          <View style={[chatStyles.messageContainer, { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center' }]}>
            <ActivityIndicator size="small" color={themed.primary} />
            <Text style={[chatStyles.messageText, { color: themed.textSecondary, marginLeft: 8 }]}>
              Düşünüyor...
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Hızlı komutlar */}
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {quickCommands.map((command, index) => (
            <TouchableOpacity
              key={index}
              style={[
                chatStyles.quickCommand,
                {
                  backgroundColor: themed.surface,
                  borderColor: themed.border
                }
              ]}
              onPress={() => sendMessage(command.text)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              delayPressIn={0}
              pressRetentionOffset={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={{ fontSize: 16, marginRight: 4 }}>{command.icon}</Text>
              <Text style={[chatStyles.quickCommandText, { color: themed.textPrimary }]}>
                {command.text}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Mesaj girişi */}
      <View
        style={[
          chatStyles.chatInputContainer,
          {
            backgroundColor: themed.surface,
            borderTopColor: themed.border
          }
        ]}
      >
        <TextInput
          style={[
            chatStyles.chatInput,
            {
              backgroundColor: themed.background,
              color: themed.textPrimary,
              borderColor: themed.border
            }
          ]}
          placeholder="Mesajınızı yazın..."
          placeholderTextColor={themed.textSecondary}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
          editable={!isLoading}
          onSubmitEditing={() => sendMessage()}
          blurOnSubmit={false}
        />
        <TouchableOpacity
          style={[
            chatStyles.sendButton,
            {
              backgroundColor: inputText.trim() ? themed.primary : themed.border,
              opacity: inputText.trim() && !isLoading ? 1 : 0.5
            }
          ]}
          onPress={() => sendMessage()}
          disabled={!inputText.trim() || isLoading}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          delayPressIn={0}
          pressRetentionOffset={{ top: 16, bottom: 16, left: 16, right: 16 }}
        >
          <Text style={chatStyles.sendButtonText}>📤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
