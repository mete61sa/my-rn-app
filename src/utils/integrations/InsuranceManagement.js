// Sigorta Yönetimi Utility
// Sigorta poliçeleri, primler, hasar takibi, yenileme hatırlatmaları

class InsuranceManagement {
  constructor() {
    this.policies = [];
    this.premiums = [];
    this.claims = [];
    this.reminders = [];
    this.documents = [];
  }

  // Poliçe ekleme
  addPolicy(policyData) {
    const policy = {
      id: Date.now().toString(),
      type: policyData.type, // 'health', 'auto', 'home', 'life', 'travel', 'business'
      company: policyData.company,
      policyNumber: policyData.policyNumber,
      holderName: policyData.holderName,
      startDate: policyData.startDate,
      endDate: policyData.endDate,
      coverageAmount: policyData.coverageAmount,
      premium: policyData.premium,
      premiumFrequency: policyData.premiumFrequency, // 'monthly', 'quarterly', 'semi-annual', 'annual'
      deductible: policyData.deductible || 0,
      status: policyData.status || 'active', // 'active', 'expired', 'cancelled'
      beneficiaries: policyData.beneficiaries || [],
      coverage: policyData.coverage || [],
      exclusions: policyData.exclusions || [],
      notes: policyData.notes || '',
      documents: [],
      createdAt: new Date().toISOString()
    };

    this.policies.push(policy);
    this.createRenewalReminder(policy);
    return { success: true, data: policy };
  }

  // Poliçe güncelleme
  updatePolicy(policyId, updateData) {
    const index = this.policies.findIndex(p => p.id === policyId);
    if (index === -1) {
      return { success: false, message: 'Poliçe bulunamadı' };
    }

    this.policies[index] = { ...this.policies[index], ...updateData };
    
    // Yenileme hatırlatmasını güncelle
    if (updateData.endDate) {
      this.updateRenewalReminder(policyId, updateData.endDate);
    }
    
    return { success: true, data: this.policies[index] };
  }

  // Poliçe silme
  removePolicy(policyId) {
    const index = this.policies.findIndex(p => p.id === policyId);
    if (index === -1) {
      return { success: false, message: 'Poliçe bulunamadı' };
    }

    this.policies.splice(index, 1);
    this.removeRenewalReminder(policyId);
    return { success: true, message: 'Poliçe kaldırıldı' };
  }

  // Prim ödeme ekleme
  addPremiumPayment(paymentData) {
    const payment = {
      id: Date.now().toString(),
      policyId: paymentData.policyId,
      amount: paymentData.amount,
      paymentDate: paymentData.paymentDate || new Date().toISOString(),
      dueDate: paymentData.dueDate,
      status: paymentData.status || 'paid', // 'paid', 'pending', 'overdue'
      paymentMethod: paymentData.paymentMethod || 'bank_transfer',
      transactionId: paymentData.transactionId || '',
      notes: paymentData.notes || ''
    };

    this.premiums.push(payment);
    return { success: true, data: payment };
  }

  // Hasar kaydı ekleme
  addClaim(claimData) {
    const claim = {
      id: Date.now().toString(),
      policyId: claimData.policyId,
      claimNumber: claimData.claimNumber || this.generateClaimNumber(),
      incidentDate: claimData.incidentDate,
      reportDate: claimData.reportDate || new Date().toISOString(),
      claimAmount: claimData.claimAmount,
      approvedAmount: claimData.approvedAmount || 0,
      status: claimData.status || 'submitted', // 'submitted', 'under_review', 'approved', 'rejected', 'paid'
      description: claimData.description,
      category: claimData.category, // 'accident', 'theft', 'damage', 'medical', 'other'
      documents: claimData.documents || [],
      adjusterName: claimData.adjusterName || '',
      adjusterPhone: claimData.adjusterPhone || '',
      notes: claimData.notes || '',
      timeline: [{
        date: new Date().toISOString(),
        status: 'submitted',
        description: 'Hasar kaydı oluşturuldu'
      }]
    };

    this.claims.push(claim);
    return { success: true, data: claim };
  }

