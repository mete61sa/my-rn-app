// Setup Complete Script
// Supabase kurulumunu tamamlamak için son adımlar

const fs = require('fs');
const path = require('path');

console.log('🎉 Supabase Kurulumu - Son Adımlar\n');

// Mevcut durumu kontrol et
const envPath = path.join(__dirname, '../env.local');
const envContent = fs.readFileSync(envPath, 'utf8');

console.log('📋 Mevcut Durum:');
console.log('✅ Supabase URL: https://wptqjyycowpxvofzkvbs.supabase.co');

if (envContent.includes('your-anon-key')) {
  console.log('⚠️  Supabase anon key: Eksik');
} else {
  console.log('✅ Supabase anon key: Ayarlanmış');
}

console.log('\n🔧 Yapılacaklar:');
console.log('1. Supabase Dashboard\'dan anon key\'i alın');
console.log('2. env.local dosyasını güncelleyin');
console.log('3. Veritabanı şemasını çalıştırın');
console.log('4. Uygulamayı test edin');

console.log('\n📝 Hızlı Komutlar:');
console.log('# Bağlantıyı test et:');
console.log('node scripts/test-connection.js');
console.log('');
console.log('# Uygulamayı başlat:');
console.log('npm start');

console.log('\n🔗 Supabase Dashboard:');
console.log('https://supabase.com/dashboard/project/wptqjyycowpxvofzkvbs');

console.log('\n📚 Yardımcı Dosyalar:');
console.log('- setup-supabase.md: Detaylı kurulum rehberi');
console.log('- scripts/get-supabase-keys.js: API anahtarlarını alma rehberi');
console.log('- scripts/setup-database.js: Veritabanı kurulum scripti');

console.log('\n🚀 Kurulum tamamlandıktan sonra:');
console.log('- Gerçek veritabanı bağlantısı aktif olacak');
console.log('- Mock API\'ler kapatılabilir');
console.log('- Production moduna geçilebilir');
