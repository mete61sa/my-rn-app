// Sosyal ve Paylaşım Sistemi
// Aile bütçesi paylaşımı, grup hedefleri, finansal danışmanlık, topluluk önerileri, arkadaşlarla karşılaştırma

import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock Notifications for Expo Go compatibility
const Notifications = {
  scheduleNotificationAsync: async (notification) => {
    console.log('Mock notification scheduled:', notification);
    return 'mock-notification-id';
  },
  cancelScheduledNotificationAsync: async (id) => {
    console.log('Mock notification cancelled:', id);
  },
  getAllScheduledNotificationsAsync: async () => {
    return [];
  },
  setNotificationHandler: (handler) => {
    console.log('Mock notification handler set');
  },
  getPermissionsAsync: async () => {
    return { status: 'granted' };
  },
  requestPermissionsAsync: async () => {
    return { status: 'granted' };
  }
};

// Aile bütçesi paylaşımı sistemi
export class FamilyBudgetManager {
  constructor() {
    this.familyBudgets = [];
    this.familyMembers = [];
    this.familyInvites = [];
    this.loadFamilyData();
  }

  async loadFamilyData() {
    try {
      const storedBudgets = await AsyncStorage.getItem('familyBudgets');
      const storedMembers = await AsyncStorage.getItem('familyMembers');
      const storedInvites = await AsyncStorage.getItem('familyInvites');
      
      this.familyBudgets = storedBudgets ? JSON.parse(storedBudgets) : [];
      this.familyMembers = storedMembers ? JSON.parse(storedMembers) : [];
      this.familyInvites = storedInvites ? JSON.parse(storedInvites) : [];
    } catch (error) {
      console.error('Aile verileri yüklenemedi:', error);
      this.familyBudgets = [];
      this.familyMembers = [];
      this.familyInvites = [];
    }
  }

  async saveFamilyData() {
    try {
      await AsyncStorage.setItem('familyBudgets', JSON.stringify(this.familyBudgets));
      await AsyncStorage.setItem('familyMembers', JSON.stringify(this.familyMembers));
      await AsyncStorage.setItem('familyInvites', JSON.stringify(this.familyInvites));
    } catch (error) {
      console.error('Aile verileri kaydedilemedi:', error);
    }
  }

  createFamilyBudget(budget) {
    const familyBudget = {
      id: Date.now().toString(),
      ...budget,
      createdAt: new Date().toISOString(),
      members: [],
      sharedCategories: [],
      isActive: true
    };
    
    this.familyBudgets.push(familyBudget);
    this.saveFamilyData();
    return familyBudget;
  }

  inviteFamilyMember(familyBudgetId, memberEmail, role = 'member') {
    const invite = {
      id: Date.now().toString(),
      familyBudgetId,
      memberEmail,
      role,
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 gün
    };
    
    this.familyInvites.push(invite);
    this.saveFamilyData();
    this.sendInviteNotification(invite);
    return invite;
  }

  acceptFamilyInvite(inviteId, memberInfo) {
    const invite = this.familyInvites.find(inv => inv.id === inviteId);
    if (!invite) return null;
    
    const member = {
      id: Date.now().toString(),
      ...memberInfo,
      role: invite.role,
      joinedAt: new Date().toISOString(),
      isActive: true
    };
    
    // Aile bütçesine üye ekle
    const familyBudget = this.familyBudgets.find(fb => fb.id === invite.familyBudgetId);
    if (familyBudget) {
      familyBudget.members.push(member);
    }
    
    // Daveti kabul edildi olarak işaretle
    invite.status = 'accepted';
    invite.acceptedAt = new Date().toISOString();
    
    this.saveFamilyData();
    return member;
  }

  getFamilyBudgets() {
    return this.familyBudgets;
  }

  getFamilyMembers(familyBudgetId) {
    const familyBudget = this.familyBudgets.find(fb => fb.id === familyBudgetId);
    return familyBudget ? familyBudget.members : [];
  }

  getFamilyInvites() {
    return this.familyInvites;
  }

  async sendInviteNotification(invite) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Aile Bütçesi Daveti',
          body: `${invite.memberEmail} adresine aile bütçesi daveti gönderildi`,
          data: { 
            type: 'family_invite',
            inviteId: invite.id 
          },
        },
        trigger: null, // Hemen gönder
      });
    } catch (error) {
      console.error('Davet bildirimi gönderilemedi:', error);
    }
  }
}

