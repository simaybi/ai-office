# simaybi | Ofisim

**Yapay zeka ajanlarını 3B bir ofiste bir ekip gibi yönet.**

simaybi Ofisim, kendi yapay zeka ajanlarını isim, masa ve robot karakterle bir ofise yerleştirir. Bir **Yönetici**'ye iş verirsin, o işi uzman ajanlara böler ve sırayla ya da aynı anda çalıştırır. Bir **Kalite Sorumlusu** da sonuçları inceler. Ajanlar Claude Code, Codex, Gemini veya kendi API anahtarınla çalışır. Her şey senin bilgisayarında kalır.

- 🏢 **3B ofis:** Ajanları masalarında izle, ofiste yürü, toplantı odasında ekibi topla.
- 🧭 **Yönetici:** İşi görevlere böler, doğru ajana verir, sıralı veya paralel çalıştırır.
- ✅ **Kalite Sorumlusu:** Çıktıları, token kullanımını ve süreyi değerlendirir, iyileştirme önerir.
- 🔌 **Çoklu sağlayıcı:** Claude Code, Codex CLI, Gemini CLI, OpenAI, Gemini ve Anthropic API, kendi HTTP servisin.
- 🧠 **Hafıza ve oturumlar:** Ajanlar proje kararlarını ve önceki işleri hatırlar.
- 🌍 **5 dil:** Türkçe, English, Deutsch, Français, Español.

---

## İçindekiler

