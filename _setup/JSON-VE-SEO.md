# Foldy Web yönetimi

## JSON alanını etkinleştirme

Panel https://foldy.lumivexsoft.com/admin/json/ adresindedir. Bu alan özel JSON dosyalarını Firestore'da saklar. Site ziyaretçilerine dosya yayımlamak ayrı bir işlemdir. Analiz paneli Google girişini kullanmaya devam eder.

1. Firebase Console’da **foldylumivex → Authentication → Users → Add user** ekranını açın. E-posta alanına `foldy-json-admin@foldy.lumivexsoft.com`, parola alanına panel için seçtiğiniz parolayı girin. Mevcut bir hesabı yalnızca kendiniz oluşturduysanız kullanın. Hesabın Firebase UID değerini kopyalayın. Panelde görünen kullanıcı adı `Admin` olur.
2. **Firestore → (default) → Data** bölümünde `foldyWebRoles` koleksiyonu altında kimliği `jsonAdmin` olan belgeyi oluşturun. `uid` adlı string alana kopyaladığınız UID’yi yazın. Rol belgesine istemci okuma veya yazma izni vermeyin.
3. **Firestore → Rules** bölümünde bu klasördeki `foldy-json.rules` bloğunu mevcut `match /databases/{database}/documents` bloğunun içine ekleyin. Projenin kullanıcı profili kurallarını ve son varsayılan ret kuralını koruyun. Geniş bir başka kuralın `foldyWebRoles` veya `foldyJsonFiles` için erişim vermediğini kontrol edin. Değişikliği yayımlayın.
4. Kurallar test ekranında oturumsuz bir istemcinin `/foldyJsonFiles/ornek.json` için get, list ve create işlemlerinin reddedildiğini kontrol edin. Sıradan oturum açmış bir kullanıcıyla da aynı kontrolü yapın. Rol belgesine istemci yazımı reddedilmelidir.
5. Panelde Admin ile giriş yapın. Küçük bir geçerli UTF-8 JSON yükleyin, sayfayı yenileyip tekrar giriş yapın ve dosyayı indirin. Aynı adı tekrar yüklemenin dosyayı değiştirmediğini, bozuk JSON’un ve 512 KiB üzerindeki dosyaların reddedildiğini kontrol edin. Çıkıştan sonra liste kapanır. Parola Firebase Authentication'da yönetilir.

## İndeksleme kontrolü

1. Search Console'da `https://foldy.lumivexsoft.com/` URL ön eki mülkünü seçin. Ana sayfanın kaynak kodunda mevcut google-site-verification değerini doğrulayın.
2. Site Haritaları bölümünde `sitemap.xml` gönderin. İşlenince durumun Başarılı ve keşfedilen URL sayısının altı olduğunu kontrol edin.
3. URL Denetimi → Canlı URL'yi test et seçeneğini iki ana sayfa, düzenleyici, Studio, dönüştürücü ve gizlilik sayfasında kullanın. HTTP 200, dizine eklemeye izin ve beklenen canonical'ı kontrol edin. Öncelikle `/` ve `/en/` için dizine ekleme isteyin.
4. Google yeniden taradıktan sonra dizine alınan sürümün raporunu açın. Kullanıcının belirttiği ve Google'ın seçtiği standart URL'yi karşılaştırın. İngilizce sayfada adresin `/en/` olması beklenir. Yönetim sayfaları noindex taşır.
5. Uluslararası duyuruda `https://foldy.lumivexsoft.com/en/` kullanın. LinkedIn Post Inspector veya Meta Sharing Debugger'da URL'yi yeniden okutun. İngilizce başlık, açıklama ve 1200 × 630 kartı kontrol edin.

Google Search Central: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap

URL Denetimi: https://support.google.com/webmasters/answer/9012289
