import type { LegalDocuments } from '../legalContent.ts';

export const tr: LegalDocuments = {
  privacy: {
    intro:
      'Bu Gizlilik Politikası, 2B çok oyunculu bir kamp ateşi web oyunu olan Will Freeze Together’ın hangi verileri topladığını, bunların neden saklandığını ve silinmelerini nasıl isteyebileceğinizi açıklar.',
    sections: [
      {
        heading: 'Topladığımız Veriler',
        paragraphs: ['Yalnızca uygulamanın çalışması için gereken en az hesap bilgisini saklarız:'],
        items: [
          'Kayıt sırasında girilen e-posta adresi ve seçilen kullanıcı adı (3 ila 20 karakter).',
          'Yalnızca argon2 ile tuzlanmış özet (hash) olarak saklanan şifreniz (şifrenin düz metin hâli hiçbir zaman kaydedilmez ve API tarafından döndürülmez).',
          'GitHub (OAuth 2.0) ile giriş yaparsanız read:user ve user:email izinlerini isteriz; GitHub sayısal kullanıcı kimliğinizi, GitHub kullanıcı adınızı (ilk kullanıcı adınız veya başlangıç önerisi olarak) ve doğrulanmış birincil e-posta adresinizi alırız. Giriş tamamlandıktan sonra GitHub erişim belirtecinizi (access token) saklamayız.',
          'İki adımlı doğrulamayı (2FA) açarsanız TOTP gizli anahtarınızı şifreli olarak (AES-256-GCM), kod tekrarını engellemek için son kabul edilen 30 saniyelik adımı ve tek kullanımlık kurtarma kodlarınızın HMAC-SHA256 özetlerini saklarız.',
          'Hesabın oluşturulma zamanı, karakterinizin görünümü ve özellikler eklendikçe isteğe bağlı profil bilgileri, yüklenen avatarlar ve arkadaşlık ilişkileri.',
          'API anahtarı oluşturursanız anahtarın SHA-256 özeti ve oluşturulma tarihi (anahtarın kendisi hiçbir zaman kaydedilmez).',
        ],
      },
      {
        heading: 'Verilerinizi Neden Kullanıyoruz',
        paragraphs: [
          'Verileriniz yalnızca hesabınızın kimliğini doğrulamak, kullanıcı adınızı menülerde ve oyundaki karakterinizin üzerinde göstermek, çok oyunculu odaları yönetmek ve karakterinizi diğer oyunculara göstermek için kullanılır.',
          'Kişisel verileri üçüncü taraf reklamverenlere, veri simsarlarına veya harici analiz hizmetlerine satmaz, kiralamaz ve bunlarla paylaşmayız.',
        ],
      },
      {
        heading: 'Çerezler ve Tarayıcı Depolaması',
        paragraphs: [
          'Sayfa yenilendiğinde oturumunuzun açık kalması için "session" adlı, kesinlikle gerekli bir oturum çerezi kullanırız. Bu çerez 7 gün geçerli, imzalı bir JWT içerir; sayfadaki betiklerin okuyamaması için HttpOnly ve SameSite=Lax (HTTPS üzerinde ayrıca Secure) olarak ayarlanmıştır.',
          'GitHub ile giriş ve 2FA doğrulaması sırasında kısa ömürlü HttpOnly, SameSite=Lax çerezleri de kullanılır (CSRF koruması için "oauth_state", kullanıcı adı seçerken "oauth_pending" ve ikinci adım doğrulanana kadar "pending_2fa"). Bu çerezler adım tamamlandığında veya süresi dolduğunda temizlenir.',
          'Tarayıcınız ayrıca dilinizi, ses ayarınızı, içinde bulunduğunuz oyunun kodunu ve hesapsız oynuyorsanız karakterinizi hatırlar. Bunlar tarayıcınızın yerel depolamasında kalır ve yalnızca sitenin çalışması için kullanılır.',
          'Reklam, pazarlama veya üçüncü taraf izleme çerezleri kullanılmaz.',
        ],
      },
      {
        heading: 'Verilerin Saklanma Süresi',
        paragraphs: [
          'Hesap kayıtları, hesabınız etkin olduğu sürece, siz silinmesini isteyene veya yerel/kendi barındırılan kurulumun veritabanı birimi sıfırlanana kadar PostgreSQL veritabanında kalır.',
        ],
      },
      {
        heading: 'Verilerinizi Silme ve İletişim',
        paragraphs: [
          'Bu uygulama, eğitim amaçlı bir 42 müfredat projesi olarak geliştirilmiştir. Hesabınızın ve saklanan verilerinizin silinmesini istemek için github.com/0xmthan/ft_transcendence üzerinden talep açın veya proje ekibiyle iletişime geçin ya da kullandığınız kurulumu işleten kişiye başvurun.',
        ],
      },
    ],
  },
  terms: {
    intro:
      '2B çok oyunculu bir web oyunu olan Will Freeze Together’da hesap oluşturarak veya oyunu oynayarak aşağıdaki kuralları kabul etmiş olursunuz.',
    sections: [
      {
        heading: 'Bu Hizmeti Kimler Kullanabilir',
        paragraphs: [
          'Bu site, 42 öğrencileri tarafından eğitim ve değerlendirme amacıyla geliştirilmiş, tarayıcıda çalışan, ücretsiz, çok oyunculu bir kamp ateşi hayatta kalma ve düello oyunudur. Çalışan bir kuruluma erişen oyuncular ve değerlendiriciler onu bu koşullara uygun olarak kullanabilir.',
        ],
      },
      {
        heading: 'Hesap Kuralları',
        paragraphs: ['Bu hizmette hesap oluştururken ve kullanırken:'],
        items: [
          'Geçerli bir e-posta adresi ve başka birini taklit etmeyen, size özgü bir kullanıcı adı girin.',
          'Şifrenizi gizli tutun; hesabınızla yapılan işlemlerden siz sorumlusunuz.',
          'Başka bir kullanıcının hesabına erişmeye, kimlik doğrulamayı atlatmaya veya oturum çerezlerini kurcalamaya çalışmayın.',
        ],
      },
      {
        heading: 'Çok Oyunculu Modda Kabul Edilebilir Davranış',
        paragraphs: ['Takım ve düello maçlarının herkes için adil kalması adına şunları yapmamalısınız:'],
        items: [
          'Haksız avantaj elde etmek için hile, bot veya betik kullanmak ya da sunucu/oyun mekaniklerindeki açıklardan yararlanmak.',
          'Oyunu kasıtlı olarak bozmak, maçları sabote etmek veya kullanıcı adları ya da profil alanları aracılığıyla taciz edici veya zararlı içerik göndermek.',
          'Hizmet engelleme saldırılarına, otomatik veri kazımaya veya sunucu uç noktalarını izinsiz yoklamaya kalkışmak.',
        ],
      },
      {
        heading: 'Garanti Verilmez ("Olduğu Gibi")',
        paragraphs: [
          'Bu yazılım, kesintisiz çalışma, hatasız işleyiş veya verilerin kalıcı olarak korunması konusunda hiçbir garanti verilmeden "olduğu gibi" ve "mevcut olduğu ölçüde" sunulan bir öğrenci projesidir. Test ve demo kurulumlarındaki hesaplar veya maç verileri herhangi bir zamanda sıfırlanabilir.',
        ],
      },
      {
        heading: 'Bu Koşullardaki Değişiklikler',
        paragraphs: [
          'Projeye yeni özellikler ve modüller eklendikçe bu koşullar güncellenebilir. Bu sayfanın üst kısmındaki "Son güncelleme" tarihi en son sürümü gösterir; siteyi kullanmaya devam etmeniz güncellenen koşulları kabul ettiğiniz anlamına gelir.',
        ],
      },
    ],
  },
};