// Grup hedefleri sistemi
export class GroupGoalsManager {
  constructor() {
    this.groupGoals = [];
    this.groupMembers = [];
    this.groupContributions = [];
    this.loadGroupData();
  }

  async loadGroupData() {
    try {
      const storedGoals = await AsyncStorage.getItem('groupGoals');
      const storedMembers = await AsyncStorage.getItem('groupMembers');
      const storedContributions = await AsyncStorage.getItem('groupContributions');
      
      this.groupGoals = storedGoals ? JSON.parse(storedGoals) : [];
      this.groupMembers = storedMembers ? JSON.parse(storedMembers) : [];
      this.groupContributions = storedContributions ? JSON.parse(storedContributions) : [];
    } catch (error) {
      console.error('Grup verileri yüklenemedi:', error);
      this.groupGoals = [];
      this.groupMembers = [];
      this.groupContributions = [];
    }
  }

  async saveGroupData() {
    try {
      await AsyncStorage.setItem('groupGoals', JSON.stringify(this.groupGoals));
      await AsyncStorage.setItem('groupMembers', JSON.stringify(this.groupMembers));
      await AsyncStorage.setItem('groupContributions', JSON.stringify(this.groupContributions));
    } catch (error) {
      console.error('Grup verileri kaydedilemedi:', error);
    }
  }

  createGroupGoal(goal) {
    const groupGoal = {
      id: Date.now().toString(),
      ...goal,
      createdAt: new Date().toISOString(),
      members: [],
      contributions: [],
      currentAmount: 0,
      isActive: true
    };
    
    this.groupGoals.push(groupGoal);
    this.saveGroupData();
    return groupGoal;
  }

  addGroupMember(groupGoalId, memberInfo) {
    const member = {
      id: Date.now().toString(),
      ...memberInfo,
      joinedAt: new Date().toISOString(),
      isActive: true
    };
    
    const groupGoal = this.groupGoals.find(gg => gg.id === groupGoalId);
    if (groupGoal) {
      groupGoal.members.push(member);
      this.saveGroupData();
    }
    
    return member;
  }

  addContribution(groupGoalId, contribution) {
    const newContribution = {
      id: Date.now().toString(),
      groupGoalId,
      ...contribution,
      createdAt: new Date().toISOString()
    };
    
    this.groupContributions.push(newContribution);
    
    // Grup hedefindeki toplam tutarı güncelle
    const groupGoal = this.groupGoals.find(gg => gg.id === groupGoalId);
    if (groupGoal) {
      groupGoal.currentAmount += contribution.amount;
      groupGoal.contributions.push(newContribution);
      this.saveGroupData();
    }
    
    return newContribution;
  }

  getGroupGoals() {
    return this.groupGoals;
  }

  getGroupMembers(groupGoalId) {
    const groupGoal = this.groupGoals.find(gg => gg.id === groupGoalId);
    return groupGoal ? groupGoal.members : [];
  }

  getGroupContributions(groupGoalId) {
    return this.groupContributions.filter(contrib => contrib.groupGoalId === groupGoalId);
  }

  getGroupProgress(groupGoalId) {
    const groupGoal = this.groupGoals.find(gg => gg.id === groupGoalId);
    if (!groupGoal) return 0;
    
    return (groupGoal.currentAmount / groupGoal.targetAmount) * 100;
  }
}

// Finansal danışmanlık sistemi
export class FinancialConsultingManager {
  constructor() {
    this.consultants = [];
    this.consultations = [];
    this.consultingSessions = [];
    this.loadConsultingData();
  }

  async loadConsultingData() {
    try {
      const storedConsultants = await AsyncStorage.getItem('consultants');
      const storedConsultations = await AsyncStorage.getItem('consultations');
      const storedSessions = await AsyncStorage.getItem('consultingSessions');
      
      this.consultants = storedConsultants ? JSON.parse(storedConsultants) : this.getDefaultConsultants();
      this.consultations = storedConsultations ? JSON.parse(storedConsultations) : [];
      this.consultingSessions = storedSessions ? JSON.parse(storedSessions) : [];
    } catch (error) {
      console.error('Danışmanlık verileri yüklenemedi:', error);
      this.consultants = this.getDefaultConsultants();
      this.consultations = [];
      this.consultingSessions = [];
    }
  }

