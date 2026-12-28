# Foldy Web — kontrollü reklam yayını (varsayılan: KAPALI)

Tek manuel, duyarlı reklam alanı Türkçe ve İngilizce tanıtım sayfasında, akış içinde ve indirme/düzenleme butonlarından uzak. Otomatik reklamlar, açılır reklamlar, ekran üstü reklamlar, geçiş veya ödüllü reklam yok. Editör, dönüştürücü, Studio ve yönetim sayfalarında reklam scripti yok. URL sorgusu veya fragment bulunan ziyaretlerde reklam başlatılmaz. Analitik izni reklam izni değildir.

## Etkinleştirme
1. Google AdSense'te **Sites** ekranında `lumivexsoft.com` kök alan adının onay durumunu kontrol edin. Foldy alt alan adı için hesabın gösterdiği kuralları kullanın. AdMob kimliği kullanmayın. Doğrulama gerekiyorsa hesapta verilen meta etiketi veya ads.txt satırını ekleyin; uydurma kimlik kullanmayın.
2. AdSense'te yalnızca manuel Responsive Display ad unit oluşturun. Auto ads, anchor ve vignette kapalı kalsın. Kök alan adındaki ads.txt dosyası için Google hesabının sağladığı yetkili satırları kullanın. Mevcut satırları silmeyin; ayrı alt alan adı yetkilendirmesi gerekip gerekmediğini kontrol edin.
3. Privacy & messaging veya Google sertifikalı CMP'nin desteklediği entegrasyonu kurun; `__tcfapi` işlevini reklam scriptinden önce kullanılabilir kılın. CMP'nin gerçek çerez/izin ve geri alma davranışını test edin; sadece özel Foldy izin düğmesi veya yapılandırmadaki boolean değer sertifikasyon yerine geçmez. Reklam kişiselleştirme seçeneklerini hesapta yapılandırın. ABD ve diğer ilgili bölgesel gizlilik yükümlülüklerini değerlendirin. Bu hazırlık evrensel uygunluk garantisi değildir.
4. `foldy-ads-config.js` içine doğrulanmış `ca-pub-...` ve reklam birimi kimliği (data-ad-slot) ekleyin. Yalnızca onay + CMP gerçek doğrulaması sonrası `enabled` ve `certifiedCmpConfigured` değerlerini true yapın. Gizlilik sayfasındaki "reklam sağlayıcısı etkin değildir" durumunu güncelleyin. Sayfaların sürüm parametrelerini yükseltin.
5. Temiz TR ve EN tarayıcıda (masaüstü/mobil) ret ve izin akışını test edin. İzin verilmeden, belirsiz CMP durumunda, ret halinde ve araç sayfalarında Google reklam isteği olmamalı. İzin + geçerli CMP durumunda tek reklam isteği; reklam engelleyici/çevrimdışı durumda araçlar çalışır. Geri alma sonrası sayfa yenilenir ve reklam tekrar yüklenmez. CMP'nin kendi geri alma mekanizmasını ayrıca doğrulayın. Hiçbir testte gerçek reklama tıklamayın.
6. Gerçek reklam gösterimi, hesap onayı ve ad unit/cmp etkinliği doğrulanmadan "reklam geliri başladı" denmez.

Resmi kaynaklar:
- https://support.google.com/adsense/answer/12169212
- https://support.google.com/adsense/answer/9785052
- https://support.google.com/adsense/answer/9274025
- https://support.google.com/adsense/answer/13554116
- https://support.google.com/adsense/answer/1282097

Yerel otomatik kontroller: `node tests/foldy-release-regression.cjs` (ağ isteği yok, gerçek reklam verisi yok).