  // Hasar durumu güncelleme
  updateClaimStatus(claimId, status, notes = '') {
    const index = this.claims.findIndex(c => c.id === claimId);
    if (index === -1) {
      return { success: false, message: 'Hasar kaydı bulunamadı' };
    }

    this.claims[index].status = status;
    this.claims[index].timeline.push({
      date: new Date().toISOString(),
      status,
      description: notes || `Durum güncellendi: ${status}`
    });

    return { success: true, data: this.claims[index] };
  }

  // Yenileme hatırlatması oluşturma
  createRenewalReminder(policy) {
    const reminderDate = new Date(policy.endDate);
    reminderDate.setDate(reminderDate.getDate() - 30); // 30 gün önceden hatırlat

    const reminder = {
      id: Date.now().toString(),
      policyId: policy.id,
      type: 'renewal',
      reminderDate: reminderDate.toISOString(),
      message: `${policy.company} ${this.getPolicyTypeName(policy.type)} poliçeniz ${new Date(policy.endDate).toLocaleDateString('tr-TR')} tarihinde sona eriyor.`,
      isActive: true,
      isNotified: false
    };

    this.reminders.push(reminder);
    return reminder;
  }

  // Yenileme hatırlatması güncelleme
  updateRenewalReminder(policyId, newEndDate) {
    const reminderIndex = this.reminders.findIndex(r => r.policyId === policyId && r.type === 'renewal');
    if (reminderIndex !== -1) {
      const reminderDate = new Date(newEndDate);
      reminderDate.setDate(reminderDate.getDate() - 30);
      this.reminders[reminderIndex].reminderDate = reminderDate.toISOString();
    }
  }

  // Yenileme hatırlatması silme
  removeRenewalReminder(policyId) {
    this.reminders = this.reminders.filter(r => r.policyId !== policyId || r.type !== 'renewal');
  }

  // Aktif hatırlatmaları getir
  getActiveReminders() {
    const now = new Date();
    return this.reminders.filter(reminder => {
      const reminderDate = new Date(reminder.reminderDate);
      return reminder.isActive && !reminder.isNotified && reminderDate <= now;
    });
  }

  // Poliçe türü adı
  getPolicyTypeName(type) {
    const types = {
      health: 'Sağlık Sigortası',
      auto: 'Kasko/Trafik Sigortası',
      home: 'Konut Sigortası',
      life: 'Hayat Sigortası',
      travel: 'Seyahat Sigortası',
      business: 'İş Sigortası'
    };
    return types[type] || 'Sigorta';
  }