  async saveConsultingData() {
    try {
      await AsyncStorage.setItem('consultants', JSON.stringify(this.consultants));
      await AsyncStorage.setItem('consultations', JSON.stringify(this.consultations));
      await AsyncStorage.setItem('consultingSessions', JSON.stringify(this.consultingSessions));
    } catch (error) {
      console.error('Danışmanlık verileri kaydedilemedi:', error);
    }
  }

  getDefaultConsultants() {
    return [
      {
        id: '1',
        name: 'Dr. Ayşe Yılmaz',
        title: 'Finansal Danışman',
        specialization: 'Bütçe Yönetimi',
        experience: '15 yıl',
        rating: 4.8,
        pricePerHour: 500,
        availability: 'Hafta içi 09:00-17:00',
        languages: ['Türkçe', 'İngilizce'],
        avatar: '👩‍💼',
        description: 'Bireysel ve aile bütçesi yönetimi konusunda uzman'
      },
      {
        id: '2',
        name: 'Mehmet Kaya',
        title: 'Yatırım Uzmanı',
        specialization: 'Yatırım Stratejileri',
        experience: '12 yıl',
        rating: 4.6,
        pricePerHour: 600,
        availability: 'Hafta sonu 10:00-18:00',
        languages: ['Türkçe'],
        avatar: '👨‍💼',
        description: 'Portföy yönetimi ve yatırım danışmanlığı'
      },
      {
        id: '3',
        name: 'Fatma Demir',
        title: 'Emeklilik Planlama Uzmanı',
        specialization: 'Emeklilik Planlama',
        experience: '10 yıl',
        rating: 4.7,
        pricePerHour: 450,
        availability: 'Hafta içi 14:00-20:00',
        languages: ['Türkçe', 'Almanca'],
        avatar: '👩‍💼',
        description: 'Emeklilik ve uzun vadeli finansal planlama'
      }
    ];
  }

  bookConsultation(consultation) {
    const newConsultation = {
      id: Date.now().toString(),
      ...consultation,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    this.consultations.push(newConsultation);
    this.saveConsultingData();
    return newConsultation;
  }

  startConsultingSession(consultationId) {
    const consultation = this.consultations.find(c => c.id === consultationId);
    if (!consultation) return null;
    
    const session = {
      id: Date.now().toString(),
      consultationId,
      startTime: new Date().toISOString(),
      status: 'active'
    };
    
    this.consultingSessions.push(session);
    consultation.status = 'active';
    this.saveConsultingData();
    return session;
  }

  endConsultingSession(sessionId, notes) {
    const session = this.consultingSessions.find(s => s.id === sessionId);
    if (!session) return null;
    
    session.endTime = new Date().toISOString();
    session.status = 'completed';
    session.notes = notes;
    
    const consultation = this.consultations.find(c => c.id === session.consultationId);
    if (consultation) {
      consultation.status = 'completed';
    }
    
    this.saveConsultingData();
    return session;
  }

  getConsultants() {
    return this.consultants;
  }

  getConsultations() {
    return this.consultations;
  }

  getConsultingSessions() {
    return this.consultingSessions;
  }
}

// Topluluk önerileri sistemi
export class CommunityRecommendationsManager {
  constructor() {
    this.communityPosts = [];
    this.communityComments = [];
    this.communityLikes = [];
    this.communityCategories = [];
    this.loadCommunityData();
  }

  async loadCommunityData() {
    try {
      const storedPosts = await AsyncStorage.getItem('communityPosts');
      const storedComments = await AsyncStorage.getItem('communityComments');
      const storedLikes = await AsyncStorage.getItem('communityLikes');
      const storedCategories = await AsyncStorage.getItem('communityCategories');
      
      this.communityPosts = storedPosts ? JSON.parse(storedPosts) : this.getDefaultPosts();
      this.communityComments = storedComments ? JSON.parse(storedComments) : [];
      this.communityLikes = storedLikes ? JSON.parse(storedLikes) : [];
      this.communityCategories = storedCategories ? JSON.parse(storedCategories) : this.getDefaultCategories();
    } catch (error) {
      console.error('Topluluk verileri yüklenemedi:', error);
      this.communityPosts = this.getDefaultPosts();
      this.communityComments = [];
      this.communityLikes = [];
      this.communityCategories = this.getDefaultCategories();
    }
  }

