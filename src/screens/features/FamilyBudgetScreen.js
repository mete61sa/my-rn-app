import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Alert, 
  RefreshControl,
  Modal,
  Switch
} from 'react-native';
import { styles } from '../../constants/styles';
import { useLanguage } from '../../context/AppContext';
import { 
  familyManager, 
  invitationManager, 
  familyBudgetManager,
  USER_ROLES, 
  PERMISSION_LEVELS 
} from '../../utils/automation/FamilyBudget';

export default function FamilyBudgetScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [familyStats, setFamilyStats] = useState({});
  const [familyMembers, setFamilyMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [invitations, setInvitations] = useState([]);

  // Form states
  const [familyName, setFamilyName] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberRole, setMemberRole] = useState(USER_ROLES.VIEWER);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [familySettings, setFamilySettings] = useState({});

  const tabs = [
    { id: 'overview', label: 'Genel Bakış', icon: '📊' },
    { id: 'members', label: 'Üyeler', icon: '👥' },
    { id: 'invitations', label: 'Davetler', icon: '📧' },
    { id: 'permissions', label: 'İzinler', icon: '🔐' },
    { id: 'settings', label: 'Ayarlar', icon: '⚙️' }
  ];

  useEffect(() => {
    loadFamilyData();
  }, []);

  const loadFamilyData = async () => {
    setRefreshing(true);
    try {
      await familyManager.syncFamilyData();
      await invitationManager.loadInvitations();
      
      const family = await familyManager.getFamily();
      if (family) {
        setFamilyMembers(family.members);
        setCurrentUser(family.members.find(m => m.id === familyManager.currentUser?.id));
        setFamilySettings(family.settings);
        setFamilyStats(familyManager.getFamilyStats());
        setInvitations(invitationManager.invitations);
      }
    } catch (error) {
      console.error('Aile verileri yüklenirken hata:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    await loadFamilyData();
  };

  const openModal = (type) => {
    setModalType(type);
    setShowModal(true);
    
    // Form alanlarını temizle
    setFamilyName('');
    setMemberName('');
    setMemberEmail('');
    setMemberPhone('');
    setMemberRole(USER_ROLES.VIEWER);
    setInviteEmail('');
    setInviteMessage('');
  };

  const handleCreateFamily = async () => {
    if (!familyName.trim()) {
      Alert.alert('Hata', 'Aile adı gerekli');
      return;
    }

    const adminUser = {
      id: `user_${Date.now()}`,
      name: 'Admin',
      email: 'admin@example.com',
      role: USER_ROLES.ADMIN
    };

    const result = await familyManager.createFamily(familyName, adminUser);
    if (result.success) {
      Alert.alert('Başarılı', 'Aile oluşturuldu');
      setShowModal(false);
      await loadFamilyData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleAddMember = async () => {
    if (!memberName.trim() || !memberEmail.trim()) {
      Alert.alert('Hata', 'Ad ve email gerekli');
      return;
    }

    const result = await familyManager.addMember({
      name: memberName,
      email: memberEmail,
      phone: memberPhone,
      role: memberRole
    }, currentUser);

    if (result.success) {
      Alert.alert('Başarılı', 'Üye eklendi');
      setShowModal(false);
      await loadFamilyData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleSendInvitation = async () => {
    if (!inviteEmail.trim()) {
      Alert.alert('Hata', 'Email gerekli');
      return;
    }

    const result = await invitationManager.sendInvitation(currentUser, {
      email: inviteEmail,
      role: memberRole,
      message: inviteMessage
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Davet gönderildi');
      setShowModal(false);
      await loadFamilyData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleUpdateRole = async (memberId, newRole) => {
    const result = await familyManager.updateMemberRole(memberId, newRole, currentUser);
    if (result.success) {
      Alert.alert('Başarılı', 'Rol güncellendi');
      await loadFamilyData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleRemoveMember = async (memberId) => {
    Alert.alert(
      'Üyeyi Çıkar',
      'Bu üyeyi aileden çıkarmak istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Çıkar', 
          style: 'destructive',
          onPress: async () => {
            const result = await familyManager.removeMember(memberId, currentUser);
            if (result.success) {
              Alert.alert('Başarılı', 'Üye çıkarıldı');
              await loadFamilyData();
            } else {
              Alert.alert('Hata', result.message);
            }
          }
        }
      ]
    );
  };

  const handleUpdateSettings = async (setting, value) => {
    const newSettings = { ...familySettings, [setting]: value };
    const result = await familyManager.updateFamilySettings(newSettings, currentUser);
    if (result.success) {
      setFamilySettings(newSettings);
      Alert.alert('Başarılı', 'Ayar güncellendi');
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case USER_ROLES.ADMIN: return '👑';
      case USER_ROLES.VIEWER: return '👁️';
      case USER_ROLES.LIMITED: return '✏️';
      case USER_ROLES.CHILD: return '👶';
      default: return '👤';
    }
  };

  const getRoleName = (role) => {
    switch (role) {
      case USER_ROLES.ADMIN: return 'Admin';
      case USER_ROLES.VIEWER: return 'Görüntüleyici';
      case USER_ROLES.LIMITED: return 'Sınırlı';
      case USER_ROLES.CHILD: return 'Çocuk';
      default: return 'Bilinmeyen';
    }
  };

  const renderOverview = () => (
    <View style={{ gap: 16 }}>
      {/* Aile İstatistikleri */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          👨‍👩‍👧‍👦 Aile İstatistikleri
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 120, alignItems: 'center', padding: 12, backgroundColor: themed.background, borderRadius: 8 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>👥</Text>
            <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>{familyStats.totalMembers}</Text>
            <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Toplam Üye</Text>
          </View>
          <View style={{ flex: 1, minWidth: 120, alignItems: 'center', padding: 12, backgroundColor: themed.background, borderRadius: 8 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>✅</Text>
            <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>{familyStats.activeMembers}</Text>
            <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Aktif Üye</Text>
          </View>
          <View style={{ flex: 1, minWidth: 120, alignItems: 'center', padding: 12, backgroundColor: themed.background, borderRadius: 8 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>⏳</Text>
            <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>{familyStats.pendingMembers}</Text>
            <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Bekleyen</Text>
          </View>
          <View style={{ flex: 1, minWidth: 120, alignItems: 'center', padding: 12, backgroundColor: themed.background, borderRadius: 8 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>📧</Text>
            <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>{invitations.length}</Text>
            <Text style={{ color: themed.textSecondary, fontSize: 12 }}>Davet</Text>
          </View>
        </View>
      </View>

      {/* Hızlı Eylemler */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          ⚡ Hızlı Eylemler
        </Text>
        <View style={{ gap: 12 }}>
          <TouchableOpacity
            onPress={() => openModal('addMember')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 16,
              backgroundColor: themed.background,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border
            }}
          >
            <Text style={{ fontSize: 24, marginRight: 16 }}>➕</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                Üye Ekle
              </Text>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                Aileye yeni üye ekle
              </Text>
            </View>
            <Text style={{ color: themed.textSecondary, fontSize: 16 }}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openModal('invite')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 16,
              backgroundColor: themed.background,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: themed.border
            }}
          >
            <Text style={{ fontSize: 24, marginRight: 16 }}>📧</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                Davet Gönder
              </Text>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                Email ile davet gönder
              </Text>
            </View>
            <Text style={{ color: themed.textSecondary, fontSize: 16 }}>→</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderMembers = () => (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
          👥 Aile Üyeleri
        </Text>
        <TouchableOpacity
          onPress={() => openModal('addMember')}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 8,
            backgroundColor: themed.primary,
            borderWidth: 1,
            borderColor: themed.primary
          }}
        >
          <Text style={{ color: '#000', fontSize: 12, fontWeight: '600' }}>Üye Ekle</Text>
        </TouchableOpacity>
      </View>

      {familyMembers.map((member) => (
        <View key={member.id} style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 32, marginRight: 16 }}>{member.avatar}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                  {member.name}
                </Text>
                <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                  {member.email}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Text style={{ fontSize: 16, marginRight: 4 }}>{getRoleIcon(member.role)}</Text>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    {getRoleName(member.role)}
                  </Text>
                </View>
              </View>
            </View>
            
            {currentUser?.role === USER_ROLES.ADMIN && member.id !== currentUser.id && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => handleUpdateRole(member.id, USER_ROLES.VIEWER)}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 4,
                    backgroundColor: member.role === USER_ROLES.VIEWER ? themed.primary : themed.background,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{ color: member.role === USER_ROLES.VIEWER ? '#000' : themed.textPrimary, fontSize: 10 }}>
                    👁️
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleUpdateRole(member.id, USER_ROLES.LIMITED)}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 4,
                    backgroundColor: member.role === USER_ROLES.LIMITED ? themed.primary : themed.background,
                    borderWidth: 1,
                    borderColor: themed.border
                  }}
                >
                  <Text style={{ color: member.role === USER_ROLES.LIMITED ? '#000' : themed.textPrimary, fontSize: 10 }}>
                    ✏️
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleRemoveMember(member.id)}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 4,
                    backgroundColor: '#F44336',
                    borderWidth: 1,
                    borderColor: '#F44336'
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 10 }}>🗑️</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      ))}
    </View>
  );

  const renderInvitations = () => (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
          📧 Davetler
        </Text>
        <TouchableOpacity
          onPress={() => openModal('invite')}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 8,
            backgroundColor: themed.primary,
            borderWidth: 1,
            borderColor: themed.primary
          }}
        >
          <Text style={{ color: '#000', fontSize: 12, fontWeight: '600' }}>Davet Gönder</Text>
        </TouchableOpacity>
      </View>

      {invitations.map((invitation) => (
        <View key={invitation.id} style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                {invitation.invitedEmail}
              </Text>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                Rol: {getRoleName(invitation.role)}
              </Text>
              <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                Durum: {invitation.status === 'pending' ? 'Bekliyor' : invitation.status === 'accepted' ? 'Kabul Edildi' : 'İptal'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {invitation.status === 'pending' && (
                <TouchableOpacity
                  onPress={() => invitationManager.cancelInvitation(invitation.id, currentUser)}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 4,
                    backgroundColor: '#F44336',
                    borderWidth: 1,
                    borderColor: '#F44336'
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 10 }}>İptal</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      ))}
    </View>
  );

  const renderPermissions = () => (
    <View style={{ gap: 16 }}>
      <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
        🔐 İzin Yönetimi
      </Text>
      
      {Object.values(USER_ROLES).map((role) => (
        <View key={role} style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 24, marginRight: 12 }}>{getRoleIcon(role)}</Text>
            <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
              {getRoleName(role)}
            </Text>
          </View>
          
          <View style={{ gap: 8 }}>
            {Object.keys(familyManager.getDefaultPermissions(role)).map((permission) => {
              const level = familyManager.getDefaultPermissions(role)[permission];
              return (
                <View key={permission} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    {permission.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </Text>
                  <Text style={{ 
                    color: level === PERMISSION_LEVELS.FULL ? '#4CAF50' : 
                           level === PERMISSION_LEVELS.VIEW_ONLY ? '#FF9800' : 
                           level === PERMISSION_LEVELS.LIMITED ? '#2196F3' : '#F44336',
                    fontSize: 10,
                    fontWeight: '600'
                  }}>
                    {level === PERMISSION_LEVELS.FULL ? 'Tam' : 
                     level === PERMISSION_LEVELS.VIEW_ONLY ? 'Görüntüleme' : 
                     level === PERMISSION_LEVELS.LIMITED ? 'Sınırlı' : 'Yok'}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );

  const renderSettings = () => (
    <View style={{ gap: 16 }}>
      <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
        ⚙️ Aile Ayarları
      </Text>
      
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600', marginBottom: 16 }}>
          📊 Veri Paylaşım Ayarları
        </Text>
        
        {Object.keys(familySettings).map((setting) => (
          <View key={setting} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ color: themed.textSecondary, fontSize: 14 }}>
              {setting.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
            </Text>
            <Switch
              value={familySettings[setting]}
              onValueChange={(value) => handleUpdateSettings(setting, value)}
              trackColor={{ false: themed.border, true: themed.primary }}
              thumbColor={familySettings[setting] ? '#000' : themed.textSecondary}
            />
          </View>
        ))}
      </View>
    </View>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview': return renderOverview();
      case 'members': return renderMembers();
      case 'invitations': return renderInvitations();
      case 'permissions': return renderPermissions();
      case 'settings': return renderSettings();
      default: return renderOverview();
    }
  };

  const renderModal = () => (
    <Modal
      visible={showModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowModal(false)}
    >
      <View style={{
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20
      }}>
        <View style={{
          backgroundColor: themed.surface,
          borderRadius: 16,
          padding: 20,
          width: '100%',
          maxWidth: 400
        }}>
          <Text style={{ color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }}>
            {modalType === 'createFamily' && 'Aile Oluştur'}
            {modalType === 'addMember' && 'Üye Ekle'}
            {modalType === 'invite' && 'Davet Gönder'}
          </Text>
          
          {modalType === 'createFamily' && (
            <View style={{ gap: 12 }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Aile Adı</Text>
              <TextInput
                value={familyName}
                onChangeText={setFamilyName}
                placeholder="Aile adını girin"
                style={{
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary,
                  backgroundColor: themed.background
                }}
              />
            </View>
          )}

          {(modalType === 'addMember' || modalType === 'invite') && (
            <View style={{ gap: 12 }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Ad</Text>
              <TextInput
                value={memberName}
                onChangeText={setMemberName}
                placeholder="Ad soyad"
                style={{
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary,
                  backgroundColor: themed.background
                }}
              />
              
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Email</Text>
              <TextInput
                value={modalType === 'invite' ? inviteEmail : memberEmail}
                onChangeText={modalType === 'invite' ? setInviteEmail : setMemberEmail}
                placeholder="Email adresi"
                keyboardType="email-address"
                style={{
                  borderWidth: 1,
                  borderColor: themed.border,
                  borderRadius: 8,
                  padding: 12,
                  color: themed.textPrimary,
                  backgroundColor: themed.background
                }}
              />
              
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Rol</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {Object.values(USER_ROLES).map((role) => (
                  <TouchableOpacity
                    key={role}
                    onPress={() => setMemberRole(role)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: memberRole === role ? themed.primary : themed.background,
                      borderWidth: 1,
                      borderColor: themed.border
                    }}
                  >
                    <Text style={{ 
                      color: memberRole === role ? '#000' : themed.textPrimary, 
                      fontSize: 12, 
                      fontWeight: '600' 
                    }}>
                      {getRoleName(role)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {modalType === 'invite' && (
                <>
                  <Text style={{ color: themed.textSecondary, fontSize: 14 }}>Mesaj</Text>
                  <TextInput
                    value={inviteMessage}
                    onChangeText={setInviteMessage}
                    placeholder="Davet mesajı (opsiyonel)"
                    multiline
                    numberOfLines={3}
                    style={{
                      borderWidth: 1,
                      borderColor: themed.border,
                      borderRadius: 8,
                      padding: 12,
                      color: themed.textPrimary,
                      backgroundColor: themed.background
                    }}
                  />
                </>
              )}
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                backgroundColor: themed.textSecondary,
                alignItems: 'center'
              }}
            >
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>İptal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (modalType === 'createFamily') handleCreateFamily();
                else if (modalType === 'addMember') handleAddMember();
                else if (modalType === 'invite') handleSendInvitation();
              }}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                backgroundColor: themed.primary,
                alignItems: 'center'
              }}
            >
              <Text style={{ color: '#000', fontSize: 14, fontWeight: '600' }}>
                {modalType === 'createFamily' && 'Oluştur'}
                {modalType === 'addMember' && 'Ekle'}
                {modalType === 'invite' && 'Gönder'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={{ flex: 1, backgroundColor: themed.background }}>
      {/* Tab Bar */}
      <View style={{
        flexDirection: 'row',
        backgroundColor: themed.surface,
        borderBottomWidth: 1,
        borderBottomColor: themed.border,
        paddingHorizontal: 16,
        paddingVertical: 8
      }}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 12,
              paddingHorizontal: 8,
              borderRadius: 8,
              backgroundColor: activeTab === tab.id ? themed.primary : 'transparent',
              flexDirection: 'row',
              justifyContent: 'center'
            }}
          >
            <Text style={{ fontSize: 16, marginRight: 6 }}>{tab.icon}</Text>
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

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[themed.primary]}
            tintColor={themed.primary}
          />
        }
        horizontal={false}
        pagingEnabled={false}
        scrollEventThrottle={16}
        onScroll={(event) => {
          const offsetY = event.nativeEvent.contentOffset.y;
          console.log('Family budget screen scroll offset:', offsetY);
        }}
        showsVerticalScrollIndicator={true}
        showsHorizontalScrollIndicator={false}
        bounces={true}
        alwaysBounceVertical={true}
      >
        {renderTabContent()}
      </ScrollView>

      {renderModal()}
    </View>
  );
}
