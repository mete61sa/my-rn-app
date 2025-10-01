// Insurance Service - Sigorta entegrasyonları
import { supabase } from '../../supabaseConfig';

class InsuranceService {
  constructor() {
    this.isDev = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    this.mockApis = process.env.EXPO_PUBLIC_MOCK_APIS === 'true';
    this.insuranceApiKey = process.env.EXPO_PUBLIC_INSURANCE_API_KEY;
  }

  // Sigorta poliçesi ekleme
  async addPolicy(userId, policyData) {
    if (this.mockApis) {
      return this.mockAddPolicy(policyData);
    }

    try {
      const { data: policy, error } = await supabase
        .from('insurance_policies')
        .insert({
          user_id: userId,
          type: policyData.type,
          company: policyData.company,
          policy_number: policyData.policyNumber,
          holder_name: policyData.holderName,
          start_date: policyData.startDate,
          end_date: policyData.endDate,
          coverage_amount: policyData.coverageAmount,
          premium: policyData.premium,
          premium_frequency: policyData.premiumFrequency,
          deductible: policyData.deductible
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: policy
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Sigorta poliçelerini getirme
  async getPolicies(userId) {
    if (this.mockApis) {
      return this.mockGetPolicies();
    }

    try {
      const { data: policies, error } = await supabase
        .from('insurance_policies')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        success: true,
        data: policies || []
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Sigorta poliçesi güncelleme
  async updatePolicy(userId, policyId, updates) {
    if (this.mockApis) {
      return this.mockUpdatePolicy(policyId, updates);
    }

    try {
      const { data: policy, error } = await supabase
        .from('insurance_policies')
        .update(updates)
        .eq('id', policyId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: policy
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Sigorta poliçesi silme
  async removePolicy(userId, policyId) {
    if (this.mockApis) {
      return this.mockRemovePolicy(policyId);
    }

    try {
      const { error } = await supabase
        .from('insurance_policies')
        .delete()
        .eq('id', policyId)
        .eq('user_id', userId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Hasar ekleme
  async addClaim(userId, claimData) {
    if (this.mockApis) {
      return this.mockAddClaim(claimData);
    }

    try {
      const { data: claim, error } = await supabase
        .from('insurance_claims')
        .insert({
          user_id: userId,
          policy_id: claimData.policyId,
          incident_date: claimData.incidentDate,
          claim_amount: claimData.claimAmount,
          description: claimData.description,
          category: claimData.category
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: claim
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Hasar listesi getirme
  async getClaims(userId) {
    if (this.mockApis) {
      return this.mockGetClaims();
    }

    try {
      const { data: claims, error } = await supabase
        .from('insurance_claims')
        .select(`
          *,
          insurance_policies (
            company,
            type,
            policy_number
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        success: true,
        data: claims || []
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Hasar güncelleme
  async updateClaim(userId, claimId, updates) {
    if (this.mockApis) {
      return this.mockUpdateClaim(claimId, updates);
    }

    try {
      const { data: claim, error } = await supabase
        .from('insurance_claims')
        .update(updates)
        .eq('id', claimId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: claim
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Sigorta portföy özeti
  async getPortfolioSummary(userId) {
    if (this.mockApis) {
      return this.mockGetPortfolioSummary();
    }

    try {
      const policies = await this.getPolicies(userId);
      const claims = await this.getClaims(userId);

      if (!policies.success || !claims.success) {
        throw new Error('Veri alınamadı');
      }

      const totalCoverage = policies.data.reduce((sum, policy) => sum + policy.coverage_amount, 0);
      const totalPremium = policies.data.reduce((sum, policy) => sum + policy.premium, 0);
      const totalClaims = claims.data.reduce((sum, claim) => sum + claim.claim_amount, 0);
      const totalPaid = claims.data.reduce((sum, claim) => sum + claim.paid_amount, 0);

      const policyTypes = policies.data.reduce((acc, policy) => {
        acc[policy.type] = (acc[policy.type] || 0) + 1;
        return acc;
      }, {});

      const activePolicies = policies.data.filter(policy => policy.is_active).length;
      const expiringSoon = policies.data.filter(policy => {
        const endDate = new Date(policy.end_date);
        const now = new Date();
        const daysUntilExpiry = (endDate - now) / (1000 * 60 * 60 * 24);
        return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
      }).length;

      return {
        success: true,
        data: {
          totalCoverage,
          totalPremium,
          totalClaims,
          totalPaid,
          activePolicies,
          expiringSoon,
          policyTypes,
          claimCount: claims.data.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Prim ödemesi ekleme
  async addPremiumPayment(userId, policyId, paymentData) {
    if (this.mockApis) {
      return this.mockAddPremiumPayment(policyId, paymentData);
    }

    try {
      const { data: payment, error } = await supabase
        .from('premium_payments')
        .insert({
          user_id: userId,
          policy_id: policyId,
          amount: paymentData.amount,
          due_date: paymentData.dueDate,
          payment_date: paymentData.paymentDate,
          payment_method: paymentData.paymentMethod,
          status: paymentData.status || 'paid'
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: payment
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Prim ödemelerini getirme
  async getPremiumPayments(userId, policyId = null) {
    if (this.mockApis) {
      return this.mockGetPremiumPayments(policyId);
    }

    try {
      let query = supabase
        .from('premium_payments')
        .select(`
          *,
          insurance_policies (
            company,
            type,
            policy_number
          )
        `)
        .eq('user_id', userId)
        .order('due_date', { ascending: false });

      if (policyId) {
        query = query.eq('policy_id', policyId);
      }

      const { data: payments, error } = await query;

      if (error) throw error;

      return {
        success: true,
        data: payments || []
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Sigorta yenileme hatırlatmaları
  async getRenewalReminders(userId) {
    if (this.mockApis) {
      return this.mockGetRenewalReminders();
    }

    try {
      const { data: policies, error } = await supabase
        .from('insurance_policies')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) throw error;

      const now = new Date();
      const reminders = policies.filter(policy => {
        const endDate = new Date(policy.end_date);
        const daysUntilExpiry = (endDate - now) / (1000 * 60 * 60 * 24);
        return daysUntilExpiry <= 60 && daysUntilExpiry > 0;
      }).map(policy => {
        const endDate = new Date(policy.end_date);
        const daysUntilExpiry = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        
        return {
          policyId: policy.id,
          company: policy.company,
          type: policy.type,
          policyNumber: policy.policy_number,
          endDate: policy.end_date,
          daysUntilExpiry,
          priority: daysUntilExpiry <= 30 ? 'high' : 'medium'
        };
      });

      return {
        success: true,
        data: reminders
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Sigorta karşılaştırması
  async comparePolicies(policyType, coverageAmount, userProfile) {
    if (this.mockApis) {
      return this.mockComparePolicies(policyType, coverageAmount, userProfile);
    }

    try {
      // Gerçek sigorta API'si kullanılacak
      const response = await fetch(
        `https://api.insurance.com/compare?type=${policyType}&coverage=${coverageAmount}`,
        {
          headers: {
            'Authorization': `Bearer ${this.insuranceApiKey}`,
            'Accept': 'application/json'
          },
          body: JSON.stringify(userProfile)
        }
      );

      if (!response.ok) {
        throw new Error('Sigorta karşılaştırması alınamadı');
      }

      const data = await response.json();

      return {
        success: true,
        data: data.comparisons
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Mock fonksiyonlar
  mockAddPolicy(policyData) {
    console.log('Mock add policy:', policyData);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-policy-id',
        type: policyData.type,
        company: policyData.company,
        policy_number: policyData.policyNumber,
        coverage_amount: policyData.coverageAmount,
        premium: policyData.premium
      }
    });
  }

  mockGetPolicies() {
    console.log('Mock get policies');
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'policy-1',
          type: 'health',
          company: 'Axa Sigorta',
          policy_number: 'AXA-2024-001',
          holder_name: 'Ahmet Yılmaz',
          start_date: '2024-01-01',
          end_date: '2024-12-31',
          coverage_amount: 100000,
          premium: 5000,
          premium_frequency: 'annual',
          deductible: 1000,
          is_active: true
        },
        {
          id: 'policy-2',
          type: 'auto',
          company: 'Allianz Sigorta',
          policy_number: 'ALL-2024-002',
          holder_name: 'Ahmet Yılmaz',
          start_date: '2024-01-01',
          end_date: '2024-12-31',
          coverage_amount: 500000,
          premium: 3000,
          premium_frequency: 'annual',
          deductible: 500,
          is_active: true
        }
      ]
    });
  }

  mockUpdatePolicy(policyId, updates) {
    console.log('Mock update policy:', policyId, updates);
    return Promise.resolve({
      success: true,
      data: {
        id: policyId,
        ...updates
      }
    });
  }

  mockRemovePolicy(policyId) {
    console.log('Mock remove policy:', policyId);
    return Promise.resolve({ success: true });
  }

  mockAddClaim(claimData) {
    console.log('Mock add claim:', claimData);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-claim-id',
        policy_id: claimData.policyId,
        incident_date: claimData.incidentDate,
        claim_amount: claimData.claimAmount,
        description: claimData.description,
        category: claimData.category,
        status: 'pending'
      }
    });
  }

  mockGetClaims() {
    console.log('Mock get claims');
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'claim-1',
          policy_id: 'policy-1',
          incident_date: '2024-01-10',
          claim_amount: 5000,
          description: 'Trafik kazası',
          category: 'accident',
          status: 'approved',
          paid_amount: 4500
        },
        {
          id: 'claim-2',
          policy_id: 'policy-2',
          incident_date: '2024-01-15',
          claim_amount: 2000,
          description: 'Hırsızlık',
          category: 'theft',
          status: 'pending',
          paid_amount: 0
        }
      ]
    });
  }

  mockUpdateClaim(claimId, updates) {
    console.log('Mock update claim:', claimId, updates);
    return Promise.resolve({
      success: true,
      data: {
        id: claimId,
        ...updates
      }
    });
  }

  mockGetPortfolioSummary() {
    console.log('Mock get portfolio summary');
    return Promise.resolve({
      success: true,
      data: {
        totalCoverage: 600000,
        totalPremium: 8000,
        totalClaims: 7000,
        totalPaid: 4500,
        activePolicies: 2,
        expiringSoon: 0,
        policyTypes: {
          health: 1,
          auto: 1
        },
        claimCount: 2
      }
    });
  }

  mockAddPremiumPayment(policyId, paymentData) {
    console.log('Mock add premium payment:', policyId, paymentData);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-payment-id',
        policy_id: policyId,
        amount: paymentData.amount,
        due_date: paymentData.dueDate,
        payment_date: paymentData.paymentDate,
        status: 'paid'
      }
    });
  }

  mockGetPremiumPayments(policyId) {
    console.log('Mock get premium payments:', policyId);
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'payment-1',
          policy_id: 'policy-1',
          amount: 5000,
          due_date: '2024-01-01',
          payment_date: '2024-01-01',
          status: 'paid'
        }
      ]
    });
  }

  mockGetRenewalReminders() {
    console.log('Mock get renewal reminders');
    return Promise.resolve({
      success: true,
      data: [
        {
          policyId: 'policy-1',
          company: 'Axa Sigorta',
          type: 'health',
          policyNumber: 'AXA-2024-001',
          endDate: '2024-12-31',
          daysUntilExpiry: 45,
          priority: 'medium'
        }
      ]
    });
  }

  mockComparePolicies(policyType, coverageAmount, userProfile) {
    console.log('Mock compare policies:', policyType, coverageAmount, userProfile);
    return Promise.resolve({
      success: true,
      data: [
        {
          company: 'Axa Sigorta',
          premium: 5000,
          coverage: coverageAmount,
          features: ['Temel teminat', 'Ek teminatlar'],
          rating: 4.5
        },
        {
          company: 'Allianz Sigorta',
          premium: 4800,
          coverage: coverageAmount,
          features: ['Temel teminat', 'Hızlı ödeme'],
          rating: 4.3
        }
      ]
    });
  }
}

export default new InsuranceService();
