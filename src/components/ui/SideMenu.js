// Kenar Menü Bileşeni
// Soldan sağa kaydırma ile açılan menü

import React from 'react';
import { View, Text, TouchableOpacity, Modal, Dimensions } from 'react-native';
import { styles } from '../../constants/styles';
import { useLanguage } from '../../context/AppContext';

const { width } = Dimensions.get('window');

export default function SideMenu({ 
  isVisible, 
  onClose, 
  onNavigate, 
  themed, 
  isDark,
  menuFromRight = false
}) {
  const { t } = useLanguage();

  const menuItems = [
    { key: 'social', label: 'Sosyal', icon: '👥', description: 'Aile bütçesi, grup hedefleri', color: '#FF6B6B' },
    { key: 'family', label: 'Aile', icon: '👨‍👩‍👧‍👦', description: 'Aile bütçesi paylaşımı', color: '#4ECDC4' },
    { key: 'crypto', label: 'Kripto', icon: '₿', description: 'Kripto para takibi, portföy yönetimi', color: '#FFD93D' },
    { key: 'realestate', label: 'Emlak', icon: '🏠', description: 'Gayrimenkul takibi, kira yönetimi', color: '#6BCF7F' },
    { key: 'insurance', label: 'Sigorta', icon: '🛡️', description: 'Poliçe yönetimi, hasar takibi', color: '#4D96FF' },
    { key: 'security', label: 'Güvenlik', icon: '🔒', description: 'Biyometrik giriş, 2FA, yedekleme', color: '#9B59B6' },
    { key: 'integrations', label: 'Genel', icon: '⚙️', description: 'Genel ayarlar ve bağlantılar', color: '#FF8C42' },
  ];

  const handleItemPress = (key) => {
    onNavigate(key);
    onClose();
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible={isVisible}
      onRequestClose={onClose}
    >
      <View style={{
        flex: 1,
        flexDirection: menuFromRight ? 'row-reverse' : 'row'
      }}>
        {/* Overlay */}
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)'
          }}
          activeOpacity={1}
          onPress={onClose}
        />
        
        {/* Menu */}
        <View style={{
          width: width * 0.8,
          backgroundColor: themed.surface,
          borderRightWidth: menuFromRight ? 0 : 1,
          borderLeftWidth: menuFromRight ? 1 : 0,
          borderRightColor: themed.border,
          borderLeftColor: themed.border,
          shadowColor: '#000',
          shadowOffset: { 
            width: menuFromRight ? -2 : 2, 
            height: 0 
          },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8
        }}>
          {/* Header */}
          <View style={{
            padding: 20,
            borderBottomWidth: 1,
            borderBottomColor: themed.border,
            backgroundColor: themed.primary,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Text style={{
              fontSize: 40,
              marginRight: 12,
              textShadowColor: 'rgba(0,0,0,0.3)',
              textShadowOffset: { width: 2, height: 2 },
              textShadowRadius: 4
            }}>
              🚀
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={{
                color: '#000',
                fontSize: 24,
                fontWeight: 'bold',
                textAlign: 'center'
              }}>
                Gelişmiş Özellikler
              </Text>
              <Text style={{
                color: '#000',
                fontSize: 14,
                textAlign: 'center',
                marginTop: 4,
                opacity: 0.8
              }}>
                Ek özellikler ve araçlar
              </Text>
            </View>
          </View>

          {/* Menu Items */}
          <View style={{ padding: 16 }}>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => handleItemPress(item.key)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 16,
                  backgroundColor: themed.background,
                  borderRadius: 12,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: themed.border
                }}
                activeOpacity={0.7}
                delayPressIn={0}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <View style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  backgroundColor: item.color,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 6,
                  elevation: 4
                }}>
                  <Text style={{ 
                    fontSize: 32,
                    textShadowColor: 'rgba(0,0,0,0.3)',
                    textShadowOffset: { width: 1, height: 1 },
                    textShadowRadius: 2
                  }}>
                    {item.icon}
                  </Text>
                </View>
                
                <View style={{ flex: 1 }} pointerEvents="none">
                  <Text style={{
                    color: themed.textPrimary,
                    fontSize: 18,
                    fontWeight: 'bold',
                    marginBottom: 4
                  }}>
                    {item.label}
                  </Text>
                  <Text style={{
                    color: themed.textSecondary,
                    fontSize: 12,
                    lineHeight: 16
                  }}>
                    {item.description}
                  </Text>
                </View>
                
                <View style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: themed.background,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginLeft: 8
                }} pointerEvents="none">
                  <Text style={{
                    color: themed.textSecondary,
                    fontSize: 16,
                    fontWeight: 'bold'
                  }}>
                    →
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Footer */}
          <View style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: 20,
            borderTopWidth: 1,
            borderTopColor: themed.border,
            backgroundColor: themed.surface,
            flexDirection: 'row',
            alignItems: 'center'
          }}>
            <Text style={{
              fontSize: 24,
              marginRight: 8,
              textShadowColor: 'rgba(0,0,0,0.2)',
              textShadowOffset: { width: 1, height: 1 },
              textShadowRadius: 2
            }}>
              💡
            </Text>
            <Text style={{
              color: themed.textSecondary,
              fontSize: 12,
              flex: 1,
              lineHeight: 16
            }}>
              Bu özellikler gelişmiş kullanıcılar için tasarlanmıştır. 
              Daha fazla bilgi için ayarlar bölümünü ziyaret edin.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}