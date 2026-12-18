'use strict';

const messages = {
  "en": {
    "name": "English",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help",
    "close": "Close",
    "guide": "Write with your finger in blue, 1.0 mm. Take a screenshot to keep it. Nothing is saved. Reload for a blank sheet.",
    "reload": "Reload and discard",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "clean": "The download contains a blank sheet.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart."
  },
  "zh-TW": {
    "name": "繁體中文",
    "language": "語言",
    "auto": "自動偵測",
    "help": "使用說明",
    "close": "關閉",
    "guide": "用手指直接寫，固定藍色原子筆，筆寬 1.0 mm。要留就截圖，不用就重整。筆跡不會儲存。",
    "reload": "重整並丟棄筆跡",
    "installApple": "在 Safari 點「分享」→「加入主畫面」→「加入」。",
    "installAndroid": "在 Chrome 點「⋮」，選擇「安裝」或「加到主畫面」，再依畫面提示操作。",
    "download": "下載離線版 HTML",
    "clean": "下載的是空白便條紙。",
    "author": "TaiOne，諧音「臺灣」。希望你喜歡這些小工具，也因此多喜歡臺灣一點。"
  },
  "zh-CN": {
    "name": "简体中文",
    "language": "语言",
    "auto": "自动检测",
    "help": "使用说明",
    "close": "关闭",
    "guide": "用手指直接写，蓝色圆珠笔，笔宽固定为 1.0 mm。想保留就截屏，不用就刷新。笔迹不会保存。",
    "reload": "刷新并丢弃笔迹",
    "installApple": "在 Safari 中点“分享”→“添加到主屏幕”→“添加”。",
    "installAndroid": "在 Chrome 中点按“⋮”，选择“安装”或“添加到主屏幕”，再按提示操作。",
    "download": "下载离线版 HTML",
    "clean": "下载的是空白便条纸。",
    "author": "TaiOne，谐音“台湾”。希望你喜欢这些小工具，也因此多喜欢台湾一点。"
  },
  "ja": {
    "name": "日本語",
    "language": "言語",
    "auto": "自動",
    "help": "使い方",
    "close": "閉じる",
    "guide": "指で書ける青いボールペンです。太さは 1.0 mm 固定です。残すにはスクリーンショットを撮ります。自動保存されず、再読み込みで消えます。",
    "reload": "再読み込みして消去",
    "installApple": "Safari で「共有」→「ホーム画面に追加」→「追加」。",
    "installAndroid": "Chrome で「⋮」をタップし、「インストール」または「ホーム画面に追加」を選んで画面の指示に従います。",
    "download": "オフライン版 HTML を保存",
    "clean": "ダウンロードした用紙は白紙です。",
    "author": "TaiOne は「台湾」と響きが似ています。この小さなツールを気に入って、台湾のことも少し好きになってくれたらうれしいです。"
  },
  "ko": {
    "name": "한국어",
    "language": "언어",
    "auto": "자동",
    "help": "도움말",
    "close": "닫기",
    "guide": "손가락으로 쓰세요. 파란색 볼펜 굵기는 1.0 mm입니다. 보관하려면 화면을 캡처하세요. 필기는 저장되지 않으며 새로고침하면 사라집니다.",
    "reload": "새로고침하여 지우기",
    "installApple": "Safari에서 공유 → 홈 화면에 추가 → 추가를 탭하세요.",
    "installAndroid": "Chrome에서 ⋮ 메뉴를 열고 설치 또는 홈 화면에 추가를 선택한 다음 화면 안내를 따르세요.",
    "download": "오프라인 HTML 다운로드",
    "clean": "빈 메모지가 다운로드됩니다.",
    "author": "TaiOne은 대만의 영어 이름인 Taiwan과 발음이 비슷해요. 이 작은 도구들이 마음에 드셨다면 대만도 조금 더 좋아해 주시면 좋겠어요."
  },
  "es": {
    "name": "Español",
    "language": "Idioma",
    "auto": "Automático",
    "help": "Ayuda",
    "close": "Cerrar",
    "guide": "Escribe con el dedo en azul con un trazo de 1,0 mm. Haz una captura de pantalla para conservarlo. No se guarda nada. Recarga para empezar de nuevo.",
    "reload": "Recargar y borrar",
    "installApple": "En Safari, toca Compartir → Añadir a pantalla de inicio → Añadir.",
    "installAndroid": "En Chrome, abre el menú ⋮, elige Instalar o Añadir a la pantalla de inicio y sigue las instrucciones.",
    "download": "Descargar HTML sin conexión",
    "clean": "La descarga incluye una hoja en blanco.",
    "author": "TaiOne suena a Taiwán. Si te gustan estas pequeñas herramientas, espero que también le tomes un poco más de cariño a Taiwán."
  },
  "pt": {
    "name": "Português",
    "language": "Idioma",
    "auto": "Automático",
    "help": "Ajuda",
    "close": "Fechar",
    "guide": "Escreva com o dedo em azul, com traço de 1,0 mm. Faça uma captura de tela para guardar. Nada é salvo. Recarregue para começar de novo.",
    "reload": "Recarregar e apagar",
    "installApple": "No Safari, toque em Compartilhar → Adicionar à Tela de Início → Adicionar.",
    "installAndroid": "No Chrome, abra o menu ⋮, escolha Instalar ou Adicionar à tela inicial e siga as instruções.",
    "download": "Baixar HTML para uso offline",
    "clean": "O arquivo contém uma folha em branco.",
    "author": "TaiOne soa como Taiwan. Se você gostar destas pequenas ferramentas, espero que goste um pouquinho mais de Taiwan também."
  },
  "fr": {
    "name": "Français",
    "language": "Langue",
    "auto": "Automatique",
    "help": "Aide",
    "close": "Fermer",
    "guide": "Écrivez avec le doigt au stylo bleu de 1,0 mm. Faites une capture d’écran pour garder votre note. Rien n’est enregistré. Rechargez pour effacer.",
    "reload": "Recharger et effacer",
    "installApple": "Dans Safari, touchez Partager → Sur l’écran d’accueil → Ajouter.",
    "installAndroid": "Dans Chrome, ouvrez le menu ⋮, choisissez Installer ou Ajouter à l’écran d’accueil, puis suivez les instructions.",
    "download": "Télécharger le fichier HTML hors ligne",
    "clean": "Le fichier contient une feuille vierge.",
    "author": "TaiOne se prononce presque comme Taïwan. Si ces petits outils vous plaisent, j’espère qu’ils vous feront aimer Taïwan un peu plus."
  },
  "de": {
    "name": "Deutsch",
    "language": "Sprache",
    "auto": "Automatisch",
    "help": "Hilfe",
    "close": "Schließen",
    "guide": "Schreibe mit dem Finger in Blau mit 1,0 mm Strichbreite. Mach zum Aufbewahren einen Screenshot. Es wird nichts gespeichert. Neu laden löscht die Notiz.",
    "reload": "Neu laden und löschen",
    "installApple": "In Safari auf Teilen → Zum Home-Bildschirm → Hinzufügen tippen.",
    "installAndroid": "Öffne in Chrome das Menü ⋮, wähle „Installieren“ oder „Zum Startbildschirm hinzufügen“ und folge den Anweisungen.",
    "download": "HTML für die Offline-Nutzung laden",
    "clean": "Der Download enthält ein leeres Blatt.",
    "author": "TaiOne klingt wie Taiwan. Wenn dir diese kleinen Helfer gefallen, hoffe ich, dass dir auch Taiwan ein wenig mehr ans Herz wächst."
  },
  "it": {
    "name": "Italiano",
    "language": "Lingua",
    "auto": "Automatica",
    "help": "Guida",
    "close": "Chiudi",
    "guide": "Scrivi con il dito in blu con un tratto da 1,0 mm. Fai uno screenshot per conservare la nota. Nulla viene salvato. Ricarica per cancellare.",
    "reload": "Ricarica e cancella",
    "installApple": "In Safari tocca Condividi → Aggiungi alla schermata Home → Aggiungi.",
    "installAndroid": "In Chrome, apri il menu ⋮, scegli Installa o Aggiungi a schermata Home e segui le istruzioni.",
    "download": "Scarica HTML per l’uso offline",
    "clean": "Il file contiene un foglio vuoto.",
    "author": "TaiOne suona come Taiwan. Se questi piccoli strumenti ti piacciono, spero che ti facciano amare un po’ di più anche Taiwan."
  },
  "ru": {
    "name": "Русский",
    "language": "Язык",
    "auto": "Автоматически",
    "help": "Справка",
    "close": "Закрыть",
    "guide": "Пишите пальцем синей ручкой толщиной 1,0 мм. Чтобы оставить запись, сделайте снимок экрана. Запись не сохраняется и исчезнет при обновлении страницы.",
    "reload": "Обновить и стереть",
    "installApple": "В Safari нажмите «Поделиться» → «На экран Домой» → «Добавить».",
    "installAndroid": "В Chrome откройте меню ⋮, выберите «Установить» или «Добавить на главный экран» и следуйте инструкциям.",
    "download": "Скачать HTML для работы офлайн",
    "clean": "В файле будет чистый лист.",
    "author": "TaiOne созвучно слову «Тайвань». Надеюсь, если вам понравятся эти маленькие инструменты, Тайвань тоже станет вам чуточку ближе."
  },
  "tr": {
    "name": "Türkçe",
    "language": "Dil",
    "auto": "Otomatik",
    "help": "Yardım",
    "close": "Kapat",
    "guide": "Parmağınızla 1,0 mm kalınlığında mavi kalemle yazın. Saklamak için ekran görüntüsü alın. Yazı kaydedilmez. Silmek için sayfayı yenileyin.",
    "reload": "Yenile ve sil",
    "installApple": "Safari’de Paylaş → Ana Ekrana Ekle → Ekle seçeneklerine dokunun.",
    "installAndroid": "Chrome’da ⋮ menüsünü açın, Yükle veya Ana ekrana ekle seçeneğine dokunun ve talimatları izleyin.",
    "download": "Çevrimdışı HTML dosyasını indir",
    "clean": "İndirilen dosyada boş bir sayfa bulunur.",
    "author": "TaiOne, Tayvan gibi okunuyor. Umarım bu küçük araçları beğenir ve Tayvan’ı da biraz daha seversiniz."
  },
  "ar": {
    "name": "العربية",
    "language": "اللغة",
    "auto": "تلقائي",
    "help": "المساعدة",
    "close": "إغلاق",
    "guide": "اكتب بإصبعك بقلم أزرق بسُمك 1.0 مم. التقط صورة للشاشة للاحتفاظ بما كتبت. لا تُحفظ الكتابة وتختفي عند تحديث الصفحة.",
    "reload": "تحديث ومسح الكتابة",
    "installApple": "في Safari اختر مشاركة ← إضافة إلى الشاشة الرئيسية ← إضافة.",
    "installAndroid": "في Chrome، افتح قائمة ⋮ واختر «تثبيت» أو «إضافة إلى الشاشة الرئيسية»، ثم اتبع التعليمات.",
    "download": "تنزيل ملف HTML للعمل دون اتصال",
    "clean": "يحتوي الملف على ورقة فارغة.",
    "author": "يُشبه نطق TaiOne اسم تايوان. إذا أعجبتك هذه الأدوات الصغيرة، فأتمنى أن تحبّ تايوان أكثر قليلًا أيضًا."
  },
  "hi": {
    "name": "हिन्दी",
    "language": "भाषा",
    "auto": "स्वचालित",
    "help": "सहायता",
    "close": "बंद करें",
    "guide": "उँगली से 1.0 मिमी मोटे नीले पेन से लिखें। रखने के लिए स्क्रीनशॉट लें। लिखावट सेव नहीं होती। मिटाने के लिए पेज रीफ़्रेश करें।",
    "reload": "रीफ़्रेश करके मिटाएँ",
    "installApple": "Safari में शेयर करें → होम स्क्रीन पर जोड़ें → जोड़ें पर टैप करें।",
    "installAndroid": "Chrome में ⋮ मेन्यू खोलें, इंस्टॉल करें या होम स्क्रीन पर जोड़ें चुनें और निर्देशों का पालन करें।",
    "download": "ऑफ़लाइन इस्तेमाल के लिए HTML डाउनलोड करें",
    "clean": "डाउनलोड में खाली पन्ना मिलेगा।",
    "author": "TaiOne सुनने में ताइवान जैसा लगता है। उम्मीद है कि अगर आपको ये छोटे-छोटे टूल पसंद आएँ, तो ताइवान भी थोड़ा और प्यारा लगेगा।"
  },
  "bn": {
    "name": "বাংলা",
    "language": "ভাষা",
    "auto": "স্বয়ংক্রিয়",
    "help": "সহায়তা",
    "close": "বন্ধ করুন",
    "guide": "আঙুল দিয়ে ১.০ মিমি নীল কলমে লিখুন। রেখে দিতে স্ক্রিনশট নিন। লেখা সেভ হয় না। মুছতে পেজ রিফ্রেশ করুন।",
    "reload": "রিফ্রেশ করে মুছুন",
    "installApple": "Safari-তে শেয়ার → হোম স্ক্রিনে যোগ করুন → যোগ করুন চাপুন।",
    "installAndroid": "Chrome-এ ⋮ মেনু খুলুন, ইনস্টল করুন বা হোম স্ক্রিনে যোগ করুন বেছে নিন এবং নির্দেশনা অনুসরণ করুন।",
    "download": "অফলাইনে ব্যবহারের জন্য HTML ডাউনলোড করুন",
    "clean": "ডাউনলোডে খালি পাতা পাবেন।",
    "author": "TaiOne নামটি শুনতে তাইওয়ানের মতো। আশা করি এই ছোট ছোট টুলগুলো আপনার ভালো লাগলে তাইওয়ানকেও আরেকটু বেশি ভালো লাগবে।"
  },
  "id": {
    "name": "Bahasa Indonesia",
    "language": "Bahasa",
    "auto": "Otomatis",
    "help": "Bantuan",
    "close": "Tutup",
    "guide": "Tulis dengan jari memakai tinta biru setebal 1,0 mm. Ambil tangkapan layar untuk menyimpannya. Tulisan tidak disimpan dan hilang saat halaman dimuat ulang.",
    "reload": "Muat ulang dan hapus",
    "installApple": "Di Safari, ketuk Bagikan → Tambah ke Layar Utama → Tambah.",
    "installAndroid": "Di Chrome, buka menu ⋮, pilih Instal atau Tambahkan ke layar utama, lalu ikuti petunjuknya.",
    "download": "Unduh HTML untuk penggunaan offline",
    "clean": "Unduhan berisi lembar kosong.",
    "author": "TaiOne terdengar seperti Taiwan. Jika Anda menyukai alat-alat kecil ini, semoga Anda juga makin menyukai Taiwan."
  },
  "vi": {
    "name": "Tiếng Việt",
    "language": "Ngôn ngữ",
    "auto": "Tự động",
    "help": "Hướng dẫn",
    "close": "Đóng",
    "guide": "Viết bằng ngón tay với nét bút xanh 1,0 mm. Chụp màn hình để giữ lại. Chữ viết không được lưu và sẽ mất khi tải lại trang.",
    "reload": "Tải lại và xóa",
    "installApple": "Trong Safari, chạm Chia sẻ → Thêm vào MH chính → Thêm.",
    "installAndroid": "Trong Chrome, mở trình đơn ⋮, chọn Cài đặt hoặc Thêm vào màn hình chính rồi làm theo hướng dẫn.",
    "download": "Tải tệp HTML dùng ngoại tuyến",
    "clean": "Tệp tải về là một tờ giấy trắng.",
    "author": "TaiOne nghe gần giống Taiwan, tên tiếng Anh của Đài Loan. Nếu bạn thích những công cụ nhỏ này, hy vọng bạn cũng sẽ yêu Đài Loan thêm một chút."
  },
  "th": {
    "name": "ไทย",
    "language": "ภาษา",
    "auto": "อัตโนมัติ",
    "help": "วิธีใช้",
    "close": "ปิด",
    "guide": "ใช้นิ้วเขียนด้วยปากกาสีน้ำเงินขนาด 1.0 มม. ถ้าต้องการเก็บไว้ให้จับภาพหน้าจอ ระบบไม่บันทึกสิ่งที่เขียน รีเฟรชเพื่อล้างกระดาษ",
    "reload": "รีเฟรชและลบลายมือ",
    "installApple": "ใน Safari แตะแชร์ → เพิ่มไปยังหน้าจอโฮม → เพิ่ม",
    "installAndroid": "ใน Chrome ให้เปิดเมนู ⋮ เลือกติดตั้งหรือเพิ่มลงในหน้าจอหลัก แล้วทำตามคำแนะนำ",
    "download": "ดาวน์โหลด HTML สำหรับใช้ออฟไลน์",
    "clean": "ไฟล์ที่ดาวน์โหลดเป็นกระดาษเปล่า",
    "author": "TaiOne ออกเสียงคล้ายกับคำว่าไต้หวัน ถ้าคุณชอบเครื่องมือเล็ก ๆ เหล่านี้ ก็หวังว่าคุณจะชอบไต้หวันมากขึ้นอีกนิดด้วย"
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base, ...parts] = tag.toLowerCase().replaceAll('_', '-').split('-');
  if (base === 'zh') {
    if (parts.includes('hant')) return 'zh-TW';
    if (parts.includes('hans')) return 'zh-CN';
    return parts.some(part => ['tw', 'hk', 'mo'].includes(part)) ? 'zh-TW' : 'zh-CN';
  }
  if (Object.hasOwn(messages, base)) return base;
}

function detectLanguage(preferences, language) {
  const primary = preferences?.[0] || language;
  return matchLanguage(primary) || 'en';
}

if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
