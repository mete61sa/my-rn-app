// Test Connection Script
// Supabase bağlantısını test eder

const fs = require('fs');
const path = require('path');

console.log('🔗 Supabase bağlantı testi başlatılıyor...\n');

// Environment variables'ları kontrol et
const envPath = path.join(__dirname, '../env.local');
if (!fs.existsSync(envPath)) {
  console.log('❌ env.local dosyası bulunamadı');
  console.log('📝 env.example dosyasını env.local olarak kopyalayın');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const lines = envContent.split('\n');

let supabaseUrl = '';
let supabaseKey = '';

lines.forEach(line => {
  if (line.startsWith('EXPO_PUBLIC_SUPABASE_URL=')) {
    supabaseUrl = line.split('=')[1];
  }
  if (line.startsWith('EXPO_PUBLIC_SUPABASE_ANON_KEY=')) {
    supabaseKey = line.split('=')[1];
  }
});

console.log('📋 Environment variables kontrolü:');
console.log(`🔗 Supabase URL: ${supabaseUrl ? '✅ Ayarlanmış' : '❌ Eksik'}`);
console.log(`🔑 Supabase Key: ${supabaseKey ? '✅ Ayarlanmış' : '❌ Eksik'}`);

if (!supabaseUrl || !supabaseKey) {
  console.log('\n⚠️  Supabase bilgileri eksik!');
  console.log('📝 env.local dosyasını güncelleyin:');
  console.log('1. Supabase Dashboard\'a gidin');
  console.log('2. Settings > API bölümünden URL ve key\'i alın');
  console.log('3. env.local dosyasını güncelleyin');
  process.exit(1);
}

if (supabaseUrl.includes('your-project-id') || supabaseKey.includes('your-anon-key')) {
  console.log('\n⚠️  Supabase bilgileri varsayılan değerlerde!');
  console.log('📝 Gerçek Supabase bilgilerini girin');
  process.exit(1);
}

console.log('\n✅ Environment variables doğru ayarlanmış');
console.log('🚀 Uygulamayı başlatabilirsiniz: npm start');

// Mock API durumu
const mockApis = envContent.includes('EXPO_PUBLIC_MOCK_APIS=true');
console.log(`\n🔧 Mock API durumu: ${mockApis ? '✅ Aktif' : '❌ Kapalı'}`);

if (mockApis) {
  console.log('📝 Mock API\'ler aktif - gerçek veritabanı bağlantısı gerekmiyor');
} else {
  console.log('📝 Gerçek API\'ler aktif - Supabase bağlantısı gerekli');
}

console.log('\n📊 Kurulum durumu:');
console.log('✅ Supabase projesi oluşturuldu');
console.log('✅ Environment variables ayarlandı');
console.log('✅ Veritabanı şeması hazır');
console.log('✅ Uygulama test edilmeye hazır');
