# Foldy web analytics — kurulum ve doğrulama

Bu depo GitHub Pages üzerinde statik olarak yayınlanır. Yönetim paneli `/admin/` adresinde bulunur. Panelin görüntülediği gerçek veriler için Google Analytics 4 Data API kullanılır; kamuya açık bir veritabanı, yönetici parolası, servis hesabı anahtarı veya sahte rapor kullanılmaz. Kodda mevcut Firebase web istemci yapılandırması vardır; bunlar bir servis hesabı gizli anahtarı değildir.

## 1. GA4 ve Firebase
1. `foldylumivex` Firebase projesinde **Project settings → Integrations → Google Analytics** bağlantısını doğrula veya kur. Mümkünse mevcut Foldy Analytics mülkünü kullan.
2. Google Analytics Admin → Data streams bölümünde Foldy web akışını oluştur/doğrula. URL: `https://foldy.lumivexsoft.com`. Mülk ID (sayısal), Stream ID (sayısal) ve Measurement ID (`G-...`) değerlerini al.
3. **Enhanced measurement**'ı kapat. Bu, otomatik dosya indirme, form etkileşimi, harici tıklama ve URL parametresi ölçümünün belge araçlarında devreye girmemesini sağlar. Google Signals, kullanıcı tarafından sağlanan veri toplama ve reklam kişiselleştirmesini devre dışı bırak. GA4 veri saklama/retention ve veri paylaşımı tercihlerini gözden geçir.
4. Google Cloud Console'da **foldylumivex** projesinde Google Analytics Data API ve Google Analytics Admin API'yi etkinleştir. OAuth consent screen/Google Auth Platform'da `https://www.googleapis.com/auth/analytics.readonly` kapsamını yapılandır, gerekiyorsa yöneticinin hesabını test user olarak ekle. Üretime geçiş veya doğrulama koşulları çıkarsa Google'ın yönlendirmelerini izle. Mevcut Google oturum açma sağlayıcısını ve OAuth istemcisini koru.
5. Firebase Authentication'da Google sağlayıcısının açık olduğunu ve Authorized Domains listesinde `foldy.lumivexsoft.com` bulunduğunu doğrula. Admin paneli hesabına GA4 Foldy mülkünde Viewer (salt okunur) veya mevcut yönetici yetkisi gerekir. Veri erişimi GA4 tarafından sunucu tarafında denetlenir. Başka kullanıcıya Analytics yetkisi verme.
6. `analytics-config.js` dosyasında gerçek `measurementId`, `propertyId`, `streamId` değerlerini gir. **Yukarıdaki gizlilik ayarları doğrulandıktan sonra** `trackingEnabled: true` yap ve yayınla. Ana sayfa, studio, editor, converter izni olan kullanıcılar için ölçüm başlatır. Yönetim ve gizlilik sayfaları ölçülmez.
7. /admin/ adresinde Analytics yetkisi bulunan Google hesabıyla giriş yap. Akış seçimini doğrula; otomatik keşif sadece Foldy alan adına eşleşen web akışlarını listeler. Elle girilen mülk ve stream ID Google yetkisine tabidir; yanlış akış girmek yanlış/boş rapor verebilir. Sadece gerçek Foldy akışını seç.

## 2. Clarity (isteğe bağlı)
Microsoft Clarity'de Foldy web projesi oluştur veya mevcut projeyi aç. Clarity Project ID al. Strict masking, sensitive data masking ve consent ayarlarını kontrol et. Verilerin paylaşımı/saklanması hakkında işletme tercihlerini gözden geçir. Ardından config'de `clarityProjectId` gerçek ID, `clarityEnabled: true` yap. Kod ayrı analitik izniyle yalnızca ana sayfada çalışır; düzenleyici/converter/studio'da asla yüklenmez. Masking ve izin reddi gerçek tarayıcıda doğrulanmadan etkinleştirme.

## 3. Search Console
`https://search.google.com/search-console` üzerinden `https://foldy.lumivexsoft.com/` URL-prefix mülkünü ekle ve mülkiyeti doğrula. DNS veya Google'ın verdiği doğrulama dosyası/etiketi ile tamamla (doğrulama kodu tahmin edilmez). Daha sonra `https://foldy.lumivexsoft.com/sitemap.xml` adresini Sitemaps bölümüne gönder. Sitemap ve robots.txt bu depoda hazırdır; yönetim paneli noindex'dir. Search Console raporları kendi konsolunda görüntülenir.

## 4. Kabul testi (yayın sonrası)
- İlk kez gelen tarayıcıda, analiz izni öncesinde Google Tag Manager veya Clarity isteği yok.
- Reddet: araçlar çalışıyor; analiz verisi gönderilmiyor.
- Kabul et: GA4 tag ve bir page_view, arayüzde yalnızca sabit/sanitized sayfa URL'si ve başlığı. GA DebugView/Realtime ile kontrol.
- Örnek bir PDF'yi düzenle/dönüştür/birleştir. Uygun `foldy_..._success` ve hata olayı kontrol edilir; belge içeriği, isim, hata mesajı, query string gonderilmez.
- Tercihleri geri alma: ölçüm durur, Foldy'ye ait analitik çerezleri temizlenir.
- Yönetici hesabı girişinde gerçek rapor; GA4 yetkisi olmayan Google hesabında veri yok.
- Google Analytics kullanıcı sayıları consent, reklam engelleyici, raporlama gecikmesi, veri eşiği ve Google ölçüm modelinden etkilenir. Yeni kullanıcı ile dönüş yapan kullanıcılar aynı dönem için farklı metriklerdir; toplamlarını tekil kullanıcı ile eşitleme.
- Bu teknik gizlilik bildirimi nihai KVKK hukuki değerlendirmesi değildir; veri sorumlusu, aktarım, saklama süresi ve başvuru süreçleri işletme tarafından gerçek uygulamaya göre tamamlanmalıdır.

Kaynaklar:
- https://firebase.google.com/docs/auth/web/google-signin
- https://developers.google.com/analytics/devguides/reporting/data/v1
- https://developers.google.com/analytics/devguides/config/admin/v1
- https://support.google.com/analytics/answer/9216061
