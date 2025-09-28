// Aile Bütçesi Paylaşımı Utility
import AsyncStorage from '@react-native-async-storage/async-storage';

// Kullanıcı rolleri
export const USER_ROLES = {
  ADMIN: 'admin',
  VIEWER: 'viewer',
  LIMITED: 'limited',
  CHILD: 'child'
};

// İzin seviyeleri
export const PERMISSION_LEVELS = {
  FULL: 'full',           // Tüm verilere erişim
  VIEW_ONLY: 'view_only', // Sadece görüntüleme
  LIMITED: 'limited',     // Sınırlı erişim
  NONE: 'none'           // Erişim yok
};

// Aile üyesi yönetimi
export const familyManager = {
  members: [],
  currentUser: null,
  familyId: null,

  // Aile oluşturma
  async createFamily(familyName, adminUser) {
    try {
      const familyId = `family_${Date.now()}`;
      const family = {
        id: familyId,
        name: familyName,
        createdAt: new Date().toISOString(),
        adminId: adminUser.id,
        members: [adminUser],
        settings: {
          allowExpenseViewing: true,
          allowIncomeViewing: true,
          allowBudgetViewing: true,
          allowTransactionAdding: true,
          allowAccountViewing: true,
          allowReportViewing: true
        }
      };

      await AsyncStorage.setItem(`family_${familyId}`, JSON.stringify(family));
      this.familyId = familyId;
      this.members = family.members;
      this.currentUser = adminUser;
      
      return { success: true, familyId, family };
    } catch (error) {
      return { success: false, message: 'Aile oluşturulamadı' };
    }
  },

  // Aileye üye ekleme
  async addMember(memberData, invitedBy) {
    try {
      const member = {
        id: `member_${Date.now()}`,
        name: memberData.name,
        email: memberData.email,
        phone: memberData.phone,
        role: memberData.role || USER_ROLES.VIEWER,
        permissions: this.getDefaultPermissions(memberData.role || USER_ROLES.VIEWER),
        joinedAt: new Date().toISOString(),
        invitedBy: invitedBy.id,
        status: 'pending', // pending, active, suspended
        avatar: memberData.avatar || '👤'
      };

      const family = await this.getFamily();
      if (!family) {
        return { success: false, message: 'Aile bulunamadı' };
      }

      family.members.push(member);
      await AsyncStorage.setItem(`family_${this.familyId}`, JSON.stringify(family));
      this.members = family.members;

      return { success: true, member };
    } catch (error) {
      return { success: false, message: 'Üye eklenemedi' };
    }
  },

  // Üye rolünü güncelleme
  async updateMemberRole(memberId, newRole, updatedBy) {
    try {
      const family = await this.getFamily();
      if (!family) {
        return { success: false, message: 'Aile bulunamadı' };
      }

      // Sadece admin rol güncelleyebilir
      if (updatedBy.role !== USER_ROLES.ADMIN) {
        return { success: false, message: 'Yetkiniz yok' };
      }

      const memberIndex = family.members.findIndex(m => m.id === memberId);
      if (memberIndex === -1) {
        return { success: false, message: 'Üye bulunamadı' };
      }

      family.members[memberIndex].role = newRole;
      family.members[memberIndex].permissions = this.getDefaultPermissions(newRole);
      family.members[memberIndex].updatedAt = new Date().toISOString();

      await AsyncStorage.setItem(`family_${this.familyId}`, JSON.stringify(family));
      this.members = family.members;

      return { success: true, member: family.members[memberIndex] };
    } catch (error) {
      return { success: false, message: 'Rol güncellenemedi' };
    }
  },

  // İzin kontrolü
  checkPermission(memberId, permission) {
    const member = this.members.find(m => m.id === memberId);
    if (!member) return false;

    return member.permissions[permission] === PERMISSION_LEVELS.FULL || 
           member.permissions[permission] === PERMISSION_LEVELS.VIEW_ONLY;
  },

  // Varsayılan izinler
  getDefaultPermissions(role) {
    const permissions = {
      viewTransactions: PERMISSION_LEVELS.NONE,
      addTransactions: PERMISSION_LEVELS.NONE,
      editTransactions: PERMISSION_LEVELS.NONE,
      deleteTransactions: PERMISSION_LEVELS.NONE,
      viewBudgets: PERMISSION_LEVELS.NONE,
      addBudgets: PERMISSION_LEVELS.NONE,
      editBudgets: PERMISSION_LEVELS.NONE,
      deleteBudgets: PERMISSION_LEVELS.NONE,
      viewAccounts: PERMISSION_LEVELS.NONE,
      addAccounts: PERMISSION_LEVELS.NONE,
      editAccounts: PERMISSION_LEVELS.NONE,
      deleteAccounts: PERMISSION_LEVELS.NONE,
      viewReports: PERMISSION_LEVELS.NONE,
      exportData: PERMISSION_LEVELS.NONE,
      manageMembers: PERMISSION_LEVELS.NONE,
      changeSettings: PERMISSION_LEVELS.NONE
    };

    switch (role) {
      case USER_ROLES.ADMIN:
        Object.keys(permissions).forEach(key => {
          permissions[key] = PERMISSION_LEVELS.FULL;
        });
        break;
      
      case USER_ROLES.VIEWER:
        permissions.viewTransactions = PERMISSION_LEVELS.VIEW_ONLY;
        permissions.viewBudgets = PERMISSION_LEVELS.VIEW_ONLY;
        permissions.viewAccounts = PERMISSION_LEVELS.VIEW_ONLY;
        permissions.viewReports = PERMISSION_LEVELS.VIEW_ONLY;
        break;
      
      case USER_ROLES.LIMITED:
        permissions.viewTransactions = PERMISSION_LEVELS.LIMITED;
        permissions.addTransactions = PERMISSION_LEVELS.LIMITED;
        permissions.viewBudgets = PERMISSION_LEVELS.VIEW_ONLY;
        permissions.viewAccounts = PERMISSION_LEVELS.VIEW_ONLY;
        break;
      
      case USER_ROLES.CHILD:
        permissions.viewTransactions = PERMISSION_LEVELS.LIMITED;
        permissions.addTransactions = PERMISSION_LEVELS.LIMITED;
        permissions.viewBudgets = PERMISSION_LEVELS.VIEW_ONLY;
        break;
    }

    return permissions;
  },

  // Aile verilerini getirme
  async getFamily() {
    try {
      if (!this.familyId) return null;
      const familyData = await AsyncStorage.getItem(`family_${this.familyId}`);
      return familyData ? JSON.parse(familyData) : null;
    } catch (error) {
      return null;
    }
  },

  // Aileye katılma
  async joinFamily(familyId, memberData) {
    try {
      const family = await AsyncStorage.getItem(`family_${familyId}`);
      if (!family) {
        return { success: false, message: 'Aile bulunamadı' };
      }

      const familyObj = JSON.parse(family);
      const member = {
        id: `member_${Date.now()}`,
        name: memberData.name,
        email: memberData.email,
        phone: memberData.phone,
        role: USER_ROLES.VIEWER,
        permissions: this.getDefaultPermissions(USER_ROLES.VIEWER),
        joinedAt: new Date().toISOString(),
        status: 'active',
        avatar: memberData.avatar || '👤'
      };

      familyObj.members.push(member);
      await AsyncStorage.setItem(`family_${familyId}`, JSON.stringify(familyObj));
      
      this.familyId = familyId;
      this.members = familyObj.members;
      this.currentUser = member;

      return { success: true, member, family: familyObj };
    } catch (error) {
      return { success: false, message: 'Aileye katılınamadı' };
    }
  },

  // Üye çıkarma
  async removeMember(memberId, removedBy) {
    try {
      const family = await this.getFamily();
      if (!family) {
        return { success: false, message: 'Aile bulunamadı' };
      }

      // Sadece admin üye çıkarabilir
      if (removedBy.role !== USER_ROLES.ADMIN) {
        return { success: false, message: 'Yetkiniz yok' };
      }

      // Admin kendini çıkaramaz
      if (memberId === removedBy.id) {
        return { success: false, message: 'Kendinizi çıkaramazsınız' };
      }

      family.members = family.members.filter(m => m.id !== memberId);
      await AsyncStorage.setItem(`family_${this.familyId}`, JSON.stringify(family));
      this.members = family.members;

      return { success: true };
    } catch (error) {
      return { success: false, message: 'Üye çıkarılamadı' };
    }
  },

  // Aile ayarlarını güncelleme
  async updateFamilySettings(settings, updatedBy) {
    try {
      const family = await this.getFamily();
      if (!family) {
        return { success: false, message: 'Aile bulunamadı' };
      }

      // Sadece admin ayarları değiştirebilir
      if (updatedBy.role !== USER_ROLES.ADMIN) {
        return { success: false, message: 'Yetkiniz yok' };
      }

      family.settings = { ...family.settings, ...settings };
      family.updatedAt = new Date().toISOString();

      await AsyncStorage.setItem(`family_${this.familyId}`, JSON.stringify(family));

      return { success: true, settings: family.settings };
    } catch (error) {
      return { success: false, message: 'Ayarlar güncellenemedi' };
    }
  },

  // Gerçek zamanlı senkronizasyon için
  async syncFamilyData() {
    try {
      const family = await this.getFamily();
      if (family) {
        this.members = family.members;
        return { success: true, data: family };
      }
      return { success: false, message: 'Senkronizasyon hatası' };
    } catch (error) {
      return { success: false, message: 'Senkronizasyon hatası' };
    }
  },

  // Aile istatistikleri
  getFamilyStats() {
    const activeMembers = this.members.filter(m => m.status === 'active');
    const pendingMembers = this.members.filter(m => m.status === 'pending');
    
    return {
      totalMembers: this.members.length,
      activeMembers: activeMembers.length,
      pendingMembers: pendingMembers.length,
      admins: this.members.filter(m => m.role === USER_ROLES.ADMIN).length,
      viewers: this.members.filter(m => m.role === USER_ROLES.VIEWER).length,
      limited: this.members.filter(m => m.role === USER_ROLES.LIMITED).length,
      children: this.members.filter(m => m.role === USER_ROLES.CHILD).length
    };
  },

  // Veri filtreleme (izin kontrolü ile)
  filterDataByPermissions(data, memberId, dataType) {
    const member = this.members.find(m => m.id === memberId);
    if (!member) return [];

    const permission = member.permissions[`view${dataType}`];
    
    switch (permission) {
      case PERMISSION_LEVELS.FULL:
        return data;
      
      case PERMISSION_LEVELS.VIEW_ONLY:
        return data.map(item => ({ ...item, editable: false }));
      
      case PERMISSION_LEVELS.LIMITED:
        // Sadece kendi işlemlerini görebilir
        return data.filter(item => item.createdBy === memberId);
      
      case PERMISSION_LEVELS.NONE:
      default:
        return [];
    }
  }
};

