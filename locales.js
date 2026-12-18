'use strict';

const messages = {
  "en": {
    "name": "English",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help",
    "close": "Close",
    "guide": "Write with your finger in blue, 1.0 mm. Take a screenshot to keep it. The bin clears the page instantly. Tap the arrow within 3 seconds to restore it. One small tap is OK. A longer stroke or a second touch ends undo. Reloading erases everything.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "clean": "The download contains a blank sheet.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "discard": "Discard",
    "undo": "Undo discard"
  },
  "zh-TW": {
    "name": "繁體中文",
    "language": "語言",
    "auto": "自動偵測",
    "help": "使用說明",
    "close": "關閉",
    "guide": "用手指寫，固定藍色原子筆，筆寬 1.0 mm。想保留就截圖。點垃圾桶立即清空，3 秒內按旁邊的箭頭可還原。誤碰一下仍可還原，第一筆寫長或開始第二筆就不能還原。重整會全部清空。",
    "installApple": "在 Safari 點「分享」→「加入主畫面」→「加入」。",
    "installAndroid": "在 Chrome 點「⋮」，選擇「安裝」或「加到主畫面」，再依畫面提示操作。",
    "download": "下載離線版 HTML",
    "clean": "下載的是空白便條紙。",
    "author": "TaiOne，諧音「臺灣」。希望你喜歡這些小工具，也因此多喜歡臺灣一點。",
    "discard": "丟棄",
    "undo": "還原丟棄的便條"
  },
  "zh-CN": {
    "name": "简体中文",
    "language": "语言",
    "auto": "自动检测",
    "help": "使用说明",
    "close": "关闭",
    "guide": "用手指写，蓝色圆珠笔，笔宽 1.0 mm。想保留就截屏。点垃圾桶立即清空，3 秒内点旁边的箭头可恢复。误碰一下仍可恢复，第一笔写长或开始第二笔后就不能恢复。刷新会全部清空。",
    "installApple": "在 Safari 中点“分享”→“添加到主屏幕”→“添加”。",
    "installAndroid": "在 Chrome 中点按“⋮”，选择“安装”或“添加到主屏幕”，再按提示操作。",
    "download": "下载离线版 HTML",
    "clean": "下载的是空白便条纸。",
    "author": "TaiOne，谐音“台湾”。希望你喜欢这些小工具，也因此多喜欢台湾一点。",
    "discard": "丢弃",
    "undo": "撤销清空"
  },
  "ja": {
    "name": "日本語",
    "language": "言語",
    "auto": "自動",
    "help": "使い方",
    "close": "閉じる",
    "guide": "指で書く青いボールペンです（1.0 mm）。残すにはスクリーンショットを撮ります。ごみ箱で即消去し、3秒以内なら矢印で元に戻せます。軽く一度触れても大丈夫ですが、長く線を引くか2画目を書き始めると戻せません。再読み込みですべて消えます。",
    "installApple": "Safari で「共有」→「ホーム画面に追加」→「追加」。",
    "installAndroid": "Chrome で「⋮」をタップし、「インストール」または「ホーム画面に追加」を選んで画面の指示に従います。",
    "download": "オフライン版 HTML を保存",
    "clean": "ダウンロードした用紙は白紙です。",
    "author": "TaiOne は「台湾」と響きが似ています。この小さなツールを気に入って、台湾のことも少し好きになってくれたらうれしいです。",
    "discard": "消去",
    "undo": "消去を取り消す"
  },
  "ko": {
    "name": "한국어",
    "language": "언어",
    "auto": "자동",
    "help": "도움말",
    "close": "닫기",
    "guide": "손가락으로 쓰는 1.0 mm 파란색 펜입니다. 보관하려면 화면을 캡처하세요. 휴지통을 누르면 바로 지워지고 3초 안에 화살표로 복원할 수 있습니다. 살짝 한 번 닿아도 괜찮지만 길게 긋거나 두 번째 획을 시작하면 복원할 수 없습니다. 새로고침하면 모두 사라집니다.",
    "installApple": "Safari에서 공유 → 홈 화면에 추가 → 추가를 탭하세요.",
    "installAndroid": "Chrome에서 ⋮ 메뉴를 열고 설치 또는 홈 화면에 추가를 선택한 다음 화면 안내를 따르세요.",
    "download": "오프라인 HTML 다운로드",
    "clean": "빈 메모지가 다운로드됩니다.",
    "author": "TaiOne은 대만의 영어 이름인 Taiwan과 발음이 비슷해요. 이 작은 도구들이 마음에 드셨다면 대만도 조금 더 좋아해 주시면 좋겠어요.",
    "discard": "지우기",
    "undo": "지우기 취소"
  },
  "es": {
    "name": "Español",
    "language": "Idioma",
    "auto": "Automático",
    "help": "Ayuda",
    "close": "Cerrar",
    "guide": "Escribe con el dedo en azul (1,0 mm). Haz una captura para guardar. La papelera borra al instante. Pulsa la flecha en 3 segundos para recuperar la nota. Un toque leve no afecta, pero un trazo largo o un segundo toque anula la opción. Recargar borra todo.",
    "installApple": "En Safari, toca Compartir → Añadir a pantalla de inicio → Añadir.",
    "installAndroid": "En Chrome, abre el menú ⋮, elige Instalar o Añadir a la pantalla de inicio y sigue las instrucciones.",
    "download": "Descargar HTML sin conexión",
    "clean": "La descarga incluye una hoja en blanco.",
    "author": "TaiOne suena a Taiwán. Si te gustan estas pequeñas herramientas, espero que también le tomes un poco más de cariño a Taiwán.",
    "discard": "Borrar",
    "undo": "Deshacer borrado"
  },
  "pt": {
    "name": "Português",
    "language": "Idioma",
    "auto": "Automático",
    "help": "Ajuda",
    "close": "Fechar",
    "guide": "Escreva com o dedo em azul (1,0 mm). Faça uma captura de tela para guardar. A lixeira apaga na hora. Toque na seta em até 3 segundos para recuperar. Um toque leve é tolerado. Um traço longo ou um segundo toque encerra a opção. Recarregar apaga tudo.",
    "installApple": "No Safari, toque em Compartilhar → Adicionar à Tela de Início → Adicionar.",
    "installAndroid": "No Chrome, abra o menu ⋮, escolha Instalar ou Adicionar à tela inicial e siga as instruções.",
    "download": "Baixar HTML para uso offline",
    "clean": "O arquivo contém uma folha em branco.",
    "author": "TaiOne soa como Taiwan. Se você gostar destas pequenas ferramentas, espero que goste um pouquinho mais de Taiwan também.",
    "discard": "Apagar",
    "undo": "Desfazer exclusão"
  },
  "fr": {
    "name": "Français",
    "language": "Langue",
    "auto": "Automatique",
    "help": "Aide",
    "close": "Fermer",
    "guide": "Écrivez au doigt en bleu (1,0 mm). Faites une capture d’écran pour garder la note. La corbeille efface tout immédiatement. Touchez la flèche dans les 3 secondes pour annuler. Un léger contact est toléré. Un trait plus long ou un second contact désactive la flèche. Recharger efface tout.",
    "installApple": "Dans Safari, touchez Partager → Sur l’écran d’accueil → Ajouter.",
    "installAndroid": "Dans Chrome, ouvrez le menu ⋮, choisissez Installer ou Ajouter à l’écran d’accueil, puis suivez les instructions.",
    "download": "Télécharger le fichier HTML hors ligne",
    "clean": "Le fichier contient une feuille vierge.",
    "author": "TaiOne se prononce presque comme Taïwan. Si ces petits outils vous plaisent, j’espère qu’ils vous feront aimer Taïwan un peu plus.",
    "discard": "Effacer",
    "undo": "Annuler l’effacement"
  },
  "de": {
    "name": "Deutsch",
    "language": "Sprache",
    "auto": "Automatisch",
    "help": "Hilfe",
    "close": "Schließen",
    "guide": "Schreibe mit dem Finger in Blau (1,0 mm). Mache zum Behalten einen Screenshot. Der Papierkorb löscht sofort. Mit dem Pfeil kannst du die Notiz 3 Sekunden lang zurückholen. Ein kurzes Antippen ist erlaubt. Ein längerer Strich oder die zweite Berührung beendet diese Möglichkeit. Neu laden löscht alles.",
    "installApple": "In Safari auf Teilen → Zum Home-Bildschirm → Hinzufügen tippen.",
    "installAndroid": "Öffne in Chrome das Menü ⋮, wähle „Installieren“ oder „Zum Startbildschirm hinzufügen“ und folge den Anweisungen.",
    "download": "HTML für die Offline-Nutzung laden",
    "clean": "Der Download enthält ein leeres Blatt.",
    "author": "TaiOne klingt wie Taiwan. Wenn dir diese kleinen Helfer gefallen, hoffe ich, dass dir auch Taiwan ein wenig mehr ans Herz wächst.",
    "discard": "Löschen",
    "undo": "Löschen rückgängig machen"
  },
  "it": {
    "name": "Italiano",
    "language": "Lingua",
    "auto": "Automatica",
    "help": "Guida",
    "close": "Chiudi",
    "guide": "Scrivi con il dito in blu (1,0 mm). Fai uno screenshot per conservare la nota. Il cestino cancella subito. Tocca la freccia entro 3 secondi per ripristinare. È tollerato un tocco leggero. Un tratto lungo o un secondo tocco disattiva la freccia. Ricaricando si cancella tutto.",
    "installApple": "In Safari tocca Condividi → Aggiungi alla schermata Home → Aggiungi.",
    "installAndroid": "In Chrome, apri il menu ⋮, scegli Installa o Aggiungi a schermata Home e segui le istruzioni.",
    "download": "Scarica HTML per l’uso offline",
    "clean": "Il file contiene un foglio vuoto.",
    "author": "TaiOne suona come Taiwan. Se questi piccoli strumenti ti piacciono, spero che ti facciano amare un po’ di più anche Taiwan.",
    "discard": "Elimina",
    "undo": "Annulla eliminazione"
  },
  "ru": {
    "name": "Русский",
    "language": "Язык",
    "auto": "Автоматически",
    "help": "Справка",
    "close": "Закрыть",
    "guide": "Пишите пальцем синей ручкой (1,0 мм). Для сохранения сделайте снимок экрана. Корзина сразу очищает лист. Нажмите стрелку в течение 3 секунд для восстановления. Одно лёгкое касание допускается. Длинный штрих или второе касание отключает отмену. Обновление страницы стирает всё.",
    "installApple": "В Safari нажмите «Поделиться» → «На экран Домой» → «Добавить».",
    "installAndroid": "В Chrome откройте меню ⋮, выберите «Установить» или «Добавить на главный экран» и следуйте инструкциям.",
    "download": "Скачать HTML для работы офлайн",
    "clean": "В файле будет чистый лист.",
    "author": "TaiOne созвучно слову «Тайвань». Надеюсь, если вам понравятся эти маленькие инструменты, Тайвань тоже станет вам чуточку ближе.",
    "discard": "Стереть",
    "undo": "Отменить удаление"
  },
  "tr": {
    "name": "Türkçe",
    "language": "Dil",
    "auto": "Otomatik",
    "help": "Yardım",
    "close": "Kapat",
    "guide": "Parmağınızla mavi kalemle yazın (1,0 mm). Saklamak için ekran görüntüsü alın. Çöp kutusu anında siler. Geri almak için 3 saniye içinde oka dokunun. Tek bir hafif dokunuş sorun olmaz. Uzun bir çizgi veya ikinci dokunuş geri almayı kapatır. Sayfayı yenilemek her şeyi siler.",
    "installApple": "Safari’de Paylaş → Ana Ekrana Ekle → Ekle seçeneklerine dokunun.",
    "installAndroid": "Chrome’da ⋮ menüsünü açın, Yükle veya Ana ekrana ekle seçeneğine dokunun ve talimatları izleyin.",
    "download": "Çevrimdışı HTML dosyasını indir",
    "clean": "İndirilen dosyada boş bir sayfa bulunur.",
    "author": "TaiOne, Tayvan gibi okunuyor. Umarım bu küçük araçları beğenir ve Tayvan’ı da biraz daha seversiniz.",
    "discard": "Sil",
    "undo": "Silmeyi geri al"
  },
  "ar": {
    "name": "العربية",
    "language": "اللغة",
    "auto": "تلقائي",
    "help": "المساعدة",
    "close": "إغلاق",
    "guide": "اكتب بإصبعك باللون الأزرق (1.0 مم). التقط صورة للشاشة للاحتفاظ بما كتبت. تمسح السلة الورقة فورًا. اضغط على السهم خلال 3 ثوانٍ للاستعادة. لا تؤثر لمسة خفيفة واحدة، لكن رسم خط طويل أو اللمس مرة ثانية يلغي إمكانية الاستعادة. تحديث الصفحة يمسح كل شيء.",
    "installApple": "في Safari اختر مشاركة ← إضافة إلى الشاشة الرئيسية ← إضافة.",
    "installAndroid": "في Chrome، افتح قائمة ⋮ واختر «تثبيت» أو «إضافة إلى الشاشة الرئيسية»، ثم اتبع التعليمات.",
    "download": "تنزيل ملف HTML للعمل دون اتصال",
    "clean": "يحتوي الملف على ورقة فارغة.",
    "author": "يُشبه نطق TaiOne اسم تايوان. إذا أعجبتك هذه الأدوات الصغيرة، فأتمنى أن تحبّ تايوان أكثر قليلًا أيضًا.",
    "discard": "مسح",
    "undo": "التراجع عن المسح"
  },
  "hi": {
    "name": "हिन्दी",
    "language": "भाषा",
    "auto": "स्वचालित",
    "help": "सहायता",
    "close": "बंद करें",
    "guide": "उँगली से नीली स्याही में लिखें (1.0 मिमी)। रखने के लिए स्क्रीनशॉट लें। कूड़ेदान दबाते ही पन्ना साफ़ होगा। वापस पाने के लिए 3 सेकंड में तीर दबाएँ। एक हल्का स्पर्श चलेगा। लंबी रेखा खींचने या दूसरी बार छूने पर वापस नहीं ला सकेंगे। रीफ़्रेश करने से सब मिट जाता है।",
    "installApple": "Safari में शेयर करें → होम स्क्रीन पर जोड़ें → जोड़ें पर टैप करें।",
    "installAndroid": "Chrome में ⋮ मेन्यू खोलें, इंस्टॉल करें या होम स्क्रीन पर जोड़ें चुनें और निर्देशों का पालन करें।",
    "download": "ऑफ़लाइन इस्तेमाल के लिए HTML डाउनलोड करें",
    "clean": "डाउनलोड में खाली पन्ना मिलेगा।",
    "author": "TaiOne सुनने में ताइवान जैसा लगता है। उम्मीद है कि अगर आपको ये छोटे-छोटे टूल पसंद आएँ, तो ताइवान भी थोड़ा और प्यारा लगेगा।",
    "discard": "मिटाएँ",
    "undo": "मिटाना पूर्ववत करें"
  },
  "bn": {
    "name": "বাংলা",
    "language": "ভাষা",
    "auto": "স্বয়ংক্রিয়",
    "help": "সহায়তা",
    "close": "বন্ধ করুন",
    "guide": "আঙুল দিয়ে নীল কালিতে লিখুন (১.০ মিমি)। রাখতে চাইলে স্ক্রিনশট নিন। ডাস্টবিনে চাপলেই লেখা মুছে যাবে। ফেরাতে ৩ সেকেন্ডের মধ্যে তীরে চাপুন। একবার হালকা ছোঁয়া চলবে। বড় দাগ টানলে বা দ্বিতীয়বার ছুঁলে আর ফেরানো যাবে না। রিফ্রেশ করলে সব মুছে যায়।",
    "installApple": "Safari-তে শেয়ার → হোম স্ক্রিনে যোগ করুন → যোগ করুন চাপুন।",
    "installAndroid": "Chrome-এ ⋮ মেনু খুলুন, ইনস্টল করুন বা হোম স্ক্রিনে যোগ করুন বেছে নিন এবং নির্দেশনা অনুসরণ করুন।",
    "download": "অফলাইনে ব্যবহারের জন্য HTML ডাউনলোড করুন",
    "clean": "ডাউনলোডে খালি পাতা পাবেন।",
    "author": "TaiOne নামটি শুনতে তাইওয়ানের মতো। আশা করি এই ছোট ছোট টুলগুলো আপনার ভালো লাগলে তাইওয়ানকেও আরেকটু বেশি ভালো লাগবে।",
    "discard": "মুছুন",
    "undo": "মুছে ফেলা লেখা ফেরান"
  },
  "id": {
    "name": "Bahasa Indonesia",
    "language": "Bahasa",
    "auto": "Otomatis",
    "help": "Bantuan",
    "close": "Tutup",
    "guide": "Tulis dengan jari memakai tinta biru (1,0 mm). Ambil tangkapan layar untuk menyimpan. Tempat sampah langsung menghapus tulisan. Ketuk panah dalam 3 detik untuk memulihkan. Satu sentuhan ringan masih bisa ditoleransi. Goresan panjang atau sentuhan kedua menonaktifkan pemulihan. Memuat ulang menghapus semuanya.",
    "installApple": "Di Safari, ketuk Bagikan → Tambah ke Layar Utama → Tambah.",
    "installAndroid": "Di Chrome, buka menu ⋮, pilih Instal atau Tambahkan ke layar utama, lalu ikuti petunjuknya.",
    "download": "Unduh HTML untuk penggunaan offline",
    "clean": "Unduhan berisi lembar kosong.",
    "author": "TaiOne terdengar seperti Taiwan. Jika Anda menyukai alat-alat kecil ini, semoga Anda juga makin menyukai Taiwan.",
    "discard": "Hapus",
    "undo": "Urungkan penghapusan"
  },
  "vi": {
    "name": "Tiếng Việt",
    "language": "Ngôn ngữ",
    "auto": "Tự động",
    "help": "Hướng dẫn",
    "close": "Đóng",
    "guide": "Viết bằng ngón tay với nét bút xanh 1,0 mm. Chụp màn hình để giữ lại. Thùng rác xóa ngay. Chạm mũi tên trong 3 giây để khôi phục. Chạm nhẹ một lần vẫn khôi phục được. Nét dài hoặc lần chạm thứ hai sẽ tắt chức năng này. Tải lại trang sẽ xóa tất cả.",
    "installApple": "Trong Safari, chạm Chia sẻ → Thêm vào MH chính → Thêm.",
    "installAndroid": "Trong Chrome, mở trình đơn ⋮, chọn Cài đặt hoặc Thêm vào màn hình chính rồi làm theo hướng dẫn.",
    "download": "Tải tệp HTML dùng ngoại tuyến",
    "clean": "Tệp tải về là một tờ giấy trắng.",
    "author": "TaiOne nghe gần giống Taiwan, tên tiếng Anh của Đài Loan. Nếu bạn thích những công cụ nhỏ này, hy vọng bạn cũng sẽ yêu Đài Loan thêm một chút.",
    "discard": "Xóa",
    "undo": "Hoàn tác xóa"
  },
  "th": {
    "name": "ไทย",
    "language": "ภาษา",
    "auto": "อัตโนมัติ",
    "help": "วิธีใช้",
    "close": "ปิด",
    "guide": "ใช้นิ้วเขียนด้วยปากกาสีน้ำเงิน 1.0 มม. จับภาพหน้าจอเพื่อเก็บไว้ แตะถังขยะเพื่อลบทันที แตะลูกศรภายใน 3 วินาทีเพื่อกู้คืน แตะเบา ๆ ครั้งเดียวยังกู้คืนได้ แต่ถ้าลากเส้นยาวหรือแตะครั้งที่สองจะกู้คืนไม่ได้ รีเฟรชเพื่อล้างทั้งหมด",
    "installApple": "ใน Safari แตะแชร์ → เพิ่มไปยังหน้าจอโฮม → เพิ่ม",
    "installAndroid": "ใน Chrome ให้เปิดเมนู ⋮ เลือกติดตั้งหรือเพิ่มลงในหน้าจอหลัก แล้วทำตามคำแนะนำ",
    "download": "ดาวน์โหลด HTML สำหรับใช้ออฟไลน์",
    "clean": "ไฟล์ที่ดาวน์โหลดเป็นกระดาษเปล่า",
    "author": "TaiOne ออกเสียงคล้ายกับคำว่าไต้หวัน ถ้าคุณชอบเครื่องมือเล็ก ๆ เหล่านี้ ก็หวังว่าคุณจะชอบไต้หวันมากขึ้นอีกนิดด้วย",
    "discard": "ลบ",
    "undo": "เลิกทำการลบ"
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