  // Hasar numarası oluştur
  generateClaimNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `CLM${timestamp}${random}`;
  }

  // Poliçe özeti
  getPolicySummary() {
    const activePolicies = this.policies.filter(p => p.status === 'active');
    const expiredPolicies = this.policies.filter(p => p.status === 'expired');
    const totalCoverageAmount = activePolicies.reduce((sum, policy) => sum + policy.coverageAmount, 0);
    const totalAnnualPremium = activePolicies.reduce((sum, policy) => {
      const multiplier = policy.premiumFrequency === 'monthly' ? 12 : 
                       policy.premiumFrequency === 'quarterly' ? 4 : 
                       policy.premiumFrequency === 'semi-annual' ? 2 : 1;
      return sum + (policy.premium * multiplier);
    }, 0);

    const pendingClaims = this.claims.filter(c => ['submitted', 'under_review'].includes(c.status));
    const approvedClaims = this.claims.filter(c => c.status === 'approved');
    const totalClaimAmount = this.claims.reduce((sum, claim) => sum + claim.claimAmount, 0);
    const totalApprovedAmount = this.claims.reduce((sum, claim) => sum + claim.approvedAmount, 0);

    return {
      totalPolicies: this.policies.length,
      activePolicies: activePolicies.length,
      expiredPolicies: expiredPolicies.length,
      totalCoverageAmount,
      totalAnnualPremium,
      totalClaims: this.claims.length,
      pendingClaims: pendingClaims.length,
      approvedClaims: approvedClaims.length,
      totalClaimAmount,
      totalApprovedAmount,
      claimRatio: totalAnnualPremium > 0 ? (totalApprovedAmount / totalAnnualPremium) * 100 : 0,
      policiesByType: this.groupPoliciesByType(),
      upcomingRenewals: this.getUpcomingRenewals()
    };
  }

  // Poliçeleri türe göre gruplama
  groupPoliciesByType() {
    const groups = {};
    this.policies.forEach(policy => {
      if (!groups[policy.type]) {
        groups[policy.type] = 0;
      }
      groups[policy.type]++;
    });
    return groups;
  }

  // Yaklaşan yenilemeler
  getUpcomingRenewals(days = 60) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + days);

    return this.policies
      .filter(policy => {
        const endDate = new Date(policy.endDate);
        return policy.status === 'active' && endDate <= cutoffDate && endDate >= new Date();
      })
      .sort((a, b) => new Date(a.endDate) - new Date(b.endDate));
  }

  // Aylık prim ödemeleri
  getMonthlyPremiums(year, month) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    return this.premiums.filter(premium => {
      const paymentDate = new Date(premium.paymentDate);
      return paymentDate >= startDate && paymentDate <= endDate;
    });
  }

  // Poliçe performansı
  getPolicyPerformance(policyId) {
    const policy = this.policies.find(p => p.id === policyId);
    if (!policy) {
      return { success: false, message: 'Poliçe bulunamadı' };
    }

    const policyPremiums = this.premiums.filter(p => p.policyId === policyId);
    const policyClaims = this.claims.filter(c => c.policyId === policyId);

    const totalPremiumsPaid = policyPremiums.reduce((sum, premium) => sum + premium.amount, 0);
    const totalClaimAmount = policyClaims.reduce((sum, claim) => sum + claim.approvedAmount, 0);
    const claimRatio = totalPremiumsPaid > 0 ? (totalClaimAmount / totalPremiumsPaid) * 100 : 0;

    const policyAge = Math.floor((new Date() - new Date(policy.startDate)) / (365 * 24 * 60 * 60 * 1000));
    const claimsPerYear = policyAge > 0 ? policyClaims.length / policyAge : policyClaims.length;

    return {
      success: true,
      data: {
        policy,
        totalPremiumsPaid,
        totalClaimAmount,
        netCost: totalPremiumsPaid - totalClaimAmount,
        claimRatio,
        claimsCount: policyClaims.length,
        claimsPerYear,
        coverageUtilization: policy.coverageAmount > 0 ? (totalClaimAmount / policy.coverageAmount) * 100 : 0
      }
    };
  }

  // Mock data
  getMockPolicies() {
    return [
      {
        id: '1',
        type: 'health',
        company: 'Axa Sigorta',
        policyNumber: 'AXA-2024-001',
        holderName: 'John Doe',
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        coverageAmount: 500000,
        premium: 2500,
        premiumFrequency: 'quarterly',
        deductible: 1000,
        status: 'active'
      },
      {
        id: '2',
        type: 'auto',
        company: 'Allianz Sigorta',
        policyNumber: 'ALL-2024-002',
        holderName: 'John Doe',
        startDate: '2024-03-15',
        endDate: '2025-03-14',
        coverageAmount: 150000,
        premium: 3200,
        premiumFrequency: 'annual',
        deductible: 2000,
        status: 'active'
      },
      {
        id: '3',
        type: 'home',
        company: 'Zurich Sigorta',
        policyNumber: 'ZUR-2024-003',
        holderName: 'John Doe',
        startDate: '2024-06-01',
        endDate: '2025-05-31',
        coverageAmount: 800000,
        premium: 1800,
        premiumFrequency: 'annual',
        deductible: 1500,
        status: 'active'
      }
    ];
  }

  // Mock claims
  getMockClaims() {
    return [
      {
        id: '1',
        policyId: '1',
        claimNumber: 'CLM202401001',
        incidentDate: '2024-08-15',
        reportDate: '2024-08-16',
        claimAmount: 15000,
        approvedAmount: 14000,
        status: 'approved',
        description: 'Ameliyat masrafları',
        category: 'medical'
      },
      {
        id: '2',
        policyId: '2',
        claimNumber: 'CLM202401002',
        incidentDate: '2024-09-10',
        reportDate: '2024-09-11',
        claimAmount: 25000,
        approvedAmount: 0,
        status: 'under_review',
        description: 'Trafik kazası hasarı',
        category: 'accident'
      }
    ];
  }
}

export default new InsuranceManagement();