// Aile davet sistemi
export const invitationManager = {
  invitations: [],

  // Davet gönderme
  async sendInvitation(invitedBy, inviteData) {
    try {
      const invitation = {
        id: `invite_${Date.now()}`,
        familyId: invitedBy.familyId,
        invitedBy: invitedBy.id,
        invitedEmail: inviteData.email,
        invitedPhone: inviteData.phone,
        role: inviteData.role || USER_ROLES.VIEWER,
        message: inviteData.message || '',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 gün
        status: 'pending', // pending, accepted, expired, cancelled
        token: this.generateInviteToken()
      };

      this.invitations.push(invitation);
      await this.saveInvitations();

      return { success: true, invitation };
    } catch (error) {
      return { success: false, message: 'Davet gönderilemedi' };
    }
  },

  // Davet kabul etme
  async acceptInvitation(token, memberData) {
    try {
      const invitation = this.invitations.find(inv => inv.token === token);
      if (!invitation) {
        return { success: false, message: 'Geçersiz davet' };
      }

      if (invitation.status !== 'pending') {
        return { success: false, message: 'Davet kullanılmış' };
      }

      if (new Date() > new Date(invitation.expiresAt)) {
        return { success: false, message: 'Davet süresi dolmuş' };
      }

      // Aileye üye ekle
      const result = await familyManager.joinFamily(invitation.familyId, {
        ...memberData,
        role: invitation.role
      });

      if (result.success) {
        invitation.status = 'accepted';
        invitation.acceptedAt = new Date().toISOString();
        await this.saveInvitations();
      }

      return result;
    } catch (error) {
      return { success: false, message: 'Davet kabul edilemedi' };
    }
  },

  // Davet iptal etme
  async cancelInvitation(invitationId, cancelledBy) {
    try {
      const invitation = this.invitations.find(inv => inv.id === invitationId);
      if (!invitation) {
        return { success: false, message: 'Davet bulunamadı' };
      }

      if (invitation.invitedBy !== cancelledBy.id) {
        return { success: false, message: 'Yetkiniz yok' };
      }

      invitation.status = 'cancelled';
      invitation.cancelledAt = new Date().toISOString();
      await this.saveInvitations();

      return { success: true };
    } catch (error) {
      return { success: false, message: 'Davet iptal edilemedi' };
    }
  },

  // Davet token oluşturma
  generateInviteToken() {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  },

  // Davetleri kaydetme
  async saveInvitations() {
    try {
      await AsyncStorage.setItem('family_invitations', JSON.stringify(this.invitations));
    } catch (error) {
      console.error('Davetler kaydedilemedi:', error);
    }
  },

  // Davetleri yükleme
  async loadInvitations() {
    try {
      const data = await AsyncStorage.getItem('family_invitations');
      if (data) {
        this.invitations = JSON.parse(data);
      }
    } catch (error) {
      console.error('Davetler yüklenemedi:', error);
    }
  }
};