  async saveCommunityData() {
    try {
      await AsyncStorage.setItem('communityPosts', JSON.stringify(this.communityPosts));
      await AsyncStorage.setItem('communityComments', JSON.stringify(this.communityComments));
      await AsyncStorage.setItem('communityLikes', JSON.stringify(this.communityLikes));
      await AsyncStorage.setItem('communityCategories', JSON.stringify(this.communityCategories));
    } catch (error) {
      console.error('Topluluk verileri kaydedilemedi:', error);
    }
  }

  getDefaultCategories() {
    return [
      { id: '1', name: 'Bütçe Yönetimi', icon: '💰', color: '#4CAF50' },
      { id: '2', name: 'Yatırım', icon: '📈', color: '#2196F3' },
      { id: '3', name: 'Tasarruf', icon: '💎', color: '#FF9800' },
      { id: '4', name: 'Borç Yönetimi', icon: '💳', color: '#F44336' },
      { id: '5', name: 'Emeklilik', icon: '🏖️', color: '#9C27B0' },
      { id: '6', name: 'Aile Finansı', icon: '👨‍👩‍👧‍👦', color: '#00BCD4' }
    ];
  }

  getDefaultPosts() {
    return [
      {
        id: '1',
        title: 'Aylık Bütçe Nasıl Yapılır?',
        content: 'Merhaba! Aylık bütçe yapmak için önce gelirlerinizi ve giderlerinizi listeleyin. Sonra kategorilere ayırın ve her kategori için limit belirleyin.',
        author: 'Finans Uzmanı',
        categoryId: '1',
        likes: 45,
        comments: 12,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        isVerified: true
      },
      {
        id: '2',
        title: 'Yatırım İçin İlk Adımlar',
        content: 'Yatırıma başlamak için önce acil durum fonu oluşturun. Sonra risk toleransınızı belirleyin ve çeşitlendirme yapın.',
        author: 'Yatırım Danışmanı',
        categoryId: '2',
        likes: 38,
        comments: 8,
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        isVerified: true
      },
      {
        id: '3',
        title: 'Tasarruf Etmenin 10 Yolu',
        content: '1. Gereksiz abonelikleri iptal edin 2. Market alışverişinde liste yapın 3. Enerji tasarrufu yapın...',
        author: 'Tasarruf Uzmanı',
        categoryId: '3',
        likes: 52,
        comments: 15,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        isVerified: true
      }
    ];
  }

  createPost(post) {
    const newPost = {
      id: Date.now().toString(),
      ...post,
      likes: 0,
      comments: 0,
      createdAt: new Date().toISOString(),
      isVerified: false
    };
    
    this.communityPosts.push(newPost);
    this.saveCommunityData();
    return newPost;
  }

  addComment(postId, comment) {
    const newComment = {
      id: Date.now().toString(),
      postId,
      ...comment,
      createdAt: new Date().toISOString()
    };
    
    this.communityComments.push(newComment);
    
    // Post'un yorum sayısını güncelle
    const post = this.communityPosts.find(p => p.id === postId);
    if (post) {
      post.comments += 1;
      this.saveCommunityData();
    }
    
    return newComment;
  }

  likePost(postId, userId) {
    const existingLike = this.communityLikes.find(like => 
      like.postId === postId && like.userId === userId
    );
    
    if (existingLike) {
      // Beğeniyi kaldır
      this.communityLikes = this.communityLikes.filter(like => like.id !== existingLike.id);
      const post = this.communityPosts.find(p => p.id === postId);
      if (post) {
        post.likes -= 1;
      }
    } else {
      // Beğeni ekle
      const newLike = {
        id: Date.now().toString(),
        postId,
        userId,
        createdAt: new Date().toISOString()
      };
      
      this.communityLikes.push(newLike);
      const post = this.communityPosts.find(p => p.id === postId);
      if (post) {
        post.likes += 1;
      }
    }
    
    this.saveCommunityData();
    return !existingLike;
  }

  getCommunityPosts(categoryId = null) {
    if (categoryId) {
      return this.communityPosts.filter(post => post.categoryId === categoryId);
    }
    return this.communityPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  getPostComments(postId) {
    return this.communityComments.filter(comment => comment.postId === postId);
  }

  getCommunityCategories() {
    return this.communityCategories;
  }
}

// Arkadaşlarla karşılaştırma sistemi
export class FriendComparisonManager {
  constructor() {
    this.friends = [];
    this.friendRequests = [];
    this.comparisonData = [];
    this.loadFriendData();
  }

