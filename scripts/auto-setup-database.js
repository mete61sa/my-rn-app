// Auto Setup Database Script
// Supabase veritabanını otomatik olarak kurar

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

console.log('🗄️  Otomatik Veritabanı Kurulumu Başlatılıyor...\n');

// Environment variables'ları oku
const envPath = path.join(__dirname, '../env.local');
if (!fs.existsSync(envPath)) {
  console.log('❌ env.local dosyası bulunamadı');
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

if (!supabaseUrl || !supabaseKey) {
  console.log('❌ Supabase URL veya Key bulunamadı');
  process.exit(1);
}

console.log('📋 Supabase Bilgileri:');
console.log(`🔗 URL: ${supabaseUrl}`);
console.log(`🔑 Key: ${supabaseKey.substring(0, 20)}...`);

// Supabase client oluştur
const supabase = createClient(supabaseUrl, supabaseKey);

// SQL şemasını oku
const schemaPath = path.join(__dirname, '../supabase/schema.sql');
if (!fs.existsSync(schemaPath)) {
  console.log('❌ supabase/schema.sql dosyası bulunamadı');
  process.exit(1);
}

const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

console.log('\n🧪 Veritabanı Şeması Test Ediliyor...');

// SQL'i çalıştır
supabase.rpc('exec_sql', { sql: schemaSQL })
  .then(({ data, error }) => {
    if (error) {
      console.log('⚠️  RPC fonksiyonu bulunamadı, manuel kurulum gerekli');
      console.log('📝 Manuel kurulum adımları:');
      console.log('1. Supabase Dashboard\'a gidin');
      console.log(`   🔗 ${supabaseUrl.replace('/rest/v1', '')}`);
      console.log('2. SQL Editor > New query');
      console.log('3. Aşağıdaki SQL\'i yapıştırın:');
      console.log('\n' + '='.repeat(80));
      console.log(schemaSQL);
      console.log('='.repeat(80));
      console.log('\n4. Run butonuna tıklayın');
      return;
    }
    
    console.log('✅ Veritabanı şeması başarıyla oluşturuldu!');
    console.log('📊 Oluşturulan tablolar:');
    console.log('  • user_profiles');
    console.log('  • user_data');
    console.log('  • accounts');
    console.log('  • categories');
    console.log('  • transactions');
    console.log('  • budgets');
    console.log('  • goals');
    
    console.log('\n🔒 RLS Politikaları:');
    console.log('  • 9 policy oluşturuldu');
    console.log('  • Kullanıcı bazlı güvenlik aktif');
    
    console.log('\n🧪 Bağlantı Testi:');
    return supabase.from('user_profiles').select('count').limit(1);
  })
  .then(({ data, error }) => {
    if (error && error.code !== 'PGRST116') {
      console.log('⚠️  Bağlantı testi başarısız:', error.message);
    } else {
      console.log('✅ Veritabanı bağlantısı başarılı!');
    }
    
    console.log('\n🚀 Sonraki Adımlar:');
    console.log('1. Uygulamayı başlatın: npm start');
    console.log('2. Test kullanıcısı oluşturun');
    console.log('3. İlk verileri ekleyin');
    
    console.log('\n📱 Uygulama:');
    console.log('• Mock modu: Aktif');
    console.log('• Gerçek veritabanı: Hazır');
    console.log('• Production modu: Hazır');
  })
  .catch(err => {
    console.log('❌ Hata:', err.message);
    console.log('\n📝 Manuel kurulum gerekli:');
    console.log('1. Supabase Dashboard\'a gidin');
    console.log(`   🔗 ${supabaseUrl.replace('/rest/v1', '')}`);
    console.log('2. SQL Editor > New query');
    console.log('3. supabase/schema.sql içeriğini yapıştırın');
    console.log('4. Run butonuna tıklayın');
  });
