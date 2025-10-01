// Get Supabase Keys Script
// Supabase projesinden API anahtarlarını almak için rehber

console.log('🔑 Supabase API Anahtarlarını Alma Rehberi\n');

console.log('📋 Adım 1: Supabase Dashboard\'a gidin');
console.log('🔗 URL: https://supabase.com/dashboard/project/wptqjyycowpxvofzkvbs\n');

console.log('📋 Adım 2: Sol menüden "Settings" > "API" seçin\n');

console.log('📋 Adım 3: Aşağıdaki bilgileri kopyalayın:\n');

console.log('🔗 Project URL:');
console.log('   https://wptqjyycowpxvofzkvbs.supabase.co\n');

console.log('🔑 anon public key:');
console.log('   (Bu uzun bir string olacak, örnek: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)\n');

console.log('📋 Adım 4: env.local dosyasını güncelleyin\n');

console.log('📝 env.local dosyasında şu satırı bulun:');
console.log('   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here');
console.log('   ↓');
console.log('   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...\n');

console.log('📋 Adım 5: Veritabanı şemasını çalıştırın\n');

console.log('1. Sol menüden "SQL Editor" seçin');
console.log('2. "New query" butonuna tıklayın');
console.log('3. supabase/schema.sql dosyasının içeriğini yapıştırın');
console.log('4. "Run" butonuna tıklayın\n');

console.log('📋 Adım 6: Bağlantıyı test edin\n');

console.log('node scripts/test-connection.js\n');

console.log('✅ Tüm adımlar tamamlandıktan sonra uygulama gerçek Supabase ile çalışacak!');