1. [Kurulum](#1-kurulum)
2. [Yapay zeka hesabını bağla](#2-yapay-zeka-hesabını-bağla)
3. [Hızlı başlangıç](#3-hızlı-başlangıç)
4. [Ofiste gezinme](#4-ofiste-gezinme)
5. [Menüler ve özellikler](#5-menüler-ve-özellikler)
6. [Ayarlar](#6-ayarlar)
7. [Kendi ajanını tanımla](#7-kendi-ajanını-tanımla)
8. [Güvenlik ve gizlilik](#8-güvenlik-ve-gizlilik)
9. [Sorun giderme](#9-sorun-giderme)
10. [Gelişmiş kullanım](#10-gelişmiş-kullanım)
11. [Geliştiriciler için](#11-geliştiriciler-için)
12. [Lisans](#12-lisans)

---

## 1. Kurulum

İki yol var: hazır **masaüstü uygulaması** (önerilen) ya da **kaynak koddan** çalıştırmak. İkisi de aynı ofisi açar.

### A. Masaüstü uygulaması (önerilen)

GitHub sayfasında **Releases** bölümünü aç ve son sürümün **Assets** listesinden işletim sistemine uygun dosyayı indir. Python veya başka bir şey kurman gerekmez, hepsi paketin içinde.

| Sistem | İndirilecek dosya |
| --- | --- |
| **Linux** (Ubuntu/Debian, x64) | `simaybi-ofisim-…-linux-x64.deb` |
| **Windows** (x64) | `simaybi-ofisim-…-win32-x64.zip` |
| **macOS** (Apple Silicon: M1, M2, M3…) | `simaybi-ofisim-…-darwin-arm64.zip` |
| **macOS** (Intel) | `simaybi-ofisim-…-darwin-x64.zip` |

> Mac'inin hangisi olduğunu öğrenmek için sol üstteki **Apple menüsü → Bu Mac Hakkında**'ya bak. "Çip: Apple" yazıyorsa Apple Silicon, "İşlemci: Intel" yazıyorsa Intel.

<details open>
<summary><b>🐧 Linux</b></summary>

İndirdiğin klasörde bir terminal aç:

```bash
sudo apt install ./simaybi-ofisim-*-linux-x64.deb
```

Ardından uygulama menüsünden **simaybi | Ofisim**'i aç ya da terminalde `simaybi-ofisim` yaz.
Kaldırmak için: `sudo apt remove simaybi-ofisim`

</details>

<details open>
<summary><b>🪟 Windows</b></summary>

1. ZIP dosyasına sağ tıkla → **Tümünü ayıkla** ve bir klasör seç (örneğin `Belgeler`).
2. Çıkan klasördeki `simaybi-ofisim.exe` dosyasını çalıştır.
3. "Windows bilgisayarınızı korudu" uyarısı çıkarsa **Ek bilgi** → **Yine de çalıştır**'ı seç. Uygulama imzasız olduğu için bu uyarı yalnızca ilk açılışta çıkar.

</details>

<details open>
<summary><b>🍎 macOS</b></summary>

1. ZIP dosyasına çift tıkla. `simaybi-ofisim.app` çıkar.
2. `simaybi-ofisim.app`'i **Uygulamalar** klasörüne sürükle.
3. Uygulama imzasız olduğu için macOS ilk açılışta onu engeller. **Terminal**'i aç ve şu iki satırı çalıştır:
   ```bash
   xattr -cr /Applications/simaybi-ofisim.app
   codesign --force --deep --sign - /Applications/simaybi-ofisim.app
   ```
   İlk satır internetten indirildi işaretini kaldırır. İkinci satır uygulamayı yalnızca bu Mac için yerel olarak imzalar.
4. Uygulamayı **Uygulamalar** klasöründen aç.

</details>

**İndirdiğin dosyayı doğrula (isteğe bağlı).** Release sayfasındaki `SHA256SUMS` dosyasını paketle aynı klasöre indir ve çalıştır:

```bash
sha256sum -c SHA256SUMS --ignore-missing     # Linux
shasum -a 256 -c SHA256SUMS --ignore-missing  # macOS
```

Windows'ta PowerShell ile `Get-FileHash .\simaybi-ofisim-*.zip` yazıp çıkan değeri `SHA256SUMS` dosyasındakiyle karşılaştır. `OK` ya da aynı değer, dosyanın bozulmadan indiğini gösterir.

### B. Kaynak koddan çalıştırma

**Gerekenler:** Python 3.10 veya üzeri.

```bash
git clone <depo-adresi>
cd <depo-klasörü>
python3 office_server.py
```

Ardından tarayıcıda **http://127.0.0.1:8765** adresini aç. Durdurmak için terminalde `Ctrl+C`.

Sunucuyu başlatırken kullanabileceğin seçenekler:

| Seçenek | Ne yapar |
| --- | --- |
| `--port 8765` | Sunucunun portunu değiştirir. |
| `--agents-dir ~/ajanlarim` | Ajan dosyalarını `agents/` yerine bu klasörden okur. |
| `--cli-workspace ~/projem` | CLI ajanlarının bu proje klasöründe çalışmasını sağlar. ([Güvenlik](#8-güvenlik-ve-gizlilik) bölümünü oku.) |
| `--terminal-activity` | Terminaldeki ajanların durumunu ofiste göstermek için olay köprüsünü açar. ([Gelişmiş kullanım](#terminal-görevlerini-ofiste-göster)) |

---

## 2. Yapay zeka hesabını bağla

Ajanların çalışması için en az bir yapay zeka hesabı bağlamalısın. Hazırsa sağ üstteki **Yapay zekanı bağla** menüsünden durumunu kontrol edebilirsin.

### Seçenek 1: Abonelik hesabı (CLI)

Bilgisayarında kurulu bir komut satırı aracını, kendi aboneliğinle kullanır. API anahtarı gerekmez.

| Araç | Kurulum ve giriş | Ofiste seçilecek sağlayıcı |
| --- | --- | --- |
| **Claude Code** | [Kurulum](https://code.claude.com/docs/en/setup). Terminalde `claude` çalıştırıp giriş yap. | **Claude Code · CLI** |
| **Codex CLI** | [Kurulum](https://learn.chatgpt.com/docs/codex/cli). `codex login` ile ChatGPT hesabına gir ya da ofiste **ChatGPT ile giriş yap**'ı kullan. | **Codex CLI · Yerel oturum** |
| **Gemini CLI** | [Kurulum](https://geminicli.com/docs/get-started/installation/). Terminalde `gemini` çalıştırıp Google hesabınla gir ya da ofiste **Google ile giriş yap / doğrula**'yı kullan. | **Gemini CLI · Yerel oturum** |

Ofis bu araçları sistem yolunda, `~/.local/bin`, `~/.nvm` ve VS Code eklentilerinde arar. Bulamazsa [Sorun giderme](#9-sorun-giderme) bölümüne bak.

> Claude Code'u API anahtarı olmadan, kendi oturumunla kullanırken bu kullanımın [Anthropic koşullarına](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use) uygunluğu senin sorumluluğundadır. Ofis giriş belirteçlerini okumaz.

### Seçenek 2: API anahtarı

| Sağlayıcı | Ayar adı |
| --- | --- |
| OpenAI / GPT | `OPENAI_API_KEY` |
| Google Gemini | `GEMINI_API_KEY` |
| Anthropic Claude | `ANTHROPIC_API_KEY` |

Anahtarı nereye yazacağın kurulum yoluna göre değişir:

- **Masaüstü uygulaması:** Üst menüden **Ofis → Bağlantı dosyası klasörünü aç**'ı seç. Açılan klasördeki `baglantilar.env` dosyasında ilgili satırın başındaki `#` işaretini kaldır ve anahtarı yaz. Uygulamayı kapatıp yeniden aç.
  ```ini
  ANTHROPIC_API_KEY=buraya-anahtarın
  ```
- **Kaynak kod:** Anahtarı sunucuyu başlattığın terminalde ayarla:
  ```bash
  export ANTHROPIC_API_KEY=buraya-anahtarın
  python3 office_server.py
  ```

Anahtarlar yalnızca senin bilgisayarında durur. Tarayıcıya veya ajan çıktılarına gitmez.

### İzin

Bir hesabı ilk kez kullanırken ofis **izin ister**. İzin verdiğinde görevler o hesabın abonelik hakkından ya da API kullanımından düşer, talimatlar ve görev metni o sağlayıcıya gönderilir. İzin vermeden hiçbir görev çalışmaz. **Yapay zekanı bağla → İznimi geri al** ile istediğin zaman geri alabilirsin.

---

## 3. Hızlı başlangıç

1. **Ofisi aç.** Temiz kurulumda **Yönetici** ve **Kalite Sorumlusu** hazır gelir.
2. **Yöneticiye hesap bağla.** **Ekip** panelinden Yönetici'nin **Ayarlar**'ını aç ve **Model ve efor → Sağlayıcı** bölümünden bağladığın hesabı seç.
3. **Ekibini kur.** **Çalışanlar** menüsünden uzman ajan ekle. Üç yolun var:
   - **Yönetici ile hazırla:** Ajanın ne yapacağını tek cümleyle yaz, Yönetici talimatını senin için hazırlasın.
   - **Hesaplardaki ajanları bul:** Bilgisayarındaki Claude Code, Codex ve Gemini ajanlarını bulup ekler.
   - **Klasörden bul:** Seçtiğin bir proje klasöründeki `.claude/agents`, `.codex/agents` ve `.gemini/agents` tanımlarını listeler.
   - **Dosya seç / Klasör seç:** Hazır bir ajan dosyasını içe aktarır. ([Ajan dosyası biçimi](#7-kendi-ajanını-tanımla))
4. **Yöneticiye iş ver.** Yönetici etiketine tıkla ve bir brif yaz, örneğin: *"Bu haftanın konusunu araştır, bir video senaryosu yaz ve başlık önerileri çıkar."*
5. **Planı onayla.** Yönetici hangi ajanın neyi, hangi sırayla yapacağını gösterir. **Planı çalıştır**'a basana kadar hiçbir şey başlamaz.

---

## 4. Ofiste gezinme

| Görünüm | Kontroller |
| --- | --- |
| **Kuş bakışı** (varsayılan) | Sürükleyerek döndür, fare tekerleğiyle yakınlaş. Bir robota veya isim etiketine tıklayınca kamera yaklaşır ve ajan paneli açılır. |
| **Yürü** | `W` `A` `S` `D` ile yürü, fareyle etrafa bak. Bir ajana yaklaşıp `E`'ye bas. `Esc` fareyi bırakır. Telefonda ekrandaki yön düğmelerini kullan. |
| **Yönetim** | Bulunduğun yerden Yönetici'nin sohbetini açar. |

Ofisteki önemli noktalar:

- **Masalar:** Her ajanın bir masası var. Yeni ajanlar sıradaki boş masaya oturur, ofis dolunca yeni bir masa sırası eklenir. Görevdeyken robotlar klavyede yazar.
- **Toplantı Odası:** Camlı oda. Ekibi bir gündem üzerinde toplar.
- **Fikir Köşesi:** Sağ duvardaki **Fikir Panosu**.
- **Kahve köşesi:** Sehpadaki lambaya tıklayarak açık ve koyu tema arasında geçersin.

---

## 5. Menüler ve özellikler

### Üst çubuk

| Menü | İçindekiler |
| --- | --- |
| **Ekip** | Ofisteki ajanların listesi ve durumları, **Arşiv** (kaynaklar ve notlar), yedekleme. |
| **Görevler** | Süren ve biten görevler, **Bugünkü kullanım** (tamamlanan işler ve token sayıları). |
| **Çalışanlar** | Ajan ekleme, bulma, içe aktarma ve ofisten çıkarma. |
| **Yapay zekanı bağla** | Hesap bağlantılarının durumu, giriş düğmeleri ve izinler. |
| **Koyu tema / Açık tema** | Temayı değiştirir. |
| **Dil** | Türkçe, English, Deutsch, Français, Español. |

Masaüstü uygulamasının **Ofis** menüsünde ayrıca **Bağlantı dosyası klasörünü aç** ve **Masaüstüne kısayol ekle** seçenekleri bulunur.

### 🧭 Yönetici

Yönetici işi planlar ama kendisi çalıştırmaz. Kararı her zaman sen verirsin.

- **Plan:** Brifi en fazla üç ajana böler. Her görevin altında **"Neden bu ajan"** gerekçesi yazar. Ajanı önce uzmanlığa, eşit uyumda daha az token harcayana göre seçer.
- **Sıralı ve paralel çalışma:** Bir görev diğerinin çıktısına ihtiyaç duyuyorsa onu bekler ve bitince o çıktıyla otomatik başlar. Bağımsız görevler aynı anda çalışır. Örnek: *araştırma → senaryo* sıralı, *küçük resim fikirleri* paralel.
- **Bir ajan başarısız olursa:** Hiçbir şey kendiliğinden yapılmaz. **Yeniden dene**, **Başka ajana ver** veya **Vazgeç** seçeneklerinden birini sen seçersin. Ona bağlı görevler bu sürede bekler.
- **Soru sor:** *"Ekip durumu nedir?"* ya da *"Gün sonu özeti"* yazarak durum raporu alabilirsin.
- **Çalışan oluştur:** Yönetici'ye yeni bir ajanın talimatını yazdırabilirsin.
- **Ekip ve abonelik kullanımı:** Abonelik kotasının doluluğunu ve ajan başına token kullanımını gösterir. Bir sağlayıcı %80'i geçerse Yönetici dar işleri başka sağlayıcıdaki uygun ajana verebilir. Hiçbir ajanın modelini düşürmez.
- **Karar günlüğü:** Planları, gerekçeleri, hataları ve verdiğin kararları saklar.

### 🤖 Ajan paneli

Bir ajana tıkladığında açılan yan panel:

| Bölüm | Ne işe yarar |
| --- | --- |
| **Görev kutusu** | Ajana doğrudan iş ver. **Hazır görevler** ajanın uzmanlığına göre taslaklar önerir. |
| **Oturum** | Bir video veya proje için oturum aç. Ajan o oturumdaki önceki işlerini hatırlar ve sohbet gibi devam eder. **Oturumsuz** görevler tek seferliktir. |
| **Model ve efor** | Sağlayıcı, model ve düşünme eforu. Her ajan için ayrı kaydedilir. |
| **Çalışma modu** | **Plan:** Ajan sadece yanıt yazar. **Kod:** Ajan seçtiğin proje klasöründe dosya düzenleyebilir. (Ayrıntı aşağıda) |
| **Talimat dosyası** | Ajanın talimatını gör, düzenle, dosyadan yükle veya indir. |
| **Skill'ler** | Ajana hazır bir beceri ekle ya da kendi `SKILL.md` dosyanı yükle. |
| **Hafıza** | Ajanın hatırlaması gereken proje kararları ve tercihler. Bir sonuçtan **Hafızaya al** ile not çıkarabilirsin. |
| **Token kullanımı** | Günlük, haftalık, aylık ve tüm zamanlar. |
| **Durdur** | Süren görevi ve alt süreçlerini sonlandırır. |

**Kalıcı kurallar.** Görev kutusuna ayrı bir satırda `Kalıcı kural: Video başlıklarında emoji kullanma.` yazarsan kural o ajanın sonraki tüm görevlerine eklenir. Yönetici'ye `Ekip kuralı: …` yazarsan tüm ekibe uygulanır. Kuralları **Hafıza** panelinden düzenleyip silebilirsin. Tek seferlik bir istisna için görevde `Sadece bu görevde …` yaz.

#### Çalışma modu: Plan ve Kod

CLI ajanlarında (Claude Code, Codex, Gemini) **Kod** modunu açmak için ajan panelinde **Proje klasörü seç…**'e bas, klasörü ve yetkiyi seç ve **İzin ver**'e tıkla. Klasör seçilmezse ajan Plan modunda kalır.

| Yetki | Ajan ne yapabilir |
| --- | --- |
| **Yalnızca dosya düzenleme** | Klasördeki dosyaları düzenler, komut çalıştıramaz. |
| **Düzenleme + güvenli komutlar** | `git status`, `ls`, `grep`, `npm test`, `pytest` gibi güvenli komutları da çalıştırır. |
| **Düzenleme + komutlar için sor** | Listede olmayan bir komut gerektiğinde görev durur ve sana sorar. (Yalnızca Claude Code'da. Diğerlerinde güvenli komutlar gibi çalışır.) |
| **Düzenleme + tüm komutlar** | Her komutu çalıştırabilir. Risk onayı gerekir. Yalnızca güvendiğin projelerde kullan. |

Görev bitince eklenen, değişen ve silinen dosyalar listelenir. Önemli projelerde önce Git ile yedek al. Ev klasörünün kendisi, sistem klasörleri ve `~/.ssh` gibi hesap klasörleri seçilemez.

### 🤝 Toplantı Odası ve kalite

1. **Toplantı Odası** etiketine tıkla, bir gündem yaz ve en fazla altı ajanı davet et.
2. Her katılımcı gündemi kendi uzmanlığıyla analiz eder. Çıktıları okuyabilir veya **Yöneticiye aktar** ile ortak bir taslakta toplayabilirsin.
3. **Kalite ve performans** bölümünde incelenecek çıktıları seç ve **Kaliteyi değerlendir**'e bas. Kalite Sorumlusu görev uyumu, doğruluk ve kullanılabilirlik açısından değerlendirir. Her iş için ölçülebilir bir öneri verir.
4. **Güncel gelişmeleri tara** ekibin alanındaki son 90 günün yeniliklerini kaynaklarıyla getirir. Bu özellik için Codex CLI veya OpenAI API gerekir.
5. **Toplantıyı bitir** ile ajanlar masalarına döner.

### 💡 Fikir Köşesi

Panodaki post-itler son fikirleri gösterir. Yeni not yazabilir, bir görev sonucunu **Panoya ekle** ile kaydedebilir ya da ajana `Panoya ekle: …` yazabilirsin. Kaydederken model çağrılmaz, token harcanmaz.

### 📚 Arşiv: kaynaklar ve notlar

**Ekip → Arşiv**'e transkript veya kaynak notu (TXT/Markdown) ekle. Görev panelindeki **Görev bağlamı** seçeneği arşivin göreve nasıl ekleneceğini belirler:

- **İlgili notlar ve pasajlar** (varsayılan): Yalnızca görevle eşleşen bölümler eklenir.
- **Yalnızca kısa notlar:** En az token harcar.
- **Tam temiz kaynak:** Belgenin tamamı eklenir.

Aynı görev aynı ajan ve aynı ayarlarla daha önce yapıldıysa ofis kayıtlı sonucu açar. Böylece token harcanmaz. Yeni çağrı istersen **Yeniden çalıştır**'a bas.

### 👥 Çalışanları yönetme

- **Ekle:** **Çalışanlar** menüsündeki **Yönetici ile hazırla**, **Hesaplardaki ajanları bul**, **Klasörden bul** veya **Dosya seç / Klasör seç**.
- **Çıkar:** **Çalışanlar → Ofisteki çalışanlar** listesinde **Çıkar**'a ya da Ekip panelindeki **×**'e bas. Geçmiş görevler silinmez. Yerel klasörden gelenler **Çıkarılan çalışanlar** bölümünden geri getirilebilir.
- Yönetici ve Kalite Sorumlusu her ofiste hazır gelir ve çıkarılamaz.

### 💾 Yedekleme

**Ekip → Yedekleme → Yedeği indir** ajanlarını, ayarlarını, skill'lerini, notlarını, toplantılarını, token kayıtlarını ve fikir panosunu tek dosyaya kaydeder. Başka bir bilgisayarda **Yedek dosyası seç → Yedeği geri yükle** ile taşıyabilirsin. API anahtarları yedeğe girmez.

---

## 6. Ayarlar

Masaüstünde bu ayarlar `baglantilar.env` dosyasına yazılır (**Ofis → Bağlantı dosyası klasörünü aç**). Kaynak koddan çalıştırırken terminalde ortam değişkeni olarak ayarlanır. Değişiklikten sonra uygulamayı yeniden başlat.

| Ayar | Ne yapar |
| --- | --- |
| `ANTHROPIC_API_KEY` · `OPENAI_API_KEY` · `GEMINI_API_KEY` | Sağlayıcı API anahtarları. |
| `SIMAYBI_CLAUDE_LOGIN=1` | Claude Code'u API anahtarı yerine yerel oturumla kullanır. İzin penceresinde Claude Code'a izin vermek de aynı işi görür. |
| `SIMAYBI_CLAUDE_LIGHT=0` | Claude Code hafif modunu kapatır. Hafif mod, proje klasörü olmayan görevlerde gereksiz araç tanımlarını göndermez. Ölçümde aynı görev yaklaşık 20.000 yerine 2.400 girdi tokenı harcadı. |
| `SIMAYBI_CLAUDE_EXECUTABLE` · `SIMAYBI_CODEX_EXECUTABLE` · `SIMAYBI_GEMINI_EXECUTABLE` | Ofis CLI aracını bulamazsa çalıştırılabilir dosyanın tam yolu. |
| `SIMAYBI_CLAUDE_SONNET_MODEL` (`HAIKU`, `OPUS`, `INHERIT`) | İçe aktarılan ajanlardaki `sonnet` gibi kısa adları Anthropic API model kimliğine eşler. |
| `SIMAYBI_AGENTS_DIR` | Ajan dosyalarının okunacağı klasör. |
| `SIMAYBI_CLI_WORKSPACE` | CLI ajanlarının çalışacağı proje klasörü. |
| `SIMAYBI_AGENT_URL` · `SIMAYBI_AGENT_TOKEN` | Kendi HTTP ajan servisinin adresi ve isteğe bağlı erişim jetonu. ([Gelişmiş kullanım](#kendi-http-servisini-bağla)) |

Eski sürümlerdeki `VARDIYA_` ile başlayan ayar adları da çalışmaya devam eder.

---

## 7. Kendi ajanını tanımla

Ajanlar JSON, Markdown, YAML, TOML veya TXT dosyası olabilir. `agents/` klasörüne koyduğun dosyalar ofis açılırken okunur. Elle yenilemek için **Çalışanlar → Yerel ajan klasörünü tara**'yı kullan.

```json
{
  "name": "Ada",
  "role": "Bülten Yazarı",
  "room": "article",
  "provider": "claude-code",
  "model": "sonnet",
  "instructions": "Verilen konudan üç paragraflık bir Türkçe bülten taslağı çıkar.",
  "color": "#e5a0be",
  "style": "round",
  "face": "happy"
}
```

| Alan | Seçenekler |
| --- | --- |
| `provider` | `claude-code`, `codex`, `gemini-cli`, `openai`, `gemini`, `claude`, `custom` |
| `room` | `studio`, `article`, `social`, `youtube`, `dub`, `data`, `ideas`, `editor`, `research`, `roadmap`. Boş bırakılırsa rolden seçilir. |
| `style` (gövde) | `square`, `round`, `visor`, `ears` |
| `face` (yüz) | `smile`, `wink`, `happy`, `sleepy` |

- Bir dosyada birden fazla ajan tanımlamak için bir dizi ya da `{"agents": [ … ]}` kullan.
- **Markdown** dosyasında isteğe bağlı YAML üst bilgisi ve altında talimat metni bulunur. Claude Code ajan dosyaları doğrudan çalışır.
- Ad verilmezse dosya adı robotun adı olur.
- Skill bağlamak için `skillIds` alanını kullan.

Yönetici ve Kalite Sorumlusu'nun talimatları [`.claude/agents/`](.claude/agents/) klasöründedir. Diğer dillerdeki sürümleri `ui/roles/<dil>/` altında bulunur. Bu dosyaları düzenleyerek iki rolün davranışını değiştirebilirsin. Aynı dosyalarla Claude Code'da da çalışabilirsin: `claude --agent ofis-yonetici`.

---

## 8. Güvenlik ve gizlilik

- **Yalnızca yerel:** Sunucu sadece `127.0.0.1` üzerinde çalışır. Başka bilgisayarlardan ve başka sitelerden gelen istekler reddedilir.
- **Verilerin bilgisayarında:** Ajanlar, ayarlar, notlar ve görev geçmişi tarayıcı kaydında ya da uygulamanın yerel klasöründe tutulur. Yalnızca görev başlattığında, seçtiğin sağlayıcıya talimat, görev metni ve seçtiğin arşiv içeriği gönderilir.
- **Sırlar korunur:** CLI araçlarına yalnızca izin verilen ortam değişkenleri geçer. Ajan çıktılarında görünen API anahtarları ve özel anahtarlar maskelenir. Claude Code'a `.env`, `~/.ssh`, `~/.aws` ve benzeri klasörleri okumaması söylenir.
- **Metin görevleri güvenli modda:** Proje klasörü verilmeyen görevlerde CLI'ların dosya ve komut araçları kapalıdır.
- **Proje klasörü açıkken dikkat:** `--cli-workspace` veya Kod modu açıkken ajanlar senin kullanıcı hesabının okuyabildiği dosyalara erişebilir. İnternetten indirdiğin ajan dosyalarının talimatlarını eklemeden önce oku.
- **Gemini CLI** plan modunda da salt okunur dosya araçlarını kullanabilir. Güvenmediğin metinlerle Gemini ajanı çalıştırma.
- **Canlı web araması** açıkken Codex arama sorgularıyla dışarıya veri gönderebilir.
- **Yayın, e-posta ve ödeme** hiçbir ajana verilmez. Ajan çıktıları her zaman taslak olarak kalır.

---

## 9. Sorun giderme

| Sorun | Çözüm |
| --- | --- |
| **"Claude Code / Codex / Gemini bulunamadı"** | Araç terminalde çalışıyorsa `which claude` (Windows: `where claude`) ile yolunu bul. Bu yolu `baglantilar.env` dosyasına `SIMAYBI_CLAUDE_EXECUTABLE=/tam/yol` olarak ekle ve uygulamayı yeniden aç. |
| **Görev başlamıyor** | **Yapay zekanı bağla** menüsünden hesabın bağlı olduğunu ve izin verdiğini kontrol et. Ajanın **Ayarlar**'ında sağlayıcının seçili olduğundan emin ol. |
| **"Yerel ofis bağlantısı yanıt vermedi"** | Masaüstü uygulamasını kapatıp yeniden aç. Kaynak koddan çalışıyorsan `python3 office_server.py`'nin hâlâ açık olduğunu kontrol et. |
| **API anahtarı işe yaramıyor** | `baglantilar.env` dosyasında satırın başında `#` kalmadığından emin ol ve uygulamayı tamamen kapatıp yeniden aç. |
| **3B ofis görünmüyor** | Ofis WebGL2 kullanır. Tarayıcının ve ekran kartı sürücüsünün güncel olduğundan emin ol. |
| **macOS: "hasarlı" veya "açılamıyor" uyarısı** | [macOS kurulumundaki](#a-masaüstü-uygulaması-önerilen) 3. adımdaki iki komutu çalıştır. |
| **Linux: kurulumda bağımlılık hatası** | `sudo apt install ./…deb` komutunu kullan (`dpkg -i` eksik paketleri kurmaz). Hata sürerse önce `sudo apt update` çalıştır. |
| **Uygulama ikinci kez açılmıyor** | Aynı anda yalnızca bir ofis penceresi açılabilir. Açık olan pencere öne gelir. |

---

## 10. Gelişmiş kullanım

### Terminal görevlerini ofiste göster

Terminalde çalıştırdığın ajanların durumunu ofiste görmek için sunucuyu `python3 office_server.py --terminal-activity` ile başlat. Ajan panelindeki **İstek bekliyor** bölümünde terminal için ajan kimliği görünür. Terminal aracının görev başlangıç ve bitiş kancalarından şu bildirimleri gönder:

```bash
# Görev başladı
curl -fsS http://127.0.0.1:8765/api/activity -H 'Content-Type: application/json' \
  --data '{"agent":"local:ornek.json:ajan-kimligi","session":"video-1","status":"running","model":"model-adi"}'

# Görev bitti
curl -fsS http://127.0.0.1:8765/api/activity -H 'Content-Type: application/json' \
  --data '{"agent":"local:ornek.json:ajan-kimligi","session":"video-1","status":"idle"}'
```

Her eşzamanlı iş için farklı bir `session` kullan. Uzun işlerde `running` bildirimini üç dakikadan önce yenile, yoksa oturum görünümden düşer. Terminalin içeriği ofise gönderilmez.

### Kendi HTTP servisini bağla

`SIMAYBI_AGENT_URL` ayarını yap ve ajanın sağlayıcısını **Özel bağlantı** seç. **Bağlı ajan kimliği** alanına servisindeki ajanın kimliğini yaz.

- Ofis şu isteği gönderir: `POST {"id": "…", "agent": "…", "instructions": "…", "task": "…", "context": "…"}`. `context` alanında, varsa arşivden seçilen metin bulunur.
- Servisin şu yanıtı dönmeli: `{"text": "Ajan çıktısı"}`. İstersen `"model"` ve `"usage": {"input": 120, "output": 45, "total": 165}` alanlarını da ekleyebilirsin.
- `SIMAYBI_AGENT_TOKEN` ayarlıysa istek `Authorization: Bearer …` başlığıyla gönderilir.

---

## 11. Geliştiriciler için

### Proje yapısı

| Dosya / klasör | Görevi |
| --- | --- |
| `office_server.py` | Yerel sunucu. Ajanları çalıştırır, sağlayıcılara bağlanır, izinleri ve kayıtları yönetir. |
| `office_events.py` | Terminal etkinlik köprüsü. |
| `index.html` | Ofis arayüzünün ana sayfası. |
| `ui/` | Arayüz kodu, 3B sahne, stiller, çeviriler (`locale-*.js`) ve rol talimatlarının çevirileri (`roles/`). |
| `.claude/agents/` | Yönetici ve Kalite Sorumlusu talimatları. |
| `agents/` | Ofisin açılışta okuduğu ajan dosyaları. |
| `desktop/` | Masaüstü uygulaması (Electron) ve paketleme betiği. |

### Masaüstü paketlerini derleme

**Gerekenler:** Node.js 22.12 veya üzeri, Python 3.10 veya üzeri.

```bash
npm --prefix desktop ci --ignore-scripts
npm --prefix desktop run build            # bu bilgisayarın sistemi için
npm --prefix desktop run build -- linux-x64   # ya da: win32-x64, darwin-arm64, darwin-x64, all
```

Paketler ve `SHA256SUMS` özet dosyası `downloads/` klasörüne yazılır. İlk derleme Electron ve Python çalışma zamanını indirir (yaklaşık 600 MB) ve `.desktop-cache/` klasöründe saklar.

`.deb` paketi yalnızca Linux'ta üretilir. macOS paketleri Linux'ta da derlenebilir ama imzasız olur. Kullanıcılar bu yüzden kurulumda `codesign` adımını uygular. macOS'ta derlenen paketler otomatik olarak yerel imza alır. Sürüm numarası `desktop/package.json` içindeki `version` alanından alınır.

### Yayınlama

Kaynak kodu depoya gönder. Kurulum paketlerini ve `SHA256SUMS` dosyasını ise GitHub'da yeni bir **Release** oluşturup **Assets** bölümüne yükle. `downloads/`, `.desktop-cache/` ve `node_modules/` klasörleri `.gitignore` ile depo dışında tutulur. Kişisel ajanların, yedeklerin ve `baglantilar.env` dosyası da depoya girmez.

---

## 12. Lisans

simaybi Ofisim, **[PolyForm Noncommercial 1.0.0](LICENSE)** lisansıyla paylaşılır.

| | |
| --- | --- |
| ✅ **Serbest** | Kişisel kullanım, öğrenme, araştırma, hobi projeleri. Okul, kamu kurumu ve kâr amacı gütmeyen kuruluşlarda kullanım. Kodu değiştirmek ve ticari olmayan amaçla paylaşmak. |
| 📝 **Zorunlu** | Kodu ya da bir kısmını paylaşırken [LICENSE](LICENSE) dosyasını veya bağlantısını ve en üstteki `Required Notice:` satırını (telif sahibi: simaybi) korumak. |
| 💼 **İzin gerekir** | Her türlü ticari kullanım: bir şirkette iş için kullanmak, ücretli bir ürüne veya hizmete eklemek, satmak. Ticari lisans için GitHub üzerinden **Issues** bölümünde bir konu açarak iletişime geç. |

Bu özet bilgilendirme amaçlıdır. Bağlayıcı olan, [LICENSE](LICENSE) dosyasındaki İngilizce metindir.

