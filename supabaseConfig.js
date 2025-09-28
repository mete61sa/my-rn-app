// Mock Supabase Configuration
// Gerçek Supabase entegrasyonu için bu dosyayı güncelleyin

export const supabase = {
  auth: {
    signIn: async () => ({ data: { user: null }, error: null }),
    signOut: async () => ({ error: null }),
    getUser: async () => ({ data: { user: null }, error: null }),
  },
  from: () => ({
    select: () => ({
      eq: () => ({
        single: async () => ({ data: null, error: null }),
      }),
    }),
    insert: () => ({
      select: async () => ({ data: null, error: null }),
    }),
    update: () => ({
      eq: () => ({
        select: async () => ({ data: null, error: null }),
      }),
    }),
    delete: () => ({
      eq: async () => ({ data: null, error: null }),
    }),
  }),
};

export const CloudSync = {
  signIn: async (email, password) => {
    console.log('Mock CloudSync.signIn called with:', email);
    return { success: true, user: { email } };
  },
  signOut: async () => {
    console.log('Mock CloudSync.signOut called');
    return { success: true };
  },
  syncAllData: async (data) => {
    console.log('Mock CloudSync.syncAllData called');
    return { success: true };
  },
  fetchAllData: async () => {
    console.log('Mock CloudSync.fetchAllData called');
    return { success: true, data: {} };
  },
};