// Aile bütçesi paylaşım yöneticisi
export const familyBudgetManager = {
  // Paylaşılan veri tipleri
  DATA_TYPES: {
    TRANSACTIONS: 'transactions',
    BUDGETS: 'budgets',
    ACCOUNTS: 'accounts',
    REPORTS: 'reports',
    GOALS: 'goals'
  },

  // Veri paylaşımı
  async shareData(dataType, data, sharedBy) {
    try {
      const family = await familyManager.getFamily();
      if (!family) {
        return { success: false, message: 'Aile bulunamadı' };
      }

      // Paylaşım izni kontrolü
      if (!familyManager.checkPermission(sharedBy.id, `share${dataType}`)) {
        return { success: false, message: 'Paylaşım yetkiniz yok' };
      }

      const sharedData = {
        id: `shared_${Date.now()}`,
        dataType,
        data,
        sharedBy: sharedBy.id,
        sharedAt: new Date().toISOString(),
        familyId: family.id,
        permissions: this.getSharePermissions(dataType, sharedBy.role)
      };

      // Paylaşılan veriyi kaydet
      await this.saveSharedData(sharedData);

      return { success: true, sharedData };
    } catch (error) {
      return { success: false, message: 'Veri paylaşılamadı' };
    }
  },

  // Paylaşım izinleri
  getSharePermissions(dataType, role) {
    const permissions = {
      canView: false,
      canEdit: false,
      canDelete: false,
      canShare: false
    };

    switch (role) {
      case USER_ROLES.ADMIN:
        permissions.canView = true;
        permissions.canEdit = true;
        permissions.canDelete = true;
        permissions.canShare = true;
        break;
      
      case USER_ROLES.VIEWER:
        permissions.canView = true;
        break;
      
      case USER_ROLES.LIMITED:
        permissions.canView = true;
        permissions.canEdit = true;
        break;
      
      case USER_ROLES.CHILD:
        permissions.canView = true;
        break;
    }

    return permissions;
  },

  // Paylaşılan veriyi kaydetme
  async saveSharedData(sharedData) {
    try {
      const existingData = await AsyncStorage.getItem(`shared_data_${sharedData.familyId}`);
      const sharedDataList = existingData ? JSON.parse(existingData) : [];
      
      sharedDataList.push(sharedData);
      await AsyncStorage.setItem(`shared_data_${sharedData.familyId}`, JSON.stringify(sharedDataList));
    } catch (error) {
      console.error('Paylaşılan veri kaydedilemedi:', error);
    }
  },

  // Paylaşılan veriyi getirme
  async getSharedData(familyId, memberId, dataType) {
    try {
      const sharedDataList = await AsyncStorage.getItem(`shared_data_${familyId}`);
      if (!sharedDataList) return [];

      const data = JSON.parse(sharedDataList);
      const member = familyManager.members.find(m => m.id === memberId);
      
      if (!member) return [];

      // İzin kontrolü ile filtrele
      return data.filter(item => {
        if (item.dataType !== dataType) return false;
        
        const permission = member.permissions[`view${dataType}`];
        return permission !== PERMISSION_LEVELS.NONE;
      });
    } catch (error) {
      console.error('Paylaşılan veri getirilemedi:', error);
      return [];
    }
  }
};
