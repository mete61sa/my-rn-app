// Sosyal ve Paylaşım Ekranı
// Aile bütçesi paylaşımı, grup hedefleri, finansal danışmanlık, topluluk önerileri, arkadaşlarla karşılaştırma

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert, Modal, TextInput } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/AppContext';
import { styles } from '../../constants/styles';
import { formatAmount } from '../../utils/helpers';
import socialSharing from '../../utils/automation/SocialSharing';

export default function SocialScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const { 
    transactions, 
    budgets, 
    accounts, 
    categories,
    currency,
    rates
  } = useApp();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Sosyal veriler
  const [familyBudgets, setFamilyBudgets] = useState([]);
  const [groupGoals, setGroupGoals] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [communityPosts, setCommunityPosts] = useState([]);
  const [friends, setFriends] = useState([]);
  const [socialStats, setSocialStats] = useState({});
  
  // Modal state'leri
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [showGroupGoalModal, setShowGroupGoalModal] = useState(false);
  const [showConsultationModal, setShowConsultationModal] = useState(false);
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [showFriendModal, setShowFriendModal] = useState(false);
  
  // Form state'leri
  const [newFamilyBudget, setNewFamilyBudget] = useState({
    name: '',
    description: '',
    totalBudget: '',
    sharedCategories: []
  });
  
  const [newGroupGoal, setNewGroupGoal] = useState({
    name: '',
    description: '',
    targetAmount: '',
    deadline: '',
    participants: []
  });

  // Mock data
  useEffect(() => {
    const loadSocialData = async () => {
      setIsLoading(true);
      
      // Mock sosyal veriler
      setFamilyBudgets([
        {
          id: 1,
          name: 'Aile Bütçesi',
          description: 'Ev giderleri ve eğitim',
          totalBudget: 15000,
          sharedCategories: ['Ev', 'Eğitim', 'Sağlık'],
          members: ['Anne', 'Baba', 'Çocuk'],
          currentSpent: 8500,
          currency: 'TRY'
        }
      ]);
      
      setGroupGoals([
        {
          id: 1,
          name: 'Tatil Hedefi',
          description: 'Yaz tatili için birikim',
          targetAmount: 25000,
          deadline: '2024-06-01',
          participants: ['Aile', 'Arkadaşlar'],
          currentAmount: 12000,
          currency: 'TRY'
        }
      ]);
      
      setConsultants([
        {
          id: 1,
          name: 'Ahmet Yılmaz',
          specialty: 'Yatırım Danışmanlığı',
          rating: 4.8,
          experience: '10+ yıl',
          price: 500,
          currency: 'TRY'
        }
      ]);
      
      setCommunityPosts([
        {
          id: 1,
          user: 'FinansUzmanı',
          content: 'Bütçe planlaması için 5 altın kural',
          likes: 45,
          comments: 12,
          timestamp: '2 saat önce'
        },
        {
          id: 2,
          user: 'TasarrufKralı',
          content: 'Aylık %20 tasarruf hedefi nasıl tutturulur?',
          likes: 32,
          comments: 8,
          timestamp: '5 saat önce'
        }
      ]);
      
      setFriends([
        {
          id: 1,
          name: 'Mehmet',
          monthlyIncome: 12000,
          monthlyExpense: 8000,
          savingsRate: 33,
          currency: 'TRY'
        }
      ]);
      
      setSocialStats({
        totalConnections: 15,
        sharedBudgets: 3,
        groupGoals: 2,
        communityPosts: 8,
        consultations: 1
      });
      
      setIsLoading(false);
    };
    
    loadSocialData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    // Refresh logic here
    setRefreshing(false);
  };

  const renderOverview = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📊 Sosyal İstatistikler
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Toplam Bağlantı</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
              {socialStats.totalConnections}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Paylaşılan Bütçeler</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
              {socialStats.sharedBudgets}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Grup Hedefleri</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
              {socialStats.groupGoals}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Topluluk Paylaşımları</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
              {socialStats.communityPosts}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>Danışmanlık Seansları</Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
              {socialStats.consultations}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📱 Sosyal Medya Otomasyonu
        </Text>
        
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 8 }}
        >
          <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 8, minWidth: 800 }}>
            <TouchableOpacity
              style={{
                width: 120,
                height: 100,
                backgroundColor: themed.background,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ fontSize: 24, marginBottom: 8 }}>📸</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 12, textAlign: 'center' }]}>
                Instagram
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10, textAlign: 'center' }]}>
                Harcama paylaşımları
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                width: 120,
                height: 100,
                backgroundColor: themed.background,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ fontSize: 24, marginBottom: 8 }}>🐦</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 12, textAlign: 'center' }]}>
                Twitter
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10, textAlign: 'center' }]}>
                Finansal ipuçları
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                width: 120,
                height: 100,
                backgroundColor: themed.background,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ fontSize: 24, marginBottom: 8 }}>💼</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 12, textAlign: 'center' }]}>
                LinkedIn
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10, textAlign: 'center' }]}>
                Profesyonel paylaşımlar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                width: 120,
                height: 100,
                backgroundColor: themed.background,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ fontSize: 24, marginBottom: 8 }}>👥</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 12, textAlign: 'center' }]}>
                Facebook
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10, textAlign: 'center' }]}>
                Aile grupları
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                width: 120,
                height: 100,
                backgroundColor: themed.background,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ fontSize: 24, marginBottom: 8 }}>📺</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 12, textAlign: 'center' }]}>
                YouTube
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10, textAlign: 'center' }]}>
                Eğitim videoları
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                width: 120,
                height: 100,
                backgroundColor: themed.background,
                borderRadius: 12,
                padding: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ fontSize: 24, marginBottom: 8 }}>🎵</Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontSize: 12, textAlign: 'center' }]}>
                TikTok
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10, textAlign: 'center' }]}>
                Kısa videolar
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
        
      <View style={{ gap: 12 }}>
        <TouchableOpacity
          onPress={() => setShowFamilyModal(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
            backgroundColor: themed.background,
            borderRadius: 8
          }}
        >
          <Text style={{ fontSize: 20, marginRight: 12 }}>👨‍👩‍👧‍👦</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              Aile Bütçesi Paylaşımı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Aile üyeleriyle bütçe paylaşın
            </Text>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => setShowGroupGoalModal(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
            backgroundColor: themed.background,
            borderRadius: 8
          }}
        >
          <Text style={{ fontSize: 20, marginRight: 12 }}>🎯</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              Grup Hedefleri
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Ortak hedefler belirleyin
            </Text>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => setShowConsultationModal(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
            backgroundColor: themed.background,
            borderRadius: 8
          }}
        >
          <Text style={{ fontSize: 20, marginRight: 12 }}>💼</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              Danışmanlık Al
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Finansal danışmanlık hizmeti
            </Text>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => setShowCommunityModal(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
            backgroundColor: themed.background,
            borderRadius: 8
          }}
        >
          <Text style={{ fontSize: 20, marginRight: 12 }}>🌐</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary }]}>
              Toplulukta Paylaş
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Deneyimlerinizi paylaşın
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
          📱 Son Aktiviteler
        </Text>
        
        <View style={{ gap: 8 }}>
          {communityPosts.slice(0, 3).map((post) => (
            <View key={post.id} style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 12,
              backgroundColor: themed.background,
              borderRadius: 8
            }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                  {post.user}
                </Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                  {post.content}
                </Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10 }]}>
                  {post.timestamp}
                </Text>
              </View>
              
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, marginRight: 4 }}>👍</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    {post.likes}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, marginRight: 4 }}>💬</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    {post.comments}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, marginRight: 4 }}>📤</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    Paylaş
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  const renderFamilyBudgets = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
            👨‍👩‍👧‍👦 Aile Bütçeleri
          </Text>
          <TouchableOpacity
            onPress={() => setShowFamilyModal(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 6
            }}
          >
            <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>
        
        {familyBudgets.map((budget) => (
          <View key={budget.id} style={{
            padding: 16,
            backgroundColor: themed.background,
            borderRadius: 8,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: themed.border
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {budget.name}
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                {budget.members.length} üye
              </Text>
            </View>
            
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 8 }]}>
              {budget.description}
            </Text>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Toplam Bütçe
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(budget.totalBudget, budget.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Harcanan
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(budget.currentSpent, budget.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Kalan
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(budget.totalBudget - budget.currentSpent, budget.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              {budget.sharedCategories.map((category, index) => (
                <View key={index} style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  backgroundColor: themed.primary,
                  borderRadius: 4
                }}>
                  <Text style={{ color: '#000', fontSize: 10, fontWeight: 'bold' }}>
                    {category}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const renderGroupGoals = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
            🎯 Grup Hedefleri
          </Text>
          <TouchableOpacity
            onPress={() => setShowGroupGoalModal(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 6
            }}
          >
            <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>
        
        {groupGoals.map((goal) => (
          <View key={goal.id} style={{
            padding: 16,
            backgroundColor: themed.background,
            borderRadius: 8,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: themed.border
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {goal.name}
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                {goal.participants.length} katılımcı
              </Text>
            </View>
            
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 8 }]}>
              {goal.description}
            </Text>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Hedef Tutar
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(goal.targetAmount, goal.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Toplanan
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(goal.currentAmount, goal.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Kalan
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(goal.targetAmount - goal.currentAmount, goal.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Bitiş Tarihi
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {goal.deadline}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              {goal.participants.map((participant, index) => (
                <View key={index} style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  backgroundColor: themed.primary,
                  borderRadius: 4
                }}>
                  <Text style={{ color: '#000', fontSize: 10, fontWeight: 'bold' }}>
                    {participant}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const renderConsultation = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
            💼 Finansal Danışmanlık
          </Text>
          <TouchableOpacity
            onPress={() => setShowConsultationModal(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 6
            }}
          >
            <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>+ Randevu</Text>
          </TouchableOpacity>
        </View>
        
        {consultants.map((consultant) => (
          <View key={consultant.id} style={{
            padding: 16,
            backgroundColor: themed.background,
            borderRadius: 8,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: themed.border
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {consultant.name}
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                ⭐ {consultant.rating}
              </Text>
            </View>
            
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 8 }]}>
              {consultant.specialty}
            </Text>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Deneyim
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {consultant.experience}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Ücret
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(consultant.price, consultant.currency)}
              </Text>
            </View>
            
            <TouchableOpacity style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 4,
              alignItems: 'center'
            }}>
              <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>
                Randevu Al
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );

  const renderCommunity = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
            🌐 Topluluk
          </Text>
          <TouchableOpacity
            onPress={() => setShowCommunityModal(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 6
            }}
          >
            <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>+ Paylaş</Text>
          </TouchableOpacity>
        </View>
        
        {communityPosts.map((post) => (
          <View key={post.id} style={{
            padding: 16,
            backgroundColor: themed.background,
            borderRadius: 8,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: themed.border
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {post.user}
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                {post.timestamp}
              </Text>
            </View>
            
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 8 }]}>
              {post.content}
            </Text>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, marginRight: 4 }}>👍</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                  {post.likes}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, marginRight: 4 }}>💬</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                  {post.comments}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, marginRight: 4 }}>📤</Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                  Paylaş
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const renderFriends = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
            👥 Arkadaşlarla Karşılaştırma
          </Text>
          <TouchableOpacity
            onPress={() => setShowFriendModal(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 6
            }}
          >
            <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>
        
        {friends.map((friend) => (
          <View key={friend.id} style={{
            padding: 16,
            backgroundColor: themed.background,
            borderRadius: 8,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: themed.border
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {friend.name}
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Tasarruf Oranı: %{friend.savingsRate}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Aylık Gelir
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(friend.monthlyIncome, friend.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Aylık Gider
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(friend.monthlyExpense, friend.currency)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                Aylık Tasarruf
              </Text>
              <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: 'bold' }]}>
                {formatAmount(friend.monthlyIncome - friend.monthlyExpense, friend.currency)}
              </Text>
            </View>
            
            <TouchableOpacity style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              backgroundColor: themed.primary,
              borderRadius: 4,
              alignItems: 'center'
            }}>
              <Text style={{ color: '#000', fontSize: 12, fontWeight: 'bold' }}>
                Karşılaştır
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );

  const renderModals = () => (
    <>
      <Modal visible={showFamilyModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '90%', backgroundColor: themed.surface, borderRadius: 12, padding: 20 }}>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 16 }]}>
              👨‍👩‍👧‍👦 Yeni Aile Bütçesi
            </Text>
            
            <ScrollView style={{ maxHeight: 400 }}>
              <TextInput
                placeholder="Bütçe Adı"
                placeholderTextColor={themed.textSecondary}
                value={newFamilyBudget.name}
                onChangeText={(text) => setNewFamilyBudget({...newFamilyBudget, name: text})}
                style={[styles.input, { backgroundColor: themed.background, color: themed.textPrimary, borderColor: themed.border }]}
              />
              
              <TextInput
                placeholder="Açıklama"
                placeholderTextColor={themed.textSecondary}
                value={newFamilyBudget.description}
                onChangeText={(text) => setNewFamilyBudget({...newFamilyBudget, description: text})}
                style={[styles.input, { backgroundColor: themed.background, color: themed.textPrimary, borderColor: themed.border }]}
                multiline
              />
              
              <TextInput
                placeholder="Toplam Bütçe"
                placeholderTextColor={themed.textSecondary}
                value={newFamilyBudget.totalBudget}
                onChangeText={(text) => setNewFamilyBudget({...newFamilyBudget, totalBudget: text})}
                style={[styles.input, { backgroundColor: themed.background, color: themed.textPrimary, borderColor: themed.border }]}
                keyboardType="numeric"
              />
              
              <TouchableOpacity
                onPress={() => {
                  if (newFamilyBudget.name && newFamilyBudget.totalBudget) {
                    const newBudget = {
                      id: Date.now(),
                      ...newFamilyBudget,
                      totalBudget: parseFloat(newFamilyBudget.totalBudget),
                      members: ['Sen'],
                      currentSpent: 0,
                      currency: 'TRY'
                    };
                    setFamilyBudgets([...familyBudgets, newBudget]);
                    setNewFamilyBudget({ name: '', description: '', totalBudget: '', sharedCategories: [] });
                    setShowFamilyModal(false);
                  }
                }}
                style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
              >
                <Text style={[styles.primaryBtnText, { color: '#000' }]}>Oluştur</Text>
              </TouchableOpacity>
            </ScrollView>
            
            <TouchableOpacity
              onPress={() => setShowFamilyModal(false)}
              style={{ marginTop: 16, padding: 12, alignItems: 'center' }}
            >
              <Text style={{ color: themed.textSecondary }}>İptal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview': return renderOverview();
      case 'family': return renderFamilyBudgets();
      case 'goals': return renderGroupGoals();
      case 'consultation': return renderConsultation();
      case 'community': return renderCommunity();
      case 'friends': return renderFriends();
      default: return renderOverview();
    }
  };

  const tabs = [
    { id: 'overview', label: 'Genel Bakış' },
    { id: 'family', label: 'Aile' },
    { id: 'goals', label: 'Hedefler' },
    { id: 'consultation', label: 'Danışmanlık' },
    { id: 'community', label: 'Topluluk' },
    { id: 'friends', label: 'Arkadaşlar' }
  ];

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: themed.background }}>
        <Text style={{ color: themed.textPrimary, fontSize: 16 }}>Sosyal veriler yükleniyor...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: themed.background }}>
      <View style={{
        flexDirection: 'row',
        backgroundColor: themed.surface,
        borderBottomWidth: 1,
        borderBottomColor: themed.border,
        paddingHorizontal: 16,
        paddingVertical: 12
      }}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 8,
              backgroundColor: activeTab === tab.id ? themed.primary : 'transparent',
              marginHorizontal: 2
            }}
          >
            <Text style={{
              color: activeTab === tab.id ? '#000' : themed.textPrimary,
              fontSize: 12,
              fontWeight: activeTab === tab.id ? 'bold' : 'normal',
              textAlign: 'center'
            }}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderTabContent()}
      </ScrollView>

      {renderModals()}
    </View>
  );
}