/* Account Hub POC v0.97
   Mount: <div id="bp-account-poc"></div> on any page.
   While the mount is on the page (and the player is logged in), the header Deposit button,
   the balance chip and the profile icon open this UI instead of the native ones.
   Runs site-wide by default; window.BP_ACCOUNT_CONFIG = { global: false } before load turns it off.
   The mount div is optional and only adds the QA launcher box.
   QA: add ?bpa=mobile to the URL to force the mobile layout on a desktop screen (?bpa=desktop resets). */
(function () {
  "use strict";
  if (window.__bpAccount) return;
  window.__bpAccount = true;

  /* ---------- Config ---------- */
  var CFG = Object.assign({
    mountSelector: "#bp-account-poc, .bp-account-poc",
    global: true,
    api: "/rest",
    rewardCenterPath: "/promo/reward-center/",
    vipPath: "/promo/vip-club/",
    /* v0.87: 31 Rips of Winter banner in the logged-in hero while the calendar runs (/xmas/state phase "live"),
       in place of the VIP card (desktop) or under the Casino and Sportsbook tiles (phones). minTier: the lowest tier that
       can rip. On preview hosts (no /xmas backend) a missing answer shows previewDemo. null switches it off. */
    rips: { api: "/xmas/state", path: "/promo/31-rips-of-winter/", minTier: "silver", tiers: ["bronze", "silver", "gold", "platinum", "diamond"], refreshMs: 120000, holdMs: 4000,
      /* v0.88: before launchAt (same as calendar v61) every logged-in player sees "Coming soon" with a countdown;
         no /xmas call. The ring fills over the last countdownDays. */
      launchAt: "2026-12-01T08:00:00Z", countdownDays: 30,
      art: "https://js.betpanda.cloud/assets/winter-rips/fig1/banner-packs.webp", previewDemo: "xp", previewHosts: /^preview\./ },
    tierArt: {
      bronze: "https://d3ec3n7kizfkuy.cloudfront.net/tier_bronze_6b37d7120b.png",
      silver: "https://d3ec3n7kizfkuy.cloudfront.net/tier_silver_9e4f686a29.png",
      gold: "https://d3ec3n7kizfkuy.cloudfront.net/tier_gold_496a45fb7c.png",
      platinum: "https://d3ec3n7kizfkuy.cloudfront.net/tier_platinum_71aff2974f.png",
      diamond: "https://d3ec3n7kizfkuy.cloudfront.net/tier_diamond_936252a2f2.png"
    },
    fiat: "EUR",
    coinOrder: ["USDT", "uBTC", "ETH", "SOL", "USDC", "LTC", "TRX", "BNB", "XRP", "DOGE", "TON", "SHIB", "SAND"],
    /* v0.97 (RW, 30 Nov 2026): rips.launchAt 08:00 UTC on 1 Dec, the hour the calendar (v66) opens its first pack. */
    /* v0.93 (RW, 23 Nov 2026): wallets never shown or selectable. Players never have USD; a USD wallet was added to
       some accounts by mistake and the site header cannot show it */
    hideCurrencies: ["USD"],
    pollMs: 600,
    desktopMin: 768,
    pageSize: 25,
    qrLib: "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js",
    authPerks: [],
    /* minutes a withdrawal waits after the last winning sportsbook settlement (Betby can unsettle in that time);
       null switches the hold off */
    sbHoldMin: 10,
    /* a deposit has to be wagered this many times before it can be withdrawn; null switches the check off
       (off since v0.47, RW 2 Nov 2026: to be decided) */
    depWagerX: 1,
    /* v0.85 / v0.81 (RW, 14 Nov 2026): the check is back as a warning only, nothing is blocked; false blocks again */
    depWagerWarn: true,
    /* Profile > Security > Verify account row (v0.72). Hidden v0.74 to v0.85; back since v0.86 (RW, 15 Nov 2026), title only */
    kycRow: true,
    /* usage events (v0.52): the brand's lobby events collector; null switches them off */
    eventsApi: "https://2aw75xgekmktozi35ckqclpasy0ynuvy.lambda-url.eu-west-1.on.aws/",
    trackVersion: "nav-v0.97"
  }, window.BP_ACCOUNT_CONFIG || {});

  /* ---------- Small helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lang() { var s = location.pathname.split("/")[1] || "en"; return /^[a-z]{2}(-[a-z]{2})?$/i.test(s) ? s : "en"; }
  function href(p) { return "/" + lang() + p; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  /* ---------- Usage events (v0.52) ----------
     Batches of wallet events to the lobby's events collector, with the lobby's session id (sessionStorage cl_sid)
     and device rule, so lobby and wallet events of one tab share a session. Never addresses, tags, memos,
     transaction ids, invoices, voucher codes, the player id or exact balances. */
  var TRK = (function () {
    var q = [], timer = null;
    function sid() {
      try { var s = sessionStorage.getItem("cl_sid"); if (!s) { s = Date.now().toString(36) + Math.random().toString(36).slice(2, 12); sessionStorage.setItem("cl_sid", s); } return s; }
      catch (e) { return "nostore-" + Math.random().toString(36).slice(2, 12); }
    }
    function dev() { var w = window.innerWidth || 0; return w < 600 ? "mobile" : w < 1000 ? "tablet" : "desktop"; }
    function uid() { try { return localStorage.userId || null; } catch (e) { return null; } }
    function mkt() { try { var c = String(localStorage.countryCode || "").toUpperCase(); return /^[A-Z]{2}$/.test(c) ? c : null; } catch (e) { return null; } }
    function send(body) {
      var b = JSON.stringify(body), type = "text/plain;charset=UTF-8";
      try { if (navigator.sendBeacon && navigator.sendBeacon(CFG.eventsApi, new Blob([b], { type: type }))) return; } catch (e) { /* fall back */ }
      try { fetch(CFG.eventsApi, { method: "POST", body: b, keepalive: true, headers: { "content-type": type } }).catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
    }
    function flush() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (!q.length || !CFG.eventsApi) { q = []; return; }
      var evs = q; q = [];
      send({ session_id: sid(), user_id: null, user_uid: uid(), variant: null, market: mkt(), device: dev(),
        widget_version: CFG.trackVersion, publish_id: null, lobby: null, events: evs });
    }
    function ev(type, props, cols) {
      try {
        var e = Object.assign({ t: Date.now(), type: type, feature: "wallet", properties: props || {} }, cols || {});
        q.push(e);
        if (q.length >= 20) flush(); else if (!timer) timer = setTimeout(flush, 5000);
      } catch (e) { /* ignore */ }
    }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flush(); });
    window.addEventListener("pagehide", flush);
    return { ev: ev, flush: flush };
  })();

  (function () {
    var m = location.search.match(/[?&]bpa=(mobile|desktop)/);
    if (m) ssSet("bpaForce", m[1]);
  })();
  function isMobile() {
    var f = ssGet("bpaForce");
    if (f === "mobile") return true;
    if (f === "desktop") return false;
    return window.innerWidth < CFG.desktopMin;
  }

  function api(method, path, body, extra) {
    var opt = { method: method, credentials: "include", headers: { "Accept": "application/json" } };
    if (extra) Object.keys(extra).forEach(function (k) { opt.headers[k] = extra[k]; });
    if (body !== undefined) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
    return fetch(CFG.api + path, opt).then(function (r) {
      if (!r.ok) { var e = new Error("HTTP " + r.status); e.status = r.status; throw e; }
      var ct = r.headers.get("content-type") || "";
      return ct.indexOf("json") > -1 ? r.json() : r.text();
    });
  }

  /* ---------- i18n ----------
     T("English text", { name: value }) returns the text in the page language (<html lang>, else the URL):
     1. the platform's own wording from /rest/translations/<lang> for the keys in PK, so labels match the native site;
     2. our own wording in TX (one column per language, in LOC order);
     3. English. {name} placeholders are filled from the values given.
     TH() is the same for HTML: the text is escaped, the values are inserted as given (they must already be HTML).
     A new text: write it in English with T(), add a TX row with all 14 columns.
     BPAccount.i18nMissing() lists texts asked for in the current language that have no translation. */
  var LOC = ["de", "ja", "fr", "nl", "pt", "tr", "es", "ko", "it", "el", "ar", "zh", "cs", "ru"];
  var PK = {
    "Destination tag": "payments.destination-tag",
    "Destination tag (optional)": "payments.destination-tag-optional",
    "Memo (optional)": "payments.notes-tag-optional",
    "Invalid destination tag": "payments.invalid-destination-tag",
    "Account": "navmenu.account",
    "Deposit": "global.depositbutton",
    "Withdraw": "menu.withdraw",
    "Profile": "menu.profile",
    "Transactions": "menu.transactions",
    "Messages": "menu.messages",
    "Log out": "menu.logout",
    "Casino": "navmenu.casino",
    "Sports": "navmenu.sportsbook",
    "Security": "profile.securitytitle",
    "Logged in devices": "profile.loggedindevicestitle",
    "Default currency": "profile.prefercurrencytitle",
    "Reset password": "account.resetpassword",
    "Load more": "messages.load-more",
    "Unknown device": "forms.unknown-device",
    "Pending": "transactions.status.pending"
  };
  var TX = {
    "just now": ["gerade eben", "たった今", "à l’instant", "zojuist", "agora mesmo", "az önce", "ahora mismo", "방금", "proprio ora", "μόλις τώρα", "الآن", "刚刚", "právě teď", "только что"],
    "{n}m ago": ["vor {n} Min.", "{n}分前", "il y a {n} min", "{n} min geleden", "há {n} min", "{n} dk önce", "hace {n} min", "{n}분 전", "{n} min fa", "πριν από {n} λ.", "قبل {n} د", "{n} 分钟前", "před {n} min", "{n} мин назад"],
    "{n}h ago": ["vor {n} Std.", "{n}時間前", "il y a {n} h", "{n} u geleden", "há {n} h", "{n} sa önce", "hace {n} h", "{n}시간 전", "{n} h fa", "πριν από {n} ώ.", "قبل {n} س", "{n} 小时前", "před {n} h", "{n} ч назад"],
    "{n}d ago": ["vor {n} Tg.", "{n}日前", "il y a {n} j", "{n} d geleden", "há {n} d", "{n} gün önce", "hace {n} d", "{n}일 전", "{n} g fa", "πριν από {n} ημ.", "قبل {n} ي", "{n} 天前", "před {n} d", "{n} дн. назад"],
    "Today": ["Heute", "今日", "Aujourd’hui", "Vandaag", "Hoje", "Bugün", "Hoy", "오늘", "Oggi", "Σήμερα", "اليوم", "今天", "Dnes", "Сегодня"],
    "Yesterday": ["Gestern", "昨日", "Hier", "Gisteren", "Ontem", "Dün", "Ayer", "어제", "Ieri", "Χθες", "أمس", "昨天", "Včera", "Вчера"],
    "Copied to clipboard": ["In die Zwischenablage kopiert", "クリップボードにコピーしました", "Copié dans le presse-papiers", "Gekopieerd naar klembord", "Copiado para a área de transferência", "Panoya kopyalandı", "Copiado al portapapeles", "클립보드에 복사됨", "Copiato negli appunti", "Αντιγράφηκε στο πρόχειρο", "تم النسخ إلى الحافظة", "已复制到剪贴板", "Zkopírováno do schránky", "Скопировано в буфер обмена"],
    "Account": ["Konto", "アカウント", "Compte", "Account", "Conta", "Hesap", "Cuenta", "계정", "Account", "Λογαριασμός", "الحساب", "账户", "Účet", "Аккаунт"],
    "Something went wrong": ["Etwas ist schiefgelaufen", "問題が発生しました", "Une erreur est survenue", "Er ging iets mis", "Algo deu errado", "Bir şeyler ters gitti", "Algo salió mal", "문제가 발생했습니다", "Qualcosa è andato storto", "Κάτι πήγε στραβά", "حدث خطأ ما", "出了点问题", "Něco se pokazilo", "Что-то пошло не так"],
    "Back": ["Zurück", "戻る", "Retour", "Terug", "Voltar", "Geri", "Atrás", "뒤로", "Indietro", "Πίσω", "رجوع", "返回", "Zpět", "Назад"],
    "Close": ["Schließen", "閉じる", "Fermer", "Sluiten", "Fechar", "Kapat", "Cerrar", "닫기", "Chiudi", "Κλείσιμο", "إغلاق", "关闭", "Zavřít", "Закрыть"],
    "Active wallet": ["Aktive Wallet", "使用中のウォレット", "Portefeuille actif", "Actieve wallet", "Carteira ativa", "Aktif cüzdan", "Billetera activa", "사용 중인 지갑", "Wallet attivo", "Ενεργό πορτοφόλι", "المحفظة النشطة", "当前钱包", "Aktivní peněženka", "Активный кошелёк"],
    "Switch": ["Wechseln", "切り替え", "Changer", "Wisselen", "Trocar", "Değiştir", "Cambiar", "전환", "Cambia", "Αλλαγή", "تبديل", "切换", "Přepnout", "Сменить"],
    "Deposit": ["Einzahlen", "入金", "Déposer", "Storten", "Depositar", "Yatır", "Depositar", "입금", "Deposita", "Κατάθεση", "إيداع", "存款", "Vložit", "Депозит"],
    "Withdraw": ["Auszahlen", "出金", "Retirer", "Opnemen", "Sacar", "Çek", "Retirar", "출금", "Preleva", "Ανάληψη", "سحب", "提款", "Vybrat", "Вывести"],
    "Reward Center": ["Bonus-Center", "リワードセンター", "Centre de récompenses", "Beloningscentrum", "Central de Recompensas", "Ödül Merkezi", "Centro de recompensas", "리워드 센터", "Centro premi", "Κέντρο επιβράβευσης", "مركز المكافآت", "奖励中心", "Centrum odměn", "Центр наград"],
    "Bonuses, offers, cashback, VIP and referrals": ["Boni, Angebote, Cashback, VIP und Empfehlungen", "ボーナス、オファー、キャッシュバック、VIP、紹介", "Bonus, offres, cashback, VIP et parrainages", "Bonussen, aanbiedingen, cashback, VIP en doorverwijzingen", "Bônus, ofertas, cashback, VIP e indicações", "Bonuslar, teklifler, cashback, VIP ve davetler", "Bonos, ofertas, cashback, VIP y referidos", "보너스, 오퍼, 캐시백, VIP 및 추천", "Bonus, offerte, cashback, VIP e inviti", "Μπόνους, προσφορές, cashback, VIP και συστάσεις", "المكافآت والعروض والكاش باك وVIP والإحالات", "奖金、优惠、返现、VIP 和推荐", "Bonusy, nabídky, cashback, VIP a doporučení", "Бонусы, предложения, кэшбэк, VIP и рефералы"],
    "Profile": ["Profil", "プロフィール", "Profil", "Profiel", "Perfil", "Profil", "Perfil", "프로필", "Profilo", "Προφίλ", "الملف الشخصي", "个人资料", "Profil", "Профиль"],
    "Balances": ["Guthaben", "残高", "Soldes", "Saldi", "Saldos", "Bakiyeler", "Saldos", "잔액", "Saldi", "Υπόλοιπα", "الأرصدة", "余额", "Zůstatky", "Балансы"],
    "Balance": ["Guthaben", "残高", "Solde", "Saldo", "Saldo", "Bakiye", "Saldo", "잔액", "Saldo", "Υπόλοιπο", "الرصيد", "余额", "Zůstatek", "Баланс"],
    "Transactions": ["Transaktionen", "取引履歴", "Transactions", "Transacties", "Transações", "İşlemler", "Transacciones", "거래 내역", "Transazioni", "Συναλλαγές", "المعاملات", "交易记录", "Transakce", "Транзакции"],
    "Messages": ["Nachrichten", "メッセージ", "Messages", "Berichten", "Mensagens", "Mesajlar", "Mensajes", "메시지", "Messaggi", "Μηνύματα", "الرسائل", "消息", "Zprávy", "Сообщения"],
    "Your VIP progress": ["Dein VIP-Fortschritt", "VIPの進捗", "Votre progression VIP", "Jouw VIP-voortgang", "Seu progresso VIP", "VIP ilerlemen", "Tu progreso VIP", "VIP 진행 상황", "I tuoi progressi VIP", "Η πρόοδός σου VIP", "تقدمك في VIP", "你的 VIP 进度", "Tvůj VIP postup", "Ваш прогресс VIP"],
    "Reach {t} to rip a free pack every day": ["Erreiche {t}, um jeden Tag ein Gratis-Pack aufzureißen", "{t}に到達すると毎日無料パックを開封できます", "Atteins {t} pour déchirer un paquet gratuit chaque jour", "Bereik {t} om elke dag een gratis pakje open te scheuren", "Chega a {t} para rasgar um pacote grátis todos os dias", "Her gün ücretsiz paket yırtmak için {t} seviyesine ulaş", "Llega a {t} para rasgar un sobre gratis cada día", "{t} 등급이 되면 매일 무료 팩을 뜯을 수 있어요", "Raggiungi {t} per strappare una bustina gratis ogni giorno", "Φτάσε στο {t} για να σκίζεις ένα δωρεάν πακέτο κάθε μέρα", "صِل إلى {t} لتمزّق حزمة مجانية كل يوم", "达到 {t} 即可每天撕开一个免费卡包", "Dosáhni úrovně {t} a trhej každý den balíček zdarma", "Достигни уровня {t}, чтобы каждый день открывать бесплатный набор"],
    "Earn {x} to rip today's pack": ["Sammle {x}, um das heutige Pack aufzureißen", "{x}獲得で今日のパックを開封", "Gagne {x} pour déchirer le paquet du jour", "Verdien {x} om het pakje van vandaag open te scheuren", "Ganha {x} para rasgar o pacote de hoje", "Bugünün paketini yırtmak için {x} kazan", "Gana {x} para rasgar el sobre de hoy", "{x}를 모아 오늘의 팩을 뜯으세요", "Guadagna {x} per strappare la bustina di oggi", "Κέρδισε {x} για να σκίσεις το σημερινό πακέτο", "اكسب {x} لتمزيق حزمة اليوم", "再获得 {x} 即可撕开今日卡包", "Získej {x} a roztrhni dnešní balíček", "Заработай {x}, чтобы открыть набор дня"],
    "Today's pack is ready to rip": ["Das heutige Pack ist bereit zum Aufreißen", "今日のパックを開封できます", "Le paquet du jour est prêt à être déchiré", "Het pakje van vandaag ligt klaar", "O pacote de hoje está pronto para rasgar", "Bugünün paketi yırtılmaya hazır", "El sobre de hoy está listo para rasgar", "오늘의 팩을 뜯을 준비가 됐어요", "La bustina di oggi è pronta da strappare", "Το σημερινό πακέτο είναι έτοιμο", "حزمة اليوم جاهزة للتمزيق", "今日卡包已可撕开", "Dnešní balíček je připraven", "Набор дня готов к открытию"],
    "Rip pack": ["Aufreißen", "開封する", "Déchirer", "Openscheuren", "Rasgar", "Yırt", "Rasgar", "뜯기", "Strappa", "Σκίσε", "مزّق", "撕开", "Roztrhnout", "Открыть"],
    "Pack ripped. Next pack in {t}": ["Pack aufgerissen. Nächstes Pack in {t}", "開封済み。次のパックまで{t}", "Paquet déchiré. Prochain paquet dans {t}", "Pakje opengescheurd. Volgend pakje over {t}", "Pacote rasgado. Próximo pacote em {t}", "Paket yırtıldı. Sonraki paket {t} sonra", "Sobre rasgado. Próximo sobre en {t}", "팩 개봉 완료. 다음 팩까지 {t}", "Bustina strappata. Prossima bustina tra {t}", "Το πακέτο άνοιξε. Επόμενο πακέτο σε {t}", "تم تمزيق الحزمة. الحزمة التالية بعد {t}", "卡包已撕开。下一个卡包还有 {t}", "Balíček roztržen. Další balíček za {t}", "Набор открыт. Следующий через {t}"],
    "Today's pack is ripped": ["Das heutige Pack ist aufgerissen", "今日のパックは開封済み", "Le paquet du jour est déchiré", "Het pakje van vandaag is open", "O pacote de hoje foi rasgado", "Bugünün paketi yırtıldı", "El sobre de hoy ya está rasgado", "오늘의 팩을 뜯었어요", "La bustina di oggi è stata strappata", "Το σημερινό πακέτο άνοιξε", "تم تمزيق حزمة اليوم", "今日卡包已撕开", "Dnešní balíček je roztržený", "Набор дня открыт"],
    "First pack opens {date}, {time} UTC": ["Erstes Pack öffnet am {date}, {time} UTC", "最初のパックは{date} {time} UTCに開きます", "Premier paquet le {date}, {time} UTC", "Eerste pakje opent {date}, {time} UTC", "O primeiro pacote abre em {date}, {time} UTC", "İlk paket {date}, {time} UTC'de açılır", "El primer sobre abre el {date}, {time} UTC", "첫 번째 팩은 {date} {time} UTC에 열립니다", "La prima bustina apre il {date}, {time} UTC", "Το πρώτο πακέτο ανοίγει {date}, {time} UTC", "تفتح الحزمة الأولى في {date}، {time} UTC", "第一个卡包将于 {date} {time} UTC 开启", "První balíček se otevře {date}, {time} UTC", "Первый набор откроется {date}, {time} UTC"],
    "VIP Club": ["VIP-Club", "VIPクラブ", "Club VIP", "VIP Club", "Clube VIP", "VIP Kulübü", "Club VIP", "VIP 클럽", "Club VIP", "VIP Club", "نادي VIP", "VIP 俱乐部", "VIP klub", "VIP-клуб"],
    "{p} to {x}": ["{p} bis {x}", "{x}まで {p}", "{p} vers {x}", "{p} tot {x}", "{p} para {x}", "{x} için {p}", "{p} para {x}", "{x}까지 {p}", "{p} verso {x}", "{p} έως {x}", "{p} حتى {x}", "{p}，目标 {x}", "{p} do {x}", "{p} до {x}"],
    "Top level reached": ["Höchstes Level erreicht", "最高レベル達成", "Niveau max atteint", "Hoogste niveau bereikt", "Nível máximo atingido", "En üst seviyedesin", "Nivel máximo alcanzado", "최고 레벨 달성", "Livello massimo raggiunto", "Ανώτατο επίπεδο", "وصلت إلى أعلى مستوى", "已达最高等级", "Nejvyšší úroveň", "Максимальный уровень"],
    "Unranked": ["Ohne Rang", "ランクなし", "Non classé", "Geen rang", "Sem nível", "Seviyesiz", "Sin rango", "등급 없음", "Senza livello", "Χωρίς επίπεδο", "بدون مستوى", "未定级", "Bez úrovně", "Без уровня"],
    "Notifications": ["Benachrichtigungen", "通知", "Notifications", "Meldingen", "Notificações", "Bildirimler", "Notificaciones", "알림", "Notifiche", "Ειδοποιήσεις", "الإشعارات", "通知", "Oznámení", "Уведомления"],
    "Live support": ["Live-Support", "ライブサポート", "Support en direct", "Live support", "Suporte ao vivo", "Canlı destek", "Soporte en vivo", "실시간 지원", "Assistenza live", "Ζωντανή υποστήριξη", "الدعم المباشر", "在线客服", "Živá podpora", "Онлайн-поддержка"],
    "Log out": ["Abmelden", "ログアウト", "Se déconnecter", "Uitloggen", "Sair", "Çıkış yap", "Cerrar sesión", "로그아웃", "Esci", "Αποσύνδεση", "تسجيل الخروج", "退出登录", "Odhlásit se", "Выйти"],
    "Wallet": ["Wallet", "ウォレット", "Portefeuille", "Wallet", "Carteira", "Cüzdan", "Billetera", "지갑", "Wallet", "Πορτοφόλι", "المحفظة", "钱包", "Peněženka", "Кошелёк"],
    "Could not load balances": ["Guthaben konnte nicht geladen werden", "残高を読み込めませんでした", "Impossible de charger les soldes", "Saldi konden niet worden geladen", "Não foi possível carregar os saldos", "Bakiyeler yüklenemedi", "No se pudieron cargar los saldos", "잔액을 불러올 수 없습니다", "Impossibile caricare i saldi", "Δεν ήταν δυνατή η φόρτωση των υπολοίπων", "تعذّر تحميل الأرصدة", "无法加载余额", "Zůstatky se nepodařilo načíst", "Не удалось загрузить балансы"],
    "Try again in a moment.": ["Versuch es gleich noch einmal.", "しばらくしてからもう一度お試しください。", "Réessayez dans un instant.", "Probeer het zo opnieuw.", "Tente novamente em instantes.", "Birazdan tekrar dene.", "Vuelve a intentarlo en un momento.", "잠시 후 다시 시도해 주세요.", "Riprova tra poco.", "Δοκίμασε ξανά σε λίγο.", "حاول مجددًا بعد قليل.", "请稍后重试。", "Zkuste to za chvíli znovu.", "Повторите попытку чуть позже."],
    "No funds yet": ["Noch kein Guthaben", "まだ残高がありません", "Aucun fonds pour l’instant", "Nog geen tegoed", "Ainda sem saldo", "Henüz bakiye yok", "Aún no tienes fondos", "아직 잔액이 없습니다", "Nessun fondo per ora", "Δεν υπάρχουν ακόμη κεφάλαια", "لا يوجد رصيد بعد", "暂无资金", "Zatím žádné prostředky", "Пока нет средств"],
    "Make your first deposit to start playing.": ["Mach deine erste Einzahlung, um loszuspielen.", "初回入金をしてプレイを始めましょう。", "Effectuez votre premier dépôt pour commencer à jouer.", "Doe je eerste storting om te beginnen met spelen.", "Faça seu primeiro depósito para começar a jogar.", "Oynamaya başlamak için ilk yatırımını yap.", "Haz tu primer depósito para empezar a jugar.", "첫 입금을 하고 게임을 시작하세요.", "Fai il tuo primo deposito per iniziare a giocare.", "Κάνε την πρώτη σου κατάθεση για να ξεκινήσεις να παίζεις.", "قم بأول إيداع لك لتبدأ اللعب.", "完成首次存款即可开始游戏。", "Proveďte první vklad a začněte hrát.", "Внесите первый депозит, чтобы начать играть."],
    "Hide empty wallets": ["Leere Wallets ausblenden", "空のウォレットを隠す", "Masquer les portefeuilles vides", "Lege wallets verbergen", "Ocultar carteiras vazias", "Boş cüzdanları gizle", "Ocultar billeteras vacías", "빈 지갑 숨기기", "Nascondi wallet vuoti", "Απόκρυψη κενών πορτοφολιών", "إخفاء المحافظ الفارغة", "隐藏空钱包", "Skrýt prázdné peněženky", "Скрыть пустые кошельки"],
    "Show {n} empty wallets": ["{n} leere Wallets anzeigen", "空のウォレットを{n}件表示", "Afficher {n} portefeuilles vides", "{n} lege wallets tonen", "Mostrar {n} carteiras vazias", "{n} boş cüzdanı göster", "Mostrar {n} billeteras vacías", "빈 지갑 {n}개 보기", "Mostra {n} wallet vuoti", "Εμφάνιση {n} κενών πορτοφολιών", "عرض {n} محافظ فارغة", "显示 {n} 个空钱包", "Zobrazit prázdné peněženky ({n})", "Показать пустые кошельки ({n})"],
    "Total balance": ["Gesamtguthaben", "合計残高", "Solde total", "Totaal saldo", "Saldo total", "Toplam bakiye", "Saldo total", "총 잔액", "Saldo totale", "Συνολικό υπόλοιπο", "إجمالي الرصيد", "总余额", "Celkový zůstatek", "Общий баланс"],
    "Deposit is unavailable": ["Einzahlung nicht verfügbar", "入金は現在ご利用いただけません", "Le dépôt est indisponible", "Storten is niet beschikbaar", "Depósito indisponível", "Yatırım şu anda kullanılamıyor", "El depósito no está disponible", "입금을 이용할 수 없습니다", "Deposito non disponibile", "Η κατάθεση δεν είναι διαθέσιμη", "الإيداع غير متاح", "存款暂不可用", "Vklad není k dispozici", "Депозит недоступен"],
    "Please try again in a moment.": ["Bitte versuch es gleich noch einmal.", "しばらくしてから再度お試しください。", "Veuillez réessayer dans un instant.", "Probeer het zo meteen opnieuw.", "Tente novamente em instantes.", "Lütfen birazdan tekrar dene.", "Vuelve a intentarlo en un momento.", "잠시 후 다시 시도해 주세요.", "Riprova tra un momento.", "Δοκίμασε ξανά σε λίγο.", "يُرجى المحاولة مجددًا بعد قليل.", "请稍后再试。", "Zkuste to prosím za chvíli znovu.", "Пожалуйста, повторите попытку чуть позже."],
    "No deposit methods": ["Keine Einzahlungsmethoden", "入金方法がありません", "Aucun moyen de dépôt", "Geen stortingsmethoden", "Nenhum método de depósito", "Yatırım yöntemi yok", "No hay métodos de depósito", "입금 수단이 없습니다", "Nessun metodo di deposito", "Δεν υπάρχουν μέθοδοι κατάθεσης", "لا توجد طرق إيداع", "没有可用的存款方式", "Žádné způsoby vkladu", "Нет способов пополнения"],
    "Deposits are not available right now.": ["Einzahlungen sind gerade nicht möglich.", "現在、入金はご利用いただけません。", "Les dépôts ne sont pas disponibles pour le moment.", "Stortingen zijn momenteel niet beschikbaar.", "Depósitos não estão disponíveis no momento.", "Yatırımlar şu anda kullanılamıyor.", "Los depósitos no están disponibles en este momento.", "현재 입금을 이용할 수 없습니다.", "I depositi non sono disponibili al momento.", "Οι καταθέσεις δεν είναι διαθέσιμες αυτή τη στιγμή.", "الإيداعات غير متاحة حاليًا.", "目前无法存款。", "Vklady teď nejsou k dispozici.", "Пополнение сейчас недоступно."],
    "Currency": ["Währung", "通貨", "Devise", "Valuta", "Moeda", "Para birimi", "Moneda", "통화", "Valuta", "Νόμισμα", "العملة", "币种", "Měna", "Валюта"],
    "Balance {v}": ["Guthaben {v}", "残高 {v}", "Solde {v}", "Saldo {v}", "Saldo {v}", "Bakiye {v}", "Saldo {v}", "잔액 {v}", "Saldo {v}", "Υπόλοιπο {v}", "الرصيد {v}", "余额 {v}", "Zůstatek {v}", "Баланс {v}"],
    "Change": ["Ändern", "変更", "Modifier", "Wijzigen", "Alterar", "Değiştir", "Cambiar", "변경", "Cambia", "Αλλαγή", "تغيير", "更改", "Změnit", "Изменить"],
    "Network": ["Netzwerk", "ネットワーク", "Réseau", "Netwerk", "Rede", "Ağ", "Red", "네트워크", "Rete", "Δίκτυο", "الشبكة", "网络", "Síť", "Сеть"],
    "Amount ({c})": ["Betrag ({c})", "金額（{c}）", "Montant ({c})", "Bedrag ({c})", "Valor ({c})", "Tutar ({c})", "Importe ({c})", "금액({c})", "Importo ({c})", "Ποσό ({c})", "المبلغ ({c})", "金额（{c}）", "Částka ({c})", "Сумма ({c})"],
    "Create invoice": ["Rechnung erstellen", "請求書を作成", "Créer la facture", "Factuur aanmaken", "Criar fatura", "Fatura oluştur", "Crear factura", "인보이스 생성", "Crea fattura", "Δημιουργία τιμολογίου", "إنشاء فاتورة", "创建账单", "Vytvořit fakturu", "Создать счёт"],
    "{net} needs an amount to create a payment request.": ["Für {net} wird ein Betrag benötigt, um eine Zahlungsanforderung zu erstellen.", "{net} では支払いリクエストを作成するために金額が必要です。", "{net} nécessite un montant pour créer une demande de paiement.", "{net} heeft een bedrag nodig om een betaalverzoek aan te maken.", "{net} precisa de um valor para criar uma solicitação de pagamento.", "{net} için ödeme talebi oluşturmak üzere bir tutar gerekiyor.", "{net} necesita un importe para crear una solicitud de pago.", "{net}은(는) 결제 요청을 만들려면 금액이 필요합니다.", "{net} richiede un importo per creare una richiesta di pagamento.", "Το {net} χρειάζεται ποσό για να δημιουργηθεί αίτημα πληρωμής.", "تحتاج {net} إلى مبلغ لإنشاء طلب دفع.", "{net} 需要输入金额才能创建付款请求。", "{net} vyžaduje částku pro vytvoření platebního požadavku.", "Для {net} нужна сумма, чтобы создать запрос на оплату."],
    "Error {n}": ["Fehler {n}", "エラー {n}", "Erreur {n}", "Fout {n}", "Erro {n}", "Hata {n}", "Error {n}", "오류 {n}", "Errore {n}", "Σφάλμα {n}", "خطأ {n}", "错误 {n}", "Chyba {n}", "Ошибка {n}"],
    "Network error": ["Netzwerkfehler", "ネットワークエラー", "Erreur réseau", "Netwerkfout", "Erro de rede", "Ağ hatası", "Error de red", "네트워크 오류", "Errore di rete", "Σφάλμα δικτύου", "خطأ في الشبكة", "网络错误", "Chyba sítě", "Ошибка сети"],
    "Could not create an address": ["Adresse konnte nicht erstellt werden", "アドレスを作成できませんでした", "Impossible de créer une adresse", "Kon geen adres aanmaken", "Não foi possível criar um endereço", "Adres oluşturulamadı", "No se pudo crear una dirección", "주소를 생성할 수 없습니다", "Impossibile creare un indirizzo", "Δεν ήταν δυνατή η δημιουργία διεύθυνσης", "تعذّر إنشاء عنوان", "无法生成地址", "Adresu se nepodařilo vytvořit", "Не удалось создать адрес"],
    "Try again": ["Erneut versuchen", "再試行", "Réessayer", "Opnieuw proberen", "Tentar novamente", "Tekrar dene", "Reintentar", "다시 시도", "Riprova", "Δοκίμασε ξανά", "حاول مجددًا", "重试", "Zkusit znovu", "Повторить"],
    "QR code": ["QR-Code", "QRコード", "Code QR", "QR-code", "Código QR", "QR kodu", "Código QR", "QR 코드", "Codice QR", "Κωδικός QR", "رمز QR", "二维码", "QR kód", "QR-код"],
    "Wallet": ["Wallet", "ウォレット", "Portefeuille", "Wallet", "Carteira", "Cüzdan", "Billetera", "지갑", "Portafoglio", "Πορτοφόλι", "المحفظة", "钱包", "Peněženka", "Кошелёк"],
    "Generate new address": ["Neue Adresse erstellen", "新しいアドレスを生成", "Générer une nouvelle adresse", "Nieuw adres aanmaken", "Gerar novo endereço", "Yeni adres oluştur", "Generar nueva dirección", "새 주소 생성", "Genera nuovo indirizzo", "Δημιουργία νέας διεύθυνσης", "إنشاء عنوان جديد", "生成新地址", "Vytvořit novou adresu", "Создать новый адрес"],
    "New deposit address ready": ["Neue Einzahlungsadresse bereit", "新しい入金アドレスの準備ができました", "Nouvelle adresse de dépôt prête", "Nieuw stortingsadres klaar", "Novo endereço de depósito pronto", "Yeni yatırım adresi hazır", "Nueva dirección de depósito lista", "새 입금 주소가 준비되었습니다", "Nuovo indirizzo di deposito pronto", "Η νέα διεύθυνση κατάθεσης είναι έτοιμη", "عنوان الإيداع الجديد جاهز", "新的存款地址已就绪", "Nová adresa pro vklad je připravena", "Новый адрес для депозита готов"],
    "Fiat currency": ["Fiat-Währung", "法定通貨", "Devise fiat", "Fiatvaluta", "Moeda fiduciária", "Fiat para birimi", "Moneda fiat", "법정화폐", "Valuta fiat", "Νόμισμα fiat", "العملة الورقية", "法定货币", "Fiat měna", "Фиатная валюта"],
    "Values in your wallet are shown in this currency.": ["Werte in deinem Wallet werden in dieser Währung angezeigt.", "ウォレット内の金額はこの通貨で表示されます。", "Les valeurs de votre portefeuille sont affichées dans cette devise.", "Waarden in je wallet worden in deze valuta getoond.", "Os valores da sua carteira são mostrados nesta moeda.", "Cüzdanındaki değerler bu para biriminde gösterilir.", "Los valores de tu billetera se muestran en esta moneda.", "지갑의 금액이 이 통화로 표시됩니다.", "I valori del tuo wallet sono mostrati in questa valuta.", "Οι αξίες στο πορτοφόλι σου εμφανίζονται σε αυτό το νόμισμα.", "تُعرض القيم في محفظتك بهذه العملة.", "钱包中的金额以此货币显示。", "Hodnoty v peněžence se zobrazují v této měně.", "Суммы в кошельке показываются в этой валюте."],
    "Verify your identity": ["Bestätige deine Identität", "本人確認をしてください", "Vérifiez votre identité", "Verifieer je identiteit", "Verifique sua identidade", "Kimliğini doğrula", "Verifica tu identidad", "본인 인증을 해 주세요", "Verifica la tua identità", "Επαλήθευσε την ταυτότητά σου", "تحقق من هويتك", "请验证您的身份", "Ověřte svou totožnost", "Подтвердите личность"],
    "We need to verify your identity before you can withdraw.": ["Wir müssen deine Identität bestätigen, bevor du auszahlen kannst.", "出金の前に本人確認が必要です。", "Nous devons vérifier votre identité avant que vous puissiez retirer.", "We moeten je identiteit verifiëren voordat je kunt opnemen.", "Precisamos verificar sua identidade antes que você possa sacar.", "Para çekebilmen için kimliğini doğrulamamız gerekiyor.", "Necesitamos verificar tu identidad antes de que puedas retirar.", "출금하기 전에 본인 인증이 필요합니다.", "Dobbiamo verificare la tua identità prima che tu possa prelevare.", "Πρέπει να επαληθεύσουμε την ταυτότητά σου πριν κάνεις ανάληψη.", "نحتاج إلى التحقق من هويتك قبل أن تتمكن من السحب.", "在您提款之前，我们需要验证您的身份。", "Než budete moci vybírat, musíme ověřit vaši totožnost.", "Перед выводом средств нам нужно подтвердить вашу личность."],
    "We need to verify your identity before you can deposit.": ["Wir müssen deine Identität bestätigen, bevor du einzahlen kannst.", "入金の前に本人確認が必要です。", "Nous devons vérifier votre identité avant que vous puissiez déposer.", "We moeten je identiteit verifiëren voordat je kunt storten.", "Precisamos verificar sua identidade antes que você possa depositar.", "Para yatırabilmen için kimliğini doğrulamamız gerekiyor.", "Necesitamos verificar tu identidad antes de que puedas depositar.", "입금하기 전에 본인 인증이 필요합니다.", "Dobbiamo verificare la tua identità prima che tu possa depositare.", "Πρέπει να επαληθεύσουμε την ταυτότητά σου πριν κάνεις κατάθεση.", "نحتاج إلى التحقق من هويتك قبل أن تتمكن من الإيداع.", "在您存款之前，我们需要验证您的身份。", "Než budete moci vkládat, musíme ověřit vaši totožnost.", "Перед пополнением нам нужно подтвердить вашу личность."],
    "Contact support": ["Support kontaktieren", "サポートに連絡", "Contacter le support", "Contact opnemen met support", "Falar com o suporte", "Destekle iletişime geç", "Contactar con soporte", "고객지원 문의", "Contatta l'assistenza", "Επικοινωνία με την υποστήριξη", "تواصل مع الدعم", "联系客服", "Kontaktovat podporu", "Связаться с поддержкой"],
    "We need to verify your identity before you are allowed to make transactions. Please complete the KYC procedure.": ["Wir müssen deine Identität bestätigen, bevor du Transaktionen durchführen kannst. Bitte schließe die KYC-Prüfung ab.", "取引を行う前に本人確認が必要です。KYC手続きを完了してください。", "Nous devons vérifier votre identité avant que vous puissiez effectuer des transactions. Veuillez compléter la procédure KYC.", "We moeten je identiteit verifiëren voordat je transacties kunt doen. Rond de KYC-procedure af.", "Precisamos verificar sua identidade antes que você possa fazer transações. Conclua o procedimento KYC.", "İşlem yapabilmen için kimliğini doğrulamamız gerekiyor. Lütfen KYC sürecini tamamla.", "Necesitamos verificar tu identidad antes de que puedas realizar transacciones. Completa el proceso KYC.", "거래하기 전에 본인 인증이 필요합니다. KYC 절차를 완료해 주세요.", "Dobbiamo verificare la tua identità prima che tu possa effettuare transazioni. Completa la procedura KYC.", "Πρέπει να επαληθεύσουμε την ταυτότητά σου πριν μπορέσεις να κάνεις συναλλαγές. Ολοκλήρωσε τη διαδικασία KYC.", "نحتاج إلى التحقق من هويتك قبل أن تتمكن من إجراء المعاملات. يرجى إكمال إجراءات KYC.", "在您进行交易之前，我们需要验证您的身份。请完成 KYC 验证流程。", "Než budete moci provádět transakce, musíme ověřit vaši totožnost. Dokončete prosím proces KYC.", "Прежде чем вы сможете совершать операции, нам нужно подтвердить вашу личность. Пожалуйста, пройдите процедуру KYC."],
    "Verify account": ["Konto verifizieren", "アカウントを認証", "Vérifier le compte", "Account verifiëren", "Verificar conta", "Hesabı doğrula", "Verificar cuenta", "계정 인증", "Verifica account", "Επαλήθευση λογαριασμού", "توثيق الحساب", "验证账户", "Ověřit účet", "Подтвердить аккаунт"],
    "Secure higher transaction limits by verifying your identity.": ["Sichere dir höhere Transaktionslimits, indem du deine Identität bestätigst.", "本人確認をすると、より高い取引限度額を利用できます。", "Obtenez des limites de transaction plus élevées en vérifiant votre identité.", "Krijg hogere transactielimieten door je identiteit te verifiëren.", "Garanta limites de transação mais altos verificando sua identidade.", "Kimliğini doğrulayarak daha yüksek işlem limitleri elde et.", "Consigue límites de transacción más altos verificando tu identidad.", "본인 인증으로 더 높은 거래 한도를 받으세요.", "Ottieni limiti di transazione più alti verificando la tua identità.", "Εξασφάλισε υψηλότερα όρια συναλλαγών επαληθεύοντας την ταυτότητά σου.", "احصل على حدود معاملات أعلى بالتحقق من هويتك.", "验证身份即可获得更高的交易限额。", "Ověřením totožnosti získáte vyšší limity transakcí.", "Подтвердите личность, чтобы получить более высокие лимиты на операции."],
    "Verify": ["Verifizieren", "認証する", "Vérifier", "Verifiëren", "Verificar", "Doğrula", "Verificar", "인증하기", "Verifica", "Επαλήθευση", "تحقق", "验证", "Ověřit", "Подтвердить"],
    "In review": ["In Prüfung", "審査中", "En cours d'examen", "In beoordeling", "Em análise", "İnceleniyor", "En revisión", "검토 중", "In verifica", "Υπό έλεγχο", "قيد المراجعة", "审核中", "Kontroluje se", "На проверке"],
    "Change amount": ["Betrag ändern", "金額を変更", "Modifier le montant", "Bedrag wijzigen", "Alterar valor", "Tutarı değiştir", "Cambiar importe", "금액 변경", "Modifica importo", "Αλλαγή ποσού", "تغيير المبلغ", "更改金额", "Změnit částku", "Изменить сумму"],
    "All": ["Alle", "すべて", "Tout", "Alles", "Tudo", "Tümü", "Todo", "전체", "Tutto", "Όλα", "الكل", "全部", "Vše", "Все"],
    "Deposits": ["Einzahlungen", "入金", "Dépôts", "Stortingen", "Depósitos", "Yatırımlar", "Depósitos", "입금", "Depositi", "Καταθέσεις", "الإيداعات", "存款", "Vklady", "Депозиты"],
    "Withdrawals": ["Auszahlungen", "出金", "Retraits", "Opnames", "Levantamentos", "Çekimler", "Retiros", "출금", "Prelievi", "Αναλήψεις", "السحوبات", "提款", "Výběry", "Выводы"],
    "Show QR code": ["QR-Code anzeigen", "QRコードを表示", "Afficher le code QR", "QR-code tonen", "Mostrar código QR", "QR kodu göster", "Mostrar código QR", "QR 코드 보기", "Mostra codice QR", "Εμφάνιση κωδικού QR", "إظهار رمز QR", "显示二维码", "Zobrazit QR kód", "Показать QR-код"],
    "Hide QR code": ["QR-Code ausblenden", "QRコードを隠す", "Masquer le code QR", "QR-code verbergen", "Ocultar código QR", "QR kodu gizle", "Ocultar código QR", "QR 코드 숨기기", "Nascondi codice QR", "Απόκρυψη κωδικού QR", "إخفاء رمز QR", "隐藏二维码", "Skrýt QR kód", "Скрыть QR-код"],
    "Your {c} deposit address": ["Deine {c}-Einzahlungsadresse", "あなたの{c}入金アドレス", "Votre adresse de dépôt {c}", "Je {c}-stortingsadres", "Seu endereço de depósito {c}", "{c} yatırım adresin", "Tu dirección de depósito de {c}", "내 {c} 입금 주소", "Il tuo indirizzo di deposito {c}", "Η διεύθυνση κατάθεσης {c} σου", "عنوان إيداع {c} الخاص بك", "你的 {c} 存款地址", "Vaše adresa pro vklad {c}", "Ваш адрес для пополнения {c}"],
    "Copy address": ["Adresse kopieren", "アドレスをコピー", "Copier l’adresse", "Adres kopiëren", "Copiar endereço", "Adresi kopyala", "Copiar dirección", "주소 복사", "Copia indirizzo", "Αντιγραφή διεύθυνσης", "نسخ العنوان", "复制地址", "Kopírovat adresu", "Скопировать адрес"],
    "Destination tag / memo": ["Destination Tag / Memo", "宛先タグ / メモ", "Tag de destination / mémo", "Destination tag / memo", "Tag de destino / memo", "Hedef etiketi / not", "Etiqueta de destino / memo", "대상 태그 / 메모", "Tag di destinazione / memo", "Ετικέτα προορισμού / σημείωμα", "وسم الوجهة / المذكرة", "目标标签 / 备注", "Cílový tag / memo", "Тег назначения / мемо"],
    "Copy": ["Kopieren", "コピー", "Copier", "Kopiëren", "Copiar", "Kopyala", "Copiar", "복사", "Copia", "Αντιγραφή", "نسخ", "复制", "Kopírovat", "Копировать"],
    "Continue to payment": ["Weiter zur Zahlung", "支払いへ進む", "Continuer vers le paiement", "Doorgaan naar betaling", "Continuar para o pagamento", "Ödemeye devam et", "Continuar al pago", "결제로 계속", "Continua al pagamento", "Συνέχεια στην πληρωμή", "المتابعة إلى الدفع", "继续付款", "Pokračovat k platbě", "Перейти к оплате"],
    "You will be sent to the payment page.": ["Du wirst zur Zahlungsseite weitergeleitet.", "支払いページに移動します。", "Vous allez être redirigé vers la page de paiement.", "Je wordt doorgestuurd naar de betaalpagina.", "Você será redirecionado para a página de pagamento.", "Ödeme sayfasına yönlendirileceksin.", "Te llevaremos a la página de pago.", "결제 페이지로 이동합니다.", "Verrai reindirizzato alla pagina di pagamento.", "Θα μεταφερθείς στη σελίδα πληρωμής.", "سيتم نقلك إلى صفحة الدفع.", "你将被转到付款页面。", "Budete přesměrováni na platební stránku.", "Вы будете перенаправлены на страницу оплаты."],
    "Continue": ["Weiter", "続ける", "Continuer", "Doorgaan", "Continuar", "Devam et", "Continuar", "계속", "Continua", "Συνέχεια", "متابعة", "继续", "Pokračovat", "Продолжить"],
    "No address returned": ["Keine Adresse erhalten", "アドレスが返されませんでした", "Aucune adresse reçue", "Geen adres ontvangen", "Nenhum endereço retornado", "Adres alınamadı", "No se recibió ninguna dirección", "주소를 받지 못했습니다", "Nessun indirizzo ricevuto", "Δεν επιστράφηκε διεύθυνση", "لم يتم إرجاع أي عنوان", "未返回地址", "Nebyla vrácena žádná adresa", "Адрес не получен"],
    "Please try another network.": ["Bitte versuch ein anderes Netzwerk.", "別のネットワークをお試しください。", "Veuillez essayer un autre réseau.", "Probeer een ander netwerk.", "Tente outra rede.", "Lütfen başka bir ağ dene.", "Prueba con otra red.", "다른 네트워크를 시도해 주세요.", "Prova un’altra rete.", "Δοκίμασε άλλο δίκτυο.", "يُرجى تجربة شبكة أخرى.", "请尝试其他网络。", "Zkuste prosím jinou síť.", "Попробуйте другую сеть."],
    "Send only {c} on {net} to this address.": ["Sende nur {c} über {net} an diese Adresse.", "このアドレスには{net}の{c}のみを送金してください。", "Envoyez uniquement des {c} sur {net} à cette adresse.", "Stuur alleen {c} via {net} naar dit adres.", "Envie apenas {c} na rede {net} para este endereço.", "Bu adrese yalnızca {net} üzerinden {c} gönder.", "Envía solo {c} por {net} a esta dirección.", "이 주소로는 {net}의 {c}만 보내세요.", "Invia solo {c} su {net} a questo indirizzo.", "Στείλε μόνο {c} μέσω {net} σε αυτή τη διεύθυνση.", "أرسل {c} فقط عبر {net} إلى هذا العنوان.", "仅通过 {net} 向此地址发送 {c}。", "Na tuto adresu posílejte pouze {c} v síti {net}.", "Отправляйте на этот адрес только {c} в сети {net}."],
    "Always include the destination tag.": ["Gib immer den Destination Tag an.", "必ず宛先タグを入力してください。", "Indiquez toujours le tag de destination.", "Vermeld altijd de destination tag.", "Sempre inclua o tag de destino.", "Hedef etiketini her zaman ekle.", "Incluye siempre la etiqueta de destino.", "대상 태그를 반드시 포함하세요.", "Includi sempre il tag di destinazione.", "Συμπερίλαβε πάντα την ετικέτα προορισμού.", "أضف وسم الوجهة دائمًا.", "请务必填写目标标签。", "Vždy uveďte cílový tag.", "Всегда указывайте тег назначения."],
    "Other coins or networks can be lost for good.": ["Andere Coins oder Netzwerke können endgültig verloren gehen.", "他の通貨やネットワークで送ると永久に失われる可能性があります。", "D’autres cryptos ou réseaux peuvent être définitivement perdus.", "Andere coins of netwerken kunnen definitief verloren gaan.", "Outras moedas ou redes podem ser perdidas para sempre.", "Başka coin veya ağlar kalıcı olarak kaybolabilir.", "Otras monedas o redes pueden perderse para siempre.", "다른 코인이나 네트워크로 보내면 영구적으로 손실될 수 있습니다.", "Altre monete o reti potrebbero andare perse per sempre.", "Άλλα νομίσματα ή δίκτυα μπορεί να χαθούν οριστικά.", "قد تُفقد العملات أو الشبكات الأخرى نهائيًا.", "其他币种或网络的资金可能永久丢失。", "Jiné mince nebo sítě mohou být nenávratně ztraceny.", "Другие монеты или сети могут быть потеряны навсегда."],
    "Minimum deposit": ["Mindesteinzahlung", "最低入金額", "Dépôt minimum", "Minimale storting", "Depósito mínimo", "Minimum yatırım", "Depósito mínimo", "최소 입금액", "Deposito minimo", "Ελάχιστη κατάθεση", "الحد الأدنى للإيداع", "最低存款", "Minimální vklad", "Минимальный депозит"],
    "Rate": ["Kurs", "レート", "Taux", "Koers", "Cotação", "Kur", "Tipo de cambio", "환율", "Tasso", "Ισοτιμία", "السعر", "汇率", "Kurz", "Курс"],
    "Credited": ["Gutschrift", "反映", "Crédité", "Bijgeschreven", "Creditado", "Hesaba geçiş", "Acreditado", "입금 반영", "Accredito", "Πίστωση", "الإضافة", "到账", "Připsání", "Зачисление"],
    "After network confirmation": ["Nach Netzwerkbestätigung", "ネットワーク承認後", "Après confirmation du réseau", "Na netwerkbevestiging", "Após a confirmação da rede", "Ağ onayından sonra", "Tras la confirmación de la red", "네트워크 확인 후", "Dopo la conferma della rete", "Μετά την επιβεβαίωση του δικτύου", "بعد تأكيد الشبكة", "网络确认后", "Po potvrzení sítí", "После подтверждения сети"],
    "Have a voucher code?": ["Hast du einen Gutscheincode?", "バウチャーコードをお持ちですか？", "Vous avez un code promo ?", "Heb je een vouchercode?", "Tem um código de voucher?", "Kupon kodun var mı?", "¿Tienes un código de cupón?", "바우처 코드가 있나요?", "Hai un codice voucher?", "Έχεις κωδικό κουπονιού;", "هل لديك رمز قسيمة؟", "有兑换码？", "Máte kód poukazu?", "Есть код ваучера?"],
    "Enter code": ["Code eingeben", "コードを入力", "Saisir le code", "Code invoeren", "Digite o código", "Kodu gir", "Introduce el código", "코드 입력", "Inserisci il codice", "Εισαγωγή κωδικού", "أدخل الرمز", "输入代码", "Zadejte kód", "Введите код"],
    "Redeem": ["Einlösen", "利用する", "Utiliser", "Inwisselen", "Resgatar", "Kullan", "Canjear", "사용", "Riscatta", "Εξαργύρωση", "استبدال", "兑换", "Uplatnit", "Активировать"],
    "No crypto yet?": ["Noch keine Krypto?", "まだ暗号資産をお持ちでないですか？", "Pas encore de crypto ?", "Nog geen crypto?", "Ainda sem cripto?", "Henüz kriptun yok mu?", "¿Aún no tienes cripto?", "아직 암호화폐가 없나요?", "Non hai ancora cripto?", "Δεν έχεις ακόμη κρύπτο;", "لا تملك عملات مشفرة بعد؟", "还没有加密货币？", "Ještě nemáte kryptoměny?", "Ещё нет криптовалюты?"],
    "Buy crypto": ["Krypto kaufen", "暗号資産を購入", "Acheter des cryptos", "Crypto kopen", "Comprar cripto", "Kripto satın al", "Comprar cripto", "암호화폐 구매", "Acquista cripto", "Αγορά κρύπτο", "شراء العملات المشفرة", "购买加密货币", "Koupit kryptoměny", "Купить криптовалюту"],
    "Choose currency": ["Währung wählen", "通貨を選択", "Choisir la devise", "Kies valuta", "Escolher moeda", "Para birimi seç", "Elegir moneda", "통화 선택", "Scegli la valuta", "Επιλογή νομίσματος", "اختر العملة", "选择币种", "Vyberte měnu", "Выберите валюту"],
    "Search coin": ["Coin suchen", "通貨を検索", "Rechercher une crypto", "Zoek coin", "Buscar moeda", "Coin ara", "Buscar moneda", "코인 검색", "Cerca moneta", "Αναζήτηση νομίσματος", "ابحث عن عملة", "搜索币种", "Hledat minci", "Поиск монеты"],
    "Your wallets": ["Deine Wallets", "あなたのウォレット", "Vos portefeuilles", "Je wallets", "Suas carteiras", "Cüzdanların", "Tus billeteras", "내 지갑", "I tuoi wallet", "Τα πορτοφόλια σου", "محافظك", "你的钱包", "Vaše peněženky", "Ваши кошельки"],
    "All currencies": ["Alle Währungen", "すべての通貨", "Toutes les devises", "Alle valuta", "Todas as moedas", "Tüm para birimleri", "Todas las monedas", "모든 통화", "Tutte le valute", "Όλα τα νομίσματα", "جميع العملات", "全部币种", "Všechny měny", "Все валюты"],
    "Withdrawal is unavailable": ["Auszahlung nicht verfügbar", "出金は現在ご利用いただけません", "Le retrait est indisponible", "Opnemen is niet beschikbaar", "Saque indisponível", "Çekim şu anda kullanılamıyor", "El retiro no está disponible", "출금을 이용할 수 없습니다", "Prelievo non disponibile", "Η ανάληψη δεν είναι διαθέσιμη", "السحب غير متاح", "提款暂不可用", "Výběr není k dispozici", "Вывод недоступен"],
    "Nothing to withdraw yet": ["Noch nichts zum Auszahlen", "出金できる残高はまだありません", "Rien à retirer pour l’instant", "Nog niets om op te nemen", "Nada para sacar ainda", "Henüz çekilecek bakiye yok", "Aún no hay nada para retirar", "아직 출금할 금액이 없습니다", "Ancora nulla da prelevare", "Δεν υπάρχει ακόμη τίποτα για ανάληψη", "لا يوجد ما يمكن سحبه بعد", "暂无可提款金额", "Zatím není co vybrat", "Пока нечего выводить"],
    "Your crypto balances will show up here.": ["Hier erscheinen deine Krypto-Guthaben.", "暗号資産の残高はここに表示されます。", "Vos soldes crypto s’afficheront ici.", "Je cryptosaldi verschijnen hier.", "Seus saldos em cripto aparecerão aqui.", "Kripto bakiyelerin burada görünecek.", "Tus saldos en cripto aparecerán aquí.", "암호화폐 잔액이 여기에 표시됩니다.", "Qui vedrai i tuoi saldi in cripto.", "Τα υπόλοιπα κρύπτο σου θα εμφανίζονται εδώ.", "ستظهر أرصدتك من العملات المشفرة هنا.", "你的加密货币余额将显示在这里。", "Zde se zobrazí vaše kryptozůstatky.", "Здесь появятся ваши криптобалансы."],
    "Withdrawal requested": ["Auszahlung angefordert", "出金をリクエストしました", "Retrait demandé", "Opname aangevraagd", "Saque solicitado", "Çekim talep edildi", "Retiro solicitado", "출금이 요청되었습니다", "Prelievo richiesto", "Η ανάληψη υποβλήθηκε", "تم طلب السحب", "已提交提款申请", "Výběr byl zadán", "Запрос на вывод отправлен"],
    "Check your email": ["Prüfe deine E-Mails", "メールをご確認ください", "Vérifiez vos e-mails", "Controleer je e-mail", "Verifique seu e-mail", "E-postanı kontrol et", "Revisa tu correo", "이메일을 확인하세요", "Controlla la tua email", "Έλεγξε το email σου", "تحقق من بريدك الإلكتروني", "请查收邮件", "Zkontrolujte svůj e-mail", "Проверьте почту"],
    "{amt} is on its way to {addr}. You can follow it under Transactions, Wallet.": ["{amt} ist unterwegs an {addr}. Du kannst die Auszahlung unter Transaktionen, Wallet verfolgen.", "{amt}を{addr}へ送金中です。取引履歴の「ウォレット」で確認できます。", "{amt} est en route vers {addr}. Vous pouvez suivre le retrait dans Transactions, Portefeuille.", "{amt} is onderweg naar {addr}. Je kunt het volgen onder Transacties, Wallet.", "{amt} está a caminho de {addr}. Você pode acompanhar em Transações, Carteira.", "{amt} {addr} adresine gönderiliyor. İşlemler, Cüzdan bölümünden takip edebilirsin.", "{amt} va de camino a {addr}. Puedes seguirlo en Transacciones, Billetera.", "{amt}을(를) {addr}(으)로 보내는 중입니다. 거래 내역의 지갑에서 확인할 수 있습니다.", "{amt} è in viaggio verso {addr}. Puoi seguirlo in Transazioni, Wallet.", "Τα {amt} είναι καθ’ οδόν προς {addr}. Μπορείς να τα παρακολουθήσεις στις Συναλλαγές, Πορτοφόλι.", "{amt} في طريقه إلى {addr}. يمكنك متابعته في المعاملات، المحفظة.", "{amt} 正在发送至 {addr}。你可以在交易记录的钱包中查看进度。", "{amt} je na cestě na {addr}. Můžete ho sledovat v Transakce, Peněženka.", "{amt} отправлено на {addr}. Отслеживать можно в разделе Транзакции, Кошелёк."],
    "We sent you a confirmation link. Open it to release your {amt} withdrawal.": ["Wir haben dir einen Bestätigungslink geschickt. Öffne ihn, um deine Auszahlung von {amt} freizugeben.", "確認リンクを送信しました。リンクを開くと{amt}の出金が実行されます。", "Nous vous avons envoyé un lien de confirmation. Ouvrez-le pour valider votre retrait de {amt}.", "We hebben je een bevestigingslink gestuurd. Open hem om je opname van {amt} vrij te geven.", "Enviamos um link de confirmação. Abra-o para liberar seu saque de {amt}.", "Sana bir onay bağlantısı gönderdik. {amt} tutarındaki çekimini onaylamak için bağlantıyı aç.", "Te enviamos un enlace de confirmación. Ábrelo para liberar tu retiro de {amt}.", "확인 링크를 보내드렸습니다. 링크를 열어 {amt} 출금을 진행하세요.", "Ti abbiamo inviato un link di conferma. Aprilo per sbloccare il prelievo di {amt}.", "Σου στείλαμε σύνδεσμο επιβεβαίωσης. Άνοιξέ τον για να ολοκληρωθεί η ανάληψη {amt}.", "أرسلنا لك رابط تأكيد. افتحه لإتمام سحب {amt}.", "我们已向你发送确认链接。打开链接即可完成 {amt} 的提款。", "Poslali jsme vám potvrzovací odkaz. Otevřete ho a uvolněte výběr {amt}.", "Мы отправили вам ссылку для подтверждения. Откройте её, чтобы подтвердить вывод {amt}."],
    "Done": ["Fertig", "完了", "Terminé", "Klaar", "Concluir", "Tamam", "Listo", "완료", "Fatto", "Τέλος", "تم", "完成", "Hotovo", "Готово"],
    "Confirm withdrawal": ["Auszahlung bestätigen", "出金を確定", "Confirmer le retrait", "Opname bevestigen", "Confirmar saque", "Çekimi onayla", "Confirmar retiro", "출금 확인", "Conferma prelievo", "Επιβεβαίωση ανάληψης", "تأكيد السحب", "确认提款", "Potvrdit výběr", "Подтвердить вывод"],
    "You withdraw": ["Du zahlst aus", "出金額", "Vous retirez", "Je neemt op", "Você saca", "Çekilecek tutar", "Retiras", "출금 금액", "Prelevi", "Αναλαμβάνεις", "المبلغ المسحوب", "提款金额", "Vybíráte", "Вы выводите"],
    "To address": ["An Adresse", "送金先アドレス", "Vers l’adresse", "Naar adres", "Para o endereço", "Alıcı adresi", "A la dirección", "받는 주소", "All’indirizzo", "Προς διεύθυνση", "إلى العنوان", "收款地址", "Na adresu", "На адрес"],
    "Destination tag": ["Destination Tag", "宛先タグ", "Tag de destination", "Destination tag", "Tag de destino", "Hedef etiketi", "Etiqueta de destino", "대상 태그", "Tag di destinazione", "Ετικέτα προορισμού", "وسم الوجهة", "目标标签", "Cílový tag", "Тег назначения"],
    "Network fee": ["Netzwerkgebühr", "ネットワーク手数料", "Frais de réseau", "Netwerkkosten", "Taxa de rede", "Ağ ücreti", "Comisión de red", "네트워크 수수료", "Commissione di rete", "Τέλος δικτύου", "رسوم الشبكة", "网络手续费", "Poplatek sítě", "Комиссия сети"],
    "You receive": ["Du erhältst", "受取額", "Vous recevez", "Je ontvangt", "Você recebe", "Alacağın tutar", "Recibes", "받는 금액", "Ricevi", "Λαμβάνεις", "ستستلم", "到账金额", "Obdržíte", "Вы получите"],
    "This address doesn't look like a {net} address.": ["Diese Adresse sieht nicht wie eine {net}-Adresse aus.", "このアドレスは{net}のアドレスではないようです。", "Cette adresse ne ressemble pas à une adresse {net}.", "Dit adres lijkt geen {net}-adres.", "Este endereço não parece ser um endereço {net}.", "Bu adres bir {net} adresine benzemiyor.", "Esta dirección no parece una dirección de {net}.", "이 주소는 {net} 주소가 아닌 것 같습니다.", "Questo indirizzo non sembra un indirizzo {net}.", "Αυτή η διεύθυνση δεν μοιάζει με διεύθυνση {net}.", "لا يبدو هذا العنوان عنوان {net}.", "此地址看起来不是 {net} 地址。", "Tato adresa nevypadá jako adresa {net}.", "Этот адрес не похож на адрес {net}."],
    "Double check the address and the network. Crypto sent to the wrong address can't be recovered.": ["Prüfe Adresse und Netzwerk genau. An eine falsche Adresse gesendete Krypto kann nicht zurückgeholt werden.", "アドレスとネットワークをよくご確認ください。誤ったアドレスに送った暗号資産は取り戻せません。", "Vérifiez bien l’adresse et le réseau. Les cryptos envoyées à une mauvaise adresse ne peuvent pas être récupérées.", "Controleer het adres en het netwerk goed. Crypto die naar een verkeerd adres is gestuurd, kan niet worden teruggehaald.", "Confira o endereço e a rede. Cripto enviada para o endereço errado não pode ser recuperada.", "Adresi ve ağı iki kez kontrol et. Yanlış adrese gönderilen kripto geri alınamaz.", "Revisa bien la dirección y la red. Las criptomonedas enviadas a una dirección equivocada no se pueden recuperar.", "주소와 네트워크를 다시 확인하세요. 잘못된 주소로 보낸 암호화폐는 되찾을 수 없습니다.", "Ricontrolla indirizzo e rete. Le cripto inviate all’indirizzo sbagliato non possono essere recuperate.", "Έλεγξε ξανά τη διεύθυνση και το δίκτυο. Κρύπτο που στέλνονται σε λάθος διεύθυνση δεν ανακτώνται.", "تحقق جيدًا من العنوان والشبكة. لا يمكن استرداد العملات المشفرة المرسلة إلى عنوان خاطئ.", "请仔细核对地址和网络。发送到错误地址的加密货币无法找回。", "Zkontrolujte adresu a síť. Kryptoměny odeslané na špatnou adresu nelze získat zpět.", "Проверьте адрес и сеть. Криптовалюту, отправленную на неверный адрес, вернуть невозможно."],
    "Withdrawals open in {t}": ["Auszahlungen möglich in {t}", "出金可能まで {t}", "Retraits possibles dans {t}", "Opnames mogelijk over {t}", "Saques liberados em {t}", "Çekimler {t} sonra açılır", "Retiros disponibles en {t}", "{t} 후 출금 가능", "Prelievi disponibili tra {t}", "Οι αναλήψεις ανοίγουν σε {t}", "تتاح السحوبات خلال {t}", "{t} 后可提现", "Výběry budou možné za {t}", "Вывод станет доступен через {t}"],
    "Available in {t}": ["Verfügbar in {t}", "あと {t} で利用可能", "Disponible dans {t}", "Beschikbaar over {t}", "Disponível em {t}", "{t} sonra", "Disponible en {t}", "{t} 후 가능", "Disponibile tra {t}", "Διαθέσιμο σε {t}", "متاح خلال {t}", "{t} 后可用", "Dostupné za {t}", "Доступно через {t}"],
    "After a sports bet is settled, we wait {n} minutes before a withdrawal can go through, in case the result is corrected. You can fill in your withdrawal now.": ["Nach der Abrechnung einer Sportwette warten wir {n} Minuten, bevor eine Auszahlung möglich ist, falls das Ergebnis korrigiert wird. Du kannst deine Auszahlung schon jetzt ausfüllen.", "スポーツベットの確定後、結果が修正される場合に備えて、出金まで{n}分お待ちいただきます。出金内容は今のうちに入力できます。", "Après le règlement d’un pari sportif, nous attendons {n} minutes avant qu’un retrait soit possible, au cas où le résultat serait corrigé. Vous pouvez déjà remplir votre retrait.", "Nadat een sportweddenschap is afgerekend, wachten we {n} minuten voordat een opname kan, voor het geval de uitslag wordt gecorrigeerd. Je kunt je opname nu al invullen.", "Depois que uma aposta esportiva é liquidada, esperamos {n} minutos antes de liberar um saque, caso o resultado seja corrigido. Você já pode preencher seu saque.", "Bir spor bahsi sonuçlandıktan sonra, sonucun düzeltilme ihtimaline karşı çekim için {n} dakika bekliyoruz. Çekim bilgilerini şimdiden doldurabilirsin.", "Cuando se liquida una apuesta deportiva, esperamos {n} minutos antes de procesar un retiro, por si se corrige el resultado. Ya puedes completar tu retiro.", "스포츠 베팅이 정산되면 결과가 정정될 경우를 대비해 {n}분 후에 출금할 수 있습니다. 출금 정보는 지금 미리 입력할 수 있습니다.", "Dopo la liquidazione di una scommessa sportiva aspettiamo {n} minuti prima di consentire un prelievo, nel caso il risultato venga corretto. Puoi già compilare il prelievo.", "Μετά την εκκαθάριση ενός αθλητικού στοιχήματος περιμένουμε {n} λεπτά πριν από μια ανάληψη, σε περίπτωση που διορθωθεί το αποτέλεσμα. Μπορείς να συμπληρώσεις την ανάληψή σου από τώρα.", "بعد تسوية رهان رياضي، ننتظر {n} دقائق قبل إتمام أي سحب، تحسبًا لتصحيح النتيجة. يمكنك تعبئة طلب السحب الآن.", "体育投注结算后，为防结果更正，我们需等待 {n} 分钟才能提现。你现在就可以先填写提现信息。", "Po vyhodnocení sportovní sázky čekáme {n} minut, než lze provést výběr, pro případ opravy výsledku. Výběr můžete vyplnit už teď.", "После расчёта спортивной ставки мы ждём {n} минут, прежде чем можно вывести средства, на случай исправления результата. Заявку на вывод можно заполнить уже сейчас."],
    "Wager {x} more to withdraw": ["Setze noch {x}, um auszuzahlen", "出金するにはあと {x} のベットが必要です", "Misez encore {x} pour retirer", "Zet nog {x} in om op te nemen", "Aposte mais {x} para sacar", "Çekim için {x} daha bahis yap", "Apuesta {x} más para retirar", "출금하려면 {x} 더 베팅하세요", "Gioca ancora {x} per prelevare", "Στοιχημάτισε ακόμα {x} για ανάληψη", "راهن بمبلغ {x} إضافي لتتمكن من السحب", "再投注 {x} 即可提现", "Vsaďte ještě {x}, abyste mohli vybrat", "Сделайте ставки ещё на {x}, чтобы вывести средства"],
    "We've seen {amt} on the network. It's added to your balance automatically once it's confirmed, usually within minutes.": ["Wir haben {amt} im Netzwerk gesehen. Der Betrag wird nach der Bestätigung automatisch gutgeschrieben, meist innerhalb weniger Minuten.", "ネットワーク上で {amt} を確認しました。承認され次第、自動で残高に反映されます（通常数分以内）。", "Nous avons vu {amt} sur le réseau. Le montant est crédité automatiquement dès sa confirmation, en général en quelques minutes.", "We hebben {amt} op het netwerk gezien. Het wordt automatisch bijgeschreven zodra het is bevestigd, meestal binnen enkele minuten.", "Vimos {amt} na rede. O valor é creditado automaticamente assim que for confirmado, geralmente em poucos minutos.", "{amt} ağda görüldü. Onaylandığında bakiyene otomatik olarak eklenir, genellikle birkaç dakika içinde.", "Hemos visto {amt} en la red. Se acredita automáticamente en cuanto se confirma, normalmente en unos minutos.", "네트워크에서 {amt}이(가) 확인되었습니다. 승인되면 보통 몇 분 안에 잔액에 자동으로 반영됩니다.", "Abbiamo visto {amt} sulla rete. Viene accreditato automaticamente appena confermato, di solito in pochi minuti.", "Είδαμε {amt} στο δίκτυο. Πιστώνεται αυτόματα μόλις επιβεβαιωθεί, συνήθως μέσα σε λίγα λεπτά.", "رأينا {amt} على الشبكة. تتم إضافته إلى رصيدك تلقائيًا بعد تأكيده، عادةً خلال دقائق.", "我们已在网络上看到 {amt}。确认后将自动计入你的余额，通常只需几分钟。", "Vidíme {amt} v síti. Po potvrzení se automaticky připíše na váš zůstatek, obvykle během několika minut.", "Мы видим {amt} в сети. Сумма будет автоматически зачислена после подтверждения, обычно в течение нескольких минут."],
    "We're processing your {amt} withdrawal. It's usually sent within minutes.": ["Wir bearbeiten deine Auszahlung über {amt}. Sie wird meist innerhalb weniger Minuten gesendet.", "{amt} の出金を処理中です。通常数分以内に送金されます。", "Nous traitons votre retrait de {amt}. Il est généralement envoyé en quelques minutes.", "We verwerken je opname van {amt}. Deze wordt meestal binnen enkele minuten verzonden.", "Estamos processando seu saque de {amt}. Normalmente ele é enviado em poucos minutos.", "{amt} tutarındaki çekimin işleniyor. Genellikle birkaç dakika içinde gönderilir.", "Estamos procesando tu retiro de {amt}. Normalmente se envía en unos minutos.", "{amt} 출금을 처리 중입니다. 보통 몇 분 안에 전송됩니다.", "Stiamo elaborando il tuo prelievo di {amt}. Di solito viene inviato in pochi minuti.", "Επεξεργαζόμαστε την ανάληψή σου των {amt}. Συνήθως αποστέλλεται μέσα σε λίγα λεπτά.", "نقوم بمعالجة سحبك بقيمة {amt}. يُرسل عادةً خلال دقائق.", "我们正在处理你的 {amt} 提现，通常几分钟内发出。", "Zpracováváme váš výběr {amt}. Obvykle je odeslán během několika minut.", "Мы обрабатываем ваш вывод {amt}. Обычно он отправляется в течение нескольких минут."],
    "Pending transactions": ["Ausstehende Transaktionen", "保留中の取引", "Transactions en attente", "Openstaande transacties", "Transações pendentes", "Bekleyen işlemler", "Transacciones pendientes", "대기 중인 거래", "Transazioni in sospeso", "Εκκρεμείς συναλλαγές", "المعاملات المعلقة", "待处理交易", "Čekající transakce", "Ожидающие транзакции"],
    "All deposits need to be wagered {n}x": ["Alle Einzahlungen müssen {n}x umgesetzt werden", "すべての入金は{n}倍のベットが必要です", "Tous les dépôts doivent être misés {n}x", "Alle stortingen moeten {n}x worden ingezet", "Todos os depósitos precisam ser apostados {n}x", "Tüm yatırımlar {n}x çevrilmelidir", "Todos los depósitos deben apostarse {n}x", "모든 입금은 {n}배 베팅해야 합니다", "Tutti i depositi devono essere giocati {n}x", "Όλες οι καταθέσεις πρέπει να στοιχηματιστούν {n}x", "يجب المراهنة بجميع الإيداعات {n} مرة", "所有存款需投注 {n} 倍", "Všechny vklady je nutné prosázet {n}x", "Все депозиты нужно отыграть {n}x"],
    "Credited after network confirmation": ["Gutschrift nach Netzwerkbestätigung", "ネットワーク承認後に反映", "Crédité après confirmation du réseau", "Bijgeschreven na netwerkbevestiging", "Creditado após confirmação da rede", "Ağ onayından sonra yatırılır", "Se acredita tras la confirmación de la red", "네트워크 승인 후 입금", "Accreditato dopo la conferma della rete", "Πιστώνεται μετά την επιβεβαίωση του δικτύου", "يُضاف بعد تأكيد الشبكة", "网络确认后到账", "Připsáno po potvrzení sítě", "Зачисляется после подтверждения сети"],
    "Edit": ["Bearbeiten", "編集", "Modifier", "Bewerken", "Editar", "Düzenle", "Editar", "편집", "Modifica", "Επεξεργασία", "تعديل", "编辑", "Upravit", "Изменить"],
    "Sending…": ["Wird gesendet…", "送信中…", "Envoi…", "Bezig met verzenden…", "Enviando…", "Gönderiliyor…", "Enviando…", "전송 중…", "Invio in corso…", "Αποστολή…", "جارٍ الإرسال…", "发送中…", "Odesílání…", "Отправка…"],
    "Withdraw from": ["Auszahlen von", "出金元", "Retirer depuis", "Opnemen van", "Sacar de", "Çekim yapılacak cüzdan", "Retirar de", "출금할 지갑", "Preleva da", "Ανάληψη από", "السحب من", "提款来源", "Vybrat z", "Вывести с"],
    "Available {v}": ["Verfügbar {v}", "利用可能 {v}", "Disponible {v}", "Beschikbaar {v}", "Disponível {v}", "Kullanılabilir {v}", "Disponible {v}", "사용 가능 {v}", "Disponibile {v}", "Διαθέσιμο {v}", "المتاح {v}", "可用 {v}", "K dispozici {v}", "Доступно {v}"],
    "Saved address": ["Gespeicherte Adresse", "保存済みアドレス", "Adresse enregistrée", "Opgeslagen adres", "Endereço salvo", "Kayıtlı adres", "Dirección guardada", "저장된 주소", "Indirizzo salvato", "Αποθηκευμένη διεύθυνση", "عنوان محفوظ", "已保存的地址", "Uložená adresa", "Сохранённый адрес"],
    "{net} address": ["{net}-Adresse", "{net} アドレス", "Adresse {net}", "{net}-adres", "Endereço {net}", "{net} adresi", "Dirección de {net}", "{net} 주소", "Indirizzo {net}", "Διεύθυνση {net}", "عنوان {net}", "{net} 地址", "Adresa {net}", "Адрес {net}"],
    "Paste your {c} address": ["Füge deine {c}-Adresse ein", "{c}アドレスを貼り付け", "Collez votre adresse {c}", "Plak je {c}-adres", "Cole seu endereço {c}", "{c} adresini yapıştır", "Pega tu dirección de {c}", "{c} 주소를 붙여넣으세요", "Incolla il tuo indirizzo {c}", "Επικόλλησε τη διεύθυνση {c} σου", "الصق عنوان {c} الخاص بك", "粘贴你的 {c} 地址", "Vložte svou adresu {c}", "Вставьте свой адрес {c}"],
    "Paste": ["Einfügen", "貼り付け", "Coller", "Plakken", "Colar", "Yapıştır", "Pegar", "붙여넣기", "Incolla", "Επικόλληση", "لصق", "粘贴", "Vložit", "Вставить"],
    "Required by most exchanges": ["Von den meisten Börsen verlangt", "ほとんどの取引所で必要です", "Exigé par la plupart des plateformes d’échange", "Vereist door de meeste exchanges", "Exigido pela maioria das corretoras", "Çoğu borsa tarafından istenir", "Lo exigen la mayoría de los exchanges", "대부분의 거래소에서 필요합니다", "Richiesto dalla maggior parte degli exchange", "Απαιτείται από τα περισσότερα ανταλλακτήρια", "مطلوب لدى معظم منصات التداول", "大多数交易所要求填写", "Vyžaduje většina burz", "Требуется большинством бирж"],
    "Amount": ["Betrag", "金額", "Montant", "Bedrag", "Valor", "Tutar", "Importe", "금액", "Importo", "Ποσό", "المبلغ", "金额", "Částka", "Сумма"],
    "Available": ["Verfügbar", "利用可能", "Disponible", "Beschikbaar", "Disponível", "Kullanılabilir", "Disponible", "사용 가능", "Disponibile", "Διαθέσιμο", "المتاح", "可用", "K dispozici", "Доступно"],
    "Max": ["Max.", "最大", "Max", "Max", "Máx.", "Maks.", "Máx.", "최대", "Max", "Μέγ.", "الحد الأقصى", "最大", "Max", "Макс."],
    "{amt} is bonus money and can't be withdrawn until wagering is done.": ["{amt} ist Bonusgeld und kann erst nach Erfüllung der Umsatzbedingungen ausgezahlt werden.", "{amt}はボーナス資金のため、賭け条件を達成するまで出金できません。", "{amt} est de l’argent bonus et ne peut pas être retiré avant la fin des conditions de mise.", "{amt} is bonusgeld en kan pas worden opgenomen als aan de inzetvereisten is voldaan.", "{amt} é dinheiro de bônus e não pode ser sacado até o rollover ser cumprido.", "{amt} bonus parasıdır ve çevrim şartı tamamlanana kadar çekilemez.", "{amt} es dinero de bono y no se puede retirar hasta completar el requisito de apuesta.", "{amt}은(는) 보너스 머니이므로 베팅 조건을 충족해야 출금할 수 있습니다.", "{amt} è denaro bonus e non può essere prelevato finché non completi il requisito di puntata.", "Τα {amt} είναι χρήματα μπόνους και δεν μπορούν να αναληφθούν μέχρι να ολοκληρωθεί ο τζίρος.", "{amt} أموال مكافأة ولا يمكن سحبها حتى إتمام شروط الرهان.", "{amt} 为奖金，完成流水要求后才可提款。", "{amt} jsou bonusové peníze a nelze je vybrat, dokud nesplníte podmínky sázek.", "{amt} являются бонусными средствами, их нельзя вывести до выполнения условий отыгрыша."],
    "Minimum": ["Minimum", "最低額", "Minimum", "Minimum", "Mínimo", "Minimum", "Mínimo", "최소", "Minimo", "Ελάχιστο", "الحد الأدنى", "最低", "Minimum", "Минимум"],
    "Processing": ["Bearbeitung", "処理時間", "Traitement", "Verwerking", "Processamento", "İşlem süresi", "Procesamiento", "처리 시간", "Elaborazione", "Επεξεργασία", "المعالجة", "处理时间", "Zpracování", "Обработка"],
    "Usually within minutes": ["Meist innerhalb von Minuten", "通常数分以内", "Généralement en quelques minutes", "Meestal binnen enkele minuten", "Normalmente em poucos minutos", "Genellikle birkaç dakika içinde", "Normalmente en minutos", "보통 몇 분 이내", "Di solito in pochi minuti", "Συνήθως μέσα σε λίγα λεπτά", "عادةً خلال دقائق", "通常几分钟内", "Obvykle během několika minut", "Обычно в течение нескольких минут"],
    "Prefer the old flow?": ["Lieber den alten Ablauf?", "以前の画面を使いますか？", "Vous préférez l’ancien parcours ?", "Liever de oude manier?", "Prefere o fluxo antigo?", "Eski akışı mı tercih ediyorsun?", "¿Prefieres el flujo anterior?", "이전 방식을 원하시나요?", "Preferisci la vecchia procedura?", "Προτιμάς την παλιά διαδικασία;", "تفضل الطريقة القديمة؟", "想使用旧版流程？", "Dáváte přednost starému postupu?", "Предпочитаете старый вариант?"],
    "Classic withdrawal": ["Klassische Auszahlung", "従来の出金", "Retrait classique", "Klassieke opname", "Saque clássico", "Klasik çekim", "Retiro clásico", "기존 출금", "Prelievo classico", "Κλασική ανάληψη", "السحب الكلاسيكي", "经典提款", "Klasický výběr", "Классический вывод"],
    "Looks like a valid {net} address": ["Sieht nach einer gültigen {net}-Adresse aus", "有効な{net}アドレスのようです", "Semble être une adresse {net} valide", "Lijkt een geldig {net}-adres", "Parece um endereço {net} válido", "Geçerli bir {net} adresine benziyor", "Parece una dirección de {net} válida", "유효한 {net} 주소로 보입니다", "Sembra un indirizzo {net} valido", "Μοιάζει με έγκυρη διεύθυνση {net}", "يبدو عنوان {net} صالحًا", "看起来是有效的 {net} 地址", "Vypadá jako platná adresa {net}", "Похоже на действительный адрес {net}"],
    "This doesn't look like a {net} address": ["Das sieht nicht wie eine {net}-Adresse aus", "{net}のアドレスではないようです", "Cela ne ressemble pas à une adresse {net}", "Dit lijkt geen {net}-adres", "Isso não parece um endereço {net}", "Bu bir {net} adresine benzemiyor", "Esto no parece una dirección de {net}", "{net} 주소가 아닌 것 같습니다", "Non sembra un indirizzo {net}", "Δεν μοιάζει με διεύθυνση {net}", "لا يبدو هذا عنوان {net}", "这看起来不是 {net} 地址", "Nevypadá jako adresa {net}", "Не похоже на адрес {net}"],
    "More than your available balance": ["Mehr als dein verfügbares Guthaben", "利用可能な残高を超えています", "Supérieur à votre solde disponible", "Meer dan je beschikbare saldo", "Mais do que seu saldo disponível", "Kullanılabilir bakiyenden fazla", "Más que tu saldo disponible", "사용 가능한 잔액을 초과합니다", "Più del tuo saldo disponibile", "Περισσότερα από το διαθέσιμο υπόλοιπό σου", "أكثر من رصيدك المتاح", "超出可用余额", "Více než váš dostupný zůstatek", "Больше доступного баланса"],
    "Minimum is {v}": ["Minimum ist {v}", "最低額は{v}です", "Le minimum est de {v}", "Minimum is {v}", "O mínimo é {v}", "Minimum {v}", "El mínimo es {v}", "최소 금액은 {v}입니다", "Il minimo è {v}", "Το ελάχιστο είναι {v}", "الحد الأدنى {v}", "最低为 {v}", "Minimum je {v}", "Минимум {v}"],
    "The site asked for a security check. Reload the page and try again.": ["Die Seite hat eine Sicherheitsprüfung angefordert. Lade die Seite neu und versuch es noch einmal.", "セキュリティチェックが求められました。ページを再読み込みしてもう一度お試しください。", "Le site a demandé une vérification de sécurité. Rechargez la page et réessayez.", "De site vroeg om een beveiligingscontrole. Laad de pagina opnieuw en probeer het nog eens.", "O site solicitou uma verificação de segurança. Recarregue a página e tente novamente.", "Site bir güvenlik kontrolü istedi. Sayfayı yenileyip tekrar dene.", "El sitio pidió una comprobación de seguridad. Recarga la página e inténtalo de nuevo.", "사이트에서 보안 확인을 요청했습니다. 페이지를 새로고침한 후 다시 시도하세요.", "Il sito ha richiesto un controllo di sicurezza. Ricarica la pagina e riprova.", "Ο ιστότοπος ζήτησε έλεγχο ασφαλείας. Φόρτωσε ξανά τη σελίδα και δοκίμασε πάλι.", "طلب الموقع إجراء تحقق أمني. أعد تحميل الصفحة وحاول مجددًا.", "网站要求进行安全验证。请刷新页面后重试。", "Stránka požádala o bezpečnostní kontrolu. Načtěte stránku znovu a zkuste to znovu.", "Сайт запросил проверку безопасности. Перезагрузите страницу и попробуйте снова."],
    "Language": ["Sprache", "言語", "Langue", "Taal", "Idioma", "Dil", "Idioma", "언어", "Lingua", "Γλώσσα", "اللغة", "语言", "Jazyk", "Язык"],
    "Caps Lock is on": ["Feststelltaste ist aktiv", "Caps Lockがオンです", "Verr. Maj est activé", "Caps Lock staat aan", "Caps Lock está ativado", "Caps Lock açık", "Bloq Mayús está activado", "Caps Lock가 켜져 있습니다", "Il blocco maiuscole è attivo", "Το Caps Lock είναι ενεργό", "مفتاح Caps Lock مفعّل", "大写锁定已开启", "Caps Lock je zapnutý", "Включён Caps Lock"],
    "Promo Code {opt}": ["Promo-Code {opt}", "プロモコード {opt}", "Code promo {opt}", "Promocode {opt}", "Código promocional {opt}", "Promosyon kodu {opt}", "Código promocional {opt}", "프로모션 코드 {opt}", "Codice promo {opt}", "Κωδικός προσφοράς {opt}", "رمز ترويجي {opt}", "优惠码 {opt}", "Promo kód {opt}"],
    "optional": ["optional", "任意", "facultatif", "optioneel", "opcional", "isteğe bağlı", "opcional", "선택 사항", "facoltativo", "προαιρετικό", "اختياري", "可选", "nepovinné"],
    "Forgot password?": ["Passwort vergessen?", "パスワードをお忘れですか？", "Mot de passe oublié ?", "Wachtwoord vergeten?", "Esqueceu a senha?", "Şifreni mi unuttun?", "¿Olvidaste tu contraseña?", "비밀번호를 잊으셨나요?", "Password dimenticata?", "Ξέχασες τον κωδικό;", "نسيت كلمة المرور؟", "忘记密码？", "Zapomněli jste heslo?", "Забыли пароль?"],
    "Did you mean {email}?": ["Meintest du {email}?", "{email} のことですか？", "Vouliez-vous dire {email} ?", "Bedoelde je {email}?", "Você quis dizer {email}?", "{email} mı demek istedin?", "¿Quisiste decir {email}?", "{email}을(를) 입력하려고 하셨나요?", "Intendevi {email}?", "Μήπως εννοούσες {email};", "هل تقصد {email}؟", "你是想输入 {email} 吗？", "Mysleli jste {email}?", "Возможно, вы имели в виду {email}?"],
    "Screen name": ["Anzeigename", "表示名", "Pseudo", "Schermnaam", "Nome de exibição", "Görünen ad", "Nombre visible", "표시 이름", "Nome visualizzato", "Όνομα εμφάνισης", "اسم العرض", "昵称", "Přezdívka", "Отображаемое имя"],
    "Save": ["Speichern", "保存", "Enregistrer", "Opslaan", "Salvar", "Kaydet", "Guardar", "저장", "Salva", "Αποθήκευση", "حفظ", "保存", "Uložit", "Сохранить"],
    "Shown to other players in live and multiplayer games.": ["Wird anderen Spielern in Live- und Multiplayer-Spielen angezeigt.", "ライブゲームやマルチプレイヤーゲームで他のプレイヤーに表示されます。", "Visible par les autres joueurs dans les jeux en direct et multijoueurs.", "Zichtbaar voor andere spelers in live- en multiplayerspellen.", "Exibido para outros jogadores em jogos ao vivo e multiplayer.", "Canlı ve çok oyunculu oyunlarda diğer oyunculara gösterilir.", "Se muestra a otros jugadores en juegos en vivo y multijugador.", "라이브 및 멀티플레이 게임에서 다른 플레이어에게 표시됩니다.", "Mostrato agli altri giocatori nei giochi live e multiplayer.", "Εμφανίζεται σε άλλους παίκτες σε ζωντανά παιχνίδια και παιχνίδια πολλών παικτών.", "يظهر للاعبين الآخرين في الألعاب المباشرة والجماعية.", "在真人和多人游戏中向其他玩家显示。", "Zobrazuje se ostatním hráčům v živých hrách a hrách pro více hráčů.", "Отображается другим игрокам в лайв- и многопользовательских играх."],
    "Cancel": ["Abbrechen", "キャンセル", "Annuler", "Annuleren", "Cancelar", "İptal", "Cancelar", "취소", "Annulla", "Ακύρωση", "إلغاء", "取消", "Zrušit", "Отмена"],
    "Edit screen name": ["Anzeigenamen bearbeiten", "表示名を編集", "Modifier le pseudo", "Schermnaam bewerken", "Editar nome de exibição", "Görünen adı düzenle", "Editar nombre visible", "표시 이름 편집", "Modifica nome visualizzato", "Επεξεργασία ονόματος εμφάνισης", "تعديل اسم العرض", "编辑昵称", "Upravit přezdívku", "Изменить отображаемое имя"],
    "Verified": ["Verifiziert", "認証済み", "Vérifié", "Geverifieerd", "Verificado", "Doğrulandı", "Verificado", "인증됨", "Verificato", "Επαληθευμένο", "موثّق", "已验证", "Ověřeno", "Подтверждён"],
    "Not verified": ["Nicht verifiziert", "未認証", "Non vérifié", "Niet geverifieerd", "Não verificado", "Doğrulanmadı", "No verificado", "미인증", "Non verificato", "Μη επαληθευμένο", "غير موثّق", "未验证", "Neověřeno", "Не подтверждён"],
    "Security": ["Sicherheit", "セキュリティ", "Sécurité", "Beveiliging", "Segurança", "Güvenlik", "Seguridad", "보안", "Sicurezza", "Ασφάλεια", "الأمان", "安全", "Zabezpečení", "Безопасность"],
    "Two-factor authentication": ["Zwei-Faktor-Authentifizierung", "2段階認証", "Authentification à deux facteurs", "Tweestapsverificatie", "Autenticação de dois fatores", "İki adımlı doğrulama", "Autenticación de dos factores", "2단계 인증", "Autenticazione a due fattori", "Έλεγχος ταυτότητας δύο παραγόντων", "المصادقة الثنائية", "双重验证", "Dvoufázové ověření", "Двухфакторная аутентификация"],
    "Extra protection for logins and withdrawals.": ["Zusätzlicher Schutz für Logins und Auszahlungen.", "ログインと出金を追加で保護します。", "Protection supplémentaire pour les connexions et les retraits.", "Extra bescherming voor inloggen en opnames.", "Proteção extra para logins e saques.", "Girişler ve çekimler için ek koruma.", "Protección extra para inicios de sesión y retiros.", "로그인과 출금을 추가로 보호합니다.", "Protezione extra per accessi e prelievi.", "Επιπλέον προστασία για συνδέσεις και αναλήψεις.", "حماية إضافية لتسجيل الدخول وعمليات السحب.", "为登录和提款提供额外保护。", "Extra ochrana přihlášení a výběrů.", "Дополнительная защита входа и вывода средств."],
    "On": ["Aktiv", "オン", "Activée", "Aan", "Ativado", "Açık", "Activada", "켜짐", "Attiva", "Ενεργό", "مفعّل", "已开启", "Zapnuto", "Вкл."],
    "Turn on": ["Aktivieren", "オンにする", "Activer", "Inschakelen", "Ativar", "Aç", "Activar", "켜기", "Attiva", "Ενεργοποίηση", "تفعيل", "开启", "Zapnout", "Включить"],
    "Password": ["Passwort", "パスワード", "Mot de passe", "Wachtwoord", "Senha", "Şifre", "Contraseña", "비밀번호", "Password", "Κωδικός πρόσβασης", "كلمة المرور", "密码", "Heslo", "Пароль"],
    "Reset link sent to {email}. It can take a minute to arrive, check spam too.": ["Link zum Zurücksetzen an {email} gesendet. Das kann eine Minute dauern, schau auch im Spam-Ordner nach.", "リセットリンクを{email}に送信しました。届くまで1分ほどかかる場合があります。迷惑メールフォルダもご確認ください。", "Lien de réinitialisation envoyé à {email}. Il peut mettre une minute à arriver, vérifiez aussi vos spams.", "Resetlink verstuurd naar {email}. Het kan een minuut duren, check ook je spam.", "Link de redefinição enviado para {email}. Pode levar um minuto para chegar, verifique também o spam.", "Sıfırlama bağlantısı {email} adresine gönderildi. Ulaşması bir dakika sürebilir, spam klasörünü de kontrol et.", "Enlace de restablecimiento enviado a {email}. Puede tardar un minuto en llegar, revisa también el spam.", "재설정 링크를 {email}(으)로 보냈습니다. 도착까지 1분 정도 걸릴 수 있으니 스팸함도 확인하세요.", "Link di reimpostazione inviato a {email}. Può volerci un minuto, controlla anche lo spam.", "Ο σύνδεσμος επαναφοράς στάλθηκε στο {email}. Μπορεί να αργήσει ένα λεπτό, έλεγξε και τα ανεπιθύμητα.", "تم إرسال رابط إعادة التعيين إلى {email}. قد يستغرق وصوله دقيقة، تحقق من البريد العشوائي أيضًا.", "重置链接已发送至 {email}。可能需要一分钟才能收到，也请检查垃圾邮件。", "Odkaz pro obnovení byl odeslán na {email}. Může to chvíli trvat, zkontrolujte i spam.", "Ссылка для сброса отправлена на {email}. Она может прийти через минуту, проверьте и папку «Спам»."],
    "We'll email you a secure link to set a new password.": ["Wir senden dir per E-Mail einen sicheren Link, um ein neues Passwort festzulegen.", "新しいパスワードを設定するための安全なリンクをメールでお送りします。", "Nous vous enverrons par e-mail un lien sécurisé pour définir un nouveau mot de passe.", "We mailen je een veilige link om een nieuw wachtwoord in te stellen.", "Enviaremos por e-mail um link seguro para você definir uma nova senha.", "Yeni şifre belirlemen için sana güvenli bir bağlantı göndereceğiz.", "Te enviaremos por correo un enlace seguro para crear una nueva contraseña.", "새 비밀번호를 설정할 수 있는 안전한 링크를 이메일로 보내드립니다.", "Ti invieremo via email un link sicuro per impostare una nuova password.", "Θα σου στείλουμε με email έναν ασφαλή σύνδεσμο για να ορίσεις νέο κωδικό.", "سنرسل إليك رابطًا آمنًا عبر البريد الإلكتروني لتعيين كلمة مرور جديدة.", "我们会通过邮件发送一个安全链接，用于设置新密码。", "Pošleme vám e-mailem bezpečný odkaz pro nastavení nového hesla.", "Мы отправим на почту защищённую ссылку для установки нового пароля."],
    "Sent": ["Gesendet", "送信済み", "Envoyé", "Verzonden", "Enviado", "Gönderildi", "Enviado", "전송됨", "Inviato", "Στάλθηκε", "تم الإرسال", "已发送", "Odesláno", "Отправлено"],
    "Reset password": ["Passwort zurücksetzen", "パスワードをリセット", "Réinitialiser le mot de passe", "Wachtwoord resetten", "Redefinir senha", "Şifreyi sıfırla", "Restablecer contraseña", "비밀번호 재설정", "Reimposta password", "Επαναφορά κωδικού", "إعادة تعيين كلمة المرور", "重置密码", "Obnovit heslo", "Сбросить пароль"],
    "Preferences": ["Einstellungen", "設定", "Préférences", "Voorkeuren", "Preferências", "Tercihler", "Preferencias", "환경설정", "Preferenze", "Προτιμήσεις", "التفضيلات", "偏好设置", "Předvolby", "Настройки"],
    "Show value in {f}": ["Wert in {f} anzeigen", "{f}で表示", "Afficher la valeur en {f}", "Waarde in {f} tonen", "Mostrar valor em {f}", "Değeri {f} olarak göster", "Mostrar valor en {f}", "{f}(으)로 금액 표시", "Mostra il valore in {f}", "Εμφάνιση αξίας σε {f}", "عرض القيمة بـ {f}", "以 {f} 显示金额", "Zobrazit hodnotu v {f}", "Показывать сумму в {f}"],
    "Show the converted value in the header instead of the coin amount.": ["Zeigt im Header den umgerechneten Wert statt des Coin-Betrags.", "ヘッダーに通貨の数量ではなく換算額を表示します。", "Affiche la valeur convertie dans l’en-tête au lieu du montant en crypto.", "Toon de omgerekende waarde in de header in plaats van het aantal coins.", "Mostra o valor convertido no cabeçalho em vez da quantidade da moeda.", "Üst bilgide coin miktarı yerine dönüştürülmüş değeri gösterir.", "Muestra el valor convertido en la cabecera en lugar de la cantidad de la moneda.", "헤더에 코인 수량 대신 환산 금액을 표시합니다.", "Mostra nell’intestazione il valore convertito invece della quantità di moneta.", "Εμφανίζει στην κεφαλίδα την αξία σε μετατροπή αντί για την ποσότητα του νομίσματος.", "يعرض القيمة المحوّلة في الترويسة بدلًا من كمية العملة.", "在页眉显示折算金额而不是币数量。", "V záhlaví zobrazí přepočtenou hodnotu místo množství mince.", "Показывать в шапке пересчитанную сумму вместо количества монет."],
    "Toggle fiat value": ["Fiat-Wert umschalten", "法定通貨表示の切り替え", "Basculer la valeur en devise", "Fiatwaarde wisselen", "Alternar valor em moeda fiduciária", "Fiat değerini aç/kapat", "Alternar valor en moneda fiat", "법정화폐 표시 전환", "Attiva/disattiva valore in valuta", "Εναλλαγή αξίας σε fiat", "تبديل عرض القيمة بالعملة الورقية", "切换法币显示", "Přepnout zobrazení v měně", "Переключить отображение в фиате"],
    "Logged in devices": ["Angemeldete Geräte", "ログイン中のデバイス", "Appareils connectés", "Ingelogde apparaten", "Dispositivos conectados", "Oturum açılmış cihazlar", "Dispositivos con sesión iniciada", "로그인된 기기", "Dispositivi connessi", "Συνδεδεμένες συσκευές", "الأجهزة المسجّل دخولها", "已登录设备", "Přihlášená zařízení", "Устройства со входом"],
    "No other sessions.": ["Keine weiteren Sitzungen.", "他のセッションはありません。", "Aucune autre session.", "Geen andere sessies.", "Nenhuma outra sessão.", "Başka oturum yok.", "No hay otras sesiones.", "다른 세션이 없습니다.", "Nessun’altra sessione.", "Δεν υπάρχουν άλλες συνεδρίες.", "لا توجد جلسات أخرى.", "没有其他会话。", "Žádné další relace.", "Других сеансов нет."],
    "Unknown device": ["Unbekanntes Gerät", "不明なデバイス", "Appareil inconnu", "Onbekend apparaat", "Dispositivo desconhecido", "Bilinmeyen cihaz", "Dispositivo desconocido", "알 수 없는 기기", "Dispositivo sconosciuto", "Άγνωστη συσκευή", "جهاز غير معروف", "未知设备", "Neznámé zařízení", "Неизвестное устройство"],
    "Session {id}": ["Sitzung {id}", "セッション {id}", "Session {id}", "Sessie {id}", "Sessão {id}", "Oturum {id}", "Sesión {id}", "세션 {id}", "Sessione {id}", "Συνεδρία {id}", "الجلسة {id}", "会话 {id}", "Relace {id}", "Сеанс {id}"],
    "expired": ["abgelaufen", "期限切れ", "expirée", "verlopen", "expirada", "süresi doldu", "caducada", "만료됨", "scaduta", "έληξε", "منتهية", "已过期", "vypršela", "истёк"],
    "Keep": ["Behalten", "残す", "Conserver", "Behouden", "Manter", "Kalsın", "Mantener", "유지", "Mantieni", "Διατήρηση", "إبقاء", "保留", "Ponechat", "Оставить"],
    "Remove": ["Entfernen", "削除", "Supprimer", "Verwijderen", "Remover", "Kaldır", "Eliminar", "삭제", "Rimuovi", "Αφαίρεση", "إزالة", "移除", "Odebrat", "Удалить"],
    "Show all {n} devices": ["Alle {n} Geräte anzeigen", "すべてのデバイス（{n}台）を表示", "Afficher les {n} appareils", "Alle {n} apparaten tonen", "Mostrar todos os {n} dispositivos", "{n} cihazın tümünü göster", "Mostrar los {n} dispositivos", "기기 {n}대 모두 보기", "Mostra tutti i {n} dispositivi", "Εμφάνιση όλων των {n} συσκευών", "عرض جميع الأجهزة ({n})", "显示全部 {n} 台设备", "Zobrazit všechna zařízení ({n})", "Показать все устройства ({n})"],
    "Not set": ["Nicht festgelegt", "未設定", "Non défini", "Niet ingesteld", "Não definido", "Ayarlanmadı", "Sin definir", "설정 안 됨", "Non impostato", "Δεν έχει οριστεί", "غير محدد", "未设置", "Nenastaveno", "Не задано"],
    "Deposit to see your balances here.": ["Zahle ein, um hier deine Guthaben zu sehen.", "入金するとここに残高が表示されます。", "Effectuez un dépôt pour voir vos soldes ici.", "Stort om hier je saldi te zien.", "Deposite para ver seus saldos aqui.", "Bakiyelerini burada görmek için yatırım yap.", "Deposita para ver tus saldos aquí.", "입금하면 여기에서 잔액을 확인할 수 있습니다.", "Deposita per vedere qui i tuoi saldi.", "Κάνε κατάθεση για να δεις εδώ τα υπόλοιπά σου.", "قم بالإيداع لترى أرصدتك هنا.", "存款后即可在此查看余额。", "Proveďte vklad a uvidíte zde své zůstatky.", "Внесите депозит, чтобы увидеть балансы здесь."],
    "Active": ["Aktiv", "使用中", "Actif", "Actief", "Ativa", "Aktif", "Activa", "사용 중", "Attivo", "Ενεργό", "نشطة", "当前", "Aktivní", "Активный"],
    "incl. bonus {v}": ["inkl. Bonus {v}", "ボーナス {v} を含む", "bonus de {v} inclus", "incl. bonus {v}", "incl. bônus {v}", "{v} bonus dahil", "incl. bono {v}", "보너스 {v} 포함", "bonus {v} incluso", "συμπ. μπόνους {v}", "يشمل مكافأة {v}", "含奖金 {v}", "vč. bonusu {v}", "вкл. бонус {v}"],
    "Use": ["Verwenden", "使用", "Utiliser", "Gebruiken", "Usar", "Kullan", "Usar", "사용", "Usa", "Χρήση", "استخدام", "使用", "Použít", "Выбрать"],
    "Bet {v}": ["Einsatz {v}", "ベット {v}", "Mise {v}", "Inzet {v}", "Aposta {v}", "Bahis {v}", "Apuesta {v}", "베팅 {v}", "Puntata {v}", "Πόνταρισμα {v}", "الرهان {v}", "投注 {v}", "Sázka {v}", "Ставка {v}"],
    "Win {v}": ["Gewinn {v}", "勝利 {v}", "Gain {v}", "Winst {v}", "Ganho {v}", "Kazanç {v}", "Ganancia {v}", "당첨 {v}", "Vincita {v}", "Κέρδος {v}", "الربح {v}", "赢得 {v}", "Výhra {v}", "Выигрыш {v}"],
    "Bonus money": ["Bonusgeld", "ボーナス資金", "Argent bonus", "Bonusgeld", "Dinheiro de bônus", "Bonus parası", "Dinero de bono", "보너스 머니", "Denaro bonus", "Χρήματα μπόνους", "أموال المكافأة", "奖金", "Bonusové peníze", "Бонусные средства"],
    "Casino round": ["Casino-Runde", "カジノラウンド", "Partie de casino", "Casinoronde", "Rodada de cassino", "Casino turu", "Ronda de casino", "카지노 라운드", "Round casinò", "Γύρος καζίνο", "جولة كازينو", "娱乐场回合", "Kasinové kolo", "Раунд казино"],
    "Refunded": ["Erstattet", "返金済み", "Remboursé", "Terugbetaald", "Reembolsado", "İade edildi", "Reembolsado", "환불됨", "Rimborsato", "Επιστράφηκε", "تم الاسترداد", "已退款", "Vráceno", "Возврат"],
    "Won": ["Gewonnen", "勝ち", "Gagné", "Gewonnen", "Ganhou", "Kazandı", "Ganada", "당첨", "Vinta", "Κερδισμένο", "فوز", "赢", "Výhra", "Выигрыш"],
    "Lost": ["Verloren", "負け", "Perdu", "Verloren", "Perdeu", "Kaybetti", "Perdida", "낙첨", "Persa", "Χαμένο", "خسارة", "输", "Prohra", "Проигрыш"],
    "Open": ["Offen", "未確定", "En cours", "Open", "Em aberto", "Açık", "Abierta", "진행 중", "Aperta", "Ανοιχτό", "مفتوح", "未结算", "Otevřená", "Открыта"],
    "Sports bet": ["Sportwette", "スポーツベット", "Pari sportif", "Sportweddenschap", "Aposta esportiva", "Spor bahsi", "Apuesta deportiva", "스포츠 베팅", "Scommessa sportiva", "Αθλητικό στοίχημα", "رهان رياضي", "体育投注", "Sportovní sázka", "Ставка на спорт"],
    "Stake {v}": ["Einsatz {v}", "ベット額 {v}", "Mise {v}", "Inzet {v}", "Valor apostado {v}", "Bahis tutarı {v}", "Importe apostado {v}", "베팅액 {v}", "Puntata {v}", "Ποντάρισμα {v}", "مبلغ الرهان {v}", "投注额 {v}", "Vklad {v}", "Ставка {v}"],
    "Withdrawal": ["Auszahlung", "出金", "Retrait", "Opname", "Saque", "Çekim", "Retiro", "출금", "Prelievo", "Ανάληψη", "سحب", "提款", "Výběr", "Вывод"],
    "Copy ref": ["Ref. kopieren", "参照番号をコピー", "Copier la réf.", "Ref. kopiëren", "Copiar ref.", "Ref. kopyala", "Copiar ref.", "참조 번호 복사", "Copia rif.", "Αντιγραφή αναφ.", "نسخ المرجع", "复制参考号", "Kopírovat ref.", "Копировать ID"],
    "Could not load transactions": ["Transaktionen konnten nicht geladen werden", "取引履歴を読み込めませんでした", "Impossible de charger les transactions", "Transacties konden niet worden geladen", "Não foi possível carregar as transações", "İşlemler yüklenemedi", "No se pudieron cargar las transacciones", "거래 내역을 불러올 수 없습니다", "Impossibile caricare le transazioni", "Δεν ήταν δυνατή η φόρτωση των συναλλαγών", "تعذّر تحميل المعاملات", "无法加载交易记录", "Transakce se nepodařilo načíst", "Не удалось загрузить транзакции"],
    "Nothing here yet": ["Hier ist noch nichts", "まだ何もありません", "Rien pour l’instant", "Hier staat nog niets", "Nada por aqui ainda", "Burada henüz bir şey yok", "Aún no hay nada aquí", "아직 내역이 없습니다", "Ancora niente qui", "Δεν υπάρχει τίποτα ακόμη", "لا يوجد شيء هنا بعد", "暂无记录", "Zatím tu nic není", "Здесь пока пусто"],
    "Loading…": ["Wird geladen…", "読み込み中…", "Chargement…", "Laden…", "Carregando…", "Yükleniyor…", "Cargando…", "불러오는 중…", "Caricamento…", "Φόρτωση…", "جارٍ التحميل…", "加载中…", "Načítání…", "Загрузка…"],
    "Load more": ["Mehr laden", "さらに読み込む", "Charger plus", "Meer laden", "Carregar mais", "Daha fazla yükle", "Cargar más", "더 보기", "Carica altro", "Φόρτωση περισσότερων", "تحميل المزيد", "加载更多", "Načíst další", "Загрузить ещё"],
    "Could not load this message.": ["Diese Nachricht konnte nicht geladen werden.", "このメッセージを読み込めませんでした。", "Impossible de charger ce message.", "Dit bericht kon niet worden geladen.", "Não foi possível carregar esta mensagem.", "Bu mesaj yüklenemedi.", "No se pudo cargar este mensaje.", "이 메시지를 불러올 수 없습니다.", "Impossibile caricare questo messaggio.", "Δεν ήταν δυνατή η φόρτωση αυτού του μηνύματος.", "تعذّر تحميل هذه الرسالة.", "无法加载此消息。", "Tuto zprávu se nepodařilo načíst.", "Не удалось загрузить это сообщение."],
    "Message": ["Nachricht", "メッセージ", "Message", "Bericht", "Mensagem", "Mesaj", "Mensaje", "메시지", "Messaggio", "Μήνυμα", "رسالة", "消息", "Zpráva", "Сообщение"],
    "Could not load messages": ["Nachrichten konnten nicht geladen werden", "メッセージを読み込めませんでした", "Impossible de charger les messages", "Berichten konden niet worden geladen", "Não foi possível carregar as mensagens", "Mesajlar yüklenemedi", "No se pudieron cargar los mensajes", "메시지를 불러올 수 없습니다", "Impossibile caricare i messaggi", "Δεν ήταν δυνατή η φόρτωση των μηνυμάτων", "تعذّر تحميل الرسائل", "无法加载消息", "Zprávy se nepodařilo načíst", "Не удалось загрузить сообщения"],
    "Your inbox is empty": ["Dein Posteingang ist leer", "受信箱は空です", "Votre boîte de réception est vide", "Je inbox is leeg", "Sua caixa de entrada está vazia", "Gelen kutun boş", "Tu bandeja de entrada está vacía", "받은 메시지가 없습니다", "La tua casella è vuota", "Τα εισερχόμενά σου είναι άδεια", "صندوق الوارد فارغ", "收件箱为空", "Vaše schránka je prázdná", "Входящие пусты"],
    "Promotions and account updates will show up here.": ["Hier erscheinen Aktionen und Konto-Updates.", "プロモーションやアカウントのお知らせはここに表示されます。", "Les promotions et les infos sur votre compte s’afficheront ici.", "Promoties en accountupdates verschijnen hier.", "Promoções e atualizações da conta aparecerão aqui.", "Promosyonlar ve hesap güncellemeleri burada görünecek.", "Las promociones y novedades de tu cuenta aparecerán aquí.", "프로모션과 계정 알림이 여기에 표시됩니다.", "Qui vedrai promozioni e aggiornamenti dell’account.", "Οι προωθητικές ενέργειες και οι ενημερώσεις λογαριασμού θα εμφανίζονται εδώ.", "ستظهر العروض الترويجية وتحديثات الحساب هنا.", "促销活动和账户通知将显示在这里。", "Zde se zobrazí akce a novinky o účtu.", "Здесь появятся акции и уведомления по аккаунту."],
    "{n} unread": ["{n} ungelesen", "未読 {n} 件", "{n} non lu(s)", "{n} ongelezen", "{n} não lida(s)", "{n} okunmamış", "{n} sin leer", "읽지 않음 {n}개", "{n} da leggere", "{n} μη αναγνωσμένα", "{n} غير مقروءة", "{n} 条未读", "Nepřečtené: {n}", "Непрочитанных: {n}"],
    "All caught up": ["Alles gelesen", "すべて既読です", "Vous êtes à jour", "Alles gelezen", "Tudo em dia", "Hepsi okundu", "Todo al día", "모두 확인했습니다", "Tutto letto", "Όλα διαβασμένα", "لا جديد", "全部已读", "Vše přečteno", "Всё прочитано"],
    "Mark all as read": ["Alle als gelesen markieren", "すべて既読にする", "Tout marquer comme lu", "Alles als gelezen markeren", "Marcar tudo como lido", "Tümünü okundu olarak işaretle", "Marcar todo como leído", "모두 읽음으로 표시", "Segna tutto come letto", "Σήμανση όλων ως αναγνωσμένα", "تعليم الكل كمقروء", "全部标记为已读", "Označit vše jako přečtené", "Отметить все как прочитанные"],
    "Could not open the cashier": ["Kasse konnte nicht geöffnet werden", "キャッシャーを開けませんでした", "Impossible d’ouvrir la caisse", "Kassa kon niet worden geopend", "Não foi possível abrir o caixa", "Kasa açılamadı", "No se pudo abrir la caja", "캐셔를 열 수 없습니다", "Impossibile aprire la cassa", "Δεν ήταν δυνατό το άνοιγμα του ταμείου", "تعذّر فتح الخزينة", "无法打开收银台", "Pokladnu se nepodařilo otevřít", "Не удалось открыть кассу"],
    "Allow clipboard access, or paste with a long press": ["Erlaube den Zugriff auf die Zwischenablage oder füge per langem Drücken ein", "クリップボードへのアクセスを許可するか、長押しで貼り付けてください", "Autorisez l’accès au presse-papiers ou collez par un appui long", "Sta toegang tot het klembord toe of plak door lang te drukken", "Permita o acesso à área de transferência ou cole com um toque longo", "Pano erişimine izin ver veya uzun basarak yapıştır", "Permite el acceso al portapapeles o pega con una pulsación larga", "클립보드 접근을 허용하거나 길게 눌러 붙여넣으세요", "Consenti l’accesso agli appunti o incolla con una pressione prolungata", "Επίτρεψε την πρόσβαση στο πρόχειρο ή επικόλλησε με παρατεταμένο πάτημα", "اسمح بالوصول إلى الحافظة أو الصق بالضغط المطوّل", "请允许访问剪贴板，或长按粘贴", "Povolte přístup ke schránce nebo vložte dlouhým stisknutím", "Разрешите доступ к буферу обмена или вставьте долгим нажатием"],
    "Paste with a long press in the field": ["Füge per langem Drücken in das Feld ein", "入力欄を長押しして貼り付けてください", "Collez par un appui long dans le champ", "Plak door lang op het veld te drukken", "Cole com um toque longo no campo", "Alana uzun basarak yapıştır", "Pega con una pulsación larga en el campo", "입력란을 길게 눌러 붙여넣으세요", "Incolla tenendo premuto nel campo", "Επικόλλησε με παρατεταμένο πάτημα στο πεδίο", "الصق بالضغط المطوّل في الحقل", "请在输入框中长按粘贴", "Vložte dlouhým stisknutím pole", "Вставьте долгим нажатием в поле"],
    "Add the address you want to withdraw to.": ["Gib die Adresse ein, an die du auszahlen möchtest.", "出金先のアドレスを入力してください。", "Ajoutez l’adresse vers laquelle vous souhaitez retirer.", "Voeg het adres toe waarnaar je wilt opnemen.", "Adicione o endereço para onde deseja sacar.", "Çekim yapmak istediğin adresi ekle.", "Añade la dirección a la que quieres retirar.", "출금할 주소를 입력하세요.", "Aggiungi l’indirizzo su cui vuoi prelevare.", "Πρόσθεσε τη διεύθυνση στην οποία θέλεις να κάνεις ανάληψη.", "أضف العنوان الذي تريد السحب إليه.", "请填写提款地址。", "Zadejte adresu, na kterou chcete vybrat.", "Укажите адрес для вывода."],
    "This network needs a destination tag. Copy it from your exchange's deposit page.": ["Dieses Netzwerk benötigt einen Destination Tag. Kopiere ihn von der Einzahlungsseite deiner Börse.", "このネットワークでは宛先タグが必要です。取引所の入金ページからコピーしてください。", "Ce réseau nécessite un tag de destination. Copiez-le depuis la page de dépôt de votre plateforme d’échange.", "Dit netwerk vereist een destination tag. Kopieer hem van de stortingspagina van je exchange.", "Esta rede exige um tag de destino. Copie-o da página de depósito da sua corretora.", "Bu ağ hedef etiketi gerektirir. Borsanın yatırım sayfasından kopyala.", "Esta red necesita una etiqueta de destino. Cópiala de la página de depósito de tu exchange.", "이 네트워크는 대상 태그가 필요합니다. 거래소 입금 페이지에서 복사하세요.", "Questa rete richiede un tag di destinazione. Copialo dalla pagina di deposito del tuo exchange.", "Αυτό το δίκτυο χρειάζεται ετικέτα προορισμού. Αντίγραψέ την από τη σελίδα κατάθεσης του ανταλλακτηρίου σου.", "تحتاج هذه الشبكة إلى وسم وجهة. انسخه من صفحة الإيداع في منصة التداول.", "此网络需要目标标签。请从交易所的存款页面复制。", "Tato síť vyžaduje cílový tag. Zkopírujte ho ze stránky vkladu na vaší burze.", "Для этой сети нужен тег назначения. Скопируйте его со страницы пополнения на бирже."],
    "Enter an amount.": ["Gib einen Betrag ein.", "金額を入力してください。", "Saisissez un montant.", "Voer een bedrag in.", "Digite um valor.", "Bir tutar gir.", "Introduce un importe.", "금액을 입력하세요.", "Inserisci un importo.", "Εισήγαγε ποσό.", "أدخل مبلغًا.", "请输入金额。", "Zadejte částku.", "Введите сумму."],
    "That's more than your available balance.": ["Das ist mehr als dein verfügbares Guthaben.", "利用可能な残高を超えています。", "C’est plus que votre solde disponible.", "Dat is meer dan je beschikbare saldo.", "Isso é mais do que seu saldo disponível.", "Bu, kullanılabilir bakiyenden fazla.", "Es más que tu saldo disponible.", "사용 가능한 잔액을 초과합니다.", "È più del tuo saldo disponibile.", "Αυτό είναι περισσότερο από το διαθέσιμο υπόλοιπό σου.", "هذا أكثر من رصيدك المتاح.", "超出可用余额。", "To je více než váš dostupný zůstatek.", "Это больше доступного баланса."],
    "The minimum withdrawal is {v}.": ["Die Mindestauszahlung beträgt {v}.", "最低出金額は{v}です。", "Le retrait minimum est de {v}.", "De minimale opname is {v}.", "O saque mínimo é {v}.", "Minimum çekim tutarı {v}.", "El retiro mínimo es de {v}.", "최소 출금액은 {v}입니다.", "Il prelievo minimo è {v}.", "Η ελάχιστη ανάληψη είναι {v}.", "الحد الأدنى للسحب {v}.", "最低提款额为 {v}。", "Minimální výběr je {v}.", "Минимальная сумма вывода: {v}."],
    "No email on this account": ["Für dieses Konto ist keine E-Mail hinterlegt", "このアカウントにはメールアドレスが登録されていません", "Aucune adresse e-mail sur ce compte", "Geen e-mailadres op dit account", "Não há e-mail nesta conta", "Bu hesapta e-posta yok", "Esta cuenta no tiene correo", "이 계정에 등록된 이메일이 없습니다", "Nessuna email su questo account", "Δεν υπάρχει email σε αυτόν τον λογαριασμό", "لا يوجد بريد إلكتروني في هذا الحساب", "此账户未绑定邮箱", "K tomuto účtu není přiřazen e-mail", "У этого аккаунта нет почты"],
    "Reset link sent": ["Link zum Zurücksetzen gesendet", "リセットリンクを送信しました", "Lien de réinitialisation envoyé", "Resetlink verstuurd", "Link de redefinição enviado", "Sıfırlama bağlantısı gönderildi", "Enlace de restablecimiento enviado", "재설정 링크를 보냈습니다", "Link di reimpostazione inviato", "Ο σύνδεσμος επαναφοράς στάλθηκε", "تم إرسال رابط إعادة التعيين", "重置链接已发送", "Odkaz pro obnovení odeslán", "Ссылка для сброса отправлена"],
    "Too many attempts. Try again in a few minutes.": ["Zu viele Versuche. Versuch es in ein paar Minuten noch einmal.", "試行回数が多すぎます。数分後にもう一度お試しください。", "Trop de tentatives. Réessayez dans quelques minutes.", "Te veel pogingen. Probeer het over een paar minuten opnieuw.", "Muitas tentativas. Tente novamente em alguns minutos.", "Çok fazla deneme. Birkaç dakika sonra tekrar dene.", "Demasiados intentos. Vuelve a intentarlo en unos minutos.", "시도 횟수가 너무 많습니다. 몇 분 후에 다시 시도하세요.", "Troppi tentativi. Riprova tra qualche minuto.", "Πάρα πολλές προσπάθειες. Δοκίμασε ξανά σε λίγα λεπτά.", "محاولات كثيرة جدًا. حاول مجددًا بعد بضع دقائق.", "尝试次数过多，请几分钟后重试。", "Příliš mnoho pokusů. Zkuste to za pár minut znovu.", "Слишком много попыток. Повторите через несколько минут."],
    "Could not send the link": ["Link konnte nicht gesendet werden", "リンクを送信できませんでした", "Impossible d’envoyer le lien", "Kon de link niet versturen", "Não foi possível enviar o link", "Bağlantı gönderilemedi", "No se pudo enviar el enlace", "링크를 보낼 수 없습니다", "Impossibile inviare il link", "Δεν ήταν δυνατή η αποστολή του συνδέσμου", "تعذّر إرسال الرابط", "无法发送链接", "Odkaz se nepodařilo odeslat", "Не удалось отправить ссылку"],
    "Support chat is loading, try again": ["Der Support-Chat lädt noch, versuch es gleich noch einmal", "サポートチャットを読み込み中です。もう一度お試しください", "Le chat d’assistance est en cours de chargement, réessayez", "De supportchat wordt geladen, probeer het opnieuw", "O chat de suporte está carregando, tente novamente", "Destek sohbeti yükleniyor, tekrar dene", "El chat de soporte se está cargando, inténtalo de nuevo", "지원 채팅을 불러오는 중입니다. 다시 시도하세요", "La chat di assistenza si sta caricando, riprova", "Η συνομιλία υποστήριξης φορτώνει, δοκίμασε ξανά", "جارٍ تحميل دردشة الدعم، حاول مجددًا", "客服聊天正在加载，请重试", "Chat podpory se načítá, zkuste to znovu", "Чат поддержки загружается, попробуйте ещё раз"],
    "Support chat unavailable": ["Support-Chat nicht verfügbar", "サポートチャットはご利用いただけません", "Chat d’assistance indisponible", "Supportchat niet beschikbaar", "Chat de suporte indisponível", "Destek sohbeti kullanılamıyor", "Chat de soporte no disponible", "지원 채팅을 이용할 수 없습니다", "Chat di assistenza non disponibile", "Η συνομιλία υποστήριξης δεν είναι διαθέσιμη", "دردشة الدعم غير متاحة", "客服聊天不可用", "Chat podpory není k dispozici", "Чат поддержки недоступен"],
    "Switched to {c}": ["Zu {c} gewechselt", "{c}に切り替えました", "Passé à {c}", "Gewisseld naar {c}", "Alterado para {c}", "{c} cüzdanına geçildi", "Cambiado a {c}", "{c}(으)로 전환했습니다", "Passato a {c}", "Έγινε αλλαγή σε {c}", "تم التبديل إلى {c}", "已切换到 {c}", "Přepnuto na {c}", "Переключено на {c}"],
    "Enter an amount": ["Gib einen Betrag ein", "金額を入力してください", "Saisissez un montant", "Voer een bedrag in", "Digite um valor", "Bir tutar gir", "Introduce un importe", "금액을 입력하세요", "Inserisci un importo", "Εισήγαγε ποσό", "أدخل مبلغًا", "请输入金额", "Zadejte částku", "Введите сумму"],
    "Copied": ["Kopiert", "コピーしました", "Copié", "Gekopieerd", "Copiado", "Kopyalandı", "Copiado", "복사됨", "Copiato", "Αντιγράφηκε", "تم النسخ", "已复制", "Zkopírováno", "Скопировано"],
    "Enter a voucher code": ["Gib einen Gutscheincode ein", "バウチャーコードを入力してください", "Saisissez un code promo", "Voer een vouchercode in", "Digite um código de voucher", "Bir kupon kodu gir", "Introduce un código de cupón", "바우처 코드를 입력하세요", "Inserisci un codice voucher", "Εισήγαγε κωδικό κουπονιού", "أدخل رمز القسيمة", "请输入兑换码", "Zadejte kód poukazu", "Введите код ваучера"],
    "Voucher redeemed": ["Gutschein eingelöst", "バウチャーを利用しました", "Code utilisé", "Voucher ingewisseld", "Voucher resgatado", "Kupon kullanıldı", "Cupón canjeado", "바우처가 사용되었습니다", "Voucher riscattato", "Το κουπόνι εξαργυρώθηκε", "تم استبدال القسيمة", "兑换成功", "Poukaz uplatněn", "Ваучер активирован"],
    "Code not found": ["Code nicht gefunden", "コードが見つかりません", "Code introuvable", "Code niet gevonden", "Código não encontrado", "Kod bulunamadı", "Código no encontrado", "코드를 찾을 수 없습니다", "Codice non trovato", "Ο κωδικός δεν βρέθηκε", "الرمز غير موجود", "未找到此代码", "Kód nebyl nalezen", "Код не найден"],
    "Could not redeem this code": ["Dieser Code konnte nicht eingelöst werden", "このコードは利用できませんでした", "Impossible d’utiliser ce code", "Deze code kon niet worden ingewisseld", "Não foi possível resgatar este código", "Bu kod kullanılamadı", "No se pudo canjear este código", "이 코드를 사용할 수 없습니다", "Impossibile riscattare questo codice", "Δεν ήταν δυνατή η εξαργύρωση αυτού του κωδικού", "تعذّر استبدال هذا الرمز", "无法兑换此代码", "Tento kód se nepodařilo uplatnit", "Не удалось активировать этот код"],
    "Use 3 to 20 characters": ["Verwende 3 bis 20 Zeichen", "3〜20文字で入力してください", "Utilisez de 3 à 20 caractères", "Gebruik 3 tot 20 tekens", "Use de 3 a 20 caracteres", "3 ile 20 karakter arasında kullan", "Usa de 3 a 20 caracteres", "3~20자로 입력하세요", "Usa da 3 a 20 caratteri", "Χρησιμοποίησε από 3 έως 20 χαρακτήρες", "استخدم من 3 إلى 20 حرفًا", "请使用 3 到 20 个字符", "Použijte 3 až 20 znaků", "Используйте от 3 до 20 символов"],
    "Screen name saved": ["Anzeigename gespeichert", "表示名を保存しました", "Pseudo enregistré", "Schermnaam opgeslagen", "Nome de exibição salvo", "Görünen ad kaydedildi", "Nombre visible guardado", "표시 이름이 저장되었습니다", "Nome visualizzato salvato", "Το όνομα εμφάνισης αποθηκεύτηκε", "تم حفظ اسم العرض", "昵称已保存", "Přezdívka uložena", "Отображаемое имя сохранено"],
    "That name is taken or not allowed": ["Dieser Name ist vergeben oder nicht erlaubt", "この名前は使用済みか、使用できません", "Ce pseudo est déjà pris ou non autorisé", "Die naam is al bezet of niet toegestaan", "Esse nome já está em uso ou não é permitido", "Bu ad alınmış veya izin verilmiyor", "Ese nombre ya está en uso o no está permitido", "이미 사용 중이거나 허용되지 않는 이름입니다", "Questo nome è già in uso o non è consentito", "Αυτό το όνομα χρησιμοποιείται ήδη ή δεν επιτρέπεται", "هذا الاسم مستخدم أو غير مسموح به", "该名称已被使用或不允许使用", "Toto jméno je obsazené nebo není povolené", "Это имя занято или недопустимо"],
    "Could not save": ["Speichern fehlgeschlagen", "保存できませんでした", "Impossible d’enregistrer", "Opslaan mislukt", "Não foi possível salvar", "Kaydedilemedi", "No se pudo guardar", "저장할 수 없습니다", "Impossibile salvare", "Δεν ήταν δυνατή η αποθήκευση", "تعذّر الحفظ", "无法保存", "Uložení se nezdařilo", "Не удалось сохранить"],
    "Saved": ["Gespeichert", "保存しました", "Enregistré", "Opgeslagen", "Salvo", "Kaydedildi", "Guardado", "저장됨", "Salvato", "Αποθηκεύτηκε", "تم الحفظ", "已保存", "Uloženo", "Сохранено"],
    "Device removed": ["Gerät entfernt", "デバイスを削除しました", "Appareil supprimé", "Apparaat verwijderd", "Dispositivo removido", "Cihaz kaldırıldı", "Dispositivo eliminado", "기기가 삭제되었습니다", "Dispositivo rimosso", "Η συσκευή αφαιρέθηκε", "تمت إزالة الجهاز", "设备已移除", "Zařízení odebráno", "Устройство удалено"],
    "Could not remove device": ["Gerät konnte nicht entfernt werden", "デバイスを削除できませんでした", "Impossible de supprimer l’appareil", "Apparaat kon niet worden verwijderd", "Não foi possível remover o dispositivo", "Cihaz kaldırılamadı", "No se pudo eliminar el dispositivo", "기기를 삭제할 수 없습니다", "Impossibile rimuovere il dispositivo", "Δεν ήταν δυνατή η αφαίρεση της συσκευής", "تعذّرت إزالة الجهاز", "无法移除设备", "Zařízení se nepodařilo odebrat", "Не удалось удалить устройство"],
    "All messages marked as read": ["Alle Nachrichten als gelesen markiert", "すべてのメッセージを既読にしました", "Tous les messages ont été marqués comme lus", "Alle berichten gemarkeerd als gelezen", "Todas as mensagens marcadas como lidas", "Tüm mesajlar okundu olarak işaretlendi", "Todos los mensajes marcados como leídos", "모든 메시지를 읽음으로 표시했습니다", "Tutti i messaggi segnati come letti", "Όλα τα μηνύματα σημάνθηκαν ως αναγνωσμένα", "تم تعليم جميع الرسائل كمقروءة", "所有消息已标记为已读", "Všechny zprávy označeny jako přečtené", "Все сообщения отмечены как прочитанные"],
    "Could not update messages": ["Nachrichten konnten nicht aktualisiert werden", "メッセージを更新できませんでした", "Impossible de mettre à jour les messages", "Berichten konden niet worden bijgewerkt", "Não foi possível atualizar as mensagens", "Mesajlar güncellenemedi", "No se pudieron actualizar los mensajes", "메시지를 업데이트할 수 없습니다", "Impossibile aggiornare i messaggi", "Δεν ήταν δυνατή η ενημέρωση των μηνυμάτων", "تعذّر تحديث الرسائل", "无法更新消息", "Zprávy se nepodařilo aktualizovat", "Не удалось обновить сообщения"],
    "The withdrawal was declined. Contact support if this keeps happening.": ["Die Auszahlung wurde abgelehnt. Wende dich an den Support, wenn das öfter passiert.", "出金が拒否されました。繰り返し発生する場合はサポートにお問い合わせください。", "Le retrait a été refusé. Contactez le support si cela se reproduit.", "De opname is geweigerd. Neem contact op met support als dit blijft gebeuren.", "O saque foi recusado. Fale com o suporte se isso continuar acontecendo.", "Çekim reddedildi. Bu tekrarlanırsa destek ekibiyle iletişime geç.", "El retiro fue rechazado. Contacta con soporte si sigue ocurriendo.", "출금이 거절되었습니다. 계속 발생하면 고객지원에 문의하세요.", "Il prelievo è stato rifiutato. Contatta l’assistenza se continua a succedere.", "Η ανάληψη απορρίφθηκε. Επικοινώνησε με την υποστήριξη αν συνεχίσει να συμβαίνει.", "تم رفض السحب. تواصل مع الدعم إذا تكرر ذلك.", "提款被拒绝。如果持续发生，请联系客服。", "Výběr byl zamítnut. Pokud se to opakuje, kontaktujte podporu.", "Вывод отклонён. Если это повторяется, обратитесь в поддержку."],
    "You already have a withdrawal in progress. Wait for it to finish first.": ["Du hast bereits eine laufende Auszahlung. Warte, bis sie abgeschlossen ist.", "処理中の出金があります。完了するまでお待ちください。", "Vous avez déjà un retrait en cours. Attendez qu’il soit terminé.", "Je hebt al een opname lopen. Wacht tot die is afgerond.", "Você já tem um saque em andamento. Aguarde a conclusão.", "Devam eden bir çekimin var. Önce tamamlanmasını bekle.", "Ya tienes un retiro en curso. Espera a que termine.", "진행 중인 출금이 있습니다. 완료될 때까지 기다려 주세요.", "Hai già un prelievo in corso. Attendi che sia completato.", "Έχεις ήδη μια ανάληψη σε εξέλιξη. Περίμενε να ολοκληρωθεί.", "لديك عملية سحب قيد التنفيذ. انتظر حتى تكتمل أولًا.", "你已有一笔提款正在处理，请等待完成。", "Už máte rozpracovaný výběr. Počkejte, až bude dokončen.", "У вас уже есть вывод в обработке. Дождитесь его завершения."],
    "You need to make a deposit before you can withdraw.": ["Du musst einzahlen, bevor du auszahlen kannst.", "出金する前に入金が必要です。", "Vous devez effectuer un dépôt avant de pouvoir retirer.", "Je moet eerst storten voordat je kunt opnemen.", "Você precisa fazer um depósito antes de sacar.", "Çekim yapabilmek için önce yatırım yapman gerekiyor.", "Debes hacer un depósito antes de poder retirar.", "출금하려면 먼저 입금해야 합니다.", "Devi effettuare un deposito prima di poter prelevare.", "Πρέπει να κάνεις κατάθεση πριν κάνεις ανάληψη.", "يجب أن تقوم بإيداع قبل أن تتمكن من السحب.", "你需要先存款才能提款。", "Před výběrem musíte provést vklad.", "Перед выводом нужно внести депозит."],
    "A recent deposit is still confirming. Try again once it has cleared.": ["Eine aktuelle Einzahlung wird noch bestätigt. Versuch es erneut, sobald sie gutgeschrieben ist.", "最近の入金がまだ承認待ちです。反映されてから再度お試しください。", "Un dépôt récent est encore en cours de confirmation. Réessayez une fois qu’il sera crédité.", "Een recente storting wordt nog bevestigd. Probeer het opnieuw zodra die is verwerkt.", "Um depósito recente ainda está sendo confirmado. Tente novamente quando for creditado.", "Son yatırımın hâlâ onaylanıyor. Hesabına geçtikten sonra tekrar dene.", "Un depósito reciente aún se está confirmando. Vuelve a intentarlo cuando se acredite.", "최근 입금이 아직 확인 중입니다. 반영된 후 다시 시도하세요.", "Un deposito recente è ancora in conferma. Riprova quando sarà accreditato.", "Μια πρόσφατη κατάθεση επιβεβαιώνεται ακόμη. Δοκίμασε ξανά όταν πιστωθεί.", "لا يزال إيداع حديث قيد التأكيد. حاول مجددًا بعد إضافته.", "最近一笔存款仍在确认中。到账后请重试。", "Nedávný vklad se ještě potvrzuje. Zkuste to znovu, až bude připsán.", "Недавний депозит ещё подтверждается. Повторите после зачисления."],
    "The amount is below the minimum withdrawal.": ["Der Betrag liegt unter der Mindestauszahlung.", "金額が最低出金額を下回っています。", "Le montant est inférieur au retrait minimum.", "Het bedrag is lager dan de minimale opname.", "O valor está abaixo do saque mínimo.", "Tutar minimum çekim tutarının altında.", "El importe es inferior al retiro mínimo.", "금액이 최소 출금액보다 적습니다.", "L’importo è inferiore al prelievo minimo.", "Το ποσό είναι κάτω από την ελάχιστη ανάληψη.", "المبلغ أقل من الحد الأدنى للسحب.", "金额低于最低提款额。", "Částka je nižší než minimální výběr.", "Сумма меньше минимальной суммы вывода."],
    "You have an active bonus. Finish or cancel it in the Reward Center to withdraw.": ["Du hast einen aktiven Bonus. Schließe ihn im Bonus-Center ab oder storniere ihn, um auszuzahlen.", "有効なボーナスがあります。出金するにはリワードセンターでボーナスを完了またはキャンセルしてください。", "Vous avez un bonus actif. Terminez-le ou annulez-le dans le Centre de récompenses pour retirer.", "Je hebt een actieve bonus. Rond hem af of annuleer hem in het Beloningscentrum om op te nemen.", "Você tem um bônus ativo. Conclua ou cancele-o na Central de Recompensas para sacar.", "Aktif bir bonusun var. Çekim yapmak için Ödül Merkezi'nde tamamla veya iptal et.", "Tienes un bono activo. Complétalo o cancélalo en el Centro de recompensas para retirar.", "활성 보너스가 있습니다. 출금하려면 리워드 센터에서 완료하거나 취소하세요.", "Hai un bonus attivo. Completalo o annullalo nel Centro premi per prelevare.", "Έχεις ενεργό μπόνους. Ολοκλήρωσέ το ή ακύρωσέ το στο Κέντρο επιβράβευσης για να κάνεις ανάληψη.", "لديك مكافأة نشطة. أكملها أو ألغها في مركز المكافآت لتتمكن من السحب.", "你有一个进行中的奖金。请在奖励中心完成或取消后再提款。", "Máte aktivní bonus. Pro výběr ho dokončete nebo zrušte v Centru odměn.", "У вас активный бонус. Отыграйте или отмените его в Центре наград, чтобы вывести средства."],
    "This withdrawal needs a quick verification. Contact support to continue.": ["Für diese Auszahlung ist eine kurze Verifizierung nötig. Wende dich an den Support, um fortzufahren.", "この出金には簡単な本人確認が必要です。続行するにはサポートにお問い合わせください。", "Ce retrait nécessite une vérification rapide. Contactez le support pour continuer.", "Voor deze opname is een korte verificatie nodig. Neem contact op met support om verder te gaan.", "Este saque precisa de uma verificação rápida. Fale com o suporte para continuar.", "Bu çekim için kısa bir doğrulama gerekiyor. Devam etmek için destek ekibiyle iletişime geç.", "Este retiro necesita una verificación rápida. Contacta con soporte para continuar.", "이 출금에는 간단한 인증이 필요합니다. 계속하려면 고객지원에 문의하세요.", "Questo prelievo richiede una rapida verifica. Contatta l’assistenza per continuare.", "Αυτή η ανάληψη χρειάζεται μια σύντομη επαλήθευση. Επικοινώνησε με την υποστήριξη για να συνεχίσεις.", "يحتاج هذا السحب إلى تحقق سريع. تواصل مع الدعم للمتابعة.", "此笔提款需要简单验证。请联系客服继续。", "Tento výběr vyžaduje krátké ověření. Pro pokračování kontaktujte podporu.", "Для этого вывода нужна быстрая проверка. Обратитесь в поддержку, чтобы продолжить."],
    "Please confirm your account details before withdrawing.": ["Bitte bestätige deine Kontodaten, bevor du auszahlst.", "出金前にアカウント情報を確認してください。", "Veuillez confirmer les informations de votre compte avant de retirer.", "Bevestig je accountgegevens voordat je opneemt.", "Confirme os dados da sua conta antes de sacar.", "Çekim yapmadan önce hesap bilgilerini onayla.", "Confirma los datos de tu cuenta antes de retirar.", "출금하기 전에 계정 정보를 확인해 주세요.", "Conferma i dati del tuo account prima di prelevare.", "Επιβεβαίωσε τα στοιχεία του λογαριασμού σου πριν κάνεις ανάληψη.", "يُرجى تأكيد بيانات حسابك قبل السحب.", "提款前请确认你的账户信息。", "Před výběrem prosím potvrďte údaje svého účtu.", "Перед выводом подтвердите данные аккаунта."],
    "Your account can't make withdrawals right now. Contact support.": ["Mit deinem Konto sind gerade keine Auszahlungen möglich. Wende dich an den Support.", "現在、このアカウントでは出金できません。サポートにお問い合わせください。", "Votre compte ne peut pas effectuer de retraits pour le moment. Contactez le support.", "Met je account kun je momenteel niet opnemen. Neem contact op met support.", "Sua conta não pode fazer saques no momento. Fale com o suporte.", "Hesabın şu anda çekim yapamıyor. Destek ekibiyle iletişime geç.", "Tu cuenta no puede hacer retiros en este momento. Contacta con soporte.", "현재 이 계정은 출금할 수 없습니다. 고객지원에 문의하세요.", "Al momento il tuo account non può effettuare prelievi. Contatta l’assistenza.", "Ο λογαριασμός σου δεν μπορεί να κάνει αναλήψεις αυτή τη στιγμή. Επικοινώνησε με την υποστήριξη.", "لا يمكن لحسابك إجراء عمليات سحب حاليًا. تواصل مع الدعم.", "你的账户目前无法提款。请联系客服。", "Z vašeho účtu teď nelze vybírat. Kontaktujte podporu.", "С вашего аккаунта сейчас нельзя выводить средства. Обратитесь в поддержку."],
    "The amount is over your withdrawal limit.": ["Der Betrag liegt über deinem Auszahlungslimit.", "金額が出金上限を超えています。", "Le montant dépasse votre limite de retrait.", "Het bedrag is hoger dan je opnamelimiet.", "O valor está acima do seu limite de saque.", "Tutar çekim limitini aşıyor.", "El importe supera tu límite de retiro.", "금액이 출금 한도를 초과합니다.", "L’importo supera il tuo limite di prelievo.", "Το ποσό υπερβαίνει το όριο ανάληψής σου.", "المبلغ يتجاوز حد السحب الخاص بك.", "金额超出你的提款限额。", "Částka přesahuje váš limit výběru.", "Сумма превышает ваш лимит вывода."],
    "This network doesn't support withdrawals right now. Try another network.": ["Dieses Netzwerk unterstützt gerade keine Auszahlungen. Versuch ein anderes Netzwerk.", "このネットワークは現在出金に対応していません。別のネットワークをお試しください。", "Ce réseau ne prend pas en charge les retraits pour le moment. Essayez un autre réseau.", "Dit netwerk ondersteunt momenteel geen opnames. Probeer een ander netwerk.", "Esta rede não aceita saques no momento. Tente outra rede.", "Bu ağ şu anda çekimleri desteklemiyor. Başka bir ağ dene.", "Esta red no admite retiros en este momento. Prueba otra red.", "이 네트워크는 현재 출금을 지원하지 않습니다. 다른 네트워크를 시도하세요.", "Questa rete al momento non supporta i prelievi. Prova un’altra rete.", "Αυτό το δίκτυο δεν υποστηρίζει αναλήψεις αυτή τη στιγμή. Δοκίμασε άλλο δίκτυο.", "لا تدعم هذه الشبكة السحب حاليًا. جرّب شبكة أخرى.", "此网络暂不支持提款。请尝试其他网络。", "Tato síť teď nepodporuje výběry. Zkuste jinou síť.", "Эта сеть сейчас не поддерживает вывод. Попробуйте другую сеть."],
    "Something went wrong. Please try again.": ["Etwas ist schiefgelaufen. Bitte versuch es noch einmal.", "問題が発生しました。もう一度お試しください。", "Une erreur est survenue. Veuillez réessayer.", "Er ging iets mis. Probeer het opnieuw.", "Algo deu errado. Tente novamente.", "Bir şeyler ters gitti. Lütfen tekrar dene.", "Algo salió mal. Inténtalo de nuevo.", "문제가 발생했습니다. 다시 시도해 주세요.", "Qualcosa è andato storto. Riprova.", "Κάτι πήγε στραβά. Δοκίμασε ξανά.", "حدث خطأ ما. يُرجى المحاولة مجددًا.", "出了点问题，请重试。", "Něco se pokazilo. Zkuste to prosím znovu.", "Что-то пошло не так. Попробуйте ещё раз."],
    "Log in to pick up where you left off.": ["Melde dich an und mach da weiter, wo du aufgehört hast.", "ログインして続きから始めましょう。", "Connectez-vous pour reprendre là où vous en étiez.", "Log in om verder te gaan waar je gebleven was.", "Entre para continuar de onde parou.", "Kaldığın yerden devam etmek için giriş yap.", "Inicia sesión para continuar donde lo dejaste.", "로그인하고 이어서 즐기세요.", "Accedi per riprendere da dove eri rimasto.", "Συνδέσου για να συνεχίσεις από εκεί που σταμάτησες.", "سجّل الدخول لتكمل من حيث توقفت.", "登录后从上次离开的地方继续。", "Přihlaste se a pokračujte tam, kde jste skončili.", "Войдите, чтобы продолжить с того места, где остановились."],
    "Only an email and a password.": ["Nur E-Mail und Passwort.", "メールアドレスとパスワードだけで登録できます。", "Juste un e-mail et un mot de passe.", "Alleen een e-mailadres en een wachtwoord.", "Só um e-mail e uma senha.", "Yalnızca e-posta ve şifre.", "Solo un correo y una contraseña.", "이메일과 비밀번호만 있으면 됩니다.", "Solo un’email e una password.", "Μόνο ένα email και έναν κωδικό.", "فقط بريد إلكتروني وكلمة مرور.", "只需邮箱和密码。", "Stačí e-mail a heslo.", "Только почта и пароль."],
    "Enter the email on your account and we'll send you a link to set a new password.": ["Gib die E-Mail deines Kontos ein und wir senden dir einen Link, um ein neues Passwort festzulegen.", "アカウントのメールアドレスを入力すると、新しいパスワードを設定するリンクをお送りします。", "Saisissez l’e-mail de votre compte et nous vous enverrons un lien pour définir un nouveau mot de passe.", "Voer het e-mailadres van je account in en we sturen je een link om een nieuw wachtwoord in te stellen.", "Digite o e-mail da sua conta e enviaremos um link para definir uma nova senha.", "Hesabındaki e-postayı gir, yeni şifre belirlemen için sana bir bağlantı gönderelim.", "Introduce el correo de tu cuenta y te enviaremos un enlace para crear una nueva contraseña.", "계정 이메일을 입력하면 새 비밀번호를 설정할 수 있는 링크를 보내드립니다.", "Inserisci l’email del tuo account e ti invieremo un link per impostare una nuova password.", "Εισήγαγε το email του λογαριασμού σου και θα σου στείλουμε σύνδεσμο για να ορίσεις νέο κωδικό.", "أدخل البريد الإلكتروني الخاص بحسابك وسنرسل إليك رابطًا لتعيين كلمة مرور جديدة.", "输入账户邮箱，我们会发送设置新密码的链接。", "Zadejte e-mail svého účtu a pošleme vám odkaz pro nastavení nového hesla.", "Введите почту аккаунта, и мы пришлём ссылку для установки нового пароля."],
    "Casino": ["Casino", "カジノ", "Casino", "Casino", "Cassino", "Casino", "Casino", "카지노", "Casinò", "Καζίνο", "الكازينو", "娱乐场", "Kasino", "Казино"],
    "Sports": ["Sport", "スポーツ", "Sport", "Sport", "Esportes", "Spor", "Deportes", "스포츠", "Sport", "Αθλητικά", "الرياضة", "体育", "Sport", "Спорт"],
    "Other": ["Sonstiges", "その他", "Autre", "Overig", "Outros", "Diğer", "Otros", "기타", "Altro", "Άλλα", "أخرى", "其他", "Ostatní", "Другое"],
    "Default currency": ["Standardwährung", "デフォルト通貨", "Devise par défaut", "Standaardvaluta", "Moeda padrão", "Varsayılan para birimi", "Moneda predeterminada", "기본 통화", "Valuta predefinita", "Προεπιλεγμένο νόμισμα", "العملة الافتراضية", "默认币种", "Výchozí měna", "Валюта по умолчанию"],
    "Wallet selected when you log in.": ["Diese Wallet ist nach dem Login ausgewählt.", "ログイン時に選択されるウォレットです。", "Portefeuille sélectionné à la connexion.", "Wallet die is geselecteerd als je inlogt.", "Carteira selecionada quando você entra.", "Giriş yaptığında seçili olan cüzdan.", "Billetera seleccionada al iniciar sesión.", "로그인 시 선택되는 지갑입니다.", "Wallet selezionato quando accedi.", "Το πορτοφόλι που επιλέγεται όταν συνδέεσαι.", "المحفظة المحددة عند تسجيل الدخول.", "登录时默认选择的钱包。", "Peněženka vybraná po přihlášení.", "Кошелёк, выбранный при входе."],
    "Cashback currency": ["Cashback-Währung", "キャッシュバック通貨", "Devise du cashback", "Cashbackvaluta", "Moeda do cashback", "Cashback para birimi", "Moneda del cashback", "캐시백 통화", "Valuta del cashback", "Νόμισμα cashback", "عملة الكاش باك", "返现币种", "Měna cashbacku", "Валюта кэшбэка"],
    "Where your cashback is paid.": ["Hier wird dein Cashback ausgezahlt.", "キャッシュバックの受取先です。", "Où votre cashback est versé.", "Waar je cashback wordt uitbetaald.", "Onde seu cashback é pago.", "Cashback'inin ödendiği yer.", "Donde se paga tu cashback.", "캐시백이 지급되는 지갑입니다.", "Dove viene accreditato il tuo cashback.", "Πού πληρώνεται το cashback σου.", "المكان الذي يُدفع فيه الكاش باك.", "返现发放到的钱包。", "Kam se vyplácí váš cashback.", "Куда зачисляется кэшбэк."],
    "No deposits or withdrawals in {c}.": ["Keine Ein- oder Auszahlungen in {c}.", "{c}の入出金はありません。", "Aucun dépôt ni retrait en {c}.", "Geen stortingen of opnames in {c}.", "Nenhum depósito ou saque em {c}.", "{c} için yatırım veya çekim yok.", "No hay depósitos ni retiros en {c}.", "{c} 입출금 내역이 없습니다.", "Nessun deposito o prelievo in {c}.", "Δεν υπάρχουν καταθέσεις ή αναλήψεις σε {c}.", "لا توجد إيداعات أو عمليات سحب بعملة {c}.", "没有 {c} 的存取款记录。", "Žádné vklady ani výběry v {c}.", "Нет пополнений или выводов в {c}."],
    "No casino rounds in {c}.": ["Keine Casino-Runden in {c}.", "{c}のカジノラウンドはありません。", "Aucune partie de casino en {c}.", "Geen casinorondes in {c}.", "Nenhuma rodada de cassino em {c}.", "{c} için casino turu yok.", "No hay rondas de casino en {c}.", "{c} 카지노 라운드 내역이 없습니다.", "Nessun round di casinò in {c}.", "Δεν υπάρχουν γύροι καζίνο σε {c}.", "لا توجد جولات كازينو بعملة {c}.", "没有 {c} 的娱乐场回合。", "Žádná kasinová kola v {c}.", "Нет раундов казино в {c}."],
    "No sports bets in {c}.": ["Keine Sportwetten in {c}.", "{c}のスポーツベットはありません。", "Aucun pari sportif en {c}.", "Geen sportweddenschappen in {c}.", "Nenhuma aposta esportiva em {c}.", "{c} için spor bahsi yok.", "No hay apuestas deportivas en {c}.", "{c} 스포츠 베팅 내역이 없습니다.", "Nessuna scommessa sportiva in {c}.", "Δεν υπάρχουν αθλητικά στοιχήματα σε {c}.", "لا توجد رهانات رياضية بعملة {c}.", "没有 {c} 的体育投注。", "Žádné sportovní sázky v {c}.", "Нет ставок на спорт в {c}."],
    "No bonus or reward payouts in {c}.": ["Keine Bonus- oder Prämienauszahlungen in {c}.", "{c}のボーナスや報酬の支払いはありません。", "Aucun versement de bonus ou de récompense en {c}.", "Geen bonus- of beloningsuitbetalingen in {c}.", "Nenhum pagamento de bônus ou recompensa em {c}.", "{c} için bonus veya ödül ödemesi yok.", "No hay pagos de bonos ni recompensas en {c}.", "{c} 보너스 또는 리워드 지급 내역이 없습니다.", "Nessun pagamento di bonus o premi in {c}.", "Δεν υπάρχουν πληρωμές μπόνους ή επιβραβεύσεων σε {c}.", "لا توجد مدفوعات مكافآت بعملة {c}.", "没有 {c} 的奖金或奖励发放。", "Žádné výplaty bonusů ani odměn v {c}.", "Нет выплат бонусов или наград в {c}."],
    "Completed": ["Abgeschlossen", "完了", "Terminé", "Voltooid", "Concluído", "Tamamlandı", "Completado", "완료", "Completato", "Ολοκληρώθηκε", "مكتمل", "已完成", "Dokončeno", "Завершён"],
    "Canceled": ["Storniert", "キャンセル済み", "Annulé", "Geannuleerd", "Cancelado", "İptal edildi", "Cancelado", "취소됨", "Annullato", "Ακυρώθηκε", "ملغى", "已取消", "Zrušeno", "Отменён"],
    "Failed": ["Fehlgeschlagen", "失敗", "Échoué", "Mislukt", "Falhou", "Başarısız", "Fallido", "실패", "Non riuscito", "Απέτυχε", "فشل", "失败", "Neúspěšné", "Ошибка"],
    "Failed permanently": ["Endgültig fehlgeschlagen", "失敗（確定）", "Échec définitif", "Definitief mislukt", "Falhou definitivamente", "Kalıcı olarak başarısız", "Fallido definitivamente", "최종 실패", "Non riuscito definitivamente", "Απέτυχε οριστικά", "فشل نهائيًا", "永久失败", "Trvale neúspěšné", "Окончательная ошибка"],
    "Pending": ["Ausstehend", "保留中", "En attente", "In behandeling", "Pendente", "Beklemede", "Pendiente", "대기 중", "In attesa", "Σε εκκρεμότητα", "قيد الانتظار", "待处理", "Čeká", "В ожидании"],
    "Resolved": ["Erledigt", "解決済み", "Résolu", "Opgelost", "Resolvido", "Çözüldü", "Resuelto", "해결됨", "Risolto", "Επιλύθηκε", "تمت التسوية", "已解决", "Vyřešeno", "Урегулирован"],
    "Initiated": ["Eingeleitet", "開始済み", "Initié", "Gestart", "Iniciado", "Başlatıldı", "Iniciado", "시작됨", "Avviato", "Ξεκίνησε", "بدأت", "已发起", "Zahájeno", "Создан"],
    "Settling": ["Wird abgerechnet", "精算中", "En cours de règlement", "Wordt verwerkt", "Em liquidação", "Sonuçlanıyor", "Liquidándose", "정산 중", "In liquidazione", "Σε εκκαθάριση", "قيد التسوية", "结算中", "Zúčtovává se", "Расчёт"],
    "Deposit of {amt} detected. It's on its way.": ["Einzahlung von {amt} erkannt. Sie ist unterwegs.", "{amt}の入金を検知しました。現在処理中です。", "Dépôt de {amt} détecté. Il est en route.", "Storting van {amt} gedetecteerd. Hij is onderweg.", "Depósito de {amt} detectado. Está a caminho.", "{amt} yatırımı algılandı. Yolda.", "Depósito de {amt} detectado. Está en camino.", "{amt} 입금이 감지되었습니다. 처리 중입니다.", "Deposito di {amt} rilevato. È in arrivo.", "Εντοπίστηκε κατάθεση {amt}. Είναι καθ’ οδόν.", "تم رصد إيداع بقيمة {amt}. إنه في الطريق.", "已检测到 {amt} 存款，正在到账途中。", "Vklad {amt} byl zaznamenán. Je na cestě.", "Обнаружен депозит {amt}. Он уже в пути."],
    "View": ["Ansehen", "表示", "Voir", "Bekijken", "Ver", "Görüntüle", "Ver", "보기", "Vedi", "Προβολή", "عرض", "查看", "Zobrazit", "Открыть"],
    "{amt} has been credited to your balance.": ["{amt} wurde deinem Guthaben gutgeschrieben.", "{amt}が残高に反映されました。", "{amt} a été crédité sur votre solde.", "{amt} is bijgeschreven op je saldo.", "{amt} foi creditado no seu saldo.", "{amt} bakiyene eklendi.", "{amt} se ha acreditado en tu saldo.", "{amt}이(가) 잔액에 반영되었습니다.", "{amt} è stato accreditato sul tuo saldo.", "Τα {amt} πιστώθηκαν στο υπόλοιπό σου.", "تمت إضافة {amt} إلى رصيدك.", "{amt} 已存入你的余额。", "{amt} bylo připsáno na váš zůstatek.", "{amt} зачислено на ваш баланс."],
    "Your {amt} deposit could not be completed. Contact support.": ["Deine Einzahlung von {amt} konnte nicht abgeschlossen werden. Wende dich an den Support.", "{amt}の入金を完了できませんでした。サポートにお問い合わせください。", "Votre dépôt de {amt} n’a pas pu être finalisé. Contactez le support.", "Je storting van {amt} kon niet worden voltooid. Neem contact op met support.", "Seu depósito de {amt} não pôde ser concluído. Fale com o suporte.", "{amt} tutarındaki yatırımın tamamlanamadı. Destek ekibiyle iletişime geç.", "Tu depósito de {amt} no se pudo completar. Contacta con soporte.", "{amt} 입금을 완료할 수 없습니다. 고객지원에 문의하세요.", "Il tuo deposito di {amt} non è stato completato. Contatta l’assistenza.", "Η κατάθεση {amt} δεν ολοκληρώθηκε. Επικοινώνησε με την υποστήριξη.", "تعذّر إتمام إيداعك بقيمة {amt}. تواصل مع الدعم.", "你的 {amt} 存款未能完成。请联系客服。", "Váš vklad {amt} se nepodařilo dokončit. Kontaktujte podporu.", "Не удалось завершить ваш депозит {amt}. Обратитесь в поддержку."],
    "{n} confirmations": ["{n} Bestätigungen", "承認数 {n}", "{n} confirmations", "{n} bevestigingen", "{n} confirmações", "{n} onay", "{n} confirmaciones", "컨펌 {n}회", "{n} conferme", "{n} επιβεβαιώσεις", "{n} تأكيدات", "{n} 个确认", "Potvrzení: {n}", "Подтверждений: {n}"],
    "Waiting for the first block": ["Warten auf den ersten Block", "最初のブロックを待っています", "En attente du premier bloc", "Wachten op het eerste blok", "Aguardando o primeiro bloco", "İlk blok bekleniyor", "Esperando el primer bloque", "첫 블록을 기다리는 중", "In attesa del primo blocco", "Αναμονή για το πρώτο μπλοκ", "بانتظار الكتلة الأولى", "等待第一个区块", "Čeká se na první blok", "Ожидание первого блока"],
    "This can take a few minutes": ["Das kann ein paar Minuten dauern", "数分かかる場合があります", "Cela peut prendre quelques minutes", "Dit kan een paar minuten duren", "Isso pode levar alguns minutos", "Bu birkaç dakika sürebilir", "Puede tardar unos minutos", "몇 분 정도 걸릴 수 있습니다", "Può richiedere qualche minuto", "Μπορεί να πάρει λίγα λεπτά", "قد يستغرق ذلك بضع دقائق", "可能需要几分钟", "Může to trvat několik minut", "Это может занять несколько минут"],
    "Deposit failed": ["Einzahlung fehlgeschlagen", "入金に失敗しました", "Échec du dépôt", "Storting mislukt", "Falha no depósito", "Yatırım başarısız", "Depósito fallido", "입금 실패", "Deposito non riuscito", "Η κατάθεση απέτυχε", "فشل الإيداع", "存款失败", "Vklad se nezdařil", "Депозит не выполнен"],
    "Deposit credited": ["Einzahlung gutgeschrieben", "入金が反映されました", "Dépôt crédité", "Storting bijgeschreven", "Depósito creditado", "Yatırım hesaba geçti", "Depósito acreditado", "입금 완료", "Deposito accreditato", "Η κατάθεση πιστώθηκε", "تمت إضافة الإيداع", "存款已到账", "Vklad připsán", "Депозит зачислен"],
    "Your deposit is on its way": ["Deine Einzahlung ist unterwegs", "入金を処理中です", "Votre dépôt est en route", "Je storting is onderweg", "Seu depósito está a caminho", "Yatırımın yolda", "Tu depósito está en camino", "입금이 처리 중입니다", "Il tuo deposito è in arrivo", "Η κατάθεσή σου είναι καθ’ οδόν", "إيداعك في الطريق", "你的存款正在到账途中", "Váš vklad je na cestě", "Ваш депозит в пути"],
    "{amt} has been added to your balance.": ["{amt} wurde deinem Guthaben hinzugefügt.", "{amt}が残高に追加されました。", "{amt} a été ajouté à votre solde.", "{amt} is toegevoegd aan je saldo.", "{amt} foi adicionado ao seu saldo.", "{amt} bakiyene eklendi.", "{amt} se ha añadido a tu saldo.", "{amt}이(가) 잔액에 추가되었습니다.", "{amt} è stato aggiunto al tuo saldo.", "Τα {amt} προστέθηκαν στο υπόλοιπό σου.", "تمت إضافة {amt} إلى رصيدك.", "{amt} 已添加到你的余额。", "{amt} bylo přidáno k vašemu zůstatku.", "{amt} добавлено на ваш баланс."],
    "We've seen {amt} on the network. It's credited as soon as it's confirmed.": ["Wir haben {amt} im Netzwerk gesehen. Der Betrag wird gutgeschrieben, sobald er bestätigt ist.", "ネットワーク上で{amt}を確認しました。承認され次第、残高に反映されます。", "Nous avons repéré {amt} sur le réseau. Le montant sera crédité dès sa confirmation.", "We hebben {amt} op het netwerk gezien. Het wordt bijgeschreven zodra het is bevestigd.", "Identificamos {amt} na rede. O valor será creditado assim que for confirmado.", "{amt} ağda görüldü. Onaylanır onaylanmaz hesabına geçecek.", "Hemos visto {amt} en la red. Se acreditará en cuanto se confirme.", "네트워크에서 {amt}을(를) 확인했습니다. 컨펌되면 바로 반영됩니다.", "Abbiamo visto {amt} sulla rete. Verrà accreditato appena confermato.", "Είδαμε τα {amt} στο δίκτυο. Θα πιστωθούν μόλις επιβεβαιωθούν.", "رصدنا {amt} على الشبكة. ستتم إضافته فور تأكيده.", "我们已在网络上看到 {amt}，确认后将立即到账。", "Zaznamenali jsme {amt} v síti. Částka bude připsána, jakmile bude potvrzena.", "Мы видим {amt} в сети. Средства будут зачислены сразу после подтверждения."],
    "Seen on the network": ["Im Netzwerk erkannt", "ネットワークで検知", "Repéré sur le réseau", "Gezien op het netwerk", "Detectado na rede", "Ağda görüldü", "Visto en la red", "네트워크에서 확인됨", "Rilevato sulla rete", "Εντοπίστηκε στο δίκτυο", "رُصد على الشبكة", "已在网络上检测到", "Zaznamenáno v síti", "Обнаружен в сети"],
    "Confirming on the blockchain": ["Bestätigung in der Blockchain", "ブロックチェーンで承認中", "Confirmation sur la blockchain", "Bevestigen op de blockchain", "Confirmando na blockchain", "Blokzincirde onaylanıyor", "Confirmando en la blockchain", "블록체인에서 컨펌 중", "Conferma sulla blockchain", "Επιβεβαίωση στο blockchain", "جارٍ التأكيد على البلوكشين", "区块链确认中", "Potvrzování v blockchainu", "Подтверждение в блокчейне"],
    "Credited to your balance": ["Deinem Guthaben gutgeschrieben", "残高に反映", "Crédité sur votre solde", "Bijgeschreven op je saldo", "Creditado no seu saldo", "Bakiyene eklendi", "Acreditado en tu saldo", "잔액에 반영", "Accreditato sul tuo saldo", "Πιστώθηκε στο υπόλοιπό σου", "أُضيف إلى رصيدك", "已存入余额", "Připsáno na zůstatek", "Зачислено на баланс"],
    "View on blockchain": ["In der Blockchain ansehen", "ブロックチェーンで確認", "Voir sur la blockchain", "Bekijken op de blockchain", "Ver na blockchain", "Blokzincirde görüntüle", "Ver en la blockchain", "블록체인에서 보기", "Vedi sulla blockchain", "Προβολή στο blockchain", "عرض على البلوكشين", "在区块链上查看", "Zobrazit v blockchainu", "Открыть в блокчейне"],
    "Copy transaction ID": ["Transaktions-ID kopieren", "トランザクションIDをコピー", "Copier l’ID de transaction", "Transactie-ID kopiëren", "Copiar ID da transação", "İşlem kimliğini kopyala", "Copiar ID de transacción", "거래 ID 복사", "Copia ID transazione", "Αντιγραφή αναγνωριστικού συναλλαγής", "نسخ معرّف المعاملة", "复制交易 ID", "Kopírovat ID transakce", "Скопировать ID транзакции"],
    "You can close this window. We'll let you know when it arrives.": ["Du kannst dieses Fenster schließen. Wir sagen dir Bescheid, sobald sie da ist.", "このウィンドウは閉じても大丈夫です。着金したらお知らせします。", "Vous pouvez fermer cette fenêtre. Nous vous préviendrons à son arrivée.", "Je kunt dit venster sluiten. We laten het je weten zodra hij binnen is.", "Você pode fechar esta janela. Avisaremos quando chegar.", "Bu pencereyi kapatabilirsin. Ulaştığında sana haber vereceğiz.", "Puedes cerrar esta ventana. Te avisaremos cuando llegue.", "이 창을 닫아도 됩니다. 도착하면 알려드릴게요.", "Puoi chiudere questa finestra. Ti avviseremo quando arriva.", "Μπορείς να κλείσεις αυτό το παράθυρο. Θα σε ενημερώσουμε όταν φτάσει.", "يمكنك إغلاق هذه النافذة. سنخبرك عند وصوله.", "你可以关闭此窗口，到账后我们会通知你。", "Toto okno můžete zavřít. Dáme vám vědět, až dorazí.", "Это окно можно закрыть. Мы сообщим, когда средства поступят."],
    "Deposit again": ["Erneut einzahlen", "もう一度入金", "Déposer à nouveau", "Opnieuw storten", "Depositar novamente", "Tekrar yatır", "Depositar de nuevo", "다시 입금", "Deposita di nuovo", "Νέα κατάθεση", "إيداع مرة أخرى", "再次存款", "Vložit znovu", "Пополнить снова"],
    "Start playing": ["Jetzt spielen", "プレイを始める", "Commencer à jouer", "Begin met spelen", "Começar a jogar", "Oynamaya başla", "Empezar a jugar", "게임 시작", "Inizia a giocare", "Ξεκίνα να παίζεις", "ابدأ اللعب", "开始游戏", "Začít hrát", "Начать играть"],
    "Waiting for your deposit. We'll show it here as soon as it's sent.": ["Wir warten auf deine Einzahlung und zeigen sie hier an, sobald sie gesendet wurde.", "入金を待っています。送金されるとすぐにここに表示されます。", "En attente de votre dépôt. Il s’affichera ici dès son envoi.", "Wachten op je storting. We tonen hem hier zodra hij is verstuurd.", "Aguardando seu depósito. Ele aparecerá aqui assim que for enviado.", "Yatırımın bekleniyor. Gönderildiği anda burada göstereceğiz.", "Esperando tu depósito. Lo mostraremos aquí en cuanto lo envíes.", "입금을 기다리는 중입니다. 전송되면 바로 여기에 표시됩니다.", "In attesa del tuo deposito. Lo mostreremo qui appena inviato.", "Περιμένουμε την κατάθεσή σου. Θα εμφανιστεί εδώ μόλις σταλεί.", "بانتظار إيداعك. سنعرضه هنا فور إرساله.", "正在等待你的存款，发送后会立即显示在这里。", "Čekáme na váš vklad. Jakmile ho odešlete, zobrazí se tady.", "Ожидаем ваш депозит. Он появится здесь сразу после отправки."],
    "Your {amt} withdrawal has been sent to your wallet.": ["Deine Auszahlung von {amt} wurde an deine Wallet gesendet.", "{amt}の出金をウォレットへ送金しました。", "Votre retrait de {amt} a été envoyé vers votre portefeuille.", "Je opname van {amt} is naar je wallet verstuurd.", "Seu saque de {amt} foi enviado para sua carteira.", "{amt} tutarındaki çekimin cüzdanına gönderildi.", "Tu retiro de {amt} se ha enviado a tu billetera.", "{amt} 출금이 지갑으로 전송되었습니다.", "Il tuo prelievo di {amt} è stato inviato al tuo wallet.", "Η ανάληψη {amt} στάλθηκε στο πορτοφόλι σου.", "تم إرسال سحبك بقيمة {amt} إلى محفظتك.", "你的 {amt} 提款已发送到你的钱包。", "Váš výběr {amt} byl odeslán do vaší peněženky.", "Ваш вывод {amt} отправлен на ваш кошелёк."],
    "Your {amt} withdrawal was cancelled. Contact support if you didn't expect this.": ["Deine Auszahlung von {amt} wurde storniert. Wende dich an den Support, wenn du das nicht erwartet hast.", "{amt}の出金はキャンセルされました。心当たりがない場合はサポートにお問い合わせください。", "Votre retrait de {amt} a été annulé. Contactez le support si vous ne vous y attendiez pas.", "Je opname van {amt} is geannuleerd. Neem contact op met support als je dit niet verwachtte.", "Seu saque de {amt} foi cancelado. Fale com o suporte se você não esperava isso.", "{amt} tutarındaki çekimin iptal edildi. Beklemiyorsan destek ekibiyle iletişime geç.", "Tu retiro de {amt} se ha cancelado. Contacta con soporte si no lo esperabas.", "{amt} 출금이 취소되었습니다. 예상하지 못한 경우 고객지원에 문의하세요.", "Il tuo prelievo di {amt} è stato annullato. Contatta l’assistenza se non te lo aspettavi.", "Η ανάληψη {amt} ακυρώθηκε. Επικοινώνησε με την υποστήριξη αν δεν το περίμενες.", "تم إلغاء سحبك بقيمة {amt}. تواصل مع الدعم إذا لم تكن تتوقع ذلك.", "你的 {amt} 提款已被取消。如有疑问，请联系客服。", "Váš výběr {amt} byl zrušen. Pokud jste to nečekali, kontaktujte podporu.", "Ваш вывод {amt} отменён. Если вы этого не ожидали, обратитесь в поддержку."],
    "Cancel withdrawal": ["Auszahlung stornieren", "出金をキャンセル", "Annuler le retrait", "Opname annuleren", "Cancelar saque", "Çekimi iptal et", "Cancelar retiro", "출금 취소", "Annulla prelievo", "Ακύρωση ανάληψης", "إلغاء السحب", "取消提款", "Zrušit výběr", "Отменить вывод"],
    "Could not cancel the withdrawal. Please try again or contact support.": ["Die Auszahlung konnte nicht storniert werden. Bitte versuche es erneut oder wende dich an den Support.", "出金をキャンセルできませんでした。もう一度お試しいただくか、サポートにお問い合わせください。", "Impossible d'annuler le retrait. Réessaie ou contacte le support.", "De opname kon niet worden geannuleerd. Probeer het opnieuw of neem contact op met support.", "Não foi possível cancelar o saque. Tente novamente ou contacte o suporte.", "Çekim iptal edilemedi. Lütfen tekrar dene veya destekle iletişime geç.", "No se pudo cancelar el retiro. Inténtalo de nuevo o contacta con soporte.", "출금을 취소하지 못했습니다. 다시 시도하거나 고객지원에 문의하세요.", "Impossibile annullare il prelievo. Riprova o contatta l'assistenza.", "Δεν ήταν δυνατή η ακύρωση της ανάληψης. Δοκίμασε ξανά ή επικοινώνησε με την υποστήριξη.", "تعذّر إلغاء السحب. يرجى المحاولة مجددًا أو التواصل مع الدعم.", "无法取消提款。请重试或联系客服。", "Výběr se nepodařilo zrušit. Zkuste to znovu nebo kontaktujte podporu.", "Не удалось отменить вывод. Попробуйте ещё раз или обратитесь в поддержку."],
    "Withdrawal cancelled": ["Auszahlung storniert", "出金がキャンセルされました", "Retrait annulé", "Opname geannuleerd", "Saque cancelado", "Çekim iptal edildi", "Retiro cancelado", "출금 취소됨", "Prelievo annullato", "Η ανάληψη ακυρώθηκε", "تم إلغاء السحب", "提款已取消", "Výběr zrušen", "Вывод отменён"],
    "Withdrawal sent": ["Auszahlung gesendet", "出金を送金しました", "Retrait envoyé", "Opname verstuurd", "Saque enviado", "Çekim gönderildi", "Retiro enviado", "출금 전송됨", "Prelievo inviato", "Η ανάληψη στάλθηκε", "تم إرسال السحب", "提款已发送", "Výběr odeslán", "Вывод отправлен"],
    "{amt} has been sent to your wallet.": ["{amt} wurde an deine Wallet gesendet.", "{amt}をウォレットへ送金しました。", "{amt} a été envoyé vers votre portefeuille.", "{amt} is naar je wallet verstuurd.", "{amt} foi enviado para sua carteira.", "{amt} cüzdanına gönderildi.", "{amt} se ha enviado a tu billetera.", "{amt}이(가) 지갑으로 전송되었습니다.", "{amt} è stato inviato al tuo wallet.", "Τα {amt} στάλθηκαν στο πορτοφόλι σου.", "تم إرسال {amt} إلى محفظتك.", "{amt} 已发送到你的钱包。", "{amt} bylo odesláno do vaší peněženky.", "{amt} отправлено на ваш кошелёк."],
    "We're processing your {amt} withdrawal. You'll see it here as soon as it's sent.": ["Wir bearbeiten deine Auszahlung von {amt}. Du siehst sie hier, sobald sie gesendet wurde.", "{amt}の出金を処理しています。送金され次第ここに表示されます。", "Nous traitons votre retrait de {amt}. Vous le verrez ici dès son envoi.", "We verwerken je opname van {amt}. Je ziet hem hier zodra hij is verstuurd.", "Estamos processando seu saque de {amt}. Ele aparecerá aqui assim que for enviado.", "{amt} tutarındaki çekimini işliyoruz. Gönderildiği anda burada göreceksin.", "Estamos procesando tu retiro de {amt}. Lo verás aquí en cuanto se envíe.", "{amt} 출금을 처리하고 있습니다. 전송되면 바로 여기에 표시됩니다.", "Stiamo elaborando il tuo prelievo di {amt}. Lo vedrai qui appena verrà inviato.", "Επεξεργαζόμαστε την ανάληψη {amt}. Θα τη δεις εδώ μόλις σταλεί.", "نقوم بمعالجة سحبك بقيمة {amt}. ستراه هنا فور إرساله.", "我们正在处理你的 {amt} 提款，发送后会立即显示在这里。", "Zpracováváme váš výběr {amt}. Jakmile bude odeslán, uvidíte ho tady.", "Мы обрабатываем ваш вывод {amt}. Он появится здесь сразу после отправки."],
    "Sent to your wallet": ["An deine Wallet gesendet", "ウォレットへ送金", "Envoyé vers votre portefeuille", "Naar je wallet verstuurd", "Enviado para sua carteira", "Cüzdanına gönderildi", "Enviado a tu billetera", "지갑으로 전송됨", "Inviato al tuo wallet", "Στάλθηκε στο πορτοφόλι σου", "أُرسل إلى محفظتك", "已发送到你的钱包", "Odesláno do peněženky", "Отправлено на кошелёк"],
    "We'll show its progress here as soon as it's processed.": ["Wir zeigen hier den Fortschritt, sobald sie bearbeitet wird.", "処理が始まり次第、ここに進捗を表示します。", "Nous afficherons sa progression ici dès son traitement.", "We tonen de voortgang hier zodra hij wordt verwerkt.", "Mostraremos o andamento aqui assim que for processado.", "İşlenir işlenmez ilerlemesini burada göstereceğiz.", "Mostraremos su progreso aquí en cuanto se procese.", "처리되는 대로 여기에 진행 상황을 표시합니다.", "Mostreremo qui i progressi appena verrà elaborato.", "Θα δείξουμε την πρόοδο εδώ μόλις γίνει η επεξεργασία.", "سنعرض تقدّمه هنا فور معالجته.", "处理后会立即在这里显示进度。", "Jakmile se začne zpracovávat, ukážeme zde jeho průběh.", "Мы покажем здесь ход обработки, как только он начнётся."],
    "Withdrawal approved": ["Auszahlung genehmigt", "出金が承認されました", "Retrait approuvé", "Opname goedgekeurd", "Saque aprovado", "Çekim onaylandı", "Retiro aprobado", "출금 승인됨", "Prelievo approvato", "Η ανάληψη εγκρίθηκε", "تمت الموافقة على السحب", "提款已批准", "Výběr schválen", "Вывод одобрен"],
    "Approved. Sending it to the blockchain now.": ["Genehmigt. Wird jetzt an die Blockchain gesendet.", "承認済み。現在ブロックチェーンへ送信しています。", "Approuvé. Envoi sur la blockchain en cours.", "Goedgekeurd. Wordt nu naar de blockchain verstuurd.", "Aprovado. Enviando para a blockchain agora.", "Onaylandı. Şimdi blokzincire gönderiliyor.", "Aprobado. Enviándolo a la blockchain ahora.", "승인되었습니다. 지금 블록체인으로 전송 중입니다.", "Approvato. Invio alla blockchain in corso.", "Εγκρίθηκε. Αποστέλλεται τώρα στο blockchain.", "تمت الموافقة. جارٍ إرساله إلى البلوكشين الآن.", "已批准，正在发送到区块链。", "Schváleno. Právě se odesílá do blockchainu.", "Одобрено. Отправляем в блокчейн."],
    "Approved": ["Genehmigt", "承認済み", "Approuvé", "Goedgekeurd", "Aprovado", "Onaylandı", "Aprobado", "승인됨", "Approvato", "Εγκρίθηκε", "تمت الموافقة", "已批准", "Schváleno", "Одобрен"],
    "Confirming": ["Wird bestätigt", "承認中", "Confirmation", "Bevestigen", "Confirmando", "Onaylanıyor", "Confirmando", "컨펌 중", "In conferma", "Επιβεβαιώνεται", "قيد التأكيد", "确认中", "Potvrzuje se", "Подтверждается"],
    "Awaiting payment": ["Warten auf Zahlung", "支払い待ち", "En attente de paiement", "Wacht op betaling", "Aguardando pagamento", "Ödeme bekleniyor", "Esperando el pago", "결제 대기 중", "In attesa di pagamento", "Αναμονή πληρωμής", "بانتظار الدفع", "等待付款", "Čeká na platbu", "Ожидает оплаты"],
    "Enter amount in {c}": ["Betrag in {c} eingeben", "{c}で金額を入力", "Saisir le montant en {c}", "Bedrag invoeren in {c}", "Inserir valor em {c}", "Tutarı {c} olarak gir", "Introducir el importe en {c}", "{c}(으)로 금액 입력", "Inserisci l’importo in {c}", "Εισαγωγή ποσού σε {c}", "أدخل المبلغ بـ {c}", "以 {c} 输入金额", "Zadat částku v {c}", "Ввести сумму в {c}"],
    "An active bonus is blocking this withdrawal": ["Ein aktiver Bonus blockiert diese Auszahlung", "有効なボーナスがこの出金をブロックしています", "Un bonus actif bloque ce retrait", "Een actieve bonus blokkeert deze opname", "Um bônus ativo está bloqueando este saque", "Aktif bir bonus bu çekimi engelliyor", "Un bono activo está bloqueando este retiro", "활성 보너스 때문에 이 출금이 막혀 있습니다", "Un bonus attivo blocca questo prelievo", "Ένα ενεργό μπόνους μπλοκάρει αυτή την ανάληψη", "مكافأة نشطة تمنع هذا السحب", "有一个进行中的奖金阻止了此次提款", "Tento výběr blokuje aktivní bonus", "Активный бонус блокирует этот вывод"],
    "Cancel it here to withdraw now. The bonus money and any winnings made with it are lost; the rest of your balance stays.": ["Storniere ihn hier, um jetzt auszuzahlen. Das Bonusguthaben und alle damit erzielten Gewinne verfallen; der Rest deines Guthabens bleibt.", "ここでキャンセルするとすぐに出金できます。ボーナス資金とそれで得た勝利金は失われますが、残りの残高はそのままです。", "Annulez-le ici pour retirer maintenant. L'argent bonus et tous les gains obtenus avec sont perdus ; le reste de votre solde reste.", "Annuleer hem hier om nu op te nemen. Het bonusgeld en alle winst die je ermee hebt behaald vervallen; de rest van je saldo blijft.", "Cancele aqui para sacar agora. O dinheiro de bônus e todos os ganhos obtidos com ele são perdidos; o restante do seu saldo permanece.", "Şimdi çekmek için burada iptal et. Bonus parası ve onunla kazanılan tüm kazançlar kaybolur; bakiyenin geri kalanı kalır.", "Cancélalo aquí para retirar ahora. El dinero de bono y las ganancias obtenidas con él se pierden; el resto de tu saldo se mantiene.", "여기서 취소하면 바로 출금할 수 있습니다. 보너스 금액과 그것으로 얻은 당첨금은 사라지고, 나머지 잔액은 그대로 유지됩니다.", "Annullalo qui per prelevare subito. Il denaro bonus e tutte le vincite ottenute con esso vanno persi; il resto del tuo saldo resta.", "Ακύρωσέ το εδώ για να κάνεις ανάληψη τώρα. Τα χρήματα μπόνους και τα κέρδη που έγιναν με αυτά χάνονται· το υπόλοιπο του λογαριασμού σου μένει.", "ألغِها هنا لتسحب الآن. تُفقد أموال المكافأة وأي أرباح تحققت بها، ويبقى باقي رصيدك كما هو.", "在这里取消即可立即提款。奖金及其产生的所有盈利将被清除，你的其余余额不受影响。", "Zruš ho tady a můžeš vybírat hned. Bonusové peníze i všechny výhry z nich propadnou; zbytek tvého zůstatku zůstane.", "Отмените его здесь, чтобы вывести сейчас. Бонусные средства и весь выигрыш с них сгорят; остальной баланс сохранится."],
    "Cancel {name}?": ["{name} stornieren?", "{name}をキャンセルしますか？", "Annuler {name} ?", "{name} annuleren?", "Cancelar {name}?", "{name} iptal edilsin mi?", "¿Cancelar {name}?", "{name}을(를) 취소할까요?", "Annullare {name}?", "Ακύρωση του {name};", "إلغاء {name}؟", "取消 {name}？", "Zrušit {name}?", "Отменить {name}?"],
    "The {amt} bonus, any winnings made with it and its wagering progress are lost. This can't be undone.": ["Der Bonus von {amt}, alle damit erzielten Gewinne und sein Umsatzfortschritt verfallen. Das kann nicht rückgängig gemacht werden.", "{amt}のボーナス、それで得た勝利金、賭け条件の進捗は失われます。元に戻すことはできません。", "Le bonus de {amt}, tous les gains obtenus avec et sa progression de mise sont perdus. C'est irréversible.", "De bonus van {amt}, alle winst die je ermee hebt behaald en de inzetvoortgang vervallen. Dit kan niet ongedaan worden gemaakt.", "O bônus de {amt}, todos os ganhos obtidos com ele e o progresso da aposta são perdidos. Isso não pode ser desfeito.", "{amt} bonus, onunla kazanılan tüm kazançlar ve çevrim ilerlemesi kaybolur. Bu geri alınamaz.", "El bono de {amt}, las ganancias obtenidas con él y su progreso de apuesta se pierden. No se puede deshacer.", "{amt} 보너스, 그것으로 얻은 당첨금, 베팅 진행 상황이 사라집니다. 되돌릴 수 없습니다.", "Il bonus di {amt}, tutte le vincite ottenute con esso e i progressi di puntata vanno persi. Non si può annullare.", "Το μπόνους {amt}, τα κέρδη που έγιναν με αυτό και η πρόοδος στοιχηματισμού του χάνονται. Δεν αναιρείται.", "ستُفقد مكافأة {amt} وأي أرباح تحققت بها وتقدّم الرهان الخاص بها. لا يمكن التراجع عن ذلك.", "{amt} 的奖金、其产生的所有盈利及投注进度将被清除，且无法撤销。", "Bonus {amt}, všechny výhry z něj a postup sázení propadnou. Nelze to vrátit.", "Бонус {amt}, весь выигрыш с него и прогресс отыгрыша сгорят. Это нельзя отменить."],
    "The bonus, any winnings made with it and its wagering progress are lost. This can't be undone.": ["Der Bonus, alle damit erzielten Gewinne und sein Umsatzfortschritt verfallen. Das kann nicht rückgängig gemacht werden.", "ボーナス、それで得た勝利金、賭け条件の進捗は失われます。元に戻すことはできません。", "Le bonus, tous les gains obtenus avec et sa progression de mise sont perdus. C'est irréversible.", "De bonus, alle winst die je ermee hebt behaald en de inzetvoortgang vervallen. Dit kan niet ongedaan worden gemaakt.", "O bônus, todos os ganhos obtidos com ele e o progresso da aposta são perdidos. Isso não pode ser desfeito.", "Bonus, onunla kazanılan tüm kazançlar ve çevrim ilerlemesi kaybolur. Bu geri alınamaz.", "El bono, las ganancias obtenidas con él y su progreso de apuesta se pierden. No se puede deshacer.", "보너스, 그것으로 얻은 당첨금, 베팅 진행 상황이 사라집니다. 되돌릴 수 없습니다.", "Il bonus, tutte le vincite ottenute con esso e i progressi di puntata vanno persi. Non si può annullare.", "Το μπόνους, τα κέρδη που έγιναν με αυτό και η πρόοδος στοιχηματισμού του χάνονται. Δεν αναιρείται.", "ستُفقد المكافأة وأي أرباح تحققت بها وتقدّم الرهان الخاص بها. لا يمكن التراجع عن ذلك.", "奖金、其产生的所有盈利及投注进度将被清除，且无法撤销。", "Bonus, všechny výhry z něj a postup sázení propadnou. Nelze to vrátit.", "Бонус, весь выигрыш с него и прогресс отыгрыша сгорят. Это нельзя отменить."],
    "Keep it": ["Behalten", "キープする", "Le garder", "Behouden", "Manter", "Kalsın", "Conservar", "유지", "Tienilo", "Κράτησέ το", "الإبقاء عليها", "保留", "Ponechat", "Оставить"],
    "Yes, cancel": ["Ja, stornieren", "はい、キャンセル", "Oui, annuler", "Ja, annuleer", "Sim, cancelar", "Evet, iptal et", "Sí, cancelar", "네, 취소", "Sì, annulla", "Ναι, ακύρωση", "نعم، إلغاء", "确定取消", "Ano, zrušit", "Да, отменить"],
    "Cancelling…": ["Wird storniert…", "キャンセル中…", "Annulation…", "Annuleren…", "Cancelando…", "İptal ediliyor…", "Cancelando…", "취소 중…", "Annullamento…", "Ακύρωση…", "جارٍ الإلغاء…", "正在取消…", "Ruším…", "Отмена…"],
    "{name} was cancelled. You can withdraw now.": ["{name} wurde storniert. Du kannst jetzt auszahlen.", "{name}をキャンセルしました。今すぐ出金できます。", "{name} a été annulé. Vous pouvez retirer maintenant.", "{name} is geannuleerd. Je kunt nu opnemen.", "{name} foi cancelado. Você já pode sacar.", "{name} iptal edildi. Şimdi çekim yapabilirsin.", "{name} se canceló. Ya puedes retirar.", "{name}이(가) 취소되었습니다. 이제 출금할 수 있습니다.", "{name} è stato annullato. Ora puoi prelevare.", "Το {name} ακυρώθηκε. Μπορείς να κάνεις ανάληψη τώρα.", "تم إلغاء {name}. يمكنك السحب الآن.", "{name} 已取消，现在可以提款。", "{name} byl zrušen. Teď můžeš vybírat.", "{name} отменён. Теперь можно вывести средства."],
    "Want to finish it instead?": ["Lieber zu Ende spielen?", "代わりに条件を達成しますか？", "Vous préférez le terminer ?", "Liever afmaken?", "Prefere concluí-lo?", "Onun yerine tamamlamak mı istiyorsun?", "¿Prefieres completarlo?", "대신 완료하시겠어요?", "Preferisci completarlo?", "Θέλεις καλύτερα να το ολοκληρώσεις;", "تفضّل إكمالها بدلًا من ذلك؟", "想先完成它？", "Chceš ho raději dokončit?", "Хотите сначала отыграть его?"],
    "An unclaimed bonus offer is blocking this withdrawal": ["Ein nicht eingelöstes Bonusangebot blockiert diese Auszahlung", "未受け取りのボーナスオファーがこの出金をブロックしています", "Une offre de bonus non réclamée bloque ce retrait", "Een niet-geclaimd bonusaanbod blokkeert deze opname", "Uma oferta de bônus não resgatada está bloqueando este saque", "Talep edilmemiş bir bonus teklifi bu çekimi engelliyor", "Una oferta de bono sin reclamar está bloqueando este retiro", "받지 않은 보너스 제안 때문에 이 출금이 막혀 있습니다", "Un'offerta bonus non riscattata blocca questo prelievo", "Μια προσφορά μπόνους που δεν έχεις εξαργυρώσει μπλοκάρει αυτή την ανάληψη", "عرض مكافأة لم تتم المطالبة به يمنع هذا السحب", "有一个未领取的奖金优惠阻止了此次提款", "Tento výběr blokuje nevyzvednutá bonusová nabídka", "Неполученное бонусное предложение блокирует этот вывод"],
    "You have not claimed it, so declining it costs you nothing: your whole balance stays. You can't claim the offer later.": ["Du hast es noch nicht eingelöst, daher kostet dich das Ablehnen nichts: dein gesamtes Guthaben bleibt. Du kannst das Angebot danach nicht mehr einlösen.", "まだ受け取っていないため、辞退しても何も失いません。残高はすべてそのままです。後からこのオファーを受け取ることはできません。", "Vous ne l'avez pas encore réclamée, la refuser ne vous coûte donc rien : tout votre solde reste. Vous ne pourrez plus la réclamer ensuite.", "Je hebt het nog niet geclaimd, dus afwijzen kost je niets: je hele saldo blijft. Je kunt het aanbod daarna niet meer claimen.", "Você ainda não a resgatou, então recusar não custa nada: todo o seu saldo permanece. Depois não será possível resgatar a oferta.", "Henüz talep etmedin, bu yüzden reddetmek sana hiçbir şey kaybettirmez: tüm bakiyen kalır. Teklifi daha sonra talep edemezsin.", "Aún no la has reclamado, así que rechazarla no te cuesta nada: todo tu saldo se mantiene. Después no podrás reclamar la oferta.", "아직 받지 않았으므로 거절해도 잃는 것이 없습니다. 잔액은 모두 그대로 유지됩니다. 나중에 이 제안을 받을 수는 없습니다.", "Non l'hai ancora riscattata, quindi rifiutarla non ti costa nulla: tutto il tuo saldo resta. Dopo non potrai più riscattare l'offerta.", "Δεν την έχεις εξαργυρώσει ακόμη, οπότε η απόρριψη δεν σου κοστίζει τίποτα: όλο το υπόλοιπό σου μένει. Δεν θα μπορείς να την εξαργυρώσεις αργότερα.", "لم تطالب به بعد، لذلك لن يكلفك رفضه شيئًا: يبقى رصيدك كاملًا. لن تتمكن من المطالبة بالعرض لاحقًا.", "你尚未领取，所以拒绝不会让你损失任何东西：你的全部余额保持不变。之后将无法再领取此优惠。", "Nabídka ještě není vyzvednutá, takže její odmítnutí tě nic nestojí: celý tvůj zůstatek zůstane. Později ji už vyzvednout nepůjde.", "Вы ещё не получили его, поэтому отказ ничего не стоит: весь баланс сохранится. Позже получить это предложение будет нельзя."],
    "Not claimed": ["Nicht eingelöst", "未受け取り", "Non réclamé", "Niet geclaimd", "Não resgatado", "Talep edilmedi", "Sin reclamar", "받지 않음", "Non riscattato", "Δεν εξαργυρώθηκε", "لم تتم المطالبة", "未领取", "Nevyzvednuto", "Не получено"],
    "Decline": ["Ablehnen", "辞退", "Refuser", "Afwijzen", "Recusar", "Reddet", "Rechazar", "거절", "Rifiuta", "Απόρριψη", "رفض", "拒绝", "Odmítnout", "Отказаться"],
    "Decline {name}?": ["{name} ablehnen?", "{name}を辞退しますか？", "Refuser {name} ?", "{name} afwijzen?", "Recusar {name}?", "{name} reddedilsin mi?", "¿Rechazar {name}?", "{name}을(를) 거절할까요?", "Rifiutare {name}?", "Απόρριψη του {name};", "رفض {name}؟", "拒绝 {name}？", "Odmítnout {name}?", "Отказаться от {name}?"],
    "You have not claimed this offer, so no money is lost. You can't claim it later.": ["Du hast dieses Angebot nicht eingelöst, es geht also kein Geld verloren. Du kannst es später nicht mehr einlösen.", "このオファーはまだ受け取っていないため、お金は失われません。後から受け取ることはできません。", "Vous n'avez pas réclamé cette offre, aucun argent n'est donc perdu. Vous ne pourrez plus la réclamer ensuite.", "Je hebt dit aanbod niet geclaimd, dus er gaat geen geld verloren. Je kunt het later niet meer claimen.", "Você não resgatou esta oferta, então nenhum dinheiro é perdido. Não será possível resgatá-la depois.", "Bu teklifi talep etmedin, bu yüzden hiç para kaybolmaz. Daha sonra talep edemezsin.", "No has reclamado esta oferta, así que no se pierde dinero. Después no podrás reclamarla.", "이 제안을 받지 않았으므로 잃는 돈은 없습니다. 나중에 받을 수는 없습니다.", "Non hai riscattato questa offerta, quindi non perdi denaro. Dopo non potrai più riscattarla.", "Δεν έχεις εξαργυρώσει αυτή την προσφορά, οπότε δεν χάνονται χρήματα. Δεν θα μπορείς να την εξαργυρώσεις αργότερα.", "لم تطالب بهذا العرض، لذلك لن تخسر أي أموال. لن تتمكن من المطالبة به لاحقًا.", "你尚未领取此优惠，因此不会损失任何资金。之后将无法再领取。", "Tato nabídka není vyzvednutá, takže žádné peníze nepropadnou. Později ji už vyzvednout nepůjde.", "Вы не получали это предложение, поэтому деньги не теряются. Позже получить его будет нельзя."],
    "Yes, decline": ["Ja, ablehnen", "はい、辞退します", "Oui, refuser", "Ja, afwijzen", "Sim, recusar", "Evet, reddet", "Sí, rechazar", "네, 거절", "Sì, rifiuta", "Ναι, απόρριψη", "نعم، رفض", "确定拒绝", "Ano, odmítnout", "Да, отказаться"],
    "Declining…": ["Wird abgelehnt…", "辞退中…", "Refus…", "Afwijzen…", "Recusando…", "Reddediliyor…", "Rechazando…", "거절 중…", "Rifiuto in corso…", "Απόρριψη…", "جارٍ الرفض…", "正在拒绝…", "Odmítám…", "Отказ…"],
    "{name} was declined. You can withdraw now.": ["{name} wurde abgelehnt. Du kannst jetzt auszahlen.", "{name}を辞退しました。今すぐ出金できます。", "{name} a été refusé. Vous pouvez retirer maintenant.", "{name} is afgewezen. Je kunt nu opnemen.", "{name} foi recusado. Você já pode sacar.", "{name} reddedildi. Şimdi çekim yapabilirsin.", "{name} se rechazó. Ya puedes retirar.", "{name}을(를) 거절했습니다. 이제 출금할 수 있습니다.", "{name} è stato rifiutato. Ora puoi prelevare.", "Το {name} απορρίφθηκε. Μπορείς να κάνεις ανάληψη τώρα.", "تم رفض {name}. يمكنك السحب الآن.", "已拒绝 {name}，现在可以提款。", "{name} byl odmítnut. Teď můžeš vybírat.", "Вы отказались от {name}. Теперь можно вывести средства."],
    "Want to claim it instead?": ["Lieber einlösen?", "代わりに受け取りますか？", "Vous préférez la réclamer ?", "Liever claimen?", "Prefere resgatá-la?", "Onun yerine talep etmek mi istiyorsun?", "¿Prefieres reclamarla?", "대신 받으시겠어요?", "Preferisci riscattarla?", "Θέλεις καλύτερα να την εξαργυρώσεις;", "تفضّل المطالبة به بدلًا من ذلك؟", "想先领取它？", "Chceš ji raději vyzvednout?", "Хотите вместо этого получить его?"],
    "Copy round ID": ["Runden-ID kopieren", "ラウンドIDをコピー", "Copier l'ID de la partie", "Ronde-ID kopiëren", "Copiar ID da rodada", "Tur kimliğini kopyala", "Copiar ID de ronda", "라운드 ID 복사", "Copia ID round", "Αντιγραφή ID γύρου", "نسخ معرّف الجولة", "复制回合 ID", "Kopírovat ID kola", "Копировать ID раунда"],
    "Open Reward Center": ["Bonus-Center öffnen", "リワードセンターを開く", "Ouvrir le Centre de récompenses", "Open Beloningscentrum", "Abrir Central de Recompensas", "Ödül Merkezi'ni aç", "Abrir Centro de recompensas", "리워드 센터 열기", "Apri il Centro premi", "Άνοιγμα Κέντρου επιβράβευσης", "فتح مركز المكافآت", "打开奖励中心", "Otevřít Centrum odměn", "Открыть центр наград"],
    "Could not cancel the bonus. Try again or contact support.": ["Der Bonus konnte nicht storniert werden. Versuche es erneut oder wende dich an den Support.", "ボーナスをキャンセルできませんでした。もう一度お試しいただくか、サポートにお問い合わせください。", "Impossible d'annuler le bonus. Réessayez ou contactez le support.", "De bonus kon niet worden geannuleerd. Probeer het opnieuw of neem contact op met support.", "Não foi possível cancelar o bônus. Tente novamente ou fale com o suporte.", "Bonus iptal edilemedi. Tekrar dene veya destekle iletişime geç.", "No se pudo cancelar el bono. Inténtalo de nuevo o contacta con soporte.", "보너스를 취소하지 못했습니다. 다시 시도하거나 고객지원에 문의하세요.", "Impossibile annullare il bonus. Riprova o contatta l'assistenza.", "Δεν ήταν δυνατή η ακύρωση του μπόνους. Δοκίμασε ξανά ή επικοινώνησε με την υποστήριξη.", "تعذّر إلغاء المكافأة. حاول مرة أخرى أو تواصل مع الدعم.", "无法取消奖金。请重试或联系客服。", "Bonus se nepodařilo zrušit. Zkus to znovu nebo kontaktuj podporu.", "Не удалось отменить бонус. Попробуйте ещё раз или обратитесь в поддержку."],
    "Bonus {amt}": ["Bonus {amt}", "ボーナス {amt}", "Bonus {amt}", "Bonus {amt}", "Bônus {amt}", "Bonus {amt}", "Bono {amt}", "보너스 {amt}", "Bonus {amt}", "Μπόνους {amt}", "مكافأة {amt}", "奖金 {amt}", "Bonus {amt}", "Бонус {amt}"],
    "Ends {d}": ["Endet {d}", "{d}終了", "Fin le {d}", "Eindigt {d}", "Termina em {d}", "{d} bitiyor", "Termina el {d}", "{d} 종료", "Termina il {d}", "Λήγει {d}", "ينتهي {d}", "{d} 结束", "Končí {d}", "До {d}"],
    "Bonus": ["Bonus", "ボーナス", "Bonus", "Bonus", "Bônus", "Bonus", "Bono", "보너스", "Bonus", "Μπόνους", "مكافأة", "奖金", "Bonus", "Бонус"],
    "Your last deposit hasn't been wagered {n}x yet": ["Deine letzte Einzahlung wurde noch nicht {n}x umgesetzt", "前回の入金はまだ{n}倍賭けられていません", "Votre dernier dépôt n'a pas encore été misé {n}x", "Je laatste storting is nog niet {n}x ingezet", "Seu último depósito ainda não foi apostado {n}x", "Son yatırımın henüz {n}x çevrilmedi", "Tu último depósito aún no se ha apostado {n}x", "마지막 입금액이 아직 {n}배 베팅되지 않았습니다", "Il tuo ultimo deposito non è ancora stato puntato {n}x", "Η τελευταία σου κατάθεση δεν έχει ακόμη στοιχηματιστεί {n}x", "لم يتم الرهان على آخر إيداع لك {n}x بعد", "你最近一次的存款尚未完成 {n} 倍投注", "Tvůj poslední vklad ještě nebyl prosázen {n}x", "Ваш последний депозит ещё не отыгран {n}x"],
    "You can still request a withdrawal, but this withdrawal will go to manual review by our payments team. That takes longer and it may be declined. Wager the rest first for a fast approval.": ["Du kannst trotzdem eine Auszahlung anfordern, aber sie wird von unserem Zahlungsteam manuell geprüft. Das dauert länger und sie kann abgelehnt werden. Setze zuerst den Rest um, damit sie schnell genehmigt wird.", "出金申請は可能ですが、この出金は決済チームによる手動審査となります。時間がかかり、却下される場合もあります。迅速な承認のため、先に残りを賭けてください。", "Vous pouvez quand même demander un retrait, mais il passera en vérification manuelle par notre équipe paiements. Cela prend plus de temps et il peut être refusé. Misez d'abord le reste pour une validation rapide.", "Je kunt nog steeds een opname aanvragen, maar deze wordt handmatig beoordeeld door ons betalingsteam. Dat duurt langer en kan worden geweigerd. Zet eerst de rest in voor een snelle goedkeuring.", "Você ainda pode solicitar um saque, mas ele passará por revisão manual da nossa equipe de pagamentos. Isso demora mais e pode ser recusado. Aposte o restante primeiro para uma aprovação rápida.", "Yine de çekim talep edebilirsin, ancak bu çekim ödeme ekibimiz tarafından manuel incelemeye alınır. Bu daha uzun sürer ve reddedilebilir. Hızlı onay için önce kalanını çevir.", "Aún puedes solicitar un retiro, pero pasará a revisión manual por nuestro equipo de pagos. Eso tarda más y puede ser rechazado. Apuesta primero el resto para una aprobación rápida.", "출금 신청은 가능하지만, 이 출금은 결제팀의 수동 검토를 거치게 됩니다. 시간이 더 걸리고 거절될 수도 있습니다. 빠른 승인을 원하시면 남은 금액을 먼저 베팅하세요.", "Puoi comunque richiedere un prelievo, ma verrà sottoposto a revisione manuale dal nostro team pagamenti. Richiede più tempo e può essere rifiutato. Punta prima il resto per un'approvazione rapida.", "Μπορείς ακόμα να ζητήσεις ανάληψη, αλλά θα περάσει από χειροκίνητο έλεγχο από την ομάδα πληρωμών μας. Αυτό διαρκεί περισσότερο και μπορεί να απορριφθεί. Στοιχημάτισε πρώτα το υπόλοιπο για γρήγορη έγκριση.", "لا يزال بإمكانك طلب سحب، لكنه سيخضع لمراجعة يدوية من فريق المدفوعات لدينا. يستغرق ذلك وقتًا أطول وقد يُرفض. راهن على المتبقي أولًا للحصول على موافقة سريعة.", "你仍可申请提款，但此次提款将由我们的支付团队人工审核。审核需要更长时间，且可能被拒绝。请先完成剩余投注，以便快速获批。", "Výběr si stále můžeš vyžádat, ale projde ručním ověřením naším platebním týmem. Trvá to déle a může být zamítnut. Pro rychlé schválení nejdřív prosázej zbytek.", "Вы всё равно можете запросить вывод, но он пройдёт ручную проверку нашей платёжной командой. Это дольше, и вывод может быть отклонён. Для быстрого одобрения сначала отыграйте остаток."],
    "Wagered {a} / {b}": ["Umgesetzt {a} / {b}", "賭け済み {a} / {b}", "Misé {a} / {b}", "Ingezet {a} / {b}", "Apostado {a} / {b}", "Çevrilen {a} / {b}", "Apostado {a} / {b}", "베팅액 {a} / {b}", "Puntato {a} / {b}", "Στοιχηματίστηκε {a} / {b}", "تم الرهان {a} / {b}", "已投注 {a} / {b}", "Prosázeno {a} / {b}", "Отыграно {a} / {b}"],
    "{x} to go": ["noch {x}", "残り {x}", "encore {x}", "nog {x}", "faltam {x}", "{x} kaldı", "faltan {x}", "{x} 남음", "mancano {x}", "απομένουν {x}", "متبقٍ {x}", "还差 {x}", "zbývá {x}", "осталось {x}"]
  };
  var PT = { lang: null, map: null, busy: null }, MISS = {};
  function LC() {
    var c = String(document.documentElement.lang || lang() || "en").slice(0, 2).toLowerCase();
    return LOC.indexOf(c) > -1 ? c : "en";
  }
  function flatKeys(o, p, out) {
    Object.keys(o || {}).forEach(function (k) {
      var v = o[k], key = p ? p + "." + k : k;
      if (v && typeof v === "object") flatKeys(v, key, out); else if (typeof v === "string") out[key] = v;
    });
    return out;
  }
  function loadPT(l) {
    if (PT.lang === l || PT.busy === l) return;
    PT.busy = l;
    fetch(CFG.api + "/translations/" + l, { credentials: "include", headers: { "Accept": "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (PT.busy !== l) return; PT.busy = null; PT.lang = l; PT.map = j ? flatKeys(j, "", {}) : {}; rr(); })
      .catch(function () { if (PT.busy !== l) return; PT.busy = null; PT.lang = l; PT.map = {}; });
  }
  function fill(s, vars, raw) {
    if (vars) Object.keys(vars).forEach(function (n) {
      var v = vars[n] == null ? "" : String(vars[n]);
      s = s.split("{" + n + "}").join(raw ? v : v);
    });
    return s;
  }
  function T(s, vars) {
    var l = LC(), out = s;
    if (l !== "en") {
      loadPT(l);
      var k = PK[s], p = k && PT.lang === l && PT.map ? PT.map[k] : null;
      var row = TX[s], col = row && row[LOC.indexOf(l)];
      if (p) out = p;
      else if (col) out = col;
      else MISS[s] = 1;
    }
    return fill(out, vars);
  }
  function TH(s, vars) { return fill(esc(T(s)), vars, true); }
  /* ---------- App store bridge (keeps the native header in sync) ---------- */
  var store = null;
  function getStore() {
    if (store) return store;
    try {
      var els = [document.getElementById("root"), document.getElementById("app")].concat([].slice.call(document.body.children));
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el) continue;
        var key = Object.keys(el).filter(function (k) { return k.indexOf("__reactContainer") === 0; })[0];
        if (!key) continue;
        var stack = [el[key]], n = 0;
        while (stack.length && n < 10000) {
          var f = stack.pop(); n++;
          if (!f) continue;
          var p = f.memoizedProps;
          if (p && p.store && typeof p.store.getState === "function" && typeof p.store.dispatch === "function") { store = p.store; return store; }
          if (f.child) stack.push(f.child);
          if (f.sibling) stack.push(f.sibling);
        }
      }
    } catch (e) { /* ignore */ }
    return null;
  }
  function S() { var s = getStore(); return s ? s.getState() : null; }
  function dispatch(a) { var s = getStore(); if (s) { try { s.dispatch(a); return true; } catch (e) { /* ignore */ } } return false; }

  /* ---------- Data ---------- */
  var D = { bal: null, balAt: 0, defs: {}, methods: null, tokens: null };

  var balBusy = 0; /* balances requests in flight (v0.59) */
  function loadBalances(force) {
    if (!force && D.bal && Date.now() - D.balAt < 10000) return Promise.resolve(D.bal);
    balBusy++;
    var done = function () { balBusy = Math.max(0, balBusy - 1); };
    var req = api("POST", "/user/account-balances-and-bonuses", {});
    req.then(done, done);
    return req.then(function (j) {
      D.bal = j; D.balAt = Date.now(); D.defs = {};
      (j.currencyDefinitionList || []).forEach(function (c) { D.defs[c.code] = c; });
      if (VISIT && VISIT.openWait) openSend(VISIT);
      return j;
    });
  }
  function loadMethods() {
    if (D.methods) return Promise.resolve(D.methods);
    return api("GET", "/payments/methods").then(function (j) { D.methods = j || {}; return D.methods; });
  }
  function user() {
    var s = S();
    return (s && s.user && s.user.user) || D.user || null;
  }
  function loadUser() {
    return api("GET", "/user/details").then(function (j) { D.user = j; return j; });
  }
  function screenName(u) {
    u = u || user();
    return (u && u.attributes && u.attributes.screenName) || (u && u.email ? String(u.email).split("@")[0] : "Player");
  }
  function hiddenCur(code) {
    var c = String(code || "").toUpperCase();
    return (CFG.hideCurrencies || []).some(function (x) { return String(x).toUpperCase() === c; });
  }
  /* v0.93: the first currency the site lets the player use (the header falls back to it too) */
  function firstUsable() {
    var s = S(), list = (s && s.user && s.user.user && s.user.user.currencies) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].code && !hiddenCur(list[i].code)) return list[i].code;
    return "USDT";
  }
  function activeCode() {
    var s = S();
    var c = (s && s.user && s.user.activeCurrency) || lsGet("lastSelectedCurrency") || "USDT";
    if (hiddenCur(c)) {
      /* v0.93: stuck on a hidden currency (picked before v0.93): move the site back to a real one */
      c = firstUsable();
      lsSet("lastSelectedCurrency", c);
      if (s && s.user && s.user.activeCurrency && hiddenCur(s.user.activeCurrency)) dispatch({ type: "@user/activeCurrency", activeCurrency: c });
    }
    return c;
  }
  function setActive(code) {
    if (hiddenCur(code)) return false;
    lsSet("lastSelectedCurrency", code);
    return dispatch({ type: "@user/activeCurrency", activeCurrency: code });
  }
  function unreadCount() {
    var s = S();
    if (s && s.message && typeof s.message.unread === "number") return s.message.unread;
    return (D.bal && D.bal.messages && D.bal.messages.unreadMessages) || 0;
  }
  function rewardsCount() {
    var s = S();
    var r = (s && s.rewards && s.rewards.rewards) || [];
    return r.filter(function (x) { return x && x.status === "NEW" && !x.removed; }).length;
  }

  /* v0.68: the fiat as the platform picks it (CR 75778): the player's preferredFiatExchangeCurrency, else the site's
     defaultFiatExchangeCurrency, among the currencies the platform has prices for; else the configured one */
  var FIAT0 = null, FIAT_OK = ["EUR", "USD"]; /* RW: EUR or USD only */
  function fiatList() {
    var o = [];
    Object.keys(D.defs || {}).forEach(function (k) {
      var p = D.defs[k] && D.defs[k].cryptoPrices;
      if (p) Object.keys(p).forEach(function (f) { if (o.indexOf(f) < 0 && FIAT_OK.indexOf(f) > -1) o.push(f); });
    });
    return o;
  }
  function pickFiat() {
    if (!FIAT0) FIAT0 = CFG.fiat;
    var l = fiatList(), u = user(), a = (u && u.attributes) || {}, p = a.preferredFiatExchangeCurrency, s = S();
    var d = s && s.settings && s.settings.settings && s.settings.settings.defaultFiatExchangeCurrency;
    if (p && l.indexOf(p) > -1) return p;
    if (d && (!l.length || l.indexOf(d) > -1)) return d;
    return l.indexOf(FIAT0) > -1 || !l.length ? FIAT0 : l[0];
  }
  function fiatSymOf(c) {
    try {
      var x = new Intl.NumberFormat("en", { style: "currency", currency: c, currencyDisplay: "narrowSymbol" }).formatToParts(0).filter(function (p) { return p.type === "currency"; })[0];
      return x ? x.value : c;
    } catch (e) { return c; }
  }
  function fiatName(c) {
    try { return new Intl.DisplayNames([curLang()], { type: "currency" }).of(c) || c; } catch (e) { return c; }
  }
  function rate(code) {
    CFG.fiat = pickFiat();
    var d = D.defs[code];
    if (!d) return null;
    if (code === CFG.fiat) return 1;
    var p = d.cryptoPrices && d.cryptoPrices[CFG.fiat];
    return p && p.rate ? p.rate : null;
  }
  function toFiat(code, amt) { var r = rate(code); return r == null ? null : amt * r; }
  /* Cancel withdrawal: the row whose cancel call is running (v0.62; one tap since v0.64) */
  var WCANCEL = { busy: null };
  /* "≈ €53.60" for an amount typed in a coin, or nothing (v0.62) */
  function amtFx(code, amt) { var f = amt > 0 ? toFiat(code, amt) : null; return f == null ? "" : "≈ " + fmtFiat(f); }

  function wallets() {
    var list = (D.bal && D.bal.accountBalanceList) || [];
    return list.filter(function (a) { return a.role === "MAIN" && a.balance && !hiddenCur(a.balance.currencyCode); }).map(function (a) {
      var c = a.balance.currencyCode, d = D.defs[c] || {};
      var amt = +a.balance.amount || 0;
      return {
        code: c,
        name: d.name || c,
        digits: a.balance.fractionalDigits != null ? a.balance.fractionalDigits : (d.fractionalDigits || 8),
        amount: amt,
        bonus: a.reservedBonus ? (+a.reservedBonus.amount || 0) : 0,
        fiat: toFiat(c, amt),
        crypto: d.cryptoCurrency !== false
      };
    }).filter(function (w) { return w.crypto || w.amount > 0; });
  }
  function funded() { return wallets().filter(function (w) { return w.amount > 0; }).sort(function (a, b) { return (b.fiat || 0) - (a.fiat || 0); }); }
  function empty() {
    return wallets().filter(function (w) { return !(w.amount > 0); }).sort(function (a, b) { return orderIdx(a.code) - orderIdx(b.code); });
  }
  function orderIdx(c) { var i = CFG.coinOrder.indexOf(c); return i < 0 ? 99 : i; }
  function wallet(code) { return wallets().filter(function (w) { return w.code === code; })[0] || null; }
  function totalFiat() { return wallets().reduce(function (s, w) { return s + (w.fiat || 0); }, 0); }
  function coinName(code) { var d = D.defs[code]; return (d && d.name) || code; }
  function digitsOf(code) { var d = D.defs[code]; return d && d.fractionalDigits != null ? d.fractionalDigits : 8; }

  /* ---------- Formatting ---------- */
  function fmtFiat(v) {
    if (v == null || isNaN(v)) return "";
    if (v > 0 && v < 0.01) return "<" + fmtFiat(0.01);
    try { return new Intl.NumberFormat("en", { style: "currency", currency: CFG.fiat }).format(v); }
    catch (e) { return v.toFixed(2) + " " + CFG.fiat; }
  }
  /* the fiat sign on its own ("€" for EUR), else the code */
  function fiatSym() {
    try {
      var c = new Intl.NumberFormat("en", { style: "currency", currency: CFG.fiat }).formatToParts(0).filter(function (x) { return x.type === "currency"; })[0];
      return c ? c.value : CFG.fiat;
    } catch (e) { return CFG.fiat; }
  }
  function fmtAmt(amount, digits) {
    var d = Math.min(digits == null ? 8 : digits, 8);
    var s = Math.abs(+amount || 0).toFixed(d);
    if (s.indexOf(".") > -1) {
      s = s.replace(/0+$/, "");
      var dec = s.split(".")[1] || "";
      if (dec.length < 2) s = s.split(".")[0] + "." + (dec + "00").slice(0, 2);
    }
    var parts = s.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (amount < 0 ? "-" : "") + parts.join(".");
  }
  function relTime(ts) {
    var d = (Date.now() - ts) / 1000;
    if (d < 60) return T("just now");
    if (d < 3600) return T("{n}m ago", { n: Math.floor(d / 60) });
    if (d < 86400) return T("{n}h ago", { n: Math.floor(d / 3600) });
    if (d < 86400 * 7) return T("{n}d ago", { n: Math.floor(d / 86400) });
    return new Date(ts).toLocaleDateString(LC(), { day: "numeric", month: "short" });
  }
  function dayLabel(ts) {
    var d = new Date(ts), t = new Date();
    var a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var b = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    var diff = Math.round((b - a) / 86400000);
    if (diff === 0) return T("Today");
    if (diff === 1) return T("Yesterday");
    return d.toLocaleDateString(LC(), { weekday: "short", day: "numeric", month: "short", year: d.getFullYear() === t.getFullYear() ? undefined : "numeric" });
  }
  function clock(ts) { return new Date(ts).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
  function pretty(s) { s = String(s || "").replace(/_/g, " ").toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- Icons ---------- */
  function svg(p, sw) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var I = {
    bolt: svg('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    back: svg('<path d="m15 18-6-6 6-6"/>'),
    chev: svg('<path d="m9 18 6-6-6-6"/>'),
    down: svg('<path d="M12 4v12M6 10l6 6 6-6M5 20h14"/>'),
    up: svg('<path d="M12 20V8M6 14l6-6 6 6M5 4h14"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    wallet: svg('<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Z"/><circle cx="16" cy="14.5" r="1.2" fill="currentColor"/>'),
    list: svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    bellF: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5c0 3.7-.9 6.1-1.9 7.4A1 1 0 0 0 4.4 18h15.2a1 1 0 0 0 .8-1.6c-1-1.3-1.9-3.7-1.9-7.4A6.5 6.5 0 0 0 12 2.5Z"/><path d="M9.2 19.5h5.6a2.9 2.9 0 0 1-5.6 0Z"/></svg>',
    giftF: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 8.6C3 7.7 3.7 7 4.6 7H11v4H3Zm10-1.6h6.4c.9 0 1.6.7 1.6 1.6V11h-8ZM4 12.5h7V21H6a2 2 0 0 1-2-2Zm9 0h7V19a2 2 0 0 1-2 2h-5Z"/><rect x="11" y="7" width="2" height="14" fill="#1FE48D"/><path fill="none" stroke="#1FE48D" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M12 6.6C11 4.2 9.6 3 8.4 3 7.3 3 6.6 3.7 6.6 4.6c0 1.6 2.4 2 5.4 2Zm0 0c1-2.4 2.4-3.6 3.6-3.6 1.1 0 1.8.7 1.8 1.6 0 1.6-2.4 2-5.4 2Z"/></svg>',
    gift: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>'),
    logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    chat: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>'),
    copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
    qr: svg('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 19.5V20M19.5 14H20"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>', 2.6),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    chevD: svg('<path d="m6 9 6 6 6-6"/>'),
    pencil: svg('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>'),
    sliders: svg('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
    monitor: svg('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    warn: svg('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01"/>'),
    dice: svg('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
    ball: svg('<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10Z"/>'),
    coins: svg('<circle cx="9" cy="9" r="6"/><path d="M18.1 10.4A6 6 0 1 1 10.4 18"/>'),
    card: svg('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'),
    ticket: svg('<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z"/>'),
    refresh: svg('<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>')
  };
  function coin(code, size) {
    return '<i class="currency-icon currency-icon-' + esc(String(code).toLowerCase()) + ' bpa-ci" style="width:' + (size || 28) + "px;height:" + (size || 28) + 'px"></i>';
  }
  function avatar(name, size) {
    var ch = (String(name || "?").trim().charAt(0) || "?").toUpperCase();
    return '<span class="bpa-av" style="width:' + size + "px;height:" + size + "px;font-size:" + Math.round(size * 0.42) + 'px">' + esc(ch) + "</span>";
  }

  /* ---------- Styles ---------- */
  var CSS = [
    ":root{--bpa-acc:#1FE48D;--bpa-acc-d:#1CD17C;--bpa-acc2:#7BF2BD;--bpa-on-acc:#052012;--bpa-blue:#00D1FF;--bpa-ink:#FFFFFF;--bpa-slate:#7E92A6;--bpa-slate-d:#9FB1C3;--bpa-bg:#0A1622;--bpa-card:#0E1E2D;--bpa-raise:#122638;--bpa-tile:#15283B;--bpa-line:#1B2E42;--bpa-bad:#FF5C61;--bpa-warn:#FFB547;--bpa-fr:'Aeonik-Regular',Inter,system-ui,sans-serif;--bpa-fb:'Aeonik-Bold','Aeonik-Regular',Inter,system-ui,sans-serif;--bpa-fk:'Aeonik-Black','Aeonik-Bold',Inter,system-ui,sans-serif}",
    /* header facelift: balance + deposit read as one control */
    "html.bpa-on .loggedinContainer .currency-selector-container{margin-right:0!important;padding:0!important;width:auto!important}",
    "html.bpa-on .loggedinContainer #currency-selector-button{margin:0!important}",
    /* header profile icon: dark disc, soft ring, filled person (replaces the platform's account_circle glyph); unread count as a green badge bottom-right */
    "html.bpa-on .loggedinContainer .account-button,html.bpa-on .loggedinContainer .mobile-account-button{position:relative;width:38px!important;height:38px!important;display:inline-flex!important;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle at 50% 35%,#16293B 0%,#0B1926 70%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.10),0 2px 10px rgba(0,0,0,.35);cursor:pointer;transition:box-shadow .15s,background .15s}",
    "html.bpa-on .loggedinContainer .account-button:hover,html.bpa-on .loggedinContainer .mobile-account-button:hover{background:radial-gradient(circle at 50% 35%,#1B3247 0%,#0F2131 70%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18),0 2px 12px rgba(0,0,0,.4)}",
    "html.bpa-on .loggedinContainer .account-button>.material-icons,html.bpa-on .loggedinContainer .mobile-account-button>.material-icons{font-size:0!important;width:22px;height:22px;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22%23E8EEF4%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227.6%22%20r%3D%224.4%22%2F%3E%3Cpath%20d%3D%22M3.6%2020.2c0-4.3%203.8-7.3%208.4-7.3s8.4%203%208.4%207.3c0%20.7-.6%201.3-1.3%201.3H4.9c-.7%200-1.3-.6-1.3-1.3Z%22%2F%3E%3C%2Fsvg%3E\") center/22px 22px no-repeat}",
    "html.bpa-on .loggedinContainer .account-button .unread-notifications,html.bpa-on .loggedinContainer .mobile-account-button .unread-notifications{position:absolute!important;top:auto!important;left:auto!important;right:-3px!important;bottom:-3px!important;min-width:17px!important;height:17px!important;padding:0 4px!important;box-sizing:border-box!important;border-radius:9px!important;background:var(--bpa-acc)!important;color:var(--bpa-on-acc)!important;border:2px solid #0B1926!important;font:700 10px/1 Arial,Helvetica,sans-serif!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-variant-numeric:tabular-nums}",
    "html.bpa-on .loggedinContainer #currency-selector-button{background:#102434!important;border:1px solid #1B2E42!important;border-right:0!important;border-radius:10px 0 0 10px!important;height:36px!important;padding:0 10px 0 12px!important;display:flex!important;align-items:center!important;gap:6px!important;cursor:pointer;transition:background .15s}",
    "html.bpa-on .loggedinContainer #currency-selector-button:hover{background:#15283B!important}",
    "html.bpa-on .loggedinContainer #currency-selector-button .balance{font-family:var(--bpa-fb)!important;font-size:14px!important;color:#fff!important}",
    "html.bpa-on .loggedinContainer #currency-selector-button .arrow-icon{opacity:.6;transition:transform .2s}",
    "html.bpa-on.bpa-open-balance .loggedinContainer #currency-selector-button .arrow-icon{transform:rotate(180deg)}",
    "html.bpa-on .loggedinContainer .top-deposit{border-radius:0 10px 10px 0!important;height:36px!important;margin-left:0!important;padding:0 16px!important;box-shadow:none!important}",
    /* phone header wallet button: green rounded square, dark outline wallet (replaces the platform glyph) */
    "html.bpa-on .loggedinContainer .mobile-top-deposit{width:34px!important;height:34px!important;margin:0 6px 0 8px!important;padding:0!important;display:inline-flex!important;align-items:center;justify-content:center;flex:none;box-sizing:border-box;border-radius:9px;background:var(--bpa-acc);transition:filter .15s}",
    "html.bpa-on .loggedinContainer .mobile-top-deposit:hover,html.bpa-on .loggedinContainer .mobile-top-deposit:active{filter:brightness(1.08)}",
    "html.bpa-on .loggedinContainer .mobile-top-deposit>.material-icons{font-size:0!important;width:20px;height:20px;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23052012%22%20stroke-width%3D%222%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%223.5%22%20y%3D%225.5%22%20width%3D%2217%22%20height%3D%2213.5%22%20rx%3D%222.5%22%2F%3E%3Cpath%20d%3D%22M20.5%2010h-4a2.25%202.25%200%200%200%200%204.5h4%22%2F%3E%3C%2Fsvg%3E\") center/20px 20px no-repeat}",
    "html.bpa-on .loggedinContainer .mobile-top-deposit .top-deposit-text{display:none!important}",
    "html.bpa-on .loggedinContainer:has(.mobile-top-deposit) #currency-selector-button{border-radius:10px!important;border-right:1px solid #1B2E42!important}",
    "html.bpa-on #currencyDropdown{display:none!important}",
    "html.bpa-lock,html.bpa-lock body{overflow:hidden!important}",
    /* root + overlay */
    ".bpa-root{position:fixed;inset:0;z-index:100050;pointer-events:none;font-family:var(--bpa-fr);color:var(--bpa-ink);-webkit-font-smoothing:antialiased}",
    ".bpa-root *{box-sizing:border-box}",
    ":where(.bpa-root) button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}",
    ":where(.bpa-root) input{font:inherit;color:inherit}",
    ":where(.bpa-root) svg{width:18px;height:18px;flex:none;display:block}",
    ".bpa-ov{position:absolute;inset:0;background:rgba(3,10,16,.62);opacity:0;transition:opacity .22s;pointer-events:none}",
    ".bpa-root.open .bpa-ov{opacity:1;pointer-events:auto}",
    ".bpa-root.L-pop .bpa-ov{background:transparent;pointer-events:none!important}",
    /* panel layouts */
    ".bpa-panel{position:absolute;background:var(--bpa-bg);border:1px solid var(--bpa-line);display:flex;flex-direction:column;pointer-events:auto;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.55)}",
    ".bpa-root.L-sheet .bpa-panel{left:0;right:0;bottom:0;max-height:92dvh;border-radius:20px 20px 0 0;border-bottom:0;transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.9,.25,1)}",
    ".bpa-root.L-sheet.full .bpa-panel{height:96dvh;max-height:96dvh}",
    ".bpa-root.L-sheet.open .bpa-panel{transform:translateY(0)}",
    ".bpa-root.L-pop .bpa-panel{width:380px;max-height:calc(100dvh - 90px);border-radius:16px;opacity:0;transform:translateY(-6px) scale(.98);transform-origin:top right;transition:opacity .16s,transform .18s}",
    ".bpa-root.L-pop.open .bpa-panel{opacity:1;transform:none}",
    ".bpa-root.L-modal .bpa-panel{left:50%;top:50%;width:460px;max-height:calc(100dvh - 48px);border-radius:20px;opacity:0;transform:translate(-50%,-48%) scale(.98);transition:opacity .2s,transform .22s}",
    ".bpa-root.L-modal.open .bpa-panel{opacity:1;transform:translate(-50%,-50%)}",
    ".bpa-root.L-drawer .bpa-panel{top:0;right:0;bottom:0;width:540px;max-width:100vw;border-radius:20px 0 0 20px;border-right:0;transform:translateX(100%);transition:transform .3s cubic-bezier(.2,.9,.25,1)}",
    ".bpa-root.L-drawer.open .bpa-panel{transform:translateX(0)}",
    /* a closed panel only fades out, so without this the invisible pop-up (top right) or modal (centre) kept catching
       clicks on the page underneath, e.g. the Reward Center tabs after closing the account menu; hidden after the fade */
    ".bpa-root:not(.open) .bpa-panel{pointer-events:none!important;visibility:hidden;transition:opacity .2s,transform .32s cubic-bezier(.2,.9,.25,1),visibility 0s linear .34s}",
    ".bpa-grab{height:22px;display:none;align-items:center;justify-content:center;flex:none;touch-action:none;cursor:grab}",
    ".bpa-grab:before{content:'';width:40px;height:4px;border-radius:4px;background:#2A4058}",
    ".bpa-root.L-sheet .bpa-grab{display:flex}",
    /* head */
    ".bpa-head{display:flex;align-items:center;gap:8px;padding:14px 16px 10px;flex:none;touch-action:none}",
    ".bpa-root.L-sheet .bpa-head{padding-top:2px}",
    ".bpa-title{flex:1;font-family:var(--bpa-fk);font-size:18px;letter-spacing:.2px;text-transform:uppercase}",
    ".bpa-ib{width:34px;height:34px;border-radius:10px;display:flex!important;align-items:center;justify-content:center;background:var(--bpa-raise);color:var(--bpa-slate-d);transition:background .15s,color .15s}",
    ".bpa-ib:hover{background:var(--bpa-tile);color:#fff}",
    ".bpa-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:4px 16px 16px;-webkit-overflow-scrolling:touch}",
    ".bpa-body::-webkit-scrollbar{width:6px}.bpa-body::-webkit-scrollbar-thumb{background:#1F3449;border-radius:6px}",
    ".bpa-foot{flex:none;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--bpa-line);background:var(--bpa-bg);display:flex;gap:10px}",
    /* tabs */
    ".bpa-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 16px 12px;flex:none}",
    ".bpa-tabs::-webkit-scrollbar{display:none}",
    ".bpa-tab{position:relative;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:9px 4px;border-radius:12px;background:var(--bpa-card);border:1px solid var(--bpa-line);color:var(--bpa-slate-d);font-family:var(--bpa-fb);font-size:12px;white-space:nowrap;text-align:center!important;transition:all .15s}",
    ".bpa-tab .bpa-dot{position:absolute;top:5px;right:8px;min-width:16px;height:16px;font-size:10px}",
    ".bpa-tab svg{width:16px;height:16px}",
    ".bpa-tab.on{background:var(--bpa-raise);border-color:#2C465F;color:#fff}",
    ".bpa-tab.on svg{color:#fff}",
    ".bpa-dot{min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:var(--bpa-acc);color:var(--bpa-on-acc);font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:11px;line-height:1;font-variant-numeric:tabular-nums;display:inline-flex;align-items:center;justify-content:center}",
    ".bpa-dot.red{background:var(--bpa-acc);color:var(--bpa-on-acc)}",
    /* buttons */
    ".bpa-btn{display:flex!important;align-items:center;justify-content:center;gap:8px;height:46px;padding:0 16px;border-radius:12px;font-family:var(--bpa-fb);font-size:14px;letter-spacing:.3px;text-transform:uppercase;flex:1;transition:filter .15s,background .15s,transform .08s}",
    ".bpa-btn:active{transform:scale(.98)}",
    ".bpa-pri{background:var(--bpa-acc)!important;color:var(--bpa-on-acc)!important}",
    ".bpa-pri:hover{filter:brightness(1.06)}",
    ".bpa-sec{background:var(--bpa-raise)!important;border:1px solid var(--bpa-line)!important;color:#fff!important}",
    ".bpa-sec:hover{background:var(--bpa-tile)!important}",
    ".bpa-btn.sm{height:36px;font-size:12px;border-radius:10px;flex:none;padding:0 12px}",
    ".bpa-btn.done{background:rgba(31,228,141,.16)!important;color:var(--bpa-acc)!important}",
    ".bpa-link{color:#fff;font-family:var(--bpa-fb);font-size:13px}",
    ".bpa-link:hover{text-decoration:underline}",
    /* identity + cards */
    ".bpa-av{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:#1B3247;color:#fff;font-family:var(--bpa-fk);flex:none}",
    ".bpa-id{display:flex;align-items:center;gap:14px;padding:4px 2px 16px}",
    ".bpa-id-n{font-family:var(--bpa-fk);font-size:20px;line-height:1.1;word-break:break-word}",
    ".bpa-chip{display:inline-flex!important;align-items:center;gap:6px;margin-top:6px;padding:4px 9px;border-radius:8px;background:var(--bpa-raise);color:var(--bpa-slate-d);font-size:12px;font-family:var(--bpa-fb)}",
    ".bpa-chip svg{width:13px;height:13px}",
    ".bpa-chip:hover{color:#fff}",
    ".bpa-card{background:var(--bpa-card);border:1px solid var(--bpa-line);border-radius:16px;padding:14px}",
    ".bpa-sec-t{display:flex;align-items:center;gap:8px;font-family:var(--bpa-fb);font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--bpa-slate);margin:18px 2px 10px}",
    ".bpa-sec-t svg{width:15px;height:15px}",
    ".bpa-wcard{width:100%;display:flex!important;align-items:center;gap:12px;background:var(--bpa-card);border:1px solid var(--bpa-line);border-radius:16px;padding:12px 14px;transition:border-color .15s}",
    ".bpa-wcard:hover{border-color:#2A4560}",
    ".bpa-lbl{font-size:11px;letter-spacing:.8px;text-transform:uppercase;color:var(--bpa-slate)}",
    ".bpa-wamt{font-family:var(--bpa-fb);font-size:17px;margin-top:2px}",
    ".bpa-sub{font-size:12px;color:var(--bpa-slate-d);margin-top:1px}",
    ".bpa-switch{margin-left:auto;display:flex;align-items:center;gap:2px;color:#fff;font-family:var(--bpa-fb);font-size:12px;text-transform:uppercase;letter-spacing:.4px}",
    ".bpa-switch svg{width:15px;height:15px}",
    ".bpa-row2{display:flex;gap:10px;margin-top:12px}",
    ".bpa-rc{position:relative;width:100%;display:flex!important;align-items:center;gap:12px;margin-top:12px;padding:14px;border-radius:16px;background:var(--bpa-card);border:1px solid var(--bpa-line);overflow:hidden;transition:border-color .15s}",
    ".bpa-rc:hover{border-color:#2C465F}",
    ".bpa-rc-i{width:42px;height:42px;border-radius:12px;background:var(--bpa-raise);color:#fff;display:flex;align-items:center;justify-content:center;flex:none}",
    ".bpa-rc-i svg{width:22px;height:22px}",
    ".bpa-rc-t{display:inline-block;font-family:var(--bpa-fk);font-size:16px;text-transform:uppercase;letter-spacing:.3px;background:linear-gradient(180deg,#00D1FF 0%,#0D9EF0 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#00D1FF}",
    /* list */
    ".bpa-list{margin-top:14px;background:var(--bpa-card);border:1px solid var(--bpa-line);border-radius:16px;overflow:hidden}",
    ".bpa-li{width:100%;display:flex!important;align-items:center;gap:12px;padding:13px 14px;border-top:1px solid var(--bpa-line);font-family:var(--bpa-fb);font-size:15px;transition:background .12s}",
    ".bpa-li:first-child{border-top:0}",
    ".bpa-li:hover{background:var(--bpa-raise)}",
    ".bpa-li .ic{width:32px;height:32px;border-radius:10px;background:var(--bpa-raise);display:flex;align-items:center;justify-content:center;color:var(--bpa-slate-d)}",
    ".bpa-li .ic svg{width:17px;height:17px}",
    ".bpa-li .ch{margin-left:auto;color:var(--bpa-slate);display:flex;align-items:center;gap:8px}",
    ".bpa-li.danger{color:#FF8A8D}",
    ".bpa-li.danger .ic{color:#FF8A8D;background:rgba(255,92,97,.1)}",
    /* coin rows + tiles (language picker style) */
    ".bpa-crow{width:100%;display:flex!important;align-items:center;gap:12px;padding:12px;border-radius:14px;background:var(--bpa-card);border:1px solid var(--bpa-line);margin-bottom:8px;transition:border-color .15s,background .15s}",
    ".bpa-crow:hover{background:var(--bpa-raise)}",
    ".bpa-crow.on{border-color:#3A5670;background:var(--bpa-raise)}",
    ".bpa-cn{flex:1;min-width:0}",
    ".bpa-cn b{display:block;font-family:var(--bpa-fb);font-weight:normal;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".bpa-cn small{display:block;font-size:11px;letter-spacing:.3px;color:var(--bpa-slate)}",
    ".bpa-cv{text-align:right}",
    ".bpa-cv b{display:block;font-family:var(--bpa-fb);font-weight:normal;font-size:15px;font-variant-numeric:tabular-nums}",
    ".bpa-cv small{display:block;font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-ck{width:20px;height:20px;border-radius:50%;background:#E8EEF4;color:#0A1622;display:flex;align-items:center;justify-content:center;flex:none}",
    ".bpa-ck svg{width:12px;height:12px}",
    ".bpa-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
    ".bpa-tile{display:flex!important;align-items:center;gap:10px;padding:10px;border-radius:12px;background:var(--bpa-card);border:1px solid var(--bpa-line);min-width:0;transition:border-color .15s,background .15s}",
    ".bpa-tile:hover{background:var(--bpa-raise)}",
    ".bpa-tile.on{border-color:#3A5670;background:var(--bpa-raise)}",
    ".bpa-tile .bpa-cn b{font-size:14px}",
    ".bpa-tile .bpa-cn small{font-size:10px}",
    ".bpa-ci{display:inline-block!important;flex:none;border-radius:50%;background-size:contain!important;background-repeat:no-repeat!important;background-position:center!important;margin:0!important;vertical-align:middle}",
    ".bpa-more{width:100%;display:flex!important;align-items:center;justify-content:center;gap:6px;padding:12px;margin:4px 0 10px;border-radius:12px;border:1px dashed #24405A;color:var(--bpa-slate-d);font-family:var(--bpa-fb);font-size:13px}",
    ".bpa-more svg{width:15px;height:15px;transition:transform .2s;transform:rotate(90deg)}",
    ".bpa-more.on svg{transform:rotate(-90deg)}",
    ".bpa-more:hover{color:#fff;border-color:#35587A}",
    ".bpa-total{padding:6px 2px 14px}",
    ".bpa-total .v{font-family:var(--bpa-fk);font-size:30px;line-height:1.1;margin-top:4px;font-variant-numeric:tabular-nums}",
    /* search */
    ".bpa-search{display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;border-radius:12px;background:var(--bpa-card);border:1px solid var(--bpa-line);margin-bottom:12px;color:var(--bpa-slate)}",
    ".bpa-search input{flex:1;background:none;border:0;outline:0;font-size:15px;color:#fff;min-width:0}",
    ".bpa-search:focus-within{border-color:#2F5070}",
    /* deposit */
    ".bpa-coinsel{width:100%;display:flex!important;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:var(--bpa-card);border:1px solid var(--bpa-line)}",
    ".bpa-coinsel:hover{border-color:#2A4560}",
    ".bpa-nets{display:flex;gap:6px;overflow-x:auto;margin-top:10px;padding-bottom:2px;scrollbar-width:none}",
    ".bpa-nets::-webkit-scrollbar{display:none}",
    ".bpa-net{padding:9px 12px;border-radius:10px;background:var(--bpa-card);border:1px solid var(--bpa-line);color:var(--bpa-slate-d);font-family:var(--bpa-fb);font-size:13px;white-space:nowrap}",
    ".bpa-net.on{border-color:#3A5670;color:#fff;background:var(--bpa-raise)}",
    ".bpa-addr{margin-top:14px;padding:16px;border-radius:18px;background:var(--bpa-card);border:1px solid var(--bpa-line);text-align:center}",
    ".bpa-qr{width:176px;height:176px;margin:2px auto 14px;border-radius:14px;background:#fff;padding:10px;display:flex;align-items:center;justify-content:center;position:relative}",
    ".bpa-qr img{width:100%;height:100%;image-rendering:pixelated}",
    ".bpa-qr .bpa-qc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:4px;background:#fff;border-radius:50%;display:flex}",
    ".bpa-addr-v{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:14px;line-height:1.5;word-break:break-all;color:var(--bpa-slate-d);background:var(--bpa-bg);border:1px solid var(--bpa-line);border-radius:12px;padding:10px 12px;margin:8px 0 12px;text-align:left}",
    ".bpa-addr-v b{color:#fff;font-weight:700}",
    ".bpa-warn{display:flex;gap:10px;align-items:flex-start;margin-top:12px;padding:12px;border-radius:12px;background:rgba(0,209,255,.06);border:1px solid rgba(0,209,255,.25);color:#CFEFFA;font-size:13px;line-height:1.4}",
    ".bpa-warn svg{color:var(--bpa-blue);width:18px;height:18px;margin-top:1px}",
    ".bpa-kv{margin-top:12px}",
    ".bpa-kv div{display:flex;justify-content:space-between;gap:12px;padding:9px 2px;border-top:1px solid var(--bpa-line);font-size:13px;color:var(--bpa-slate-d)}",
    ".bpa-kv div:first-child{border-top:0}",
    ".bpa-kv b{color:#fff;font-family:var(--bpa-fb);font-weight:normal;text-align:right}",
    ".bpa-field{display:flex;gap:8px;margin-top:10px}",
    ".bpa-input{flex:1;height:44px;padding:0 12px;border-radius:12px;background:var(--bpa-bg);border:1px solid var(--bpa-line);outline:0;color:#fff;font-size:15px;min-width:0}",
    ".bpa-input:focus{border-color:#2F5070}",
    ".bpa-acc{margin-top:10px;border-radius:14px;background:var(--bpa-card);border:1px solid var(--bpa-line);overflow:hidden}",
    ".bpa-acc>button{width:100%;display:flex!important;align-items:center;gap:10px;padding:13px 14px;font-family:var(--bpa-fb);font-size:14px}",
    ".bpa-acc>button svg{color:var(--bpa-slate)}",
    ".bpa-acc>button .ch{margin-left:auto;transition:transform .2s}",
    ".bpa-acc.on>button .ch{transform:rotate(90deg)}",
    ".bpa-acc .in{display:none;padding:0 14px 14px}",
    ".bpa-acc.on .in{display:block}",
    /* skeleton + empty */
    ".bpa-sk{border-radius:12px;background:linear-gradient(90deg,#0F2030 0%,#16293B 50%,#0F2030 100%);background-size:200% 100%;animation:bpaSh 1.2s linear infinite}",
    "@keyframes bpaSh{from{background-position:200% 0}to{background-position:-200% 0}}",
    ".bpa-empty{text-align:center;padding:36px 16px;color:var(--bpa-slate-d);font-size:14px}",
    ".bpa-empty .e-i{width:52px;height:52px;margin:0 auto 12px;border-radius:16px;background:var(--bpa-card);border:1px solid var(--bpa-line);display:flex;align-items:center;justify-content:center;color:var(--bpa-slate)}",
    ".bpa-empty b{display:block;color:#fff;font-family:var(--bpa-fb);font-weight:normal;font-size:16px;margin-bottom:4px}",
    /* transactions */
    ".bpa-chips{display:flex;gap:6px;overflow-x:auto;margin:0 -16px 12px;padding:0 16px;scrollbar-width:none}",
    ".bpa-chips::-webkit-scrollbar{display:none}",
    ".bpa-cchip{display:flex!important;align-items:center;gap:6px;padding:6px 10px 6px 6px;border-radius:999px;background:var(--bpa-card);border:1px solid var(--bpa-line);font-family:var(--bpa-fb);font-size:12px;color:var(--bpa-slate-d);white-space:nowrap}",
    ".bpa-cchip.on{background:var(--bpa-raise);border-color:#3A5670;color:#fff}",
    ".bpa-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:14px;background:var(--bpa-card);border:1px solid var(--bpa-line);margin-bottom:12px}",
    ".bpa-seg button{height:36px;border-radius:10px;text-align:center!important;font-family:var(--bpa-fb);font-size:13px;color:var(--bpa-slate-d)}",
    ".bpa-seg button.on{background:var(--bpa-raise);color:#fff;box-shadow:inset 0 0 0 1px #24405A}",
    ".bpa-day{font-family:var(--bpa-fb);font-size:12px;letter-spacing:.8px;text-transform:uppercase;color:var(--bpa-slate);margin:14px 2px 8px}",
    ".bpa-tx{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:14px;background:var(--bpa-card);border:1px solid var(--bpa-line);margin-bottom:6px}",
    ".bpa-tx .ic{width:36px;height:36px;border-radius:11px;background:var(--bpa-raise);display:flex;align-items:center;justify-content:center;color:var(--bpa-slate-d);flex:none}",
    ".bpa-tx .t{flex:1;min-width:0}",
    ".bpa-tx .t b{display:block;font-family:var(--bpa-fb);font-weight:normal;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".bpa-tx .t small{display:block;font-size:12px;color:var(--bpa-slate);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".bpa-tx .a{text-align:right;font-family:var(--bpa-fb);font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".bpa-tx .a small{display:block;font-family:var(--bpa-fr);font-size:11px;color:var(--bpa-slate);margin-top:1px}",
    ".bpa-pos{color:#fff}.bpa-neg{color:#fff}.bpa-zero{color:var(--bpa-slate)}",
    ".bpa-pill{display:inline-flex;align-items:center;gap:5px;margin-left:2px;font-family:var(--bpa-fr);font-size:12px;color:var(--bpa-slate-d);vertical-align:0}",
    ".bpa-pill:before{content:'';width:6px;height:6px;border-radius:50%;background:var(--bpa-slate);flex:none}",
    ".bpa-pill.ok:before{background:var(--bpa-acc)}",
    ".bpa-pill.bad{color:#FF8A8D}.bpa-pill.bad:before{background:var(--bpa-bad)}",
    ".bpa-pill.wait{color:var(--bpa-warn)}.bpa-pill.wait:before{background:var(--bpa-warn)}",
    ".bpa-tx .bpa-link{color:var(--bpa-slate-d);font-family:var(--bpa-fr)}.bpa-tx .bpa-link:hover{color:#fff}",
    /* allocation */
    ".bpa-alloc{display:flex;height:8px;border-radius:8px;overflow:hidden;background:var(--bpa-raise);margin:4px 0 10px;gap:2px}",
    ".bpa-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-legend span{display:inline-flex;align-items:center;gap:6px}",
    ".bpa-legend i{width:8px;height:8px;border-radius:2px;display:inline-block}",
    ".bpa-wc{padding:12px;border-radius:16px;background:var(--bpa-card);border:1px solid var(--bpa-line);margin-bottom:8px}",
    ".bpa-wc.on{border-color:#3A5670}",
    ".bpa-wc .acts .bpa-pri{background:var(--bpa-raise)!important;border:1px solid var(--bpa-line)!important;color:#fff!important}.bpa-wc .acts .bpa-pri:hover{background:var(--bpa-tile)!important;filter:none}",
    ".bpa-wc .top{display:flex;align-items:center;gap:12px}",
    ".bpa-wc .acts{display:flex;gap:6px;margin-top:10px}",
    ".bpa-wc .acts .bpa-btn{flex:1}",
    /* messages */
    ".bpa-msg{width:100%;display:flex!important;align-items:flex-start;gap:12px;padding:13px 12px;border-radius:14px;background:var(--bpa-card);border:1px solid var(--bpa-line);margin-bottom:6px}",
    ".bpa-msg:hover{background:var(--bpa-raise)}",
    ".bpa-msg .ic{width:36px;height:36px;border-radius:11px;background:var(--bpa-raise);display:flex;align-items:center;justify-content:center;color:var(--bpa-slate);flex:none;position:relative}",
    ".bpa-msg.unread .ic{color:#fff;background:var(--bpa-raise)}",
    ".bpa-msg.unread .ic:after{content:'';position:absolute;top:-2px;right:-2px;width:10px;height:10px;border-radius:50%;background:var(--bpa-acc);border:2px solid var(--bpa-card)}",
    ".bpa-msg .t{flex:1;min-width:0}",
    ".bpa-msg .t b{display:block;font-family:var(--bpa-fr);font-weight:normal;font-size:14px;color:var(--bpa-slate-d);line-height:1.35}",
    ".bpa-msg.unread .t b{font-family:var(--bpa-fb);color:#fff}",
    ".bpa-msg .t small{display:block;font-size:12px;color:var(--bpa-slate);margin-top:3px}",
    ".bpa-msg-h{font-family:var(--bpa-fk);font-size:20px;line-height:1.2;margin:4px 0 4px}",
    ".bpa-msg-d{font-size:12px;color:var(--bpa-slate);margin-bottom:14px}",
    ".bpa-msg-c{background:#fff0;border-radius:16px;overflow:hidden;color:#DCE6EF;font-size:14px;line-height:1.55}",
    ".bpa-msg-c img{max-width:100%;height:auto}",
    ".bpa-msg-c a{color:#fff;text-decoration:underline}",
    /* profile */
    ".bpa-prow{display:flex;align-items:center;gap:12px;padding:12px 2px;border-top:1px solid var(--bpa-line)}",
    ".bpa-prow:first-child{border-top:0;padding-top:2px}",
    ".bpa-prow .k{flex:1;min-width:0}",
    ".bpa-prow .k b{display:block;font-family:var(--bpa-fb);font-weight:normal;font-size:14px}",
    ".bpa-prow .k small{display:block;font-size:12px;color:var(--bpa-slate);margin-top:2px;line-height:1.35}",
    ".bpa-prow .v{font-size:14px;color:var(--bpa-slate-d);display:flex;align-items:center;gap:8px;text-align:right;word-break:break-all}",
    ".bpa-val{display:flex!important;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:var(--bpa-raise);border:1px solid var(--bpa-line);font-family:var(--bpa-fb);font-size:13px;white-space:nowrap}",
    ".bpa-val:hover{border-color:#2F5070}",
    ".bpa-val svg{width:14px;height:14px;color:var(--bpa-slate);transform:rotate(90deg)}",
    ".bpa-tg{width:44px;height:26px;border-radius:13px;background:#24384C;position:relative;flex:none;transition:background .18s}",
    ".bpa-tg:after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .18s}",
    ".bpa-tg.on{background:#E8EEF4}",
    ".bpa-tg.on:after{transform:translateX(18px);background:#0A1622}",
    ".bpa-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;font-family:var(--bpa-fb);font-size:11px;letter-spacing:.5px;text-transform:uppercase}",
    ".bpa-badge svg{width:12px;height:12px}",
    ".bpa-badge.ok{background:rgba(31,228,141,.12);color:var(--bpa-acc)}",
    ".bpa-badge.off{background:rgba(255,181,71,.12);color:var(--bpa-warn)}.bpa-badge.vf{background:rgba(31,228,141,.12);color:var(--bpa-acc)}",
    ".bpa-hero{display:flex;align-items:center;gap:14px;padding:16px;border-radius:18px;background:var(--bpa-card);border:1px solid var(--bpa-line)}",
    ".bpa-picker{margin:4px 0 10px}",
    /* toast + launcher */
    ".bpa-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translate(-50%,20px);opacity:0;z-index:100060;background:#EAFBF3;color:#052012;padding:11px 16px;border-radius:12px;font-family:var(--bpa-fb);font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,.4);transition:all .22s;pointer-events:none;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 32px)}",
    ".bpa-toast svg{width:16px;height:16px}",
    ".bpa-toast.show{opacity:1;transform:translate(-50%,0)}",
    ".bpa-toast.err{background:#FFE3E4;color:#5A0B0E}",
    ".bpa-toast.show.act{pointer-events:auto;cursor:pointer;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 32px)}",
    ".bpa-toast .ta{margin-left:6px;padding:4px 10px;border-radius:8px;background:rgba(5,32,18,.1);font-family:var(--bpa-fb);font-weight:normal;white-space:nowrap}",
    ".bpa-watch{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px;font-size:13px;color:var(--bpa-slate-d)}",
    ".bpa-watch i{width:8px;height:8px;border-radius:50%;background:var(--bpa-acc);box-shadow:0 0 0 0 rgba(31,228,141,.6);animation:bpaPulse 1.6s infinite}",
    "@keyframes bpaPulse{0%{box-shadow:0 0 0 0 rgba(31,228,141,.55)}70%{box-shadow:0 0 0 9px rgba(31,228,141,0)}100%{box-shadow:0 0 0 0 rgba(31,228,141,0)}}",
    ".bpa-steps{margin:18px 0 4px;padding:6px 16px;border-radius:16px;background:var(--bpa-card);border:1px solid var(--bpa-line);text-align:left}",
    ".bpa-step{display:flex;gap:12px;align-items:flex-start;padding:11px 0;border-top:1px solid var(--bpa-line)}",
    ".bpa-step:first-child{border-top:0}",
    ".bpa-step .d{flex:none;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid var(--bpa-line);color:transparent}",
    ".bpa-step .d svg{width:12px;height:12px}",
    ".bpa-step.ok .d{background:#E8EEF4;border-color:#E8EEF4;color:#0A1622}",
    ".bpa-step.now .d{border-color:#E8EEF4;border-top-color:transparent;animation:bpaSpin 1s linear infinite}",
    "@keyframes bpaSpin{to{transform:rotate(360deg)}}",
    ".bpa-step b{display:block;font-family:var(--bpa-fb);font-weight:normal;font-size:14px;color:#fff}",
    ".bpa-step small{display:block;margin-top:2px;font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-step:not(.ok):not(.now) b{color:var(--bpa-slate-d)}",
    ".bpa-txid{display:flex;gap:8px;margin-top:12px}",
    ".bpa-txid .bpa-btn{flex:1;text-decoration:none}",
    ".bpa-note{margin-top:12px;font-size:13px;line-height:1.45;color:var(--bpa-slate-d);text-align:center}",
    /* one line everywhere: labels never wrap; fitText() shrinks a long translation instead (min 10px) */
    ".bpa-btn,.bpa-tab,.bpa-net,.bpa-switch,.bpa-more,.bpa-seg button,.bpa-pcts button,.bpa-fbtn{white-space:nowrap;min-width:0}",
    ".bpa-cchip{white-space:nowrap;flex:none}",
    ".bpa-btn{overflow:hidden;text-overflow:ellipsis}",
    ".bpa-txid .bpa-icon{flex:0 0 48px;padding:0;justify-content:center}",
    ".bpa-txid .bpa-icon svg{margin:0}",
    ".bpa-again{display:block;margin:12px auto 0;font-size:14px}",
    /* deposit panel: numbered steps; on desktop a wider modal with currency | network and QR | address + facts side by side */
    ".bpa-root.L-modal .bpa-panel.wide{width:min(760px,calc(100vw - 48px))}",
    /* v0.75: one fixed height for the wallet window, the body scrolls (no jump between tabs) */
    ".bpa-root.L-modal .bpa-panel.wide{height:min(600px,calc(100dvh - 48px))}",
    ".bpa-lbl.bpa-n{display:flex;align-items:center}",
    ".bpa-lbl svg.n{flex:none;width:18px;height:18px;margin-right:8px;color:var(--bpa-slate-d)}",
    ".bpa-pick>div+div{margin-top:14px}",
    ".bpa-net.only{cursor:default}",
    /* account menu: the wallet list opens under the Active wallet card, the menu stays open */
    ".bpa-wcard.on{border-color:#3A5670}",
    ".bpa-wcard .bpa-switch svg{transition:transform .2s}",
    ".bpa-wcard.on .bpa-switch svg{transform:rotate(90deg)}",
    ".bpa-wlist{margin-top:8px;padding:8px 8px 0;border-radius:16px;background:var(--bpa-bg);border:1px solid var(--bpa-line)}",
    ".bpa-wlist .bpa-crow{padding:10px}",
    ".bpa-wlist .bpa-more{margin:0 0 8px}",
    ".bpa-wlist .bpa-grid{margin-bottom:8px}",
    /* withdrawal amount: crypto | EUR switch inside the field */
    ".bpa-fld.sw .bpa-input{padding-right:140px}",
    ".bpa-unitsw{position:absolute;right:6px;display:flex;gap:2px;padding:3px;border-radius:10px;background:var(--bpa-bg);border:1px solid var(--bpa-line)}",
    ".bpa-unitsw button{padding:6px 10px;border-radius:7px;font-family:var(--bpa-fb);font-size:13px;color:var(--bpa-slate-d);white-space:nowrap}",
    ".bpa-unitsw button.on{background:#E8EEF4;color:#0A1622}",
    ".bpa-addr.cols .bpa-addr-r{text-align:left}",
    ".bpa-addr.cols .bpa-addr-r .bpa-kv{margin-top:14px}",
    "@media (min-width:768px){.bpa-root.L-modal .bpa-panel.wide .bpa-pick{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.bpa-root.L-modal .bpa-panel.wide .bpa-pick>div+div{margin-top:0}.bpa-root.L-modal .bpa-panel.wide .bpa-nets{flex-wrap:wrap;margin-top:0}.bpa-root.L-modal .bpa-panel.wide .bpa-addr.cols{display:grid;grid-template-columns:208px 1fr;gap:24px;align-items:center;padding:20px}.bpa-root.L-modal .bpa-panel.wide .bpa-addr.cols .bpa-qr{width:208px;height:208px;margin:0}.bpa-root.L-modal .bpa-panel.wide .bpa-addr-v{font-size:15px;margin-top:0}}",
    ".bpa-launch{font-family:var(--bpa-fr);color:#fff;max-width:760px;margin:0 auto;padding:18px;border-radius:18px;background:#0B1926;border:1px solid #1B2E42}",
    ".bpa-launch h3{margin:0 0 4px;font-family:var(--bpa-fk);font-size:20px;text-transform:uppercase;letter-spacing:.3px}",
    ".bpa-launch p{margin:0 0 14px;color:#9FB1C3;font-size:14px;line-height:1.45}",
    ".bpa-launch .row{display:flex;flex-wrap:wrap;gap:8px}",
    ".bpa-launch button{cursor:pointer;height:38px;padding:0 14px;border-radius:10px;border:1px solid #1B2E42;background:#102434;color:#fff;font-family:var(--bpa-fb);font-size:13px}",
    ".bpa-launch button:hover{background:#15283B}",
    ".bpa-launch button.pri{background:#1FE48D;color:#052012;border-color:#1FE48D}",
    /* withdraw */
    ".bpa-fld{position:relative;display:flex;align-items:center}",
    ".bpa-fld .bpa-input{width:100%;padding-right:78px}",
    ".bpa-input.big{height:56px;font-size:22px;font-family:var(--bpa-fb)}",
    ".bpa-fbtn{position:absolute;right:6px;height:34px;padding:0 12px!important;border-radius:9px;background:var(--bpa-raise)!important;color:#fff!important;font-family:var(--bpa-fb);font-size:12px;text-transform:uppercase;letter-spacing:.4px}",
    ".bpa-unit{position:absolute;right:14px;color:var(--bpa-slate-d);font-family:var(--bpa-fb);font-size:14px;pointer-events:none}",
    ".bpa-pcts{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}",
    ".bpa-pcts button{height:34px;border-radius:9px;background:var(--bpa-card)!important;border:1px solid var(--bpa-line)!important;text-align:center!important;font-family:var(--bpa-fb);font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-pcts button:hover{color:#fff;border-color:#2F5070!important}",
    ".bpa-hint{min-height:18px;margin:6px 2px 0;font-size:12px}",
    ".bpa-hint span{display:inline-flex;align-items:center;gap:5px}",
    ".bpa-hint svg{width:13px;height:13px}",
    ".bpa-hint .ok{color:var(--bpa-acc)}.bpa-hint .bad{color:#FF8A8D}.bpa-hint .muted{color:var(--bpa-slate-d)}",
    ".bpa-sdot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--bpa-slate-d);margin-left:7px;vertical-align:2px}",
    ".bpa-row2 .bpa-btn.grow{flex:1.7}",
    ".bpa-saved{display:inline-flex;align-items:center;gap:4px;color:var(--bpa-acc);text-transform:none;letter-spacing:0}",
    ".bpa-saved svg{width:12px;height:12px}",
    ".bpa-review{text-align:center;padding:18px 12px;border-radius:18px;background:var(--bpa-card);border:1px solid var(--bpa-line)}",
    ".bpa-review .amt{display:flex;align-items:center;justify-content:center;gap:10px;font-family:var(--bpa-fk);font-size:32px;margin:6px 0 2px;font-variant-numeric:tabular-nums}",
    ".bpa-review .amt small{font-size:16px;color:var(--bpa-slate-d)}",
    ".bpa-kv b.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;word-break:break-all;color:var(--bpa-slate-d);max-width:65%}",
    ".bpa-kv b.mono b{color:#fff;font-family:inherit}",
    ".bpa-warn.bad{background:rgba(255,92,97,.08);border-color:rgba(255,92,97,.35);color:#FFC2C4}",
    ".bpa-warn.bad svg{color:#FF8A8D}",
    ".bpa-errbox{margin-top:12px;padding:12px;border-radius:12px;background:rgba(255,92,97,.1);border:1px solid rgba(255,92,97,.35);color:#FFC2C4;font-size:13px;line-height:1.4}",
    ".bpa-done{text-align:center;padding:30px 12px 22px}",
    ".bpa-done-i{width:64px;height:64px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center}",
    ".bpa-done-i svg{width:30px!important;height:30px!important}",
    ".bpa-done-i.ok{background:rgba(31,228,141,.14);color:var(--bpa-acc)}.bpa-done-i.wait{background:rgba(0,209,255,.12);color:var(--bpa-blue)}",
    ".bpa-done b{display:block;font-family:var(--bpa-fk);font-size:22px;margin-bottom:6px}",
    ".bpa-done p{margin:0;color:var(--bpa-slate-d);font-size:14px;line-height:1.5}",
    ".bpa-root .bpa-btn[disabled]{opacity:.5;pointer-events:none}",
    /* language */
    "html.bpa-gate .language-menu-container .dropbtn>:not(.bpa-lpill){display:none!important}",
    "html.bpa-gate .language-menu-container .dropdown-content{display:none!important}",
    "html.bpa-gate .language-menu-container .dropbtn{background:none!important;border:0!important;padding:0!important}",
    ".bpa-lpill{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;cursor:pointer;transition:box-shadow .15s,transform .1s}",
    ".bpa-lpill:hover{box-shadow:0 0 0 2px rgba(255,255,255,.25)}",
    ".bpa-lpill:active{transform:scale(.94)}",
    ".bpa-lpill .bpa-flag{width:24px;height:24px}",
    ".bpa-flag{width:30px;height:30px;border-radius:50%;overflow:hidden;flex:none;display:inline-flex;box-shadow:0 0 0 1px rgba(255,255,255,.14);background:#15283B}",
    ".bpa-flag img{width:100%;height:100%;object-fit:cover;display:block}",
    ".bpa-flag.sm{width:22px;height:22px}",
    ".bpa-ltile{animation:bpaIn .24s both}",
    "@keyframes bpaIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}",
    ".bpa-ltile.busy{opacity:.55;pointer-events:none}",
    ".bpa-root.L-pop .bpa-panel.lang{width:400px}",
    /* auth modals */
    "html.bpa-gate .user-modal,html.bpa-gate .user-modal *{box-sizing:border-box!important}",
    "html.bpa-gate .modal-backdrop,html.bpa-gate .modal-backdrop.show{background:rgba(6,21,33,.78)!important;opacity:1!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}",
    "html.bpa-gate .user-modal .modal-wrapper{position:relative!important}",
    "html.bpa-gate .user-modal .modal-content{background:#0A1622!important;border:1px solid #1B2E42!important;border-radius:14px!important;overflow:hidden!important;box-shadow:0 30px 90px rgba(0,0,0,.6)!important}",
    "html.bpa-gate .user-modal .modal-wrapper,html.bpa-gate .user-modal .modal-container{background:transparent!important}",
    "html.bpa-gate .user-modal .modal-header{padding:0!important;margin:0 0 20px!important;border:0!important;display:block!important}",
    "html.bpa-gate .user-modal .modal-header .title{font-family:'Aeonik-Black','Aeonik-Bold',Inter,sans-serif!important;font-size:30px!important;line-height:1.05!important;color:#fff!important;letter-spacing:-.2px}",
    ".bpa-auth-sub{font-family:'Aeonik-Regular',Inter,sans-serif;font-size:14px;line-height:1.45;color:#9FB1C3;margin-top:8px}",
    ".bpa-perks{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}",
    ".bpa-perks span{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:999px;background:rgba(31,228,141,.1);color:#7BF2BD;font-family:'Aeonik-Bold',Inter,sans-serif;font-size:12px}",
    ".bpa-perks svg{width:12px;height:12px;flex:none}",
    "html.bpa-gate .user-modal .modal-body{padding:0!important}",
    "html.bpa-gate .user-modal .form-group{margin:0 0 12px!important;position:relative}",
    "html.bpa-gate .user-modal .form-group .form-group{margin:0!important}",
    "html.bpa-gate .user-modal .forms-label{font-family:'Aeonik-Bold',Inter,sans-serif!important;font-size:12px!important;letter-spacing:.6px;text-transform:uppercase;color:#7E92A6!important;margin:0 0 6px 2px!important;display:block}",
    "html.bpa-gate .user-modal .switch-group .forms-label{text-transform:none;letter-spacing:0;font-family:'Aeonik-Regular',Inter,sans-serif!important;font-size:13px!important;color:#C9D6E2!important;margin:0!important}",
    "html.bpa-gate .user-modal input.form-control{height:52px!important;width:100%!important;border-radius:10px!important;background:#0E1E2D!important;border:1px solid #1B2E42!important;color:#fff!important;font-size:16px!important;padding:0 14px!important;box-shadow:none!important;transition:border-color .15s,box-shadow .15s}",
    "html.bpa-gate .user-modal input.form-control:focus{border-color:#00D1FF!important;box-shadow:0 0 0 3px rgba(0,209,255,.16)!important;outline:0!important}",
    "html.bpa-gate .user-modal input.form-control:-webkit-autofill,html.bpa-gate .user-modal input.form-control:-webkit-autofill:hover{-webkit-box-shadow:0 0 0 1000px #0E1E2D inset!important;-webkit-text-fill-color:#fff!important;caret-color:#fff;transition:background-color 9999s ease-out 0s}",
    "html.bpa-gate .user-modal input.form-control:-webkit-autofill:focus{-webkit-box-shadow:0 0 0 1000px #0E1E2D inset,0 0 0 3px rgba(0,209,255,.16)!important;-webkit-text-fill-color:#fff!important}",
    "html.bpa-gate .user-modal input.form-control::placeholder{color:#5E7387!important}",
    "html.bpa-gate .user-modal input.form-control:-webkit-autofill{-webkit-text-fill-color:#fff!important;-webkit-box-shadow:0 0 0 100px #0E1E2D inset!important;caret-color:#fff}",
    "html.bpa-gate .user-modal .input-password-wrapper input.form-control{padding-right:52px!important}",
    "html.bpa-gate .user-modal .form-group.password{position:relative!important}",
    "html.bpa-gate .user-modal .eye-password{position:absolute!important;right:6px!important;bottom:6px!important;top:auto!important;width:40px!important;height:40px!important;display:flex!important;align-items:center!important;justify-content:center!important;border-radius:10px;color:#7E92A6!important;cursor:pointer;transform:none!important}",
    "html.bpa-gate .user-modal .eye-password:hover{background:#15283B;color:#fff!important}",
    "html.bpa-gate .user-modal .btn-cta.full-width{height:54px!important;border-radius:10px!important;font-family:'Aeonik-Bold',Inter,sans-serif!important;font-size:16px!important;letter-spacing:.4px;text-transform:uppercase;background:#1FE48D!important;color:#052012!important;border:0!important;box-shadow:0 10px 26px rgba(31,228,141,.22)!important;margin-top:18px!important;transition:opacity .15s,box-shadow .15s}",
    "html.bpa-gate .user-modal .btn-cta.full-width.disabled{opacity:.38;box-shadow:none!important}",
    ".bpa-promo{display:flex!important;align-items:center;gap:10px;cursor:pointer;user-select:none;text-transform:none!important;letter-spacing:0!important;font-family:'Aeonik-Regular',Inter,sans-serif!important;font-size:13px!important;color:#9FB1C3!important;margin:0 2px!important;min-height:44px}",
    "html.bpa-gate .user-modal .bpa-promo-wrap{display:block!important;min-height:44px;margin:0 0 12px!important}",
    "html.bpa-gate .user-modal .bpa-promo-wrap .form-group>div{margin:0!important}",
    "html.bpa-gate .user-modal .bpa-promo.bpa-on{display:none!important}",
    "html.bpa-gate .user-modal .bpa-promo-wrap .form-group{margin:0!important}",
    "html.bpa-gate .user-modal .bpa-promo-wrap input.form-control{height:auto!important;font-size:16px!important;padding:8px!important}",
    ".bpa-promo:hover{color:#FFFFFF!important}",
    ".bpa-promo .switch{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;opacity:0!important;margin:0!important;pointer-events:none!important}",
    ".bpa-promo .bpa-promo-t{white-space:nowrap}",
    ".bpa-promo .bpa-promo-t i{font-style:italic;opacity:.75}",
    ".bpa-promo .bpa-promo-l{flex:1 1 auto;height:1px;background:#1B2E42}",
    ".bpa-promo .bpa-promo-c{width:16px;height:16px;flex:0 0 16px;transition:transform .18s}",
    ".bpa-promo .bpa-promo-c svg{display:block;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
    ".bpa-promo.bpa-on .bpa-promo-c{transform:rotate(180deg)}",
    ".bpa-forgot-row{display:flex;justify-content:flex-end;margin:-4px 0 6px;height:auto!important}",
    "html.bpa-gate .user-modal .titleContainer,html.bpa-gate .user-modal .title-content,html.bpa-gate .user-modal .modal-header .title{display:block!important}",
    ".bpa-forgot{height:auto!important;min-height:0!important;line-height:1.3!important;width:auto!important;margin:0!important;box-shadow:none!important}",
    "html.bpa-gate .user-modal .generic-text-button-container{height:auto!important;padding:0!important;flex-wrap:wrap;width:100%!important;border:0!important}",
    "html.bpa-gate .user-modal .generic-text-button-container>span{display:inline!important;height:auto!important;padding:0!important;margin:0!important;width:auto!important;line-height:1.4!important;min-height:0!important}",
    "html.bpa-gate .user-modal .modal-body,html.bpa-gate .user-modal form,html.bpa-gate .user-modal .modal-wrapper{border:0!important}",
    "html.bpa-gate .language-menu-container{width:auto!important;margin-right:14px!important}",
    ".bpa-forgot{background:none;border:0;padding:6px 2px;color:#1FE48D;font-family:'Aeonik-Bold',Inter,sans-serif;font-size:13px;cursor:pointer}",
    ".bpa-forgot:hover{text-decoration:underline}",
    "html.bpa-gate .user-modal[data-bpa-kind=login] .modal-footer .generic-text-button-container:not(.register-link){display:none!important}",
    "html.bpa-gate .user-modal .modal-footer{display:flex!important;flex-direction:column!important;gap:10px;padding:18px 0 0!important;margin-top:20px!important;border-top:1px solid #1B2E42!important;background:none!important}",
    "html.bpa-gate .user-modal .generic-text-button-container{display:flex!important;justify-content:center;align-items:center;gap:6px;font-size:14px!important;color:#9FB1C3!important;margin:0!important}",
    "html.bpa-gate .user-modal .generic-text-button-container .text{color:#1FE48D!important;font-family:'Aeonik-Bold',Inter,sans-serif!important;cursor:pointer}",
    "html.bpa-gate .user-modal .password-rules{display:none!important}",
    ".bpa-pwhint{margin:6px 2px 2px;font-size:12px;color:#9FB1C3;min-height:16px}",
    "html.bpa-gate .user-modal .password-rule{display:flex!important;align-items:center;gap:6px;font-size:12px!important;line-height:1.25;color:#7E92A6!important;padding:7px 9px;border-radius:9px;background:#0E1E2D;margin:0!important;transition:all .15s}",
    "html.bpa-gate .user-modal .password-rule:not(.invalid){color:#7BF2BD!important;background:rgba(31,228,141,.09)}",
    "html.bpa-gate .user-modal .password-rule svg{width:12px!important;height:12px!important;flex:none}",
    "html.bpa-gate .user-modal .switch-group{display:flex!important;align-items:center;gap:12px;padding:12px;border-radius:10px;background:#0E1E2D;border:1px solid #1B2E42}","html.bpa-gate .user-modal .switch-group .switch{margin:0!important;display:flex!important;align-items:center}",
    "html.bpa-gate .user-modal .form-link{color:#1FE48D!important}",
    ".bpa-suggest{display:block;margin:6px 2px 0;background:none;border:0;padding:0;color:#FFD9A0;font-size:13px;cursor:pointer;text-align:left;font-family:'Aeonik-Regular',Inter,sans-serif}",
    ".bpa-suggest b{color:#fff;text-decoration:underline}",
    ".bpa-caps{display:flex;align-items:center;gap:6px;margin:6px 2px 4px;font-size:12px;color:#FFB547}",
    ".bpa-caps svg{width:14px;height:14px;flex:none}",
    "html.bpa-gate .user-modal .modal-close-btn{position:absolute!important;width:36px!important;height:36px!important;border-radius:50%!important;background:rgba(10,22,34,.72)!important;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.1)!important;top:12px!important;right:12px!important;left:auto!important;display:flex!important;align-items:center!important;justify-content:center!important;z-index:6!important;padding:0!important}",
    "html.bpa-gate .user-modal .modal-close-btn svg{width:12px!important;height:12px!important;fill:#fff!important}",
    "@media (min-width:768px){html.bpa-gate .user-modal .modal-container{padding:46px 40px 30px 420px!important;min-height:540px}html.bpa-gate .user-modal .modal-container::after{height:100%!important;background-size:cover!important;background-position:50% 35%!important}}",
    "@media (max-width:767px){" +
      "html.bpa-gate .user-modal{position:relative!important;inset:auto!important;margin:12px auto!important;width:calc(100% - 24px)!important;max-width:430px!important;height:auto!important;min-height:calc(100% - 24px);max-height:none!important;transform:none!important;display:flex!important;align-items:center!important}" +
      "html.bpa-gate .user-modal .modal-content{width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:0!important;overflow:visible!important}html.bpa-gate .user-modal,html.bpa-gate .user-modal.mobile{background:transparent!important;background-color:transparent!important}html.bpa-gate .modal.show{background:transparent!important}" +
      "html.bpa-gate .user-modal .modal-wrapper{height:auto!important;min-height:0!important;background:#0A1622!important;border:1px solid #1B2E42!important;border-radius:14px!important;overflow:hidden!important;box-shadow:0 30px 90px rgba(0,0,0,.6)!important}" +
      "html.bpa-gate .user-modal .modal-container{position:relative!important;height:auto!important;overflow:visible!important;padding:140px 18px 20px!important}" +
      "html.bpa-gate .user-modal .modal-container::after{display:block!important;position:absolute!important;top:0!important;left:0!important;right:0!important;width:100%!important;height:190px!important;background-size:cover!important;background-position:50% 38%!important;-webkit-mask-image:linear-gradient(#000 50%,transparent 100%);mask-image:linear-gradient(#000 50%,transparent 100%);pointer-events:none;z-index:0}" +
      "html.bpa-gate .user-modal .modal-header,html.bpa-gate .user-modal .modal-body,html.bpa-gate .user-modal .modal-footer{position:relative;z-index:1}" +
      "html.bpa-gate .user-modal .modal-header .title{font-size:28px!important;font-weight:900!important}.bpa-auth-sub{font-size:15px;font-family:'Aeonik-Medium','Aeonik-Bold',Inter,sans-serif;font-weight:600;color:#9FB1C3}html.bpa-gate .user-modal .modal-header{margin:0 0 12px!important}.bpa-auth-sub{margin-top:4px}.bpa-perks{margin-top:8px}html.bpa-gate .user-modal .form-group,html.bpa-gate .user-modal .bpa-promo-wrap{margin:0 0 9px!important}html.bpa-gate .user-modal .forms-label{font-size:11px!important;margin-bottom:4px!important}html.bpa-gate .user-modal input.form-control{height:44px!important;font-size:16px!important;padding:0 12px!important}html.bpa-gate .user-modal .eye-password{width:34px!important;height:34px!important;bottom:5px!important}html.bpa-gate .user-modal .btn-cta.full-width{height:46px!important;font-size:15px!important;margin-top:14px!important;border-radius:10px!important}html.bpa-gate .user-modal .modal-footer{margin-top:12px!important;padding:12px 0 0!important;gap:6px}html.bpa-gate .user-modal .password-rule{padding:5px 8px}html.bpa-gate .user-modal .switch-group{padding:8px 10px}.bpa-forgot-row{margin:-2px 0 2px}html.bpa-gate .user-modal .modal-close-btn{width:32px!important;height:32px!important}" +
      "html.bpa-gate .language-menu-container{margin-right:10px!important}" +
    "}",
    /* ---- VIP Club alignment (20 Oct 2026). Benchmark: /promo/vip-club/ - panels 14px, boxes 10px, fields and rows
       8px, buttons 5px; buttons in normal case Inter 700; small labels Inter 600; descriptions thin Aeonik Regular ---- */
    ":root{--bpa-card:#0B1926;--bpa-raise:#102434}",
    ".bpa-root.L-modal .bpa-panel,.bpa-root.L-pop .bpa-panel{border-radius:14px}",
    ".bpa-root.L-sheet .bpa-panel{border-radius:14px 14px 0 0}",
    ".bpa-root.L-drawer .bpa-panel{border-radius:14px 0 0 14px}",
    ".bpa-card,.bpa-wcard,.bpa-rc,.bpa-list,.bpa-wc,.bpa-addr,.bpa-review,.bpa-steps,.bpa-coinsel,.bpa-crow,.bpa-wlist,.bpa-seg,.bpa-warn,.bpa-errbox,.bpa-qr{border-radius:10px}",
    ".bpa-tile,.bpa-addr-v,.bpa-input,.bpa-rc-i,.bpa-tab,.bpa-seg button,.bpa-chip{border-radius:8px}",
    ".bpa-btn,.bpa-net,.bpa-pcts button,.bpa-fbtn,.bpa-unitsw{border-radius:5px}",
    ".bpa-unitsw button{border-radius:3px}",
    ".bpa-btn{font-family:Inter,var(--bpa-fb);font-weight:700;text-transform:none;letter-spacing:.14px}",
    ".bpa-lbl{font-family:Inter,var(--bpa-fr);font-weight:600;letter-spacing:.88px;color:#6E8197}",
    ".bpa-li{font-size:14px}",
    ".bpa-sub,.bpa-done p,.bpa-note,.bpa-empty,.bpa-warn,.bpa-step small,.bpa-hint{font-family:var(--bpa-fr);font-weight:400}",
    ".bpa-done p,.bpa-note,.bpa-empty{color:var(--bpa-slate-d)}",
    /* ---- phones (sheet): deposit and withdraw fit one screen (20 Oct 2026) ---- */
    ".bpa-net{flex:none}",
    ".bpa-go{margin-top:14px}",
    ".bpa-netsel{position:relative;display:block}",
    ".bpa-netsel select{width:100%;height:44px;-webkit-appearance:none;appearance:none;padding:0 40px 0 12px;border-radius:8px;background:var(--bpa-raise);border:1px solid #3A5670;color:#fff;font-family:var(--bpa-fb);font-size:16px;outline:0}",
    ".bpa-netsel svg{position:absolute;right:12px;top:50%;width:16px;height:16px;transform:translateY(-50%) rotate(90deg);color:var(--bpa-slate-d);pointer-events:none}",
    ".bpa-qrtog{display:flex!important;align-items:center;justify-content:center;gap:6px;width:100%;height:38px;margin-top:8px;border-radius:5px;background:var(--bpa-raise);border:1px solid var(--bpa-line);color:#fff;font-family:var(--bpa-fb);font-size:13px}",
    ".bpa-qrtog svg{width:16px;height:16px}",
    ".bpa-root.L-sheet .bpa-lbl.bpa-n{margin:12px 2px 6px!important}",
    ".bpa-root.L-sheet .bpa-pick>div:first-child>.bpa-lbl{margin-top:0!important}",
    ".bpa-root.L-sheet .bpa-pick>div+div{margin-top:0}",
    ".bpa-root.L-sheet .bpa-coinsel{padding:9px 12px}",
    ".bpa-root.L-sheet .bpa-nets{margin-top:0}",
    ".bpa-root.L-sheet .bpa-net{padding:9px 11px}",
    /* v0.58: iOS Safari zooms the page when a focused field is under 16 px and does not zoom back; every field a
       phone can focus is 16 px or more (sheet inputs, the coin search, the login / sign-up fields, the promo code) */
    ".bpa-root.L-sheet .bpa-input{font-size:16px}",
    ".bpa-root.L-sheet .bpa-search input{font-size:16px}",
    ".bpa-root.L-sheet .bpa-input.big{height:50px;font-size:20px}",
    ".bpa-root.L-sheet .bpa-pcts button{height:32px}",
    ".bpa-root.L-sheet .bpa-kv{margin-top:8px}",
    ".bpa-root.L-sheet .bpa-kv div{padding:7px 2px}",
    ".bpa-root.L-sheet .bpa-addr.m{margin-top:0;padding:12px;text-align:left}",
    ".bpa-root.L-sheet .bpa-addr.m .bpa-addr-v{margin:0 0 10px;font-size:13px;padding:9px 11px}",
    ".bpa-root.L-sheet .bpa-addr.m .bpa-qr{width:156px;height:156px;margin:0 auto 10px}",
    ".bpa-root.L-sheet .bpa-warn{margin-top:10px;padding:10px;font-size:12.5px}",
    ".bpa-root.L-sheet .bpa-go{position:sticky;bottom:0;z-index:2;margin:12px -16px -16px;padding:12px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(rgba(10,22,34,0),var(--bpa-bg) 14px)}",
    /* ---- phones: full-screen flows, compact info under Continue (20 Oct 2026) ---- */
    ".bpa-hint:empty{display:none}",
    ".bpa-kvs{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 14px;margin-top:10px}",
    ".bpa-kvs div{display:inline-flex;gap:5px;padding:0!important;border:0!important;font-size:12px;color:var(--bpa-slate)}",
    ".bpa-kvs b{font-family:var(--bpa-fr);font-weight:400;color:var(--bpa-slate-d)}",
    ".bpa-root.L-sheet.max .bpa-panel{top:0;height:100dvh;max-height:100dvh;border-radius:0!important;border:0;padding-top:env(safe-area-inset-top)}",
    ".bpa-root.L-sheet.max .bpa-grab{display:none}",
    ".bpa-root.L-sheet.max .bpa-head{padding-top:12px}",
    ".bpa-root.L-sheet.max .bpa-go{margin-bottom:calc(-16px - env(safe-area-inset-bottom))}",
    ".bpa-root.L-sheet.max .bpa-body{padding-bottom:calc(16px + env(safe-area-inset-bottom))}",
    /* ---- account pages and Transactions after the sketch (21 Oct 2026) ---- */
    ".bpa-panel.pg .bpa-title{text-transform:none;font-size:24px;letter-spacing:0}",
    ".bpa-panel.pg .bpa-tabs{gap:0;padding:0 16px;margin-bottom:14px;border-bottom:1px solid var(--bpa-line)}",
    ".bpa-panel.pg .bpa-tab{background:none!important;border:0!important;border-radius:0!important;padding:8px 4px 12px;color:var(--bpa-slate);box-shadow:none}",
    ".bpa-panel.pg .bpa-tab.on{color:#fff;box-shadow:inset 0 -2px 0 #E8EEF4}",
    ".bpa-panel.pg .bpa-tab svg{width:18px;height:18px}",
    ".bpa-txf{display:flex;align-items:center;gap:8px;margin-bottom:4px}",
    ".bpa-cursel{position:relative;flex:none;width:168px}",
    ".bpa-cursel select{width:100%;height:38px;-webkit-appearance:none;appearance:none;padding:0 32px 0 40px;border-radius:8px;background:var(--bpa-card);border:1px solid var(--bpa-line);color:#fff;font-family:var(--bpa-fb);font-size:13px;outline:0;cursor:pointer}",
    ".bpa-cursel .cc{position:absolute;left:10px;top:50%;transform:translateY(-50%);display:flex;pointer-events:none;color:var(--bpa-slate-d)}",
    ".bpa-cursel .cc svg{width:20px;height:20px}",
    ".bpa-cursel>svg{position:absolute;right:10px;top:50%;width:14px;height:14px;transform:translateY(-50%) rotate(90deg);color:var(--bpa-slate-d);pointer-events:none}",
    ".bpa-wf{flex:1;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}",
    ".bpa-wf::-webkit-scrollbar{display:none}",
    ".bpa-wf button{flex:none;height:32px;padding:0 13px;border-radius:999px;background:var(--bpa-card);border:1px solid var(--bpa-line);font-family:var(--bpa-fb);font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-wf button.on{background:var(--bpa-raise);border-color:#3A5670;color:#fff}",
    ".bpa-panel.pg .bpa-day{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:18px 2px 2px;font-family:var(--bpa-fb);font-size:14px;letter-spacing:0;text-transform:none;color:#fff}",
    ".bpa-panel.pg .bpa-day b{font-weight:normal;font-variant-numeric:tabular-nums;color:var(--bpa-slate-d)}",
    ".bpa-panel.pg .bpa-tx{margin:0;padding:12px 2px;border:0;border-bottom:1px solid var(--bpa-line);border-radius:0;background:none}",
    ".bpa-panel.pg .bpa-tx .ic{width:40px;height:40px;border-radius:50%;background:none;box-shadow:inset 0 0 0 1.5px #2C465F;color:#E8EEF4}",
    ".bpa-panel.pg .bpa-tx .a{font-size:15px}",
    ".bpa-root.L-sheet .bpa-txf{flex-wrap:wrap}",
    ".bpa-root.L-sheet .bpa-cursel{width:100%}",
    ".bpa-root.L-sheet .bpa-cursel select{height:42px;font-size:16px}",
    ".bpa-root.L-sheet .bpa-panel.pg .bpa-title{font-size:22px}",
    ".bpa-root.L-sheet .bpa-panel.pg .bpa-tx .t small{white-space:normal;line-height:1.45}",
    /* ---- updates.docx (1 Nov 2026): wrapping withdraw address ---- */
    ".bpa-addrin{display:block;resize:none;overflow:hidden;height:44px;min-height:44px;padding-top:11px!important;padding-bottom:11px!important;line-height:20px;white-space:pre-wrap;word-break:break-all;font-family:inherit}",
    /* ---- updates.docx (1 Nov 2026): wallet tabs, WALLET label, envelope button ---- */
    ".bpa-wtabs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 16px 14px;flex:none}",
    ".bpa-wtabs button{display:flex;align-items:center;justify-content:center;gap:7px;min-width:0;height:42px;padding:0 6px;border-radius:10px;text-align:center!important;font-family:var(--bpa-fb);font-size:13px;color:#C9D6E2;background:#102434;box-shadow:inset 0 0 0 1px #1B2E42;cursor:pointer;transition:background .15s,color .15s}",
    ".bpa-wtabs button span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".bpa-wtabs button svg{width:17px;height:17px;flex:none}",
    ".bpa-wtabs button:hover{background:#15304A;color:#fff}",
    ".bpa-wtabs button.on{background:#1C3650;color:#fff;box-shadow:inset 0 0 0 1.5px #00D1FF}",
    ".bpa-wtabs button.on,.bpa-wtabs button.on:hover{background:var(--bpa-acc);color:#052012;box-shadow:none}",
    ".bpa-wtabs button.on svg{color:#052012}",
    "@media (max-width:520px){.bpa-wtabs{margin:0 12px 12px;gap:6px}.bpa-wtabs button{flex-direction:column;gap:3px;height:52px;font-size:11.5px;padding:0 2px}.bpa-wtabs button span{max-width:100%}}",
    "@media (min-width:1100px){html.bpa-on .bpa-ctr .loggedinContainer .currency-selector-container{position:absolute!important;top:50%;left:calc(50% - var(--bpa-gw) / 2);transform:translateY(-50%);z-index:2}html.bpa-on .bpa-ctr .loggedinContainer .top-deposit{position:absolute!important;top:50%;left:calc(50% - var(--bpa-gw) / 2 + var(--bpa-pw));transform:translateY(-50%);z-index:2}}",
    "html.bpa-on .loggedinContainer .top-deposit[data-bpa-label]{font-size:0!important;letter-spacing:0!important}",
    "html.bpa-on .loggedinContainer .top-deposit[data-bpa-label]::after{content:attr(data-bpa-label);font-size:14px;letter-spacing:.4px;text-transform:uppercase}",
    "html.bpa-on .loggedinContainer .bpa-hbtn{position:relative;flex:none;width:38px;height:38px;margin-right:10px;padding:0;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:radial-gradient(circle at 50% 35%,#16293B 0%,#0B1926 70%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.10),0 2px 10px rgba(0,0,0,.35);color:#E8EEF4;cursor:pointer}",
    "html.bpa-on .loggedinContainer .bpa-hbtn>svg{width:19px;height:19px}",
    "html.bpa-on .loggedinContainer .bpa-hbtn:hover{background:radial-gradient(circle at 50% 35%,#1B3247 0%,#0F2131 70%)}",
    ".bpa-mailn{position:absolute;right:-4px;bottom:-4px;display:block;line-height:0;transform-origin:20% 90%;animation:bpaBadge .32s cubic-bezier(.2,.9,.3,1.2) .3s both}",
    "@keyframes bpaBadge{from{opacity:0;transform:scale(.2)}to{opacity:1;transform:scale(1)}}",
    ".bpa-mailn svg{display:block}",
    ".bpa-mailn[hidden]{display:none}",
    "html.bpa-on .loggedinContainer .account-button .unread-notifications,html.bpa-on .loggedinContainer .mobile-account-button .unread-notifications{display:none!important}",
    "@media (max-width:767px){html.bpa-on .loggedinContainer .bpa-hbtn{width:34px;height:34px;margin-right:6px}}",
    /* ---- updates3.docx (1 Nov 2026): one wallet, wallet icon, Transactions in the wallet ---- */
    ".bpa-foot3{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important}",
    ".bpa-foot3 .bpa-wide{grid-column:1/-1}",
    "html.bpa-on .loggedinContainer .top-deposit[data-bpa-label]{display:inline-flex!important;align-items:center;gap:7px}",
    "html.bpa-on .loggedinContainer .top-deposit[data-bpa-label]::before{content:'';width:18px;height:18px;flex:none;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20fill%3D%22%23052012%22%20fill-rule%3D%22evenodd%22%20d%3D%22M5%204h11.5A1.5%201.5%200%200%201%2018%205.5V7H5.6a.6.6%200%200%200%200%201.2H19.5A1.5%201.5%200%200%201%2021%209.7v8.8a2.5%202.5%200%200%201-2.5%202.5h-13A2.5%202.5%200%200%201%203%2018.5V6a2%202%200%200%201%202-2Zm11.3%209a1.4%201.4%200%201%200%200%202.8%201.4%201.4%200%200%200%200-2.8Z%22%2F%3E%3C%2Fsvg%3E\") center/18px 18px no-repeat}",
    /* ---- RW 1 Nov (v0.32): Rainbet-like header boxes ---- */
    "html.bpa-on .loggedinContainer .currency-selector-container{padding-right:8px!important;box-sizing:content-box;border:0!important;background:none!important;box-shadow:none!important}",
    "html.bpa-on .loggedinContainer #currency-selector-button{height:44px!important;padding:0 12px 0 14px!important;border:1px solid #1B2E42!important;border-radius:8px!important;background:#13243A!important;gap:10px!important}",
    "html.bpa-on .loggedinContainer #currency-selector-button:hover{background:#182D45!important}",
    "html.bpa-on .loggedinContainer .top-deposit{height:44px!important;padding:0 22px!important;border-radius:8px!important}",
    "html.bpa-on .loggedinContainer .top-deposit[data-bpa-label]{gap:6px}",
    "html.bpa-on .loggedinContainer .top-deposit[data-bpa-label]::after{font-size:15px;letter-spacing:0;text-transform:none}",
    "html.bpa-on .loggedinContainer .top-deposit[data-bpa-label]::before{width:20px;height:20px;background-size:20px 20px}",
    "html.bpa-on .loggedinContainer .bpa-hbtn,html.bpa-on .loggedinContainer .account-button{width:50px!important;height:44px!important;margin:0!important;border-radius:0!important;background:#13243A!important;box-shadow:inset 0 1px 0 #1B2E42,inset 0 -1px 0 #1B2E42!important}",
    "html.bpa-on .loggedinContainer .bpa-rcbtn{border-radius:10px 0 0 10px!important;box-shadow:inset 1px 1px 0 #1B2E42,inset 0 -1px 0 #1B2E42!important;margin-left:12px!important}",
    "html.bpa-on .loggedinContainer .account-button{border-radius:0 10px 10px 0!important;box-shadow:inset -1px 1px 0 #1B2E42,inset 0 -1px 0 #1B2E42!important;width:56px!important}",
    "html.bpa-on .loggedinContainer .bpa-hbtn:hover,html.bpa-on .loggedinContainer .account-button:hover{background:#182D45!important}",
    "html.bpa-on .loggedinContainer .bpa-hbtn>svg{width:21px!important;height:21px!important}",
    "html.bpa-on .loggedinContainer .account-button>.material-icons{width:30px!important;height:30px!important;border-radius:50%;background-color:#1F3852!important;background-size:17px 17px!important}",
    "html.bpa-on .bpa-hbtn .bpa-mailn{right:5px;bottom:auto;top:3px}",
    "@media (max-width:767px){html.bpa-on .loggedinContainer .bpa-hbtn,html.bpa-on .loggedinContainer .mobile-account-button{width:38px!important;height:36px!important;margin:0!important;border-radius:0!important;background:#13243A!important;box-shadow:inset 0 1px 0 #1B2E42,inset 0 -1px 0 #1B2E42!important}html.bpa-on .loggedinContainer .bpa-rcbtn{border-radius:9px 0 0 9px!important;box-shadow:inset 1px 1px 0 #1B2E42,inset 0 -1px 0 #1B2E42!important;margin-left:6px!important}html.bpa-on .loggedinContainer .mobile-account-button{border-radius:0 9px 9px 0!important;box-shadow:inset -1px 1px 0 #1B2E42,inset 0 -1px 0 #1B2E42!important;width:42px!important}html.bpa-on .loggedinContainer .mobile-account-button>.material-icons{width:26px!important;height:26px!important;border-radius:50%;background-color:#1F3852!important;background-size:15px 15px!important}html.bpa-on .loggedinContainer .bpa-hbtn>svg{width:18px!important;height:18px!important}html.bpa-on .bpa-hbtn .bpa-mailn{right:1px;top:0}}",
    /* ---- RW 1 Nov (v0.34): VIP progress card in the home hero ---- */
    ".bpa-vipp{margin-top:26px;max-width:420px;border:1px solid #1B2E42;border-radius:10px;background:rgba(14,30,45,.75);overflow:hidden;font-family:var(--bpa-fr);color:#fff;text-align:left}",
    ".bpa-vipp-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 16px;background:rgba(255,255,255,.03);border-bottom:1px solid #1B2E42;font-family:var(--bpa-fb);font-size:14px}",
    ".bpa-vipp-h a{display:inline-flex;align-items:center;gap:2px;font-size:13px;color:var(--bpa-blue);text-decoration:none}",
    ".bpa-vipp-h a:hover{color:#6FE4FF}",
    ".bpa-vipp-h a svg{width:14px;height:14px}",
    ".bpa-vipp-b{padding:14px 16px}",
    ".bpa-vipp-r{font-size:13px;color:var(--bpa-slate-d)}",
    ".bpa-vipp-r b{color:#fff;font-family:var(--bpa-fb)}",
    ".bpa-vipp-bar{height:8px;margin:10px 0 12px;border-radius:6px;background:#1B2E42;overflow:hidden}",
    ".bpa-vipp-bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#0D9EF0,#00D1FF)}",
    ".bpa-vipp-t{display:flex;justify-content:space-between;font-family:var(--bpa-fb);font-size:12px;letter-spacing:.4px;text-transform:uppercase}",
    ".bpa-vipp-t span{display:inline-flex;align-items:center;gap:7px;color:var(--bpa-slate-d)}",
    ".bpa-vipp-t span.nx{color:var(--bpa-blue)}",
    ".bpa-vipp-t img{width:22px;height:22px;object-fit:contain}",
    "@media (max-width:767px){.bpa-vipp{display:none!important}}",
    "/* v0.93 (J K, 20 Nov 2026): the home hero less tall on desktop (site: 50/25 px, left column 100 px) */",
    "/* v0.94 (J K, 20 Nov 2026): left column 45 px, the game cards smaller (site: .right 500, cards 240, art 252 px) */",
    "@media (min-width:769px){.hero-logged-in-banner{padding-top:20px!important;padding-bottom:15px!important}.hero-logged-in-banner .left{padding-bottom:45px!important}.hero-logged-in-banner .right{width:452px!important}.hero-logged-in-banner .right .game-card{width:216px!important}.hero-logged-in-banner .right .game-img{height:210px!important}}",
    "/* v0.87: 31 Rips of Winter banner (Figma 1248:530..555) */",
    ".bpa-rwb{--s:1;position:relative;display:flex;align-items:center;box-sizing:border-box;width:100%;height:calc(50px*var(--s));padding:0 calc(14px*var(--s)) 0 calc(70px*var(--s));border:1px solid #213344;border-radius:6px;overflow:hidden;background:linear-gradient(61.6deg,#1C344A 0.5%,#0B1926 100%);color:#fff;text-decoration:none;text-align:left;font-family:var(--bpa-fr);transition:border-color .15s}",
    ".bpa-rwb:hover{border-color:#2E4D6A}",
    "/* v0.89: no underline or link colour from the site's a:hover */",
    ".bpa-rwb:hover,.bpa-rwb:focus,.bpa-rwb:active{color:#fff!important;text-decoration:none!important}",
    ".bpa-rwb:hover *,.bpa-rwb:focus *{text-decoration:none!important}",
    ".bpa-rwb::before{content:'';position:absolute;left:calc(-34px*var(--s));top:calc(-7px*var(--s));width:calc(249px*var(--s));height:calc(156px*var(--s));border-radius:50%;background:linear-gradient(180deg,#1B303A,#0D9EF0);filter:blur(calc(50px*var(--s)));opacity:.9;pointer-events:none}",
    ".bpa-rwb-pk{position:absolute;left:calc(11px*var(--s));top:50%;width:calc(49px*var(--s));height:calc(37px*var(--s));margin-top:calc(-18.5px*var(--s));object-fit:contain;transform:rotate(-.3deg);pointer-events:none}",
    ".bpa-rwb--lock .bpa-rwb-pk{filter:saturate(.35) brightness(.85)}",
    ".bpa-rwb--ready .bpa-rwb-pk{animation:bpa-rwbglow 1.8s ease-in-out infinite}",
    "@keyframes bpa-rwbglow{50%{filter:drop-shadow(0 0 6px rgba(31,228,141,.75))}}",
    ".bpa-rwb-m{position:relative;flex:1 1 auto;min-width:0;display:grid;gap:calc(3px*var(--s))}",
    ".bpa-rwb-h{font-family:var(--bpa-fb);font-size:calc(12px*var(--s));line-height:1.15;color:#fff;white-space:nowrap}",
    ".bpa-rwb-t{font-size:calc(10px*var(--s));line-height:1.2;color:#9FB1C3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".bpa-rwb-t em{font-style:normal;font-family:var(--bpa-fb);color:#fff}",
    ".bpa-rwb--soon .bpa-rwb-t{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
    ".bpa-rwb-ring{position:relative;flex:0 0 auto;width:calc(32px*var(--s));height:calc(32px*var(--s));margin-left:calc(8px*var(--s))}",
    ".bpa-rwb-ring svg{display:block;width:100%;height:100%;overflow:visible}",
    ".bpa-rwb-ring b{position:absolute;inset:0;display:grid;place-items:center;font:700 calc(11.2px*var(--s))/1 var(--bpa-fb);letter-spacing:-.28px;color:#fff;font-variant-numeric:tabular-nums}",
    ".bpa-rwb-ring b svg{width:calc(12.4px*var(--s));height:auto}",
    ".bpa-rwb-cta{position:relative;flex:0 0 auto;display:grid;place-items:center;height:calc(23px*var(--s));padding:0 calc(14px*var(--s));margin-left:calc(8px*var(--s));border-radius:4px;background:#1FE48D;box-shadow:0 0 7.4px 2px rgba(31,228,141,.16);color:#102131;font:900 calc(9px*var(--s))/1 var(--bpa-fk);white-space:nowrap}",
    ".bpa-rwb:hover .bpa-rwb-cta{background:#3DF0A0}",
    ".bpa-rwb--d{--s:1.25;max-width:420px;margin-top:26px}",
    ".bpa-rwb--m{display:none}",
    "@media (max-width:767px){.bpa-rwb--d{display:none!important}.bpa-rwb--m{display:flex;order:99;flex:1 1 100%;margin:12px 0 0}}",
    "@media (prefers-reduced-motion:reduce){.bpa-rwb--ready .bpa-rwb-pk{animation:none}}",
    /* v0.60: the card on the VIP Club page (also on phones); it replaces the page's "Check Your Level" link */
    ".bpa-vipp.bpa-vipp--page{margin-top:0;flex:1 1 100%;width:100%;max-width:420px}",
    /* v0.61: the page's desktop hero is 320 px high and clips; compact two-row card from 861 px */
    "html.bpa-on .bp-vip .bp-vip__hero-cta.bpa-vipcta{width:100%!important;max-width:420px!important}",
    "@media (min-width:861px){.bpa-vipp.bpa-vipp--page{display:grid;grid-template-columns:auto 1fr auto;align-items:center;column-gap:12px;row-gap:8px;padding:10px 16px}" +
      ".bpa-vipp--page .bpa-vipp-h,.bpa-vipp--page .bpa-vipp-b,.bpa-vipp--page .bpa-vipp-t{display:contents}" +
      ".bpa-vipp--page .bpa-vipp-h>span{grid-column:1/3;grid-row:1;font-family:var(--bpa-fb);font-size:14px;line-height:18px}" +
      ".bpa-vipp--page .bpa-vipp-r{grid-column:3;grid-row:1;justify-self:end;line-height:18px}" +
      ".bpa-vipp--page .bpa-vipp-bar{grid-column:2;grid-row:2;margin:0}" +
      ".bpa-vipp--page .bpa-vipp-t>span{grid-column:1;grid-row:2;font-family:var(--bpa-fb);font-size:12px;letter-spacing:.4px;text-transform:uppercase}" +
      ".bpa-vipp--page .bpa-vipp-t>span.nx{grid-column:3}" +
      "html.bpa-on .bp-vip .bp-vip__hero.bpa-viphero .bp-vip__hero-desc{margin-bottom:12px!important}}",
    "@media (max-width:767px){.bpa-vipp.bpa-vipp--page{display:block!important}}",
    "html.bpa-on .bp-vip__hero-cta.bpa-vipcta>a.show-logged-in{display:none!important}",
    "html:not(.bpa-on) .bpa-vipp--page{display:none!important}",
    /* ---- v0.35: phone header fits ---- */
    "@media (max-width:767px){html.bpa-on .loggedinContainer .currency-selector-container{padding-right:6px!important}html.bpa-on .loggedinContainer #currency-selector-button{height:36px!important;padding:0 12px!important;gap:2px!important}html.bpa-on .loggedinContainer #currency-selector-button .balance-with-crypto-symbol{gap:6px!important}html.bpa-on .loggedinContainer #currency-selector-button .arrow-icon{display:none!important}html.bpa-on .loggedinContainer .mobile-top-deposit{margin:0 6px 0 0!important;height:36px!important;width:36px!important}html.bpa-on .loggedinContainer .bpa-rcbtn{margin-left:0!important}html.bpa-on .loggedinContainer .bpa-hbtn{width:36px!important}html.bpa-on .loggedinContainer .mobile-account-button{width:40px!important}}",
    /* ---- v0.78/v0.79: phone header, logged in: 60 px bar, 15 px sides, 28 px logo, 40 px buttons, radius 10, pill + Deposit joined, lighter amount, compact < 375 px ---- */
    "@media (max-width:767px){html.bpa-on .main-menu-container.mobile{padding:10px 15px!important}html.bpa-on .main-menu-container.mobile .headerLeft{height:40px!important;align-items:center}html.bpa-on .main-menu-container.mobile .headerLeft .linkCss{width:32px!important;height:28px!important;overflow:hidden;margin-right:0!important;position:relative;top:1px}html.bpa-on .main-menu-container.mobile .headerLeft .logo{height:28px!important;width:auto!important;max-width:none!important}html.bpa-on .loggedinContainer .currency-selector-container{padding-right:0!important}html.bpa-on .loggedinContainer #currency-selector-button,html.bpa-on .loggedinContainer:has(.mobile-top-deposit) #currency-selector-button{height:40px!important;border-radius:10px 0 0 10px!important}html.bpa-on .loggedinContainer #currency-selector-button .balance-with-crypto-symbol{font-family:Aeonik-Medium,Aeonik-Regular,Inter,system-ui,sans-serif!important;font-weight:500!important}html.bpa-on .loggedinContainer .mobile-top-deposit{width:42px!important;height:40px!important;margin:0 6px 0 0!important;border-radius:0 10px 10px 0!important;background:#13243A!important;border:1px solid #1B2E42!important;border-left:0!important;box-sizing:border-box!important}html.bpa-on .loggedinContainer .mobile-top-deposit:hover,html.bpa-on .loggedinContainer .mobile-top-deposit:active{background:#182D45!important;filter:none}html.bpa-on .loggedinContainer .mobile-top-deposit>.material-icons{width:22px!important;height:22px!important;background-size:22px 22px!important;background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%231FE48D%22%20stroke-width%3D%222%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%223.5%22%20y%3D%225.5%22%20width%3D%2217%22%20height%3D%2213.5%22%20rx%3D%222.5%22%2F%3E%3Cpath%20d%3D%22M20.5%2010h-4a2.25%202.25%200%200%200%200%204.5h4%22%2F%3E%3C%2Fsvg%3E\")!important}html.bpa-on .loggedinContainer .bpa-hbtn,html.bpa-on .loggedinContainer .mobile-account-button{height:40px!important}html.bpa-on .loggedinContainer .bpa-hbtn{width:40px!important}html.bpa-on .loggedinContainer .bpa-rcbtn{border-radius:10px 0 0 10px!important}html.bpa-on .loggedinContainer .mobile-account-button{width:44px!important;border-radius:0 10px 10px 0!important}html.bpa-on .loggedinContainer .mobile-account-button>.material-icons{width:28px!important;height:28px!important;background-size:16px 16px!important}}",
    "@media (max-width:374px){html.bpa-on .loggedinContainer #currency-selector-button{padding:0 10px!important}html.bpa-on .loggedinContainer #currency-selector-button .balance-with-crypto-symbol{gap:5px!important}html.bpa-on .loggedinContainer .mobile-top-deposit{margin-right:5px!important}html.bpa-on .loggedinContainer .bpa-hbtn{width:38px!important}html.bpa-on .loggedinContainer .mobile-account-button{width:42px!important}}",
    /* ---- v0.38: sportsbook hold on withdrawals ---- */
    ".bpa-body>.bpa-sbh:first-child{margin:0 0 14px}",
    ".bpa-sbh [data-sbh]{font-variant-numeric:tabular-nums}",
    /* ---- v0.39 / v0.44: deposit wagering, a small box above Continue ---- */
    ".bpa-dw{margin:16px 0 12px;padding:12px 14px;border-radius:10px;background:rgba(0,209,255,.06);border:1px solid rgba(0,209,255,.25)}",
    ".bpa-dw-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px}",
    ".bpa-dw-h b{font-family:var(--bpa-fb);color:#fff}",
    ".bpa-dw-h span{font-size:12px;color:var(--bpa-slate-d);white-space:nowrap}",
    ".bpa-dw-bar{height:6px;margin:9px 0 7px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}",
    ".bpa-dw-bar i{display:block;height:100%;border-radius:4px;background:var(--bpa-blue)}",
    ".bpa-dw-s{font-size:12.5px;color:#CFEFFA}",
    /* v0.85: the 1x wager warning */
    ".bpa-ww{margin-top:14px;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,181,71,.4);background:rgba(255,181,71,.07)}",
    ".bpa-ww-h{display:flex;gap:10px}",
    ".bpa-ww-h svg{flex:none;width:18px;height:18px;margin-top:1px;color:var(--bpa-warn)}",
    ".bpa-ww-h b{display:block;font-family:var(--bpa-fb);font-size:14px;line-height:1.3;color:#fff}",
    ".bpa-ww-h p{margin:4px 0 0;font-size:12.5px;line-height:1.45;color:#F3DDB8}",
    ".bpa-ww-bar{height:6px;margin:12px 0 7px 28px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}",
    ".bpa-ww-bar i{display:block;height:100%;border-radius:4px;background:#FFB547}",
    ".bpa-ww-s{display:flex;justify-content:space-between;gap:10px;margin-left:28px;font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-ww-s b{color:#fff;font-family:var(--bpa-fb);font-weight:400}",
    /* v0.83: cancel a blocking bonus inside the withdrawal */
    ".bpa-bb{margin-top:14px;border-radius:14px;border:1px solid rgba(255,181,71,.4);background:rgba(255,181,71,.07);overflow:hidden}",
    ".bpa-bb-h{display:flex;gap:10px;padding:12px 14px 10px}",
    ".bpa-bb-h svg{flex:none;width:18px;height:18px;margin-top:1px;color:var(--bpa-warn)}",
    ".bpa-bb-h b{display:block;font-family:var(--bpa-fb);font-size:14px;line-height:1.3;color:#fff}",
    ".bpa-bb-h p{margin:3px 0 0;font-size:12.5px;line-height:1.4;color:#F3DDB8}",
    ".bpa-bn{display:flex;align-items:center;gap:12px;margin:0 10px 10px;padding:10px 12px;border-radius:11px;background:var(--bpa-card);border:1px solid var(--bpa-line)}",
    ".bpa-bn-i{flex:none;width:36px;height:36px;border-radius:9px;background:linear-gradient(135deg,#123a55,#0b2236);display:flex;align-items:center;justify-content:center;color:var(--bpa-acc)}",
    ".bpa-bn-i svg{width:18px;height:18px}",
    ".bpa-bn-m{flex:1;min-width:0}",
    ".bpa-bn-n{font-family:var(--bpa-fb);font-size:13.5px;line-height:1.25;color:#fff}",
    ".bpa-bn-s{margin-top:2px;font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-bn-x{flex:none;height:34px;padding:0 12px;border-radius:9px;border:1px solid rgba(255,92,97,.5)!important;background:rgba(255,92,97,.1)!important;color:#FFC2C4!important;font-family:var(--bpa-fb);font-size:12.5px;text-transform:uppercase;letter-spacing:.3px}",
    ".bpa-bcf{margin:0 10px 10px;padding:12px;border-radius:11px;background:var(--bpa-card);border:1px solid rgba(255,92,97,.45)}",
    ".bpa-bcf b{display:block;font-family:var(--bpa-fb);font-size:14px;color:#fff}",
    ".bpa-bcf p{margin:4px 0 10px;font-size:12.5px;line-height:1.4;color:var(--bpa-slate-d)}",
    ".bpa-bcr{display:flex;gap:8px}",
    ".bpa-bkeep,.bpa-bkill{display:flex!important;align-items:center;justify-content:center;flex:1;height:38px;border-radius:10px;font-family:var(--bpa-fb);font-size:12.5px;text-transform:uppercase;letter-spacing:.3px}",
    ".bpa-bkeep{background:var(--bpa-raise)!important;border:1px solid var(--bpa-line)!important;color:#fff!important}",
    ".bpa-bkill{background:var(--bpa-bad)!important;color:#fff!important}",
    ".bpa-bkeep[disabled],.bpa-bkill[disabled]{opacity:.6}",
    ".bpa-bb-e{margin:0 14px 10px;font-size:12.5px;color:#FFC2C4}",
    ".bpa-bb-rc{margin:2px 14px 12px;font-size:12px;color:var(--bpa-slate-d)}",
    ".bpa-bb-l{display:inline!important;padding:0;color:#fff!important;text-decoration:underline;font-size:12px}",
    ".bpa-bok{display:flex;gap:10px;align-items:center;margin-top:14px;padding:12px 14px;border-radius:12px;background:rgba(31,228,141,.08);border:1px solid rgba(31,228,141,.35);color:#BFF7DD;font-size:13px;line-height:1.4}",
    ".bpa-bok svg{flex:none;width:18px;height:18px;color:var(--bpa-acc)}",
    ".bpa-root .bpa-avail{padding:0;border:0;background:none;color:#fff;font:inherit;font-family:var(--bpa-fb);cursor:pointer;text-decoration:underline dotted rgba(255,255,255,.35);text-underline-offset:3px}",
    ".bpa-root .bpa-avail:hover{color:var(--bpa-acc)}",
    /* ---- v0.42: simple payment status ---- */
    ".bpa-done .bpa-note{margin-top:10px}",
    /* ---- v0.45: fiat sign in the withdraw amount ---- */
    ".bpa-root .bpa-fld .bpa-pre{position:absolute;left:14px;top:50%;transform:translateY(-50%);font-family:var(--bpa-fb);font-size:22px;color:var(--bpa-slate-d);pointer-events:none}",
    ".bpa-root .bpa-fld.pre .bpa-input{padding-left:36px}",
    ".bpa-root.L-sheet .bpa-fld .bpa-pre{font-size:20px}",
    /* ---- v0.46: wallet redesign (Deposit / Withdraw), phone first ---- */
    ".bpa-root .bpa-wtabs{display:flex;gap:4px;padding:4px;border-radius:10px;background:var(--bpa-bg);border:1px solid var(--bpa-line)}",
    ".bpa-root .bpa-wtabs button,.bpa-root .bpa-wtabs button:hover{flex:1;height:34px;border:0;border-radius:7px;background:none;box-shadow:none;color:var(--bpa-slate-d);font-size:13px}",
    ".bpa-root .bpa-wtabs button:hover{color:#fff}",
    ".bpa-root .bpa-wtabs button svg{display:none}",
    ".bpa-root .bpa-wtabs button.on,.bpa-root .bpa-wtabs button.on:hover{background:var(--bpa-acc);color:#052012}",
    ".bpa-l2{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:18px 2px 8px;font-size:13px;color:var(--bpa-slate-d)}",
    ".bpa-pick .bpa-l2{margin-top:0}",
    ".bpa-l2r{font-size:12px;color:var(--bpa-slate)}",
    ".bpa-l2 .bpa-saved{font-size:12px}",
    ".bpa-cur{display:flex;align-items:center;gap:10px;width:100%;height:56px;padding:0 12px 0 14px;border-radius:10px;background:var(--bpa-card);border:1px solid var(--bpa-line);color:#fff;text-align:left}",
    "button.bpa-cur{cursor:pointer}button.bpa-cur:hover{border-color:#2F5070}",
    ".bpa-cur .bpa-cn small{font-size:12px;letter-spacing:0}",
    ".bpa-cur-r{display:flex;flex-direction:column;align-items:flex-end;min-width:0;line-height:1.25}",
    ".bpa-cur-r b{font-family:var(--bpa-fb);font-weight:normal;font-size:14px;color:#fff;white-space:nowrap}",
    ".bpa-cur-r small{font-size:12px;color:var(--bpa-slate);white-space:nowrap}",
    ".bpa-cur>svg{flex:none;width:18px;height:18px;color:var(--bpa-slate-d)}",
    ".bpa-dx{display:flex;flex-direction:column;gap:16px}",
    ".bpa-dx-a{min-width:0;flex:1}",
    ".bpa-ad{display:flex;align-items:center;gap:8px;min-height:54px;padding:7px 7px 7px 14px;border-radius:10px;background:var(--bpa-card);border:1px solid var(--bpa-line)}",
    ".bpa-ad-v{flex:1;min-width:0;word-break:break-all;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;line-height:1.5;color:var(--bpa-slate-d)}",
    ".bpa-ad-v b{color:#fff;font-weight:600}",
    ".bpa-ad-c{flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border:0;border-radius:8px;background:var(--bpa-acc);color:#052012;cursor:pointer}",
    ".bpa-ad-c:hover{background:var(--bpa-acc-d)}",
    ".bpa-ad-c svg{width:18px;height:18px}",
    ".bpa-dnote{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12.5px;line-height:1.45;color:#FFD9A0}",
    ".bpa-dnote b{color:#fff;font-weight:600}",
    ".bpa-dnote svg{flex:none;width:15px;height:15px;margin-top:2px;color:var(--bpa-warn)}",
    ".bpa-qline{margin-top:10px;font-size:12px;line-height:1.5;color:var(--bpa-slate);text-align:center}",
    ".bpa-dx .bpa-qline,.bpa-qline.left{text-align:left}",
    ".bpa-dx .bpa-qr{flex:none;width:168px;height:168px;margin:0 auto;padding:10px;border-radius:12px}",
    ".bpa-dx-qs{flex:none;width:168px;height:168px;margin:0 auto;border-radius:12px}",
    "@media (min-width:768px){.bpa-dx{flex-direction:row-reverse;align-items:flex-start;gap:18px}.bpa-dx .bpa-qr,.bpa-dx-qs{margin:0;width:152px;height:152px}}",
    ".bpa-twin{display:flex;align-items:center;gap:8px}",
    ".bpa-tw{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:54px;padding:0 12px;border-radius:10px;background:var(--bpa-card);border:1px solid var(--bpa-line);cursor:text}",
    ".bpa-tw:focus-within{border-color:var(--bpa-blue)}",
    ".bpa-tw-s{flex:none;font-family:var(--bpa-fb);font-size:17px;color:var(--bpa-slate-d)}",
    ".bpa-root .bpa-tw .bpa-input{flex:1;min-width:0;width:100%;height:100%;padding:0;border:0;background:none;box-shadow:none;font-family:var(--bpa-fb);font-size:17px}",
    ".bpa-tw-eq{flex:none;color:var(--bpa-slate)}",
    ".bpa-tw .bpa-ci{flex:none}",
    "@media (prefers-reduced-motion:reduce){.bpa-root .bpa-panel,.bpa-ov{transition:none!important}}"
  ].join("\n");

  function injectCSS() {
    if (document.getElementById("bpa-css")) return;
    var s = document.createElement("style");
    s.id = "bpa-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- Toast + copy ---------- */
  var toastEl = null, toastT = 0;
  function toast(msg, err, opt) {
    opt = opt || {};
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "bpa-toast"; document.body.appendChild(toastEl); }
    toastEl.className = "bpa-toast" + (err ? " err" : "") + (opt.onClick ? " act" : "");
    toastEl.innerHTML = (opt.icon || (err ? I.warn : I.check)) + "<span>" + esc(msg) + "</span>" + (opt.act ? '<b class="ta">' + esc(opt.act) + "</b>" : "");
    toastEl.onclick = opt.onClick ? function () { toastEl.classList.remove("show"); opt.onClick(); } : null;
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("show"); toastEl.classList.remove("act"); toastEl.onclick = null; }, opt.ms || 2200);
  }
  function copyText(t) {
    var done = function () { toast(T("Copied to clipboard")); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(done).catch(function () { fallbackCopy(t); done(); });
    }
    fallbackCopy(t); done();
  }
  function fallbackCopy(t) {
    var ta = document.createElement("textarea");
    ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    ta.remove();
  }

  /* ---------- QR (lazy) ---------- */
  var qrP = null;
  function loadQR() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (qrP) return qrP;
    qrP = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = CFG.qrLib; s.async = true;
      s.onload = function () { window.qrcode ? res(window.qrcode) : rej(new Error("qr")); };
      s.onerror = function () { qrP = null; rej(new Error("qr")); };
      document.head.appendChild(s);
    });
    return qrP;
  }
  function fillQRs(scope) {
    var imgs = scope.querySelectorAll("img[data-qr]");
    if (!imgs.length) return;
    loadQR().then(function (qrcode) {
      [].forEach.call(imgs, function (img) {
        if (img.getAttribute("src")) return;
        try { var q = qrcode(0, "M"); q.addData(img.getAttribute("data-qr")); q.make(); img.src = q.createDataURL(6, 0); }
        catch (e) { img.parentNode.style.display = "none"; }
      });
    }).catch(function () { [].forEach.call(imgs, function (img) { img.parentNode.style.display = "none"; }); });
  }

  /* ---------- Shell ---------- */
  var UI = { root: null, panel: null, layout: null, stack: [], anchor: null, open: false };

  function layoutFor(name) {
    if (isMobile()) return "sheet";
    if (name === "balance" || name === "menu" || name === "lang") return "pop";
    if (name === "deposit" || name === "dpick" || name === "dstatus" || name === "withdraw" || name === "wpick" || name === "wpage") return "modal";
    return "drawer";
  }

  function ensureRoot() {
    if (UI.root && document.body.contains(UI.root)) return;
    injectCSS();
    var r = document.createElement("div");
    r.className = "bpa-root";
    r.innerHTML = '<div class="bpa-ov" data-act="close"></div><div class="bpa-panel" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(r);
    UI.root = r;
    UI.panel = r.querySelector(".bpa-panel");
    r.addEventListener("click", onAct);
    r.addEventListener("input", onInput);
    r.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "bpa-wa") e.preventDefault(); });
    r.addEventListener("change", function (e) { var s = e.target; if (s.matches && s.matches("select[data-chg]")) { s.setAttribute("data-v", s.value); act(s.getAttribute("data-chg"), s); } });
    r.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches("[data-enter]")) { e.preventDefault(); act(e.target.getAttribute("data-enter"), e.target); } });
    bindDrag();
  }

  function cur() { return UI.stack[UI.stack.length - 1]; }

  function openView(view, anchor) {
    ensureRoot();
    var lay = layoutFor(view.name);
    if (UI.open && lay === "sheet" && UI.layout === "sheet") {
      UI.stack.push(view);
      render();
      return;
    }
    UI.stack = [view];
    UI.anchor = anchor || null;
    show(lay);
  }
  function show(lay) {
    var r = UI.root;
    var wasOpen = UI.open;
    /* v0.56: the one panel is shared by all layouts. Opening, or switching to another layout, first puts it at
       the new layout's own closed position with transitions off, so it never animates in from where the
       previous layout left it (a modal flying in from the drawer's side, etc.) */
    var enter = !wasOpen || UI.layout !== lay;
    UI.layout = lay;
    if (!wasOpen || !VISIT) visitStart();
    r.className = "bpa-root L-" + lay;
    UI.panel.style.cssText = enter ? "transition:none!important" : "";
    render();
    position();
    if (enter) { void UI.panel.offsetWidth; UI.panel.style.removeProperty("transition"); }
    r.classList.add("open");
    UI.open = true;
    document.documentElement.classList.toggle("bpa-lock", lay !== "pop");
    syncHtml();
  }
  function position() {
    if (UI.layout !== "pop" || !UI.anchor) return;
    var rc = UI.anchor.getBoundingClientRect();
    UI.panel.style.top = Math.round(rc.bottom + 10) + "px";
    UI.panel.style.right = Math.max(12, Math.round(window.innerWidth - rc.right)) + "px";
  }
  function close() {
    if (!UI.open) return;
    visitEnd();
    UI.open = false;
    UI.root.classList.remove("open");
    document.documentElement.classList.remove("bpa-lock");
    UI.stack = [];
    syncHtml();
  }
  function back() {
    if (UI.stack.length > 1) { UI.stack.pop(); render(); }
    else close();
  }
  function syncHtml() {
    var v = UI.open && cur();
    document.documentElement.classList.toggle("bpa-open-balance", !!(v && v.name === "balance"));
  }

  function rr(view) { if (UI.open && (!view || view === cur())) render(); }

  /* usage events of one open-to-close visit (v0.52). The view code is the top of the stack: name, _tab for the wallet
     and account pages, _step for withdraw; the container follows the view (on phones every view is a sheet) */
  var VISIT = null, openEntry = null, closeHow = null, ADDR_AT = {};
  function viewCode(v) {
    if (!v) return null;
    if (v.name === "page" || v.name === "wpage") return v.name + "_" + (v.tab || "");
    if (v.name === "withdraw") return "withdraw_" + (v.step === "done" && v.sent ? "done" : v.step === "review" ? "review" : D.methods && D.bal && v._fresh && !withdrawCoins().length ? "empty" : "form");
    return v.name;
  }
  function containerOf(v) {
    var n = v && v.name;
    if (n === "balance") return "balance_popup";
    if (n === "menu") return "account_popup";
    if (n === "page") return "account_drawer";
    return /^(deposit|dpick|dstatus|withdraw|wpick|wpage)$/.test(n || "") ? "wallet" : null;
  }
  /* one event; wid, container and view are added while a visit is open; empty values are left out */
  function track(type, props, cols, now) {
    if (!CFG.eventsApi) return;
    try {
      var p = props || {}, c = cols || {}, v = VISIT && cur();
      if (VISIT) { p.wid = VISIT.wid; if (!p.container) p.container = containerOf(v); if (!p.view) p.view = viewCode(v); }
      Object.keys(p).forEach(function (k) { if (p[k] == null) delete p[k]; });
      Object.keys(c).forEach(function (k) { if (c[k] == null) delete c[k]; });
      TRK.ev(type, p, c);
      if (now) TRK.flush();
    } catch (e) { /* ignore */ }
  }
  function visitStart() {
    var entry = openEntry || "other";
    if (VISIT && VISIT.hop) { VISIT.hop = false; return; }
    var v = cur();
    VISIT = null;
    if (!v || v.name === "lang") return;
    VISIT = { wid: "w-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), last: null, screens: 0, copied: false, invoice: false, wdSubmit: false, hold: false, wdFormAt: 0 };
    var p = { entry: entry, layout: UI.layout, vw: window.innerWidth || 0 };
    if (D.bal) { balProps(p); track("wallet_open", p); return; }
    /* v0.53: the first open after a page load comes before the balances. Hold wallet_open until they arrive
       (loadBalances), at most 3 s, or until the visit ends; it keeps its open time, container and view */
    var vis = VISIT;
    p.container = containerOf(v); p.view = viewCode(v);
    vis.openWait = { p: p, t: Date.now() };
    /* v0.59: a view that does not load the balances itself (Messages from the bell) would send wallet_open
       without funds / bal_band after 3 s; start the request once the view has started its own loads */
    setTimeout(function () { if (vis.openWait && !D.bal && !balBusy) loadBalances().catch(function () { /* ignore */ }); }, 0);
    setTimeout(function () { openSend(vis); }, 3000);
  }
  function balProps(p) {
    var t = totalFiat();
    p.funds = funded().length > 0;
    p.bal_band = !(t > 0) ? "0" : t < 10 ? "lt10" : t < 100 ? "10_100" : t < 1000 ? "100_1000" : "1000_plus";
  }
  function openSend(vis) {
    var o = vis && vis.openWait;
    if (!o || vis !== VISIT) return;
    vis.openWait = null;
    if (D.bal) balProps(o.p);
    track("wallet_open", o.p, { t: o.t });
  }
  function visitEnd() {
    var how = closeHow || "x";
    closeHow = null;
    if (!VISIT || VISIT.hop) return;
    openSend(VISIT);
    track("wallet_close", { open_ms: Date.now() - VISIT.at, last: VISIT.last || viewCode(cur()), how: how, screens: VISIT.screens,
      copied: VISIT.copied, invoice: VISIT.invoice, wd_submit: VISIT.wdSubmit }, null, true);
    VISIT = null;
  }
  /* wallet_view once a new view has drawn its data (no loading placeholders left) */
  function viewSeen(v) {
    if (!VISIT || !v || v.name === "lang") return;
    var vc = viewCode(v);
    if (vc === VISIT.last || UI.panel.querySelector(".bpa-sk")) return;
    VISIT.last = vc; VISIT.screens++;
    if (vc === "withdraw_form" && !VISIT.wdFormAt) VISIT.wdFormAt = Date.now();
    track("wallet_view", { cur: v.code || v.cur || null, empty: !!UI.panel.querySelector(".bpa-empty") });
  }

  function render() {
    var v = cur();
    if (!v) return;
    CFG.fiat = pickFiat();
    if (!user() && !D.fiatAsk) {
      D.fiatAsk = 1;
      loadUser().then(function () { if (pickFiat() !== CFG.fiat && cur()) render(); }).catch(function () { /* ignore */ });
    }
    var body = UI.panel.querySelector(".bpa-body");
    var keep = body && UI.panel.getAttribute("data-v") === v.name + (v.tab || "") ? body.scrollTop : 0;
    var html = "";
    try { html = (VIEWS[v.name] || VIEWS.menu)(v); }
    catch (e) { html = head(T("Account")) + '<div class="bpa-body"><div class="bpa-empty"><b>' + esc(T("Something went wrong")) + '</b>' + esc(e.message) + "</div></div>"; }
    UI.panel.innerHTML = '<div class="bpa-grab"></div>' + html;
    UI.panel.setAttribute("data-v", v.name + (v.tab || ""));
    UI.panel.classList.toggle("lang", v.name === "lang");
    UI.panel.classList.toggle("pg", v.name === "page");
    UI.panel.classList.toggle("wide", v.name === "deposit" || v.name === "dpick" || v.name === "withdraw" || v.name === "wpick" || v.name === "wpage");
    var nb = UI.panel.querySelector(".bpa-body");
    if (nb && keep) nb.scrollTop = keep;
    UI.root.classList.toggle("full", v.name === "page");
    UI.root.classList.toggle("max", UI.layout === "sheet" && /^(deposit|dpick|dstatus|withdraw|wpick|page|wpage)$/.test(v.name));
    fillQRs(UI.panel);
    fitText(UI.panel);
    fitAddr();
    syncHtml();
    viewSeen(v);
  }

  /* shrink labels that would overflow their button, half a pixel at a time, down to 10px */
  function fitText(scope) {
    [].forEach.call(scope.querySelectorAll(".bpa-btn, .bpa-tab, .bpa-net, .bpa-switch, .bpa-more, .bpa-seg button"), function (el) {
      el.style.fontSize = "";
      if (el.scrollWidth <= el.clientWidth + 1) return;
      var fs = parseFloat(getComputedStyle(el).fontSize) || 14, n = 0;
      while (el.scrollWidth > el.clientWidth + 1 && fs > 10 && n++ < 10) { fs -= 0.5; el.style.fontSize = fs + "px"; }
    });
  }
  function head(title, opts) {
    opts = opts || {};
    var showBack = UI.stack.length > 1 || opts.back;
    return '<div class="bpa-head">' +
      (showBack ? '<button class="bpa-ib" data-act="back" aria-label="' + esc(T("Back")) + '">' + I.back + "</button>" : "") +
      '<div class="bpa-title">' + esc(title) + "</div>" +
      (opts.right || "") +
      '<button class="bpa-ib" data-act="close" aria-label="' + esc(T("Close")) + '">' + I.x + "</button></div>";
  }
  function sk(h, n, gap) {
    var s = "";
    for (var i = 0; i < (n || 1); i++) s += '<div class="bpa-sk" style="height:' + h + "px;margin-bottom:" + (gap == null ? 8 : gap) + 'px"></div>';
    return s;
  }
  function emptyState(icon, title, sub) {
    return '<div class="bpa-empty"><div class="e-i">' + icon + "</div><b>" + esc(title) + "</b>" + esc(sub || "") + "</div>";
  }

  /* Swipe down to close on mobile sheets */
  function bindDrag() {
    var y0 = null, dy = 0, t0 = 0;
    UI.root.addEventListener("pointerdown", function (e) {
      if (UI.layout !== "sheet") return;
      if (!e.target.closest(".bpa-grab, .bpa-head") || e.target.closest("button")) return;
      y0 = e.clientY; dy = 0; t0 = Date.now();
      UI.panel.style.transition = "none";
    });
    window.addEventListener("pointermove", function (e) {
      if (y0 == null) return;
      dy = Math.max(0, e.clientY - y0);
      UI.panel.style.transform = "translateY(" + dy + "px)";
    });
    window.addEventListener("pointerup", function () {
      if (y0 == null) return;
      y0 = null;
      UI.panel.style.transition = "";
      UI.panel.style.transform = "";
      var fast = dy > 40 && Date.now() - t0 < 250;
      if (dy > 110 || fast) close();
    });
  }

  /* ---------- Views ---------- */
  var VIEWS = {};

  /* Profile menu */
  VIEWS.menu = function (v) {
    if (!D.bal) loadBalances().then(function () { rr(v); }).catch(function () { /* ignore */ });
    var u = user();
    if (!u && !v._u) { v._u = 1; loadUser().then(function () { rr(v); }).catch(function () { /* ignore */ }); }
    var name = screenName(u);
    var uid = u && u.userUid;
    var code = activeCode();
    var w = D.bal ? wallet(code) : null;
    var rc = rewardsCount();
    var un = unreadCount();

    var walletCard = D.bal
      ? '<button class="bpa-wcard' + (v.wOpen ? " on" : "") + '" data-act="mwallet" aria-expanded="' + (v.wOpen ? "true" : "false") + '">' + coin(code, 36) +
        '<div><div class="bpa-lbl">' + esc(T("Active wallet")) + '</div><div class="bpa-wamt">' + esc(fmtAmt(w ? w.amount : 0, digitsOf(code))) + " " + esc(code) + "</div>" +
        '<div class="bpa-sub">' + esc(fmtFiat(w ? w.fiat : 0)) + "</div></div>" +
        '<span class="bpa-switch">' + esc(T("Switch")) + " " + I.chev + "</span></button>" + (v.wOpen ? walletPick(v) : "")
      : sk(70, 1, 0);

    return head(T("Account")) +
      '<div class="bpa-body">' +
      '<div class="bpa-id">' + avatar(name, 56) +
      '<div style="min-width:0"><div class="bpa-id-n">' + esc(name) + "</div>" +
      (uid ? '<button class="bpa-chip" data-act="copy" data-v="' + esc(uid) + '">ID ' + esc(uid) + " " + I.copy + "</button>" : "") +
      "</div></div>" +
      walletCard +
      '<div class="bpa-row2"><button class="bpa-btn bpa-pri" data-act="deposit">' + I.down + esc(T("Deposit")) + '</button><button class="bpa-btn bpa-sec" data-act="withdraw">' + I.up + esc(T("Withdraw")) + "</button></div>" +
      '<nav class="bpa-list">' +
      li("page", "profile", I.user, T("Profile")) +
      li("page", "balances", I.wallet, T("Balances")) +
      li("page", "transactions", I.list, T("Transactions")) +
      "</nav>" +
      '<div class="bpa-list">' +
      '<button class="bpa-li" data-act="support"><span class="ic">' + I.chat + '</span>' + esc(T("Live support")) + '<span class="ch">' + I.chev + "</span></button>" +
      '<button class="bpa-li danger" data-act="logout"><span class="ic">' + I.logout + "</span>" + esc(T("Log out")) + "</button>" +
      "</div></div>";
  };
  /* the wallet list shown inside the account menu (funded first, empty ones behind a toggle) */
  function walletPick(v) {
    var act = activeCode(), f = funded(), e = empty();
    var h = f.map(function (w) {
      return '<button class="bpa-crow' + (w.code === act ? " on" : "") + '" data-act="setcur" data-v="' + esc(w.code) + '">' + coin(w.code, 30) +
        '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(w.code) + "</small></span>" +
        '<span class="bpa-cv"><b>' + esc(fmtAmt(w.amount, w.digits)) + "</b><small>" + esc(fmtFiat(w.fiat)) + "</small></span>" +
        (w.code === act ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
    }).join("");
    if (e.length) {
      h += '<button class="bpa-more' + (v.showEmpty ? " on" : "") + '" data-act="toggleEmpty">' + esc(v.showEmpty ? T("Hide empty wallets") : T("Show {n} empty wallets", { n: e.length })) + " " + I.chev + "</button>";
      if (v.showEmpty) h += '<div class="bpa-grid">' + e.map(function (w) {
        return '<button class="bpa-tile' + (w.code === act ? " on" : "") + '" data-act="setcur" data-v="' + esc(w.code) + '">' + coin(w.code, 26) +
          '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(w.code) + "</small></span>" + (w.code === act ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
      }).join("") + "</div>";
    }
    return '<div class="bpa-wlist">' + (h || emptyState(I.wallet, T("No funds yet"), T("Make your first deposit to start playing."))) + "</div>";
  }
  /* step number as an icon. Text digits in the site font (Aeonik) sit high in their box, so a number in a circle never
     looks centred; here the digit is placed by its own height (digits are ~0.72em tall: baseline = centre + 0.36em) */
  function stepNo(n) {
    return '<svg class="n" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.75" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.5"/>' +
      '<text x="12" y="16.3" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="12" fill="currentColor">' + n + "</text></svg>";
  }
  function li(actn, val, icon, label, badge) {
    return '<button class="bpa-li" data-act="' + actn + '" data-v="' + val + '"><span class="ic">' + icon + "</span>" + esc(label) +
      '<span class="ch">' + (badge || "") + I.chev + "</span></button>";
  }

  /* Balance switcher */
  VIEWS.balance = function (v) {
    if (!D.bal || v._fresh !== true) {
      v._fresh = true;
      loadBalances(true).then(function () { rr(v); }).catch(function () { if (!D.bal) { v._err = true; rr(v); } });
    }
    if (!D.bal) return head(T("Balance")) + '<div class="bpa-body">' + (v._err ? emptyState(I.warn, T("Could not load balances"), T("Try again in a moment.")) : sk(52, 1, 14) + sk(64, 3)) + "</div>";
    var act = activeCode();
    var f = funded(), e = empty();
    var rows = f.length ? f.map(function (w) {
      return '<button class="bpa-crow' + (w.code === act ? " on" : "") + '" data-act="setcur" data-v="' + esc(w.code) + '">' + coin(w.code, 34) +
        '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(w.code) + "</small></span>" +
        '<span class="bpa-cv"><b>' + esc(fmtAmt(w.amount, w.digits)) + "</b><small>" + esc(fmtFiat(w.fiat)) + "</small></span>" +
        (w.code === act ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
    }).join("") : emptyState(I.wallet, T("No funds yet"), T("Make your first deposit to start playing."));

    var emptyBlock = "";
    if (e.length) {
      emptyBlock = '<button class="bpa-more' + (v.showEmpty ? " on" : "") + '" data-act="toggleEmpty">' +
        esc(v.showEmpty ? T("Hide empty wallets") : T("Show {n} empty wallets", { n: e.length })) + " " + I.chev + "</button>";
      if (v.showEmpty) {
        emptyBlock += '<div class="bpa-grid">' + e.map(function (w) {
          return '<button class="bpa-tile' + (w.code === act ? " on" : "") + '" data-act="setcur" data-v="' + esc(w.code) + '">' + coin(w.code, 28) +
            '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(w.code) + "</small></span>" +
            (w.code === act ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
        }).join("") + "</div>";
      }
    }
    return head(T("Balance")) +
      '<div class="bpa-body"><div class="bpa-total"><div class="bpa-lbl">' + esc(T("Total balance")) + '</div><div class="v">' + esc(fmtFiat(totalFiat())) + "</div></div>" +
      rows + emptyBlock + "</div>" +
      '<div class="bpa-foot bpa-foot3"><button class="bpa-btn bpa-pri" data-act="deposit">' + I.down + esc(T("Deposit")) + '</button><button class="bpa-btn bpa-sec" data-act="withdraw">' + I.up + esc(T("Withdraw")) + "</button>" +
      '<button class="bpa-btn bpa-sec bpa-wide" data-act="wtxall">' + I.list + esc(T("Transactions")) + "</button></div>";
  };

  /* Deposit */
  function methodFor(code) {
    var arr = D.methods && D.methods[code];
    if (!arr || !arr.length) return null;
    return arr.filter(function (m) { return m.depositEnabled; })[0] || null;
  }
  function networksOf(m) {
    if (m.networksEnabled && m.networks && m.networks.length) return m.networks;
    return [{ code: m.code, displayName: m.displayName || m.name, amountRequired: m.amountRequired }];
  }
  function depositCoins() {
    var codes = Object.keys(D.methods || {}).filter(function (c) { return !hiddenCur(c) && !!methodFor(c); });
    var bal = {};
    funded().forEach(function (w, i) { bal[w.code] = i; });
    return codes.sort(function (a, b) {
      var ba = a in bal ? bal[a] : 999, bb = b in bal ? bal[b] : 999;
      if (ba !== bb) return ba - bb;
      return orderIdx(a) - orderIdx(b);
    });
  }
  function defaultNet(code, nets) {
    var saved = lsGet("bpaNet:" + code);
    var u = user();
    var last = u && u.userSettings && u.userSettings.last_deposit_crypto;
    var pick = nets.filter(function (n) { return n.code === saved; })[0] || nets.filter(function (n) { return n.code === last; })[0];
    return (pick || nets[0]).code;
  }
  function netLabel(n) {
    var s = n.displayName || n.code;
    return s.replace(/^Binance Smart Chain /, "BSC ");
  }
  var addrCache = {};
  function fetchAddress(m, net, code, amount, fresh) {
    var key = code + "|" + net.code + "|" + (amount || 0);
    if (addrCache[key] && !fresh) return Promise.resolve(addrCache[key]);
    /* usage events: dep_address, or dep_invoice for a network that needs an amount (Lightning), when the call settles */
    var t0 = Date.now();
    var done = function (ok, e) {
      var p = { cur: code, net: net.code, ok: ok }, fx = rate(code);
      if (net.amountRequired && fx != null && amount > 0) p.amt_eur = Math.round(amount * fx * 100) / 100;
      track(net.amountRequired ? "dep_invoice" : "dep_address", p, { ms: Date.now() - t0, http: e && e.status || null });
      if (!ok) track("dep_error", { cur: code, net: net.code, err: "dialog_failed" });
      else if (net.amountRequired && VISIT) VISIT.invoice = true;
    };
    return api("GET", "/payments/deposit/context/" + encodeURIComponent(m.provider) + "/" + encodeURIComponent(m.code) + "/" + encodeURIComponent(code))
      .catch(function () { track("dep_error", { cur: code, net: net.code, err: "context_failed" }); return {}; })
      .then(function (ctx) {
        return api("POST", "/payments/payment-dialog/" + encodeURIComponent(m.provider), {
          type: "DEPOSIT", currencyCode: code, method: net.code, reuseAddressIfPossible: !fresh, amount: amount || 0
        }).then(function (dlg) {
          var r = { ctx: ctx || {}, dlg: dlg || {} };
          if (!net.amountRequired) addrCache[key] = r;
          done(true);
          return r;
        }, function (e) { done(false, e); throw e; });
      });
  }
  function addrParts(a) {
    a = String(a);
    if (a.length < 16) return "<b>" + esc(a) + "</b>";
    return "<b>" + esc(a.slice(0, 6)) + "</b>" + esc(a.slice(6, -6)) + "<b>" + esc(a.slice(-6)) + "</b>";
  }

  /* ---------- Payment tracking (deposits and withdrawals) ----------
     The casino records an on-chain deposit as PENDING, with its transaction id, within seconds of it being
     broadcast (BTC tests 20 Oct 2026: recorded 1-4 s after sending, credited after ~2 confirmations), but never
     tells the player. Withdrawals likewise get their transaction id only once the casino sends them.
     While a deposit address or the withdrawal form is on screen, and for an hour after, we watch that currency's
     payment list (/payments/list-projections, deposits and withdrawals together). A new deposit turns the deposit
     panel into its status; a new withdrawal turns the "requested" screen into its status. When the panel is closed,
     toasts say a deposit was detected or credited, or a withdrawal was sent or cancelled.
     State lives in localStorage ("bpaDepWatch") so it survives page changes and reloads. */
  var DEP_STATUSES = ["COMPLETED", "CANCELED", "FAILED", "FAILED_PERMANENTLY", "PENDING", "RESOLVED", "INITIATED", "SETTLING"];
  var PAY_KIND = { dep: /DEPOSIT/i, wd: /WITHDRAW/i };
  var EXPLORER = [
    [/LIGHTNING/i, null],
    [/^BTC$/i, "https://mempool.space/tx/"],
    [/POLYGON/i, "https://polygonscan.com/tx/"],
    [/BSC|BEP|^BNB$/i, "https://bscscan.com/tx/"],
    [/^ETH|ERC/i, "https://etherscan.io/tx/"],
    [/TRX|TRC|TRON/i, "https://tronscan.org/#/transaction/"],
    [/SOL/i, "https://solscan.io/tx/"],
    [/^LTC$/i, "https://litecoinspace.org/tx/"],
    [/^DOGE$/i, "https://blockchair.com/dogecoin/transaction/"],
    [/^XRP$/i, "https://xrpscan.com/tx/"],
    [/^TON$/i, "https://tonviewer.com/transaction/"]
  ];
  /* the payment list says the currency, not the network: use the network the player picked, else the id's shape */
  function guessNet(code, ref) {
    var r = String(ref || "");
    if (code === "uBTC") return /^[0-9a-f]{64}$/i.test(r) ? "BTC" : "BTC_LIGHTNING";
    var saved = lsGet("bpaNet:" + code);
    if (saved) return saved;
    if (/^0x[0-9a-f]{64}$/i.test(r)) return code === "BNB" ? "BNB" : "ETH";
    if (/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(r)) return "SOL";
    if (code === "USDT" || code === "TRX") return "TRX";
    return code;
  }
  /* History rows carry no network: a 0x id can be Ethereum, BSC, Polygon... Blockscan finds the right chain.
     Bitcoin, Solana and Tron ids are recognisable, so they keep their own explorer. */
  function histExplorer(code, ref) {
    var r = String(ref || "");
    if (!r) return null;
    if (/^0x[0-9a-f]{64}$/i.test(r)) return "https://blockscan.com/tx/" + r;
    if (code === "uBTC" || code === "BTC") return explorerUrl(/^[0-9a-f]{64}$/i.test(r) ? "BTC" : "BTC_LIGHTNING", r);
    if (/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(r)) return explorerUrl("SOL", r);
    if (code === "USDT" || code === "TRX") return explorerUrl("TRX", r);
    return explorerUrl(code, r);
  }
  function explorerUrl(net, ref) {
    if (!ref) return null;
    for (var i = 0; i < EXPLORER.length; i++) if (EXPLORER[i][0].test(String(net || ""))) return EXPLORER[i][1] ? EXPLORER[i][1] + encodeURIComponent(ref) : null;
    return null;
  }
  function listPayments(code) {
    return api("POST", "/payments/list-projections", { listRequest: { offset: 0, limit: 10 }, statuses: DEP_STATUSES, currency: code })
      .then(function (j) { return (j && j.items) || []; });
  }
  function dwState() {
    var s = null;
    try { s = JSON.parse(lsGet("bpaDepWatch") || "null"); } catch (e) { s = null; }
    if (!s || !s.w || !s.d) s = { w: [], d: {} };
    var now = Date.now();
    s.w = s.w.filter(function (w) { return w.until > now; });
    Object.keys(s.d).forEach(function (k) { if (now - (s.d[k].seenAt || 0) > 86400000) delete s.d[k]; });
    return s;
  }
  function dwSave(s) { lsSet("bpaDepWatch", JSON.stringify(s)); }
  function payKind(x) { return x.kind || "dep"; }
  function depDone(d) { return /COMPLETED|RESOLVED/.test(d.status || ""); }
  function depFailed(d) { return /FAIL|CANCEL/.test(d.status || ""); }
  function wdSent(d) { return depDone(d) || !!d.ref; }
  function watchPayments(code, net, kind) {
    var s = dwState(), w = s.w.filter(function (x) { return x.code === code && payKind(x) === kind; })[0];
    if (w) { w.until = Date.now() + 3600000; w.net = net; }
    else s.w.push({ code: code, net: net, kind: kind, until: Date.now() + 3600000, base: null });
    dwSave(s);
    depTick(true);
  }
  function watchDeposits(code, net) { watchPayments(code, net, "dep"); }
  /* the newest tracked payment of this kind and currency created since a moment (withdrawal just submitted) */
  function latestPayment(kind, code, since) {
    var s = dwState(), best = null;
    Object.keys(s.d).forEach(function (k) {
      var d = s.d[k];
      if (payKind(d) === kind && d.code === code && (d.created || d.seenAt) >= since && (!best || d.created > best.created)) best = d;
    });
    return best;
  }
  var dwLast = 0, dwBusy = false, depConf = {};
  function depTick(force) {
    if (dwBusy || !active) return;
    var s = dwState(), now = Date.now();
    var pend = Object.keys(s.d).map(function (k) { return s.d[k]; }).filter(function (d) { return !d.over; });
    if (!s.w.length && !pend.length) return;
    var v = UI.open && cur(), fast = v && (v.name === "deposit" || v.name === "dstatus" || v.name === "withdraw");
    if (!force && now - dwLast < (fast ? 8000 : 20000)) return;
    dwLast = now; dwBusy = true;
    var codes = [];
    s.w.concat(pend).forEach(function (x) { if (codes.indexOf(x.code) < 0) codes.push(x.code); });
    Promise.all(codes.map(function (c) {
      return listPayments(c).then(function (list) { return { c: c, list: list }; }).catch(function () { return { c: c, list: null }; });
    })).then(function (res) {
      var s2 = dwState(), events = [];
      res.forEach(function (r) {
        if (!r.list) return;
        ["dep", "wd"].forEach(function (kind) {
          var items = r.list.filter(function (i) { return PAY_KIND[kind].test(String(i.type || "")); });
          var w = s2.w.filter(function (x) { return x.code === r.c && payKind(x) === kind; })[0];
          if (w && !w.base) { w.base = items.map(function (i) { return i.id; }); return; }
          items.forEach(function (i) {
            var d = s2.d[i.id], fresh = false;
            if (!d) {
              if (!w || w.base.indexOf(i.id) > -1) return;
              /* an invoice the player just created (not paid yet) is not a deposit */
              if (kind === "dep" && /^INITIATED$/i.test(String(i.status || "")) && !i.cryptoTxReference) return;
              d = s2.d[i.id] = { id: i.id, kind: kind, code: r.c, net: w.net, seenAt: Date.now() };
              fresh = true;
            }
            d.amount = +i.amount || 0; d.ref = i.cryptoTxReference || d.ref || ""; d.status = String(i.status || ""); d.created = i.created;
            if (r.c === "uBTC") d.net = guessNet(r.c, d.ref); /* on-chain id or Lightning, from the id itself */
            else if (!d.net) d.net = guessNet(r.c, d.ref);
            if (kind === "dep") {
              if (!d.over && (depDone(d) || depFailed(d))) { d.over = true; events.push([depDone(d) ? "done" : "fail", d]); }
              else if (fresh) events.push(["seen", d]);
            } else if (!d.over) {
              /* withdrawals: sent once the casino has a chain id or marks it done; confirmations then come from the explorer */
              if (depFailed(d)) { d.over = true; events.push(["fail", d]); }
              else {
                if (!d.sentSaid && wdSent(d)) { d.sentSaid = true; events.push(["sent", d]); }
                else if (fresh) events.push(["seen", d]);
                if (d.sentSaid && depDone(d)) d.over = true;
              }
            }
          });
        });
      });
      dwSave(s2);
      dwBusy = false;
      events.forEach(function (e) { depEvent(e[0], e[1]); });
      /* redraw only the status screen, or a panel something just happened to: never a form the player is typing in */
      var cv = UI.open && cur();
      if (cv && (cv.name === "dstatus" || events.length && (cv.name === "deposit" || cv.name === "withdraw" && cv.step === "done"))) render();
    }).catch(function () { dwBusy = false; });
  }
  function depAmt(d) { return fmtAmt(d.amount, digitsOf(d.code)) + " " + d.code; }
  var DEP_EV = { seen: "pending", done: "credited", fail: "failed" };
  function depEvent(kind, d) {
    var v = UI.open && cur(), wd = payKind(d) === "wd";
    if (!wd && DEP_EV[kind]) {
      var since = ADDR_AT[d.code] ? Date.now() - ADDR_AT[d.code] : null;
      track("dep_status", { cur: d.code, net: d.net, status: DEP_EV[kind], since_address_ms: since != null && since <= 86400000 ? since : null });
    }
    var showing = v && ((v.name === "dstatus" && v.id === d.id) ||
      (!wd && v.name === "deposit" && v.code === d.code) ||
      (wd && v.name === "withdraw" && v.step === "done" && v.sent && v.sent.code === d.code));
    if (showing && v.name === "deposit") { UI.stack[UI.stack.length - 1] = { name: "dstatus", id: d.id }; render(); }
    if (kind === "done" || kind === "sent" || kind === "fail") loadBalances(true).then(function () { rr(); }).catch(function () { /* ignore */ });
    if (showing || kind === "seen" && wd) return;
    var open = function () { openEntry = "status_toast"; openView({ name: "dstatus", id: d.id }); openEntry = null; };
    var amt = { amt: depAmt(d) };
    if (wd) {
      if (kind === "sent") toast(T("Your {amt} withdrawal has been sent to your wallet.", amt), false, { ms: 9000, act: T("View"), onClick: open });
      else if (kind === "fail") toast(T("Your {amt} withdrawal was cancelled. Contact support if you didn't expect this.", amt), true, { ms: 12000, act: T("View"), onClick: open });
      return;
    }
    if (kind === "seen") toast(T("Deposit of {amt} detected. It's on its way.", amt), false, { ms: 9000, act: T("View"), onClick: open });
    else if (kind === "done") toast(T("{amt} has been credited to your balance.", amt), false, { ms: 9000, act: T("View"), onClick: open });
    else toast(T("Your {amt} deposit could not be completed. Contact support.", amt), true, { ms: 12000 });
  }
  /* live confirmations for Bitcoin from mempool.space (public, CORS-enabled); other chains show the casino's status only */
  function depChain(d) {
    if (d.net !== "BTC" || !/^[0-9a-f]{64}$/i.test(d.ref || "") || (payKind(d) === "dep" && depDone(d))) return;
    var c = depConf[d.id];
    if (c && Date.now() - c.at < 30000) return;
    depConf[d.id] = { at: Date.now(), n: c ? c.n : null };
    fetch("https://mempool.space/api/tx/" + d.ref + "/status").then(function (r) { return r.json(); }).then(function (st) {
      if (!st.confirmed) { depConf[d.id].n = 0; rr(); return; }
      return fetch("https://mempool.space/api/blocks/tip/height").then(function (r) { return r.text(); }).then(function (tip) {
        depConf[d.id].n = Math.max(1, +tip - st.block_height + 1); rr();
      });
    }).catch(function () { /* the explorer link still works */ });
  }
  function txActions(d) {
    var url = explorerUrl(d.net, d.ref);
    if (!url && !d.ref) return "";
    return '<div class="bpa-txid">' +
      (url ? '<a class="bpa-btn bpa-sec" href="' + esc(url) + '" target="_blank" rel="noopener">' + I.search + esc(T("View on blockchain")) + "</a>" : "") +
      (d.ref ? '<button class="bpa-btn bpa-sec' + (url ? " bpa-icon" : "") + '" data-act="copy" data-v="' + esc(d.ref) + '" title="' + esc(T("Copy transaction ID")) + '" aria-label="' + esc(T("Copy transaction ID")) + '">' + I.copy + (url ? "" : esc(T("Copy transaction ID"))) + "</button>" : "") +
      "</div>";
  }
  VIEWS.dstatus = function (v) {
    var d = dwState().d[v.id];
    if (!d) return head(T("Deposit")) + '<div class="bpa-body">' + emptyState(I.warn, T("Nothing here yet"), T("Try again in a moment.")) + "</div>";
    /* one screen the player can close: what happens next, the chain link, pending transactions; no step list */
    var wd = payKind(d) === "wd", amt = depAmt(d), failed = depFailed(d), icon, title, text;
    var ok = wd ? wdSent(d) : depDone(d);
    if (wd) {
      icon = failed ? I.warn : ok ? I.check : I.up;
      title = failed ? T("Withdrawal cancelled") : ok ? T("Withdrawal sent") : /SETTLING/.test(d.status || "") ? T("Withdrawal approved") : T("Withdrawal requested");
      text = failed ? T("Your {amt} withdrawal was cancelled. Contact support if you didn't expect this.", { amt: amt })
        : ok ? T("{amt} has been sent to your wallet.", { amt: amt })
          : T("We're processing your {amt} withdrawal. It's usually sent within minutes.", { amt: amt });
    } else {
      icon = failed ? I.warn : ok ? I.check : I.down;
      title = failed ? T("Deposit failed") : ok ? T("Deposit credited") : T("Your deposit is on its way");
      text = failed ? T("Your {amt} deposit could not be completed. Contact support.", { amt: amt })
        : ok ? T("{amt} has been added to your balance.", { amt: amt })
          : T("We've seen {amt} on the network. It's added to your balance automatically once it's confirmed, usually within minutes.", { amt: amt });
    }
    var waiting = !ok && !failed;
    var foot = !wd && (ok || failed) ? '<button class="bpa-btn bpa-pri" style="width:100%" data-act="close">' + esc(ok ? T("Start playing") : T("Done")) + "</button>" +
        (ok ? '<button class="bpa-link bpa-again" data-act="deposit">' + esc(T("Deposit again")) + "</button>" : "")
      : '<div class="bpa-row2"><button class="bpa-btn bpa-sec" data-act="wtxp">' + I.list + esc(waiting ? T("Pending transactions") : T("Transactions")) + '</button><button class="bpa-btn bpa-pri" data-act="close">' + esc(waiting ? T("Close") : T("Done")) + "</button></div>";
    return head(wd ? T("Withdraw") : T("Deposit")) + '<div class="bpa-body"><div class="bpa-done" style="padding-bottom:4px">' +
      '<div class="bpa-done-i ' + (ok ? "ok" : "wait") + '">' + icon + "</div><b>" + esc(title) + "</b><p>" + esc(text) + "</p>" +
      (waiting ? '<div class="bpa-note">' + esc(T("You can close this window. We'll let you know when it arrives.")) + "</div>" : "") + "</div>" +
      txActions(d) + '<div style="margin-top:14px">' + foot + "</div></div>";
  };

  /* Network choice: chips; on phones with more than two networks a native select, as long names don't fit in chips */
  /* currency row (Stake-like): icon, code and name, a right side (balance), a down chevron when it opens a picker */
  function curRow(code, actName, right) {
    var tag = actName ? "button" : "div";
    return "<" + tag + ' class="bpa-cur"' + (actName ? ' type="button" data-act="' + actName + '"' : "") + ">" + coin(code, 30) +
      '<span class="bpa-cn"><b>' + esc(code) + "</b><small>" + esc(coinName(code)) + "</small></span>" +
      (right ? '<span class="bpa-cur-r">' + right + "</span>" : "") + (actName ? I.chevD : "") + "</" + tag + ">";
  }
  function netPick(nets, net, actName, tail) {
    if (isMobile() && nets.length > 2) {
      return '<label class="bpa-netsel"><select data-chg="' + actName + '" aria-label="' + esc(T("Network")) + '">' + nets.map(function (n) {
        return '<option value="' + esc(n.code) + '"' + (n.code === net.code ? " selected" : "") + ">" + esc(netLabel(n) + (tail ? tail(n, true) : "")) + "</option>";
      }).join("") + "</select>" + I.chev + "</label>";
    }
    return '<div class="bpa-nets">' + nets.map(function (n) {
      return '<button class="bpa-net' + (n.code === net.code ? " on" : "") + (nets.length === 1 ? " only" : "") + '" data-act="' + actName + '" data-v="' + esc(n.code) + '">' + esc(netLabel(n)) + (tail ? tail(n, false) : "") + "</button>";
    }).join("") + "</div>";
  }

  /* v0.70: the platform's KYC gate (RW, 10 Nov 2026): kycFunctions contain the function (or ALL) and kycStatus is
     not VERIFIED. Blocked: hand over to the platform's cashier on that tab (its message and MetaMap flow); if that
     cannot open, our own message. Player not known yet: load first, never guess. */
  /* v0.72: Profile > Security > Verify account (RW, 10 Nov 2026) */
  function kycRow(u) {
    if (!CFG.kycRow) return "";
    var st = u && u.kycStatus, f = (u && u.kycFunctions) || [], cell;
    if (st === "VERIFIED") cell = '<span class="bpa-badge vf">' + I.check + esc(T("Verified")) + "</span>";
    else if (!f.length) return "";
    else if (st === "PENDING" || st === "REVIEW_NEEDED") cell = '<span class="bpa-badge off">' + esc(T("In review")) + "</span>";
    else if (st === "REJECTED") cell = '<button class="bpa-btn bpa-sec sm" data-act="support">' + esc(T("Contact support")) + "</button>";
    else cell = '<button class="bpa-btn bpa-pri sm" data-act="kycgo">' + esc(T("Verify")) + "</button>";
    /* title only since v0.86 (RW, 15 Nov 2026): no line under it */
    return '<div class="bpa-prow"><div class="k"><b>' + esc(T("Verify account")) + '</b></div><div class="v">' + cell + "</div></div>";
  }
  function kycNeed(fn) {
    var u = user();
    if (!u) return null;
    var f = u.kycFunctions || [];
    return (f.indexOf(fn) > -1 || f.indexOf("ALL") > -1) && u.kycStatus !== "VERIFIED";
  }
  function kycGate(v, fn, title) {
    var need = kycNeed(fn);
    if (need === false) return "";
    if (need === null) {
      if (!v._ku) { v._ku = 1; loadUser().then(function () { rr(v); }).catch(function () { v._kuErr = 1; rr(v); }); }
      return head(T(title)) + '<div class="bpa-body">' + (v._kuErr ? emptyState(I.warn, T(fn === "WITHDRAW" ? "Withdrawal is unavailable" : "Deposit is unavailable"), T("Please try again in a moment.")) : sk(64, 1, 10) + sk(40, 1, 14)) + "</div>";
    }
    if (!v._kyc) {
      v._kyc = 1;
      setTimeout(function () {
        if (cur() !== v) return;
        closeHow = "nav";
        if (dispatch({ type: "@payments/cashier/show", show: true, section: fn })) close();
        else { v._kycNo = 1; rr(v); }
      }, 0);
    }
    return head(T(title)) + '<div class="bpa-body">' + (v._kycNo
      ? emptyState(I.shield, T("Verify your identity"), T(fn === "WITHDRAW" ? "We need to verify your identity before you can withdraw." : "We need to verify your identity before you can deposit.")) +
        '<button class="bpa-btn bpa-pri" style="margin:14px auto 0;display:flex" data-act="support">' + esc(T("Contact support")) + "</button>"
      : sk(64, 1, 10) + sk(40, 1, 14)) + "</div>";
  }
  VIEWS.deposit = function (v) {
    var kg = kycGate(v, "DEPOSIT", "Deposit");
    if (kg) return kg;
    if (!D.methods || !D.bal) {
      if (!v._l) {
        v._l = 1;
        Promise.all([loadMethods(), loadBalances()]).then(function () { rr(v); }).catch(function () { v._err = 1; track("dep_error", { err: "unavailable" }); rr(v); });
      }
      return head(T("Wallet")) + wtabs("deposit") + '<div class="bpa-body">' + (v._err ? emptyState(I.warn, T("Deposit is unavailable"), T("Please try again in a moment.")) : sk(64, 1, 10) + sk(40, 1, 14) + sk(300, 1, 0)) + "</div>";
    }
    var coins = depositCoins();
    if (!v.code || coins.indexOf(v.code) < 0) {
      var a = activeCode();
      v.code = coins.indexOf(a) > -1 ? a : (coins.indexOf("USDT") > -1 ? "USDT" : coins[0]);
    }
    var m = methodFor(v.code);
    if (!m) return head(T("Wallet")) + wtabs("deposit") + '<div class="bpa-body">' + emptyState(I.warn, T("No deposit methods"), T("Deposits are not available right now.")) + "</div>";
    var nets = networksOf(m);
    if (!v.net || !nets.some(function (n) { return n.code === v.net; })) v.net = defaultNet(v.code, nets);
    var net = nets.filter(function (n) { return n.code === v.net; })[0];
    var key = v.code + "|" + net.code;
    var w = wallet(v.code);

    var html = '<div class="bpa-pick"><div><div class="bpa-l2">' + esc(T("Currency")) + "</div>" +
      curRow(v.code, "dpick", w && w.amount > 0 ? "<b>" + esc(fmtAmt(w.amount, w.digits)) + "</b>" + (w.fiat != null ? "<small>" + esc(fmtFiat(w.fiat)) + "</small>" : "") : "") + "</div>" +
      '<div><div class="bpa-l2">' + esc(T("Network")) + "</div>" + netPick(nets, net, "dnet") + "</div></div>";

    if (net.amountRequired && !(v.amount > 0)) {
      html += '<div class="bpa-l2">' + esc(T("Amount ({c})", { c: v.code })) + "</div>" +
        '<div class="bpa-field"><input class="bpa-input" id="bpa-amt" inputmode="decimal" placeholder="0.00" data-enter="damt" value="' + (v.amount > 0 ? esc(v.amount) : "") + '">' +
        '<button class="bpa-btn bpa-pri sm" data-act="damt">' + esc(T("Create invoice")) + '</button></div>' +
        '<div class="bpa-qline left" id="bpa-amt-fx">' + esc(amtFx(v.code, v.amount)) + "</div>" +
        '<div class="bpa-qline left">' + esc(T("{net} needs an amount to create a payment request.", { net: netLabel(net) })) + "</div>";
      if (v.loading) html += sk(260, 1, 0);
    } else {
      var rkey = net.amountRequired ? key + "|" + v.amount : key;
      if (v.resKey !== rkey && !v.loading && !v.err) {
        v.loading = true; v.err = null;
        var want = rkey;
        var fresh = !!v.fresh; v.fresh = false;
        fetchAddress(m, net, v.code, net.amountRequired ? v.amount : 0, fresh).then(function (r) {
          v.loading = false; v.res = r; v.resKey = want; rr(v);
          if (fresh) toast(T("New deposit address ready"));
        }).catch(function (e) {
          v.loading = false; v.err = e.status ? T("Error {n}", { n: e.status }) : T("Network error"); v.errKey = want; rr(v);
        });
      }
      if (v.err && v.errKey === rkey) {
        html += '<div class="bpa-addr">' + emptyState(I.warn, T("Could not create an address"), v.err) +
          '<button class="bpa-btn bpa-sec" data-act="dretry">' + I.refresh + esc(T("Try again")) + "</button></div>";
      } else if (v.loading || v.resKey !== rkey) {
        html += '<div class="bpa-l2">' + esc(T("Your {c} deposit address", { c: v.code })) + '</div><div class="bpa-dx"><div class="bpa-dx-a">' + sk(52, 1, 12) + sk(16, 1, 0) + '</div><div class="bpa-sk bpa-dx-qs"></div></div>';
      } else {
        var cc = (v.res.dlg && v.res.dlg.customContext) || {};
        var addr = cc.address || cc.walletAddress || cc.paymentAddress || cc.invoice || cc.paymentRequest || "";
        var tag = cc.destinationTag || cc.tag || cc.memo || "";
        var url = v.res.dlg.redirectUrl || v.res.dlg.url || cc.url || cc.paymentUrl || "";
        var netName = cc.networkName ? cc.networkName + (cc.token ? " (" + cc.token + ")" : "") : netLabel(net);
        v.addr = addr; v.tag = tag;
        var min = v.res.ctx && v.res.ctx.minDeposit;
        var r = rate(v.code);
        if (addr) {
          if (v.watchKey !== key) { v.watchKey = key; watchDeposits(v.code, net.code); if (!ADDR_AT[v.code]) ADDR_AT[v.code] = Date.now(); }
          var facts = [net.amountRequired && v.amount > 0 ? T("Amount") + " " + fmtAmt(v.amount, digitsOf(v.code)) + " " + v.code + (r ? " ≈ " + fmtFiat(v.amount * r) : "") : "",
            min > 0 ? T("Minimum deposit") + " " + fmtAmt(min, digitsOf(v.code)) + " " + v.code : "", r ? "1 " + v.code + " ≈ " + fmtFiat(r) : "", T("Credited after network confirmation")];
          html += '<div class="bpa-l2">' + esc(T("Your {c} deposit address", { c: v.code })) + "</div>" +
            '<div class="bpa-dx"><div class="bpa-dx-a">' +
            '<div class="bpa-ad"><span class="bpa-ad-v">' + addrParts(addr) + '</span><button class="bpa-ad-c" type="button" data-act="copyaddr" title="' + esc(T("Copy address")) + '" aria-label="' + esc(T("Copy address")) + '">' + I.copy + "</button></div>" +
            (tag ? '<div class="bpa-l2">' + esc(T("Destination tag / memo")) + '</div><div class="bpa-ad"><span class="bpa-ad-v">' + esc(tag) + '</span><button class="bpa-ad-c" type="button" data-act="copy" data-v="' + esc(tag) + '" title="' + esc(T("Copy")) + '" aria-label="' + esc(T("Copy")) + '">' + I.copy + "</button></div>" : "") +
            '<div class="bpa-dnote">' + I.warn + "<span>" + TH("Send only {c} on {net} to this address.", { c: "<b>" + esc(v.code) + "</b>", net: "<b>" + esc(netName) + "</b>" }) + (tag ? " " + esc(T("Always include the destination tag.")) : "") + "</span></div>" +
            '<div class="bpa-qline">' + facts.filter(Boolean).map(esc).join(" · ") + "</div></div>" +
            '<div class="bpa-qr"><img data-qr="' + esc(addr) + '" alt="' + esc(T("QR code")) + '"><span class="bpa-qc">' + coin(v.code, 26) + "</span></div></div>" +
            (net.amountRequired && v.amount > 0 ? '<button class="bpa-link bpa-again" data-act="damtreset">' + esc(T("Change amount")) + "</button>" : "") +
            (!net.amountRequired && (net.canReuseAddress || m.canReuseAddress) ? '<button class="bpa-btn bpa-sec" style="margin:12px auto 0;display:flex" data-act="dnewaddr">' + I.bolt + esc(T("Generate new address")) + "</button>" : "");
        } else if (url) {
          html += '<div class="bpa-addr">' + emptyState(I.card, T("Continue to payment"), T("You will be sent to the payment page.")) +
            '<a class="bpa-btn bpa-pri" style="text-decoration:none" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(T("Continue")) + '</a></div>';
        } else {
          html += '<div class="bpa-addr">' + emptyState(I.warn, T("No address returned"), T("Please try another network.")) + "</div>";
        }
      }
    }

    return head(T("Wallet")) + wtabs("deposit") + '<div class="bpa-body">' + html + "</div>";
  };

  VIEWS.dpick = function (v) {
    var coins = depositCoins();
    var sel = v.code;
    var fundedSet = {};
    funded().forEach(function (w) { fundedSet[w.code] = w; });
    var tile = function (c) {
      var w = fundedSet[c];
      return '<button class="bpa-tile' + (c === sel ? " on" : "") + '" data-act="dpicked" data-v="' + esc(c) + '" data-s="' + esc((c + " " + coinName(c)).toLowerCase()) + '">' + coin(c, 30) +
        '<span class="bpa-cn"><b>' + esc(coinName(c)) + "</b><small>" + esc(c) + (w ? " · " + esc(fmtFiat(w.fiat)) : "") + "</small></span>" +
        (c === sel ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
    };
    var withBal = coins.filter(function (c) { return fundedSet[c]; });
    var rest = coins.filter(function (c) { return !fundedSet[c]; });
    return head(T("Choose currency"), { back: true }) +
      '<div class="bpa-body"><label class="bpa-search">' + I.search + '<input id="bpa-q" placeholder="' + esc(T("Search coin")) + '" autocomplete="off" data-filter="1"></label>' +
      (withBal.length ? '<div class="bpa-lbl bpa-grp" style="margin:0 2px 8px">' + esc(T("Your wallets")) + '</div><div class="bpa-grid" style="margin-bottom:14px">' + withBal.map(tile).join("") + "</div>" : "") +
      '<div class="bpa-lbl bpa-grp" style="margin:0 2px 8px">' + esc(T("All currencies")) + '</div><div class="bpa-grid">' + rest.map(tile).join("") + "</div></div>";
  };


  /* Withdraw */
  function wMethodFor(code) {
    var arr = D.methods && D.methods[code];
    if (!arr || !arr.length) return null;
    return arr.filter(function (m) { return m.withdrawEnabled; })[0] || null;
  }
  function withdrawCoins() {
    return funded().map(function (w) { return w.code; }).filter(function (c) { return !!wMethodFor(c); });
  }
  /* saved withdraw addresses: looked up with GET /user/settings/<key> as the platform app does, or saved here (v0.65) */
  var ADDR_SEEN = {}, ADDR_ASK = {};
  function addrParse(raw) {
    if (raw && typeof raw === "object") raw = raw.value != null ? raw.value : raw.settingValue;
    raw = raw == null ? "" : String(raw).trim().replace(/^"|"$/g, "");
    return raw && raw !== "null" ? raw : "";
  }
  function lookupAddr(keys) {
    var k = keys.shift();
    if (!k) return Promise.resolve("");
    if (ADDR_SEEN[k] != null) return ADDR_SEEN[k] ? Promise.resolve(ADDR_SEEN[k]) : lookupAddr(keys);
    /* one request per key, shared by the redraws that ask while it runs */
    if (!ADDR_ASK[k]) ADDR_ASK[k] = api("GET", "/user/settings/" + encodeURIComponent(k)).then(addrParse, function () { return ""; }).then(function (a) {
      ADDR_SEEN[k] = a; delete ADDR_ASK[k]; return a;
    });
    return ADDR_ASK[k].then(function (a) { return a || lookupAddr(keys); });
  }
  function savedAddr(netCode, code) {
    var u = user();
    var raw = (u && u.userSettings && u.userSettings[netCode + "-" + code + "-withdrawAddress"]) || ADDR_SEEN[netCode + "-" + code + "-withdrawAddress"];
    if (!raw) return null;
    var parts = String(raw).split(":");
    /* lightning lnurl / invoices contain no colon; tagged ones are address:tag */
    return parts.length === 2 && parts[1].length < 20 ? { addr: parts[0], tag: parts[1] } : { addr: String(raw), tag: "" };
  }
  var ADDR_RX = [
    [/TRX|TRC/i, /^T[1-9A-HJ-NP-Za-km-z]{33}$/],
    [/ETH|BSC|BEP|POLYGON|ERC/i, /^0x[a-fA-F0-9]{40}$/],
    [/SOL/i, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/],
    [/LIGHTNING/i, /^(lnurl|lnbc|lntb|ln)[0-9a-z]+$|^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i],
    [/^BTC$/i, /^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/],
    [/^LTC$/i, /^(ltc1[02-9ac-hj-np-z]{11,71}|[LM3][1-9A-HJ-NP-Za-km-z]{26,34})$/],
    [/^DOGE$/i, /^[DA9][1-9A-HJ-NP-Za-km-z]{25,34}$/],
    [/^XRP$/i, /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/],
    [/^TON$/i, /^(EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}$|^-?\d:[a-fA-F0-9]{64}$/],
    [/^BNB$/i, /^0x[a-fA-F0-9]{40}$/]
  ];
  function addrCheck(netCode, a) {
    a = String(a || "").trim();
    if (!a) return null;
    for (var i = 0; i < ADDR_RX.length; i++) if (ADDR_RX[i][0].test(netCode)) return ADDR_RX[i][1].test(a);
    return null; /* unknown network: no opinion */
  }
  function ctxNum(ctx, rx) {
    if (!ctx || typeof ctx !== "object") return null;
    var keys = Object.keys(ctx);
    for (var i = 0; i < keys.length; i++) {
      var v = ctx[keys[i]];
      if (rx.test(keys[i]) && typeof v === "number" && isFinite(v) && v > 0 && v < 2147483647) return v;
      if (rx.test(keys[i]) && v && typeof v === "object" && typeof v.amount === "number") return v.amount;
    }
    return null;
  }
  var W_ERR = {
    DECLINED: "The withdrawal was declined. Contact support if this keeps happening.",
    DECLINED_REQUEST_ALREADY_OPEN: "You already have a withdrawal in progress. Wait for it to finish first.",
    DECLINED_NO_DEPOSIT_FOUND: "You need to make a deposit before you can withdraw.",
    DECLINED_NO_TARGET_ADDRESS_SET: "Add the address you want to withdraw to.",
    DECLINED_DEPOSITS_WAITING_TO_CLEAR: "A recent deposit is still confirming. Try again once it has cleared.",
    DECLINED_AMOUNT_TOO_LOW: "The amount is below the minimum withdrawal.",
    DECLINED_BONUS_ACTIVE: "You have an active bonus. Finish or cancel it in the Reward Center to withdraw.",
    DECLINED_KYC_REQUIRED: "This withdrawal needs a quick verification. Contact support to continue.",
    DECLINED_MISSING_AUTH_DATA: "Please confirm your account details before withdrawing.",
    DECLINED_ACCOUNT_BLOCKED: "Your account can't make withdrawals right now. Contact support.",
    OVER_LIMIT: "The amount is over your withdrawal limit.",
    NOT_SUPPORTED: "This network doesn't support withdrawals right now. Try another network.",
    ERROR: "Something went wrong. Please try again."
  };

  /* result screen, built only from what was submitted: after submit the balances reload, and when that coin is no
     longer withdrawable the form below moves to another coin and clears the address (seen 20 Oct: "150.00 USDT is on
     its way to …" for a uBTC withdrawal). Becomes the live status once the casino lists the withdrawal. */
  function wdDone(v) {
    var s = v.sent, ok = s.result === "OK";
    var tracked = ok ? latestPayment("wd", s.code, s.at - 120000) : null;
    if (tracked) return VIEWS.dstatus({ id: tracked.id });
    var amt = fmtAmt(s.amt, digitsOf(s.code)) + " " + s.code;
    var to = s.addr.length > 16 ? s.addr.slice(0, 6) + "…" + s.addr.slice(-6) : s.addr;
    return head(T("Withdraw")) + '<div class="bpa-body"><div class="bpa-done">' +
      '<div class="bpa-done-i ' + (ok ? "ok" : "wait") + '">' + (ok ? I.check : I.mail) + "</div>" +
      "<b>" + esc(ok ? T("Withdrawal requested") : T("Check your email")) + "</b>" +
      "<p>" + esc(ok
        ? (to ? T("{amt} is on its way to {addr}. You can follow it under Transactions, Wallet.", { amt: amt, addr: to })
          : T("We're processing your {amt} withdrawal. It's usually sent within minutes.", { amt: amt }))
        : T("We sent you a confirmation link. Open it to release your {amt} withdrawal.", { amt: amt })) + "</p>" +
      (ok ? '<div class="bpa-note">' + esc(T("You can close this window. We'll let you know when it arrives.")) + "</div>" : "") + "</div>" +
      '<div class="bpa-row2"><button class="bpa-btn bpa-sec" data-act="wtxp">' + I.list + esc(T("Pending transactions")) + '</button><button class="bpa-btn bpa-pri" data-act="close">' + esc(T("Close")) + "</button></div></div>";
  }
  VIEWS.withdraw = function (v) {
    if (v.step === "done" && v.sent) return wdDone(v);
    var kg = kycGate(v, "WITHDRAW", "Withdraw");
    if (kg) return kg;
    if (!D.methods || !D.bal || v._fresh !== true) {
      if (!v._l) {
        v._l = 1;
        Promise.all([loadMethods(), loadBalances(true)]).then(function () { v._fresh = true; rr(v); }).catch(function () { v._err = 1; rr(v); });
      }
      if (!D.methods || !D.bal || !v._fresh) {
        return head(T("Wallet")) + wtabs("withdraw") + '<div class="bpa-body">' + (v._err ? emptyState(I.warn, T("Withdrawal is unavailable"), T("Please try again in a moment.")) : sk(64, 1, 10) + sk(40, 1, 14) + sk(52, 2, 10) + sk(46, 1, 0)) + "</div>";
      }
    }
    if (!user() && !v._u) { v._u = 1; loadUser().then(function () { v.net = null; v.addrKey = null; rr(v); }).catch(function () { /* ignore */ }); }
    var coins = withdrawCoins();
    if (!coins.length) {
      return head(T("Wallet")) + wtabs("withdraw") + '<div class="bpa-body">' + emptyState(I.wallet, T("Nothing to withdraw yet"), T("Your crypto balances will show up here.")) +
        '<button class="bpa-btn bpa-pri" style="width:100%" data-act="deposit">' + I.down + esc(T("Deposit")) + "</button></div>";
    }
    if (!v.code || coins.indexOf(v.code) < 0) v.code = coins.indexOf(activeCode()) > -1 ? activeCode() : coins[0];
    var m = wMethodFor(v.code), nets = networksOf(m), w = wallet(v.code);
    if (!v.net || !nets.some(function (n) { return n.code === v.net; })) {
      var pref = lsGet("bpaWNet:" + v.code);
      var withSaved = nets.filter(function (n) { return savedAddr(n.code, v.code); })[0];
      v.net = (nets.filter(function (n) { return n.code === pref; })[0] || withSaved || nets[0]).code;
    }
    var net = nets.filter(function (n) { return n.code === v.net; })[0];
    var key = v.code + "|" + net.code;
    var needTag = !!(net.destinationTag || m.destinationTag);
    /* as the site's cashier: XRP gets an (optional) destination tag, TON an optional memo */
    var showTag = needTag || net.code === "XRP", showMemo = net.code === "TON";

    if (v.addrKey !== key) {
      var sv = savedAddr(net.code, v.code);
      v.addr = sv ? sv.addr : ""; v.tag = sv ? sv.tag : ""; v.notes = ""; v.saved = !!sv; v.addrKey = key;
      if (!sv) {
        var keys = [net.code + "-" + v.code + "-withdrawAddress"];
        if (m.code && m.code !== net.code) keys.push(m.code + "-" + v.code + "-withdrawAddress");
        lookupAddr(keys.slice()).then(function (a) {
          if (!a || v.addrKey !== key || String(v.addr || "").trim()) return;
          ADDR_SEEN[keys[0]] = a;
          var got = savedAddr(net.code, v.code);
          if (!got) return;
          v.addr = got.addr; v.tag = got.tag; v.saved = true; v._addrSrc = null;
          rr(v);
        });
      }
    }
    v.ctx = v.ctx || {};
    if (!(key in v.ctx)) {
      v.ctx[key] = null;
      api("GET", "/payments/withdraw/context/" + encodeURIComponent(m.provider) + "/" + encodeURIComponent(m.code) + "/" + encodeURIComponent(v.code))
        .then(function (c) { v.ctx[key] = c || {}; rr(v); })
        .catch(function () { v.ctx[key] = {}; rr(v); });
    }
    var ctx = v.ctx[key] || {};
    var min = ctxNum(ctx, /^min/i), max = ctxNum(ctx, /^max/i), fee = ctxNum(ctx, /fee/i);
    var avail = w ? w.amount - (w.bonus || 0) : 0;
    if (max && max < avail) avail = max;
    var dg = digitsOf(v.code);

    if (CFG.sbHoldMin && !v._sbh) { v._sbh = 1; sbHoldLoad(true).then(function () { rr(v); }); }
    var hold = sbHoldLeft();
    if (CFG.depWagerX && v._dwc !== v.code) { v._dwc = v.code; dwLoad(v.code, true).then(function () { rr(v); }); }
    var dw = CFG.depWagerX && DW[v.code] && DW[v.code].at ? DW[v.code].res : null;

    /* ----- review screen ----- */
    if (v.step === "review") {
      bonLoad(v);
      var bbox = bonBox(v);
      var recv = fee ? Math.max(0, v.amt - fee) : v.amt;
      var bad = addrCheck(net.code, v.addr) === false;
      return head(T("Confirm withdrawal"), { back: true }) + '<div class="bpa-body">' +
        '<div class="bpa-review"><div class="bpa-lbl">' + esc(T("You withdraw")) + '</div><div class="amt">' + coin(v.code, 30) + esc(fmtAmt(v.amt, dg)) + " <small>" + esc(v.code) + "</small></div>" +
        '<div class="bpa-sub">' + esc(fmtFiat(toFiat(v.code, v.amt))) + "</div></div>" +
        '<div class="bpa-kv">' +
        "<div><span>" + esc(T("Network")) + "</span><b>" + esc(netLabel(net)) + "</b></div>" +
        "<div><span>" + esc(T("To address")) + "</span><b class=\"mono\">" + addrParts(v.addr) + "</b></div>" +
        (v.tag ? "<div><span>" + esc(T("Destination tag")) + "</span><b>" + esc(v.tag) + "</b></div>" : "") +
        (v._showMemo && v.notes ? "<div><span>" + esc(T("Memo (optional)")) + "</span><b>" + esc(v.notes) + "</b></div>" : "") +
        (fee ? "<div><span>" + esc(T("Network fee")) + "</span><b>" + esc(fmtAmt(fee, dg)) + " " + esc(v.code) + "</b></div><div><span>" + esc(T("You receive")) + "</span><b>" + esc(fmtAmt(recv, dg)) + " " + esc(v.code) + "</b></div>" : "") +
        "</div>" +
        '<div class="bpa-warn' + (bad ? " bad" : "") + '">' + I.warn + "<div>" +
        (bad ? "<b>" + esc(T("This address doesn't look like a {net} address.", { net: netLabel(net) })) + "</b> " : "") +
        esc(T("Double check the address and the network. Crypto sent to the wrong address can't be recovered.")) + "</div></div>" +
        (bbox || (v.err ? '<div class="bpa-errbox">' + esc(v.err) + "</div>" : "")) +
        (hold ? sbHoldBox(hold) : "") + (dw ? (CFG.depWagerWarn ? dwWarn(v.code, dw, v) : dwBox(v.code, dw)) : "") +
        '<div class="bpa-row2"><button class="bpa-btn bpa-sec" data-act="back">' + esc(T("Edit")) + '</button>' +
        '<button class="bpa-btn bpa-pri grow" data-act="wsubmit"' + (v.sending || hold || (dw && !CFG.depWagerWarn) || bonBlock(v) ? " disabled" : "") + ">" + (hold ? TH("Available in {t}", { t: "<span data-sbh>" + sbHoldClock(hold) + "</span>" }) : esc(v.sending ? T("Sending…") : T("Confirm withdrawal"))) + "</button></div></div>";
    }

    /* ----- form ----- */
    if (v.watchKey !== key) { v.watchKey = key; watchPayments(v.code, net.code, "wd"); }
    var chk = addrCheck(net.code, v.addr);
    var fx = rate(v.code);
    var h = '<div class="bpa-pick"><div><div class="bpa-l2">' + esc(T("Currency")) + "</div>" +
      curRow(v.code, coins.length > 1 ? "wpick" : "", "<b>" + esc(fmtAmt(avail, dg)) + "</b>" + (fx ? "<small>" + esc(fmtFiat(avail * fx)) + "</small>" : "")) + "</div>" +
      '<div><div class="bpa-l2">' + esc(T("Network")) + "</div>" + netPick(nets, net, "wnet") + "</div></div>";
    h += '<div class="bpa-l2"><span>' + esc(T("{net} address", { net: netLabel(net) })) + "</span>" + (v.saved ? '<span class="bpa-saved">' + esc(T("Saved address")) + "</span>" : "") + "</div>" +
      '<div class="bpa-fld"><textarea class="bpa-input bpa-addrin" id="bpa-wa" data-bind="addr" rows="1" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="' + esc(T("Paste your {c} address", { c: v.code })) + '">' + esc(v.addr) + '</textarea>' +
      '<button class="bpa-fbtn" data-act="wpaste">' + esc(T("Paste")) + '</button></div>' +
      '<div class="bpa-hint" id="bpa-wa-hint">' + addrHint(chk, net) + "</div>";
    if (showTag) {
      h += '<div class="bpa-l2">' + esc(T("Destination tag")) + '</div>' +
        '<input class="bpa-input" style="width:100%" id="bpa-wt" data-bind="tag" inputmode="numeric" autocomplete="off" placeholder="' + esc(needTag ? T("Required by most exchanges") : T("Destination tag (optional)")) + '" value="' + esc(v.tag) + '">';
    }
    if (showMemo) {
      h += '<div class="bpa-l2">' + esc(T("Memo (optional)")) + '</div>' +
        '<input class="bpa-input" style="width:100%" id="bpa-wm" data-bind="notes" autocomplete="off" placeholder="' + esc(T("Memo (optional)")) + '" value="' + esc(v.notes || "") + '">';
    }
    /* amount: two linked fields, EUR = coin (the one typed in is the source) */
    if (v.inFiat == null) v.inFiat = true;
    var cA = wAmt(v), cdg = Math.min(dg, 8), fStr, cStr;
    if (v.inFiat && fx) { fStr = v.amtStr || ""; cStr = cA > 0 ? String(+cA.toFixed(cdg)) : ""; }
    else { cStr = v.amtStr || ""; fStr = fx && cA > 0 ? String(Math.floor(cA * fx * 100) / 100) : ""; }
    h += '<div class="bpa-l2"><span>' + esc(T("Amount")) + '</span><span class="bpa-l2r">' + esc(T("Available")) + ' <button class="bpa-avail" type="button" data-act="wpct" data-v="100" title="' + esc(T("Max")) + '">' + esc(fmtAmt(avail, dg) + " " + v.code) + "</button></span></div>" +
      '<div class="bpa-twin">' +
      (fx ? '<label class="bpa-tw"><span class="bpa-tw-s">' + esc(fiatSym()) + '</span><input class="bpa-input" id="bpa-wamt" data-bind="amtF" inputmode="decimal" autocomplete="off" placeholder="0.00" value="' + esc(fStr) + '" aria-label="' + esc(T("Enter amount in {c}", { c: CFG.fiat })) + '"></label><span class="bpa-tw-eq">=</span>' : "") +
      '<label class="bpa-tw">' + coin(v.code, 20) + '<input class="bpa-input" id="bpa-wamtc" data-bind="amtC" inputmode="decimal" autocomplete="off" placeholder="0.00" value="' + esc(cStr) + '" aria-label="' + esc(T("Enter amount in {c}", { c: v.code })) + '"></label></div>' +
      '<div class="bpa-hint" id="bpa-wamt-hint">' + amtHint(v, avail, min, dg) + "</div>";
    if (w && w.bonus > 0) {
      h += '<div class="bpa-warn">' + I.warn + "<div>" + esc(T("{amt} is bonus money and can't be withdrawn until wagering is done.", { amt: fmtAmt(w.bonus, dg) + " " + v.code })) + "</div></div>";
    }
    var wfacts = [min ? T("Minimum") + " " + fmtAmt(min, dg) + " " + v.code : "", fee ? T("Network fee") + " " + fmtAmt(fee, dg) + " " + v.code : ""].filter(Boolean);
    h += (v.err ? '<div class="bpa-errbox">' + esc(v.err) + "</div>" : "") + (dw && !CFG.depWagerWarn ? dwBox(v.code, dw) : "") +
      '<div class="bpa-go"><button class="bpa-btn bpa-pri" style="width:100%" data-act="wreview"' + (dw && !CFG.depWagerWarn ? " disabled" : "") + ">" + esc(T("Withdraw")) + "</button>" +
      (wfacts.length ? '<div class="bpa-qline">' + wfacts.map(esc).join(" · ") + "</div>" : "") + "</div>";
    v._min = min; v._avail = avail; v._fee = fee; v._net = net; v._m = m; v._needTag = needTag; v._showTag = showTag; v._showMemo = showMemo;
    return head(T("Wallet")) + wtabs("withdraw") + '<div class="bpa-body">' + (hold ? sbHoldBox(hold) : "") + h + "</div>";
  };
  function addrHint(chk, net) {
    if (chk === false) return '<span class="bad">' + I.warn + esc(T("This doesn't look like a {net} address", { net: netLabel(net) })) + "</span>";
    return "";
  }
  /* the crypto amount meant by the amount field: typed in the coin, or in EUR at the current rate (rounded down,
     so the converted amount never exceeds what was asked); "Max" in EUR means exactly the available balance */
  function wAmt(v) {
    var n = parseFloat(String(v.amtStr || "").replace(",", "."));
    if (!(n > 0)) return n;
    var fx = rate(v.code);
    if (!(v.inFiat && fx)) return n;
    if (v.amtMax) return v._avail || 0;
    var f = Math.pow(10, Math.min(digitsOf(v.code), 8));
    return Math.floor(n / fx * f) / f;
  }
  function amtHint(v, avail, min, dg) {
    var n = wAmt(v);
    if (!(n > 0)) return "";
    if (n > avail + 1e-12) return '<span class="bad">' + I.warn + esc(T("More than your available balance")) + "</span>";
    if (min && n < min) return '<span class="bad">' + I.warn + esc(T("Minimum is {v}", { v: fmtAmt(min, dg) + " " + v.code })) + "</span>";
    return "";
  }
  VIEWS.wpick = function (v) {
    var act = v.code;
    return head(T("Withdraw from"), { back: true }) + '<div class="bpa-body">' + withdrawCoins().map(function (c) {
      var w = wallet(c);
      return '<button class="bpa-crow' + (c === act ? " on" : "") + '" data-act="wpicked" data-v="' + esc(c) + '">' + coin(c, 34) +
        '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(c) + "</small></span>" +
        '<span class="bpa-cv"><b>' + esc(fmtAmt(w.amount, w.digits)) + "</b><small>" + esc(fmtFiat(w.fiat)) + "</small></span>" +
        (c === act ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  };
  /* Deposit wagering: a deposit has to be wagered CFG.depWagerX times before it can be withdrawn. Per wallet: the
     deposits since the last withdrawal (a cancelled one does not count), against real-money casino bets and sportsbook
     stakes since the first of those deposits. Newest first, stops once met; when in doubt it does not lock. */
  var DW = {};
  function dwList(code, type, off) {
    return api("POST", "/transaction/list", { offset: off, limit: 100, currency: code, type: type }).then(function (j) { return (j && (j.transactions || j.items)) || []; });
  }
  function dwAmt(x) { var a = x.amount; return Math.abs(+(a && typeof a === "object" ? a.amount : a) || 0); }
  function dwLoad(code, force) {
    if (!CFG.depWagerX || !code) return Promise.resolve(null);
    var c = DW[code] || (DW[code] = {});
    if (c.busy) return c.busy;
    if (!force && c.at && Date.now() - c.at < 30000) return Promise.resolve(c.res);
    var dep = 0, since = 0, cancelled = {}, need = 0, got = 0, open = false;
    function pay(off) {
      return dwList(code, "PAYMENT", off).then(function (items) {
        for (var i = 0; i < items.length; i++) {
          var x = items[i], a = x.attributes || {};
          if (a.TYPE === "WITHDRAWAL_CANCEL") cancelled[a.PAYMENT_ID] = 1;
          else if (a.TYPE === "WITHDRAWAL" && !cancelled[a.PAYMENT_ID]) return;
          else if (a.TYPE === "DEPOSIT") { dep += dwAmt(x); since = +x.timestamp; }
        }
        if (items.length === 100 && off < 200) return pay(off + 100);
      });
    }
    function bets(type, off) {
      return dwList(code, type, off).then(function (items) {
        for (var i = 0; i < items.length; i++) {
          var x = items[i], a = x.attributes || {};
          if (+x.timestamp < since) return;
          if ((a.TYPE === "CASINO_BET" && String(a.BONUS_MONEY) !== "true") || a.TYPE === "SPORTSBOOK_BET") got += dwAmt(x);
          if (got >= need) return;
        }
        if (items.length === 100) { if (off < 900) return bets(type, off + 100); open = true; }
      });
    }
    c.busy = pay(0).then(function () {
      need = dep * CFG.depWagerX;
      if (!need) return;
      return bets("CASINO", 0).then(function () { if (got < need && !open) return bets("SPORTSBOOK", 0); });
    }).then(function () {
      var short = need - got;
      c.res = !open && short >= Math.pow(10, -Math.min(digitsOf(code), 8)) ? { need: need, got: got, left: short } : null;
      c.at = Date.now(); c.busy = null;
      return c.res;
    }, function () { c.res = null; c.at = Date.now(); c.busy = null; return null; });
    return c.busy;
  }
  /* v0.85: the warning (CFG.depWagerWarn), shown on Confirm withdrawal; nothing is blocked */
  function dwWarn(code, r, v) {
    var dg = digitsOf(code), pct = Math.max(0, Math.min(100, Math.floor(100 * r.got / r.need)));
    v._dwShown = true;
    return '<div class="bpa-ww"><div class="bpa-ww-h">' + I.warn + "<div><b>" + esc(T("Your last deposit hasn't been wagered {n}x yet", { n: CFG.depWagerX })) + "</b><p>" +
      esc(T("You can still request a withdrawal, but this withdrawal will go to manual review by our payments team. That takes longer and it may be declined. Wager the rest first for a fast approval.")) + "</p></div></div>" +
      '<div class="bpa-ww-bar"><i style="width:' + pct + '%"></i></div><div class="bpa-ww-s"><span>' +
      TH("Wagered {a} / {b}", { a: "<b>" + esc(fmtAmt(r.got, dg)) + "</b>", b: esc(fmtAmt(r.need, dg) + " " + code) }) + "</span><span>" +
      TH("{x} to go", { x: "<b>" + esc(fmtAmt(r.left, dg) + " " + code) + "</b>" }) + "</span></div></div>";
  }
  function dwBox(code, r) {
    var dg = digitsOf(code), pct = Math.max(0, Math.min(100, Math.floor(100 * r.got / r.need)));
    return '<div class="bpa-dw"><div class="bpa-dw-h"><b>' + esc(T("All deposits need to be wagered {n}x", { n: CFG.depWagerX })) + "</b><span>" + esc(fmtAmt(r.got, dg) + " / " + fmtAmt(r.need, dg) + " " + code) + "</span></div>" +
      '<div class="bpa-dw-bar"><i style="width:' + pct + '%"></i></div><div class="bpa-dw-s">' + esc(T("Wager {x} more to withdraw", { x: fmtAmt(r.left, dg) + " " + code })) + "</div></div>";
  }
  /* Sportsbook hold: support approves a withdrawal only CFG.sbHoldMin minutes after the last winning sportsbook
     settlement (Betby can unsettle in that time). Newest SPORTSBOOK rows per funded wallet; a win is a row that is
     not the bet itself, with an amount above 0 (a lost bet settles with 0). Front-end only; support still checks. */
  var SBH = { until: 0, at: 0, busy: null };
  function sbHoldLeft() {
    if (!CFG.sbHoldMin) return 0;
    return Math.max(0, Math.min(SBH.until - Date.now(), CFG.sbHoldMin * 60000));
  }
  function sbHoldLoad(force) {
    if (!CFG.sbHoldMin) return Promise.resolve(0);
    if (SBH.busy) return SBH.busy;
    if (!force && Date.now() - SBH.at < 20000) return Promise.resolve(sbHoldLeft());
    var codes = funded().map(function (w) { return w.code; }).slice(0, 8);
    SBH.busy = Promise.all(codes.map(function (c) {
      return api("POST", "/transaction/list", { offset: 0, limit: 10, currency: c, type: "SPORTSBOOK" }).then(function (j) {
        var last = 0;
        ((j && (j.transactions || j.items)) || []).forEach(function (x) {
          var a = x.attributes || {}, am = x.amount, n = +(am && typeof am === "object" ? am.amount : am) || 0;
          if (a.TYPE !== "SPORTSBOOK_BET" && n > 0 && +x.timestamp > last) last = +x.timestamp;
        });
        return last;
      }).catch(function () { return 0; });
    })).then(function (ts) {
      var last = Math.max.apply(null, [0].concat(ts));
      SBH.until = last ? last + CFG.sbHoldMin * 60000 : 0; SBH.at = Date.now(); SBH.busy = null;
      return sbHoldLeft();
    });
    return SBH.busy;
  }
  function sbHoldClock(ms) { var t = Math.ceil(ms / 1000); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function sbHoldBox(left) {
    if (VISIT && !VISIT.hold) { var hv = cur(); VISIT.hold = true; track("wd_hold", { left_ms: left, at: hv && hv.step === "review" ? "review" : "form" }); }
    return '<div class="bpa-warn bpa-sbh">' + I.clock + "<div><b>" + TH("Withdrawals open in {t}", { t: "<span data-sbh>" + sbHoldClock(left) + "</span>" }) + "</b><br>" +
      esc(T("After a sports bet is settled, we wait {n} minutes before a withdrawal can go through, in case the result is corrected. You can fill in your withdrawal now.", { n: CFG.sbHoldMin })) + "</div></div>";
  }
  /* live countdown in the open panel; when it runs out the view is drawn again, unlocked */
  function sbHoldTick() {
    var els = UI.root ? UI.root.querySelectorAll("[data-sbh]") : [];
    if (!els.length) return;
    var left = sbHoldLeft();
    /* v0.51: look again every 30 s while it counts down, and once more before unlocking, so a newer win
       restarts the countdown */
    if (!left) {
      if (!SBH.busy) sbHoldLoad(true).then(function (l) { if (!l) render(); });
      return;
    }
    if (!SBH.busy && Date.now() - SBH.at > 30000) sbHoldLoad(true);
    for (var i = 0; i < els.length; i++) els[i].textContent = sbHoldClock(left);
  }
  /* v0.83: cancel a blocking bonus inside the withdrawal (RW, 13 Nov 2026). Active bonuses are listed on the review
     screen; after Nano refuses with DECLINED_BONUS_ACTIVE the open offers are listed too, and Confirm waits for them.
     Cancel calls the same Nano endpoints as the Reward Center. */
  function bonName(c) {
    var l = lang(), tr = (c && c.translations) || [];
    for (var i = 0; i < tr.length; i++) if (tr[i] && tr[i].language === l && tr[i].name) return tr[i].name;
    return (c && c.name) || "";
  }
  function bonItem(x, kind) {
    var c = (x && x.bonusConfig) || {}, cur = x.currency || x.currencyCode || "", amt = +x.totalBonusAmount || 0;
    var t = typeof x.expires === "number" ? x.expires : Date.parse(x.expires || "");
    /* v0.90: an offer (OPEN, not claimed yet) has no bonus money to lose: it is declined, not cancelled */
    return { kind: kind, open: kind === "offer" || String(x.status || "").toUpperCase() === "OPEN", id: x.id, name: bonName(c) || T("Bonus"), amt: amt > 0 && cur ? fmtAmt(amt, digitsOf(cur)) + " " + cur : "",
      exp: isNaN(t) ? "" : new Date(t).toLocaleDateString(LC(), { day: "numeric", month: "short" }) };
  }
  function bonLoad(v, force) {
    if (v._bon && !force) return;
    var b = v._bon = v._bon || { list: null };
    var seq = b.seq = (b.seq || 0) + 1;
    var arr = function (x) { return Array.isArray(x) ? x : (x && (x.content || x.items || x.data)) || []; };
    Promise.all([api("GET", "/bonus/active").catch(function () { return null; }), api("GET", "/bonus/offers").catch(function () { return null; })]).then(function (r) {
      if (seq !== b.seq) return;
      b.list = arr(r[0]).map(function (x) { return bonItem(x, "active"); }).concat(arr(r[1]).map(function (x) { return bonItem(x, "offer"); }))
        .filter(function (x) { return x.id != null; });
      rr(v);
    });
  }
  function bonShown(v) {
    var b = v._bon;
    return b && b.list ? b.list.filter(function (x) { return x.kind === "active" || v.bonBlocked; }) : [];
  }
  function bonBlock(v) { return !!v.bonBlocked && bonShown(v).length > 0; }
  function bonBox(v) {
    var b = v._bon, L = bonShown(v);
    if (!L.length) return b && b.done ? '<div class="bpa-bok">' + I.check + "<div>" + esc(T(b.doneOpen ? "{name} was declined. You can withdraw now." : "{name} was cancelled. You can withdraw now.", { name: b.done })) + "</div></div>" : "";
    var allOpen = L.every(function (x) { return x.open; });
    var rows = L.map(function (x) {
      var k = x.kind + ":" + x.id;
      if (b.conf === k && x.open) return '<div class="bpa-bcf"><b>' + esc(T("Decline {name}?", { name: x.name })) + "</b><p>" +
        esc(T("You have not claimed this offer, so no money is lost. You can't claim it later.")) +
        '</p><div class="bpa-bcr"><button class="bpa-bkeep" data-act="bcno"' + (b.busy ? " disabled" : "") + ">" + esc(T("Keep it")) + '</button><button class="bpa-bkill" data-act="bcyes" data-v="' + esc(k) + '"' + (b.busy ? " disabled" : "") + ">" +
        esc(b.busy ? T("Declining…") : T("Yes, decline")) + "</button></div></div>";
      if (b.conf === k) return '<div class="bpa-bcf"><b>' + esc(T("Cancel {name}?", { name: x.name })) + "</b><p>" +
        esc(x.amt ? T("The {amt} bonus, any winnings made with it and its wagering progress are lost. This can't be undone.", { amt: x.amt }) : T("The bonus, any winnings made with it and its wagering progress are lost. This can't be undone.")) +
        '</p><div class="bpa-bcr"><button class="bpa-bkeep" data-act="bcno"' + (b.busy ? " disabled" : "") + ">" + esc(T("Keep it")) + '</button><button class="bpa-bkill" data-act="bcyes" data-v="' + esc(k) + '"' + (b.busy ? " disabled" : "") + ">" +
        esc(b.busy ? T("Cancelling…") : T("Yes, cancel")) + "</button></div></div>";
      var sub = [x.open ? T("Not claimed") : x.amt ? T("Bonus {amt}", { amt: x.amt }) : "", x.exp ? T("Ends {d}", { d: x.exp }) : ""].filter(Boolean).join(" · ");
      return '<div class="bpa-bn"><span class="bpa-bn-i">' + I.gift + '</span><div class="bpa-bn-m"><div class="bpa-bn-n">' + esc(x.name) + "</div>" + (sub ? '<div class="bpa-bn-s">' + esc(sub) + "</div>" : "") +
        '</div><button class="bpa-bn-x" data-act="bcx" data-v="' + esc(k) + '">' + esc(T(x.open ? "Decline" : "Cancel")) + "</button></div>";
    }).join("");
    return '<div class="bpa-bb"><div class="bpa-bb-h">' + I.warn + "<div><b>" + esc(T(allOpen ? "An unclaimed bonus offer is blocking this withdrawal" : "An active bonus is blocking this withdrawal")) + "</b><p>" +
      esc(T(allOpen ? "You have not claimed it, so declining it costs you nothing: your whole balance stays. You can't claim the offer later." : "Cancel it here to withdraw now. The bonus money and any winnings made with it are lost; the rest of your balance stays.")) + "</p></div></div>" + rows +
      (b.err ? '<div class="bpa-bb-e">' + esc(b.err) + "</div>" : "") +
      '<div class="bpa-bb-rc">' + esc(T(allOpen ? "Want to claim it instead?" : "Want to finish it instead?")) + ' <button class="bpa-bb-l" data-act="rewards">' + esc(T("Open Reward Center")) + "</button></div></div>";
  }
  function bonCancel(v, k) {
    var b = v._bon, x = b && (b.list || []).filter(function (y) { return y.kind + ":" + y.id === k; })[0];
    if (!x || b.busy) return;
    b.busy = true; b.err = null; render();
    api("GET", x.kind === "offer" ? "/bonus/cancel/offer/" + encodeURIComponent(x.id) : "/bonus/cancel/" + encodeURIComponent(x.id)).then(function () {
      b.busy = false; b.conf = null; b.done = x.name; b.doneOpen = x.open;
      b.list = b.list.filter(function (y) { return y !== x; });
      if (!bonShown(v).length) { v.bonBlocked = false; v.err = null; }
      track("wd_bonus_cancel", { kind: x.kind, result: "ok" }, null, true);
      loadBalances(true).then(function () { rr(v); }).catch(function () { /* ignore */ });
      render();
    }).catch(function (e) {
      b.busy = false;
      b.err = T("Could not cancel the bonus. Try again or contact support.");
      track("wd_bonus_cancel", { kind: x.kind, result: "error" }, { http: e && e.status || null }, true);
      render();
    });
  }

  /* v0.90 (RW, 18 Nov 2026): an unclaimed offer gets no bonus warning. Nano refuses the withdrawal while one is
     open, so with no active bonus the offers are declined (the Reward Center's call) and the withdrawal is sent
     again, once. Anything else: the bonus box as before. */
  function wdAutoDecline(v) {
    v._autoDecl = true; v.sending = true; render();
    var arr = function (x) { return Array.isArray(x) ? x : (x && (x.content || x.items || x.data)) || []; };
    var fail = function () { v.sending = false; v.bonBlocked = true; if (v._bon) v._bon.done = null; bonLoad(v, true); v.err = T(W_ERR.DECLINED_BONUS_ACTIVE); render(); };
    Promise.all([api("GET", "/bonus/active"), api("GET", "/bonus/offers")]).then(function (r) {
      var act = arr(r[0]), off = arr(r[1]).filter(function (x) { return x && x.id != null; });
      if (act.length || !off.length) return fail();
      return Promise.all(off.map(function (x) { return api("GET", "/bonus/cancel/offer/" + encodeURIComponent(x.id)); })).then(function () {
        track("wd_bonus_cancel", { kind: "offer", result: "auto", n: off.length }, null, true);
        v.sending = false; submitWithdraw(v);
      });
    }).catch(fail);
  }
  function submitWithdraw(v) {
    var m = v._m, net = v._net;
    if (!m || !net || v.sending) return;
    v.sending = true; v.err = null; render();
    var t0 = Date.now();
    if (VISIT) VISIT.wdSubmit = true;
    var result = function (r, e) {
      track("wd_result", { cur: v.code, net: net.code, result: r, hold_ms: sbHoldLeft(), dw_short: !!(CFG.depWagerX && DW[v.code] && DW[v.code].res), since_tab_ms: VISIT && VISIT.wdFormAt ? Date.now() - VISIT.wdFormAt : null },
        { ms: Date.now() - t0, http: e && e.status || null }, true);
    };
    var body = { type: "WITHDRAWAL", currencyCode: v.code, method: net.code, recipientAddress: String(v.addr).trim(), amount: v.amt };
    if (v._showTag && String(v.tag || "").trim()) body.destinationTag = String(v.tag).trim();
    if (v._showMemo && String(v.notes || "").trim()) body.notes = String(v.notes).trim();
    var settingKey = net.code + "-" + v.code + "-withdrawAddress";
    var settingVal = body.recipientAddress + (body.destinationTag ? ":" + body.destinationTag : "");
    ADDR_SEEN[settingKey] = settingVal;
    api("PUT", "/user/settings/" + encodeURIComponent(settingKey) + "/" + encodeURIComponent(settingVal)).catch(function () { /* non-blocking */ });
    api("POST", "/payments/withdraw/" + encodeURIComponent(m.provider), body).then(function (res) {
      v.sending = false;
      var r = (res && res.result) || "ERROR";
      result(r);
      if (r === "OK" || r === "PENDING_VERIFICATION") {
        v.step = "done"; v.result = r; v.sentAt = Date.now();
        v.sent = { code: v.code, net: net.code, addr: String(v.addr || "").trim(), amt: v.amt, at: v.sentAt, result: r };
        setTimeout(function () { depTick(true); }, 1500);
        UI.stack = [v];
        loadBalances(true).then(function () { rr(v); }).catch(function () { /* ignore */ });
        render();
        return;
      }
      if (r === "DECLINED_BONUS_ACTIVE" && !v._autoDecl) { wdAutoDecline(v); return; } /* v0.90 */
      if (r === "DECLINED_BONUS_ACTIVE") { v.bonBlocked = true; if (v._bon) v._bon.done = null; bonLoad(v, true); }
      v.err = T(W_ERR[r] || W_ERR.ERROR);
      render();
    }).catch(function (e) {
      v.sending = false;
      result(e.status === 403 ? "HTTP_403" : "ERROR", e);
      v.err = e.status === 403 ? T("The site asked for a security check. Reload the page and try again.") : T(W_ERR.ERROR);
      render();
    });
  }

  /* ---------- Captcha (the site's own invisible reCAPTCHA, only when the site requires it) ---------- */
  function captcha(action) {
    var s = S(), rc = s && s.settings && s.settings.settings && s.settings.settings.reCaptchaSettings;
    if (!rc || !rc.enabled || !(rc.actions || []).some(function (a) { return a === action; }) || !window.grecaptcha) return Promise.resolve(null);
    return new Promise(function (res) {
      try { window.grecaptcha.ready(function () { window.grecaptcha.execute(rc.siteKey, { action: action }).then(res, function () { res(null); }); }); }
      catch (e) { res(null); }
    });
  }
  function maskEmail(e) {
    e = String(e || "");
    var p = e.split("@");
    if (p.length !== 2) return e;
    return p[0].slice(0, 1) + "•••" + (p[0].length > 2 ? p[0].slice(-1) : "") + "@" + p[1];
  }
  function sendReset(email) {
    return captcha("recoverPassword").then(function (tok) {
      return api("GET", "/user/recover-password/email/" + encodeURIComponent(email), undefined, tok ? { "x-captcha-token": tok } : null);
    });
  }

  /* ---------- Language picker (same look as the left menu) ---------- */
  var LANGS = [
    ["en", "gb", "English", "English"], ["de", "de", "Deutsch", "German"], ["ja", "jp", "日本語", "Japanese"], ["fr", "fr", "Français", "French"],
    ["nl", "nl", "Nederlands", "Dutch"], ["pt", "pt", "Português", "Portuguese"], ["tr", "tr", "Türkçe", "Turkish"], ["es", "es", "Español", "Spanish"],
    ["ko", "kr", "한국어", "Korean"], ["it", "it", "Italiano", "Italian"], ["el", "gr", "Ελληνικά", "Greek"], ["ar", "sa", "العربية", "Arabic"],
    ["zh", "cn", "中文", "Chinese"], ["cs", "cz", "Čeština", "Czech"], ["ru", "ru", "Русский", "Russian"]
  ];
  function flagUrl(f) { return "https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/flags/1x1/" + f + ".svg"; }
  function curLang() { return (document.documentElement.lang || lang() || "en").slice(0, 2).toLowerCase(); }
  function langInfo(c) { return LANGS.filter(function (l) { return l[0] === c; })[0] || LANGS[0]; }
  VIEWS.lang = function (v) {
    var c = curLang();
    return head(T("Language")) + '<div class="bpa-body"><div class="bpa-grid">' + LANGS.map(function (l, i) {
      var on = l[0] === c;
      return '<button class="bpa-tile bpa-ltile' + (on ? " on" : "") + (v.busy === l[0] ? " busy" : "") + '" data-act="setlang" data-v="' + l[0] + '" lang="' + l[0] + '" style="animation-delay:' + (i * 14) + 'ms">' +
        '<span class="bpa-flag"><img src="' + flagUrl(l[1]) + '" alt="" loading="lazy"></span>' +
        '<span class="bpa-cn"><b>' + esc(l[2]) + "</b><small>" + esc(l[3].toUpperCase()) + "</small></span>" +
        (on ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
    }).join("") + "</div></div>";
  };
  function switchLang(code) {
    var items = document.querySelectorAll(".language-menu-container .dropdown-content .dropdownItem");
    for (var i = 0; i < items.length; i++) {
      if (String(items[i].innerText || "").trim().toUpperCase().indexOf(code.toUpperCase()) === 0) {
        var it = items[i].querySelector(".item") || items[i];
        it.click();
        return;
      }
    }
    var parts = location.pathname.split("/");
    if (/^[a-z]{2}$/i.test(parts[1] || "")) parts[1] = code; else parts.splice(1, 0, code);
    location.href = parts.join("/") + location.search;
  }
  function enhanceLangButton() {
    var btn = document.querySelector(".language-menu-container .dropbtn");
    if (!btn) return;
    var c = curLang(), l = langInfo(c);
    var pill = btn.querySelector(".bpa-lpill");
    if (pill && pill.getAttribute("data-c") === c) return;
    if (pill) pill.remove();
    pill = document.createElement("span");
    pill.className = "bpa-lpill";
    pill.setAttribute("data-c", c);
    pill.innerHTML = '<span class="bpa-flag"><img src="' + flagUrl(l[1]) + '" alt=""></span>';
    pill.setAttribute("title", l[2]);
    pill.setAttribute("aria-label", T("Language") + ": " + l[2]);
    btn.appendChild(pill);
  }

  /* ---------- Login / registration / reset modal facelift ---------- */
  var DOMAINS = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "icloud.com", "live.com", "proton.me", "protonmail.com", "aol.com", "gmx.de", "gmx.net", "web.de", "mail.ru", "yandex.ru", "msn.com", "me.com"];
  function lev(a, b) {
    var m = [], i, j;
    for (i = 0; i <= b.length; i++) m[i] = [i];
    for (j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (b.charAt(i - 1) === a.charAt(j - 1) ? 0 : 1));
    return m[b.length][a.length];
  }
  function suggestEmail(v) {
    var p = String(v || "").trim().toLowerCase().split("@");
    if (p.length !== 2 || !p[0] || !p[1]) return null;
    var d = p[1].replace(/\.(con|cmo|ocm|vom|comm|co)$/, ".com");
    if (DOMAINS.indexOf(d) > -1) return d !== p[1] ? p[0] + "@" + d : null;
    var best = null, bd = 3;
    DOMAINS.forEach(function (x) { var k = lev(d, x); if (k < bd) { bd = k; best = x; } });
    return best && bd <= 2 ? p[0] + "@" + best : null;
  }
  function setNativeValue(el, val) {
    var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    desc.set.call(el, val);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function after(ref, node) { if (ref && ref.parentNode) ref.parentNode.insertBefore(node, ref.nextSibling); }
  var AUTH_SUB = {
    login: "Log in to pick up where you left off.",
    register: "Only an email and a password.",
    recover: "Enter the email on your account and we'll send you a link to set a new password."
  };
  function enhanceAuth() {
    var dlg = document.querySelector(".modal-dialog.user-modal");
    if (!dlg) return;
    var kind = dlg.classList.contains("login-modal") ? "login" : dlg.classList.contains("registration-modal") ? "register" : dlg.classList.contains("recover-modal") ? "recover" : "";
    if (!kind) return;
    var tc = dlg.querySelector(".modal-header .titleContainer");
    if (tc) {
      var sub = tc.querySelector(".bpa-auth-sub");
      if (!sub) { sub = document.createElement("div"); sub.className = "bpa-auth-sub"; tc.appendChild(sub); }
      if (sub.getAttribute("data-k") !== kind) {
        sub.setAttribute("data-k", kind);
        sub.innerHTML = esc(T(AUTH_SUB[kind])) + (kind === "register" && CFG.authPerks && CFG.authPerks.length
          ? '<span class="bpa-perks">' + CFG.authPerks.map(function (p) { return "<span>" + I.check + esc(p) + "</span>"; }).join("") + "</span>" : "");
      }
    }
    var email = dlg.querySelector('input[type="email"], input[name="email"]');
    var pw = dlg.querySelector('input[type="password"], .input-password-wrapper input');
    if (email && !email.getAttribute("data-bpa")) {
      email.setAttribute("data-bpa", "1");
      email.setAttribute("autocomplete", kind === "login" ? "username" : "email");
      email.setAttribute("inputmode", "email");
      email.setAttribute("autocapitalize", "none");
      email.setAttribute("spellcheck", "false");
      email.setAttribute("enterkeyhint", kind === "recover" ? "send" : "next");
      email.addEventListener("blur", function () { showSuggest(email); });
      email.addEventListener("input", function () { var s = email.parentNode.querySelector(".bpa-suggest"); if (s) s.remove(); });
    }
    if (pw && !pw.getAttribute("data-bpa")) {
      pw.setAttribute("data-bpa", "1");
      pw.setAttribute("autocomplete", kind === "login" ? "current-password" : "new-password");
      pw.setAttribute("enterkeyhint", "go");
      var caps = function (e) {
        var on = e.getModifierState && e.getModifierState("CapsLock");
        var holder = pw.closest(".form-group.password") || pw.parentNode;
        var c = holder.parentNode.querySelector(".bpa-caps");
        if (on && !c) { c = document.createElement("div"); c.className = "bpa-caps"; c.innerHTML = I.warn + esc(T("Caps Lock is on")); after(holder, c); }
        if (!on && c) c.remove();
      };
      pw.addEventListener("keydown", caps);
      pw.addEventListener("keyup", caps);
      pw.addEventListener("blur", function () { var c = dlg.querySelector(".bpa-caps"); if (c) c.remove(); });
    }
    if (kind === "login" && pw) {
      var grp = pw.closest(".form-group.password") || pw.parentNode;
      if (!dlg.querySelector(".bpa-forgot")) {
        var row = document.createElement("div");
        row.className = "bpa-forgot-row";
        row.innerHTML = '<button type="button" class="bpa-forgot">' + esc(T("Forgot password?")) + "</button>";
        row.firstChild.addEventListener("click", function (e) {
          e.preventDefault();
          var t = [].filter.call(dlg.querySelectorAll(".modal-footer .text"), function (x) { return /reset|forgot/i.test(x.textContent) || /forgot/i.test(x.parentNode.textContent); })[0];
          if (t) t.click(); else openAuth("recover");
        });
        after(grp, row);
      }
    }
    if (kind === "register" && pw) {
      var holder = pw.closest(".form-group.password") || pw.parentNode;
      var hint = dlg.querySelector(".bpa-pwhint");
      if (!hint) { hint = document.createElement("div"); hint.className = "bpa-pwhint"; after(holder, hint); }
      /* only the next unmet rule, and only once they've started typing */
      var miss = pw.value ? dlg.querySelector(".password-rule.invalid") : null;
      var txt = miss ? String(miss.textContent || "").trim() : "";
      if (hint.textContent !== txt) hint.textContent = txt;
    }
    /* Promo code: the platform's optional "code" switch becomes a discreet expandable row (v0.49); compact field + placeholder (v0.55) */
    function promoPh() {
      [].forEach.call(dlg.querySelectorAll(".bpa-promo-wrap input.form-control"), function (i) {
        var t = dlg.querySelector(".bpa-promo-t");
        if (i.type !== "checkbox" && !i.placeholder && t) i.placeholder = String(t.textContent || "").replace(/\s+/g, " ").trim();
      });
    }
    if (kind === "register") {
      [].forEach.call(dlg.querySelectorAll(".forms-label"), function (lab) {
        var sw = lab.querySelector(".switch__input");
        if (!sw || lab.classList.contains("bpa-promo") || lab.closest(".switch-group")) return;
        lab.classList.add("bpa-promo");
        var wrap = lab.closest(".form-group-container"); if (wrap) wrap.classList.add("bpa-promo-wrap");
        [].slice.call(lab.childNodes).forEach(function (n) { if (n.nodeType === 3) n.parentNode.removeChild(n); });
        var t = document.createElement("span"); t.className = "bpa-promo-t";
        t.innerHTML = TH("Promo Code {opt}", { opt: "<i>(" + esc(T("optional")) + ")</i>" });
        var l = document.createElement("span"); l.className = "bpa-promo-l";
        var c = document.createElement("span"); c.className = "bpa-promo-c";
        c.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
        lab.appendChild(t); lab.appendChild(l); lab.appendChild(c);
        var sync = function () { lab.classList.toggle("bpa-on", !!sw.checked); setTimeout(promoPh, 150); setTimeout(promoPh, 500); };
        sw.addEventListener("change", sync); sync();
      });
      promoPh();
    }
    dlg.setAttribute("data-bpa-kind", kind);
  }
  function showSuggest(input) {
    var old = input.parentNode.querySelector(".bpa-suggest");
    if (old) old.remove();
    var s = suggestEmail(input.value);
    if (!s) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bpa-suggest";
    b.innerHTML = TH("Did you mean {email}?", { email: "<b>" + esc(s) + "</b>" });
    b.addEventListener("mousedown", function (e) { e.preventDefault(); });
    b.addEventListener("click", function (e) { e.preventDefault(); setNativeValue(input, s); b.remove(); input.focus(); });
    input.parentNode.appendChild(b);
  }
  function openAuth(type) {
    var url = location.pathname + "?type=" + type + "&modal=user";
    try { history.pushState({}, "", url); window.dispatchEvent(new PopStateEvent("popstate", { state: {} })); }
    catch (e) { location.href = url; }
  }

  /* Account pages */
  var TABS = [["profile", "Profile", I.user], ["balances", "Balances", I.wallet], ["transactions", "Transactions", I.list], ["messages", "Notifications", I.bellF]];
  VIEWS.page = function (v) {
    var un = unreadCount();
    var tabs = '<div class="bpa-tabs">' + TABS.map(function (t) {
      return '<button class="bpa-tab' + (v.tab === t[0] ? " on" : "") + '" data-act="tab" data-v="' + t[0] + '">' + t[2] + esc(T(t[1])) +
        (t[0] === "messages" && un ? '<span class="bpa-dot red">' + un + "</span>" : "") + "</button>";
    }).join("") + "</div>";
    var title = T({ profile: "Profile", balances: "Balances", transactions: "Transactions", messages: "Notifications" }[v.tab] || "Account");
    var inner = (PAGES[v.tab] || PAGES.profile)(v);
    if (v.tab === "messages" && v.msg) return head(title, { back: true }) + inner;
    if (v.solo) return head(title) + inner;
    return head(title, { back: isMobile() }) + tabs + inner;
  };
  var PAGES = {};

  /* Profile */
  PAGES.profile = function (v) {
    var u = user();
    if (!v._u) { v._u = 1; loadUser().then(function () { rr(v); }).catch(function () { /* ignore */ }); }
    if (!u) return '<div class="bpa-body">' + sk(96, 1, 14) + sk(160, 2, 14) + "</div>";
    if (!D.bal && !v._b) { v._b = 1; loadBalances().then(function () { rr(v); }).catch(function () { /* ignore */ }); }
    if (!D.tokens && !v._t) {
      v._t = 1;
      api("GET", "/token/all").then(function (j) { D.tokens = Array.isArray(j) ? j : []; rr(v); }).catch(function () { D.tokens = []; rr(v); });
    }
    var at = u.attributes || {};
    var name = screenName(u);
    var verified = !!(u.principalVerified || u.emailVerified || u.kycVerified);
    var mfaOn = /enabled|active|verified|on/i.test(String(u.mfaStatus || ""));

    var h = '<div class="bpa-body">';
    h += '<div class="bpa-hero">' + avatar(name, 64) + '<div style="min-width:0;flex:1">';
    if (v.editName) {
      h += '<div class="bpa-lbl">' + esc(T("Screen name")) + '</div><div class="bpa-field" style="margin-top:6px"><input class="bpa-input" id="bpa-sn" maxlength="20" value="' + esc(at.screenName || "") + '" data-enter="savename" autocomplete="off">' +
        '<button class="bpa-btn bpa-pri sm" data-act="savename">' + esc(T("Save")) + '</button></div>' +
        '<div class="bpa-sub" style="margin-top:6px">' + esc(T("Shown to other players in live and multiplayer games.")) + ' <button class="bpa-link" data-act="editname">' + esc(T("Cancel")) + '</button></div>';
    } else {
      h += '<div class="bpa-id-n" style="display:flex;align-items:center;gap:8px">' + esc(name) +
        '<button class="bpa-ib" style="width:28px;height:28px" data-act="editname" aria-label="' + esc(T("Edit screen name")) + '">' + I.pencil + "</button></div>" +
        '<div class="bpa-sub">' + esc(u.email || "") + "</div>" +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
        (u.userUid ? '<button class="bpa-chip" style="margin:0" data-act="copy" data-v="' + esc(u.userUid) + '">ID ' + esc(u.userUid) + " " + I.copy + "</button>" : "") +
        /* Verified / Not verified badge hidden (10 Nov 2026): emailVerified made it show for players without KYC */
        "</div>";
    }
    h += "</div></div>";

    h += '<div class="bpa-sec-t">' + I.shield + esc(T("Security")) + "</div><div class=\"bpa-card\">" +
      '<div class="bpa-prow"><div class="k"><b>' + esc(T("Two-factor authentication")) + '</b><small>' + esc(T("Extra protection for logins and withdrawals.")) + '</small></div><div class="v">' +
      (mfaOn ? '<span class="bpa-badge ok">' + I.check + esc(T("On")) + "</span>" : '<button class="bpa-btn bpa-pri sm" data-act="native" data-v="/account/profile">' + esc(T("Turn on")) + "</button>") +
      "</div></div>" +
      '<div class="bpa-prow"><div class="k"><b>' + esc(T("Password")) + '</b><small>' +
      esc(v.pwSent ? T("Reset link sent to {email}. It can take a minute to arrive, check spam too.", { email: maskEmail(u.email) }) : T("We'll email you a secure link to set a new password.")) + "</small></div><div class=\"v\">" +
      (v.pwSent ? '<span class="bpa-badge ok">' + I.check + esc(T("Sent")) + "</span>"
        : '<button class="bpa-btn bpa-sec sm" data-act="pwreset"' + (v.pwBusy ? " disabled" : "") + ">" + esc(v.pwBusy ? T("Sending…") : T("Reset password")) + "</button>") +
      "</div></div>" + kycRow(u) + "</div>";

    var pc = at.preferredCurrency || "", cb = at.preferredCashbackCurrency || "";
    var showFiat = String(at.displayFiatExchangeIfAvailable) === "true";
    h += '<div class="bpa-sec-t">' + I.sliders + esc(T("Preferences")) + "</div><div class=\"bpa-card\">" +
      prefRow("preferredCurrency", "Default currency", "Wallet selected when you log in.", pc, v) +
      prefRow("preferredCashbackCurrency", "Cashback currency", "Where your cashback is paid.", cb, v) +
      fiatRow(v) +
      '<div class="bpa-prow"><div class="k"><b>' + esc(T("Show value in {f}", { f: CFG.fiat })) + '</b><small>' + esc(T("Show the converted value in the header instead of the coin amount.")) + '</small></div>' +
      '<button class="bpa-tg' + (showFiat ? " on" : "") + '" data-act="togglefiat" aria-label="' + esc(T("Toggle fiat value")) + '"></button></div>' +
      "</div>";

    h += '<div class="bpa-sec-t">' + I.monitor + esc(T("Logged in devices")) + (D.tokens ? " · " + D.tokens.length : "") + "</div>";
    if (!D.tokens) h += sk(56, 2);
    else if (!D.tokens.length) h += '<div class="bpa-card bpa-sub">' + esc(T("No other sessions.")) + "</div>";
    else {
      var shown = v.allDev ? D.tokens : D.tokens.slice(0, 5);
      h += '<div class="bpa-card" style="padding:4px 14px">' + shown.map(function (t) {
        var confirm = v.rmDev === t.id;
        return '<div class="bpa-prow"><div class="k"><b>' + esc(t.device || T("Unknown device")) + "</b><small>" + esc(T("Session {id}", { id: t.id })) + (t.hasExpired ? " · " + esc(T("expired")) : "") + "</small></div>" +
          (confirm
            ? '<div class="v"><button class="bpa-link" data-act="rmdevno">' + esc(T("Keep")) + '</button><button class="bpa-btn bpa-sec sm" style="color:#FF8A8D!important" data-act="rmdevyes" data-v="' + esc(t.id) + '">' + esc(T("Remove")) + '</button></div>'
            : '<button class="bpa-btn bpa-sec sm" data-act="rmdev" data-v="' + esc(t.id) + '">' + esc(T("Remove")) + '</button>') +
          "</div>";
      }).join("") + "</div>" +
        (D.tokens.length > 5 && !v.allDev ? '<button class="bpa-more" data-act="alldev">' + esc(T("Show all {n} devices", { n: D.tokens.length })) + " " + I.chev + "</button>" : "");
    }
    h += "</div>";
    return h;
  };
  function fiatRow(v) {
    var l = fiatList(), f = CFG.fiat, open = v.pick === "preferredFiatExchangeCurrency";
    if (l.length < 2) return "";
    var sym = function (c) { return '<span style="display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;min-width:24px;height:24px;padding:0 4px;box-sizing:border-box;border-radius:12px;background:rgba(127,127,127,.16);font-weight:800;font-size:12px">' + esc(fiatSymOf(c)) + "</span>"; };
    var h = '<div class="bpa-prow"><div class="k"><b>' + esc(T("Fiat currency")) + "</b><small>" + esc(T("Values in your wallet are shown in this currency.")) + "</small></div>" +
      '<button class="bpa-val" data-act="pref" data-v="preferredFiatExchangeCurrency">' + esc(fiatSymOf(f) + " " + f) + I.chev + "</button></div>";
    if (open) {
      h += '<div class="bpa-grid bpa-picker">' + l.map(function (c) {
        return '<button class="bpa-tile' + (c === f ? " on" : "") + '" data-act="setpref" data-f="preferredFiatExchangeCurrency" data-v="' + esc(c) + '">' + sym(c) +
          '<span class="bpa-cn"><b>' + esc(fiatName(c)) + "</b><small>" + esc(c) + "</small></span>" + (c === f ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
      }).join("") + "</div>";
    }
    return h;
  }
  function prefRow(field, label, sub, val, v) {
    var open = v.pick === field;
    var coins = wallets().filter(function (w) { return w.crypto; }).sort(function (a, b) { return orderIdx(a.code) - orderIdx(b.code); });
    var h = '<div class="bpa-prow"><div class="k"><b>' + esc(T(label)) + "</b><small>" + esc(T(sub)) + "</small></div>" +
      '<button class="bpa-val" data-act="pref" data-v="' + field + '">' + (val ? coin(val, 18) + esc(val) : esc(T("Not set"))) + I.chev + "</button></div>";
    if (open) {
      h += '<div class="bpa-grid bpa-picker">' + coins.map(function (w) {
        return '<button class="bpa-tile' + (w.code === val ? " on" : "") + '" data-act="setpref" data-f="' + field + '" data-v="' + esc(w.code) + '">' + coin(w.code, 24) +
          '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(w.code) + "</small></span>" + (w.code === val ? '<span class="bpa-ck">' + I.check + "</span>" : "") + "</button>";
      }).join("") + "</div>";
    }
    return h;
  }

  /* Balances */
  var COLORS = { USDT: "#26A17B", uBTC: "#F7931A", BTC: "#F7931A", ETH: "#8A92B2", SOL: "#9945FF", USDC: "#2775CA", LTC: "#A6A9AA", TRX: "#EF0027", BNB: "#F3BA2F", XRP: "#23292F", DOGE: "#C2A633", TON: "#0098EA", SHIB: "#FFA409", SAND: "#00ADEF" };
  PAGES.balances = function (v) {
    if (!v._b) { v._b = 1; loadBalances(true).then(function () { rr(v); }).catch(function () { /* ignore */ }); }
    if (!D.bal) return '<div class="bpa-body">' + sk(120, 1, 14) + sk(110, 3) + "</div>";
    var tot = totalFiat(), f = funded(), e = empty(), act = activeCode();
    var h = '<div class="bpa-body"><div class="bpa-card" style="margin-bottom:14px"><div class="bpa-lbl">' + esc(T("Total balance")) + '</div>' +
      '<div style="font-family:var(--bpa-fk);font-weight:700;letter-spacing:-.3px;font-size:28px;line-height:1.1;margin:4px 0 10px">' + esc(fmtFiat(tot)) + "</div>";
    if (tot > 0) {
      h += '<div class="bpa-alloc">' + f.filter(function (w) { return (w.fiat || 0) / tot > 0.004; }).map(function (w) {
        return '<span title="' + esc(w.code) + '" style="flex:' + (w.fiat / tot) + ";background:" + (COLORS[w.code] || "#5B7183") + '"></span>';
      }).join("") + '</div><div class="bpa-legend">' + f.slice(0, 6).map(function (w) {
        var pct = (w.fiat || 0) / tot * 100;
        return '<span><i style="background:' + (COLORS[w.code] || "#5B7183") + '"></i>' + esc(w.code) + " " + (pct < 1 ? "<1" : Math.round(pct)) + "%</span>";
      }).join("") + "</div>";
    }
    h += "</div>";
    if (!f.length) h += emptyState(I.wallet, T("No funds yet"), T("Deposit to see your balances here.")) + '<button class="bpa-btn bpa-pri" style="width:100%" data-act="deposit">' + I.down + esc(T("Deposit")) + "</button>";
    h += f.map(function (w) {
      return '<div class="bpa-wc' + (w.code === act ? " on" : "") + '"><div class="top">' + coin(w.code, 38) +
        '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(w.code) + (w.code === act ? " · " + esc(T("Active")) : "") + "</small></span>" +
        '<span class="bpa-cv"><b>' + esc(fmtAmt(w.amount, w.digits)) + "</b><small>" + esc(fmtFiat(w.fiat)) + (w.bonus > 0 ? " · " + esc(T("incl. bonus {v}", { v: fmtAmt(w.bonus, w.digits) })) : "") + "</small></span></div>" +
        '<div class="acts"><button class="bpa-btn bpa-pri sm" data-act="depositcur" data-v="' + esc(w.code) + '">' + esc(T("Deposit")) + '</button>' +
        '<button class="bpa-btn bpa-sec sm" data-act="withdrawcur" data-v="' + esc(w.code) + '">' + esc(T("Withdraw")) + '</button>' +
        (w.code !== act ? '<button class="bpa-btn bpa-sec sm" data-act="setcur" data-v="' + esc(w.code) + '">' + esc(T("Use")) + '</button>' : "") +
        "</div></div>";
    }).join("");
    if (e.length) {
      h += '<button class="bpa-more' + (v.showEmpty ? " on" : "") + '" data-act="toggleEmpty">' + esc(v.showEmpty ? T("Hide empty wallets") : T("Show {n} empty wallets", { n: e.length })) + " " + I.chev + "</button>";
      if (v.showEmpty) {
        h += '<div class="bpa-grid">' + e.map(function (w) {
          return '<button class="bpa-tile" data-act="depositcur" data-v="' + esc(w.code) + '">' + coin(w.code, 26) +
            '<span class="bpa-cn"><b>' + esc(w.name) + "</b><small>" + esc(w.code) + " · " + esc(T("Deposit")) + "</small></span></button>";
        }).join("") + "</div>";
      }
    }
    return h + "</div>";
  };

  /* Transactions */
  /* no "Other" tab (RW, 18 Nov 2026) */
  var TXTYPES = [["wallet", "Wallet"], ["casino", "Casino"], ["sports", "Sports"]];
  function txKey(v) { return v.tx + "|" + v.cur; }
  function loadTx(v, more) {
    var key = txKey(v);
    var offset = more ? (v.txOffset || 0) : 0;
    v.txLoading = true;
    var tq = { type: v.tx, cur: v.cur, filter: v.tx === "wallet" ? v.wf : null, page: Math.floor(offset / CFG.pageSize) + 1 }, t0 = Date.now();
    var p;
    if (v.tx === "wallet") {
      p = api("POST", "/payments/list-projections", {
        listRequest: { offset: offset, limit: CFG.pageSize },
        statuses: ["COMPLETED", "CANCELED", "FAILED", "FAILED_PERMANENTLY", "PENDING", "RESOLVED", "INITIATED", "SETTLING"],
        currency: v.cur === "ALL" ? undefined : v.cur
      }).then(function (j) { return (j && j.items) || []; });
    } else {
      var t = { casino: "CASINO", sports: "SPORTSBOOK", other: "PAYMENT" }[v.tx];
      p = api("POST", "/transaction/list", { offset: offset, limit: CFG.pageSize, currency: v.cur, type: t })
        .then(function (j) { return (j && j.transactions) || []; });
    }
    p.then(function (items) {
      tq.rows = items.length;
      track("tx_list", tq, { ms: Date.now() - t0 });
      if (txKey(v) !== key) { v.txLoading = false; rr(v); return; } /* v0.90: load the list now shown */
      v.txItems = more ? (v.txItems || []).concat(items) : items;
      v.txOffset = offset + items.length;
      v.txMore = items.length >= CFG.pageSize;
      v.txLoading = false; v.txErr = null; v.txLoaded = key;
      rr(v);
    }).catch(function (e) {
      track("tx_list", tq, { ms: Date.now() - t0, http: e.status || null });
      if (txKey(v) !== key) { v.txLoading = false; rr(v); return; }
      v.txLoading = false; v.txErr = e.status ? T("Error {n}", { n: e.status }) : T("Network error"); v.txLoaded = key;
      rr(v);
    });
  }
  function groupBy(items, attr) {
    var map = {}, out = [];
    items.forEach(function (t) {
      var k = t.attributes && t.attributes[attr];
      if (!k) { out.push({ items: [t], ts: t.timestamp }); return; }
      if (!map[k]) { map[k] = { key: k, items: [], ts: t.timestamp }; out.push(map[k]); }
      map[k].items.push(t);
      if (t.timestamp > map[k].ts) map[k].ts = t.timestamp;
    });
    return out;
  }
  function amtHtml(n, code, sub) {
    var cls = n > 0 ? "bpa-pos" : n < 0 ? "bpa-neg" : "bpa-zero";
    return '<div class="a ' + cls + '">' + (n > 0 ? "+" : "") + esc(fmtAmt(n, digitsOf(code))) + "<small>" + esc(sub || code) + "</small></div>";
  }
  function txRow(icon, icls, title, sub, amount) {
    return '<div class="bpa-tx"><div class="ic ' + (icls || "") + '">' + icon + '</div><div class="t"><b>' + title + "</b><small>" + sub + "</small></div>" + amount + "</div>";
  }
  function renderCasino(groups, code) {
    return groups.map(function (g) {
      var a = g.items[0].attributes || {};
      var bet = 0, win = 0, net = 0, bonus = false;
      g.items.forEach(function (t) {
        var x = +((t.amount && t.amount.amount) || 0);
        var ty = (t.attributes && t.attributes.TYPE) || "";
        net += x;
        if (/BET/.test(ty)) bet += -x; else win += x;
        if (t.attributes && t.attributes.BONUS_MONEY === "true") bonus = true;
      });
      /* v0.90: the round id support asks for (ROUND_ID), else the transaction id */
      var rid = String(a.ROUND_ID || g.key || g.items[0].id || "");
      /* v0.92 (RW, 19 Nov 2026): the copy holds both ids, "Round ID: <r> | Transaction ID: <t>". The transaction is
         the round's bet (a win points to it in PARENT_TX_ID), else the parent of the first one listed, else its own id. */
      var betTx = g.items.filter(function (t) { return /BET/.test((t.attributes && t.attributes.TYPE) || ""); }).pop();
      var parentTx = String((a.PARENT_TX_ID) || "");
      var txId = String((betTx && betTx.id) || (/^\d+$/.test(parentTx) ? parentTx : "") || g.items[0].id || "");
      var ridCopy = (a.ROUND_ID || g.key) ? "Round ID: " + rid + (txId ? " | Transaction ID: " + txId : "") : "Transaction ID: " + rid;
      var ridBtn = rid ? ' · <button class="bpa-link" style="font-size:12px" data-act="copy" data-v="' + esc(ridCopy) + '">' + esc(T(a.ROUND_ID || g.key ? "Copy round ID" : "Copy transaction ID")) + "</button>" : "";
      var sub = clock(g.ts) + " · " + T("Bet {v}", { v: fmtAmt(bet, digitsOf(code)) }) + " · " + T("Win {v}", { v: fmtAmt(win, digitsOf(code)) }) + (bonus ? " · " + T("Bonus money") : "");
      return { ts: g.ts, sum: net, html: txRow(I.dice, win > 0 ? "win" : "", esc(a.CASINO_GAME_TITLE || T("Casino round")) + (a.GAME_STUDIO ? ' <span style="color:var(--bpa-slate);font-family:var(--bpa-fr)">· ' + esc(a.GAME_STUDIO) + "</span>" : ""), esc(sub) + ridBtn, amtHtml(net, code)) };
    });
  }
  function renderSports(groups, code) {
    return groups.map(function (g) {
      var a = g.items[0].attributes || {};
      var bet = 0, payout = 0, settled = false, cancelled = false;
      g.items.forEach(function (t) {
        var x = +((t.amount && t.amount.amount) || 0);
        var ty = (t.attributes && t.attributes.TYPE) || "";
        if (/CANCEL/.test(ty)) { cancelled = true; payout += x; }
        else if (/SETTLE/.test(ty)) { settled = true; payout += x; }
        else bet += -x;
      });
      var net = payout - bet;
      var pill = cancelled ? '<span class="bpa-pill">' + esc(T("Refunded")) + "</span>" : settled ? (payout > 0 ? '<span class="bpa-pill ok">' + esc(T("Won")) + "</span>" : '<span class="bpa-pill bad">' + esc(T("Lost")) + "</span>") : '<span class="bpa-pill wait">' + esc(T("Open")) + "</span>";
      var id = String(a.BET_ID || a.EXTERNAL_BET_ID || g.key || "");
      return { ts: g.ts, sum: settled || cancelled ? net : -bet, html: txRow(I.ball, settled && payout > 0 ? "win" : "", esc(T("Sports bet")) + " " + pill, esc(clock(g.ts) + " · " + T("Stake {v}", { v: fmtAmt(bet, digitsOf(code)) }) + (id ? " · #" + id.slice(-8) : "")), amtHtml(settled || cancelled ? net : -bet, code)) };
    });
  }
  function renderOther(items, code) {
    return items.map(function (t) {
      var a = t.attributes || {};
      var x = +((t.amount && t.amount.amount) || 0);
      var label = T(pretty(a.PAYMENT_TYPE || a.TYPE || "Transaction"));
      return { ts: t.timestamp, sum: x, html: txRow(I.gift, x > 0 ? "win" : "", esc(label), esc(clock(t.timestamp) + (a.PRODUCT ? " · " + T(pretty(a.PRODUCT)) : "")), amtHtml(x, code)) };
    });
  }
  function renderWallet(items, code) {
    return items.map(function (it) {
      var type = String(it.type || it.paymentType || "").toUpperCase();
      var status = String(it.status || "").toUpperCase();
      var amt = typeof it.amount === "object" && it.amount ? +it.amount.amount : +it.amount || 0;
      var c = it.currency || it.currencyCode || (it.amount && it.amount.currencyCode) || code;
      var ts = it.created || it.updated || it.timestamp || Date.now();
      var isW = /WITHDRAW/.test(type);
      /* the casino's codes (SETTLING, INITIATED...) mean little to a player: say what is happening */
      var pill = /COMPLETED|RESOLVED/.test(status) ? '<span class="bpa-pill ok">' + esc(T("Completed")) + "</span>"
        : /FAIL/.test(status) ? '<span class="bpa-pill bad">' + esc(T("Failed")) + "</span>"
          : /CANCEL/.test(status) ? '<span class="bpa-pill bad">' + esc(T("Canceled")) + "</span>"
            : isW && it.cryptoTxReference ? '<span class="bpa-pill ok">' + esc(T("Sent")) + "</span>"
            : '<span class="bpa-pill wait">' + esc(isW ? (/SETTLING/.test(status) ? T("Approved") : T("Processing")) : /INITIATED/.test(status) && !it.cryptoTxReference ? T("Awaiting payment") : T("Confirming")) + "</span>";
      var ref = it.uid || it.transactionId || it.id || "";
      var txUrl = histExplorer(c, it.cryptoTxReference);
      var n = isW ? -Math.abs(amt) : Math.abs(amt), done = /COMPLETED|RESOLVED/.test(status), eu = Math.abs(+it.amountEuro || 0);
      return { ts: ts, sum: done ? n : 0, eur: done ? (isW ? -eu : eu) : 0, html: txRow(isW ? I.up : I.down, isW ? "out" : "win", esc(isW ? T("Withdrawal") : T("Deposit")) + " " + pill,
        esc(clock(ts)) + (code === "ALL" ? " · " + esc(c) : "") + (ref ? ' · <button class="bpa-link" style="font-size:12px" data-act="copy" data-v="' + esc(ref) + '">' + esc(T("Copy ref")) + "</button>" : "") +
        (isW && it.isCancellable && it.id != null ? ' · <button class="bpa-link" style="font-size:12px;color:var(--bpa-bad,#e5484d)" data-act="wcancel" data-v="' + esc(it.id) + '"' + (WCANCEL.busy === String(it.id) ? " disabled" : "") + ">" + esc(T("Cancel withdrawal")) + "</button>" : "") +
        (txUrl ? ' · <a class="bpa-link" style="font-size:12px" href="' + esc(txUrl) + '" target="_blank" rel="noopener">' + esc(T("View on blockchain")) + "</a>" : ""), amtHtml(n, c)) };
    });
  }
  PAGES.transactions = function (v) {
    if (!v.tx) v.tx = "wallet";
    if (!v.cur) v.cur = v.tx === "wallet" ? "ALL" : activeCode();
    if (v.cur === "ALL" && v.tx !== "wallet") v.cur = activeCode();
    if (!v.wf) v.wf = "all";
    if (!D.bal && !v._b) { v._b = 1; loadBalances().then(function () { rr(v); }).catch(function () { /* ignore */ }); }
    if (v.txLoaded !== txKey(v) && !v.txLoading) loadTx(v, false);

    var curs = funded().map(function (w) { return w.code; });
    if (v.cur !== "ALL" && curs.indexOf(v.cur) < 0) curs.unshift(v.cur);
    empty().forEach(function (w) { if (curs.indexOf(w.code) < 0) curs.push(w.code); });

    var h = '<div class="bpa-body"><div class="bpa-seg">' + TXTYPES.map(function (t) {
      return '<button class="' + (v.tx === t[0] ? "on" : "") + '" data-act="txtype" data-v="' + t[0] + '">' + esc(T(t[1])) + "</button>";
    }).join("") + '</div><div class="bpa-txf"><label class="bpa-cursel"><span class="cc">' + (v.cur === "ALL" ? I.wallet : coin(v.cur, 20)) + "</span>" +
      '<select data-chg="txcur" aria-label="' + esc(T("Currency")) + '">' + (v.tx === "wallet" ? ["ALL"] : []).concat(curs).map(function (c) {
        return '<option value="' + esc(c) + '"' + (c === v.cur ? " selected" : "") + ">" + esc(c === "ALL" ? T("All currencies") : c) + "</option>";
      }).join("") + "</select>" + I.chev + "</label>" +
      (v.tx === "wallet" ? '<div class="bpa-wf">' + [["all", "All"], ["dep", "Deposits"], ["wd", "Withdrawals"], ["pend", "Pending"]].map(function (f) {
        return '<button class="' + (v.wf === f[0] ? "on" : "") + '" data-act="txwf" data-v="' + f[0] + '">' + esc(T(f[1])) + "</button>";
      }).join("") + "</div>" : "") + "</div>";

    if (v.txLoaded !== txKey(v)) return h + sk(62, 6, 6) + "</div>";
    if (v.txErr && !(v.txItems || []).length) return h + emptyState(I.warn, T("Could not load transactions"), v.txErr) + "</div>";
    var items = (v.txItems || []).filter(function (it) {
      if (v.tx !== "wallet" || v.wf === "all") return true;
      var ty = String(it.type || it.paymentType || "").toUpperCase(), st = String(it.status || "").toUpperCase();
      if (v.wf === "dep") return !/WITHDRAW/.test(ty);
      if (v.wf === "wd") return /WITHDRAW/.test(ty);
      return !/COMPLETED|RESOLVED|FAIL|CANCEL/.test(st);
    });
    if (!items.length) {
      return h + emptyState(I.list, T("Nothing here yet"), v.cur === "ALL" || v.wf !== "all" ? "" : T({ wallet: "No deposits or withdrawals in {c}.", casino: "No casino rounds in {c}.", sports: "No sports bets in {c}.", other: "No bonus or reward payouts in {c}." }[v.tx], { c: v.cur })) +
        "</div>";
    }
    var rows;
    if (v.tx === "casino") rows = renderCasino(groupBy(items, "ROUND_ID"), v.cur);
    else if (v.tx === "sports") rows = renderSports(groupBy(items, "BET_ID"), v.cur);
    else if (v.tx === "other") rows = renderOther(items, v.cur);
    else rows = renderWallet(items, v.cur);
    rows.sort(function (a, b) { return b.ts - a.ts; });
    var days = [];
    rows.forEach(function (r) {
      var d = dayLabel(r.ts), g = days[days.length - 1];
      if (!g || g.d !== d) { g = { d: d, sum: 0, html: "" }; days.push(g); }
      g.sum += v.cur === "ALL" ? (r.eur || 0) : (r.sum || 0);
      g.html += r.html;
    });
    days.forEach(function (g) {
      var s = Math.round(g.sum * 1e8) / 1e8;
      var tot = !s ? "" : (s > 0 ? "+" : "-") + (v.cur === "ALL" ? fmtFiat(Math.abs(s)) : fmtAmt(Math.abs(s), digitsOf(v.cur)) + " " + v.cur);
      h += '<div class="bpa-day"><span>' + esc(g.d) + "</span>" + (tot ? "<b>" + esc(tot) + "</b>" : "") + "</div>" + g.html;
    });
    if (v.txMore) h += '<button class="bpa-more" style="margin-top:10px" data-act="txmore">' + esc(v.txLoading ? T("Loading…") : T("Load more")) + "</button>";
    return h + "</div>";
  };

  /* Messages */
  function loadMsgs(v, more) {
    v.mLoading = true;
    var offset = more ? (v.mItems || []).length : 0;
    api("POST", "/messages/list", { limit: CFG.pageSize, offset: offset, ascending: false }).then(function (j) {
      var arr = (j && j.messages) || [];
      v.mItems = more ? (v.mItems || []).concat(arr) : arr;
      v.mMore = arr.length >= CFG.pageSize;
      v.mLoading = false; v.mLoaded = true;
      rr(v);
    }).catch(function () { v.mLoading = false; v.mLoaded = true; v.mErr = true; rr(v); });
  }
  function cleanHtml(html) {
    try {
      var doc = new DOMParser().parseFromString("<div>" + String(html || "") + "</div>", "text/html");
      [].forEach.call(doc.querySelectorAll("script,iframe,object,embed,form,link,meta,style[data-x]"), function (n) { n.remove(); });
      [].forEach.call(doc.querySelectorAll("*"), function (n) {
        [].slice.call(n.attributes).forEach(function (at) {
          if (/^on/i.test(at.name) || /^\s*javascript:/i.test(at.value)) n.removeAttribute(at.name);
        });
        if (n.tagName === "A") { n.setAttribute("target", "_blank"); n.setAttribute("rel", "noopener"); }
      });
      return doc.body.firstChild.innerHTML;
    } catch (e) { return esc(html); }
  }
  PAGES.messages = function (v) {
    if (v.msg) {
      var m = v.msg;
      if (!m._full && !m._loading) {
        m._loading = true;
        api("GET", "/messages/" + encodeURIComponent(m.id)).then(function (j) {
          Object.assign(m, j || {}); m._full = true; m._loading = false;
          if (!m._wasRead) { m._wasRead = true; m.read = true; bumpUnread(-1); }
          rr(v);
        }).catch(function () { m._loading = false; m._full = true; m.message = "<p>" + esc(T("Could not load this message.")) + "</p>"; rr(v); });
      }
      return '<div class="bpa-body"><div class="bpa-msg-h">' + esc(m.title || T("Message")) + '</div><div class="bpa-msg-d">' + esc(new Date(m.created).toLocaleString(LC(), { dateStyle: "medium", timeStyle: "short" })) + "</div>" +
        (m._full ? (m.imageUrl ? '<img src="' + esc(m.imageUrl) + '" alt="" style="width:100%;border-radius:14px;margin-bottom:12px">' : "") + '<div class="bpa-msg-c">' + cleanHtml(m.message) + "</div>" : sk(18, 1, 10) + sk(200, 1, 0)) +
        "</div>";
    }
    if (!v.mLoaded && !v.mLoading) loadMsgs(v, false);
    var h = '<div class="bpa-body">';
    if (!v.mLoaded) return h + sk(64, 6, 6) + "</div>";
    if (v.mErr && !(v.mItems || []).length) return h + emptyState(I.warn, T("Could not load messages"), T("Try again in a moment.")) + "</div>";
    var items = v.mItems || [];
    if (!items.length) return h + emptyState(I.mail, T("Your inbox is empty"), T("Promotions and account updates will show up here.")) + "</div>";
    var unread = items.filter(function (m) { return !m.read; }).length;
    h += '<div style="display:flex;align-items:center;justify-content:space-between;margin:0 2px 10px"><span class="bpa-lbl">' + esc(unread ? T("{n} unread", { n: unread }) : T("All caught up")) + "</span>" +
      (unread ? '<button class="bpa-link" data-act="readall">' + esc(T("Mark all as read")) + '</button>' : "") + "</div>";
    var mShow = v.mShow || 5;
    h += items.slice(0, mShow).map(function (m, i) {
      return '<button class="bpa-msg' + (m.read ? "" : " unread") + '" data-act="openmsg" data-v="' + i + '"><span class="ic">' + I.mail + '</span><span class="t"><b>' + esc(m.title || T("Message")) + "</b><small>" + esc(relTime(m.created)) + "</small></span></button>";
    }).join("");
    if (v.mMore || items.length > mShow) h += '<button class="bpa-more" style="margin-top:8px" data-act="msgmore">' + esc(v.mLoading ? T("Loading…") : T("Load more")) + "</button>";
    return h + "</div>";
  };
  function bumpUnread(d) {
    var s = S();
    if (D.bal && D.bal.messages) D.bal.messages.unreadMessages = Math.max(0, (D.bal.messages.unreadMessages || 0) + d);
    if (s && s.message && typeof s.message.unread === "number") {
      /* the native badge refreshes on its own poll; nothing to dispatch safely here */
    }
  }

  /* ---------- Actions ---------- */
  function fitAddr() { var a = UI.panel && UI.panel.querySelector("#bpa-wa"); if (a) { a.style.height = "auto"; a.style.height = Math.max(44, a.scrollHeight + 2) + "px"; } }
  function onInput(e) {
    if (e.target && e.target.id === "bpa-amt") {
      var fxl = UI.panel && UI.panel.querySelector("#bpa-amt-fx"), cvd = cur();
      if (fxl && cvd) fxl.textContent = amtFx(cvd.code, parseFloat(String(e.target.value || "").replace(",", ".")));
    }
    var bind = e.target.getAttribute && e.target.getAttribute("data-bind");
    var cv = cur();
    if (bind && cv) {
      if (bind === "addr" && /[\r\n]/.test(e.target.value)) e.target.value = e.target.value.replace(/[\r\n]+/g, "");
      cv[bind] = e.target.value;
      if (bind === "addr") fitAddr();
      if (cv.name === "withdraw") {
        cv.err = null;
        if (bind === "addr") { cv.saved = false; cv._addrSrc = "typed"; var hh = UI.panel.querySelector("#bpa-wa-hint"); if (hh) hh.innerHTML = addrHint(addrCheck(cv.net, cv.addr), cv._net || { code: cv.net }); }
        if (bind === "amtF" || bind === "amtC") {
          cv.inFiat = bind === "amtF"; cv.amtStr = e.target.value; cv.amtMax = false;
          var n_ = wAmt(cv), fxi = rate(cv.code), other = UI.panel.querySelector(bind === "amtF" ? "#bpa-wamtc" : "#bpa-wamt");
          if (other) other.value = !(n_ > 0) ? "" : bind === "amtF" ? String(+n_.toFixed(Math.min(digitsOf(cv.code), 8))) : fxi ? String(Math.floor(n_ * fxi * 100) / 100) : "";
          var ah = UI.panel.querySelector("#bpa-wamt-hint"); if (ah) ah.innerHTML = amtHint(cv, cv._avail || 0, cv._min, digitsOf(cv.code));
        }
      }
      return;
    }
    if (e.target.matches("[data-filter]")) {
      var q = e.target.value.trim().toLowerCase();
      var body = UI.panel.querySelector(".bpa-body");
      [].forEach.call(body.querySelectorAll(".bpa-tile[data-s]"), function (t) { t.style.display = !q || t.getAttribute("data-s").indexOf(q) > -1 ? "" : "none"; });
      [].forEach.call(body.querySelectorAll(".bpa-grp"), function (g) { g.style.display = q ? "none" : ""; });
    }
  }
  function onAct(e) {
    var el = e.target.closest("[data-act]");
    if (!el || !UI.root.contains(el)) return;
    e.preventDefault();
    act(el.getAttribute("data-act"), el);
  }
  /* the wallet: Deposit, Withdraw, Balances, Transactions in one modal */
  var WTABS = [["deposit", "Deposit", "down"], ["withdraw", "Withdraw", "up"], ["balances", "Balances", "wallet"], ["transactions", "Transactions", "list"]];
  function wtabs(on) {
    return '<div class="bpa-wtabs" role="tablist">' + WTABS.map(function (t) {
      return '<button class="' + (t[0] === on ? "on" : "") + '" data-act="wtab" data-v="' + t[0] + '" role="tab" aria-selected="' + (t[0] === on) + '">' + I[t[2]] + "<span>" + esc(T(t[1])) + "</span></button>";
    }).join("") + "</div>";
  }
  VIEWS.wpage = function (v) {
    if (v.tab === "transactions" && !v.tx) v.tx = "wallet";
    return head(T("Wallet")) + wtabs(v.tab) + (PAGES[v.tab] || PAGES.balances)(v);
  };
  function openPage(tab) { openView({ name: "page", tab: tab }); }
  function openDeposit(code) { openView({ name: "deposit", code: code || null }); }
  function openWithdraw(code) { openView({ name: "withdraw", code: code || null }); }
  function cashier(section) {
    closeHow = "nav";
    close();
    if (!dispatch({ type: "@payments/cashier/show", show: true, section: section })) toast(T("Could not open the cashier"), true);
  }
  function go(p) {
    closeHow = "nav";
    close();
    var url = href(p);
    try { history.pushState({}, "", url); window.dispatchEvent(new PopStateEvent("popstate", { state: {} })); }
    catch (e) { location.href = url; }
  }
  function updateUser(patch) {
    return api("POST", "/user/update-attributes", patch).then(function (info) {
      if (info && typeof info === "object") { D.user = info; dispatch({ type: "@user/info/response", info: info }); }
      return info;
    });
  }

  var ACT_VAL = /^(wtab|tab|page|view|txtype|txwf|dpicked|wpicked|setcur|depositcur|withdrawcur|dnet|wnet|wpct|wunit)$/;
  function act(a, el) {
    var v = cur(), val = el && el.getAttribute("data-v");
    if (VISIT) track("wallet_act", { act: a, val: ACT_VAL.test(a) ? val : null });
    switch (a) {
      case "close": closeHow = el && el.classList.contains("bpa-ov") ? "outside" : "x"; close(); break;
      case "back":
        if (v && v.name === "withdraw" && v.step === "review") { v.step = null; v.err = null; render(); break; }
        back(); break;
      case "copy": copyText(val); break;
      case "wcancel": {
        /* one tap cancels (v0.64); a second tap while the call runs does nothing */
        if (!val || WCANCEL.busy) break;
        WCANCEL.busy = val; render();
        api("GET", "/payments/withdraw/cancel/" + encodeURIComponent(val)).then(function () {
          WCANCEL.busy = null;
          track("wallet_act", { act: "wcancel_ok" });
          toast(T("Withdrawal cancelled"));
          if (v && v.tab === "transactions") { v.txLoaded = null; loadTx(v); } else render();
        }).catch(function (e) {
          WCANCEL.busy = null; render();
          track("wallet_act", { act: "wcancel_err", val: e && e.status ? String(e.status) : "none" });
          toast(T("Could not cancel the withdrawal. Please try again or contact support.") + (e && e.status ? " (" + e.status + ")" : ""), true);
        });
        break;
      }
      case "view":
        if (val === "balance") openView({ name: "balance" }, isMobile() ? null : document.querySelector("#currency-selector-button") || UI.anchor);
        break;
      case "page": openPage(val); break;
      case "wtab": if (v) { UI.stack[UI.stack.length - 1] = val === "deposit" ? { name: "deposit", code: v.code || null } : val === "withdraw" ? { name: "withdraw", code: v.code || null } : { name: "wpage", tab: val }; render(); } break;
      case "tab": if (v) { UI.stack[UI.stack.length - 1] = { name: "page", tab: val }; render(); } break;
      case "deposit": openDeposit(); break;
      case "depositcur": openDeposit(val); break;
      case "withdraw": openWithdraw(); break;
      case "withdrawcur": openWithdraw(val); break;
      case "wclassic": cashier("WITHDRAW"); break;
      case "wpick": UI.stack.push({ name: "wpick", code: v.code, parent: v }); render(); break;
      case "wpicked": {
        var wp = v.parent;
        UI.stack.pop();
        if (wp && wp.code !== val) { wp.code = val; wp.net = null; wp.addrKey = null; wp.amtStr = ""; wp.err = null; wp.inFiat = true; wp.amtMax = false; }
        render();
        break;
      }
      case "wnet": if (v.net !== val) { v.net = val; v.addrKey = null; v.err = null; lsSet("bpaWNet:" + v.code, val); render(); } break;
      case "wpaste":
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (t) { v.addr = String(t || "").trim(); v.saved = false; v._addrSrc = "pasted"; render(); })
            .catch(function () { toast(T("Allow clipboard access, or paste with a long press"), true); });
        } else toast(T("Paste with a long press in the field"), true);
        break;
      case "wpct": {
        var pa = v._avail || 0, dgt = Math.min(digitsOf(v.code), 8), f = Math.pow(10, dgt);
        var amt = +val === 100 ? pa : Math.floor(pa * (+val) / 100 * f) / f;
        var fxp = rate(v.code);
        v.amtStr = v.inFiat && fxp ? String(Math.floor(amt * fxp * 100) / 100) : String(+amt.toFixed(dgt));
        v.amtMax = +val === 100; v.err = null; render();
        break;
      }
      case "wunit": {
        var fxu = rate(v.code), toFiat_ = val === "f";
        if (!fxu || !!v.inFiat === toFiat_) break;
        var cur_ = wAmt(v);
        v.inFiat = toFiat_;
        if (cur_ > 0) v.amtStr = toFiat_ ? String(Math.floor(cur_ * fxu * 100) / 100) : (v.amtMax ? String(+(+v._avail || 0).toFixed(Math.min(digitsOf(v.code), 8))) : String(+cur_.toFixed(Math.min(digitsOf(v.code), 8))));
        v.err = null; render();
        var wi = UI.panel.querySelector("#bpa-wamt"); if (wi) wi.focus();
        break;
      }
      case "wreview": {
        var n = wAmt(v);
        var wdErr = function (err) { track("wd_error", { cur: v.code, net: v.net, err: err }); };
        if (!String(v.addr || "").trim()) { wdErr("no_address"); v.err = T("Add the address you want to withdraw to."); render(); return; }
        if (v._needTag && !String(v.tag || "").trim()) { wdErr("tag_missing"); v.err = T("This network needs a destination tag. Copy it from your exchange's deposit page."); render(); return; }
        if (v._showTag && String(v.tag || "").trim() && !/^\d+$/.test(String(v.tag).trim())) { wdErr("tag_invalid"); v.err = T("Invalid destination tag"); render(); return; }
        if (!(n > 0)) { wdErr("no_amount"); v.err = T("Enter an amount."); render(); return; }
        if (n > (v._avail || 0) + 1e-12) { wdErr("over_balance"); v.err = T("That's more than your available balance."); render(); return; }
        if (v._min && n < v._min) { wdErr("below_min"); v.err = T("The minimum withdrawal is {v}.", { v: fmtAmt(v._min, digitsOf(v.code)) + " " + v.code }); render(); return; }
        v.amt = n; v.err = null; v.step = "review";
        var wr = wallet(v.code), fxr = rate(v.code);
        track("wd_review", { cur: v.code, net: v.net, amt_eur: fxr != null ? Math.round(n * fxr * 100) / 100 : null, unit: v.inFiat && fxr ? "fiat" : "coin",
          max: !!v.amtMax, addr: v.saved ? "saved" : v._addrSrc === "pasted" ? "pasted" : "typed", addr_ok: addrCheck(v.net, v.addr) !== false,
          hold_ms: sbHoldLeft(), bonus: !!(wr && wr.bonus > 0) });
        render();
        break;
      }
      case "wsubmit":
        if ((!CFG.sbHoldMin && !CFG.depWagerX) || v.sending) { submitWithdraw(v); break; }
        v.sending = true; render();
        Promise.all([sbHoldLoad(true), dwLoad(v.code, true)]).then(function (r) { v.sending = false; if (r[0] || (r[1] && (!CFG.depWagerWarn || !v._dwShown))) render(); else submitWithdraw(v); });
        break;
      case "wtxall": if (VISIT) VISIT.hop = true; UI.stack = []; close(); openView({ name: "wpage", tab: "transactions" }); break;
      case "wtxp": if (VISIT) VISIT.hop = true; UI.stack = []; close(); openView({ name: "page", tab: "transactions", tx: "wallet", cur: "ALL", wf: "pend" }); break;
      case "wtx": if (VISIT) VISIT.hop = true; UI.stack = []; close(); openView({ name: "page", tab: "transactions", tx: "wallet" }); break;
      case "setlang": v.busy = val; render(); setTimeout(function () { switchLang(val); }, 60); break;
      case "pwreset": {
        var pu = user();
        if (!pu || !pu.email) { toast(T("No email on this account"), true); return; }
        v.pwBusy = true; render();
        sendReset(pu.email).then(function () { v.pwBusy = false; v.pwSent = true; toast(T("Reset link sent")); rr(v); })
          .catch(function (err) { v.pwBusy = false; toast(err.status === 429 || err.status === 403 ? T("Too many attempts. Try again in a few minutes.") : T("Could not send the link"), true); rr(v); });
        break;
      }
      case "buycrypto": cashier("BUY_CRYPTO"); break;
      case "rewards": go(CFG.rewardCenterPath); break;
      case "bcx": if (v._bon) { v._bon.conf = val; v._bon.err = null; render(); } break;
      case "bcno": if (v._bon) { v._bon.conf = null; render(); } break;
      case "bcyes": bonCancel(v, val); break;
      case "native": go(val); break;
      case "kycgo":
        if (kycNeed("WITHDRAW")) cashier("WITHDRAW");
        else if (kycNeed("DEPOSIT")) cashier("DEPOSIT");
        else go("/account/profile");
        break;
      case "support":
        close();
        try { if (window.LiveChatWidget) window.LiveChatWidget.call("maximize"); else toast(T("Support chat is loading, try again"), true); }
        catch (err) { toast(T("Support chat unavailable"), true); }
        break;
      case "logout":
        api("GET", "/user/logout").catch(function () { /* ignore */ }).then(function () { location.href = href("/"); });
        break;
      case "mwallet": v.wOpen = !v.wOpen; render(); break;
      case "setcur": {
        var from = activeCode(), switched = setActive(val);
        track("cur_switch", { from: from, to: val, where: v && v.name === "balance" ? "balance_popup" : v && v.name === "menu" ? "account_popup" : "balances_page", ok: switched });
        if (v && v.name === "menu") v.wOpen = false;
        if (switched) toast(T("Switched to {c}", { c: val }));
        if (v && v.name === "balance") { setTimeout(close, 160); render(); } else render();
        break;
      }
      case "toggleEmpty": v.showEmpty = !v.showEmpty; render(); break;
      /* deposit */
      case "dpick": UI.stack.push({ name: "dpick", code: v.code, parent: v }); render(); break;
      case "dpicked": {
        var q_ = UI.panel.querySelector("#bpa-q"), shown = [].filter.call(UI.panel.querySelectorAll('.bpa-tile[data-act="dpicked"]'), function (t) { return t.style.display !== "none"; });
        track("dep_coin", { cur: val, searched: !!(q_ && q_.value.trim()), rank: shown.indexOf(el) + 1 || null });
        var parent = v.parent;
        UI.stack.pop();
        if (parent && parent.code !== val) { parent.code = val; parent.net = null; parent.resKey = null; parent.err = null; parent.amount = 0; }
        render();
        break;
      }
      case "dnet":
        if (v.net !== val) { v.net = val; v.err = null; v.amount = 0; lsSet("bpaNet:" + v.code, val); render(); }
        break;
      case "damt": {
        var inp = UI.panel.querySelector("#bpa-amt");
        var n = parseFloat(String(inp && inp.value || "").replace(",", "."));
        if (!(n > 0)) { toast(T("Enter an amount"), true); return; }
        v.amount = n; v.err = null; render();
        break;
      }
      case "dqr": v.qr = v.qr === false; render(); break;
      case "damtreset": v.amount = 0; v.resKey = null; v.err = null; v.errKey = null; render(); break;
      case "dretry": v.err = null; v.errKey = null; render(); break;
      case "dnewaddr": if (!v.loading) { v.fresh = true; v.resKey = null; v.err = null; v.errKey = null; render(); } break;
      case "copyaddr":
        if (VISIT) VISIT.copied = true;
        copyText(v.addr);
        /* icon-only button (v0.46 layout): swap the icon, never write text into it; the toast says "Copied" */
        el.classList.add("done"); el.innerHTML = I.check; el.setAttribute("aria-label", T("Copied"));
        toast(T("Copied"));
        setTimeout(function () { if (el.isConnected) { el.classList.remove("done"); el.innerHTML = I.copy; el.setAttribute("aria-label", T("Copy address")); } }, 1800);
        break;
      case "voucher": v.voucher = !v.voucher; el.parentNode.classList.toggle("on", v.voucher); if (v.voucher) { var vi = UI.panel.querySelector("#bpa-vc"); vi && vi.focus(); } break;
      case "redeem": {
        var code = (UI.panel.querySelector("#bpa-vc") || {}).value;
        code = String(code || "").trim();
        if (!code) { toast(T("Enter a voucher code"), true); return; }
        api("POST", "/payments/voucher/redeem/" + encodeURIComponent(code)).then(function () {
          track("voucher_redeem", { ok: true });
          toast(T("Voucher redeemed"));
          loadBalances(true).then(function () { rr(); });
        }).catch(function (err) { track("voucher_redeem", { ok: false, err: err.status === 404 ? "not_found" : "failed" }); toast(err.status === 404 ? T("Code not found") : T("Could not redeem this code"), true); });
        break;
      }
      /* profile */
      case "editname": v.editName = !v.editName; render(); if (v.editName) { var sn = UI.panel.querySelector("#bpa-sn"); if (sn) { sn.focus(); sn.select(); } } break;
      case "savename": {
        var nv = String((UI.panel.querySelector("#bpa-sn") || {}).value || "").trim();
        if (nv.length < 3 || nv.length > 20) { toast(T("Use 3 to 20 characters"), true); return; }
        updateUser({ screenName: nv }).then(function () { v.editName = false; toast(T("Screen name saved")); rr(v); })
          .catch(function (err) { toast(err.status === 409 || err.status === 400 ? T("That name is taken or not allowed") : T("Could not save"), true); });
        break;
      }
      case "pref": v.pick = v.pick === val ? null : val; render(); break;
      case "setpref": {
        var f = el.getAttribute("data-f"), patch = {};
        patch[f] = val;
        updateUser(patch).then(function () { v.pick = null; toast(T("Saved")); rr(v); }).catch(function () { toast(T("Could not save"), true); });
        break;
      }
      case "togglefiat": {
        var u = user(), at = (u && u.attributes) || {};
        var next = String(at.displayFiatExchangeIfAvailable) !== "true";
        el.classList.toggle("on", next);
        updateUser({ displayFiatExchangeIfAvailable: String(next) }).then(function () { toast(T("Saved")); rr(v); })
          .catch(function () { el.classList.toggle("on", !next); toast(T("Could not save"), true); });
        break;
      }
      case "rmdev": v.rmDev = +val; render(); break;
      case "rmdevno": v.rmDev = null; render(); break;
      case "rmdevyes":
        api("GET", "/token/token/delete/" + encodeURIComponent(val)).then(function () {
          D.tokens = (D.tokens || []).filter(function (t) { return String(t.id) !== String(val); });
          v.rmDev = null; toast(T("Device removed")); rr(v);
        }).catch(function () { toast(T("Could not remove device"), true); });
        break;
      case "alldev": v.allDev = true; render(); break;
      /* transactions */
      case "txtype": if (v.tx !== val) { v.tx = val; v.txItems = []; v.txLoaded = null; render(); } break;
      case "txcur": if (v.cur !== val) { v.cur = val; v.txItems = []; v.txLoaded = null; render(); } break;
      case "txwf": if (v.wf !== val) { v.wf = val; render(); } break;
      case "txmore": if (!v.txLoading) { loadTx(v, true); render(); } break;
      /* messages */
      case "openmsg": {
        var m = (v.mItems || [])[+val];
        if (!m) return;
        if (m.read) m._wasRead = true;
        UI.stack.push({ name: "page", tab: "messages", msg: m });
        render();
        break;
      }
      case "readall":
        api("GET", "/messages/mark/all-read").then(function () {
          (v.mItems || []).forEach(function (m) { m.read = true; });
          if (D.bal && D.bal.messages) D.bal.messages.unreadMessages = 0;
          toast(T("All messages marked as read")); rr(v);
        }).catch(function () { toast(T("Could not update messages"), true); });
        break;
      case "msgmore": { v.mShow = (v.mShow || 5) + 5; if ((v.mItems || []).length < v.mShow && v.mMore && !v.mLoading) loadMsgs(v, true); render(); break; }
    }
  }

  /* ---------- Header interception ---------- */
  var active = false, gate = false;
  function loggedIn() { return !!document.querySelector(".loggedinContainer, .account-button"); }

  document.addEventListener("click", function (e) {
    if (!gate) return;
    var t = e.target;
    if (!(t instanceof Element) || t.closest(".bpa-root")) return;
    var lng = t.closest(".language-menu-container");
    if (lng) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      var top0 = UI.open && UI.stack[0];
      if (top0 && top0.name === "lang") { close(); return; }
      openView({ name: "lang" }, isMobile() ? null : (lng.querySelector(".bpa-lpill") || lng));
      return;
    }
    if (!active) { if (UI.open && UI.layout === "pop") { closeHow = "outside"; close(); } return; }
    var trig = t.closest('.top-deposit, .mobile-top-deposit, [data-testid="header-deposit-button"], #currency-selector-button, .currency-selector, .account-button, .mobile-account-button');
    if (!trig && UI.open && UI.layout === "pop") { closeHow = "outside"; close(); return; }
    var dep = t.closest('.top-deposit, .mobile-top-deposit, [data-testid="header-deposit-button"]');
    var bal = !dep && t.closest("#currency-selector-button, .currency-selector");
    var acc = !dep && !bal && t.closest(".account-button, .mobile-account-button");
    if (!dep && !bal && !acc) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    /* wallet_open.entry: the header Wallet (deposit) button, the balance chip, the profile icon */
    openEntry = dep ? "header_wallet" : bal ? "balance_chip" : "profile_menu";
    if (dep) { openDeposit(); openEntry = null; return; }
    var want = bal ? "balance" : "menu";
    var top = UI.open && UI.stack[0];
    if (top && top.name === want) { openEntry = null; closeHow = "outside"; close(); return; }
    openView({ name: want }, isMobile() ? null : (bal ? document.querySelector(".loggedinContainer .currency-selector-container") || bal : acc));
    openEntry = null;
  }, true);

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !UI.open) return;
    var v = cur();
    if (v && v.name === "withdraw" && v.step === "review") { v.step = null; render(); return; }
    if (UI.stack.length > 1) back(); else { closeHow = "esc"; close(); }
  });
  window.addEventListener("pagehide", function () { if (UI.open && VISIT) { closeHow = "page_exit"; visitEnd(); } });
  window.addEventListener("resize", function () {
    if (!UI.open) return;
    var want = layoutFor(UI.stack[0].name);
    if (want !== UI.layout) show(want); else position();
  });

  /* ---------- POC launcher in the mount ---------- */
  function renderLauncher(mount, inState) {
    if (mount.getAttribute("data-bpa") === "1" && mount.querySelector(".bpa-launch")) return;
    mount.setAttribute("data-bpa", "1");
    var forced = ssGet("bpaForce") === "mobile";
    if (!inState) {
      mount.innerHTML = '<div class="bpa-launch"><h3>Account Hub · POC</h3>' +
        "<p>You're logged out. On this page the login, sign up and password reset screens and the header language picker use the new design.</p>" +
        '<div class="row"><button class="pri" data-l="login">Log in</button><button data-l="registration">Sign up</button><button data-l="recover">Forgot password</button><button data-l="lang">Language</button></div></div>';
      mount.querySelector(".row").addEventListener("click", function (e) {
        var b = e.target.closest("[data-l]");
        if (!b) return;
        var l = b.getAttribute("data-l");
        if (l === "lang") openView({ name: "lang" }, isMobile() ? null : document.querySelector(".language-menu-container .bpa-lpill"));
        else openAuth(l);
      });
      return;
    }
    mount.innerHTML = '<div class="bpa-launch"><h3>Account Hub · POC</h3>' +
      "<p>On this page the header Deposit button, the balance and the profile icon open the new account UI. Try them in the header, or jump straight in below.</p>" +
      '<div class="row">' +
      '<button class="pri" data-l="deposit">Deposit</button><button data-l="balance">Wallet switcher</button><button data-l="menu">Profile menu</button>' +
      '<button data-l="profile">Profile</button><button data-l="balances">Balances</button><button data-l="transactions">Transactions</button><button data-l="messages">Messages</button><button data-l="withdraw">Withdraw</button>' +
      '<button data-l="force">' + (forced ? "Mobile layout: on" : "Mobile layout: auto") + "</button></div></div>";
    mount.querySelector(".row").addEventListener("click", function (e) {
      var b = e.target.closest("[data-l]");
      if (!b) return;
      var l = b.getAttribute("data-l");
      if (l === "force") {
        ssSet("bpaForce", ssGet("bpaForce") === "mobile" ? "auto" : "mobile");
        mount.removeAttribute("data-bpa"); renderLauncher(mount); return;
      }
      if (l === "deposit") openDeposit();
      else if (l === "withdraw") openWithdraw();
      else if (l === "balance") openView({ name: "balance" }, isMobile() ? null : document.querySelector("#currency-selector-button"));
      else if (l === "menu") openView({ name: "menu" }, isMobile() ? null : document.querySelector(".account-button"));
      else openPage(l);
    });
  }

  /* ---------- Activation loop (polling, no MutationObserver) ---------- */
  /* count badge as SVG: the digits are placed by their own height (~0.716em), so they sit in the middle */
  function hBadge(n) {
    var t = n > 99 ? "99+" : String(n), w = t.length < 2 ? 18 : 8 + t.length * 6;
    return '<svg width="' + w + '" height="18" viewBox="0 0 ' + w + ' 18" aria-hidden="true"><rect x="1" y="1" width="' + (w - 2) + '" height="16" rx="8" fill="#1FE48D" stroke="#0B1926" stroke-width="2"/>' +
      '<text x="' + w / 2 + '" y="12.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="10" fill="#052012">' + t + "</text></svg>";
  }
  function syncHeader() {
    var w = T("Wallet");
    [].forEach.call(document.querySelectorAll(".loggedinContainer .top-deposit"), function (b) { if (b.getAttribute("data-bpa-label") !== w) b.setAttribute("data-bpa-label", w); });
    [].forEach.call(document.querySelectorAll(".loggedinContainer .account-button, .loggedinContainer .mobile-account-button"), function (acc) {
      var prev = acc.previousElementSibling;
      if (prev && prev.classList.contains("bpa-mailbtn")) return;
      var mk = function (cls, icon, label, fn) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "bpa-hbtn " + cls; b.setAttribute("aria-label", label);
        b.innerHTML = icon + '<span class="bpa-mailn" hidden></span>';
        b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); fn(); });
        return b;
      };
      try {
        acc.parentNode.insertBefore(mk("bpa-rcbtn", I.giftF, T("Reward Center"), function () { close(); go(CFG.rewardCenterPath); }), acc);
        acc.parentNode.insertBefore(mk("bpa-mailbtn", I.bellF, T("Notifications"), function () { openEntry = "notification_bell"; openView({ name: "page", tab: "messages", solo: true }); openEntry = null; }), acc);
      } catch (x) { /* ignore */ }
    });
    var nav = document.querySelector(".main-menu-container"), pill = document.querySelector(".loggedinContainer .currency-selector-container"), dep = document.querySelector(".loggedinContainer .top-deposit");
    if (nav && pill && dep) {
      var pw = pill.offsetWidth + "px", gw = pill.offsetWidth + dep.offsetWidth + "px";
      if (nav.style.getPropertyValue("--bpa-pw") !== pw) nav.style.setProperty("--bpa-pw", pw);
      if (nav.style.getPropertyValue("--bpa-gw") !== gw) nav.style.setProperty("--bpa-gw", gw);
      if (!nav.classList.contains("bpa-ctr")) nav.classList.add("bpa-ctr");
      if (!nav.__bpaCtrObs) { try { nav.__bpaCtrObs = new MutationObserver(function () { if (!nav.classList.contains("bpa-ctr")) nav.classList.add("bpa-ctr"); }); nav.__bpaCtrObs.observe(nav, { attributes: true, attributeFilter: ["class"] }); } catch (x) { nav.__bpaCtrObs = 1; } }
    }
    var setN = function (sel, n) {
      [].forEach.call(document.querySelectorAll(sel), function (x) {
        if (x.getAttribute("data-n") !== String(n)) { x.setAttribute("data-n", String(n)); x.innerHTML = n ? hBadge(n) : ""; }
        x.hidden = !n;
      });
    };
    setN(".bpa-mailbtn .bpa-mailn", unreadCount());
    setN(".bpa-rcbtn .bpa-mailn", rewardsCount() || 0);
  }
  /* VIP progress in the home page hero (platform's .hero-logged-in-banner), from /user/level: tier, next tier, % */
  var vipLv = null, vipAt = 0, vipBusy = false, vipSig = "";
  /* v0.57: the last known level of this player is shown at once on the next load (vipAt stays 0, so it is
     refreshed right away). Level names and the percentage only. */
  function vipUid() { try { return String(localStorage.userId || ""); } catch (e) { return ""; } }
  try { var vipC = JSON.parse(lsGet("bpaVip") || "null"); if (vipC && vipC.u && vipC.u === vipUid() && vipC.lv) vipLv = vipC.lv; } catch (e) { /* ignore */ }
  function vipKeep(lv) {
    try {
      var u = vipUid();
      if (u && lv) lsSet("bpaVip", JSON.stringify({ u: u, lv: { currentLevelName: lv.currentLevelName, nextLevelName: lv.nextLevelName, nextLevelProgressionPercentage: lv.nextLevelProgressionPercentage } }));
    } catch (e) { /* ignore */ }
  }
  /* v0.87: 31 Rips of Winter banner in the logged-in hero (RW, 17 Nov 2026, Figma 1248:530..555). While the calendar
     runs (/xmas/state phase "live"): below Silver, today's XP towards the daily gate, ready to rip, or the time to the
     next pack, linking to the promo page. Desktop: in place of the VIP card. Phones: under the Casino and Sportsbook tiles.
     Anything unclear shows nothing. State logic from v0.65. ?rw-demo=xp|ready|done|lock shows a state and calls nothing. */
  var rwS = null, rwAt = 0, rwBusy = false, rwT0 = 0;
  var RW_DEMO = (/[?&]rw-demo=(soon|xp|ready|done|lock)\b/.exec(location.search) || [])[1] || "";
  function rwDemo(kk) {
    var dd = [], k = kk || RW_DEMO;
    for (var i = 1; i <= 31; i++) dd.push({ day: i, status: i < 14 ? "opened" : i === 14 ? (k === "done" ? "opened" : "today") : "locked" });
    return { phase: "live", today: 14, loggedIn: true, eligible: k !== "lock", xp: { today: k === "xp" ? 64 : 120, required: 100 }, nextDoorAt: new Date(Date.now() + 18720000).toISOString(), doors: dd };
  }
  function rwFetch() {
    var c = CFG.rips;
    if (RW_DEMO) { rwS = rwDemo(); return; }
    if (rwLaunch() > Date.now()) return; /* v0.88: nothing to ask before launch */
    if (!c || rwBusy || (rwAt && Date.now() - rwAt < c.refreshMs)) return;
    rwBusy = true;
    if (!rwT0) rwT0 = Date.now();
    fetch(c.api, { credentials: "same-origin", headers: { "Accept": "application/json" } }).then(function (r) {
      return r.status === 200 ? r.text() : null;
    }).then(function (x) {
      var j = null;
      try { j = x ? JSON.parse(x) : null; } catch (e) { j = null; }
      rwS = j && typeof j === "object" && typeof j.phase === "string" ? j : null;
    }, function () { rwS = null; }).then(function () {
      if (!rwS && c.previewDemo && c.previewHosts && c.previewHosts.test(location.hostname)) rwS = rwDemo(c.previewDemo);
      rwBusy = false; rwAt = Date.now();
    });
  }
  function rwLaunch() { var c = CFG.rips, t = c && c.launchAt ? Date.parse(c.launchAt) : NaN; return isNaN(t) ? 0 : t; }
  function rwModel() {
    var c = CFG.rips, st = rwS;
    /* v0.88: before launch, everyone: the countdown. Right after launch, while /xmas still says "before"
       (clocks differ), the countdown at zero rather than nothing. */
    var lt = rwLaunch(), now = Date.now();
    if (c && RW_DEMO === "soon") return { k: "soon", left: lt > now ? lt - now : 1137600000 };
    if (c && !RW_DEMO && lt > now) return { k: "soon", left: lt - now };
    if (c && lt && st && st.phase === "before" && now - lt < 21600000) return { k: "soon", left: 0 };
    if (!c || !st || !vipLv || st.phase !== "live" || st.hidden || st.paused || st.loggedIn === false) return null;
    var cur = vipLv.currentLevelName && vipLv.currentLevelName !== "none" ? String(vipLv.currentLevelName).toLowerCase() : "";
    var need = c.tiers.indexOf(c.minTier);
    if (RW_DEMO === "lock") return { k: "lock", pct: 62 };
    if (st.eligible === false) {
      /* below the tier that can rip: say so; not eligible for another reason: say nothing */
      if (need < 0 || c.tiers.indexOf(cur) >= need) return null;
      return { k: "lock", pct: vipLv.nextLevelName ? Math.max(0, Math.min(100, Math.round(+vipLv.nextLevelProgressionPercentage || 0))) : 0 };
    }
    if (st.eligible !== true) return null;
    var doors = Array.isArray(st.doors) ? st.doors : [];
    var d = doors.filter(function (x) { return x && x.day === st.today; })[0];
    if (!d) return null;
    if (d.status === "opened") {
      var nt = st.nextDoorAt ? Date.parse(st.nextDoorAt) : NaN;
      return { k: "done", left: nt > Date.now() ? nt - Date.now() : null };
    }
    if (d.status !== "today") return null;
    var xp = st.xp, req = xp && +xp.required > 0 ? +xp.required : 0, got = xp ? Math.max(0, Math.floor(+xp.today || 0)) : 0;
    if (req && got < req) return { k: "xp", got: got, req: req, pct: Math.floor(got / req * 100) };
    return { k: "ready" };
  }
  function rwLeft(ms) { var m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return h ? h + "h " + (m % 60) + "m" : m + "m"; }
  function rwRing(pct, col, inner) {
    var r = 15.87, cf = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
    return '<span class="bpa-rwb-ring"><svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15.87" fill="none" stroke="#2E4256" stroke-width="2.52"/>' +
      (p ? '<circle cx="17" cy="17" r="15.87" fill="none" stroke="' + col + '" stroke-width="2.52" stroke-linecap="round" stroke-dasharray="' + (cf * p / 100).toFixed(2) + " " + cf.toFixed(2) + '" transform="rotate(-90 17 17)" style="filter:drop-shadow(0 0 2px ' + col + '80)"/>' : "") +
      "</svg><b>" + inner + "</b></span>";
  }
  function rwPut(left) {
    var old = document.querySelectorAll(".bpa-rwb"), m = left && CFG.rips ? (rwFetch(), rwModel()) : null;
    if (!m) { for (var i = 0; i < old.length; i++) old[i].remove(); return; }
    var cap = function (x) { x = String(x || ""); return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase(); };
    var c = CFG.rips, em = function (x) { return "<em>" + esc(x) + "</em>"; };
    var t, side;
    if (m.k === "soon") {
      var lt = new Date(rwLaunch() || Date.now()), p2 = function (n) { return (n < 10 ? "0" : "") + n; }, dt;
      try { dt = new Intl.DateTimeFormat(LC(), { month: "long", day: "numeric", timeZone: "UTC" }).format(lt); } catch (e) { dt = lt.toISOString().slice(0, 10); }
      var span = (+c.countdownDays || 30) * 86400000, mins = Math.max(0, Math.ceil(m.left / 60000));
      var short = mins >= 1440 ? Math.floor(mins / 1440) + "d" : mins >= 60 ? Math.floor(mins / 60) + "h" : mins + "m";
      t = TH("First pack opens {date}, {time} UTC", { date: em(dt), time: em(p2(lt.getUTCHours()) + ":" + p2(lt.getUTCMinutes())) });
      side = rwRing(Math.round(Math.max(0, Math.min(1, 1 - m.left / span)) * 100), "#66D2FF", mins ? short : I.check);
    }
    else if (m.k === "lock") { t = TH("Reach {t} to rip a free pack every day", { t: em(cap(c.minTier)) }); side = rwRing(m.pct, "#66D2FF", m.pct); }
    else if (m.k === "xp") { t = TH("Earn {x} to rip today's pack", { x: em((m.req - m.got) + " XP") }); side = rwRing(m.pct, "#1FE48D", m.pct); }
    else if (m.k === "ready") { t = esc(T("Today's pack is ready to rip")); side = '<span class="bpa-rwb-cta">' + esc(T("Rip pack")) + "</span>"; }
    else {
      t = m.left != null ? TH("Pack ripped. Next pack in {t}", { t: em(rwLeft(m.left)) }) : esc(T("Today's pack is ripped"));
      side = rwRing(100, "#1FE48D", I.check);
    }
    var sig = lang() + "|" + m.k + "|" + t + "|" + side;
    var banner = left.parentNode, right = banner && banner.querySelector(".right");
    var d = left.querySelector(".bpa-rwb--d"), mb = banner && banner.querySelector(".bpa-rwb--m");
    if (d && (mb || !right) && d.getAttribute("data-sig") === sig && d === left.lastElementChild) return;
    for (var j = 0; j < old.length; j++) old[j].remove();
    var vb = left.querySelector(".bpa-vipp"); if (vb) vb.remove();
    var html = '<img class="bpa-rwb-pk" src="' + esc(c.art) + '" alt="">' +
      '<span class="bpa-rwb-m"><span class="bpa-rwb-h">31 Rips of Winter</span><span class="bpa-rwb-t">' + t + "</span></span>" + side;
    var mk = function (cls) {
      var a = document.createElement("a");
      a.className = "bpa-rwb " + cls + " bpa-rwb--" + m.k; a.href = "/" + lang() + c.path; a.setAttribute("data-sig", sig);
      a.innerHTML = html;
      return a;
    };
    left.appendChild(mk("bpa-rwb--d"));
    if (banner && right) right.parentNode.insertBefore(mk("bpa-rwb--m"), right.nextSibling);
  }
  function vipHero() {
    var left = document.querySelector(".hero-logged-in-banner .left");
    /* v0.60: the VIP Club promo page (CMS markup .bp-vip__hero-cta) gets the same card in place of its
       "Check Your Level" button, without the link to the page the player is already on */
    var cta = document.querySelector(".bp-vip__hero-cta");
    if (!left && !cta) return;
    if (left && CFG.rips) rwFetch(); /* v0.87 */
    if (!vipBusy && (!vipLv || Date.now() - vipAt > 300000)) {
      vipBusy = true;
      api("GET", "/user/level").then(function (lv) { vipLv = lv; vipAt = Date.now(); vipBusy = false; vipSig = ""; vipKeep(lv); })
        .catch(function () { vipBusy = false; vipAt = Date.now(); });
    }
    if (!vipLv) return;
    var cap = function (x) { x = String(x || ""); return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase(); };
    var cur = vipLv.currentLevelName && vipLv.currentLevelName !== "none" ? String(vipLv.currentLevelName).toLowerCase() : "";
    var nx = vipLv.nextLevelName ? String(vipLv.nextLevelName).toLowerCase() : "";
    var pct = nx ? Math.max(0, Math.min(100, Math.round(+vipLv.nextLevelProgressionPercentage || 0))) : 100;
    var sig = lang() + "|" + cur + "|" + nx + "|" + pct;
    var tier = function (k, cls) {
      var art = CFG.tierArt[k];
      return '<span class="' + (cls || "") + '">' + (art ? '<img src="' + esc(art) + '" alt="">' : "") + esc(k ? cap(k) : T("Unranked")) + "</span>";
    };
    var put = function (host, page) {
      if (!host) return;
      var box = host.querySelector(".bpa-vipp");
      if (box && box.getAttribute("data-sig") === sig) return;
      if (!box) {
        box = document.createElement("div"); box.className = "bpa-vipp" + (page ? " bpa-vipp--page" : ""); host.appendChild(box);
        if (page) { host.classList.add("bpa-vipcta"); var hero = host.closest(".bp-vip__hero"); if (hero) hero.classList.add("bpa-viphero"); }
      }
      box.setAttribute("data-sig", sig);
      box.innerHTML = '<div class="bpa-vipp-h"><span>' + esc(T("Your VIP progress")) + "</span>" +
        (page ? "" : '<a href="/' + lang() + CFG.vipPath + '">' + esc(T("VIP Club")) + " " + I.chev + "</a>") + "</div>" + body;
    };
    var body = '<div class="bpa-vipp-b"><div class="bpa-vipp-r"><span>' + (nx ? TH("{p} to {x}", { p: "<b>" + pct + "%</b>", x: esc(cap(nx)) }) : esc(T("Top level reached"))) + "</span></div>" +
      '<div class="bpa-vipp-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="bpa-vipp-t">' + tier(cur) + (nx ? tier(nx, "nx") : "") + "</div></div>";
    /* v0.87: while the Rips banner shows, no VIP card in the hero; until the first /xmas answer (at most
       CFG.rips.holdMs) neither, so the card never shows and then swaps */
    var rwOn = left && CFG.rips ? (rwModel() || (!RW_DEMO && !rwAt && Date.now() - rwT0 < CFG.rips.holdMs)) : false;
    if (rwOn) { var vb0 = left.querySelector(".bpa-vipp"); if (vb0) vb0.remove(); } else put(left, false);
    put(cta, true);
    if (left) rwPut(left);
  }
  function tick() {
    var mount = document.querySelector(CFG.mountSelector);
    var g = CFG.global !== false;
    var on = g && loggedIn();
    if (g !== gate) {
      gate = g;
      injectCSS();
      document.documentElement.classList.toggle("bpa-gate", g);
      if (!g) { close(); var lp = document.querySelector(".bpa-lpill"); if (lp) lp.remove(); }
    }
    if (on !== active) {
      active = on;
      document.documentElement.classList.toggle("bpa-on", on);
      if (UI.open && UI.stack[0] && UI.stack[0].name !== "lang") close();
      if (mount) mount.removeAttribute("data-bpa");
    }
    if (mount) renderLauncher(mount, on);
    if (g) { enhanceLangButton(); enhanceAuth(); }
    if (on) { depTick(false); syncHeader(); vipHero(); }
    if (UI.open) sbHoldTick();
    if (UI.open && UI.layout === "pop") position();
  }
  injectCSS();
  /* v0.57, no flicker on load. The poll found the platform header up to pollMs after it was painted, and only then
     restyled it and added the buttons, the flag pill and the VIP card.
     1. A stored user id means a session is likely: switch the header styles on before the header exists, so it is
        painted restyled (every html.bpa-on rule is scoped to the logged-in header, so it is harmless when wrong;
        taken back after the burst if no header came).
     2. For the first seconds a pass on every frame (before paint) catches the header the moment it is rendered.
        The interval stays as the fallback: hidden tabs do not run animation frames. */
  var early = false;
  try { if (CFG.global !== false && localStorage.userId) { document.documentElement.classList.add("bpa-on"); early = true; } } catch (e) { /* ignore */ }
  tick();
  setInterval(tick, CFG.pollMs);
  (function () {
    var end = Date.now() + 5000;
    function fast() {
      try {
        var on = CFG.global !== false && loggedIn();
        if (on !== active) tick();
        else { if (gate) enhanceLangButton(); if (on) { syncHeader(); vipHero(); } }
      } catch (e) { /* the interval carries on */ }
      if (Date.now() < end) requestAnimationFrame(fast);
    }
    if (window.requestAnimationFrame) requestAnimationFrame(fast);
    setTimeout(function () { if (early && !active) document.documentElement.classList.remove("bpa-on"); }, 6000);
  })();
  /* a faster pass while a login/register modal is open, so the facelift lands before the first paint is noticed */
  setInterval(function () { if (gate && document.querySelector(".modal-dialog.user-modal")) enhanceAuth(); }, 120);

  /* v0.71: the platform cashier's KYC window, calmer (RW, 10 Nov 2026): no tabs, a shield, a heading, one line of text and
     the platform's own Verify account link styled as our primary button. Only the KYC-required state is touched. */
  function enhanceKyc() {
    var m = document.querySelector(".cashier-modal, .cashier-mobile-modal");
    if (!m) return;
    var btn = m.querySelector('[data-testid="profile-kyc-start"]'), al = m.querySelector(".alert-danger");
    if (!btn || !al) { if (m.classList.contains("bpa-kyc")) m.classList.remove("bpa-kyc"); return; }
    if (!document.getElementById("bpa-kyc-css")) {
      var st = document.createElement("style"); st.id = "bpa-kyc-css";
      st.textContent = ".bpa-kyc .tabbar-container,.bpa-kyc .alert-danger,.bpa-kyc .addMargin{display:none!important}.bpa-kyc .modal-body{padding:8px 24px 32px!important}.bpa-kyc .content-wrapper{display:flex;flex-direction:column;align-items:center;text-align:center}.bpa-kyc-box{display:flex;flex-direction:column;align-items:center;max-width:400px;margin:14px auto 24px;text-align:center}.bpa-kyc-ic{width:64px;height:64px;border-radius:50%;background:rgba(31,228,141,.12);display:flex;align-items:center;justify-content:center;margin-bottom:16px}.bpa-kyc-ic svg{width:30px;height:30px;stroke:#1FE48D;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.bpa-kyc-h{font:900 20px/1.3 'Aeonik-Black','Aeonik-Bold',Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#FFFFFF;margin:0 0 8px}.bpa-kyc-t{font:400 14px/1.55 Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#9FB1C3;margin:0}.bpa-kyc .not-started-button-container{display:flex;justify-content:center;width:100%}.bpa-kyc .not-started-button-container a.btn{width:auto!important;min-width:200px;height:46px;padding:0 28px!important;border:0!important;border-radius:12px!important;background:#1FE48D!important;color:#052012!important;font:700 14px/1 'Aeonik-Bold',Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif!important;letter-spacing:.14px;text-transform:none!important;display:inline-flex!important;align-items:center;justify-content:center;box-shadow:none!important;margin:0!important}.bpa-kyc .not-started-button-container a.btn:hover{filter:brightness(1.06)}";
      document.head.appendChild(st);
    }
    if (!m.classList.contains("bpa-kyc")) m.classList.add("bpa-kyc");
    var bc = btn.closest(".not-started-button-container") || btn, cw = bc.parentNode;
    if (cw && !cw.querySelector(".bpa-kyc-box")) {
      var b = document.createElement("div"); b.className = "bpa-kyc-box";
      b.innerHTML = '<div class="bpa-kyc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 9.5C8 19.3 5 15.5 5 11V6z"/><path d="M9 11.8l2.1 2.1L15.2 9.8"/></svg></div>' +
        '<h3 class="bpa-kyc-h">' + esc(T("Verify your identity")) + '</h3><p class="bpa-kyc-t">' + esc(T("We need to verify your identity before you are allowed to make transactions. Please complete the KYC procedure.")) + "</p>";
      cw.insertBefore(b, bc);
    }
  }
  setInterval(function () { try { enhanceKyc(); } catch (e) { /* ignore */ } }, 250);

  /* v0.95 (RW, 21 Nov 2026): the reward center switches the header currency to a reward's currency, the same way
     as the balance list does */
  function setCurrencyFromOutside(code, opts) {
    if (!code || hiddenCur(code)) return false;
    var from = activeCode();
    if (String(from).toUpperCase() === String(code).toUpperCase()) return true;
    var ok = setActive(code);
    track("cur_switch", { from: from, to: code, where: (opts && opts.where) || "reward_center", ok: ok });
    if (!(opts && opts.quiet)) toast(T("Switched to {c}", { c: code }));
    return ok;
  }
  window.BPAccount = { rewardsCount: rewardsCount, open: openView, deposit: openDeposit, currency: activeCode, setCurrency: setCurrencyFromOutside, withdraw: openWithdraw, page: openPage, close: close, auth: openAuth, config: CFG, i18nMissing: function () { return Object.keys(MISS); } };
})();