  async loadFriendData() {
    try {
      const storedFriends = await AsyncStorage.getItem('friends');
      const storedRequests = await AsyncStorage.getItem('friendRequests');
      const storedComparison = await AsyncStorage.getItem('comparisonData');
      
      this.friends = storedFriends ? JSON.parse(storedFriends) : [];
      this.friendRequests = storedRequests ? JSON.parse(storedRequests) : [];
      this.comparisonData = storedComparison ? JSON.parse(storedComparison) : [];
    } catch (error) {
      console.error('Arkadaş verileri yüklenemedi:', error);
      this.friends = [];
      this.friendRequests = [];
      this.comparisonData = [];
    }
  }

  async saveFriendData() {
    try {
      await AsyncStorage.setItem('friends', JSON.stringify(this.friends));
      await AsyncStorage.setItem('friendRequests', JSON.stringify(this.friendRequests));
      await AsyncStorage.setItem('comparisonData', JSON.stringify(this.comparisonData));
    } catch (error) {
      console.error('Arkadaş verileri kaydedilemedi:', error);
    }
  }

  sendFriendRequest(friendEmail) {
    const request = {
      id: Date.now().toString(),
      friendEmail,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    this.friendRequests.push(request);
    this.saveFriendData();
    return request;
  }

  acceptFriendRequest(requestId, friendInfo) {
    const request = this.friendRequests.find(req => req.id === requestId);
    if (!request) return null;
    
    const friend = {
      id: Date.now().toString(),
      ...friendInfo,
      email: request.friendEmail,
      addedAt: new Date().toISOString(),
      isActive: true
    };
    
    this.friends.push(friend);
    request.status = 'accepted';
    request.acceptedAt = new Date().toISOString();
    
    this.saveFriendData();
    return friend;
  }

  generateComparisonData(userData, friendData) {
    const comparison = {
      id: Date.now().toString(),
      userId: userData.userId,
      friendId: friendData.userId,
      createdAt: new Date().toISOString(),
      metrics: {
        monthlyIncome: {
          user: userData.monthlyIncome,
          friend: friendData.monthlyIncome,
          difference: userData.monthlyIncome - friendData.monthlyIncome
        },
        monthlyExpenses: {
          user: userData.monthlyExpenses,
          friend: friendData.monthlyExpenses,
          difference: userData.monthlyExpenses - friendData.monthlyExpenses
        },
        savingsRate: {
          user: userData.savingsRate,
          friend: friendData.savingsRate,
          difference: userData.savingsRate - friendData.savingsRate
        },
        budgetCompliance: {
          user: userData.budgetCompliance,
          friend: friendData.budgetCompliance,
          difference: userData.budgetCompliance - friendData.budgetCompliance
        }
      }
    };
    
    this.comparisonData.push(comparison);
    this.saveFriendData();
    return comparison;
  }

  getFriends() {
    return this.friends;
  }

  getFriendRequests() {
    return this.friendRequests;
  }

  getComparisonData(friendId) {
    return this.comparisonData.filter(comp => comp.friendId === friendId);
  }

  getFriendRankings() {
    // Arkadaşlar arasında sıralama
    return this.friends.map(friend => ({
      ...friend,
      rank: Math.floor(Math.random() * 10) + 1, // Mock data
      score: Math.floor(Math.random() * 100) + 1
    })).sort((a, b) => a.rank - b.rank);
  }
}

// Ana sosyal yönetici
export class SocialSharingManager {
  constructor() {
    this.familyBudget = new FamilyBudgetManager();
    this.groupGoals = new GroupGoalsManager();
    this.financialConsulting = new FinancialConsultingManager();
    this.communityRecommendations = new CommunityRecommendationsManager();
    this.friendComparison = new FriendComparisonManager();
  }

  // Tüm sosyal özellikleri başlat
  async initializeSocialFeatures() {
    await this.familyBudget.loadFamilyData();
    await this.groupGoals.loadGroupData();
    await this.financialConsulting.loadConsultingData();
    await this.communityRecommendations.loadCommunityData();
    await this.friendComparison.loadFriendData();
  }

  // Sosyal istatistikleri
  getSocialStats() {
    return {
      familyBudgets: this.familyBudget.getFamilyBudgets().length,
      groupGoals: this.groupGoals.getGroupGoals().length,
      consultants: this.financialConsulting.getConsultants().length,
      communityPosts: this.communityRecommendations.getCommunityPosts().length,
      friends: this.friendComparison.getFriends().length
    };
  }
}

// Singleton instance
export const socialSharing = new SocialSharingManager();

export default socialSharing;
