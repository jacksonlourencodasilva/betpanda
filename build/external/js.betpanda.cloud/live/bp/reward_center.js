/* Betpanda Reward Center v2.54 (mount: <div id="bp-reward-center"></div>) */
(function () {
  "use strict";
  if (window.__bpRewardCenter) return;
  window.__bpRewardCenter = true;

  /* ---------- Config (override with window.BP_REWARD_CENTER_CONFIG before this script loads) ---------- */
  var CFG = Object.assign({
    mountSelector: "#bp-reward-center, .bp-reward-center",
    api: "/rest",
    /* v2.49: where deposit rewards are looked up when the site's currency list cannot be read */
    nextCurrencies: ["USDT", "USDC", "uBTC", "ETH", "SOL", "LTC", "TRX", "BNB", "DOGE", "XRP", "TON", "SHIB", "SAND"],
    /* v2.46: game names for the bonus terms pop-up; the lobby's own catalogue (null: counts only) */
    gameCatalog: "https://d2la6xna3m8pzm.cloudfront.net/catalog",
    refreshMs: 60000,            /* background refresh of all data */
    soonSeconds: 3600,           /* countdowns pulse in the last hour */
    cashbackMock: { dow: 3, hour: 13 }, /* used only if the platform has no scheduled cashback */
    /* Recurring promos shown under "Coming up". All times UTC. dow: 0 Sun ... 6 Sat */
    schedule: [],
    raffleSlug: "weekly-raffle",
    promotionsSlug: "promotions",
    /* Weekly streak: MOCK until wired to real data (same values as the sidebar) */
    streak: null,
    historyPageSize: 8,
    /* Refer a friend block (uses the platform's referral endpoints). Off unless the brand runs referrals */
    referrals: true,
    /* Invite a friend (v2.27, RW 12 Nov 2026): open from `tier`, up to `max` friends (caps the platform's limit).
       When a friend reaches `tier` both players get `spins` free spins of `value`, winnings wager-free.
       The tab texts and the terms use these values; `url` is the VIP Club page named in the terms */
    refer: { tier: "silver", max: 10, spins: 50, value: "€0.20", xp: "10,000", brand: "Betpanda",
      url: "https://betpandacasino.io/en/promo/vip-club/",
      /* banner picture (Le Panda game card); without it the banner shows two tier medals */
      art: "https://cdn.betpanda.cloud/cdn-cgi/image/format=webp,width=240,quality=75,fit=contain,sharpen=1/games/hacksawgaming-lepandatown-portrait-fade.jpg" },
    vipSlug: "vip-club",
    tierArt: {
      bronze: "https://d3ec3n7kizfkuy.cloudfront.net/tier_bronze_6b37d7120b.png",
      silver: "https://d3ec3n7kizfkuy.cloudfront.net/tier_silver_9e4f686a29.png",
      gold: "https://d3ec3n7kizfkuy.cloudfront.net/tier_gold_496a45fb7c.png",
      platinum: "https://d3ec3n7kizfkuy.cloudfront.net/tier_platinum_71aff2974f.png",
      diamond: "https://d3ec3n7kizfkuy.cloudfront.net/tier_diamond_936252a2f2.png"
    },
    /* History totals: categories, and how rewards/bonuses are sorted into them (by name) */
    totals: ["cashback", "freespins", "freebets", "reload", "manual", "cash"],
    cashbackMatch: /cash\s?back|rake\s?back/i,
    reloadMatch: /reload/i,
    /* Monday Free Bet: paid Monday by 13:00 UTC. Tiers = [net sportsbook loss in EUR, free bet] from the promo page */
    /* Region lock for free spins: same blocked-game list and lock icon as the lobby. Set to null to switch off */
    geo: { base: "https://d2la6xna3m8pzm.cloudfront.net/", icon: "https://d38tmx6suc2vcj.cloudfront.net/geo_secure_65d432998f.svg", ttl: 300000 },
    mondayFreeBet: { hour: 13, slug: "monday-freebet", symbol: "$",
      tiers: [[50, 5], [100, 10], [200, 20], [500, 50], [1000, 100], [5000, 500], [10000, 1000], [50000, 5000]] },
    /* Sportsbook Welcome Offer card (v2.26): the player's progress from `source` (GET on the site's own domain, a
       Worker that reads the session cookie). Shown while the offer runs (IN_PROGRESS, not past expiresAt) and while a
       completed offer's free bet is on its way (COMPLETED, paidAt null). source null: never shown (Cryptorino has no
       sportsbook welcome offer). The example card below (mode "mock", made-up progress, Preview tag) appears only in
       demo mode (?rc-demo). Set sbWelcome to null to never show the card. */
    sbWelcome: { mode: "mock", source: "/sbwo/progress", slug: "sportsbook-welcome-offer", symbol: "$", deposit: 200, factor: 8, wagered: 1040, bets: 3, minBets: 4, daysLeft: 9, max: 1000,
      image: "https://d3ec3n7kizfkuy.cloudfront.net/betpanda2/promo_7_lg_d7391f2656.jpg" }
  }, window.BP_REWARD_CENTER_CONFIG || {});

  /* ---------- i18n ---------- */
  var TX = {
    en: {
      btGeneral: "General terms", btType: "Type", btParachute: "Parachute bonus", btParachuteD: "Added right away. It can be withdrawn once the wagering requirement is met.", btBounty: "Bounty bonus", btBountyD: "Paid out once the wagering requirement is met.", btAmount: "Bonus amount", btPctDep: "{p}% of your deposit", btWager: "Wagering requirement", btMaxBet: "Max bet", btMinDep: "Min deposit", btMaxDep: "Max deposit", btDays: "Days to complete", btExpires: "Expires", btGames: "Included games", btContrib: "Turnover contribution", btOdds: "Odds", btOddsV: "{a} to {b}", btLive: "Live betting", btPre: "Pre-match betting", btYes: "Yes", btNo: "No", btShowAll: "Show all ({n})", btShowLess: "Show less", btNGames: "{n} games", btLoading: "Loading…",
      title: "Reward Center", sub: "Your free spins, free bets, bonuses and cashback in one place.",
      ready: "Ready to claim", active: "Active bonuses", offers: "Available offers", coming: "Coming up", history: "History",
      readyN: "To claim", activeN: "Active bonuses", nextCb: "Next cashback",
      claim: "Claim", claiming: "Claiming", play: "Play now", bet: "Place bet", claimed: "Claimed", expired: "Expired", expiresIn: "Expires in",
      spinsN: "{n} free spins", perSpin: "{v} per spin", freespins: "Free spins", freebet: "Free bet", sbFreeBet: "Sportsbook Free Bet", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bonus", reward: "Reward",
      wagered: "Wagered", terms: "Terms", hide: "Hide", cancelBonus: "Cancel bonus", openOffers: "Open offers", openOffersSub: "An open bonus offer can block withdrawals. Activate it or decline it.", cancelQ: "Cancel? The bonus funds will be lost.", yes: "Yes, cancel", no: "Keep it",
      activate: "Activate", decline: "Decline", declineQ: "Decline this offer?", nextDep: "On your next deposit", deposit: "Deposit",
      emptyReady: "Nothing to claim right now", emptyReadyTxt: "New free spins, free bets and cashback land here as soon as you earn them.", seePromos: "See promotions",
      emptyActive: "No active bonuses", emptyActiveTxt: "Activate an offer or make a deposit to start one.", emptyHist: "No history yet",
      weeklyCb: "Weekly Cashback", estimate: "Estimated", notEligible: "Not eligible yet", payingOut: "Paying out now", cbClaim: "Claim cashback",
      rfKick: "Invite a friend", rfHead: "{n} Free Spins", rfSub: "For you and your friend when they reach Silver.", rfWf: "Wager-free winnings", rfLock: "Unlocks at Silver", rfLockS: "Reach Silver in the VIP Club to start inviting friends.", rfStInv: "Invited", rfStSil: "Reached Silver", rfS1: "Share your link", rfD1: "Send it to up to {max} friends.", rfS2: "Your friend reaches Silver", rfD2: "{xp} XP in the VIP Club.", rfS3: "You both get {n} free spins", rfD3: "{v} per spin, winnings are wager-free.", rfMsg: "Join me on {b}! When you reach Silver in the VIP Club, we both get {n} free spins.",
      refTermsX: "1. Who can invite. The program is open to registered {b} players who have reached Silver in the VIP Club. Each player can invite up to {max} friends.\n\n2. Who can be invited. Your friend must open a new {b} account through your personal invite link, after your own account was created. Players who already have an account, and players who live in a restricted country listed in our Terms and Conditions, cannot be invited.\n\n3. The reward. When your friend reaches Silver in the VIP Club ({xp} XP), you and your friend each get {n} free spins worth {v} per spin. How XP is earned and which games count is explained on the VIP Club page: {url}\n\n4. Wager-free winnings. Winnings from these free spins come with no wagering requirement.\n\n5. Using the free spins. The free spins are credited to your account on the game shown with the reward and must be used before they expire.\n\n6. Fair play. One account per person. Duplicate or linked accounts, inviting yourself and any other abuse of the program are not allowed. In those cases {b} may withhold or remove the rewards and close the accounts involved.\n\n7. General. {b} may change or end the program at any time. Our general Terms and Conditions apply.",
      refTermsH: "Invite a Friend: Terms and Conditions",
      rfFr: "Your friends", rfEmpty: "No friends invited yet", rfEmptyS: "Share your link. Each friend's progress to Silver shows here.", rfJoined: "Joined {d}", rfLink: "Your invite link",
      rfXp: "They reach {xp} XP", rfInvUp: "Invite up to {max} friends", rfMore: "{n} more friends to invite.",
      tabm_claim: "To Claim", tabm_offers: "Offers", tabm_vip: "VIP-Club",
      rakebackP: "Daily Rakeback", freebetP: "Monday Free Bet", reloadP: "Thursday Reload", raffle: "Weekly Raffle", tickets: "tickets",
      streak: "Weekly Streak", daysLeft: "days to go", unlocked: "Wheel unlocked",
      vip: "VIP level", toNext: "to {x}", maxLvl: "Top level reached",
      login: "Log in to see your rewards", loginTxt: "Your free spins, free bets, bonuses and cashback will show up here.", loginBtn: "Log in",
      loadErr: "Could not load your rewards.", retry: "Try again", actErr: "Something went wrong. Please try again.", gone: "This offer is no longer available.",
      all: "All", completed: "Completed", cancelled: "Cancelled", lost: "Lost", running: "Running",
      refTitle: "Refer a friend", refSub: "Share your link. When friends sign up and qualify, you get rewarded.",
      refLeft: "{n} invites left", refFull: "Invite limit reached", refCopy: "Copy link", refCopied: "Link copied", refShare: "Share",
      refFriends: "Friends", refEarned: "Earned", refUser: "User", refQualified: "Qualified", refQualifying: "Qualifying",
      refInvitedBy: "Invited by", refYou: "Your progress", refHow: "How it works", refTerms: "Terms of Use",
      refS1: "Invite your friends", refD1: "Share your link with others",
      refS2: "Your friends sign up", refD2: "With your referral link",
      refS3: "Your friends qualify", refD3: "By making wagers and other stated qualifying actions",
      refS4: "Get rewards!", refD4: "Invite more friends for more rewards",
      tab_claim: "To claim", tab_active: "Active", tab_upcoming: "Upcoming", tab_refer: "Friend Spins", tab_history: "History",
      vipClub: "VIP Club", tierN: "Tier {n}", noTier: "No tier yet",
      mfbTitle: "Monday Free Bet", mfbPaid: "Paid every Monday by 13:00 UTC", mfbTier: "Your tier this week", mfbEst: "Est. free bet", mfbNone: "No tier yet", cbNone: "No cashback yet",
      mfbBasis: "Estimate based on your settled sportsbook bets since Monday 00:00 UTC. The final amount is confirmed at payout.", learnMore: "Learn more",
      preview: "Preview", sbwTitle: "Sportsbook Welcome Offer", sbwSub: "100% free bet up to {v}", sbwBets: "Bets placed", sbwDays: "Days left", sbwReward: "Your free bet", sbwPaying: "Offer complete! Your free bet is on its way.", geoTag: "Not available in your region", geoBody: "This game isn't available in your region. If you're using a VPN, please disable it and try again.",
      cat_cashback: "Cashback", cat_freespins: "Free spins", cat_freebets: "Free bets", cat_reload: "Reload bonuses", cat_manual: "Manual bonuses", cat_cash: "Cash rewards",
      received: "{n} received", totalsNote: "All-time totals in EUR at today's rates.", allTime: "All time", last30: "Last 30 days", stale: "Connection lost. Reload to see your latest rewards.", reload: "Reload", readySub: "Rewards you have earned. Claim them before they expire.", offersSub: "Extra offers you can activate.", geoSub: "These rewards can't be used in your current location.", sortBy: "Sort by", sortExp: "Expiry time", sortNew: "Newest", upSub: "See what you're earning and when it becomes available.", calc: "Calculating", payCd: "Payout countdown", autoCredit: "Automatically credited when the weekly period ends.", prizePool: "Prize pool",
      showMore: "Show more", today: "Today", tomorrow: "Tomorrow", done: "Claimed! Enjoy."
    },
    de: {
      btGeneral: "Allgemeine Bedingungen", btType: "Art", btParachute: "Parachute-Bonus", btParachuteD: "Wird sofort gutgeschrieben. Auszahlbar, sobald die Umsatzbedingung erfüllt ist.", btBounty: "Bounty-Bonus", btBountyD: "Wird ausgezahlt, sobald die Umsatzbedingung erfüllt ist.", btAmount: "Bonusbetrag", btPctDep: "{p} % deiner Einzahlung", btWager: "Umsatzbedingung", btMaxBet: "Max. Einsatz", btMinDep: "Min. Einzahlung", btMaxDep: "Max. Einzahlung", btDays: "Tage zum Erfüllen", btExpires: "Läuft ab", btGames: "Enthaltene Spiele", btContrib: "Umsatzbeitrag", btOdds: "Quoten", btOddsV: "{a} bis {b}", btLive: "Live-Wetten", btPre: "Pre-Match-Wetten", btYes: "Ja", btNo: "Nein", btShowAll: "Alle anzeigen ({n})", btShowLess: "Weniger anzeigen", btNGames: "{n} Spiele", btLoading: "Wird geladen…",
      title: "Bonus-Center", sub: "Freispiele, Freebets, Boni und Cashback an einem Ort.",
      ready: "Bereit zum Abholen", active: "Aktive Boni", offers: "Verfügbare Angebote", coming: "Demnächst", history: "Verlauf",
      readyN: "Abholbereit", activeN: "Aktive Boni", nextCb: "Nächstes Cashback",
      claim: "Abholen", claiming: "Wird abgeholt", play: "Jetzt spielen", bet: "Wette platzieren", claimed: "Abgeholt", expired: "Abgelaufen", expiresIn: "Läuft ab in",
      spinsN: "{n} Freispiele", perSpin: "{v} pro Spin", freespins: "Freispiele", freebet: "Freebet", sbFreeBet: "Sportsbook-Freebet", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bonus", reward: "Belohnung",
      wagered: "Umgesetzt", terms: "Bedingungen", hide: "Ausblenden", cancelBonus: "Bonus stornieren", openOffers: "Offene Angebote", openOffersSub: "Ein offenes Bonusangebot kann Auszahlungen blockieren. Aktiviere es oder lehne es ab.", cancelQ: "Stornieren? Das Bonusguthaben verfällt.", yes: "Ja, stornieren", no: "Behalten",
      activate: "Aktivieren", decline: "Ablehnen", declineQ: "Dieses Angebot ablehnen?", nextDep: "Bei deiner nächsten Einzahlung", deposit: "Einzahlen",
      emptyReady: "Gerade nichts abzuholen", emptyReadyTxt: "Neue Freispiele, Freebets und Cashback landen hier, sobald du sie verdienst.", seePromos: "Aktionen ansehen",
      emptyActive: "Keine aktiven Boni", emptyActiveTxt: "Aktiviere ein Angebot oder zahle ein, um loszulegen.", emptyHist: "Noch kein Verlauf",
      weeklyCb: "Wöchentliches Cashback", estimate: "Geschätzt", notEligible: "Noch nicht berechtigt", payingOut: "Wird jetzt ausgezahlt", cbClaim: "Cashback abholen",
      rfKick: "Freunde einladen", rfHead: "{n} Freispiele", rfSub: "Für dich und deinen Freund, sobald er Silver erreicht.", rfWf: "Gewinne ohne Umsatz", rfLock: "Ab Silver freigeschaltet", rfLockS: "Erreiche Silver im VIP Club, um Freunde einzuladen.", rfStInv: "Eingeladen", rfStSil: "Silver erreicht", rfS1: "Teile deinen Link", rfD1: "Schicke ihn an bis zu {max} Freunde.", rfS2: "Dein Freund erreicht Silver", rfD2: "{xp} XP im VIP Club.", rfS3: "Ihr bekommt beide {n} Freispiele", rfD3: "{v} pro Spin, Gewinne ohne Umsatzbedingungen.", rfMsg: "Spiel mit mir auf {b}! Wenn du im VIP Club Silver erreichst, bekommen wir beide {n} Freispiele.",
      refTermsX: "1. Wer einladen kann. Das Programm steht registrierten Spielern von {b} offen, die im VIP Club Silver erreicht haben. Jeder Spieler kann bis zu {max} Freunde einladen.\n\n2. Wer eingeladen werden kann. Dein Freund muss über deinen persönlichen Einladungslink ein neues Konto bei {b} eröffnen, nachdem dein eigenes Konto erstellt wurde. Spieler, die bereits ein Konto haben, und Spieler mit Wohnsitz in einem der in unseren AGB genannten gesperrten Länder können nicht eingeladen werden.\n\n3. Die Belohnung. Wenn dein Freund im VIP Club Silver erreicht ({xp} XP), bekommen du und dein Freund jeweils {n} Freispiele im Wert von {v} pro Spin. Wie du XP sammelst und welche Spiele zählen, erfährst du auf der VIP-Club-Seite: {url}\n\n4. Gewinne ohne Umsatzbedingungen. Für Gewinne aus diesen Freispielen gelten keine Umsatzbedingungen.\n\n5. Nutzung der Freispiele. Die Freispiele werden deinem Konto für das bei der Belohnung angezeigte Spiel gutgeschrieben und müssen vor ihrem Ablauf genutzt werden.\n\n6. Fair Play. Ein Konto pro Person. Doppelte oder verknüpfte Konten, Selbsteinladungen und jeder andere Missbrauch des Programms sind nicht erlaubt. In diesen Fällen kann {b} die Belohnungen zurückhalten oder entfernen und die betroffenen Konten schließen.\n\n7. Allgemeines. {b} kann das Programm jederzeit ändern oder beenden. Es gelten unsere Allgemeinen Geschäftsbedingungen.",
      refTermsH: "Freunde einladen: Teilnahmebedingungen",
      rfFr: "Deine Freunde", rfEmpty: "Noch keine Freunde eingeladen", rfEmptyS: "Teile deinen Link. Hier siehst du den Fortschritt jedes Freundes bis Silver.", rfJoined: "Dabei seit {d}", rfLink: "Dein Einladungslink",
      rfXp: "Sie erreichen {xp} XP", rfInvUp: "Lade bis zu {max} Freunde ein", rfMore: "Noch {n} Freunde zum Einladen.",
      tabm_claim: "Abholen", tabm_offers: "Angebote", tabm_vip: "VIP-Club",
      rakebackP: "Tägliches Rakeback", freebetP: "Montags-Freebet", reloadP: "Donnerstags-Reload", raffle: "Wöchentliche Verlosung", tickets: "Lose",
      streak: "Wochen-Serie", daysLeft: "Tage bis zum Glücksrad", unlocked: "Glücksrad freigeschaltet",
      vip: "VIP-Level", toNext: "bis {x}", maxLvl: "Höchstes Level erreicht",
      login: "Einloggen und Belohnungen sehen", loginTxt: "Deine Freispiele, Freebets, Boni und dein Cashback erscheinen hier.", loginBtn: "Einloggen",
      loadErr: "Belohnungen konnten nicht geladen werden.", retry: "Erneut versuchen", actErr: "Etwas ist schiefgelaufen. Bitte versuche es erneut.", gone: "Dieses Angebot ist nicht mehr verfügbar.",
      all: "Alle", completed: "Abgeschlossen", cancelled: "Storniert", lost: "Verloren", running: "Läuft",
      refTitle: "Freunde einladen", refSub: "Teile deinen Link. Wenn sich Freunde anmelden und qualifizieren, wirst du belohnt.",
      refLeft: "Noch {n} Einladungen", refFull: "Einladungslimit erreicht", refCopy: "Link kopieren", refCopied: "Link kopiert", refShare: "Teilen",
      refFriends: "Freunde", refEarned: "Verdient", refUser: "Nutzer", refQualified: "Qualifiziert", refQualifying: "Qualifiziert sich",
      refInvitedBy: "Eingeladen von", refYou: "Dein Fortschritt", refHow: "So funktioniert's", refTerms: "Nutzungsbedingungen",
      refS1: "Lade deine Freunde ein", refD1: "Teile deinen Link mit anderen",
      refS2: "Deine Freunde melden sich an", refD2: "Mit deinem Empfehlungslink",
      refS3: "Deine Freunde qualifizieren sich", refD3: "Durch Einsätze und andere genannte Qualifikationsaktionen",
      refS4: "Belohnungen erhalten!", refD4: "Lade mehr Freunde ein für mehr Belohnungen",
      tab_claim: "Abholen", tab_active: "Aktiv", tab_upcoming: "Demnächst", tab_refer: "Freundes-Spins", tab_history: "Verlauf",
      vipClub: "VIP Club", tierN: "Stufe {n}", noTier: "Noch keine Stufe",
      mfbTitle: "Montags-Freebet", mfbPaid: "Jeden Montag bis 13:00 UTC ausgezahlt", mfbTier: "Deine Stufe diese Woche", mfbEst: "Geschätzte Freebet", mfbNone: "Noch keine Stufe", cbNone: "Noch kein Cashback",
      mfbBasis: "Schätzung basierend auf deinen abgerechneten Sportwetten seit Montag 00:00 UTC. Der endgültige Betrag wird bei der Auszahlung bestätigt.", learnMore: "Mehr erfahren",
      preview: "Vorschau", sbwTitle: "Sportwetten-Willkommensangebot", sbwSub: "100 % Freebet bis zu {v}", sbwBets: "Platzierte Wetten", sbwDays: "Verbleibende Tage", sbwReward: "Deine Freebet", sbwPaying: "Angebot abgeschlossen! Deine Freebet ist unterwegs.", geoTag: "In deiner Region nicht verfügbar", geoBody: "Dieses Spiel ist in deiner Region nicht verfügbar. Wenn du ein VPN nutzt, deaktiviere es bitte und versuche es erneut.",
      cat_cashback: "Cashback", cat_freespins: "Freispiele", cat_freebets: "Freebets", cat_reload: "Reload-Boni", cat_manual: "Manuelle Boni", cat_cash: "Bargeldprämien",
      received: "{n} erhalten", totalsNote: "Gesamtwerte in EUR zum heutigen Kurs.", allTime: "Gesamt", last30: "Letzte 30 Tage", stale: "Verbindung unterbrochen. Lade neu, um deine aktuellen Belohnungen zu sehen.", reload: "Neu laden", readySub: "Belohnungen, die du verdient hast. Hol sie ab, bevor sie ablaufen.", offersSub: "Zusätzliche Angebote, die du aktivieren kannst.", geoSub: "Diese Belohnungen sind an deinem aktuellen Standort nicht nutzbar.", sortBy: "Sortieren nach", sortExp: "Ablaufzeit", sortNew: "Neueste", upSub: "Sieh, was du verdienst und wann es verfügbar wird.", calc: "Wird berechnet", payCd: "Auszahlung in", autoCredit: "Wird automatisch gutgeschrieben, wenn die Woche endet.", prizePool: "Preispool",
      showMore: "Mehr anzeigen", today: "Heute", tomorrow: "Morgen", done: "Abgeholt! Viel Spaß."
    },
    ja: {
      btGeneral: "一般規約", btType: "種類", btParachute: "パラシュートボーナス", btParachuteD: "すぐに付与され、賭け条件を達成すると出金できます。", btBounty: "バウンティボーナス", btBountyD: "賭け条件を達成すると支払われます。", btAmount: "ボーナス額", btPctDep: "入金額の{p}%", btWager: "賭け条件", btMaxBet: "最大ベット額", btMinDep: "最低入金額", btMaxDep: "最大入金額", btDays: "達成期限（日数）", btExpires: "有効期限", btGames: "対象ゲーム", btContrib: "賭け条件への貢献率", btOdds: "オッズ", btOddsV: "{a}〜{b}", btLive: "ライブベット", btPre: "試合前ベット", btYes: "はい", btNo: "いいえ", btShowAll: "すべて表示（{n}）", btShowLess: "表示を減らす", btNGames: "{n}ゲーム", btLoading: "読み込み中…",
      title: "リワードセンター", sub: "フリースピン、フリーベット、ボーナス、キャッシュバックをまとめてチェック。",
      ready: "受け取り可能", active: "有効なボーナス", offers: "利用可能なオファー", coming: "近日公開", history: "履歴",
      readyN: "受取可能", activeN: "有効なボーナス", nextCb: "次回キャッシュバック",
      claim: "受け取る", claiming: "受け取り中", play: "今すぐプレイ", bet: "ベットする", claimed: "受取済み", expired: "期限切れ", expiresIn: "有効期限まで",
      spinsN: "フリースピン{n}回", perSpin: "1スピン{v}", freespins: "フリースピン", freebet: "フリーベット", sbFreeBet: "スポーツブック フリーベット", cashback: "キャッシュバック", rakeback: "レーキバック", bonus: "ボーナス", reward: "リワード",
      wagered: "賭け済み", terms: "規約", hide: "閉じる", cancelBonus: "ボーナスをキャンセル", openOffers: "未処理のオファー", openOffersSub: "未処理のボーナスオファーがあると出金できない場合があります。有効化するか辞退してください。", cancelQ: "キャンセルしますか？ボーナス資金は失われます。", yes: "キャンセルする", no: "保持する",
      activate: "有効化", decline: "辞退", declineQ: "このオファーを辞退しますか？", nextDep: "次回の入金時", deposit: "入金",
      emptyReady: "現在受け取れるものはありません", emptyReadyTxt: "獲得したフリースピン、フリーベット、キャッシュバックはここに届きます。", seePromos: "プロモーションを見る",
      emptyActive: "有効なボーナスはありません", emptyActiveTxt: "オファーを有効化するか入金して始めましょう。", emptyHist: "履歴はまだありません",
      weeklyCb: "ウィークリーキャッシュバック", estimate: "見込み額", notEligible: "まだ対象外です", payingOut: "支払い中", cbClaim: "キャッシュバックを受け取る",
      rfKick: "友達を招待", rfHead: "フリースピン{n}回", rfSub: "友達がSilverに到達すると、あなたと友達の両方に。", rfWf: "賭け条件なしの勝利金", rfLock: "Silverで解放", rfLockS: "VIPクラブでSilverに到達すると、友達を招待できます。", rfStInv: "招待済み", rfStSil: "Silver到達", rfS1: "リンクをシェア", rfD1: "最大{max}人の友達に送れます。", rfS2: "友達がSilverに到達", rfD2: "VIPクラブで{xp} XP。", rfS3: "2人ともフリースピン{n}回", rfD3: "1回{v}、勝利金は賭け条件なし。", rfMsg: "{b}で一緒に遊ぼう！VIPクラブでSilverに到達すると、2人ともフリースピン{n}回がもらえます。",
      refTermsX: "1. 招待できる方。本プログラムは、VIPクラブでSilverに到達した{b}の登録プレイヤーが対象です。各プレイヤーは最大{max}人まで友達を招待できます。\n\n2. 招待される方の条件。友達は、あなたのアカウント作成後に、あなた専用の招待リンクから新しい{b}アカウントを開設する必要があります。すでにアカウントをお持ちの方、および利用規約に記載の制限国にお住まいの方は招待できません。\n\n3. 特典。友達がVIPクラブでSilver（{xp} XP）に到達すると、あなたと友達にそれぞれ1回{v}のフリースピンが{n}回付与されます。XPの獲得方法と対象ゲームはVIPクラブのページをご覧ください：{url}\n\n4. 賭け条件なし。これらのフリースピンによる勝利金に賭け条件はありません。\n\n5. フリースピンの利用。フリースピンは特典に表示されたゲームでアカウントに付与され、有効期限までにご利用いただく必要があります。\n\n6. フェアプレー。アカウントはお一人様1つまでです。重複アカウントや関連アカウント、自分自身の招待、その他プログラムの不正利用は禁止されています。その場合、{b}は特典の保留または取り消し、および該当アカウントの閉鎖を行うことがあります。\n\n7. 一般。{b}はいつでも本プログラムを変更または終了することができます。当社の利用規約が適用されます。",
      refTermsH: "友達招待プログラム利用規約",
      rfFr: "あなたの友達", rfEmpty: "まだ友達を招待していません", rfEmptyS: "リンクをシェアしましょう。友達ごとのSilverまでの進捗がここに表示されます。", rfJoined: "{d}に登録", rfLink: "あなたの招待リンク",
      rfXp: "友達が{xp} XPに到達", rfInvUp: "最大{max}人の友達を招待", rfMore: "あと{n}人招待できます。",
      tabm_claim: "受取可能", tabm_offers: "オファー", tabm_vip: "VIPクラブ",
      rakebackP: "デイリーレーキバック", freebetP: "月曜フリーベット", reloadP: "木曜リロード", raffle: "ウィークリー抽選", tickets: "枚",
      streak: "ウィークリーストリーク", daysLeft: "日でホイール解放", unlocked: "ホイール解放",
      vip: "VIPレベル", toNext: "{x}まで", maxLvl: "最高レベル達成",
      login: "ログインしてリワードを確認", loginTxt: "フリースピン、フリーベット、ボーナス、キャッシュバックがここに表示されます。", loginBtn: "ログイン",
      loadErr: "リワードを読み込めませんでした。", retry: "再試行", actErr: "エラーが発生しました。もう一度お試しください。", gone: "このオファーは現在ご利用いただけません。",
      all: "すべて", completed: "完了", cancelled: "キャンセル済み", lost: "敗北", running: "進行中",
      refTitle: "友達を紹介", refSub: "リンクをシェアしよう。友達が登録して条件を達成すると、報酬がもらえます。",
      refLeft: "残り{n}件の招待", refFull: "招待上限に達しました", refCopy: "リンクをコピー", refCopied: "リンクをコピーしました", refShare: "シェア",
      refFriends: "友達", refEarned: "獲得", refUser: "ユーザー", refQualified: "達成", refQualifying: "進行中",
      refInvitedBy: "招待者", refYou: "あなたの進捗", refHow: "利用方法", refTerms: "利用規約",
      refS1: "友達を招待", refD1: "リンクを友達にシェア",
      refS2: "友達が登録", refD2: "あなたの紹介リンクから",
      refS3: "友達が条件を達成", refD3: "ベットなど所定の条件を満たす",
      refS4: "報酬をゲット！", refD4: "もっと招待してもっと報酬を",
      tab_claim: "受取可能", tab_active: "有効", tab_upcoming: "今後", tab_refer: "フレンドスピン", tab_history: "履歴",
      vipClub: "VIPクラブ", tierN: "ティア{n}", noTier: "ティアなし",
      mfbTitle: "月曜フリーベット", mfbPaid: "毎週月曜13:00 UTCまでに付与", mfbTier: "今週のティア", mfbEst: "フリーベット見込み額", mfbNone: "ティアなし", cbNone: "キャッシュバックなし",
      mfbBasis: "月曜00:00 UTC以降に確定したスポーツベットに基づく見込み額です。最終金額は付与時に確定します。", learnMore: "詳しく見る",
      preview: "プレビュー", sbwTitle: "スポーツブック ウェルカムオファー", sbwSub: "最大{v}の100%フリーベット", sbwBets: "ベット数", sbwDays: "残り日数", sbwReward: "フリーベット", sbwPaying: "オファー達成！フリーベットはまもなく付与されます。", geoTag: "お住まいの地域ではご利用いただけません", geoBody: "このゲームはお住まいの地域ではご利用いただけません。VPNをご利用の場合は、無効にしてからもう一度お試しください。",
      cat_cashback: "キャッシュバック", cat_freespins: "フリースピン", cat_freebets: "フリーベット", cat_reload: "リロードボーナス", cat_manual: "手動ボーナス", cat_cash: "キャッシュリワード",
      received: "{n}件受取", totalsNote: "累計額は本日のレートでEUR換算しています。", allTime: "全期間", last30: "過去30日間", stale: "接続が切れました。再読み込みして最新の報酬を表示してください。", reload: "再読み込み", readySub: "獲得した報酬です。期限が切れる前に受け取りましょう。", offersSub: "有効化できる追加オファーです。", geoSub: "これらの報酬は現在の地域ではご利用いただけません。", sortBy: "並べ替え", sortExp: "有効期限", sortNew: "新しい順", upSub: "獲得見込みと受け取り可能になる時期を確認できます。", calc: "計算中", payCd: "支払いまで", autoCredit: "週の期間終了時に自動で付与されます。", prizePool: "賞金総額",
      showMore: "もっと見る", today: "今日", tomorrow: "明日", done: "受け取りました！お楽しみください。"
    },
    fr: {
      btGeneral: "Conditions générales", btType: "Type", btParachute: "Bonus parachute", btParachuteD: "Crédité immédiatement. Retirable une fois l'exigence de mise remplie.", btBounty: "Bonus prime", btBountyD: "Versé une fois l'exigence de mise remplie.", btAmount: "Montant du bonus", btPctDep: "{p} % de votre dépôt", btWager: "Exigence de mise", btMaxBet: "Mise max.", btMinDep: "Dépôt min.", btMaxDep: "Dépôt max.", btDays: "Jours pour compléter", btExpires: "Expire", btGames: "Jeux inclus", btContrib: "Contribution aux mises", btOdds: "Cotes", btOddsV: "{a} à {b}", btLive: "Paris en direct", btPre: "Paris avant-match", btYes: "Oui", btNo: "Non", btShowAll: "Tout afficher ({n})", btShowLess: "Afficher moins", btNGames: "{n} jeux", btLoading: "Chargement…",
      title: "Centre de récompenses", sub: "Tours gratuits, paris gratuits, bonus et cashback au même endroit.",
      ready: "À réclamer", active: "Bonus actifs", offers: "Offres disponibles", coming: "À venir", history: "Historique",
      readyN: "À réclamer", activeN: "Bonus actifs", nextCb: "Prochain cashback",
      claim: "Réclamer", claiming: "En cours", play: "Jouer", bet: "Parier", claimed: "Réclamé", expired: "Expiré", expiresIn: "Expire dans",
      spinsN: "{n} tours gratuits", perSpin: "{v} par tour", freespins: "Tours gratuits", freebet: "Pari gratuit", sbFreeBet: "Pari gratuit Sportsbook", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bonus", reward: "Récompense",
      wagered: "Misé", terms: "Conditions", hide: "Masquer", cancelBonus: "Annuler le bonus", openOffers: "Offres en attente", openOffersSub: "Une offre de bonus en attente peut bloquer les retraits. Activez-la ou refusez-la.", cancelQ: "Annuler ? Les fonds bonus seront perdus.", yes: "Oui, annuler", no: "Le garder",
      activate: "Activer", decline: "Refuser", declineQ: "Refuser cette offre ?", nextDep: "Sur votre prochain dépôt", deposit: "Déposer",
      emptyReady: "Rien à réclamer pour l’instant", emptyReadyTxt: "Vos nouveaux tours gratuits, paris gratuits et cashback arrivent ici dès que vous les gagnez.", seePromos: "Voir les promos",
      emptyActive: "Aucun bonus actif", emptyActiveTxt: "Activez une offre ou faites un dépôt pour commencer.", emptyHist: "Aucun historique",
      weeklyCb: "Cashback hebdo", estimate: "Estimé", notEligible: "Pas encore éligible", payingOut: "Versement en cours", cbClaim: "Réclamer le cashback",
      rfKick: "Parrainage", rfHead: "{n} tours gratuits", rfSub: "Pour vous et votre ami, dès qu’il atteint Silver.", rfWf: "Gains sans mise", rfLock: "Débloqué au niveau Silver", rfLockS: "Atteignez Silver dans le VIP Club pour inviter vos amis.", rfStInv: "Invités", rfStSil: "Silver atteint", rfS1: "Partagez votre lien", rfD1: "Envoyez-le à {max} amis maximum.", rfS2: "Votre ami atteint Silver", rfD2: "{xp} XP dans le VIP Club.", rfS3: "Vous recevez chacun {n} tours gratuits", rfD3: "{v} par tour, gains sans exigence de mise.", rfMsg: "Rejoins-moi sur {b} ! Quand tu atteins Silver dans le VIP Club, on reçoit chacun {n} tours gratuits.",
      refTermsX: "1. Qui peut inviter. Le programme est ouvert aux joueurs inscrits sur {b} ayant atteint le niveau Silver dans le VIP Club. Chaque joueur peut inviter jusqu’à {max} amis.\n\n2. Qui peut être invité. Votre ami doit ouvrir un nouveau compte {b} via votre lien d’invitation personnel, après la création de votre propre compte. Les joueurs qui ont déjà un compte, ainsi que ceux qui résident dans un pays restreint figurant dans nos conditions générales, ne peuvent pas être invités.\n\n3. La récompense. Lorsque votre ami atteint le niveau Silver dans le VIP Club ({xp} XP), vous et votre ami recevez chacun {n} tours gratuits d’une valeur de {v} par tour. La façon de gagner des XP et les jeux qui comptent sont expliqués sur la page du VIP Club : {url}\n\n4. Gains sans mise. Les gains issus de ces tours gratuits ne sont soumis à aucune exigence de mise.\n\n5. Utilisation des tours gratuits. Les tours gratuits sont crédités sur votre compte, sur le jeu indiqué avec la récompense, et doivent être utilisés avant leur expiration.\n\n6. Jeu équitable. Un seul compte par personne. Les comptes en double ou liés, le fait de s’inviter soi-même et tout autre abus du programme sont interdits. Dans ces cas, {b} peut retenir ou retirer les récompenses et fermer les comptes concernés.\n\n7. Généralités. {b} peut modifier ou mettre fin au programme à tout moment. Nos conditions générales s’appliquent.",
      refTermsH: "Parrainage : conditions générales",
      rfFr: "Vos amis", rfEmpty: "Aucun ami invité pour l’instant", rfEmptyS: "Partagez votre lien. La progression de chaque ami vers Silver s’affiche ici.", rfJoined: "Inscrit le {d}", rfLink: "Votre lien d’invitation",
      rfXp: "Ils atteignent {xp} XP", rfInvUp: "Invitez jusqu’à {max} amis", rfMore: "Encore {n} amis à inviter.",
      tabm_claim: "À réclamer", tabm_offers: "Offres", tabm_vip: "VIP-Club",
      rakebackP: "Rakeback quotidien", freebetP: "Pari gratuit du lundi", reloadP: "Reload du jeudi", raffle: "Tombola hebdo", tickets: "tickets",
      streak: "Série hebdo", daysLeft: "jours avant la Roue", unlocked: "Roue débloquée",
      vip: "Niveau VIP", toNext: "vers {x}", maxLvl: "Niveau max atteint",
      login: "Connectez-vous pour voir vos récompenses", loginTxt: "Vos tours gratuits, paris gratuits, bonus et cashback s’afficheront ici.", loginBtn: "Connexion",
      loadErr: "Impossible de charger vos récompenses.", retry: "Réessayer", actErr: "Une erreur est survenue. Veuillez réessayer.", gone: "Cette offre n'est plus disponible.",
      all: "Tout", completed: "Terminé", cancelled: "Annulé", lost: "Perdu", running: "En cours",
      refTitle: "Parrainer un ami", refSub: "Partagez votre lien. Quand vos amis s’inscrivent et se qualifient, vous êtes récompensé.",
      refLeft: "{n} invitations restantes", refFull: "Limite d’invitations atteinte", refCopy: "Copier le lien", refCopied: "Lien copié", refShare: "Partager",
      refFriends: "Amis", refEarned: "Gagné", refUser: "Utilisateur", refQualified: "Qualifié", refQualifying: "En cours",
      refInvitedBy: "Invité par", refYou: "Votre progression", refHow: "Comment ça marche", refTerms: "Conditions d’utilisation",
      refS1: "Invitez vos amis", refD1: "Partagez votre lien",
      refS2: "Vos amis s’inscrivent", refD2: "Avec votre lien de parrainage",
      refS3: "Vos amis se qualifient", refD3: "En misant et en réalisant les autres actions requises",
      refS4: "Recevez vos récompenses !", refD4: "Plus d’amis, plus de récompenses",
      tab_claim: "À réclamer", tab_active: "Actifs", tab_upcoming: "À venir", tab_refer: "Tours entre amis", tab_history: "Historique",
      vipClub: "VIP Club", tierN: "Palier {n}", noTier: "Aucun palier",
      mfbTitle: "Pari gratuit du lundi", mfbPaid: "Versé chaque lundi avant 13:00 UTC", mfbTier: "Votre palier cette semaine", mfbEst: "Pari gratuit estimé", mfbNone: "Aucun palier", cbNone: "Pas encore de cashback",
      mfbBasis: "Estimation basée sur vos paris sportifs réglés depuis lundi 00:00 UTC. Le montant final est confirmé au versement.", learnMore: "En savoir plus",
      preview: "Aperçu", sbwTitle: "Offre de bienvenue paris sportifs", sbwSub: "Pari gratuit de 100 % jusqu’à {v}", sbwBets: "Paris placés", sbwDays: "Jours restants", sbwReward: "Votre pari gratuit", sbwPaying: "Offre terminée ! Votre pari gratuit arrive bientôt.", geoTag: "Non disponible dans votre région", geoBody: "Ce jeu n’est pas disponible dans votre région. Si vous utilisez un VPN, veuillez le désactiver et réessayer.",
      cat_cashback: "Cashback", cat_freespins: "Tours gratuits", cat_freebets: "Paris gratuits", cat_reload: "Bonus de reload", cat_manual: "Bonus manuels", cat_cash: "Récompenses en espèces",
      received: "{n} reçus", totalsNote: "Totaux cumulés en EUR au taux du jour.", allTime: "Depuis le début", last30: "30 derniers jours", stale: "Connexion interrompue. Rechargez pour voir vos dernières récompenses.", reload: "Recharger", readySub: "Les récompenses que vous avez gagnées. Réclamez-les avant leur expiration.", offersSub: "Offres supplémentaires que vous pouvez activer.", geoSub: "Ces récompenses ne sont pas disponibles dans votre région actuelle.", sortBy: "Trier par", sortExp: "Date d’expiration", sortNew: "Plus récentes", upSub: "Voyez ce que vous gagnez et quand ce sera disponible.", calc: "Calcul en cours", payCd: "Versement dans", autoCredit: "Crédité automatiquement à la fin de la semaine.", prizePool: "Cagnotte",
      showMore: "Voir plus", today: "Aujourd’hui", tomorrow: "Demain", done: "Réclamé ! Amusez-vous."
    },
    nl: {
      btGeneral: "Algemene voorwaarden", btType: "Type", btParachute: "Parachutebonus", btParachuteD: "Wordt direct bijgeschreven. Opneembaar zodra aan de inzetvereiste is voldaan.", btBounty: "Bountybonus", btBountyD: "Wordt uitbetaald zodra aan de inzetvereiste is voldaan.", btAmount: "Bonusbedrag", btPctDep: "{p}% van je storting", btWager: "Inzetvereiste", btMaxBet: "Max. inzet", btMinDep: "Min. storting", btMaxDep: "Max. storting", btDays: "Dagen om te voltooien", btExpires: "Verloopt", btGames: "Inbegrepen spellen", btContrib: "Bijdrage aan inzetvereiste", btOdds: "Odds", btOddsV: "{a} tot {b}", btLive: "Live wedden", btPre: "Wedden vóór de wedstrijd", btYes: "Ja", btNo: "Nee", btShowAll: "Alles tonen ({n})", btShowLess: "Minder tonen", btNGames: "{n} spellen", btLoading: "Laden…",
      title: "Beloningscentrum", sub: "Je free spins, free bets, bonussen en cashback op één plek.",
      ready: "Klaar om te claimen", active: "Actieve bonussen", offers: "Beschikbare aanbiedingen", coming: "Binnenkort", history: "Geschiedenis",
      readyN: "Te claimen", activeN: "Actieve bonussen", nextCb: "Volgende cashback",
      claim: "Claim", claiming: "Bezig met claimen", play: "Speel nu", bet: "Plaats inzet", claimed: "Geclaimd", expired: "Verlopen", expiresIn: "Verloopt over",
      spinsN: "{n} free spins", perSpin: "{v} per spin", freespins: "Free spins", freebet: "Free bet", sbFreeBet: "Sportsbook free bet", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bonus", reward: "Beloning",
      wagered: "Ingezet", terms: "Voorwaarden", hide: "Verberg", cancelBonus: "Bonus annuleren", openOffers: "Openstaande aanbiedingen", openOffersSub: "Een openstaand bonusaanbod kan opnames blokkeren. Activeer of weiger het.", cancelQ: "Annuleren? Het bonustegoed gaat verloren.", yes: "Ja, annuleer", no: "Behouden",
      activate: "Activeer", decline: "Weiger", declineQ: "Dit aanbod weigeren?", nextDep: "Bij je volgende storting", deposit: "Storten",
      emptyReady: "Nu niets te claimen", emptyReadyTxt: "Nieuwe free spins, free bets en cashback verschijnen hier zodra je ze verdient.", seePromos: "Bekijk promoties",
      emptyActive: "Geen actieve bonussen", emptyActiveTxt: "Activeer een aanbod of stort om er een te starten.", emptyHist: "Nog geen geschiedenis",
      weeklyCb: "Wekelijkse cashback", estimate: "Geschat", notEligible: "Nog niet in aanmerking", payingOut: "Wordt nu uitbetaald", cbClaim: "Claim cashback",
      rfKick: "Vriend uitnodigen", rfHead: "{n} free spins", rfSub: "Voor jou en je vriend, zodra die Silver bereikt.", rfWf: "Winst zonder inzetvereisten", rfLock: "Vanaf Silver beschikbaar", rfLockS: "Bereik Silver in de VIP Club om vrienden uit te nodigen.", rfStInv: "Uitgenodigd", rfStSil: "Silver bereikt", rfS1: "Deel je link", rfD1: "Stuur hem naar maximaal {max} vrienden.", rfS2: "Je vriend bereikt Silver", rfD2: "{xp} XP in de VIP Club.", rfS3: "Jullie krijgen allebei {n} free spins", rfD3: "{v} per spin, winst zonder inzetvereisten.", rfMsg: "Speel mee op {b}! Als je Silver bereikt in de VIP Club, krijgen we allebei {n} free spins.",
      refTermsX: "1. Wie kan uitnodigen. Het programma staat open voor geregistreerde spelers van {b} die Silver hebben bereikt in de VIP Club. Elke speler kan maximaal {max} vrienden uitnodigen.\n\n2. Wie kan worden uitgenodigd. Je vriend moet via jouw persoonlijke uitnodigingslink een nieuw account bij {b} openen, nadat jouw eigen account is aangemaakt. Spelers die al een account hebben en spelers die wonen in een land dat in onze algemene voorwaarden als beperkt staat vermeld, kunnen niet worden uitgenodigd.\n\n3. De beloning. Als je vriend Silver bereikt in de VIP Club ({xp} XP), krijgen jij en je vriend elk {n} free spins met een waarde van {v} per spin. Hoe je XP verdient en welke spellen meetellen, lees je op de VIP Club-pagina: {url}\n\n4. Winst zonder inzetvereisten. Voor winst uit deze free spins gelden geen inzetvereisten.\n\n5. De free spins gebruiken. De free spins worden op je account bijgeschreven voor het spel dat bij de beloning staat en moeten worden gebruikt voordat ze verlopen.\n\n6. Fair play. Eén account per persoon. Dubbele of gekoppelde accounts, jezelf uitnodigen en elk ander misbruik van het programma zijn niet toegestaan. In die gevallen kan {b} de beloningen inhouden of intrekken en de betrokken accounts sluiten.\n\n7. Algemeen. {b} kan het programma op elk moment wijzigen of beëindigen. Onze algemene voorwaarden zijn van toepassing.",
      refTermsH: "Vriend uitnodigen: algemene voorwaarden",
      rfFr: "Je vrienden", rfEmpty: "Nog geen vrienden uitgenodigd", rfEmptyS: "Deel je link. Hier zie je de voortgang van elke vriend naar Silver.", rfJoined: "Lid sinds {d}", rfLink: "Jouw uitnodigingslink",
      rfXp: "Zij bereiken {xp} XP", rfInvUp: "Nodig tot {max} vrienden uit", rfMore: "Nog {n} vrienden om uit te nodigen.",
      tabm_claim: "Te claimen", tabm_offers: "Aanbiedingen", tabm_vip: "VIP-Club",
      rakebackP: "Dagelijkse rakeback", freebetP: "Maandag free bet", reloadP: "Donderdag reload", raffle: "Wekelijkse loterij", tickets: "tickets",
      streak: "Weekstreak", daysLeft: "dagen tot het Rad", unlocked: "Rad ontgrendeld",
      vip: "VIP-niveau", toNext: "tot {x}", maxLvl: "Hoogste niveau bereikt",
      login: "Log in om je beloningen te zien", loginTxt: "Je free spins, free bets, bonussen en cashback verschijnen hier.", loginBtn: "Inloggen",
      loadErr: "Kon je beloningen niet laden.", retry: "Opnieuw proberen", actErr: "Er ging iets mis. Probeer het opnieuw.", gone: "Dit aanbod is niet meer beschikbaar.",
      all: "Alles", completed: "Voltooid", cancelled: "Geannuleerd", lost: "Verloren", running: "Lopend",
      refTitle: "Verwijs een vriend", refSub: "Deel je link. Als vrienden zich aanmelden en kwalificeren, word je beloond.",
      refLeft: "Nog {n} uitnodigingen", refFull: "Uitnodigingslimiet bereikt", refCopy: "Link kopiëren", refCopied: "Link gekopieerd", refShare: "Delen",
      refFriends: "Vrienden", refEarned: "Verdiend", refUser: "Gebruiker", refQualified: "Gekwalificeerd", refQualifying: "Kwalificeert",
      refInvitedBy: "Uitgenodigd door", refYou: "Jouw voortgang", refHow: "Zo werkt het", refTerms: "Gebruiksvoorwaarden",
      refS1: "Nodig je vrienden uit", refD1: "Deel je link met anderen",
      refS2: "Je vrienden melden zich aan", refD2: "Via jouw verwijslink",
      refS3: "Je vrienden kwalificeren zich", refD3: "Door in te zetten en andere vermelde acties te voltooien",
      refS4: "Ontvang beloningen!", refD4: "Nodig meer vrienden uit voor meer beloningen",
      tab_claim: "Te claimen", tab_active: "Actief", tab_upcoming: "Binnenkort", tab_refer: "Vriendenspins", tab_history: "Geschiedenis",
      vipClub: "VIP Club", tierN: "Tier {n}", noTier: "Nog geen tier",
      mfbTitle: "Maandag free bet", mfbPaid: "Elke maandag uitbetaald vóór 13:00 UTC", mfbTier: "Jouw tier deze week", mfbEst: "Geschatte free bet", mfbNone: "Nog geen tier", cbNone: "Nog geen cashback",
      mfbBasis: "Schatting op basis van je afgehandelde sportweddenschappen sinds maandag 00:00 UTC. Het definitieve bedrag wordt bij uitbetaling bevestigd.", learnMore: "Meer info",
      preview: "Voorbeeld", sbwTitle: "Sportsbook welkomstaanbod", sbwSub: "100% free bet tot {v}", sbwBets: "Geplaatste weddenschappen", sbwDays: "Dagen over", sbwReward: "Jouw free bet", sbwPaying: "Aanbod voltooid! Je free bet is onderweg.", geoTag: "Niet beschikbaar in jouw regio", geoBody: "Dit spel is niet beschikbaar in jouw regio. Gebruik je een VPN, schakel deze dan uit en probeer het opnieuw.",
      cat_cashback: "Cashback", cat_freespins: "Free spins", cat_freebets: "Free bets", cat_reload: "Reloadbonussen", cat_manual: "Handmatige bonussen", cat_cash: "Cashbeloningen",
      received: "{n} ontvangen", totalsNote: "Totalen aller tijden in EUR tegen de koers van vandaag.", allTime: "Altijd", last30: "Laatste 30 dagen", stale: "Verbinding verbroken. Herlaad om je nieuwste beloningen te zien.", reload: "Herladen", readySub: "Beloningen die je hebt verdiend. Claim ze voordat ze verlopen.", offersSub: "Extra aanbiedingen die je kunt activeren.", geoSub: "Deze beloningen zijn niet beschikbaar op je huidige locatie.", sortBy: "Sorteren op", sortExp: "Vervaltijd", sortNew: "Nieuwste", upSub: "Bekijk wat je verdient en wanneer het beschikbaar komt.", calc: "Wordt berekend", payCd: "Uitbetaling over", autoCredit: "Wordt automatisch bijgeschreven als de week voorbij is.", prizePool: "Prijzenpot",
      showMore: "Meer tonen", today: "Vandaag", tomorrow: "Morgen", done: "Geclaimd! Veel plezier."
    },
    pt: {
      btGeneral: "Termos gerais", btType: "Tipo", btParachute: "Bônus paraquedas", btParachuteD: "Creditado na hora. Pode ser sacado quando o requisito de aposta for cumprido.", btBounty: "Bônus recompensa", btBountyD: "Pago quando o requisito de aposta for cumprido.", btAmount: "Valor do bônus", btPctDep: "{p}% do seu depósito", btWager: "Requisito de aposta", btMaxBet: "Aposta máx.", btMinDep: "Depósito mín.", btMaxDep: "Depósito máx.", btDays: "Dias para concluir", btExpires: "Expira", btGames: "Jogos incluídos", btContrib: "Contribuição para o rollover", btOdds: "Odds", btOddsV: "{a} a {b}", btLive: "Apostas ao vivo", btPre: "Apostas pré-jogo", btYes: "Sim", btNo: "Não", btShowAll: "Mostrar todos ({n})", btShowLess: "Mostrar menos", btNGames: "{n} jogos", btLoading: "Carregando…",
      title: "Central de Recompensas", sub: "Suas rodadas grátis, apostas grátis, bônus e cashback em um só lugar.",
      ready: "Pronto para resgatar", active: "Bônus ativos", offers: "Ofertas disponíveis", coming: "Em breve", history: "Histórico",
      readyN: "Para resgatar", activeN: "Bônus ativos", nextCb: "Próximo cashback",
      claim: "Resgatar", claiming: "Resgatando", play: "Jogar agora", bet: "Apostar", claimed: "Resgatado", expired: "Expirado", expiresIn: "Expira em",
      spinsN: "{n} rodadas grátis", perSpin: "{v} por rodada", freespins: "Rodadas grátis", freebet: "Aposta grátis", sbFreeBet: "Aposta grátis Sportsbook", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bônus", reward: "Recompensa",
      wagered: "Apostado", terms: "Termos", hide: "Ocultar", cancelBonus: "Cancelar bônus", openOffers: "Ofertas em aberto", openOffersSub: "Uma oferta de bônus em aberto pode bloquear saques. Ative ou recuse.", cancelQ: "Cancelar? Os fundos de bônus serão perdidos.", yes: "Sim, cancelar", no: "Manter",
      activate: "Ativar", decline: "Recusar", declineQ: "Recusar esta oferta?", nextDep: "No seu próximo depósito", deposit: "Depositar",
      emptyReady: "Nada para resgatar agora", emptyReadyTxt: "Novas rodadas grátis, apostas grátis e cashback aparecem aqui assim que você ganhar.", seePromos: "Ver promoções",
      emptyActive: "Nenhum bônus ativo", emptyActiveTxt: "Ative uma oferta ou faça um depósito para começar.", emptyHist: "Ainda sem histórico",
      weeklyCb: "Cashback semanal", estimate: "Estimado", notEligible: "Ainda não elegível", payingOut: "Pagando agora", cbClaim: "Resgatar cashback",
      rfKick: "Indique um amigo", rfHead: "{n} rodadas grátis", rfSub: "Para si e para o seu amigo, quando ele chegar a Silver.", rfWf: "Ganhos sem rollover", rfLock: "Disponível a partir de Silver", rfLockS: "Chegue a Silver no VIP Club para começar a convidar amigos.", rfStInv: "Convidados", rfStSil: "Chegaram a Silver", rfS1: "Partilhe o seu link", rfD1: "Envie-o a até {max} amigos.", rfS2: "O seu amigo chega a Silver", rfD2: "{xp} XP no VIP Club.", rfS3: "Ambos recebem {n} rodadas grátis", rfD3: "{v} por rodada, ganhos sem rollover.", rfMsg: "Junta-te a mim na {b}! Quando chegares a Silver no VIP Club, ambos recebemos {n} rodadas grátis.",
      refTermsX: "1. Quem pode convidar. O programa está aberto a jogadores registados na {b} que tenham chegado a Silver no VIP Club. Cada jogador pode convidar até {max} amigos.\n\n2. Quem pode ser convidado. O seu amigo tem de abrir uma nova conta na {b} através do seu link de convite pessoal, depois de a sua própria conta ter sido criada. Jogadores que já têm conta e jogadores que residam num país restrito indicado nos nossos Termos e Condições não podem ser convidados.\n\n3. A recompensa. Quando o seu amigo chega a Silver no VIP Club ({xp} XP), ambos recebem {n} rodadas grátis cada um, no valor de {v} por rodada. Como ganhar XP e que jogos contam está explicado na página do VIP Club: {url}\n\n4. Ganhos sem rollover. Os ganhos destas rodadas grátis não têm requisitos de aposta.\n\n5. Utilização das rodadas grátis. As rodadas grátis são creditadas na sua conta, no jogo indicado com a recompensa, e têm de ser usadas antes de expirarem.\n\n6. Jogo justo. Uma conta por pessoa. Contas duplicadas ou associadas, convidar-se a si próprio e qualquer outro abuso do programa não são permitidos. Nesses casos, a {b} pode reter ou retirar as recompensas e encerrar as contas envolvidas.\n\n7. Geral. A {b} pode alterar ou terminar o programa a qualquer momento. Aplicam-se os nossos Termos e Condições gerais.",
      refTermsH: "Indique um amigo: termos e condições",
      rfFr: "Os seus amigos", rfEmpty: "Ainda não convidou amigos", rfEmptyS: "Partilhe o seu link. O progresso de cada amigo até Silver aparece aqui.", rfJoined: "Registou-se a {d}", rfLink: "O seu link de convite",
      rfXp: "Eles atingem {xp} XP", rfInvUp: "Convide até {max} amigos", rfMore: "Mais {n} amigos para convidar.",
      tabm_claim: "Resgatar", tabm_offers: "Ofertas", tabm_vip: "VIP-Club",
      rakebackP: "Rakeback diário", freebetP: "Aposta grátis de segunda", reloadP: "Recarga de quinta", raffle: "Sorteio semanal", tickets: "bilhetes",
      streak: "Sequência semanal", daysLeft: "dias para liberar a Roleta", unlocked: "Roleta liberada",
      vip: "Nível VIP", toNext: "para {x}", maxLvl: "Nível máximo atingido",
      login: "Entre para ver suas recompensas", loginTxt: "Suas rodadas grátis, apostas grátis, bônus e cashback aparecerão aqui.", loginBtn: "Entrar",
      loadErr: "Não foi possível carregar suas recompensas.", retry: "Tentar novamente", actErr: "Algo deu errado. Tente novamente.", gone: "Esta oferta não está mais disponível.",
      all: "Todos", completed: "Concluído", cancelled: "Cancelado", lost: "Perdido", running: "Em andamento",
      refTitle: "Indique um amigo", refSub: "Partilhe o seu link. Quando os amigos se registarem e se qualificarem, recebe recompensas.",
      refLeft: "{n} convites restantes", refFull: "Limite de convites atingido", refCopy: "Copiar link", refCopied: "Link copiado", refShare: "Partilhar",
      refFriends: "Amigos", refEarned: "Ganho", refUser: "Usuário", refQualified: "Qualificado", refQualifying: "A qualificar",
      refInvitedBy: "Convidado por", refYou: "O seu progresso", refHow: "Como funciona", refTerms: "Termos de uso",
      refS1: "Convide os seus amigos", refD1: "Partilhe o seu link",
      refS2: "Os seus amigos registam-se", refD2: "Com o seu link de indicação",
      refS3: "Os seus amigos qualificam-se", refD3: "Ao fazer apostas e outras ações indicadas",
      refS4: "Receba recompensas!", refD4: "Mais amigos, mais recompensas",
      tab_claim: "Resgatar", tab_active: "Ativos", tab_upcoming: "Em breve", tab_refer: "Rodadas de amigos", tab_history: "Histórico",
      vipClub: "VIP Club", tierN: "Nível {n}", noTier: "Sem nível ainda",
      mfbTitle: "Aposta grátis de segunda", mfbPaid: "Pago toda segunda até 13:00 UTC", mfbTier: "Seu nível nesta semana", mfbEst: "Aposta grátis estimada", mfbNone: "Sem nível ainda", cbNone: "Sem cashback ainda",
      mfbBasis: "Estimativa baseada nas suas apostas esportivas liquidadas desde segunda 00:00 UTC. O valor final é confirmado no pagamento.", learnMore: "Saiba mais",
      preview: "Prévia", sbwTitle: "Oferta de boas-vindas de esportes", sbwSub: "Aposta grátis de 100% até {v}", sbwBets: "Apostas feitas", sbwDays: "Dias restantes", sbwReward: "Sua aposta grátis", sbwPaying: "Oferta concluída! Sua aposta grátis está a caminho.", geoTag: "Indisponível na sua região", geoBody: "Este jogo não está disponível na sua região. Se estiver a usar uma VPN, desative-a e tente novamente.",
      cat_cashback: "Cashback", cat_freespins: "Rodadas grátis", cat_freebets: "Apostas grátis", cat_reload: "Bônus de recarga", cat_manual: "Bônus manuais", cat_cash: "Recompensas em dinheiro",
      received: "{n} recebidos", totalsNote: "Totais acumulados em EUR na cotação de hoje.", allTime: "Desde sempre", last30: "Últimos 30 dias", stale: "Ligação interrompida. Recarregue para ver as suas recompensas mais recentes.", reload: "Recarregar", readySub: "Recompensas que ganhou. Resgate-as antes de expirarem.", offersSub: "Ofertas extra que pode ativar.", geoSub: "Estas recompensas não estão disponíveis na sua localização atual.", sortBy: "Ordenar por", sortExp: "Expiração", sortNew: "Mais recentes", upSub: "Veja o que está a ganhar e quando fica disponível.", calc: "A calcular", payCd: "Pagamento em", autoCredit: "Creditado automaticamente no fim do período semanal.", prizePool: "Prémio total",
      showMore: "Ver mais", today: "Hoje", tomorrow: "Amanhã", done: "Resgatado! Divirta-se."
    },
    tr: {
      btGeneral: "Genel şartlar", btType: "Tür", btParachute: "Paraşüt bonusu", btParachuteD: "Hemen eklenir. Çevrim şartı tamamlanınca çekilebilir.", btBounty: "Ödül bonusu", btBountyD: "Çevrim şartı tamamlanınca ödenir.", btAmount: "Bonus tutarı", btPctDep: "Yatırımın %{p}", btWager: "Çevrim şartı", btMaxBet: "Maks. bahis", btMinDep: "Min. yatırım", btMaxDep: "Maks. yatırım", btDays: "Tamamlama süresi (gün)", btExpires: "Bitiş", btGames: "Dahil oyunlar", btContrib: "Çevrime katkı", btOdds: "Oranlar", btOddsV: "{a} - {b}", btLive: "Canlı bahis", btPre: "Maç öncesi bahis", btYes: "Evet", btNo: "Hayır", btShowAll: "Tümünü göster ({n})", btShowLess: "Daha az göster", btNGames: "{n} oyun", btLoading: "Yükleniyor…",
      title: "Ödül Merkezi", sub: "Bedava dönüşler, bedava bahisler, bonuslar ve cashback tek yerde.",
      ready: "Almaya hazır", active: "Aktif bonuslar", offers: "Mevcut teklifler", coming: "Yakında", history: "Geçmiş",
      readyN: "Alınacak", activeN: "Aktif bonuslar", nextCb: "Sonraki cashback",
      claim: "Al", claiming: "Alınıyor", play: "Şimdi oyna", bet: "Bahis yap", claimed: "Alındı", expired: "Süresi doldu", expiresIn: "Bitişe kalan",
      spinsN: "{n} bedava dönüş", perSpin: "Dönüş başı {v}", freespins: "Bedava dönüşler", freebet: "Bedava Bahis", sbFreeBet: "Spor Bahsi Bedava Bahis", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bonus", reward: "Ödül",
      wagered: "Çevrilen", terms: "Şartlar", hide: "Gizle", cancelBonus: "Bonusu iptal et", openOffers: "Açık teklifler", openOffersSub: "Açık bir bonus teklifi çekimleri engelleyebilir. Etkinleştir ya da reddet.", cancelQ: "İptal edilsin mi? Bonus bakiyesi kaybolur.", yes: "Evet, iptal et", no: "Kalsın",
      activate: "Etkinleştir", decline: "Reddet", declineQ: "Bu teklif reddedilsin mi?", nextDep: "Sonraki yatırımında", deposit: "Yatır",
      emptyReady: "Şu an alınacak bir şey yok", emptyReadyTxt: "Yeni bedava dönüşler, bedava bahisler ve cashback kazandığın anda burada.", seePromos: "Promosyonları gör",
      emptyActive: "Aktif bonus yok", emptyActiveTxt: "Başlamak için bir teklifi etkinleştir veya yatırım yap.", emptyHist: "Henüz geçmiş yok",
      weeklyCb: "Haftalık Cashback", estimate: "Tahmini", notEligible: "Henüz uygun değil", payingOut: "Şimdi ödeniyor", cbClaim: "Cashback al",
      rfKick: "Arkadaşını davet et", rfHead: "{n} Bedava Dönüş", rfSub: "Arkadaşın Silver’a ulaştığında hem sana hem ona.", rfWf: "Çevrim şartsız kazanç", rfLock: "Silver’da açılır", rfLockS: "Arkadaş davet etmek için VIP Club’da Silver’a ulaş.", rfStInv: "Davet edilen", rfStSil: "Silver’a ulaşan", rfS1: "Bağlantını paylaş", rfD1: "En fazla {max} arkadaşına gönder.", rfS2: "Arkadaşın Silver’a ulaşır", rfD2: "VIP Club’da {xp} XP.", rfS3: "İkiniz de {n} bedava dönüş alırsınız", rfD3: "Dönüş başına {v}, kazançlar çevrim şartsız.", rfMsg: "{b}’da bana katıl! VIP Club’da Silver’a ulaştığında ikimiz de {n} bedava dönüş alıyoruz.",
      refTermsX: "1. Kimler davet edebilir. Program, VIP Club’da Silver’a ulaşmış kayıtlı {b} oyuncularına açıktır. Her oyuncu en fazla {max} arkadaşını davet edebilir.\n\n2. Kimler davet edilebilir. Arkadaşın, senin hesabın oluşturulduktan sonra kişisel davet bağlantın üzerinden yeni bir {b} hesabı açmalıdır. Zaten hesabı olan oyuncular ve Şartlar ve Koşullarımızda listelenen kısıtlı ülkelerde yaşayan oyuncular davet edilemez.\n\n3. Ödül. Arkadaşın VIP Club’da Silver’a ulaştığında ({xp} XP), sen ve arkadaşın dönüş başına {v} değerinde {n} bedava dönüş alırsınız. XP’nin nasıl kazanıldığı ve hangi oyunların sayıldığı VIP Club sayfasında açıklanmıştır: {url}\n\n4. Çevrim şartsız kazanç. Bu bedava dönüşlerden elde edilen kazançlar için çevrim şartı yoktur.\n\n5. Bedava dönüşlerin kullanımı. Bedava dönüşler, ödülde gösterilen oyun için hesabına tanımlanır ve süreleri dolmadan kullanılmalıdır.\n\n6. Adil oyun. Kişi başına bir hesap. Çift veya bağlantılı hesaplar, kendini davet etmek ve programın her türlü kötüye kullanımı yasaktır. Bu durumlarda {b} ödülleri tutabilir veya geri alabilir ve ilgili hesapları kapatabilir.\n\n7. Genel. {b} programı istediği zaman değiştirebilir veya sonlandırabilir. Genel Şartlar ve Koşullarımız geçerlidir.",
      refTermsH: "Arkadaşını davet et: şartlar ve koşullar",
      rfFr: "Arkadaşların", rfEmpty: "Henüz arkadaş davet etmedin", rfEmptyS: "Bağlantını paylaş. Her arkadaşının Silver’a ilerlemesi burada görünür.", rfJoined: "Katılım: {d}", rfLink: "Davet bağlantın",
      rfXp: "{xp} XP’ye ulaşırlar", rfInvUp: "{max} arkadaşa kadar davet et", rfMore: "Davet edebileceğin {n} arkadaş daha var.",
      tabm_claim: "Alınacak", tabm_offers: "Teklifler", tabm_vip: "VIP Kulüp",
      rakebackP: "Günlük Rakeback", freebetP: "Pazartesi Bedava Bahis", reloadP: "Perşembe Yükleme Bonusu", raffle: "Haftalık Çekiliş", tickets: "bilet",
      streak: "Haftalık Seri", daysLeft: "gün sonra Çark açılır", unlocked: "Çark açıldı",
      vip: "VIP seviyesi", toNext: "{x} için", maxLvl: "En üst seviyedesin",
      login: "Ödüllerini görmek için giriş yap", loginTxt: "Bedava dönüşlerin, bedava bahislerin, bonusların ve cashback burada görünecek.", loginBtn: "Giriş yap",
      loadErr: "Ödüller yüklenemedi.", retry: "Tekrar dene", actErr: "Bir şeyler ters gitti. Lütfen tekrar dene.", gone: "Bu teklif artık geçerli değil.",
      all: "Tümü", completed: "Tamamlandı", cancelled: "İptal edildi", lost: "Kaybedildi", running: "Devam ediyor",
      refTitle: "Arkadaşını davet et", refSub: "Bağlantını paylaş. Arkadaşların kaydolup şartları sağladığında ödül kazan.",
      refLeft: "{n} davet hakkı kaldı", refFull: "Davet limitine ulaşıldı", refCopy: "Bağlantıyı kopyala", refCopied: "Bağlantı kopyalandı", refShare: "Paylaş",
      refFriends: "Arkadaşlar", refEarned: "Kazanç", refUser: "Kullanıcı", refQualified: "Uygun", refQualifying: "İlerliyor",
      refInvitedBy: "Davet eden", refYou: "İlerlemen", refHow: "Nasıl çalışır", refTerms: "Kullanım Koşulları",
      refS1: "Arkadaşlarını davet et", refD1: "Bağlantını başkalarıyla paylaş",
      refS2: "Arkadaşların kaydolur", refD2: "Davet bağlantınla",
      refS3: "Arkadaşların şartları sağlar", refD3: "Bahis yaparak ve belirtilen diğer işlemlerle",
      refS4: "Ödülleri al!", refD4: "Daha çok davet, daha çok ödül",
      tab_claim: "Alınacak", tab_active: "Aktif", tab_upcoming: "Yakında", tab_refer: "Arkadaş Dönüşleri", tab_history: "Geçmiş",
      vipClub: "VIP Kulüp", tierN: "Kademe {n}", noTier: "Henüz kademe yok",
      mfbTitle: "Pazartesi Bedava Bahis", mfbPaid: "Her pazartesi 13:00 UTC'ye kadar ödenir", mfbTier: "Bu haftaki kademen", mfbEst: "Tahmini bedava bahis", mfbNone: "Henüz kademe yok", cbNone: "Henüz cashback yok",
      mfbBasis: "Tahmin, pazartesi 00:00 UTC'den bu yana sonuçlanan spor bahislerine dayanır. Nihai tutar ödeme sırasında onaylanır.", learnMore: "Daha fazla bilgi",
      preview: "Önizleme", sbwTitle: "Spor Bahisleri Hoş Geldin Teklifi", sbwSub: "{v} tutarına kadar %100 bedava bahis", sbwBets: "Yapılan bahisler", sbwDays: "Kalan gün", sbwReward: "Bedava bahsin", sbwPaying: "Teklif tamamlandı! Bedava bahsin yolda.", geoTag: "Bölgenizde kullanılamıyor", geoBody: "Bu oyun bölgenizde kullanılamıyor. VPN kullanıyorsanız lütfen devre dışı bırakıp tekrar deneyin.",
      cat_cashback: "Cashback", cat_freespins: "Bedava dönüşler", cat_freebets: "Bedava bahisler", cat_reload: "Yükleme bonusları", cat_manual: "Manuel bonuslar", cat_cash: "Nakit ödüller",
      received: "{n} alındı", totalsNote: "Tüm zamanların toplamları bugünkü kurla EUR cinsindendir.", allTime: "Tüm zamanlar", last30: "Son 30 gün", stale: "Bağlantı kesildi. En güncel ödüllerini görmek için yenile.", reload: "Yenile", readySub: "Kazandığın ödüller. Süresi dolmadan al.", offersSub: "Etkinleştirebileceğin ek teklifler.", geoSub: "Bu ödüller bulunduğun konumda kullanılamaz.", sortBy: "Sırala", sortExp: "Bitiş süresi", sortNew: "En yeni", upSub: "Ne kazandığını ve ne zaman kullanılabilir olacağını gör.", calc: "Hesaplanıyor", payCd: "Ödemeye kalan", autoCredit: "Haftalık dönem bitince otomatik olarak yatırılır.", prizePool: "Ödül havuzu",
      showMore: "Daha fazla", today: "Bugün", tomorrow: "Yarın", done: "Alındı! Keyfini çıkar."
    },
    es: {
      btGeneral: "Términos generales", btType: "Tipo", btParachute: "Bono paracaídas", btParachuteD: "Se acredita al instante. Se puede retirar al cumplir el requisito de apuesta.", btBounty: "Bono recompensa", btBountyD: "Se paga al cumplir el requisito de apuesta.", btAmount: "Importe del bono", btPctDep: "{p} % de tu depósito", btWager: "Requisito de apuesta", btMaxBet: "Apuesta máx.", btMinDep: "Depósito mín.", btMaxDep: "Depósito máx.", btDays: "Días para completarlo", btExpires: "Vence", btGames: "Juegos incluidos", btContrib: "Contribución al rollover", btOdds: "Cuotas", btOddsV: "{a} a {b}", btLive: "Apuestas en vivo", btPre: "Apuestas prepartido", btYes: "Sí", btNo: "No", btShowAll: "Mostrar todos ({n})", btShowLess: "Mostrar menos", btNGames: "{n} juegos", btLoading: "Cargando…",
      title: "Centro de recompensas", sub: "Tus giros gratis, apuestas gratis, bonos y cashback en un solo lugar.",
      ready: "Listo para reclamar", active: "Bonos activos", offers: "Ofertas disponibles", coming: "Próximamente", history: "Historial",
      readyN: "Por reclamar", activeN: "Bonos activos", nextCb: "Próximo cashback",
      claim: "Reclamar", claiming: "Reclamando", play: "Jugar ya", bet: "Apostar", claimed: "Reclamado", expired: "Caducado", expiresIn: "Caduca en",
      spinsN: "{n} giros gratis", perSpin: "{v} por giro", freespins: "Giros gratis", freebet: "Apuesta gratis", sbFreeBet: "Apuesta gratis Sportsbook", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bono", reward: "Recompensa",
      wagered: "Apostado", terms: "Términos", hide: "Ocultar", cancelBonus: "Cancelar bono", openOffers: "Ofertas pendientes", openOffersSub: "Una oferta de bono pendiente puede bloquear los retiros. Actívala o recházala.", cancelQ: "¿Cancelar? Perderás los fondos del bono.", yes: "Sí, cancelar", no: "Conservar",
      activate: "Activar", decline: "Rechazar", declineQ: "¿Rechazar esta oferta?", nextDep: "En tu próximo depósito", deposit: "Depositar",
      emptyReady: "Nada que reclamar ahora", emptyReadyTxt: "Tus nuevos giros gratis, apuestas gratis y cashback aparecerán aquí en cuanto los ganes.", seePromos: "Ver promociones",
      emptyActive: "Sin bonos activos", emptyActiveTxt: "Activa una oferta o haz un depósito para empezar.", emptyHist: "Aún sin historial",
      weeklyCb: "Cashback semanal", estimate: "Estimado", notEligible: "Aún no elegible", payingOut: "Pagando ahora", cbClaim: "Reclamar cashback",
      rfKick: "Invita a un amigo", rfHead: "{n} giros gratis", rfSub: "Para ti y para tu amigo cuando llegue a Silver.", rfWf: "Ganancias sin rollover", rfLock: "Se desbloquea en Silver", rfLockS: "Llega a Silver en el VIP Club para invitar a tus amigos.", rfStInv: "Invitados", rfStSil: "Llegaron a Silver", rfS1: "Comparte tu enlace", rfD1: "Envíalo a hasta {max} amigos.", rfS2: "Tu amigo llega a Silver", rfD2: "{xp} XP en el VIP Club.", rfS3: "Ambos reciben {n} giros gratis", rfD3: "{v} por giro, ganancias sin rollover.", rfMsg: "¡Únete a mí en {b}! Cuando llegues a Silver en el VIP Club, los dos recibimos {n} giros gratis.",
      refTermsX: "1. Quién puede invitar. El programa está abierto a los jugadores registrados en {b} que hayan llegado a Silver en el VIP Club. Cada jugador puede invitar hasta {max} amigos.\n\n2. Quién puede ser invitado. Tu amigo debe abrir una cuenta nueva en {b} a través de tu enlace de invitación personal, después de que se haya creado tu propia cuenta. No se puede invitar a jugadores que ya tengan una cuenta ni a jugadores que residan en un país restringido que figure en nuestros Términos y Condiciones.\n\n3. La recompensa. Cuando tu amigo llega a Silver en el VIP Club ({xp} XP), tú y tu amigo reciben cada uno {n} giros gratis con un valor de {v} por giro. Cómo se ganan los XP y qué juegos cuentan se explica en la página del VIP Club: {url}\n\n4. Ganancias sin rollover. Las ganancias de estos giros gratis no tienen requisitos de apuesta.\n\n5. Uso de los giros gratis. Los giros gratis se acreditan en tu cuenta, en el juego indicado en la recompensa, y deben usarse antes de que caduquen.\n\n6. Juego limpio. Una cuenta por persona. No se permiten cuentas duplicadas o vinculadas, invitarse a uno mismo ni ningún otro abuso del programa. En esos casos, {b} puede retener o retirar las recompensas y cerrar las cuentas implicadas.\n\n7. General. {b} puede modificar o finalizar el programa en cualquier momento. Se aplican nuestros Términos y Condiciones generales.",
      refTermsH: "Invita a un amigo: términos y condiciones",
      rfFr: "Tus amigos", rfEmpty: "Aún no has invitado a amigos", rfEmptyS: "Comparte tu enlace. Aquí verás el progreso de cada amigo hasta Silver.", rfJoined: "Se unió el {d}", rfLink: "Tu enlace de invitación",
      rfXp: "Alcanzan {xp} XP", rfInvUp: "Invita hasta {max} amigos", rfMore: "Te quedan {n} amigos por invitar.",
      tabm_claim: "Por reclamar", tabm_offers: "Ofertas", tabm_vip: "VIP-Club",
      rakebackP: "Rakeback diario", freebetP: "Apuesta gratis del lunes", reloadP: "Recarga del jueves", raffle: "Sorteo semanal", tickets: "boletos",
      streak: "Racha semanal", daysLeft: "días para desbloquear la Rueda", unlocked: "Rueda desbloqueada",
      vip: "Nivel VIP", toNext: "para {x}", maxLvl: "Nivel máximo alcanzado",
      login: "Inicia sesión para ver tus recompensas", loginTxt: "Tus giros gratis, apuestas gratis, bonos y cashback aparecerán aquí.", loginBtn: "Iniciar sesión",
      loadErr: "No se pudieron cargar tus recompensas.", retry: "Reintentar", actErr: "Algo salió mal. Inténtalo de nuevo.", gone: "Esta oferta ya no está disponible.",
      all: "Todo", completed: "Completado", cancelled: "Cancelado", lost: "Perdido", running: "En curso",
      refTitle: "Invita a un amigo", refSub: "Comparte tu enlace. Cuando tus amigos se registren y califiquen, recibes recompensas.",
      refLeft: "Quedan {n} invitaciones", refFull: "Límite de invitaciones alcanzado", refCopy: "Copiar enlace", refCopied: "Enlace copiado", refShare: "Compartir",
      refFriends: "Amigos", refEarned: "Ganado", refUser: "Usuario", refQualified: "Calificado", refQualifying: "Calificando",
      refInvitedBy: "Invitado por", refYou: "Tu progreso", refHow: "Cómo funciona", refTerms: "Términos de uso",
      refS1: "Invita a tus amigos", refD1: "Comparte tu enlace con otros",
      refS2: "Tus amigos se registran", refD2: "Con tu enlace de referido",
      refS3: "Tus amigos califican", refD3: "Apostando y completando otras acciones indicadas",
      refS4: "¡Recibe recompensas!", refD4: "Invita a más amigos para más recompensas",
      tab_claim: "Por reclamar", tab_active: "Activos", tab_upcoming: "Próximos", tab_refer: "Giros de amigos", tab_history: "Historial",
      vipClub: "VIP Club", tierN: "Nivel {n}", noTier: "Sin nivel aún",
      mfbTitle: "Apuesta gratis del lunes", mfbPaid: "Se paga cada lunes antes de las 13:00 UTC", mfbTier: "Tu nivel esta semana", mfbEst: "Apuesta gratis estimada", mfbNone: "Sin nivel aún", cbNone: "Sin cashback aún",
      mfbBasis: "Estimación basada en tus apuestas deportivas liquidadas desde el lunes 00:00 UTC. El importe final se confirma en el pago.", learnMore: "Más información",
      preview: "Vista previa", sbwTitle: "Oferta de bienvenida de deportes", sbwSub: "Apuesta gratis del 100% hasta {v}", sbwBets: "Apuestas realizadas", sbwDays: "Días restantes", sbwReward: "Tu apuesta gratis", sbwPaying: "¡Oferta completada! Tu apuesta gratis está en camino.", geoTag: "No disponible en tu región", geoBody: "Este juego no está disponible en tu región. Si usas una VPN, desactívala e inténtalo de nuevo.",
      cat_cashback: "Cashback", cat_freespins: "Giros gratis", cat_freebets: "Apuestas gratis", cat_reload: "Bonos de recarga", cat_manual: "Bonos manuales", cat_cash: "Recompensas en efectivo",
      received: "{n} recibidos", totalsNote: "Totales históricos en EUR al cambio de hoy.", allTime: "Desde siempre", last30: "Últimos 30 días", stale: "Conexión interrumpida. Recarga para ver tus recompensas más recientes.", reload: "Recargar", readySub: "Recompensas que has ganado. Reclámalas antes de que caduquen.", offersSub: "Ofertas extra que puedes activar.", geoSub: "Estas recompensas no están disponibles en tu ubicación actual.", sortBy: "Ordenar por", sortExp: "Caducidad", sortNew: "Más recientes", upSub: "Mira lo que estás ganando y cuándo estará disponible.", calc: "Calculando", payCd: "Pago en", autoCredit: "Se acredita automáticamente al terminar el periodo semanal.", prizePool: "Bote",
      showMore: "Ver más", today: "Hoy", tomorrow: "Mañana", done: "¡Reclamado! Disfruta."
    },
    ko: {
      btGeneral: "일반 약관", btType: "유형", btParachute: "패러슈트 보너스", btParachuteD: "즉시 지급되며 베팅 조건을 달성하면 출금할 수 있습니다.", btBounty: "바운티 보너스", btBountyD: "베팅 조건을 달성하면 지급됩니다.", btAmount: "보너스 금액", btPctDep: "입금액의 {p}%", btWager: "베팅 조건", btMaxBet: "최대 베팅", btMinDep: "최소 입금", btMaxDep: "최대 입금", btDays: "완료 기한(일)", btExpires: "만료", btGames: "포함 게임", btContrib: "베팅 기여율", btOdds: "배당률", btOddsV: "{a}~{b}", btLive: "라이브 베팅", btPre: "경기 전 베팅", btYes: "예", btNo: "아니요", btShowAll: "모두 보기({n})", btShowLess: "간단히 보기", btNGames: "게임 {n}개", btLoading: "불러오는 중…",
      title: "리워드 센터", sub: "프리스핀, 프리벳, 보너스, 캐시백을 한곳에서.",
      ready: "수령 가능", active: "활성 보너스", offers: "이용 가능한 오퍼", coming: "곧 시작", history: "내역",
      readyN: "수령 가능", activeN: "활성 보너스", nextCb: "다음 캐시백",
      claim: "받기", claiming: "수령 중", play: "지금 플레이", bet: "베팅하기", claimed: "수령 완료", expired: "만료됨", expiresIn: "만료까지",
      spinsN: "프리스핀 {n}회", perSpin: "스핀당 {v}", freespins: "프리스핀", freebet: "프리벳", sbFreeBet: "스포츠북 프리벳", cashback: "캐시백", rakeback: "레이크백", bonus: "보너스", reward: "리워드",
      wagered: "베팅액", terms: "약관", hide: "숨기기", cancelBonus: "보너스 취소", openOffers: "대기 중인 오퍼", openOffersSub: "대기 중인 보너스 오퍼가 있으면 출금이 막힐 수 있습니다. 활성화하거나 거절하세요.", cancelQ: "취소할까요? 보너스 자금이 사라집니다.", yes: "네, 취소", no: "유지",
      activate: "활성화", decline: "거절", declineQ: "이 오퍼를 거절할까요?", nextDep: "다음 입금 시", deposit: "입금",
      emptyReady: "지금 받을 리워드가 없습니다", emptyReadyTxt: "새 프리스핀, 프리벳, 캐시백을 획득하면 바로 여기에 표시됩니다.", seePromos: "프로모션 보기",
      emptyActive: "활성 보너스 없음", emptyActiveTxt: "오퍼를 활성화하거나 입금해서 시작하세요.", emptyHist: "아직 내역이 없습니다",
      weeklyCb: "주간 캐시백", estimate: "예상 금액", notEligible: "아직 대상 아님", payingOut: "지급 중", cbClaim: "캐시백 받기",
      rfKick: "친구 초대", rfHead: "프리스핀 {n}회", rfSub: "친구가 Silver에 도달하면 나와 친구 모두에게.", rfWf: "베팅 조건 없는 당첨금", rfLock: "Silver부터 이용 가능", rfLockS: "VIP 클럽에서 Silver에 도달하면 친구를 초대할 수 있습니다.", rfStInv: "초대함", rfStSil: "Silver 도달", rfS1: "링크 공유", rfD1: "최대 {max}명의 친구에게 보내세요.", rfS2: "친구가 Silver에 도달", rfD2: "VIP 클럽 {xp} XP.", rfS3: "둘 다 프리스핀 {n}회", rfD3: "스핀당 {v}, 당첨금은 베팅 조건 없음.", rfMsg: "{b}에서 함께해요! VIP 클럽에서 Silver에 도달하면 우리 둘 다 프리스핀 {n}회를 받아요.",
      refTermsX: "1. 초대할 수 있는 회원. 이 프로그램은 VIP 클럽에서 Silver에 도달한 {b} 등록 회원이 이용할 수 있습니다. 회원 1인당 최대 {max}명의 친구를 초대할 수 있습니다.\n\n2. 초대받을 수 있는 친구. 친구는 회원님의 계정이 생성된 이후, 회원님의 개인 초대 링크를 통해 새 {b} 계정을 개설해야 합니다. 이미 계정이 있는 회원과 이용약관에 명시된 제한 국가에 거주하는 회원은 초대할 수 없습니다.\n\n3. 보상. 친구가 VIP 클럽에서 Silver({xp} XP)에 도달하면 회원님과 친구가 각각 스핀당 {v} 상당의 프리스핀 {n}회를 받습니다. XP 적립 방법과 대상 게임은 VIP 클럽 페이지에서 확인하세요: {url}\n\n4. 베팅 조건 없는 당첨금. 이 프리스핀으로 얻은 당첨금에는 베팅 조건이 없습니다.\n\n5. 프리스핀 사용. 프리스핀은 보상에 표시된 게임으로 계정에 지급되며 만료 전에 사용해야 합니다.\n\n6. 공정한 플레이. 1인 1계정만 허용됩니다. 중복 또는 연결된 계정, 본인 초대 및 기타 프로그램 악용은 허용되지 않습니다. 이 경우 {b}는 보상을 보류하거나 회수하고 관련 계정을 폐쇄할 수 있습니다.\n\n7. 일반. {b}는 언제든지 프로그램을 변경하거나 종료할 수 있습니다. 당사의 일반 이용약관이 적용됩니다.",
      refTermsH: "친구 초대 이용약관",
      rfFr: "내 친구", rfEmpty: "아직 초대한 친구가 없습니다", rfEmptyS: "링크를 공유하세요. 친구별 Silver 진행 상황이 여기에 표시됩니다.", rfJoined: "{d} 가입", rfLink: "내 초대 링크",
      rfXp: "친구가 {xp} XP 달성", rfInvUp: "최대 {max}명까지 초대", rfMore: "{n}명 더 초대할 수 있어요.",
      tabm_claim: "수령 가능", tabm_offers: "오퍼", tabm_vip: "VIP 클럽",
      rakebackP: "데일리 레이크백", freebetP: "월요일 프리벳", reloadP: "목요일 리로드", raffle: "주간 래플", tickets: "티켓",
      streak: "주간 연속", daysLeft: "일 후 휠 잠금 해제", unlocked: "휠 잠금 해제",
      vip: "VIP 레벨", toNext: "{x}까지", maxLvl: "최고 레벨 달성",
      login: "로그인하고 리워드를 확인하세요", loginTxt: "프리스핀, 프리벳, 보너스, 캐시백이 여기에 표시됩니다.", loginBtn: "로그인",
      loadErr: "리워드를 불러오지 못했습니다.", retry: "다시 시도", actErr: "문제가 발생했습니다. 다시 시도해 주세요.", gone: "이 오퍼는 더 이상 이용할 수 없습니다.",
      all: "전체", completed: "완료", cancelled: "취소됨", lost: "패배", running: "진행 중",
      refTitle: "친구 추천", refSub: "링크를 공유하세요. 친구가 가입하고 조건을 충족하면 보상을 받습니다.",
      refLeft: "초대 {n}회 남음", refFull: "초대 한도 도달", refCopy: "링크 복사", refCopied: "링크가 복사되었습니다", refShare: "공유",
      refFriends: "친구", refEarned: "획득", refUser: "사용자", refQualified: "달성", refQualifying: "진행 중",
      refInvitedBy: "초대한 사람", refYou: "내 진행 상황", refHow: "이용 방법", refTerms: "이용 약관",
      refS1: "친구 초대", refD1: "링크를 친구에게 공유",
      refS2: "친구 가입", refD2: "추천 링크를 통해",
      refS3: "친구 조건 달성", refD3: "베팅 및 기타 지정된 조건 충족",
      refS4: "보상 받기!", refD4: "더 많이 초대하고 더 많이 받으세요",
      tab_claim: "수령 가능", tab_active: "활성", tab_upcoming: "예정", tab_refer: "친구 스핀", tab_history: "내역",
      vipClub: "VIP 클럽", tierN: "티어 {n}", noTier: "아직 티어 없음",
      mfbTitle: "월요일 프리벳", mfbPaid: "매주 월요일 13:00 UTC까지 지급", mfbTier: "이번 주 내 티어", mfbEst: "예상 프리벳", mfbNone: "아직 티어 없음", cbNone: "아직 캐시백 없음",
      mfbBasis: "월요일 00:00 UTC 이후 정산된 스포츠 베팅을 기준으로 한 예상 금액입니다. 최종 금액은 지급 시 확정됩니다.", learnMore: "자세히 보기",
      preview: "미리보기", sbwTitle: "스포츠북 웰컴 오퍼", sbwSub: "최대 {v}까지 100% 프리벳", sbwBets: "베팅 수", sbwDays: "남은 일수", sbwReward: "내 프리벳", sbwPaying: "오퍼 달성! 프리벳이 곧 지급됩니다.", geoTag: "귀하의 지역에서는 이용할 수 없습니다", geoBody: "이 게임은 귀하의 지역에서 이용할 수 없습니다. VPN을 사용 중이라면 끄고 다시 시도해 주세요.",
      cat_cashback: "캐시백", cat_freespins: "프리스핀", cat_freebets: "프리벳", cat_reload: "리로드 보너스", cat_manual: "수동 보너스", cat_cash: "현금 리워드",
      received: "{n}회 수령", totalsNote: "누적 합계는 오늘 환율 기준 EUR로 표시됩니다.", allTime: "전체 기간", last30: "최근 30일", stale: "연결이 끊어졌습니다. 최신 리워드를 보려면 새로고침하세요.", reload: "새로고침", readySub: "획득한 리워드입니다. 만료되기 전에 받으세요.", offersSub: "활성화할 수 있는 추가 오퍼입니다.", geoSub: "이 리워드는 현재 위치에서 사용할 수 없습니다.", sortBy: "정렬", sortExp: "만료 시간", sortNew: "최신순", upSub: "적립 중인 보상과 받을 수 있는 시점을 확인하세요.", calc: "계산 중", payCd: "지급까지", autoCredit: "주간 기간이 끝나면 자동으로 지급됩니다.", prizePool: "총 상금",
      showMore: "더 보기", today: "오늘", tomorrow: "내일", done: "수령 완료! 즐기세요."
    },
    it: {
      btGeneral: "Termini generali", btType: "Tipo", btParachute: "Bonus paracadute", btParachuteD: "Accreditato subito. Prelevabile una volta soddisfatto il requisito di puntata.", btBounty: "Bonus taglia", btBountyD: "Pagato una volta soddisfatto il requisito di puntata.", btAmount: "Importo bonus", btPctDep: "{p}% del tuo deposito", btWager: "Requisito di puntata", btMaxBet: "Puntata max", btMinDep: "Deposito min", btMaxDep: "Deposito max", btDays: "Giorni per completare", btExpires: "Scade", btGames: "Giochi inclusi", btContrib: "Contributo al rollover", btOdds: "Quote", btOddsV: "da {a} a {b}", btLive: "Scommesse live", btPre: "Scommesse pre-partita", btYes: "Sì", btNo: "No", btShowAll: "Mostra tutti ({n})", btShowLess: "Mostra meno", btNGames: "{n} giochi", btLoading: "Caricamento…",
      title: "Centro premi", sub: "Giri gratis, scommesse gratis, bonus e cashback in un solo posto.",
      ready: "Da riscattare", active: "Bonus attivi", offers: "Offerte disponibili", coming: "In arrivo", history: "Cronologia",
      readyN: "Da riscattare", activeN: "Bonus attivi", nextCb: "Prossimo cashback",
      claim: "Riscatta", claiming: "Riscatto in corso", play: "Gioca ora", bet: "Scommetti", claimed: "Riscattato", expired: "Scaduto", expiresIn: "Scade tra",
      spinsN: "{n} giri gratis", perSpin: "{v} a giro", freespins: "Giri gratis", freebet: "Scommessa gratis", sbFreeBet: "Scommessa gratuita Sportsbook", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bonus", reward: "Premio",
      wagered: "Puntato", terms: "Termini", hide: "Nascondi", cancelBonus: "Annulla bonus", openOffers: "Offerte in sospeso", openOffersSub: "Un'offerta bonus in sospeso può bloccare i prelievi. Attivala o rifiutala.", cancelQ: "Annullare? I fondi bonus andranno persi.", yes: "Sì, annulla", no: "Tienilo",
      activate: "Attiva", decline: "Rifiuta", declineQ: "Rifiutare questa offerta?", nextDep: "Al tuo prossimo deposito", deposit: "Deposita",
      emptyReady: "Niente da riscattare ora", emptyReadyTxt: "Nuovi giri gratis, scommesse gratis e cashback arrivano qui appena li guadagni.", seePromos: "Vedi promozioni",
      emptyActive: "Nessun bonus attivo", emptyActiveTxt: "Attiva un’offerta o fai un deposito per iniziare.", emptyHist: "Ancora nessuna cronologia",
      weeklyCb: "Cashback settimanale", estimate: "Stimato", notEligible: "Non ancora idoneo", payingOut: "Pagamento in corso", cbClaim: "Riscatta cashback",
      rfKick: "Invita un amico", rfHead: "{n} giri gratis", rfSub: "Per te e per il tuo amico, quando raggiunge Silver.", rfWf: "Vincite senza requisiti", rfLock: "Si sblocca a Silver", rfLockS: "Raggiungi Silver nel VIP Club per invitare i tuoi amici.", rfStInv: "Invitati", rfStSil: "Hanno raggiunto Silver", rfS1: "Condividi il tuo link", rfD1: "Invialo a un massimo di {max} amici.", rfS2: "Il tuo amico raggiunge Silver", rfD2: "{xp} XP nel VIP Club.", rfS3: "Ricevete entrambi {n} giri gratis", rfD3: "{v} a giro, vincite senza requisiti di puntata.", rfMsg: "Gioca con me su {b}! Quando raggiungi Silver nel VIP Club, riceviamo entrambi {n} giri gratis.",
      refTermsX: "1. Chi può invitare. Il programma è aperto ai giocatori registrati su {b} che hanno raggiunto Silver nel VIP Club. Ogni giocatore può invitare fino a {max} amici.\n\n2. Chi può essere invitato. Il tuo amico deve aprire un nuovo conto su {b} tramite il tuo link di invito personale, dopo la creazione del tuo conto. Non possono essere invitati i giocatori che hanno già un conto e quelli residenti in un paese soggetto a restrizioni indicato nei nostri Termini e Condizioni.\n\n3. Il premio. Quando il tuo amico raggiunge Silver nel VIP Club ({xp} XP), tu e il tuo amico ricevete ciascuno {n} giri gratis del valore di {v} a giro. Come si guadagnano gli XP e quali giochi contano è spiegato nella pagina del VIP Club: {url}\n\n4. Vincite senza requisiti. Le vincite di questi giri gratis non sono soggette a requisiti di puntata.\n\n5. Utilizzo dei giri gratis. I giri gratis vengono accreditati sul tuo conto, sul gioco indicato con il premio, e devono essere usati prima della scadenza.\n\n6. Gioco leale. Un solo conto per persona. Conti duplicati o collegati, invitare se stessi e qualsiasi altro abuso del programma non sono consentiti. In questi casi {b} può trattenere o revocare i premi e chiudere i conti coinvolti.\n\n7. Generale. {b} può modificare o terminare il programma in qualsiasi momento. Si applicano i nostri Termini e Condizioni generali.",
      refTermsH: "Invita un amico: termini e condizioni",
      rfFr: "I tuoi amici", rfEmpty: "Nessun amico invitato finora", rfEmptyS: "Condividi il tuo link. Qui vedrai i progressi di ogni amico verso Silver.", rfJoined: "Iscritto il {d}", rfLink: "Il tuo link di invito",
      rfXp: "Raggiungono {xp} XP", rfInvUp: "Invita fino a {max} amici", rfMore: "Ancora {n} amici da invitare.",
      tabm_claim: "Da riscattare", tabm_offers: "Offerte", tabm_vip: "VIP-Club",
      rakebackP: "Rakeback giornaliero", freebetP: "Scommessa gratis del lunedì", reloadP: "Ricarica del giovedì", raffle: "Lotteria settimanale", tickets: "biglietti",
      streak: "Serie settimanale", daysLeft: "giorni alla Ruota", unlocked: "Ruota sbloccata",
      vip: "Livello VIP", toNext: "a {x}", maxLvl: "Livello massimo raggiunto",
      login: "Accedi per vedere i tuoi premi", loginTxt: "Qui vedrai giri gratis, scommesse gratis, bonus e cashback.", loginBtn: "Accedi",
      loadErr: "Impossibile caricare i tuoi premi.", retry: "Riprova", actErr: "Qualcosa è andato storto. Riprova.", gone: "Questa offerta non è più disponibile.",
      all: "Tutti", completed: "Completato", cancelled: "Annullato", lost: "Perso", running: "In corso",
      refTitle: "Invita un amico", refSub: "Condividi il tuo link. Quando i tuoi amici si iscrivono e si qualificano, ricevi una ricompensa.",
      refLeft: "{n} inviti rimasti", refFull: "Limite inviti raggiunto", refCopy: "Copia link", refCopied: "Link copiato", refShare: "Condividi",
      refFriends: "Amici", refEarned: "Guadagnato", refUser: "Utente", refQualified: "Qualificato", refQualifying: "In corso",
      refInvitedBy: "Invitato da", refYou: "I tuoi progressi", refHow: "Come funziona", refTerms: "Termini d’uso",
      refS1: "Invita i tuoi amici", refD1: "Condividi il tuo link",
      refS2: "I tuoi amici si iscrivono", refD2: "Con il tuo link di invito",
      refS3: "I tuoi amici si qualificano", refD3: "Effettuando puntate e le altre azioni richieste",
      refS4: "Ricevi premi!", refD4: "Più amici inviti, più premi ricevi",
      tab_claim: "Da riscattare", tab_active: "Attivi", tab_upcoming: "In arrivo", tab_refer: "Giri tra amici", tab_history: "Cronologia",
      vipClub: "VIP Club", tierN: "Livello {n}", noTier: "Nessun livello",
      mfbTitle: "Scommessa gratis del lunedì", mfbPaid: "Pagata ogni lunedì entro le 13:00 UTC", mfbTier: "Il tuo livello questa settimana", mfbEst: "Scommessa gratis stimata", mfbNone: "Nessun livello", cbNone: "Nessun cashback ancora",
      mfbBasis: "Stima basata sulle tue scommesse sportive regolate da lunedì 00:00 UTC. L'importo finale viene confermato al pagamento.", learnMore: "Scopri di più",
      preview: "Anteprima", sbwTitle: "Offerta di benvenuto sport", sbwSub: "Scommessa gratis del 100% fino a {v}", sbwBets: "Scommesse piazzate", sbwDays: "Giorni rimasti", sbwReward: "La tua scommessa gratis", sbwPaying: "Offerta completata! La tua scommessa gratis è in arrivo.", geoTag: "Non disponibile nella tua regione", geoBody: "Questo gioco non è disponibile nella tua regione. Se usi una VPN, disattivala e riprova.",
      cat_cashback: "Cashback", cat_freespins: "Giri gratis", cat_freebets: "Scommesse gratis", cat_reload: "Bonus ricarica", cat_manual: "Bonus manuali", cat_cash: "Premi in denaro",
      received: "{n} ricevuti", totalsNote: "Totali complessivi in EUR al cambio di oggi.", allTime: "Da sempre", last30: "Ultimi 30 giorni", stale: "Connessione interrotta. Ricarica per vedere i tuoi premi più recenti.", reload: "Ricarica", readySub: "Premi che hai guadagnato. Riscattali prima che scadano.", offersSub: "Offerte extra che puoi attivare.", geoSub: "Questi premi non sono disponibili nella tua posizione attuale.", sortBy: "Ordina per", sortExp: "Scadenza", sortNew: "Più recenti", upSub: "Guarda cosa stai guadagnando e quando sarà disponibile.", calc: "In calcolo", payCd: "Pagamento tra", autoCredit: "Accreditato automaticamente alla fine della settimana.", prizePool: "Montepremi",
      showMore: "Mostra altro", today: "Oggi", tomorrow: "Domani", done: "Riscattato! Divertiti."
    },
    el: {
      btGeneral: "Γενικοί όροι", btType: "Τύπος", btParachute: "Μπόνους αλεξίπτωτο", btParachuteD: "Πιστώνεται αμέσως. Μπορείς να το κάνεις ανάληψη μόλις ολοκληρωθεί η απαίτηση στοιχηματισμού.", btBounty: "Μπόνους επιβράβευσης", btBountyD: "Πληρώνεται μόλις ολοκληρωθεί η απαίτηση στοιχηματισμού.", btAmount: "Ποσό μπόνους", btPctDep: "{p}% της κατάθεσής σου", btWager: "Απαίτηση στοιχηματισμού", btMaxBet: "Μέγ. πόνταρισμα", btMinDep: "Ελάχ. κατάθεση", btMaxDep: "Μέγ. κατάθεση", btDays: "Ημέρες ολοκλήρωσης", btExpires: "Λήγει", btGames: "Παιχνίδια που περιλαμβάνονται", btContrib: "Συμβολή στον τζίρο", btOdds: "Αποδόσεις", btOddsV: "{a} έως {b}", btLive: "Live στοίχημα", btPre: "Στοίχημα πριν τον αγώνα", btYes: "Ναι", btNo: "Όχι", btShowAll: "Εμφάνιση όλων ({n})", btShowLess: "Λιγότερα", btNGames: "{n} παιχνίδια", btLoading: "Φόρτωση…",
      title: "Κέντρο επιβράβευσης", sub: "Δωρεάν περιστροφές, δωρεάν στοιχήματα, μπόνους και cashback σε ένα σημείο.",
      ready: "Έτοιμα για εξαργύρωση", active: "Ενεργά μπόνους", offers: "Διαθέσιμες προσφορές", coming: "Έρχονται", history: "Ιστορικό",
      readyN: "Για εξαργύρωση", activeN: "Ενεργά μπόνους", nextCb: "Επόμενο cashback",
      claim: "Εξαργύρωση", claiming: "Εξαργύρωση...", play: "Παίξε τώρα", bet: "Στοιχημάτισε", claimed: "Εξαργυρώθηκε", expired: "Έληξε", expiresIn: "Λήγει σε",
      spinsN: "{n} δωρεάν περιστροφές", perSpin: "{v} ανά περιστροφή", freespins: "Δωρεάν περιστροφές", freebet: "Δωρεάν στοίχημα", sbFreeBet: "Δωρεάν στοίχημα Sportsbook", cashback: "Cashback", rakeback: "Rakeback", bonus: "Μπόνους", reward: "Επιβράβευση",
      wagered: "Στοιχηματίστηκε", terms: "Όροι", hide: "Απόκρυψη", cancelBonus: "Ακύρωση μπόνους", openOffers: "Ανοιχτές προσφορές", openOffersSub: "Μια ανοιχτή προσφορά μπόνους μπορεί να μπλοκάρει τις αναλήψεις. Ενεργοποίησέ τη ή απόρριψέ τη.", cancelQ: "Ακύρωση; Τα χρήματα μπόνους θα χαθούν.", yes: "Ναι, ακύρωση", no: "Κράτησέ το",
      activate: "Ενεργοποίηση", decline: "Απόρριψη", declineQ: "Απόρριψη αυτής της προσφοράς;", nextDep: "Στην επόμενη κατάθεσή σου", deposit: "Κατάθεση",
      emptyReady: "Τίποτα για εξαργύρωση τώρα", emptyReadyTxt: "Νέες δωρεάν περιστροφές, δωρεάν στοιχήματα και cashback εμφανίζονται εδώ μόλις τα κερδίσεις.", seePromos: "Δες τις προσφορές",
      emptyActive: "Κανένα ενεργό μπόνους", emptyActiveTxt: "Ενεργοποίησε μια προσφορά ή κάνε κατάθεση για να ξεκινήσεις.", emptyHist: "Δεν υπάρχει ιστορικό ακόμα",
      weeklyCb: "Εβδομαδιαίο Cashback", estimate: "Εκτίμηση", notEligible: "Όχι ακόμα επιλέξιμος", payingOut: "Πληρώνεται τώρα", cbClaim: "Εξαργύρωση cashback",
      rfKick: "Πρόσκληση φίλου", rfHead: "{n} δωρεάν περιστροφές", rfSub: "Για σένα και τον φίλο σου, μόλις φτάσει στο Silver.", rfWf: "Κέρδη χωρίς απαιτήσεις στοιχηματισμού", rfLock: "Ξεκλειδώνει στο Silver", rfLockS: "Φτάσε στο Silver στο VIP Club για να προσκαλέσεις φίλους.", rfStInv: "Προσκλήθηκαν", rfStSil: "Έφτασαν στο Silver", rfS1: "Μοιράσου τον σύνδεσμό σου", rfD1: "Στείλ’ τον σε έως {max} φίλους.", rfS2: "Ο φίλος σου φτάνει στο Silver", rfD2: "{xp} XP στο VIP Club.", rfS3: "Παίρνετε και οι δύο {n} δωρεάν περιστροφές", rfD3: "{v} ανά περιστροφή, κέρδη χωρίς απαιτήσεις στοιχηματισμού.", rfMsg: "Έλα στο {b}! Όταν φτάσεις στο Silver στο VIP Club, παίρνουμε και οι δύο {n} δωρεάν περιστροφές.",
      refTermsX: "1. Ποιος μπορεί να προσκαλέσει. Το πρόγραμμα είναι ανοιχτό σε εγγεγραμμένους παίκτες του {b} που έχουν φτάσει στο Silver στο VIP Club. Κάθε παίκτης μπορεί να προσκαλέσει έως {max} φίλους.\n\n2. Ποιος μπορεί να προσκληθεί. Ο φίλος σου πρέπει να ανοίξει νέο λογαριασμό στο {b} μέσω του προσωπικού σου συνδέσμου πρόσκλησης, αφού δημιουργηθεί ο δικός σου λογαριασμός. Παίκτες που έχουν ήδη λογαριασμό και παίκτες που διαμένουν σε χώρα με περιορισμούς σύμφωνα με τους Όρους και Προϋποθέσεις μας δεν μπορούν να προσκληθούν.\n\n3. Η ανταμοιβή. Όταν ο φίλος σου φτάσει στο Silver στο VIP Club ({xp} XP), εσύ και ο φίλος σου παίρνετε ο καθένας {n} δωρεάν περιστροφές αξίας {v} ανά περιστροφή. Πώς κερδίζονται τα XP και ποια παιχνίδια μετράνε εξηγείται στη σελίδα του VIP Club: {url}\n\n4. Κέρδη χωρίς απαιτήσεις στοιχηματισμού. Τα κέρδη από αυτές τις δωρεάν περιστροφές δεν έχουν απαιτήσεις στοιχηματισμού.\n\n5. Χρήση των δωρεάν περιστροφών. Οι δωρεάν περιστροφές πιστώνονται στον λογαριασμό σου για το παιχνίδι που εμφανίζεται με την ανταμοιβή και πρέπει να χρησιμοποιηθούν πριν λήξουν.\n\n6. Δίκαιο παιχνίδι. Ένας λογαριασμός ανά άτομο. Διπλοί ή συνδεδεμένοι λογαριασμοί, η πρόσκληση του εαυτού σου και κάθε άλλη κατάχρηση του προγράμματος δεν επιτρέπονται. Σε αυτές τις περιπτώσεις το {b} μπορεί να παρακρατήσει ή να αφαιρέσει τις ανταμοιβές και να κλείσει τους σχετικούς λογαριασμούς.\n\n7. Γενικά. Το {b} μπορεί να αλλάξει ή να τερματίσει το πρόγραμμα ανά πάσα στιγμή. Ισχύουν οι γενικοί Όροι και Προϋποθέσεις μας.",
      refTermsH: "Πρόσκληση φίλου: όροι και προϋποθέσεις",
      rfFr: "Οι φίλοι σου", rfEmpty: "Δεν έχεις προσκαλέσει φίλους ακόμη", rfEmptyS: "Μοιράσου τον σύνδεσμό σου. Εδώ θα βλέπεις την πρόοδο κάθε φίλου προς το Silver.", rfJoined: "Εγγραφή {d}", rfLink: "Ο σύνδεσμος πρόσκλησής σου",
      rfXp: "Φτάνουν τα {xp} XP", rfInvUp: "Προσκάλεσε έως {max} φίλους", rfMore: "Μπορείς να προσκαλέσεις ακόμη {n} φίλους.",
      tabm_claim: "Για εξαργύρωση", tabm_offers: "Προσφορές", tabm_vip: "VIP-Club",
      rakebackP: "Ημερήσιο Rakeback", freebetP: "Δωρεάν στοίχημα Δευτέρας", reloadP: "Reload Πέμπτης", raffle: "Εβδομαδιαία κλήρωση", tickets: "εισιτήρια",
      streak: "Εβδομαδιαίο σερί", daysLeft: "μέρες για τον Τροχό", unlocked: "Ο Τροχός ξεκλειδώθηκε",
      vip: "Επίπεδο VIP", toNext: "για {x}", maxLvl: "Ανώτατο επίπεδο",
      login: "Συνδέσου για να δεις τις επιβραβεύσεις σου", loginTxt: "Οι δωρεάν περιστροφές, τα δωρεάν στοιχήματα, τα μπόνους και το cashback σου θα εμφανίζονται εδώ.", loginBtn: "Σύνδεση",
      loadErr: "Δεν ήταν δυνατή η φόρτωση των επιβραβεύσεων.", retry: "Δοκίμασε ξανά", actErr: "Κάτι πήγε στραβά. Δοκίμασε ξανά.", gone: "Αυτή η προσφορά δεν είναι πλέον διαθέσιμη.",
      all: "Όλα", completed: "Ολοκληρώθηκε", cancelled: "Ακυρώθηκε", lost: "Χάθηκε", running: "Σε εξέλιξη",
      refTitle: "Πρόσκληση φίλου", refSub: "Μοιράσου τον σύνδεσμό σου. Όταν οι φίλοι σου εγγραφούν και πληρούν τις προϋποθέσεις, κερδίζεις ανταμοιβές.",
      refLeft: "Απομένουν {n} προσκλήσεις", refFull: "Συμπληρώθηκε το όριο προσκλήσεων", refCopy: "Αντιγραφή συνδέσμου", refCopied: "Ο σύνδεσμος αντιγράφηκε", refShare: "Κοινοποίηση",
      refFriends: "Φίλοι", refEarned: "Κέρδη", refUser: "Χρήστης", refQualified: "Ολοκληρώθηκε", refQualifying: "Σε εξέλιξη",
      refInvitedBy: "Πρόσκληση από", refYou: "Η πρόοδός σου", refHow: "Πώς λειτουργεί", refTerms: "Όροι χρήσης",
      refS1: "Προσκάλεσε φίλους", refD1: "Μοιράσου τον σύνδεσμό σου",
      refS2: "Οι φίλοι σου εγγράφονται", refD2: "Με τον σύνδεσμο παραπομπής σου",
      refS3: "Οι φίλοι σου πληρούν τις προϋποθέσεις", refD3: "Με στοιχήματα και άλλες ορισμένες ενέργειες",
      refS4: "Πάρε ανταμοιβές!", refD4: "Περισσότεροι φίλοι, περισσότερες ανταμοιβές",
      tab_claim: "Για εξαργύρωση", tab_active: "Ενεργά", tab_upcoming: "Επερχόμενα", tab_refer: "Περιστροφές φίλων", tab_history: "Ιστορικό",
      vipClub: "VIP Club", tierN: "Βαθμίδα {n}", noTier: "Χωρίς βαθμίδα ακόμα",
      mfbTitle: "Δωρεάν στοίχημα Δευτέρας", mfbPaid: "Πληρώνεται κάθε Δευτέρα έως τις 13:00 UTC", mfbTier: "Η βαθμίδα σου αυτή την εβδομάδα", mfbEst: "Εκτιμ. δωρεάν στοίχημα", mfbNone: "Χωρίς βαθμίδα ακόμα", cbNone: "Χωρίς cashback ακόμα",
      mfbBasis: "Εκτίμηση βάσει των εκκαθαρισμένων αθλητικών στοιχημάτων σου από τη Δευτέρα 00:00 UTC. Το τελικό ποσό επιβεβαιώνεται κατά την πληρωμή.", learnMore: "Μάθε περισσότερα",
      preview: "Προεπισκόπηση", sbwTitle: "Προσφορά καλωσορίσματος Sportsbook", sbwSub: "100% δωρεάν στοίχημα έως {v}", sbwBets: "Στοιχήματα", sbwDays: "Μέρες που απομένουν", sbwReward: "Το δωρεάν στοίχημά σου", sbwPaying: "Η προσφορά ολοκληρώθηκε! Το δωρεάν στοίχημά σου έρχεται σύντομα.", geoTag: "Δεν είναι διαθέσιμο στην περιοχή σας", geoBody: "Αυτό το παιχνίδι δεν είναι διαθέσιμο στην περιοχή σας. Αν χρησιμοποιείτε VPN, απενεργοποιήστε το και δοκιμάστε ξανά.",
      cat_cashback: "Cashback", cat_freespins: "Δωρεάν περιστροφές", cat_freebets: "Δωρεάν στοιχήματα", cat_reload: "Μπόνους reload", cat_manual: "Χειροκίνητα μπόνους", cat_cash: "Χρηματικές επιβραβεύσεις",
      received: "{n} ελήφθησαν", totalsNote: "Συνολικά ποσά σε EUR με τις σημερινές ισοτιμίες.", allTime: "Από την αρχή", last30: "Τελευταίες 30 ημέρες", stale: "Η σύνδεση διακόπηκε. Ανανέωσε για να δεις τις πιο πρόσφατες ανταμοιβές σου.", reload: "Ανανέωση", readySub: "Ανταμοιβές που κέρδισες. Εξαργύρωσέ τες πριν λήξουν.", offersSub: "Επιπλέον προσφορές που μπορείς να ενεργοποιήσεις.", geoSub: "Αυτές οι ανταμοιβές δεν είναι διαθέσιμες στην τρέχουσα τοποθεσία σου.", sortBy: "Ταξινόμηση", sortExp: "Λήξη", sortNew: "Νεότερα", upSub: "Δες τι κερδίζεις και πότε θα είναι διαθέσιμο.", calc: "Υπολογίζεται", payCd: "Πληρωμή σε", autoCredit: "Πιστώνεται αυτόματα στο τέλος της εβδομάδας.", prizePool: "Συνολικό έπαθλο",
      showMore: "Περισσότερα", today: "Σήμερα", tomorrow: "Αύριο", done: "Εξαργυρώθηκε! Καλή διασκέδαση."
    },
    ar: {
      btGeneral: "الشروط العامة", btType: "النوع", btParachute: "مكافأة باراشوت", btParachuteD: "تُضاف فورًا ويمكن سحبها بعد إكمال شرط الرهان.", btBounty: "مكافأة الجائزة", btBountyD: "تُدفع بعد إكمال شرط الرهان.", btAmount: "مبلغ المكافأة", btPctDep: "{p}% من إيداعك", btWager: "شرط الرهان", btMaxBet: "الحد الأقصى للرهان", btMinDep: "الحد الأدنى للإيداع", btMaxDep: "الحد الأقصى للإيداع", btDays: "أيام الإكمال", btExpires: "تنتهي في", btGames: "الألعاب المشمولة", btContrib: "المساهمة في حجم الرهان", btOdds: "الاحتمالات", btOddsV: "من {a} إلى {b}", btLive: "المراهنة المباشرة", btPre: "المراهنة قبل المباراة", btYes: "نعم", btNo: "لا", btShowAll: "عرض الكل ({n})", btShowLess: "عرض أقل", btNGames: "{n} لعبة", btLoading: "جارٍ التحميل…",
      title: "مركز المكافآت", sub: "لفاتك المجانية ورهاناتك المجانية ومكافآتك والكاش باك في مكان واحد.",
      ready: "جاهزة للاستلام", active: "المكافآت النشطة", offers: "العروض المتاحة", coming: "قريبًا", history: "السجل",
      readyN: "للاستلام", activeN: "مكافآت نشطة", nextCb: "الكاش باك التالي",
      claim: "استلم", claiming: "جارٍ الاستلام", play: "العب الآن", bet: "ضع رهانًا", claimed: "تم الاستلام", expired: "منتهية", expiresIn: "تنتهي خلال",
      spinsN: "{n} لفة مجانية", perSpin: "{v} لكل لفة", freespins: "لفات مجانية", freebet: "رهان مجاني", sbFreeBet: "رهان مجاني للمراهنات الرياضية", cashback: "كاش باك", rakeback: "استرداد", bonus: "مكافأة", reward: "جائزة",
      wagered: "المراهَن", terms: "الشروط", hide: "إخفاء", cancelBonus: "إلغاء المكافأة", openOffers: "عروض مفتوحة", openOffersSub: "قد يمنع عرض مكافأة مفتوح عمليات السحب. فعّله أو ارفضه.", cancelQ: "إلغاء؟ ستفقد رصيد المكافأة.", yes: "نعم، إلغاء", no: "احتفظ بها",
      activate: "تفعيل", decline: "رفض", declineQ: "رفض هذا العرض؟", nextDep: "في إيداعك التالي", deposit: "إيداع",
      emptyReady: "لا شيء للاستلام الآن", emptyReadyTxt: "تظهر هنا اللفات المجانية والرهانات المجانية والكاش باك فور ربحها.", seePromos: "عرض العروض",
      emptyActive: "لا مكافآت نشطة", emptyActiveTxt: "فعّل عرضًا أو قم بإيداع للبدء.", emptyHist: "لا يوجد سجل بعد",
      weeklyCb: "استرداد نقدي أسبوعي", estimate: "المقدّر", notEligible: "غير مؤهل بعد", payingOut: "يُصرف الآن", cbClaim: "استلم الكاش باك",
      rfKick: "ادعُ صديقًا", rfHead: "{n} لفة مجانية", rfSub: "لك ولصديقك عندما يصل إلى مستوى Silver.", rfWf: "أرباح بدون شروط رهان", rfLock: "يُفتح عند Silver", rfLockS: "صِل إلى مستوى Silver في نادي VIP لتبدأ بدعوة أصدقائك.", rfStInv: "تمت دعوتهم", rfStSil: "وصلوا إلى Silver", rfS1: "شارك رابطك", rfD1: "أرسله إلى {max} أصدقاء كحد أقصى.", rfS2: "يصل صديقك إلى Silver", rfD2: "{xp} XP في نادي VIP.", rfS3: "تحصلان كلاكما على {n} لفة مجانية", rfD3: "{v} لكل لفة، والأرباح بدون شروط رهان.", rfMsg: "انضم إليّ في {b}! عندما تصل إلى Silver في نادي VIP، نحصل كلانا على {n} لفة مجانية.",
      refTermsX: "1. من يمكنه الدعوة. البرنامج متاح للاعبين المسجلين في {b} الذين وصلوا إلى مستوى Silver في نادي VIP. يمكن لكل لاعب دعوة {max} أصدقاء كحد أقصى.\n\n2. من يمكن دعوته. يجب على صديقك فتح حساب جديد في {b} عبر رابط الدعوة الشخصي الخاص بك، بعد إنشاء حسابك. لا يمكن دعوة اللاعبين الذين لديهم حساب بالفعل، ولا اللاعبين المقيمين في دولة مقيدة مذكورة في الشروط والأحكام.\n\n3. المكافأة. عندما يصل صديقك إلى مستوى Silver في نادي VIP ({xp} XP)، تحصل أنت وصديقك كل منكما على {n} لفة مجانية بقيمة {v} لكل لفة. طريقة كسب XP والألعاب المحتسبة موضحة في صفحة نادي VIP: {url}\n\n4. أرباح بدون شروط رهان. الأرباح من هذه اللفات المجانية لا تخضع لأي شروط رهان.\n\n5. استخدام اللفات المجانية. تُضاف اللفات المجانية إلى حسابك على اللعبة الظاهرة مع المكافأة، ويجب استخدامها قبل انتهاء صلاحيتها.\n\n6. اللعب النظيف. حساب واحد لكل شخص. لا يُسمح بالحسابات المكررة أو المرتبطة، ولا بدعوة نفسك، ولا بأي إساءة أخرى لاستخدام البرنامج. في هذه الحالات يحق لـ {b} حجب المكافآت أو سحبها وإغلاق الحسابات المعنية.\n\n7. عام. يحق لـ {b} تعديل البرنامج أو إنهاؤه في أي وقت. تسري الشروط والأحكام العامة الخاصة بنا.",
      refTermsH: "ادعُ صديقًا: الشروط والأحكام",
      rfFr: "أصدقاؤك", rfEmpty: "لم تدعُ أي أصدقاء بعد", rfEmptyS: "شارك رابطك. سيظهر هنا تقدّم كل صديق نحو Silver.", rfJoined: "انضم في {d}", rfLink: "رابط دعوتك",
      rfXp: "يصلون إلى {xp} XP", rfInvUp: "ادعُ حتى {max} أصدقاء", rfMore: "يمكنك دعوة {n} أصدقاء آخرين.",
      tabm_claim: "للاستلام", tabm_offers: "العروض", tabm_vip: "نادي VIP",
      rakebackP: "استرداد يومي", freebetP: "رهان مجاني يوم الاثنين", reloadP: "مكافأة الخميس", raffle: "سحب أسبوعي", tickets: "تذاكر",
      streak: "السلسلة الأسبوعية", daysLeft: "أيام لفتح العجلة", unlocked: "تم فتح العجلة",
      vip: "مستوى VIP", toNext: "إلى {x}", maxLvl: "وصلت لأعلى مستوى",
      login: "سجّل الدخول لرؤية مكافآتك", loginTxt: "ستظهر هنا لفاتك المجانية ورهاناتك المجانية ومكافآتك والكاش باك.", loginBtn: "تسجيل الدخول",
      loadErr: "تعذّر تحميل مكافآتك.", retry: "حاول مجددًا", actErr: "حدث خطأ ما. يرجى المحاولة مجددًا.", gone: "هذا العرض لم يعد متاحًا.",
      all: "الكل", completed: "مكتملة", cancelled: "ملغاة", lost: "خاسرة", running: "جارية",
      refTitle: "ادعُ صديقًا", refSub: "شارك رابطك. عندما يسجّل أصدقاؤك ويستوفون الشروط، تحصل على مكافأة.",
      refLeft: "متبقٍ {n} دعوات", refFull: "تم بلوغ حد الدعوات", refCopy: "نسخ الرابط", refCopied: "تم نسخ الرابط", refShare: "مشاركة",
      refFriends: "الأصدقاء", refEarned: "الأرباح", refUser: "المستخدم", refQualified: "مؤهَّل", refQualifying: "قيد التأهيل",
      refInvitedBy: "بدعوة من", refYou: "تقدّمك", refHow: "كيف يعمل", refTerms: "شروط الاستخدام",
      refS1: "ادعُ أصدقاءك", refD1: "شارك رابطك مع الآخرين",
      refS2: "يسجّل أصدقاؤك", refD2: "عبر رابط الإحالة الخاص بك",
      refS3: "يتأهّل أصدقاؤك", refD3: "بوضع الرهانات وإتمام الإجراءات المؤهِّلة الأخرى",
      refS4: "احصل على المكافآت!", refD4: "ادعُ المزيد من الأصدقاء لمكافآت أكثر",
      tab_claim: "للاستلام", tab_active: "النشطة", tab_upcoming: "القادمة", tab_refer: "لفات الأصدقاء", tab_history: "السجل",
      vipClub: "نادي VIP", tierN: "الفئة {n}", noTier: "لا توجد فئة بعد",
      mfbTitle: "رهان مجاني يوم الاثنين", mfbPaid: "يُدفع كل اثنين قبل 13:00 UTC", mfbTier: "فئتك هذا الأسبوع", mfbEst: "الرهان المجاني المتوقع", mfbNone: "لا توجد فئة بعد", cbNone: "لا يوجد كاش باك بعد",
      mfbBasis: "تقدير مبني على رهاناتك الرياضية المسوّاة منذ الاثنين 00:00 UTC. يتم تأكيد المبلغ النهائي عند الدفع.", learnMore: "اعرف المزيد",
      preview: "معاينة", sbwTitle: "عرض الترحيب للرهانات الرياضية", sbwSub: "رهان مجاني 100% حتى {v}", sbwBets: "الرهانات", sbwDays: "الأيام المتبقية", sbwReward: "رهانك المجاني", sbwPaying: "اكتمل العرض! رهانك المجاني في الطريق.", geoTag: "غير متاح في منطقتك", geoBody: "هذه اللعبة غير متاحة في منطقتك. إذا كنت تستخدم VPN، يرجى تعطيله والمحاولة مرة أخرى.",
      cat_cashback: "كاش باك", cat_freespins: "لفات مجانية", cat_freebets: "رهانات مجانية", cat_reload: "مكافآت إعادة الإيداع", cat_manual: "مكافآت يدوية", cat_cash: "مكافآت نقدية",
      received: "تم استلام {n}", totalsNote: "الإجماليات منذ البداية باليورو وفق أسعار اليوم.", allTime: "منذ البداية", last30: "آخر 30 يومًا", stale: "انقطع الاتصال. أعد التحميل لرؤية أحدث مكافآتك.", reload: "إعادة تحميل", readySub: "مكافآت حصلت عليها. استلمها قبل انتهاء صلاحيتها.", offersSub: "عروض إضافية يمكنك تفعيلها.", geoSub: "هذه المكافآت غير متاحة في موقعك الحالي.", sortBy: "ترتيب حسب", sortExp: "وقت الانتهاء", sortNew: "الأحدث", upSub: "اطّلع على ما تكسبه ومتى يصبح متاحًا.", calc: "جارٍ الحساب", payCd: "الدفع خلال", autoCredit: "يُضاف تلقائيًا عند انتهاء الفترة الأسبوعية.", prizePool: "مجموع الجوائز",
      showMore: "عرض المزيد", today: "اليوم", tomorrow: "غدًا", done: "تم الاستلام! استمتع."
    },
    zh: {
      btGeneral: "一般条款", btType: "类型", btParachute: "降落伞奖金", btParachuteD: "立即发放，完成投注要求后即可提款。", btBounty: "赏金奖金", btBountyD: "完成投注要求后发放。", btAmount: "奖金金额", btPctDep: "存款的 {p}%", btWager: "投注要求", btMaxBet: "最高投注", btMinDep: "最低存款", btMaxDep: "最高存款", btDays: "完成天数", btExpires: "到期", btGames: "适用游戏", btContrib: "投注贡献率", btOdds: "赔率", btOddsV: "{a} 至 {b}", btLive: "滚球投注", btPre: "赛前投注", btYes: "是", btNo: "否", btShowAll: "显示全部（{n}）", btShowLess: "收起", btNGames: "{n} 款游戏", btLoading: "加载中…",
      title: "奖励中心", sub: "免费旋转、免费投注、奖金和返现，一站查看。",
      ready: "待领取", active: "进行中的奖金", offers: "可用优惠", coming: "即将推出", history: "历史记录",
      readyN: "待领取", activeN: "进行中的奖金", nextCb: "下次返现",
      claim: "领取", claiming: "领取中", play: "立即游戏", bet: "立即投注", claimed: "已领取", expired: "已过期", expiresIn: "剩余时间",
      spinsN: "{n} 次免费旋转", perSpin: "每次旋转 {v}", freespins: "免费旋转", freebet: "免费投注", sbFreeBet: "体育博彩免费投注", cashback: "返现", rakeback: "返水", bonus: "奖金", reward: "奖励",
      wagered: "已投注", terms: "条款", hide: "收起", cancelBonus: "取消奖金", openOffers: "待处理的优惠", openOffersSub: "待处理的奖金优惠可能会阻止提款。请激活或拒绝。", cancelQ: "确定取消？奖金将被清除。", yes: "确定取消", no: "保留",
      activate: "激活", decline: "拒绝", declineQ: "拒绝此优惠？", nextDep: "下次存款时", deposit: "存款",
      emptyReady: "暂无可领取的奖励", emptyReadyTxt: "获得的免费旋转、免费投注和返现会第一时间出现在这里。", seePromos: "查看优惠",
      emptyActive: "暂无进行中的奖金", emptyActiveTxt: "激活优惠或存款即可开始。", emptyHist: "暂无记录",
      weeklyCb: "每周返现", estimate: "预计", notEligible: "暂不符合条件", payingOut: "正在发放", cbClaim: "领取返现",
      rfKick: "邀请好友", rfHead: "{n}次免费旋转", rfSub: "好友达到Silver时，你和好友都能获得。", rfWf: "免流水奖金", rfLock: "Silver解锁", rfLockS: "在VIP俱乐部达到Silver即可邀请好友。", rfStInv: "已邀请", rfStSil: "已达Silver", rfS1: "分享你的链接", rfD1: "最多可发送给{max}位好友。", rfS2: "好友达到Silver", rfD2: "VIP俱乐部{xp} XP。", rfS3: "你们各得{n}次免费旋转", rfD3: "每次{v}，奖金免流水。", rfMsg: "来{b}和我一起玩！你在VIP俱乐部达到Silver时，我们都能获得{n}次免费旋转。",
      refTermsX: "1. 谁可以邀请。本计划面向已在VIP俱乐部达到Silver的{b}注册玩家。每位玩家最多可邀请{max}位好友。\n\n2. 谁可以被邀请。你的好友必须在你的账户创建之后，通过你的专属邀请链接注册新的{b}账户。已有账户的玩家，以及居住在我们条款与条件所列受限国家的玩家，不能被邀请。\n\n3. 奖励。当你的好友在VIP俱乐部达到Silver（{xp} XP）时，你和好友各获得{n}次免费旋转，每次价值{v}。XP的获取方式及计入的游戏请见VIP俱乐部页面：{url}\n\n4. 免流水奖金。这些免费旋转产生的奖金没有流水要求。\n\n5. 使用免费旋转。免费旋转将按奖励中显示的游戏存入你的账户，须在到期前使用。\n\n6. 公平游戏。每人仅限一个账户。不允许重复或关联账户、邀请自己以及任何其他滥用本计划的行为。如有此类情况，{b}可扣留或收回奖励并关闭相关账户。\n\n7. 一般条款。{b}可随时修改或终止本计划。我们的一般条款与条件适用。",
      refTermsH: "邀请好友：条款与条件",
      rfFr: "你的好友", rfEmpty: "还没有邀请好友", rfEmptyS: "分享你的链接。每位好友达到Silver的进度会显示在这里。", rfJoined: "{d}加入", rfLink: "你的邀请链接",
      rfXp: "好友达到{xp} XP", rfInvUp: "最多邀请{max}位好友", rfMore: "还可邀请{n}位好友。",
      tabm_claim: "待领取", tabm_offers: "优惠", tabm_vip: "VIP 俱乐部",
      rakebackP: "每日返水", freebetP: "周一免费投注", reloadP: "周四充值奖励", raffle: "每周抽奖", tickets: "张",
      streak: "每周连胜", daysLeft: "天后解锁转盘", unlocked: "转盘已解锁",
      vip: "VIP 等级", toNext: "距 {x}", maxLvl: "已达最高等级",
      login: "登录查看你的奖励", loginTxt: "你的免费旋转、免费投注、奖金和返现会显示在这里。", loginBtn: "登录",
      loadErr: "无法加载你的奖励。", retry: "重试", actErr: "出了点问题，请重试。", gone: "此优惠已不可用。",
      all: "全部", completed: "已完成", cancelled: "已取消", lost: "未中", running: "进行中",
      refTitle: "邀请好友", refSub: "分享你的链接。好友注册并达成条件后，你即可获得奖励。",
      refLeft: "剩余{n}次邀请", refFull: "已达邀请上限", refCopy: "复制链接", refCopied: "链接已复制", refShare: "分享",
      refFriends: "好友", refEarned: "已赚取", refUser: "用户", refQualified: "已达标", refQualifying: "进行中",
      refInvitedBy: "邀请人", refYou: "你的进度", refHow: "如何运作", refTerms: "使用条款",
      refS1: "邀请好友", refD1: "将链接分享给他人",
      refS2: "好友注册", refD2: "通过你的推荐链接",
      refS3: "好友达标", refD3: "完成投注及其他指定条件",
      refS4: "领取奖励！", refD4: "邀请越多，奖励越多",
      tab_claim: "待领取", tab_active: "进行中", tab_upcoming: "即将到来", tab_refer: "好友旋转", tab_history: "历史",
      vipClub: "VIP 俱乐部", tierN: "等级 {n}", noTier: "暂无等级",
      mfbTitle: "周一免费投注", mfbPaid: "每周一 13:00 UTC 前发放", mfbTier: "本周等级", mfbEst: "预计免费投注", mfbNone: "暂无等级", cbNone: "暂无返现",
      mfbBasis: "预估基于自周一 00:00 UTC 起已结算的体育投注。最终金额以发放时为准。", learnMore: "了解更多",
      preview: "预览", sbwTitle: "体育博彩欢迎优惠", sbwSub: "100% 免费投注，最高 {v}", sbwBets: "已投注", sbwDays: "剩余天数", sbwReward: "你的免费投注", sbwPaying: "优惠已完成！你的免费投注即将到账。", geoTag: "您所在的地区不可用", geoBody: "该游戏在您所在的地区不可用。如果您正在使用 VPN，请将其关闭后重试。",
      cat_cashback: "返现", cat_freespins: "免费旋转", cat_freebets: "免费投注", cat_reload: "充值奖金", cat_manual: "手动奖金", cat_cash: "现金奖励",
      received: "已领取 {n} 次", totalsNote: "累计总额按今日汇率以 EUR 计算。", allTime: "全部时间", last30: "最近 30 天", stale: "连接已中断。请刷新查看最新奖励。", reload: "刷新", readySub: "你已获得的奖励。请在过期前领取。", offersSub: "你可以激活的额外优惠。", geoSub: "这些奖励在你当前所在地区不可用。", sortBy: "排序", sortExp: "到期时间", sortNew: "最新", upSub: "查看你正在获得的奖励以及何时可用。", calc: "计算中", payCd: "距发放", autoCredit: "每周周期结束时自动到账。", prizePool: "奖池",
      showMore: "查看更多", today: "今天", tomorrow: "明天", done: "领取成功！尽情享受。"
    },
    cs: {
      btGeneral: "Obecné podmínky", btType: "Typ", btParachute: "Padákový bonus", btParachuteD: "Připíše se hned. Vybrat ho lze po splnění sázkové podmínky.", btBounty: "Odměnový bonus", btBountyD: "Vyplatí se po splnění sázkové podmínky.", btAmount: "Výše bonusu", btPctDep: "{p} % z tvého vkladu", btWager: "Sázková podmínka", btMaxBet: "Max. sázka", btMinDep: "Min. vklad", btMaxDep: "Max. vklad", btDays: "Dní na splnění", btExpires: "Vyprší", btGames: "Zahrnuté hry", btContrib: "Příspěvek k obratu", btOdds: "Kurzy", btOddsV: "{a} až {b}", btLive: "Živé sázky", btPre: "Předzápasové sázky", btYes: "Ano", btNo: "Ne", btShowAll: "Zobrazit vše ({n})", btShowLess: "Zobrazit méně", btNGames: "{n} her", btLoading: "Načítání…",
      title: "Centrum odměn", sub: "Free spiny, sázky zdarma, bonusy a cashback na jednom místě.",
      ready: "K vyzvednutí", active: "Aktivní bonusy", offers: "Dostupné nabídky", coming: "Brzy", history: "Historie",
      readyN: "K vyzvednutí", activeN: "Aktivní bonusy", nextCb: "Další cashback",
      claim: "Vyzvednout", claiming: "Vyzvedávám", play: "Hrát", bet: "Vsadit", claimed: "Vyzvednuto", expired: "Vypršelo", expiresIn: "Vyprší za",
      spinsN: "{n} free spinů", perSpin: "{v} za spin", freespins: "Free spiny", freebet: "Sázka zdarma", sbFreeBet: "Sázka zdarma na Sportsbook", cashback: "Cashback", rakeback: "Rakeback", bonus: "Bonus", reward: "Odměna",
      wagered: "Prosázeno", terms: "Podmínky", hide: "Skrýt", cancelBonus: "Zrušit bonus", openOffers: "Otevřené nabídky", openOffersSub: "Otevřená bonusová nabídka může blokovat výběry. Aktivuj ji, nebo odmítni.", cancelQ: "Zrušit? Bonusové prostředky propadnou.", yes: "Ano, zrušit", no: "Ponechat",
      activate: "Aktivovat", decline: "Odmítnout", declineQ: "Odmítnout tuto nabídku?", nextDep: "Při dalším vkladu", deposit: "Vložit",
      emptyReady: "Teď není co vyzvednout", emptyReadyTxt: "Nové free spiny, sázky zdarma a cashback se tu objeví, jakmile je získáte.", seePromos: "Zobrazit akce",
      emptyActive: "Žádné aktivní bonusy", emptyActiveTxt: "Aktivujte nabídku nebo vložte, abyste začali.", emptyHist: "Zatím žádná historie",
      weeklyCb: "Týdenní cashback", estimate: "Odhad", notEligible: "Zatím nemáte nárok", payingOut: "Vyplácí se", cbClaim: "Vyzvednout cashback",
      rfKick: "Pozvěte přítele", rfHead: "{n} free spinů", rfSub: "Pro vás i vašeho přítele, jakmile dosáhne úrovně Silver.", rfWf: "Výhry bez sázkových podmínek", rfLock: "Odemkne se na úrovni Silver", rfLockS: "Dosáhněte úrovně Silver ve VIP Clubu a začněte zvát přátele.", rfStInv: "Pozváno", rfStSil: "Dosáhli Silver", rfS1: "Sdílejte svůj odkaz", rfD1: "Pošlete ho až {max} přátelům.", rfS2: "Váš přítel dosáhne úrovně Silver", rfD2: "{xp} XP ve VIP Clubu.", rfS3: "Oba získáte {n} free spinů", rfD3: "{v} za spin, výhry bez sázkových podmínek.", rfMsg: "Přidej se ke mně na {b}! Až dosáhneš úrovně Silver ve VIP Clubu, oba dostaneme {n} free spinů.",
      refTermsX: "1. Kdo může zvát. Program je otevřen registrovaným hráčům {b}, kteří ve VIP Clubu dosáhli úrovně Silver. Každý hráč může pozvat až {max} přátel.\n\n2. Koho lze pozvat. Váš přítel si musí založit nový účet u {b} přes váš osobní zvací odkaz, a to až po vytvoření vašeho účtu. Hráče, kteří již účet mají, a hráče s bydlištěm v zemi s omezením uvedené v našich obchodních podmínkách, pozvat nelze.\n\n3. Odměna. Když váš přítel ve VIP Clubu dosáhne úrovně Silver ({xp} XP), vy i váš přítel získáte každý {n} free spinů v hodnotě {v} za spin. Jak získávat XP a které hry se počítají, najdete na stránce VIP Clubu: {url}\n\n4. Výhry bez sázkových podmínek. Na výhry z těchto free spinů se nevztahují žádné sázkové podmínky.\n\n5. Použití free spinů. Free spiny se připíší na váš účet ke hře uvedené u odměny a musí být využity před jejich vypršením.\n\n6. Fair play. Jeden účet na osobu. Duplicitní nebo propojené účty, pozvání sebe sama a jakékoli jiné zneužití programu nejsou povoleny. V takových případech může {b} odměny zadržet nebo odebrat a dotčené účty uzavřít.\n\n7. Obecně. {b} může program kdykoli změnit nebo ukončit. Platí naše obecné obchodní podmínky.",
      refTermsH: "Pozvěte přítele: podmínky",
      rfFr: "Vaši přátelé", rfEmpty: "Zatím jste nepozvali žádné přátele", rfEmptyS: "Sdílejte svůj odkaz. Postup každého přítele k Silver uvidíte zde.", rfJoined: "Registrace {d}", rfLink: "Váš zvací odkaz",
      rfXp: "Dosáhnou {xp} XP", rfInvUp: "Pozvěte až {max} přátel", rfMore: "Můžete pozvat ještě {n} přátel.",
      tabm_claim: "K vyzvednutí", tabm_offers: "Nabídky", tabm_vip: "VIP-Club",
      rakebackP: "Denní rakeback", freebetP: "Pondělní sázka zdarma", reloadP: "Čtvrteční reload", raffle: "Týdenní tombola", tickets: "losů",
      streak: "Týdenní série", daysLeft: "dní do odemčení kola", unlocked: "Kolo odemčeno",
      vip: "VIP úroveň", toNext: "do {x}", maxLvl: "Nejvyšší úroveň",
      login: "Přihlaste se a uvidíte své odměny", loginTxt: "Vaše free spiny, sázky zdarma, bonusy a cashback se zobrazí zde.", loginBtn: "Přihlásit",
      loadErr: "Odměny se nepodařilo načíst.", retry: "Zkusit znovu", actErr: "Něco se pokazilo. Zkuste to znovu.", gone: "Tato nabídka již není k dispozici.",
      all: "Vše", completed: "Dokončeno", cancelled: "Zrušeno", lost: "Prohráno", running: "Probíhá",
      refTitle: "Pozvěte přítele", refSub: "Sdílejte svůj odkaz. Když se přátelé zaregistrují a splní podmínky, získáte odměnu.",
      refLeft: "Zbývá pozvánek: {n}", refFull: "Limit pozvánek vyčerpán", refCopy: "Kopírovat odkaz", refCopied: "Odkaz zkopírován", refShare: "Sdílet",
      refFriends: "Přátelé", refEarned: "Získáno", refUser: "Uživatel", refQualified: "Splněno", refQualifying: "Probíhá",
      refInvitedBy: "Pozval(a)", refYou: "Váš postup", refHow: "Jak to funguje", refTerms: "Podmínky použití",
      refS1: "Pozvěte přátele", refD1: "Sdílejte svůj odkaz s ostatními",
      refS2: "Přátelé se zaregistrují", refD2: "Přes váš doporučující odkaz",
      refS3: "Přátelé splní podmínky", refD3: "Sázkami a dalšími uvedenými kroky",
      refS4: "Získejte odměny!", refD4: "Více přátel, více odměn",
      tab_claim: "K vyzvednutí", tab_active: "Aktivní", tab_upcoming: "Nadcházející", tab_refer: "Spiny s přáteli", tab_history: "Historie",
      vipClub: "VIP Club", tierN: "Úroveň {n}", noTier: "Zatím bez úrovně",
      mfbTitle: "Pondělní sázka zdarma", mfbPaid: "Vyplácí se každé pondělí do 13:00 UTC", mfbTier: "Vaše úroveň tento týden", mfbEst: "Odhad sázky zdarma", mfbNone: "Zatím bez úrovně", cbNone: "Zatím bez cashbacku",
      mfbBasis: "Odhad vychází z vašich vypořádaných sportovních sázek od pondělí 00:00 UTC. Konečná částka se potvrdí při výplatě.", learnMore: "Více informací",
      preview: "Náhled", sbwTitle: "Uvítací nabídka sportovních sázek", sbwSub: "100% sázka zdarma až do {v}", sbwBets: "Podané sázky", sbwDays: "Zbývá dní", sbwReward: "Vaše sázka zdarma", sbwPaying: "Nabídka splněna! Vaše sázka zdarma je na cestě.", geoTag: "Ve vašem regionu není k dispozici", geoBody: "Tato hra není ve vašem regionu dostupná. Pokud používáte VPN, vypněte ji a zkuste to znovu.",
      cat_cashback: "Cashback", cat_freespins: "Free spiny", cat_freebets: "Sázky zdarma", cat_reload: "Reload bonusy", cat_manual: "Manuální bonusy", cat_cash: "Peněžní odměny",
      received: "Přijato: {n}", totalsNote: "Celkové součty v EUR podle dnešních kurzů.", allTime: "Celkem", last30: "Posledních 30 dní", stale: "Spojení bylo přerušeno. Obnovte stránku a uvidíte nejnovější odměny.", reload: "Obnovit", readySub: "Odměny, které jste získali. Vyzvedněte si je, než vyprší.", offersSub: "Další nabídky, které můžete aktivovat.", geoSub: "Tyto odměny nejsou ve vaší aktuální lokalitě dostupné.", sortBy: "Řadit podle", sortExp: "Doba vypršení", sortNew: "Nejnovější", upSub: "Podívejte se, co získáváte a kdy to bude k dispozici.", calc: "Počítá se", payCd: "Výplata za", autoCredit: "Připíše se automaticky na konci týdne.", prizePool: "Celková výhra",
      showMore: "Zobrazit více", today: "Dnes", tomorrow: "Zítra", done: "Vyzvednuto! Užijte si to."
    },
    ru: {
      btGeneral: "Общие условия", btType: "Тип", btParachute: "Бонус-парашют", btParachuteD: "Начисляется сразу. Его можно вывести после выполнения условия отыгрыша.", btBounty: "Бонус-награда", btBountyD: "Выплачивается после выполнения условия отыгрыша.", btAmount: "Сумма бонуса", btPctDep: "{p}% от депозита", btWager: "Условие отыгрыша", btMaxBet: "Макс. ставка", btMinDep: "Мин. депозит", btMaxDep: "Макс. депозит", btDays: "Дней на отыгрыш", btExpires: "Истекает", btGames: "Включённые игры", btContrib: "Вклад в отыгрыш", btOdds: "Коэффициенты", btOddsV: "от {a} до {b}", btLive: "Ставки в лайве", btPre: "Ставки до матча", btYes: "Да", btNo: "Нет", btShowAll: "Показать все ({n})", btShowLess: "Свернуть", btNGames: "Игр: {n}", btLoading: "Загрузка…",
      title: "Центр наград", sub: "Фриспины, фрибеты, бонусы и кэшбэк в одном месте.",
      ready: "Можно забрать", active: "Активные бонусы", offers: "Доступные предложения", coming: "Скоро", history: "История",
      readyN: "К получению", activeN: "Активные бонусы", nextCb: "Следующий кэшбэк",
      claim: "Забрать", claiming: "Получаем", play: "Играть", bet: "Сделать ставку", claimed: "Получено", expired: "Истёк", expiresIn: "Истекает через",
      spinsN: "{n} фриспинов", perSpin: "{v} за спин", freespins: "Фриспины", freebet: "Фрибет", sbFreeBet: "Фрибет для ставок на спорт", cashback: "Кэшбэк", rakeback: "Рейкбек", bonus: "Бонус", reward: "Награда",
      wagered: "Отыграно", terms: "Условия", hide: "Скрыть", cancelBonus: "Отменить бонус", openOffers: "Открытые предложения", openOffersSub: "Открытое бонусное предложение может блокировать вывод. Активируйте его или откажитесь.", cancelQ: "Отменить? Бонусные средства сгорят.", yes: "Да, отменить", no: "Оставить",
      activate: "Активировать", decline: "Отклонить", declineQ: "Отклонить это предложение?", nextDep: "При следующем депозите", deposit: "Депозит",
      emptyReady: "Пока нечего забирать", emptyReadyTxt: "Новые фриспины, фрибеты и кэшбэк появятся здесь, как только вы их получите.", seePromos: "Смотреть акции",
      emptyActive: "Нет активных бонусов", emptyActiveTxt: "Активируйте предложение или внесите депозит, чтобы начать.", emptyHist: "Истории пока нет",
      weeklyCb: "Еженедельный кэшбэк", estimate: "Ожидается", notEligible: "Пока недоступно", payingOut: "Выплачивается", cbClaim: "Забрать кэшбэк",
      rfKick: "Пригласи друга", rfHead: "{n} фриспинов", rfSub: "Тебе и другу, когда он достигнет уровня Silver.", rfWf: "Выигрыши без вейджера", rfLock: "Откроется на уровне Silver", rfLockS: "Достигни уровня Silver в VIP-клубе, чтобы приглашать друзей.", rfStInv: "Приглашено", rfStSil: "Достигли Silver", rfS1: "Поделись ссылкой", rfD1: "Отправь её до {max} друзьям.", rfS2: "Друг достигает уровня Silver", rfD2: "{xp} XP в VIP-клубе.", rfS3: "Вы оба получаете {n} фриспинов", rfD3: "{v} за спин, выигрыши без вейджера.", rfMsg: "Присоединяйся ко мне на {b}! Когда ты достигнешь Silver в VIP-клубе, мы оба получим {n} фриспинов.",
      refTermsX: "1. Кто может приглашать. Программа доступна зарегистрированным игрокам {b}, достигшим уровня Silver в VIP-клубе. Каждый игрок может пригласить до {max} друзей.\n\n2. Кого можно пригласить. Твой друг должен открыть новый аккаунт в {b} по твоей личной пригласительной ссылке после создания твоего аккаунта. Нельзя пригласить игроков, у которых уже есть аккаунт, а также игроков, проживающих в странах с ограничениями, указанных в наших Условиях.\n\n3. Награда. Когда друг достигает уровня Silver в VIP-клубе ({xp} XP), ты и твой друг получаете по {n} фриспинов стоимостью {v} за спин. Как начисляются XP и какие игры учитываются, описано на странице VIP-клуба: {url}\n\n4. Выигрыши без вейджера. На выигрыши с этих фриспинов не распространяются требования по отыгрышу.\n\n5. Использование фриспинов. Фриспины начисляются на твой аккаунт для игры, указанной в награде, и должны быть использованы до истечения срока действия.\n\n6. Честная игра. Один аккаунт на человека. Дублирующие или связанные аккаунты, приглашение самого себя и любое другое злоупотребление программой запрещены. В таких случаях {b} может удержать или аннулировать награды и закрыть соответствующие аккаунты.\n\n7. Общие положения. {b} может изменить или прекратить программу в любое время. Действуют наши общие Условия.",
      refTermsH: "Пригласи друга: условия",
      rfFr: "Твои друзья", rfEmpty: "Ты ещё не пригласил друзей", rfEmptyS: "Поделись ссылкой. Здесь будет виден прогресс каждого друга до Silver.", rfJoined: "С нами с {d}", rfLink: "Твоя ссылка-приглашение",
      rfXp: "Друг набирает {xp} XP", rfInvUp: "Пригласи до {max} друзей", rfMore: "Можно пригласить ещё {n} друзей.",
      tabm_claim: "Забрать", tabm_offers: "Предложения", tabm_vip: "VIP-клуб",
      rakebackP: "Ежедневный рейкбек", freebetP: "Фрибет по понедельникам", reloadP: "Релоад по четвергам", raffle: "Еженедельный розыгрыш", tickets: "билетов",
      streak: "Недельная серия", daysLeft: "дн. до колеса", unlocked: "Колесо открыто",
      vip: "Уровень VIP", toNext: "до {x}", maxLvl: "Максимальный уровень",
      login: "Войдите, чтобы увидеть награды", loginTxt: "Здесь появятся ваши фриспины, фрибеты, бонусы и кэшбэк.", loginBtn: "Войти",
      loadErr: "Не удалось загрузить награды.", retry: "Повторить", actErr: "Что-то пошло не так. Попробуйте ещё раз.", gone: "Это предложение больше недоступно.",
      all: "Все", completed: "Завершено", cancelled: "Отменено", lost: "Проиграно", running: "Активно",
      refTitle: "Пригласи друга", refSub: "Поделись ссылкой. Когда друзья зарегистрируются и выполнят условия, ты получишь награду.",
      refLeft: "Осталось приглашений: {n}", refFull: "Лимит приглашений исчерпан", refCopy: "Копировать ссылку", refCopied: "Ссылка скопирована", refShare: "Поделиться",
      refFriends: "Друзья", refEarned: "Заработано", refUser: "Игрок", refQualified: "Выполнено", refQualifying: "В процессе",
      refInvitedBy: "Пригласил", refYou: "Твой прогресс", refHow: "Как это работает", refTerms: "Условия использования",
      refS1: "Пригласи друзей", refD1: "Поделись ссылкой с другими",
      refS2: "Друзья регистрируются", refD2: "По твоей реферальной ссылке",
      refS3: "Друзья выполняют условия", refD3: "Делая ставки и выполняя другие указанные действия",
      refS4: "Получай награды!", refD4: "Больше друзей, больше наград",
      tab_claim: "Забрать", tab_active: "Активные", tab_upcoming: "Скоро", tab_refer: "Фриспины за друзей", tab_history: "История",
      vipClub: "VIP-клуб", tierN: "Уровень {n}", noTier: "Пока без уровня",
      mfbTitle: "Фрибет по понедельникам", mfbPaid: "Начисляется каждый понедельник до 13:00 UTC", mfbTier: "Твой уровень на этой неделе", mfbEst: "Ожидаемый фрибет", mfbNone: "Пока без уровня", cbNone: "Пока без кэшбэка",
      mfbBasis: "Оценка основана на твоих рассчитанных спортивных ставках с понедельника 00:00 UTC. Итоговая сумма подтверждается при начислении.", learnMore: "Подробнее",
      preview: "Предпросмотр", sbwTitle: "Приветственное предложение для ставок на спорт", sbwSub: "Фрибет 100% до {v}", sbwBets: "Сделано ставок", sbwDays: "Осталось дней", sbwReward: "Твой фрибет", sbwPaying: "Предложение выполнено! Твой фрибет уже в пути.", geoTag: "Недоступно в вашем регионе", geoBody: "Эта игра недоступна в вашем регионе. Если вы используете VPN, отключите его и попробуйте снова.",
      cat_cashback: "Кэшбэк", cat_freespins: "Фриспины", cat_freebets: "Фрибеты", cat_reload: "Релоад-бонусы", cat_manual: "Ручные бонусы", cat_cash: "Денежные награды",
      received: "Получено: {n}", totalsNote: "Итоги за всё время в EUR по сегодняшнему курсу.", allTime: "За всё время", last30: "Последние 30 дней", stale: "Соединение прервано. Обновите страницу, чтобы увидеть последние награды.", reload: "Обновить", readySub: "Награды, которые вы получили. Заберите их до истечения срока.", offersSub: "Дополнительные предложения, которые можно активировать.", geoSub: "Эти награды недоступны в вашем текущем регионе.", sortBy: "Сортировать", sortExp: "Срок действия", sortNew: "Сначала новые", upSub: "Смотрите, что вы зарабатываете и когда это станет доступно.", calc: "Расчёт", payCd: "Выплата через", autoCredit: "Начисляется автоматически в конце недели.", prizePool: "Призовой фонд",
      showMore: "Показать ещё", today: "Сегодня", tomorrow: "Завтра", done: "Получено! Удачи."
    }
  };

  function lang() { var s = (location.pathname.split("/")[1] || "").toLowerCase(); return TX[s] ? s : "en"; }
  function t(k, p) {
    var s = (TX[lang()] && TX[lang()][k]) || TX.en[k] || k;
    if (p) for (var x in p) s = s.split("{" + x + "}").join(p[x]);
    return s;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function strip(s) { var d; try { d = new DOMParser().parseFromString(String(s || ""), "text/html").body; } catch (e) { return String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); } return ((d && d.textContent) || "").replace(/\s+/g, " ").trim(); }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, " ").trim() : ""; }

  /* ---------- Icons ---------- */
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var IC = {
    casino: svg('<path d="M6.5 4h11L21 9l-9 11L3 9z"/><path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5"/>'),
    live: svg('<circle cx="12" cy="12" r="2.2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>'),
    sports: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.6l4 2.9-1.5 4.7h-5L8 10.5z"/><path d="M12 3v4.6M16 10.5l4.4-1.5M14.5 15.2l2.7 3.8M9.5 15.2l-2.7 3.8M8 10.5 3.6 9"/>'),
    esports: svg('<path d="M7 8h10a4 4 0 0 1 4 4l.6 3.4a2.4 2.4 0 0 1-4.3 1.8L15.8 15H8.2l-1.5 2.2a2.4 2.4 0 0 1-4.3-1.8L3 12a4 4 0 0 1 4-4z"/><path d="M8 10.5v3M6.5 12h3"/><path d="M15.5 11h.01M17.5 13h.01" stroke-width="2.6"/>'),
    vip: svg('<path d="M3 7.5l4.5 4.2L12 5l4.5 6.7L21 7.5 19.3 18H4.7z"/><path d="M5 21h14"/>'),
    promo: svg('<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12"/><path d="M12 8S11 4 8.6 4 6 6.8 8.6 8M12 8s1-4 3.4-4 2.6 2.8 0 4"/>'),
    ticket: svg('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14.5 7.5v1.5M14.5 11.25v1.5M14.5 15v1.5"/>'),
    coin: svg('<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    burger: svg('<path d="M4 7h16M4 12h16M4 17h10"/>'),
    chev: svg('<path d="M7 10l5 5 5-5"/>'),
    chevr: svg('<path d="M10 7l5 5-5 5"/>'),
    dot: svg('<circle cx="12" cy="12" r="3.5"/>'),
    pwa: svg('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M12 9v5M9.5 11.5h5"/>'),
    share: svg('<path d="M12 14V3"/><path d="M8 7l4-4 4 4"/><path d="M7 10H5v11h14V10h-2"/>'),
    s_tg: svg('<path d="M21 4.5 3.5 11.3l5.6 2 2 6.2 3.2-3.9 4.7 3.4z"/><path d="M9.1 13.3 21 4.5"/>'),
    s_wa: svg('<path d="M4 20l1.2-3.9A8.2 8.2 0 1 1 8.1 19z"/><path d="M9.2 8.6c.2 2.6 2.2 4.8 5.2 5.4l1-1.3-1.8-.9-.8.8c-1-.4-1.9-1.3-2.3-2.3l.8-.8-.9-1.8z"/>'),
    s_x: svg('<path d="M5 4.5l14 15M19 4.5l-14 15"/>'),
    copy: svg('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
    plusbox: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'),
    /* casino */
    slots: svg('<circle cx="7.5" cy="17" r="3"/><circle cx="16.5" cy="17.5" r="3"/><path d="M7.5 14c.8-4.5 3.8-8 9-10M16.5 14.5c-.8-3.5-.8-7 0-10.5"/>'),
    originals: svg('<path d="M12 3l2.3 5.7L20 11l-5.7 2.3L12 19l-2.3-5.7L4 11l5.7-2.3z"/>'),
    bonusbuy: svg('<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><path d="M12 11.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/>'),
    table: svg('<rect x="3.5" y="5" width="11" height="15" rx="2"/><path d="M14.5 7.5l4.3 1.2a1.5 1.5 0 0 1 1 1.8L17.2 20"/><path d="M9 10l2 2.5-2 2.5-2-2.5z"/>'),
    newrel: svg('<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="2.5"/>'),
    popular: svg('<path d="M12 21c3.9 0 7-2.9 7-6.8 0-3-1.8-5-3.2-6.9-.9 1.9-2 2.8-3 2.8.2-3-1-5.3-3-7.1.1 3.8-4.8 6-4.8 11.2C5 18.1 8.1 21 12 21z"/>'),
    blackjack: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 7.8c-2 2-3.5 3.1-3.5 4.6a1.8 1.8 0 0 0 3.1 1.2L11 16h2l-.6-2.4a1.8 1.8 0 0 0 3.1-1.2c0-1.5-1.5-2.6-3.5-4.6z"/>'),
    roulette: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>'),
    gameshow: svg('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 3l4 3 4-3"/><path d="M12 9.5l1.1 2.3 2.5.3-1.8 1.8.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.8 2.5-.3z"/>'),
    baccarat: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 7.5l3 4.5-3 4.5-3-4.5z"/>'),
    /* sports */
    lobby: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    mybets: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    livebet: svg('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'),
    upcoming: svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    fav: svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>'),
    basketball: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8"/>'),
    tennis: svg('<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c3.5 3.5 3.5 9.5 0 13M18.5 5.5c-3.5 3.5-3.5 9.5 0 13"/>'),
    cs: svg('<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'),
    lol: svg('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v8"/>'),
    dota: svg('<path d="M14.5 3H21v6.5L10 20.5 3.5 14z"/><path d="M6 11l7 7M3 21l3-3"/>'),
    fifa: svg('<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5a3 3 0 0 0 3 4M16 5h3a3 3 0 0 1-3 4M12 12v4M9 20h6"/><path d="M10 16h4v4h-4z"/>'),
    /* promos */
    p_rakeback: svg('<circle cx="12" cy="12" r="9"/><path d="M9 15l6-6"/><circle cx="9.3" cy="9.3" r="1"/><circle cx="14.7" cy="14.7" r="1"/>'),
    p_freebet: svg('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M12 9.3l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>'),
    p_reload: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/><path d="M12 9v6M9 12h6"/>'),
    p_cashback: svg('<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'),
    p_all: svg('<path d="M5 7h14M5 12h14M5 17h9"/>')
  };

  IC.gift = svg('<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.6-3.2-5.5-3.4-5.5-1 0 1.3 2 1 5.5 1zM12 8c1.6-3.2 5.5-3.4 5.5-1 0 1.3-2 1-5.5 1z"/>');
  IC.chest = svg('<path d="M4 10.5A4.5 4.5 0 0 1 8.5 6h7a4.5 4.5 0 0 1 4.5 4.5V19H4z"/><path d="M4 12.5h6M14 12.5h6"/><rect x="10" y="10.5" width="4" height="5" rx="1"/>');
  IC.spin = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4"/><circle cx="12" cy="12" r="2.5"/>');
  IC.bolt = svg('<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>');
  IC.check = svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
  IC.hist = svg('<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4h4"/><path d="M12 8v4.2l3 1.8"/>');
  IC.info = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>');
  IC.wheel = svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M12 14v7M3 12h7M14 12h7M5.6 5.6l5 5M13.4 13.4l5 5M18.4 5.6l-5 5M10.6 13.4l-5 5"/>');
  IC.fire = svg('<path d="M12 21c3.9 0 7-2.9 7-6.8 0-3-1.8-5-3.2-6.9-.9 1.9-2 2.8-3 2.8.2-3-1-5.3-3-7.1.1 3.8-4.8 6-4.8 11.2C5 18.1 8.1 21 12 21z"/>');
  IC.lock = svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>');
  IC.users = svg('<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 19.5c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><path d="M16 5.5a3.2 3.2 0 0 1 0 6.2M18.2 14.4c1.8.8 3 2.6 3.3 5.1"/>');
  IC.trophy = svg('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5v1a3 3 0 0 0 3 3M16 5h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4v3h-4z"/>');
  IC.cash = svg('<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v5M17.5 9.5v5"/>');
  IC.hand = svg('<path d="M4 13.5l3.5-3 4 1.5h3a1.5 1.5 0 0 1 0 3H11"/><path d="M14.5 15l4.2-2.6a1.6 1.6 0 0 1 2 2.4L15 19.5H8.5L4 17"/><path d="M15.5 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"/>');
  IC.star = svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>');

  /* VIP tiers in order (v2.27, Invite a friend opens from CFG.refer.tier) */
  var TIERS = ["bronze", "silver", "gold", "platinum", "diamond"];
  /* Invite a friend terms pop-up (v2.27, as CR v2.24) */
  var TMCSS = [
    ":host{all:initial;font-family:Inter,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}",
    "*{box-sizing:border-box}",
    ".tm{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,10,16,.72);opacity:0;transition:opacity .18s}",
    ".tm.on{opacity:1}",
    ".tm-c{width:100%;max-width:560px;max-height:min(82vh,680px);display:flex;flex-direction:column;border-radius:16px;background:#0B1926;color:#FFFFFF;border:1px solid #1B2E42;box-shadow:0 24px 60px rgba(0,0,0,.55);transform:translateY(10px);transition:transform .2s;text-align:start}",
    ".tm.on .tm-c{transform:none}",
    ".tm-h{display:flex;align-items:flex-start;gap:12px;padding:18px 16px 12px 22px}",
    ".tm-h h3{flex:1;min-width:0;margin:4px 0 0;font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-weight:700;font-size:20px;line-height:1.2;letter-spacing:-.3px;text-transform:none;color:#FFFFFF}",
    ".tm-x{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;border:0;margin:0;padding:0;cursor:pointer;background:#15283B;color:#FFFFFF}",
    ".tm-x:hover{background:#1B2E42}",
    ".tm-x:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(31,228,141,.35)}",
    ".tm-x svg{width:18px;height:18px}",
    ".tm-b{overflow:auto;overscroll-behavior:contain;padding:0 22px 22px;font-size:14px;font-weight:500;line-height:1.55;color:#9FB1C3}",
    ".tm-b p{margin:0 0 10px}",
    ".tm-b p:last-child{margin:0}",
    ".tm-b b{color:#FFFFFF}",
    ".tm-b a{color:#1FE48D;font-weight:700;text-decoration:none;overflow-wrap:anywhere}",
    ".tm-b a:hover{color:#7BF2BD}",
    "@media (max-width:560px){.tm{align-items:flex-end;padding:0}.tm-c{max-width:none;max-height:86vh;border-radius:16px 16px 0 0;transform:translateY(24px)}.tm-b{padding-bottom:calc(22px + env(safe-area-inset-bottom,0px))}}",
    /* v2.43: the bonus terms pop-up */
    ".tm-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}",
    ".tm-t h3{margin:0}",
    ".tm-k{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#1FE48D}",
    ".tm-v{align-self:flex-start;margin-top:4px;padding:3px 8px;border-radius:6px;background:#15283B;font-size:12px;font-weight:700;color:#FFFFFF}",
    ".tm-b .tm-lead{color:#FFFFFF}",
    ".tm-b ul,.tm-b ol{margin:0 0 10px;padding-inline-start:20px}",
    ".tm-b li{margin:0 0 6px;padding-inline-start:2px}",
    ".tm-b li::marker{color:#1FE48D}",
    ".tm-b h4{margin:14px 0 6px;font-size:14px;font-weight:700;color:#FFFFFF}",
    ".tm-b h4:first-child{margin-top:0}",
    "/* v2.46: general terms and included games in the bonus terms pop-up */",
    ".tg{margin:16px 0 0;padding-top:14px;border-top:1px solid #1B2E42}",
    ".tm-b>.tg:first-child{margin-top:0;padding-top:0;border-top:0}",
    ".tm-b h4.tg-h{margin:0 0 6px}",
    ".tg-r{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:7px 0;border-bottom:1px solid rgba(27,46,66,.6);font-size:13px;line-height:1.4}",
    ".tg-r:last-child{border-bottom:0}",
    ".tg-r>span{flex:none;color:#9FB1C3}",
    ".tg-r>b{min-width:0;text-align:end;color:#FFFFFF;font-weight:700}",
    ".tg-r>b small{display:block;margin-top:2px;font-size:12px;font-weight:500;color:#9FB1C3}",
    ".tg-c{display:flex;gap:12px;padding:10px 0}",
    ".tg-c+.tg-c{border-top:1px solid #1B2E42}",
    ".tg-i{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:#15283B;color:#1FE48D}",
    ".tg-i svg{width:18px;height:18px}",
    ".tg-cb{flex:1;min-width:0}",
    ".tm-b h5.tg-t{margin:7px 0 2px;font-size:14px;font-weight:700;line-height:1.3;color:#FFFFFF}",
    ".tg-gm{margin-top:6px;font-size:12.5px;line-height:1.5;color:#9FB1C3}",
    ".tg-gm .tg-n{color:#FFFFFF;font-weight:700}",
    ".tg-gm .tg-l{display:none;margin-top:6px;max-height:220px;overflow:auto;overscroll-behavior:contain;padding:8px 10px;border-radius:8px;background:#0E2131}",
    ".tg-gm.open .tg-l{display:block}",
    ".tg-gm.open .tg-p{display:none}",
    ".tg-all{border:0;background:none;padding:0;margin-inline-start:6px;color:#1FE48D;font:inherit;font-weight:700;cursor:pointer}",
    ".tg-all:hover{color:#7BF2BD}",
    ".tm-b i{font-style:italic}",
    ".tm-f{padding:14px 22px 18px;border-top:1px solid #1B2E42}",
    ".tm-d{display:block;width:100%;height:44px;border:0;border-radius:10px;margin:0;cursor:pointer;background:#1FE48D;color:#052012;font:700 15px/1 Inter,'Helvetica Neue',Arial,sans-serif}",
    ".tm-d:hover{background:#7BF2BD}",
    ".tm-d:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(31,228,141,.35)}",
    "@media (max-width:560px){.tm-f{padding-bottom:calc(18px + env(safe-area-inset-bottom))}}",
    "@media (prefers-reduced-motion:reduce){.tm,.tm-c{transition:none}}",
  ].join("");

  /* ---------- Styles ---------- */
  var CSS = [
    ":host{--acc:#1FE48D;--acc-d:#1CD17C;--acc2:#7BF2BD;--on-acc:#052012;--blue:#0D9EF0;--blue2:#00D1FF;--ink:#FFFFFF;--navy:#0E2B45;--slate:#7E92A6;--slate-d:#9FB1C3;--card:#0B1926;--raise:#102434;--tile:#15283B;--line:#1B2E42;--ok:#1FE48D;--bad:#FF5C61;color-scheme:dark;",
    "--head:'Aeonik-Black','Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;--menu:'Aeonik-Regular','Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;",
    "display:block;width:100%;container-type:inline-size;font-family:Inter,'Helvetica Neue',Arial,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;text-align:start}",
    "*{box-sizing:border-box}",
    "button{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer;text-align:inherit}",
    "button:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(31,228,141,.35)!important}",
    "button[disabled]{cursor:default}",
    "svg{display:block;width:18px;height:18px;flex:none}",
    "[hidden]{display:none!important}",
    "h2,h3,h4,p{margin:0}",

    ".rc{max-width:1180px;margin:0 auto;padding:8px 0 32px;display:flex;flex-direction:column;gap:16px}",

    /* hero */
    ".hero{position:relative;overflow:hidden;display:grid;grid-template-columns:1fr minmax(260px,340px);gap:24px;align-items:center;padding:26px 28px;border-radius:14px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.08)}",
    ".hero-t{position:relative;display:flex;align-items:center;gap:14px}",
    ".hero-i{flex:none;width:52px;height:52px;border-radius:12px;display:grid;place-items:center;background:var(--acc);color:var(--on-acc);box-shadow:0 6px 16px rgba(31,228,141,.35)}",
    ".hero-i svg{width:28px;height:28px}",
    ".hero h2{font-family:var(--head);font-weight:400;font-size:40px;line-height:1;letter-spacing:.4px;text-transform:uppercase;color:var(--ink)}",
    ".hero p{margin-top:10px;font-size:15px;font-weight:500;line-height:1.45;color:var(--slate-d);max-width:520px}",
    ".vip{position:relative;padding:14px 16px;border-radius:10px;background:var(--tile);border:1px solid var(--line)}",
    ".vip-h{display:flex;align-items:center;gap:8px;font-family:var(--menu);font-size:11.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--slate-d)}",
    ".vip-h svg{width:15px;height:15px;color:var(--acc)}",
    ".vip-h b{margin-inline-start:auto;font-family:var(--head);font-weight:400;font-size:20px;letter-spacing:.4px;color:var(--ink)}",
    ".vip-f{display:flex;justify-content:space-between;gap:8px;margin-top:7px;font-size:12px;font-weight:600;color:var(--slate)}",
    ".vip-f b{color:var(--ink);font-weight:800}",
    ".bar{height:6px;margin-top:10px;border-radius:6px;background:var(--line);overflow:hidden}",
    ".bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--acc),var(--acc2));transition:width .6s cubic-bezier(.2,.8,.2,1)}",

    /* stat tiles */
    ".stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}",
    ".stat{position:relative;display:flex;align-items:center;gap:12px;min-width:0;padding:14px 16px;border-radius:12px;background:var(--raise);border:1px solid var(--line);box-shadow:1px 2px 10px rgba(0,0,0,.06);transition:border-color .15s,transform .15s,box-shadow .15s}",
    ".stat:hover{border-color:rgba(255,255,255,.16);box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".stat:active{transform:scale(.985)}",
    ".stat .si{flex:none;width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--tile);color:var(--acc);box-shadow:0 0 0 1px var(--line)}",
    ".stat .si svg{width:20px;height:20px}",
    ".stat .sv{display:block;font-family:var(--head);font-weight:400;font-size:26px;line-height:1;letter-spacing:.4px;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".stat .sl{display:block;margin-top:5px;font-family:var(--menu);font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--slate-d);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".stat.hot{background:linear-gradient(135deg,var(--acc),#17B872);border-color:var(--acc);box-shadow:0 8px 20px rgba(31,228,141,.3)}",
    ".stat.hot .sv,.stat.hot .sl{color:var(--on-acc)}",
    ".stat.hot .si{background:rgba(5,32,18,.14);color:var(--on-acc);box-shadow:none}",

    /* layout */
    ".grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start}",
    ".col{display:flex;flex-direction:column;gap:16px;min-width:0}",
    ".sec{border-radius:14px;background:var(--card);border:1px solid var(--line);padding:16px;box-shadow:1px 1px 4px rgba(0,0,0,.04)}",
    ".sec-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}",
    ".sec-h h3{font-family:var(--menu);font-size:15px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--ink)}",
    ".sec-h .cnt{display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 7px;border-radius:12px;background:var(--acc);color:var(--on-acc);font-size:12px;font-weight:800}",
    ".sec-h .cnt.z{background:var(--raise);color:var(--slate);box-shadow:0 0 0 1px var(--line)}",
    ".sec-h .hi{flex:none;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:var(--raise);color:var(--acc);box-shadow:0 0 0 1px var(--line)}",
    ".sec-h .hi svg{width:17px;height:17px}",
    ".sec-h .tog{margin-inline-start:auto;display:grid;place-items:center;width:32px;height:32px;border-radius:8px;color:var(--slate)}",
    ".sec-h .tog:hover{color:var(--acc);background:var(--raise)}",
    ".sec-h .tog svg{transition:transform .25s}",
    ".sec.closed .tog svg{transform:rotate(-90deg)}",
    ".sec.closed .sec-b{display:none}",
    ".sec.closed .sec-h{margin-bottom:0}",

    /* reward cards */
    ".cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}",
    ".rc-card{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:12px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.07);border:1px solid var(--line);transition:border-color .15s,box-shadow .15s}",
    
    ".rc-top{display:flex;gap:12px;min-width:0}",
    ".thumb{position:relative;flex:none;width:68px;height:68px;border-radius:10px;overflow:hidden;background:var(--tile);display:grid;place-items:center;color:var(--acc);box-shadow:0 0 0 1px var(--line)}",
    ".thumb img{width:100%;height:100%;object-fit:cover;display:block}",
    ".thumb>img+svg{display:none}",
    ".thumb svg{width:28px;height:28px}",
    ".rc-m{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}",
    ".tag{align-self:flex-start;display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:6px;background:rgba(31,228,141,.1);color:var(--acc-d);font-family:var(--menu);font-size:10.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase}",
    ".tag svg{width:12px;height:12px}",
    ".tag.ok{background:rgba(22,163,106,.12);color:var(--ok)}",
    ".rc-n{font-size:15px;font-weight:800;line-height:1.25;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".rc-v{font-size:13px;font-weight:600;color:var(--slate-d)}",
    ".rc-v b{font-family:var(--head);font-weight:400;font-size:17px;letter-spacing:.3px;color:var(--ink)}",
    ".rc-f{display:flex;align-items:center;gap:10px}",
    ".chip{flex:none;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 9px;border-radius:7px;background:var(--tile);border:1px solid var(--line);font-size:12px;font-weight:700;color:var(--slate-d);font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".chip svg{width:13px;height:13px;color:var(--slate)}",
    ".chip.soon{background:rgba(255,92,97,.08);border-color:rgba(255,92,97,.35);color:var(--bad)}",
    ".chip.soon svg{color:var(--bad)}",
    ".btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 18px;border-radius:6px;background:var(--acc);color:var(--on-acc);font-size:14px;font-weight:700;letter-spacing:.14px;white-space:nowrap;transition:background .15s,transform .15s,box-shadow .15s}",
    ".btn:hover{background:var(--acc-d);box-shadow:0 6px 16px rgba(31,228,141,.3)}",
    ".btn:active{transform:scale(.98)}",
    ".btn svg{width:16px;height:16px}",
    ".btn.grow{flex:1}",
    ".btn.ol{background:transparent;color:var(--acc);border:1px solid var(--acc)}",
    ".btn.ol:hover{background:rgba(31,228,141,.08);box-shadow:none}",
    ".btn.gh{background:transparent;color:var(--slate-d);border:1px solid var(--line)}",
    ".btn.gh:hover{background:var(--tile);box-shadow:none}",
    ".btn.dg{background:var(--bad)}",
    ".btn.dg:hover{background:#E6474C;box-shadow:0 6px 16px rgba(224,72,75,.3)}",
    ".btn.sm{height:34px;padding:0 12px;font-size:13px}",
    ".btn.busy{pointer-events:none;opacity:.75}",
    ".btn.busy::after{content:'';width:14px;height:14px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:spin .7s linear infinite}",
    ".rc-card.just{animation:pop .5s cubic-bezier(.2,.9,.25,1.2)}",
    ".err{font-size:12.5px;font-weight:600;color:var(--bad)}.err-why{display:block;margin-top:2px;font-size:11px;opacity:.75;font-weight:500;word-break:break-word}",

    /* bonus cards */
    ".bn{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:12px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.07)}",
    ".bn+.bn{margin-top:12px}",
    ".pg{display:flex;flex-direction:column;gap:7px}",
    ".pg-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:12.5px;font-weight:600;color:var(--slate)}",
    ".pg-h b{font-family:var(--head);font-weight:400;font-size:22px;letter-spacing:.4px;color:var(--ink)}",
    ".pg-h span b{font-family:inherit;font-size:inherit;font-weight:800;letter-spacing:0}",
    ".pg .bar{height:8px;margin:0}",
    ".terms{padding:12px;border-radius:8px;background:var(--tile);font-size:13px;line-height:1.5;color:var(--slate-d)}",
    ".acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px}",
    ".acts .sp{flex:1}",
    ".lnk{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:700;color:var(--acc)}",
    ".lnk svg{width:15px;height:15px}",
    ".lnk:hover{color:var(--acc-d)}",
    ".conf{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border-radius:8px;background:rgba(255,92,97,.07);border:1px solid rgba(224,72,75,.25)}",
    ".conf span{flex:1 1 180px;font-size:13px;font-weight:700;color:var(--ink)}",
    ".next{position:relative;overflow:hidden;background:linear-gradient(135deg,var(--navy),#163A5C);color:#fff}",
    ".next .tag{background:rgba(255,255,255,.14);color:#fff}",
    ".next .rc-n{color:#fff}",
    ".next .rc-v{color:rgba(255,255,255,.75)}",
    ".next .thumb{background:rgba(255,255,255,.1);box-shadow:none}",

    /* empty */
    ".empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:26px 16px;border-radius:12px;background:var(--raise);border:1px dashed var(--line)}",
    ".empty .ei{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:var(--tile);color:var(--acc);margin-bottom:4px}",
    ".empty .ei svg{width:24px;height:24px}",
    ".empty h4{font-family:var(--menu);font-size:14px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--ink)}",
    ".empty p{max-width:360px;font-size:13px;font-weight:500;line-height:1.45;color:var(--slate)}",
    ".empty .btn{margin-top:6px}",

    /* coming up */
    ".cb{position:relative;overflow:hidden;padding:14px;border-radius:12px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.08)}",
    ".cb-h{position:relative;display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:800;letter-spacing:.88px;text-transform:uppercase;color:var(--ink)}",
    ".pulse{width:8px;height:8px;border-radius:50%;background:var(--acc);animation:pulse 2s infinite}",
    ".tm{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0 10px}",
    ".tc{padding:8px 0 6px;border-radius:7px;background:var(--tile);border:1px solid var(--line);text-align:center}",
    ".tc b{display:block;font-family:var(--head);font-weight:400;font-size:26px;line-height:1;color:var(--ink);letter-spacing:.3px;font-variant-numeric:tabular-nums}",
    ".tc span{display:block;margin-top:4px;font-size:9px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--slate)}",
    ".cb-s{display:flex;align-items:center;gap:7px;margin-top:10px;font-size:12.5px;font-weight:600;color:var(--slate)}",
    ".cb-s svg{width:15px;height:15px;color:var(--acc)}",
    ".cb-s b{margin-inline-start:auto;font-family:var(--head);font-weight:400;font-size:17px;letter-spacing:.3px;color:var(--ink)}",
    ".cb .btn{width:100%;margin-top:12px}",
    ".rows{display:flex;flex-direction:column;gap:6px;margin-top:12px}",
    ".row{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 10px;border-radius:10px;background:var(--raise);border:1px solid var(--line);box-shadow:1px 1px 4px rgba(0,0,0,.04);transition:border-color .15s}",
    ".row:hover{border-color:rgba(255,255,255,.16);box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".row .ri{flex:none;width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:var(--tile);color:var(--acc);box-shadow:0 0 0 1px var(--line)}",
    ".row .ri svg{width:17px;height:17px}",
    ".row .rt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}",
    ".row .rn{font-family:var(--menu);font-size:12.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".row .rs{font-size:12px;font-weight:600;color:var(--slate);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".row .prz{font-family:var(--head);font-weight:400;font-size:18px;letter-spacing:.3px;color:var(--ink)}",
    ".row .chip{height:26px}",
    ".row .chip.next{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}",
    ".row .chip.next svg{color:var(--on-acc)}",
    ".stk{display:block;width:100%;margin-top:6px;padding:11px 12px;border-radius:10px;background:var(--raise);border:1px solid var(--line);box-shadow:1px 1px 4px rgba(0,0,0,.04);text-align:start}",
    ".stk-h{display:flex;align-items:center;gap:7px;font-family:var(--menu);font-size:12.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--ink)}",
    ".stk-h svg{width:16px;height:16px;color:var(--acc)}",
    ".stk-h b{margin-inline-start:auto;font-family:var(--head);font-weight:400;font-size:18px;letter-spacing:.4px}",
    ".segs{display:flex;align-items:center;gap:4px;margin:9px 0 8px}",
    ".seg{flex:1;height:8px;border-radius:4px;background:var(--line)}",
    ".seg.on{background:linear-gradient(90deg,var(--acc),var(--acc2))}",
    ".seg.now{background:repeating-linear-gradient(135deg,rgba(31,228,141,.35) 0 4px,rgba(31,228,141,.15) 4px 8px)}",
    ".whl{flex:none;width:26px;height:26px;margin-inline-start:2px;border-radius:50%;display:grid;place-items:center;background:var(--tile);color:var(--slate);box-shadow:0 0 0 1px var(--line)}",
    ".whl svg{width:17px;height:17px}",
    ".stk.done .whl{background:var(--acc);color:var(--on-acc);animation:spin 4s linear infinite}",
    ".stk-f{font-size:12px;font-weight:600;color:var(--slate)}",

    /* history */
    ".pills{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}",
    ".pill{height:32px;padding:0 13px;border-radius:16px;background:var(--raise);border:1px solid var(--line);font-family:var(--menu);font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--slate-d);transition:background .15s,color .15s,border-color .15s}",
    ".pill:hover{border-color:rgba(255,255,255,.2);color:var(--ink)}",
    ".pill.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}",
    ".hl{display:flex;flex-direction:column;border-radius:12px;background:var(--raise);overflow:hidden;box-shadow:1px 1px 4px rgba(0,0,0,.04)}",
    ".hr{display:grid;grid-template-columns:32px minmax(0,1fr) auto auto;align-items:center;gap:12px;padding:10px 14px;border-top:1px solid var(--tile)}",
    ".hr:first-child{border-top:0}",
    ".hr .ri{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:var(--tile);color:var(--slate-d)}",
    ".hr .ri svg{width:16px;height:16px}",
    ".hr .hn{min-width:0;font-size:13.5px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".hr .hd{display:block;margin-top:2px;font-size:12px;font-weight:600;color:var(--slate)}",
    ".hr .hv{font-size:13px;font-weight:800;color:var(--ink);white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".st{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:6px;font-size:11px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;white-space:nowrap;background:var(--tile);color:var(--slate)}",
    ".st.ok{background:rgba(22,163,106,.12);color:var(--ok)}",
    ".st.run{background:rgba(31,228,141,.12);color:var(--acc-d)}",
    ".st.bad{background:rgba(255,92,97,.1);color:var(--bad)}",
    ".more{display:flex;justify-content:center;margin-top:10px}",

    /* states */
    ".skel{border-radius:12px;background:linear-gradient(90deg,#102434 0,#17304A 40%,#102434 80%);background-size:200% 100%;animation:sh 1.2s infinite linear}",
    ".gate{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:34px 20px;border-radius:14px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.06)}",
    ".gate .ei{width:56px;height:56px;border-radius:14px;display:grid;place-items:center;background:var(--acc);color:var(--on-acc);box-shadow:0 6px 16px rgba(31,228,141,.35)}",
    ".gate .ei svg{width:28px;height:28px}",
    ".gate h4{font-family:var(--head);font-weight:400;font-size:24px;letter-spacing:.3px;text-transform:uppercase}",
    ".gate p{max-width:420px;font-size:14px;font-weight:500;line-height:1.45;color:var(--slate-d)}",
    ".toast{position:fixed;left:50%;bottom:24px;z-index:2147483000;display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:10px;background:#15283B;border:1px solid var(--line);color:#fff;font-size:14px;font-weight:700;box-shadow:0 14px 34px rgba(0,0,0,.45);transform:translate(-50%,20px);opacity:0;pointer-events:none;transition:opacity .2s,transform .25s}",
    ".toast.on{opacity:1;transform:translate(-50%,0)}",
    ".toast svg{width:18px;height:18px;color:var(--acc2)}",
    ".toast.bad svg{color:#FF8A8C}",

    /* refer a friend */
    ".ref{position:relative;overflow:hidden;padding:14px;border-radius:12px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.08)}",
    ".ref-h{display:flex;align-items:flex-start;gap:10px}",
    ".ref-h .ri{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--acc);color:var(--on-acc)}",
    ".ref-h .ri svg{width:19px;height:19px}",
    ".ref-h h4{font-family:var(--menu);font-size:13px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--ink)}",
    ".ref-h p{margin:0;align-self:center;font-size:12.5px;font-weight:500;line-height:1.4;color:var(--slate)}",
    ".slots{display:flex;align-items:center;gap:5px;margin:12px 0 10px}",
    ".slot{flex:1;height:6px;border-radius:3px;background:var(--line)}",
    ".slot.on{background:linear-gradient(90deg,var(--acc),var(--acc2))}",
    ".slot.half{background:repeating-linear-gradient(135deg,rgba(31,228,141,.45) 0 4px,rgba(31,228,141,.18) 4px 8px)}",
    ".slots b{flex:none;margin-inline-start:4px;font-size:11.5px;font-weight:700;color:var(--slate);white-space:nowrap}",
    ".link{display:flex;align-items:center;gap:6px;padding:4px 4px 4px 11px;border-radius:8px;background:var(--tile);border:1px solid var(--line)}",
    ".link code{flex:1;min-width:0;display:flex;align-items:baseline;font:600 12.5px/1.2 Inter,'Helvetica Neue',Arial,sans-serif;color:var(--slate);white-space:nowrap;direction:ltr}",
    ".link code span{min-width:0;overflow:hidden;text-overflow:ellipsis}",
    ".link code b{flex:none;font-weight:800;color:var(--ink)}",
    ".link .btn{height:32px;padding:0 12px;font-size:13px}",
    ".link .ib{flex:none;width:32px;height:32px;border-radius:6px;display:grid;place-items:center;color:var(--slate-d);border:1px solid var(--line)}",
    ".link .ib:hover{color:var(--ink);border-color:rgba(255,255,255,.2)}",
    ".link .ib svg{width:16px;height:16px}",
    ".ref-limit{padding:10px 12px;border-radius:8px;background:var(--tile);font-size:12.5px;font-weight:700;color:var(--slate-d);text-align:center}",
    ".rstats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}",
    ".rstat{padding:8px 6px;border-radius:8px;background:var(--tile);text-align:center}",
    ".rstat b{display:block;font-family:var(--head);font-weight:400;font-size:18px;line-height:1.1;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".rstat span{display:block;margin-top:3px;font-size:9.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--slate)}",
    ".fr{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}",
    ".fr li{display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:9px;padding:7px 9px;border-radius:8px;background:var(--tile)}",
    ".fr .av{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--line);color:var(--slate-d);font-size:11px;font-weight:800;text-transform:uppercase}",
    ".fr .av.ok{background:var(--acc);color:var(--on-acc)}",
    ".fr .fn{min-width:0;font-size:12.5px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".fr .fd{display:block;margin-top:1px;font-size:11px;font-weight:600;color:var(--slate)}",
    ".fr .fp{display:flex;flex-direction:column;align-items:flex-end;gap:4px;min-width:74px}",
    ".fr .fp em{font-style:normal;font-size:11px;font-weight:800;color:var(--slate-d);white-space:nowrap}",
    ".fr .fp em.ok{color:var(--ok)}",
    ".fr .fp i{display:block;width:74px;height:4px;border-radius:2px;background:var(--line);overflow:hidden}",
    ".fr .fp i u{display:block;height:100%;background:linear-gradient(90deg,var(--acc),var(--acc2));text-decoration:none}",
    ".how{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}",
    ".how-t{display:flex;align-items:center;justify-content:space-between;width:100%;font-size:12px;font-weight:700;color:var(--slate-d)}",
    ".how-t svg{width:15px;height:15px;transition:transform .2s}",
    ".how.open .how-t svg{transform:rotate(180deg)}",
    ".how ol{list-style:none;margin:8px 0 0;padding:0;display:none;flex-direction:column;gap:8px}",
    ".how.open ol{display:flex}",
    ".how li{display:flex;gap:9px;font-size:12px;line-height:1.35;color:var(--slate)}",
    ".how li b{display:block;color:var(--ink);font-weight:700}",
    ".how li i{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:var(--tile);color:var(--acc);font-style:normal;font-size:11px;font-weight:800}",
    /* v2.27 Invite a friend */
    ".ref{padding:0;overflow:visible;background:none;box-shadow:none;border-radius:0;display:flex;flex-direction:column;gap:12px}",
    ".rh{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;padding:20px;border-radius:14px;border:1px solid var(--line);background:linear-gradient(135deg,#0B1926 0%,#0E2B45 55%,#0F6B49 100%);color:#FFFFFF}",
    ".rh:after{content:'';position:absolute;top:-60px;right:-50px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,rgba(31,228,141,.32),rgba(31,228,141,0) 70%);pointer-events:none}",
    ".rh-m{position:relative;z-index:1;flex:1;min-width:0}",
    ".rh small{display:block;font-size:11px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:var(--acc2)}",
    ".rh h3{margin:4px 0 6px;font-family:var(--head);font-size:32px;font-weight:800;line-height:1.05;letter-spacing:-.8px;color:#FFFFFF}",
    ".rh p{margin:0;font-size:13px;font-weight:500;line-height:1.4;color:rgba(255,255,255,.84)}",
    ".rh-c{list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0;padding:0}",
    ".rh-c li{padding:4px 10px;border-radius:999px;background:rgba(31,228,141,.16);font-size:11.5px;font-weight:700;color:var(--acc2);white-space:nowrap}",
    "@container (max-width:440px){.rh{padding:16px}.rh h3{font-size:27px}}",
    ".rbox,.rk{padding:14px;border-radius:12px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.08)}",
    ".rbox .slots{margin-top:0}",
    ".rsh{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}",
    ".rsh a{display:flex;align-items:center;justify-content:center;gap:6px;height:34px;border-radius:8px;border:1px solid var(--line);background:var(--card);font-size:12.5px;font-weight:700;color:var(--ink);text-decoration:none}",
    ".rsh a:hover{border-color:var(--acc);color:var(--acc)}.rsh svg{width:16px;height:16px;flex:none}",
    ".rk{display:grid;grid-template-columns:40px minmax(0,1fr);align-items:center;gap:12px}",
    ".rk-i{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--tile);color:var(--slate-d)}.rk-i svg{width:20px;height:20px}",
    ".rk-t b{display:block;font-size:15px;font-weight:800;color:var(--ink)}.rk-t span{display:block;margin-top:2px;font-size:12.5px;font-weight:500;line-height:1.4;color:var(--slate)}",
    ".rk-p{grid-column:1/-1}.rk-p .bar{margin-top:0}.rk-p span{display:block;margin-top:6px;font-size:12px;font-weight:600;color:var(--slate)}.rk-p b{color:var(--ink)}",
    ".rk .btn{grid-column:1/-1;justify-self:start}",
    ".rme{margin-top:0}",
    ".rh4{margin:4px 0 0;font-size:14px;font-weight:800;color:var(--ink)}",
    ".rs{list-style:none;margin:0;padding:0;display:grid;gap:8px}",
    ".rs li{display:flex;align-items:center;gap:12px;padding:12px;border-radius:12px;background:var(--raise)}",
    ".rs-i{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(31,228,141,.14);color:var(--acc);font-size:16px;font-weight:800;font-variant-numeric:tabular-nums}",
    ".rs-t{font-size:12.5px;line-height:1.4;color:var(--slate)}.rs-t b{display:block;font-size:13.5px;font-weight:800;color:var(--ink)}",
    "@container (min-width:640px){.rs{grid-template-columns:repeat(3,1fr)}.rs li{flex-direction:column;align-items:flex-start;gap:10px;padding:14px}}",
    ".rt{align-self:flex-start}",
    /* page dots under the tabs */
    ".tabw{position:relative}",
    ".tabw::before,.tabw::after{display:none!important}",
    ".tabw.tdon .tabs{padding-bottom:15px}",
    ".tdots{position:absolute;left:0;right:0;bottom:6px;display:none;justify-content:center;gap:5px;pointer-events:none}",
    ".tabw.tdon .tdots{display:flex}",
    ".tdots i{width:5px;height:5px;border-radius:50%;background:var(--tile);transition:width .15s,background .15s}",
    ".tdots i.on{width:14px;border-radius:3px;background:var(--acc)}",
    /* v2.28 Friend Spins layout */
    ".panel .ref{border:0;border-radius:0}",
    ".rh{min-height:200px;padding:24px 22px;border-radius:14px;border:1px solid var(--line);background:linear-gradient(315deg,#0E2236 0%,#0A1A29 60%,#081523 100%);color:var(--ink)}",
    ".rh:after{content:'';position:absolute;top:auto;right:6%;bottom:-40%;left:auto;width:320px;height:320px;border-radius:50%;background:radial-gradient(circle,rgba(0,209,255,.16),rgba(0,209,255,0) 65%);pointer-events:none}",
    ".rh-m{max-width:60%}",
    ".rh small{font-family:var(--menu);font-size:12px;font-weight:500;letter-spacing:.96px;text-transform:uppercase;color:#9FB1C3}",
    ".rh h3{margin:8px 0 8px;font-family:var(--head);font-size:40px;font-weight:900;line-height:1;letter-spacing:-1.2px;background:linear-gradient(180deg,#00D1FF 0%,#0D9EF0 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#0D9EF0}",
    ".rh p{font-size:13.5px;font-weight:500;color:#9FB1C3}",
    ".rh-c li{background:rgba(31,228,141,.16);color:var(--acc2)}",
    ".rh-art{position:absolute;top:0;right:0;bottom:0;width:42%;pointer-events:none}",
    ".rh-art i{display:none}",
    ".rh-art img{position:absolute;top:50%;width:92px;height:92px;filter:drop-shadow(0 12px 22px rgba(0,0,0,.5))}",
    ".rh-art .m1{right:30%;transform:translateY(-58%) rotate(-10deg)}.rh-art .m2{right:10%;transform:translateY(-38%) rotate(8deg)}",
    ".rh-art .pa{position:absolute;top:50%;right:9%;width:118px;transform:translateY(-50%) rotate(6deg);border-radius:14px;overflow:hidden;border:0;box-shadow:0 18px 40px rgba(0,0,0,.5),0 0 34px rgba(0,209,255,.42),0 0 80px rgba(13,158,240,.28);animation:rfFloat 5s ease-in-out infinite}",
    ".rh-art .pa img{position:static;display:block;width:100%;height:auto;filter:none;transform:none}",
    ".rh-art .pa:after{content:'';position:absolute;top:-20%;bottom:-20%;left:-60%;width:40%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.28),rgba(255,255,255,0));transform:skewX(-12deg);animation:rfShine 4.5s ease-in-out infinite}",
    "@keyframes rfFloat{0%,100%{transform:translateY(-50%) rotate(6deg)}50%{transform:translateY(-56%) rotate(4deg)}}",
    "@keyframes rfShine{0%,55%{left:-60%}100%{left:130%}}",
    "@media (prefers-reduced-motion:reduce){.rh-art .pa,.rh-art .pa:after{animation:none}}",
    "@container (min-width:640px){.rh{min-height:250px;padding:30px 32px}.rh h3{font-size:64px;letter-spacing:-1.9px}.rh p{font-size:14.5px}.rh-art img{width:128px;height:128px}.rh-art .pa{width:148px;right:12%}}",
    ".ri{padding:16px;border-radius:12px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.08);display:flex;flex-direction:column;gap:10px}",
    ".ri-t{display:flex;align-items:baseline;justify-content:space-between;gap:10px}",
    ".ri-h{font-size:12px;font-weight:900;letter-spacing:2.4px;text-transform:uppercase;color:var(--ink)}",
    ".ri-l{font-size:12px;font-weight:700;color:var(--slate);white-space:nowrap}",
    ".ri .link{padding:6px 6px 6px 16px;border-radius:10px;border:1px solid rgba(31,228,141,.22);background:rgba(31,228,141,.04)}",
    ".ri .link code{font-size:15px}.ri .link code b{font-size:16px;letter-spacing:.5px}",
    ".ri .link .btn{height:44px;padding:0 20px;font-size:14.5px}",
    ".ri .rsh{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:0}",
    ".ri .rsh a,.ri .rsh button{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 12px;border-radius:8px;border:1px solid var(--line);background:var(--card);font:700 13px/1 Inter,'Helvetica Neue',Arial,sans-serif;color:var(--ink);text-decoration:none;cursor:pointer}",
    ".ri .rsh a:hover,.ri .rsh button:hover{border-color:var(--acc);color:var(--acc)}.ri .rsh svg{width:17px;height:17px;flex:none}",
    "@container (min-width:640px){.ri{padding:20px 22px}.ri .rsh{grid-template-columns:repeat(4,1fr)}}",
    ".rk{background:var(--raise)}",
    "@container (min-width:640px){.rk{grid-template-columns:40px minmax(0,1fr) 260px auto;gap:18px;padding:16px 20px}.rk-p{grid-column:auto}.rk .btn{grid-column:auto;justify-self:end}}",
    ".rf{padding:14px;border-radius:12px;background:var(--raise);box-shadow:1px 2px 10px rgba(0,0,0,.08)}",
    ".rf-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 14px}",
    ".rf-h h4{margin:0;font-size:15px;font-weight:800;color:var(--ink)}",
    ".rf-s{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;font-weight:600;color:var(--slate)}.rf-s b{font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums}",
    ".fl{list-style:none;margin:10px 0 0;padding:0}",
    ".fl li{display:grid;grid-template-columns:32px minmax(0,1fr) auto;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}",
    ".fl li:first-child{border-top:0}",
    ".rme .fl{margin:0}.rme .fl li{padding:0}",
    ".fl .av{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:var(--tile);color:var(--slate-d);font-size:11px;font-weight:800;text-transform:uppercase}",
    ".fl .av svg{width:16px;height:16px}.fl .av.ok{background:var(--acc);color:var(--on-acc)}",
    ".fl .fn{min-width:0;font-size:13px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".fl .fd{display:block;margin-top:2px;font-size:11.5px;font-weight:600;color:var(--slate)}",
    ".fq{display:flex;flex-direction:column;align-items:flex-end;gap:5px;width:120px}",
    ".fq i{display:block;width:100%;height:6px;border-radius:6px;background:var(--line);overflow:hidden}",
    ".fq u{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--acc),var(--acc2))}",
    ".fq em{font-style:normal;font-size:11.5px;font-weight:600;color:var(--slate);white-space:nowrap}.fq em b{color:var(--ink)}",
    ".fq.ok{flex-direction:row;align-items:center;justify-content:flex-end;gap:5px;font-size:12px;font-weight:800;color:var(--ok);white-space:nowrap}.fq.ok svg{width:14px;height:14px}",
    ".fe{display:flex;flex-direction:column;align-items:center;gap:4px;margin-top:12px;padding:20px 14px;border-radius:10px;border:1px dashed var(--line);text-align:center}",
    ".fe-i{width:40px;height:40px;margin-bottom:4px;border-radius:50%;display:grid;place-items:center;background:var(--tile);color:var(--slate-d)}.fe-i svg{width:20px;height:20px}",
    ".fe b{font-size:13.5px;font-weight:800;color:var(--ink)}.fe span{font-size:12.5px;font-weight:500;line-height:1.4;color:var(--slate)}",
    ".rs{gap:0}",
    ".rs li{padding:10px 0;border-radius:0;background:none;border-top:1px solid var(--line)}.rs li:first-child{border-top:0}",
    ".rs-i{width:30px;height:30px;font-size:14px}",
    "@container (min-width:640px){.rs{gap:20px}.rs li{flex-direction:row;align-items:flex-start;gap:10px;padding:0;border-top:0}}",
    /* v2.30 tighter Friend Spins layout (RW sketch) */
    ".rh2{min-height:0;padding:20px 18px;border:1px solid rgba(0,209,255,.38);background:radial-gradient(90% 130% at 88% 40%,rgba(13,158,240,.42),rgba(13,158,240,0) 60%),linear-gradient(135deg,#06182A 0%,#0A2238 55%,#0B2F4C 100%);box-shadow:inset 0 0 50px rgba(0,209,255,.07)}",
    ".rh2:after{content:none}",
    ".rh2 .rh-m{max-width:none}",
    ".rh2 small{display:inline-block;padding:6px 12px;border:1px solid rgba(0,209,255,.55);border-radius:999px;font-family:var(--head);font-size:11.5px;font-weight:800;letter-spacing:1.6px;color:#FFFFFF}",
    ".rh2 h3{margin:12px 0 6px;font-size:40px}",
    ".rh2 small,.rh2 h3,.rh2 p{max-width:62%}",
    ".rh2 p{font-size:14px;color:#C9D6E2}",
    ".rh-f{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}",
    ".rh-f li{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:700;color:#FFFFFF}",
    ".fi{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(0,209,255,.3);background:rgba(0,209,255,.08);color:#00D1FF}.fi svg{width:19px;height:19px}",
    ".rh2 .rh-art{top:12px;bottom:auto;height:190px;width:40%}",
    ".rh2 .rh-art .pa{width:112px;right:8%;top:50%}",
    "@container (min-width:640px){.rh2{min-height:270px;padding:26px 30px}.rh2 h3{font-size:68px;letter-spacing:-2px}.rh2 p{font-size:15.5px}.rh2 small,.rh2 h3,.rh2 p{max-width:none}.rh2 .rh-m{max-width:68%}.rh-f{flex-direction:row;flex-wrap:wrap;gap:12px 0;margin-top:22px}.rh-f li{padding:0 22px;border-left:1px solid rgba(255,255,255,.1)}.rh-f li:first-child{padding-left:0;border-left:0}.rh2 .rh-art{top:0;bottom:0;height:auto;width:32%}.rh2 .rh-art .pa{width:148px;right:12%}}",
    ".rrow{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}",
    "@container (min-width:760px){.rrow{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}.rrow.one{grid-template-columns:minmax(0,1fr)}}",
    ".rp{display:grid;grid-template-columns:52px minmax(0,1fr);align-items:center;gap:16px;padding:18px;border-radius:12px;border:1px solid rgba(31,228,141,.3);background:var(--raise)}",
    ".rp-i{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:rgba(31,228,141,.12);color:var(--acc)}.rp-i svg{width:24px;height:24px}",
    ".rp-h{display:flex;align-items:center;justify-content:space-between;gap:10px}",
    ".rp-n{padding:4px 10px;border-radius:999px;background:var(--tile);font-size:13px;font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums}",
    ".rp-t{position:relative;height:8px;margin:16px 6px 14px;border-radius:8px;background:var(--tile)}",
    ".rp-t u{position:absolute;left:0;top:0;bottom:0;border-radius:inherit;background:linear-gradient(90deg,var(--acc),var(--acc2))}",
    ".rp-t i{position:absolute;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#24394F}.rp-t i.on{background:var(--acc)}",
    ".rp-t em{position:absolute;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 4px rgba(31,228,141,.18),0 0 14px rgba(31,228,141,.5)}",
    ".rp-s{display:block;font-size:13px;font-weight:500;color:var(--slate)}",
    ".ri{padding:16px 18px;border:1px solid var(--line);background:var(--raise)}",
    ".ri .link{padding:5px 5px 5px 16px;border:1px solid var(--line);background:var(--card)}",
    ".ri .link .cp{flex:none;width:42px;height:42px;border:0;border-radius:8px;display:grid;place-items:center;background:var(--acc);color:var(--on-acc);cursor:pointer}.ri .link .cp svg{width:18px;height:18px}.ri .link .cp:hover{background:var(--acc-d)}",
    ".rf{padding:0;overflow:hidden;border:1px solid var(--line)}",
    ".rf-h{padding:14px 18px;background:rgba(255,255,255,.03);border-bottom:1px solid var(--line)}",
    ".rf .fl{margin:0;padding:0 18px}.rf .fe{margin:14px 18px}",
    ".rme{padding:12px 18px}",
    ".rs2{display:flex;flex-direction:column;gap:10px}",
    ".rs2 ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}",
    ".rs2 li{display:flex;align-items:center;gap:12px}",
    ".rs2 .rs-i{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(31,228,141,.14);color:var(--acc);font-size:15px;font-weight:800}",
    ".rs2 .rs-t{font-size:12.5px;line-height:1.4;color:var(--slate)}.rs2 .rs-t b{display:block;font-size:14px;font-weight:800;color:var(--ink)}",
    "@container (min-width:760px){.rs2{flex-direction:row;align-items:center;gap:20px}.rs2 ol{flex:1;flex-direction:row;gap:0}.rs2 li{flex:1;padding:0 20px;border-left:1px solid var(--line)}.rs2 li:first-child{padding-left:0;border-left:0}.rs2 .rt{flex:none}}",
    ".how .lnk{margin-top:8px}",
    /* ---- Betpanda layout ---- */
    ".hero{grid-template-columns:1fr minmax(280px,360px);padding:18px 22px;gap:18px}",
    ".hero h2{font-size:32px}",
    ".hero p{margin-top:6px;font-size:14px}",
    ".hero-i{width:44px;height:44px}",
    ".vipc{display:grid;grid-template-columns:64px 1fr;gap:4px 14px;align-items:center;padding:12px 14px;border-radius:12px;background:var(--tile);border:1px solid var(--line)}",
    ".vipc img{grid-row:span 3;width:64px;height:64px;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45))}",
    ".vipc img.dim{filter:grayscale(1) opacity(.45)}",
    ".vipc-h{display:flex;align-items:baseline;gap:8px;min-width:0}",
    ".vipc-h b{font-family:var(--head);font-weight:900;font-size:20px;letter-spacing:.3px;text-transform:uppercase;color:var(--ink)}",
    ".vipc-h span{font-size:11px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--slate)}",
    ".vipc .bar{margin-top:2px}",
    ".vipc-f{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;color:var(--slate)}",
    ".vipc-f b{color:var(--ink);font-weight:800}",
    ".vipc-f .lnk{font-size:12.5px}",
    ".vipc-f .lnk svg{width:14px;height:14px}",
    ".tabs{position:relative;display:flex;gap:6px;padding:5px;border-radius:12px;background:var(--card);border:1px solid var(--line);overflow-x:auto;scrollbar-width:none}",
    ".tabs::-webkit-scrollbar{display:none}",
    ".tab{flex:1 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 14px;border-radius:8px;font-family:var(--menu);font-size:12.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--slate-d);white-space:nowrap;transition:background .15s,color .15s}",
    ".tab svg{width:17px;height:17px}",
    ".tab:hover{color:var(--ink);background:var(--raise)}",
    ".tab.on{background:var(--raise);color:var(--ink);box-shadow:inset 0 -2px 0 var(--acc)}",
    ".tab .n{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--tile);color:var(--slate-d);font-family:Inter,sans-serif;font-size:11px;font-weight:800;letter-spacing:0}",
    ".tab .n.hot{background:var(--acc);color:var(--on-acc)}",
    ".tab .n.cd{background:transparent;color:var(--slate);font-weight:700;padding:0}",
    ".panel{display:flex;flex-direction:column;gap:14px}",
    ".ph{display:flex;align-items:center;gap:10px;margin:2px 2px -4px}",
    ".ph h3{font-family:var(--menu);font-size:13px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--slate-d)}",
    ".ph .cnt{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--tile);color:var(--slate-d);font-size:11px;font-weight:800}",
    ".two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}",
    ".tag.pv{background:rgba(0,209,255,.12);color:#00D1FF}",
    /* Monday free bet */
    ".mfb{padding:14px;border-radius:12px;background:var(--raise);border:1px solid var(--line);display:flex;flex-direction:column;gap:12px}",
    ".mfb-h{display:flex;align-items:center;gap:10px}",
    ".mfb-h .ri{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--tile);color:var(--acc)}",
    ".mfb-h .ri svg{width:19px;height:19px}",
    ".mfb-h h4{flex:1;min-width:0;font-family:var(--menu);font-size:13px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--ink)}",
    ".mfb-h small{display:block;margin-top:2px;font-family:Inter,sans-serif;font-size:11.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--slate)}",
    ".mfb-t{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}",
    ".mfb-t b{display:block;font-family:var(--head);font-weight:900;font-size:24px;line-height:1;color:var(--ink)}",
    ".mfb-t span{display:block;margin-top:4px;font-size:12px;font-weight:600;color:var(--slate)}",
    ".mfb-t .v{text-align:right}",
    ".mfb-t .v b{color:var(--acc)}",
    ".lad{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}",
    ".lad i{height:8px;border-radius:4px;background:var(--line)}",
    ".lad i.on{background:linear-gradient(90deg,var(--acc),var(--acc2))}",
    ".mfb p{margin:0;font-size:11.5px;line-height:1.45;color:var(--slate)}",
    ".mfb .acts .lnk{font-size:12.5px}",
    /* sportsbook welcome offer */
    ".sbw{position:relative;overflow:hidden;padding:16px;border-radius:12px;background:linear-gradient(135deg,#0E2B45,#102434 70%);border:1px solid #1E3E60;display:flex;flex-direction:column;gap:12px}",
    ".sbw-h{display:flex;gap:12px;align-items:center}",
    ".sbw-h .thumb{width:56px;height:56px}",
    ".sbw-h .rc-n{font-size:16px}",
    ".sbw-msg{margin:0;font-size:13.5px;line-height:1.5;color:var(--ink)}",
    ".sbw-g span.dots{display:flex}",
    ".sbw-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}",
    ".sbw-g div{padding:9px 10px;border-radius:8px;background:rgba(255,255,255,.04);border:1px solid var(--line)}",
    ".sbw-g b{display:block;font-family:var(--head);font-weight:900;font-size:17px;color:var(--ink);white-space:nowrap}",
    ".sbw-g span{display:block;margin-top:3px;font-size:10px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--slate)}",
    ".dots{display:flex;gap:4px;margin-top:6px}",
    ".dots i{flex:1;height:5px;border-radius:3px;background:var(--line)}",
    ".dots i.on{background:var(--acc)}",
    /* history totals */
    ".tot{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}",
    ".tt{display:flex;align-items:center;gap:11px;min-width:0;padding:12px;border-radius:12px;background:var(--raise);border:1px solid var(--line);text-align:start;transition:border-color .15s}",
    ".tt:hover{border-color:rgba(255,255,255,.16);box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".tt.on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}",
    ".tt .ri{flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--tile);color:var(--acc)}",
    ".tt .ri svg{width:18px;height:18px}",
    ".tt b{display:block;font-family:var(--head);font-weight:900;font-size:19px;line-height:1.1;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tt span{display:block;margin-top:3px;font-size:10.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--slate-d);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tt small{display:block;margin-top:1px;font-size:11px;font-weight:600;color:var(--slate)}",
    ".fine{font-size:11.5px;color:var(--slate);margin:-4px 2px 0}",
    "@container (max-width:860px){.two{grid-template-columns:1fr}.tot{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    "@container (max-width:600px){.hero{padding:16px}.hero h2{font-size:26px}.tab{padding:0 11px;height:40px;font-size:11.5px}.sbw-g b{font-size:15px}.tt{padding:10px}.tt b{font-size:16px}}",
    ".rc-card.geo .thumb>img{filter:grayscale(.45) saturate(.8) brightness(.88)}",
    ".thumb .gl{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(180deg,rgba(6,11,19,.25),rgba(6,11,19,.78))}",
    ".thumb .gl img{width:44%;height:auto;aspect-ratio:1;object-fit:contain;filter:brightness(0) invert(1) drop-shadow(0 1px 2px rgba(0,0,0,.6))}",
    ".rc-card.geo .rc-n,.rc-card.geo .rc-v{opacity:.55}",
    ".tag.gt{background:rgba(255,255,255,.08);color:var(--slate-d)}",
    ".btn.geo-b,.btn.geo-b:hover{background:var(--tile);color:var(--slate);border:1px solid var(--line);box-shadow:none;transform:none;cursor:not-allowed}",
    ".btn.geo-b svg{width:15px;height:15px}",
    ".geo-n{display:flex;gap:8px;align-items:flex-start;padding:9px 10px;border-radius:8px;background:rgba(255,255,255,.03);border:1px solid var(--line);font-size:12px;line-height:1.45;color:var(--slate-d)}",
    ".geo-n svg{flex:none;width:15px;height:15px;margin-top:1px;color:var(--slate)}",
    "@keyframes spin{to{transform:rotate(360deg)}}",
    "@keyframes sh{to{background-position:-200% 0}}",
    "@keyframes pop{0%{transform:scale(.96)}60%{transform:scale(1.02)}100%{transform:none}}",
    "@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(31,228,141,.5)}70%{box-shadow:0 0 0 7px rgba(31,228,141,0)}100%{box-shadow:0 0 0 0 rgba(31,228,141,0)}}",

    /* responsive */
    "@container (max-width:1060px){.grid{grid-template-columns:minmax(0,1fr) 300px}}",
    ".vipt{display:flex;flex-direction:column;gap:12px}.vipt .btn{width:100%}",
    ".stale{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:rgba(255,181,71,.08);border:1px solid rgba(255,181,71,.3);color:#FFD9A0;font-size:13px;font-weight:600}.stale span{flex:1;min-width:0}.stale svg{color:#FFB547}.stale .btn{flex:none}",
    "@container (min-width:861px){.tab[data-t=vip]{display:none}}",
    "@container (min-width:601px){.tab[data-t=offers]{display:none}}",
    "@container (max-width:860px){.grid{grid-template-columns:1fr}.hero{grid-template-columns:1fr;gap:18px}.hero .vipc{display:none}}",
    "@container (max-width:600px){.rc{gap:12px;padding-top:40px}.hero{padding:20px 16px}.hero h2{font-size:30px}.hero-i{width:44px;height:44px}.hero::before{width:120px;height:56px}",
    ".stats{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.stat{flex-direction:column;align-items:flex-start;gap:8px;padding:12px}.stat .si{width:32px;height:32px}.stat .sv{font-size:22px}.stat .sl{font-size:10px}",
    ".sec{padding:12px}.cards{grid-template-columns:1fr}.rc-f .btn{flex:1}.hr{grid-template-columns:32px minmax(0,1fr) auto;gap:10px}.hr .hv{grid-column:2}.hr .st{grid-row:1;grid-column:3}}",
    /* phones: no hero (the tabs come first), two cards per row with smaller type */
    "@container (max-width:600px){.hero{display:none}.rc{padding-top:36px}.cards,.panel>.two{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.rc-card,.bn{padding:10px;gap:8px}.rc-top{flex-direction:column;gap:8px}.thumb{width:48px;height:48px;border-radius:8px}.thumb svg{width:22px;height:22px}.tag{height:20px;padding:0 6px;font-size:9.5px;letter-spacing:.3px}.tag svg{width:11px;height:11px}.rc-n{font-size:13px}.rc-v{font-size:12px}.rc-v b{font-size:15px}.rc-f{flex-wrap:nowrap;gap:6px}.acts{flex-wrap:wrap;gap:6px}.rc-f .chip,.acts .chip{height:24px;font-size:11px;padding:0 7px}.rc-f .btn{flex:1 1 auto;min-width:0;height:36px;font-size:13px;padding:0 10px}.acts .sp{display:none}.acts .btn.sm{flex:1 1 0;min-width:0;height:34px;padding:0 8px}.ph{margin-top:6px}}",
    "@container (max-width:600px){.sqs{display:flex;flex-direction:column;gap:8px}.sq{--tc:31,228,141;min-width:0;border-radius:10px;background:linear-gradient(100deg,rgba(var(--tc),.10),rgba(var(--tc),0) 55%),var(--raise);border:1px solid var(--line);overflow:hidden}.sq.t-b{--tc:0,209,255}.sq.t-p{--tc:155,124,255}.sq.t-a{--tc:255,181,71}.sq.t-o{--tc:255,122,69}.sq.open{border-color:rgba(var(--tc),.45)}.sq-b{position:relative;width:100%;display:flex;align-items:center;gap:12px;padding:14px 12px;text-align:start}.sq-i{flex:none;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:rgba(var(--tc),.14);color:rgb(var(--tc));box-shadow:inset 0 0 0 1px rgba(var(--tc),.28)}.sq-i svg{width:22px;height:22px}.sq-m{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.sq-n{font-family:var(--menu);font-size:13px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sq-s{font-size:12px;font-weight:600;color:var(--slate);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sq-v{flex:none}.sq-v .chip{height:28px;font-size:12px}.sq-pz{font-family:var(--head);font-size:16px;color:rgb(var(--tc))}.sq-c{flex:none}.sq-c svg{width:16px;height:16px;color:var(--slate);transition:transform .2s}.sq.open .sq-c svg{transform:rotate(180deg)}.sq-bar{position:absolute;left:12px;right:12px;bottom:6px;height:3px;border-radius:3px;background:var(--line);overflow:hidden}.sq-bar i{display:block;height:100%;background:rgb(var(--tc))}.sq.open.rich .sq-v,.sq.open.rich .sq-s,.sq.open .sq-bar,.sq-d .cb-h,.sq-d .mfb-h{display:none}.sq-d{padding:0 12px 12px}.sq-d .cb,.sq-d .mfb{box-shadow:none;border:0;padding:0;background:none}.sq-d .stk{margin-top:0}.sq-go{width:100%}.rc-card,.bn{align-items:center;text-align:center}.rc-top{align-items:center}.rc-m{align-items:center}.tag{align-self:center}.rc-f,.acts{justify-content:center;width:100%}.acts .btn.sm{flex:1 1 100%}.acts .btn.gh{order:2}.acts .btn.sm:not(.gh):not(.dg){order:1}.conf{flex-wrap:wrap;justify-content:center}}",
    "@container (max-width:600px){.rc-f{flex-wrap:wrap}.rc-f .btn{flex:1 1 100%;order:1}.rc-f .chip{flex:1 1 100%;order:2;justify-content:center}}",
    "@container (max-width:600px){.cards>:only-child,.panel>.two>:only-child{grid-column:1/-1}}",
    "@container (max-width:340px){.rc-f{flex-wrap:wrap}.rc-f .btn,.acts .btn.sm{flex:1 1 100%}}",
    /* sketch: title-case tabs, section headings, sort, roomier cards, offer rows, region section */
    ".tab{text-transform:none;letter-spacing:0;font-size:14px;font-weight:700}",
    ".sh{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin:4px 2px -2px}",
    ".sh h3{font-family:var(--head);font-weight:900;font-size:20px;letter-spacing:-.2px;color:var(--ink)}",
    ".sh h3 .cnt,.geo-h .cnt{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;margin-left:6px;border-radius:11px;background:var(--tile);color:var(--slate-d);font-family:Inter,sans-serif;font-size:11px;font-weight:800;vertical-align:3px}",
    ".sh p{margin-top:3px;font-size:13px;font-weight:400;color:var(--slate-d)}",
    ".sort{position:relative;flex:none;display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;color:var(--slate-d)}",
    ".sort select{height:38px;min-width:150px;padding:0 34px 0 12px;-webkit-appearance:none;appearance:none;border-radius:8px;background:var(--raise);border:1px solid var(--line);color:var(--ink);font:600 13px Inter,sans-serif;outline:0;cursor:pointer}",
    ".sort svg{position:absolute;right:10px;width:14px;height:14px;color:var(--slate-d);pointer-events:none}",
    ".geo-s{border-radius:10px;background:var(--raise);border:1px solid var(--line);overflow:hidden}",
    ".geo-h{width:100%;display:flex;align-items:center;gap:12px;padding:14px 16px;text-align:start}",
    ".geo-h .ri{color:var(--slate-d)}.geo-h .gt{flex:1;min-width:0}.geo-h b{display:block;font-size:15px;font-weight:800;color:var(--ink)}.geo-h small{display:block;margin-top:2px;font-size:12.5px;font-weight:400;color:var(--slate)}",
    ".geo-h>svg{width:18px;height:18px;color:var(--slate-d);transition:transform .2s}.geo-s.open .geo-h>svg{transform:rotate(180deg)}",
    ".geo-s .cards{padding:0 12px 12px}",
    "@container (min-width:601px){.cards .rc-card{display:grid;grid-template-columns:96px minmax(0,1fr);grid-template-areas:'th m' 'ch b';column-gap:14px;row-gap:12px;align-items:center}.cards .rc-top,.cards .rc-f{display:contents}.cards .thumb{grid-area:th;width:96px;height:96px}.cards .rc-m{grid-area:m}.cards .rc-f .chip{grid-area:ch;width:100%;justify-content:center;height:32px}.cards .rc-f .btn{grid-area:b;width:100%;height:42px}.cards .rc-card>:not(.rc-top):not(.rc-f){grid-column:1/-1}.cards .rc-n{font-size:15px}.cards .rc-v b{font-size:22px}.offl{grid-template-columns:1fr}.offl .bn{flex-direction:row;flex-wrap:wrap;align-items:center;gap:16px;padding:14px 16px}.offl .bn .rc-top{flex:1;min-width:0;align-items:center}.offl .bn .acts{flex:none;flex-wrap:nowrap}.offl .bn .terms,.offl .bn .conf,.offl .bn .err{flex-basis:100%}}",
    "@container (max-width:600px){.sh{display:none}.tab{font-size:13px}}",
    ".cards{grid-auto-rows:1fr}.cards .rc-card{align-content:space-between}.cards .rc-card .rc-f{margin-top:auto}",
    /* Upcoming on wide screens (sketch): equal cards, full-width rows */
    ".ups{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;align-items:stretch}",
    ".up{display:flex;flex-direction:column;gap:8px;padding:16px;border-radius:10px;background:var(--raise);border:1px solid var(--line)}",
    ".up-h{display:flex;align-items:center;gap:10px;margin-bottom:6px}",
    ".up-h .ri,.upr .ri{flex:none;display:grid;place-items:center;border-radius:9px;background:var(--tile);color:var(--acc)}.up-h .ri{width:32px;height:32px}.up-h .ri svg{width:18px;height:18px}",
    ".up-h h4{flex:1;min-width:0;font-size:15px;font-weight:800;color:var(--ink)}",
    ".up-h .upp{flex:none;padding:3px 10px;border-radius:999px;background:var(--tile);border:1px solid var(--line);font-size:11.5px;font-weight:700;color:var(--slate-d);white-space:nowrap}",
    ".up-h .upp.ok{color:var(--acc);border-color:rgba(31,228,141,.3);background:rgba(31,228,141,.08)}",
    ".up-l{font-size:12.5px;font-weight:600;color:var(--slate)}",
    ".up-v{font-family:var(--head);font-weight:900;font-size:28px;line-height:1.1;color:var(--ink)}",
    ".up-r{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:6px;font-size:12.5px;font-weight:600;color:var(--slate)}.up-r b{font-weight:800;font-variant-numeric:tabular-nums;color:var(--ink)}",
    ".up .bar{margin-top:2px}.up .lad{margin-top:6px}",
    ".up-f{margin-top:auto;padding-top:6px;font-size:11.5px;font-weight:400;line-height:1.45;color:var(--slate)}",
    ".up .lnk{align-self:flex-end}",
    ".upl{display:flex;flex-direction:column;gap:12px}",
    ".upr{width:100%;display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:10px;background:var(--raise);border:1px solid var(--line);text-align:start}",
    ".upr .ri{width:40px;height:40px}.upr .ri svg{width:20px;height:20px}",
    ".upr-t{flex:1;min-width:0}.upr-t b{display:block;font-size:15px;font-weight:800;color:var(--ink)}.upr-t small{display:block;margin-top:2px;font-size:12.5px;font-weight:400;color:var(--slate)}",
    ".upr-p{flex:none;text-align:right}.upr-p b{display:block;font-family:var(--head);font-weight:900;font-size:20px;color:var(--ink)}.upr-p small{font-size:11.5px;color:var(--slate)}",
    ".upl .stk{margin-top:0}",
    ".panel>.two:not(.offl){align-items:stretch}",
    "@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}",
    /* ---- Betpanda accents ---- */
    ".hero{border:1px solid var(--line);background:linear-gradient(135deg,#0E2238 0%,#0B1926 60%)}",
    ".hero h2{font-weight:900;letter-spacing:-.5px;color:var(--ink)}",
    ".sec{box-shadow:none}",
    ".rc-card,.bn,.cb,.row,.stk,.hl,.stat,.gate,.ref,.mfb{border:1px solid var(--line);box-shadow:none}",
    ".row:hover,.stat:hover{border-color:rgba(255,255,255,.16);box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".stat.hot{border-color:var(--acc)}",
    ".next{border:1px solid #1E3E60}",
    ".tc b,.stat .sv,.rc-v b,.pg-h b,.cb-s b,.row .prz,.stk-h b,.vip-h b{font-weight:900}",
    ".thumb{background:var(--tile)}",
    ".empty{background:var(--raise)}",
    /* ---- VIP Club alignment (20 Oct 2026). Benchmark: /promo/vip-club/ - hero 14px, sections and cards 10px,
       inner rows 8px, buttons 5px, tags 4px; descriptions in the thin weight ---- */
    ".sec,.gate,.bn,.cb,.rc-card,.hl,.mfb,.ref,.sbw,.stat,.tt,.vipc,.empty,.skel,.tabs{border-radius:10px}",
    ".tab,.conf,.terms,.link,.fr li,.geo-n,.ref-limit,.rstat,.sbw-g div{border-radius:8px}",
    ".btn{border-radius:5px}",
    ".tag,.chip,.st{border-radius:4px}",
    ".hero p,.rc-v,.empty p{font-weight:400}",
    /* ---- Figma "UX - IT" restyle, 10 Nov 2026 (header card, tabs, section headers, reward cards) ---- */
    ".hero{padding:19px 23px;background:var(--card);border:0;box-shadow:none;border-radius:14px}",
    "@container (min-width:861px){.hero{grid-template-columns:minmax(0,1fr) 360px;gap:24px}}",
    ".hero-i{display:none}.hero-t{gap:0}",
    ".hero h2{font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-weight:700;font-size:32px;line-height:38px;letter-spacing:-.32px;text-transform:none;color:var(--ink)}",
    ".hero p{margin-top:8px;font-size:13px;line-height:16px;font-weight:400;color:var(--slate-d);max-width:none}",
    ".vipc{grid-template-columns:60px 1fr;gap:8px 14px;align-content:center;height:90px;padding:15px 16px 15px 14px;border:0;border-radius:10px;background:var(--raise)}",
    ".vipc img{width:60px;height:60px;filter:none}.vipc img.dim{filter:grayscale(1) opacity(.45)}",
    ".vipc-h b{font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-weight:700;font-size:20px;line-height:24px;letter-spacing:.5px}",
    ".vipc .bar{height:5px;margin-top:0;border-radius:3px}",
    ".vipc-f{font-size:12px;line-height:15px;font-weight:400;color:var(--slate-d)}.vipc-f b{font-weight:700;color:var(--ink)}",
    ".vipc-f .lnk{gap:4px;font-size:12px;font-weight:500;color:var(--acc-d)}.vipc-f .lnk svg{width:9px;height:9px}",
    "@container (min-width:601px){",
    ".tabs{gap:0;padding:6px;border-radius:10px;background:var(--card);border:1px solid var(--line)}",
    ".tab{flex:1 1 0;padding:0 16px;height:42px;border-radius:8px;font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-size:14px;font-weight:700;letter-spacing:-.14px;text-transform:none;color:var(--ink)}",
    ".tab svg{width:14px;height:14px}.tab.on{background:var(--raise);color:var(--ink);box-shadow:none}",
    ".tab .n{min-width:0;height:auto;padding:2px 6px;border-radius:9px;background:var(--tile);color:var(--slate-d);font-size:10px;line-height:12px;font-weight:700}",
    ".tab .n.hot{background:var(--acc);color:var(--on-acc)}.tab .n.cd{padding:2px 6px;background:transparent;color:var(--slate);font-weight:500}",
    ".sh{align-items:center}",
    ".sh h3{font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-weight:700;font-size:22px;line-height:27px;letter-spacing:-.22px}",
    ".sh h3 .cnt{min-width:0;height:auto;padding:2px 6px;margin-left:8px;border-radius:9px;font-size:10px;line-height:12px;font-weight:700;vertical-align:4px}",
    ".sh p{margin-top:2px;font-size:12px;line-height:15px;letter-spacing:-.12px;color:var(--slate-d)}",
    ".sort{gap:10px;font-size:12px;font-weight:400;color:var(--slate-d)}",
    ".sort select{width:140px;min-width:0;height:38px;padding:0 26px 0 10px;border-radius:8px;background:var(--card);font:500 13px 'Aeonik-Regular',Inter,sans-serif;color:var(--ink)}",
    ".sort svg{right:10px;width:10px;height:10px}",
    ".cards{gap:12.5px}",
    ".cards .rc-card{padding:15px;column-gap:14px;row-gap:13px;border-radius:10px;background:var(--raise);border:1px solid var(--line);box-shadow:none}",
    ".cards .thumb{border-radius:8px;box-shadow:none}",
    ".rc-m{gap:3px}",
    ".tag{height:auto;padding:4px 7px;gap:4px;border-radius:4px;font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-size:10.5px;line-height:13px;font-weight:700;letter-spacing:.5px}.tag svg{display:none}",
    ".rc-n{font-size:15px;line-height:18px;font-weight:700;letter-spacing:-.15px}",
    ".cards .rc-v{font-size:13px;line-height:16px;font-weight:400;color:var(--slate-d)}",
    ".cards .rc-v b{display:block;margin-bottom:3px;font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-weight:700;font-size:22px;line-height:27px;letter-spacing:.5px;text-transform:uppercase;color:var(--ink)}",
    ".cards .rc-f .chip{height:32px;gap:5px;border:0;border-radius:4px;background:var(--tile);font-size:12px;font-weight:700;color:var(--slate-d)}.chip svg{width:11px;height:11px}",
    ".cards .rc-f .btn{height:42px;border-radius:5px;font-size:14px;font-weight:700;letter-spacing:0}",
    ".cards .rc-f.solo .btn{grid-area:auto;grid-column:1/-1}",
    "}",
    ".rc-card.nd .rc-v{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".rc-card.nd .ob-t{margin-top:6px}",
    /* ---- 10 Nov 2026: option B cards + Inter on every tab ---- */
    "@container (min-width:601px){.cards .rc-card{align-items:start}.cards .rc-f .chip,.cards .rc-f .btn{align-self:center}.cards .rc-m{gap:2px}.cards .tag{margin-bottom:2px}.cards .rc-n{font-size:14px;line-height:17px;font-weight:500;letter-spacing:0;color:var(--slate-d)}.cards .rc-v b{margin-bottom:0;font-size:18px;line-height:22px;font-weight:600;letter-spacing:-.2px;text-transform:none}.cards .rc-v{line-height:16px}}",
    ".stat .sv,.rc-v b,.pg-h b,.tc b,.cb-s b,.row .prz,.stk-h b,.gate h4,.rstat b,.mfb-t b,.sbw-g b,.tt b,.sq-pz,.up-v,.upr-p b,.vip-h b{font-weight:700;letter-spacing:-.3px;text-transform:none}",
    ".up-v{font-size:24px}.tc b,.stat .sv{font-size:22px}.gate h4,.mfb-t b{font-size:20px}.pg-h b,.upr-p b{font-size:18px}.tt b,.rstat b,.row .prz,.stk-h b,.vip-h b{font-size:16px}.sbw-g b,.cb-s b,.sq-pz{font-size:15px}",
    ".pg-h span b{font-size:inherit;letter-spacing:0}",
    ".sec-h h3,.empty h4,.row .rn,.stk-h,.ref-h h4,.ph h3,.mfb-h h4,.sq-n,.pill{font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-weight:700;letter-spacing:-.1px;text-transform:none}",
    ".sec-h h3{font-size:15px}.empty h4,.ref-h h4,.mfb-h h4{font-size:14px}.row .rn,.stk-h,.sq-n,.ph h3{font-size:13px}.pill{font-size:12px;font-weight:600}",
    ".vip-h,.stat .sl,.sbw-g span,.tag{font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif}",
    /* ---- 10 Nov 2026: amounts in 800, bonus offers as reward cards ---- */
    "@container (min-width:601px){.cards .rc-v b{font-weight:800}}",
    ".ob .ob-l{justify-content:flex-end;gap:14px}.ob .ob-l .lnk{font-size:12px}.lnk.dim{color:var(--slate-d)}.lnk.dim:hover{color:var(--ink)}",
    ".ob .terms{font-size:12px;line-height:16px;color:var(--slate-d)}",
    /* ---- 10 Nov 2026: offer card layout, taller thumbs ---- */
    "@container (min-width:601px){.cards .thumb{height:122px}.cards .rc-card>.rc-top>.thumb{align-self:start}}",
    ".ob .ob-t{margin-top:4px;font-size:12px}",
    ".ob .ob-b{display:flex;gap:10px;width:100%}.ob .ob-b .btn{flex:1 1 0;min-width:0;height:42px}",
    "@container (min-width:601px){.cards .ob{position:relative}.cards .ob .rc-f .chip{grid-area:auto;position:absolute;top:15px;right:15px;width:auto;padding:0 10px;height:28px;font-size:11px}.cards .ob .rc-top .rc-m{padding-right:84px}.cards .ob .ob-b{grid-column:1/-1}.cards .ob .ob-b .btn{width:auto}}",
    /* ---- 10 Nov 2026: variant E - timer in the corner on every card, Decline/Activate 40/60 ---- */
    "@container (min-width:601px){.cards .rc-card{position:relative}.cards .rc-f .chip{grid-area:auto;position:absolute;top:15px;right:15px;width:auto;padding:0 10px;height:28px;font-size:11px}.cards .rc-top .rc-m{padding-right:84px}.cards .rc-f .btn{grid-area:auto;grid-column:1/-1}.cards .ob .ob-b .btn.gh{flex:0 0 calc(40% - 5px)}}",
    /* ---- 10 Nov 2026: Coming up values in 800 ---- */
    ".up-v,.upr-p b{font-weight:800}",
    /* ---- 10 Nov 2026: phone cards as a swipeable poster row (2.5 visible) ---- */
    "@container (max-width:600px){.cards{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:2px 0 4px}.cards::-webkit-scrollbar{display:none}.cards .rc-card{flex:0 0 calc((100% - 16px) / 2.5);min-width:0;scroll-snap-align:start;position:relative;padding:8px;gap:8px;align-content:normal;align-items:stretch;justify-content:flex-start}.cards .rc-top{width:100%;flex-direction:column;gap:8px;align-items:stretch}.cards .thumb{width:100%;height:auto;aspect-ratio:360/459;border-radius:8px;box-shadow:none}.cards .rc-m{gap:2px;align-items:flex-start;text-align:start}.cards .rc-n{font-size:12px;line-height:15px;font-weight:500;color:var(--slate-d);-webkit-line-clamp:2}.cards .rc-v{font-size:11px;line-height:14px;font-weight:400;color:var(--slate-d)}.cards .rc-v b{display:block;font-size:14px;line-height:18px;font-weight:800;letter-spacing:-.2px;color:var(--ink)}.cards .tag{align-self:flex-start;height:auto;padding:3px 6px;font-size:9px;line-height:11px;letter-spacing:.3px}.cards .rc-f{flex-wrap:wrap;gap:6px;margin-top:auto}.cards .rc-f .chip{position:absolute;top:12px;left:12px;order:0;height:22px;padding:0 6px;border:0;border-radius:4px;background:rgba(10,23,30,.68);color:#fff;font-size:10px}.cards .rc-f .chip svg{width:10px;height:10px;color:#fff}.cards .rc-f .chip.soon{background:rgba(229,72,77,.9)}.cards .rc-f .btn,.cards .rc-f .ob-b{flex:1 1 100%;order:1}.cards .rc-f .btn{height:34px;font-size:12px;padding:0 6px}.cards .ob .ob-b{flex-direction:column;gap:6px}.cards .ob .ob-b .btn{flex:none;width:100%}}",
    /* ---- 19 Nov 2026: a lone phone card uses the desktop (wide) card layout ---- */
    "@container (max-width:600px){.cards:has(>.rc-card:only-child){display:grid;grid-template-columns:1fr;overflow:visible;padding:0}.cards>.rc-card:only-child{flex:none;display:grid;grid-template-columns:96px minmax(0,1fr);grid-template-areas:'th m' 'ch b';column-gap:14px;row-gap:12px;align-items:start;align-content:normal;position:relative;padding:14px}.cards>.rc-card:only-child .rc-top,.cards>.rc-card:only-child .rc-f{display:contents}.cards>.rc-card:only-child .thumb{grid-area:th;width:96px;height:122px;aspect-ratio:auto;align-self:start;border-radius:8px;box-shadow:0 0 0 1px var(--line)}.cards>.rc-card:only-child .rc-m{grid-area:m;gap:2px;padding-right:84px;align-items:flex-start;text-align:start}.cards>.rc-card:only-child .tag{align-self:flex-start;margin-bottom:2px;height:auto;padding:4px 7px;font-size:10.5px;line-height:13px;letter-spacing:.5px}.cards>.rc-card:only-child .rc-n{font-size:14px;line-height:17px;font-weight:500;color:var(--slate-d)}.cards>.rc-card:only-child .rc-v{font-size:13px;line-height:16px;font-weight:400;color:var(--slate-d)}.cards>.rc-card:only-child .rc-v b{display:block;margin-bottom:0;font-size:18px;line-height:22px;font-weight:800;letter-spacing:-.2px;text-transform:none;color:var(--ink)}.cards>.rc-card:only-child .rc-f .chip{grid-area:auto;position:absolute;top:15px;right:15px;left:auto;width:auto;height:28px;padding:0 10px;order:0;border:1px solid var(--line);border-radius:4px;background:var(--tile);color:var(--slate-d);font-size:11px}.cards>.rc-card:only-child .rc-f .chip svg{width:13px;height:13px;color:var(--slate)}.cards>.rc-card:only-child .rc-f .chip.soon{background:rgba(255,92,97,.08);border-color:rgba(255,92,97,.35);color:var(--bad)}.cards>.rc-card:only-child .rc-f .btn{grid-area:auto;grid-column:1/-1;width:100%;height:42px;font-size:14px;padding:0 18px;order:1}.cards>.rc-card:only-child>:not(.rc-top):not(.rc-f){grid-column:1/-1}.cards>.rc-card:only-child.ob .ob-b{grid-column:1/-1;flex-direction:row;gap:10px}.cards>.rc-card:only-child.ob .ob-b .btn{flex:1 1 0;width:auto;height:42px}.cards>.rc-card:only-child.ob .ob-b .btn.gh{flex:0 0 calc(40% - 5px)}}",
    /* ---- 10 Nov 2026: section titles on phones ---- */
    "@container (max-width:600px){.sh{display:flex;align-items:flex-end;gap:10px;margin:6px 2px -2px}.sh h3{font-size:15px;line-height:18px;letter-spacing:-.15px}.sh h3 .cnt{font-size:9px;line-height:11px;padding:2px 5px;margin-left:6px;vertical-align:2px}.sh p{margin-top:1px;font-size:11px;line-height:14px}.sort{gap:6px}.sort span{display:none}.sort select{width:auto;min-width:0;height:30px;padding:0 24px 0 8px;font-size:12px}.sort svg{right:8px}}",
    /* ---- 13 Nov 2026: phone tabs in the desktop tab design (dots kept) ---- */
    "@container (max-width:600px){.tabs{gap:0;padding:6px;border-radius:10px;background:var(--card);border:1px solid var(--line)}.tab{flex:1 0 auto;padding:0 14px;height:40px;border-radius:8px;font-family:'Aeonik-Bold',Inter,'Helvetica Neue',Arial,sans-serif;font-size:14px;font-weight:700;letter-spacing:-.14px;text-transform:none;color:var(--ink)}.tab svg{width:14px;height:14px}.tab:hover,.tab.on{background:var(--raise);color:var(--ink);box-shadow:none}.tab .n{min-width:0;height:auto;padding:2px 6px;border-radius:9px;background:var(--tile);color:var(--slate-d);font-size:10px;line-height:12px;font-weight:700}.tab .n.hot{background:var(--acc);color:var(--on-acc)}.tab .n.cd{padding:2px 6px;background:transparent;color:var(--slate);font-weight:500}}",
    /* ---- 13 Nov 2026: page dots under the tab bar ---- */
    "@container (max-width:600px){.tabw.tdon{display:flex;flex-direction:column}.tabw.tdon .tabs{padding-bottom:6px}.tdots{position:static;margin-top:8px;bottom:auto;width:100%}}",
    /* ---- 13 Nov 2026: scroll chevron at the right end of the phone tab bar ---- */
    ".tnext{display:none}@container (max-width:600px){.tnext{position:absolute;top:1px;right:1px;height:50px;width:70px;display:none;align-items:center;justify-content:flex-end;padding-right:8px;pointer-events:none;border-radius:0 9px 9px 0;background:linear-gradient(90deg,transparent,var(--card) 60%);color:var(--slate)}.tabw.tmore .tnext{display:flex}.tnext svg{width:24px;height:24px;filter:brightness(1.1)}}"
].join("");

  /* ---------- Data ---------- */
  var DEMO = /[?&]rc-demo\b/.test(location.search) || !!window.BP_RC_DEMO;
  function api(method, path, body) {
    return fetch(CFG.api + path, {
      method: method, credentials: "include",
      headers: body !== undefined ? { "Content-Type": "application/json", "Accept": "application/json" } : { "Accept": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (r.status === 403 && r.headers.get("cf-mitigated") === "challenge") { var c = new Error("challenge"); c.cf = true; throw c; }
      /* v2.48: a 403 that is not JSON is a challenge only when it is an HTML page; the platform answers some refusals
         in plain text ("Bonus offer 235953 is closed and can not be claimed"), and those are ordinary errors */
      var json403 = r.status === 403 && /json/i.test(r.headers.get("content-type") || "");
      if (r.status === 401 || json403) { var e = new Error("auth"); e.auth = true; throw e; }
      if (!r.ok) return r.text().catch(function () { return ""; }).then(function (s) {
        if (r.status === 403 && (/html/i.test(r.headers.get("content-type") || "") || /^\s*</.test(s || ""))) { var c2 = new Error("challenge"); c2.cf = true; throw c2; }
        var j = null;
        try { j = s ? JSON.parse(s) : null; } catch (x) { /* not JSON */ }
        var e = new Error("http " + r.status);
        e.status = r.status; e.path = path;
        e.code = j && (j.errorCode || j.code || j.error || j.key || j.message) || (j || /^\s*</.test(s || "") ? "" : String(s || "").split("\n")[0].trim());
        e.body = String(s || "").slice(0, 500);
        throw e;
      });
      return r.text().then(function (s) { try { return s ? JSON.parse(s) : null; } catch (x) { return null; } });
    });
  }
  /* What support needs from a failed action: the HTTP status and the platform's error code (v2.27) */
  function errInfo(e) {
    if (!e) return { info: "" };
    var code = String(e.code || "").replace(/[\r\n]+/g, " ").slice(0, 60);
    return { info: e.status ? "Error " + e.status + (code ? " · " + code : "") : e.cf ? "Security check" : "" };
  }
  function soft(p) { return p.catch(function (e) { if (e && (e.auth || e.cf)) throw e; return null; }); }
  /* Game names for free spins (v2.26): a reward template's name is internal (RET_AO_..._FS_...), so a free spins card
     shows the game's name from the lobby's game feed. Asked once per game id, never longer than about 1.5 s;
     without an answer the card keeps the template's name. */
  var gameNames = {};
  function gameIdOf(r) { return r && (r.gameId || (r.rewardTemplate && r.rewardTemplate.defaultCasinoGameId)); }
  function gameNamesFor(rewards) {
    var ids = [];
    (rewards || []).forEach(function (r) {
      var id = gameIdOf(r);
      if (id != null && /^\d+$/.test(String(id)) && !gameNames[id] && ids.indexOf(+id) < 0 && rType(r) === "freespins") ids.push(+id);
    });
    var base = CFG.geo && CFG.geo.base;
    if (!ids.length || !base) return Promise.resolve();
    ids.sort(function (a, b) { return a - b; });
    var look = fetch(base + "games/" + ids.slice(0, 100).join(","), { mode: "cors" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { ((j && j.games) || []).forEach(function (g) { if (g && g.id != null && g.name) gameNames[g.id] = String(g.name); }); })
      .catch(function () { /* the template name stays */ });
    return Promise.race([look, new Promise(function (res) { setTimeout(res, 1500); })]);
  }
  function currency() {
    var c = "";
    try { c = (localStorage.getItem("lastSelectedCurrency") || "").replace(/"/g, ""); } catch (e) { /* ignore */ }
    if (!c) { var i = document.querySelector(".currency-selector .currency-icon[class*='currency-icon-']"); var m = i && i.className.match(/currency-icon-([a-z0-9]+)/i); if (m) c = m[1]; }
    return c || "USDT";
  }
  function arr(x) { return Array.isArray(x) ? x : x && Array.isArray(x.items) ? x.items : []; }

  /* v2.49 (RW, 21 Nov 2026): the platform lists deposit rewards per currency (/bonus/next-rewards/USDC), so the
     header's currency alone hid a USDC Sports Reload from a player on uBTC. The site's currencies, read once. */
  var curList = null;
  function siteCurrencies() {
    if (!curList) curList = api("POST", "/user/account-balances-and-bonuses", { currencies: [], skipBalance: true }).then(function (j) {
      var l = ((j && j.currencyDefinitionList) || []).filter(function (c) { return c && c.visible && c.code; }).map(function (c) { return c.code; });
      return l.length ? l : CFG.nextCurrencies.slice();
    }).catch(function () { return CFG.nextCurrencies.slice(); });
    return curList;
  }
  function otherNext(cur) {
    return siteCurrencies().then(function (l) {
      l = l.filter(function (c) { return String(c).toUpperCase() !== String(cur).toUpperCase(); });
      return Promise.all(l.map(function (c) {
        var C = String(c);
        return Promise.all([soft(api("GET", "/bonus/next/" + C)), soft(api("GET", "/bonus/next-rewards/" + C))]);
      })).then(function (r) {
        var o = [];
        r.forEach(function (p) { o = o.concat(arr(p[0]), arr(p[1])); });
        return o;
      });
    });
  }
  function nextKey(n) { return (n.bonusConfig ? "b" : n.rewardTemplate ? "t" : "r") + n.id; }
  function itemCur(n) {
    var c = n && (n.bonusConfig || n.rewardTemplate || n), mc = (c && c.monetaryConfig) || {};
    return (n && (n.currencyCode || n.currency)) || mc.currencyCode || (c && c.currencyCode) || "";
  }
  function siteCode(code, l) { return l.filter(function (c) { return String(c).toUpperCase() === String(code).toUpperCase(); })[0] || code; }
  /* the header to a reward's currency, through the account hub (v0.95: the hub's own switch and toast) */
  function useCurrency(code) {
    var A = window.BPAccount;
    if (!code || DEMO || !A || !A.setCurrency || String(code).toUpperCase() === currency().toUpperCase()) return;
    siteCurrencies().then(function (l) { A.setCurrency(siteCode(code, l)); });
  }
  function depositIn(code) {
    var A = window.BPAccount;
    if (!code || DEMO || !A || !A.deposit) { openDeposit(); return; }
    siteCurrencies().then(function (l) { A.deposit(siteCode(code, l)); });
  }

  function load() {
    if (DEMO) return Promise.resolve(demoData());
    /* v2.52: Nano's per-currency paths are case-sensitive (uBTC, not UBTC): the header code as the site lists it */
    return siteCurrencies().then(function (sl) { return loadIn(siteCode(currency(), sl)); });
  }
  function loadIn(cur) {
    return api("GET", "/user/level").then(function (level) {
      return Promise.all([
        soft(allRewards().then(function (rw) { return gameNamesFor(arr(rw)).then(function () { return rw; }); })),
        soft(api("GET", "/bonus/active")),
        soft(api("GET", "/bonus/offers")),
        soft(api("GET", "/bonus/next/" + cur)),
        soft(api("GET", "/bonus/next-rewards/" + cur)),
        soft(api("GET", "/user/upcoming-cashbacks")),
        soft(api("GET", "/user/cashback/next-upcoming")),
        soft(api("GET", "/bonus/list")),
        CFG.referrals ? soft(api("GET", "/user/referrals")) : null,
        CFG.referrals ? soft(api("GET", "/user/referrals/max-invitation")) : null,
        CFG.referrals ? soft(api("GET", "/user/details")) : null,
        soft(api("GET", "/settings")),
        sportsWeekAll(cur),
        soft(geoList())
      ]).then(function (r) {
        var ref = null;
        if (CFG.referrals && r[8]) {
          var inv = r[8].invitations || {};
          ref = { inProgress: arr(inv.inProgress), completed: arr(inv.completed), inviter: r[8].inviterDetails || null,
            max: (r[9] && +r[9].invitationMaxLimitPerUser) || 0, uid: (r[10] && r[10].userUid) || "" };
        }
        return { auth: true, more: otherNext(cur), cur: cur, level: level, rewards: arr(r[0]), active: arr(r[1]), offers: arr(r[2]), next: arr(r[3]), nextRewards: arr(r[4]), cbUp: arr(r[5]), cbInstant: arr(r[6]), bonusHist: arr(r[7]), ref: ref, rates: ratesFrom(r[11]), sbWeek: r[12], geo: r[13] };
      });
    }).catch(function (e) {
      if (e && e.auth) return { auth: false };
      throw e;
    });
  }

  /* Rewards: the newest 600. Nano lists oldest first, so reading from offset 0 hid the newest rewards on long
     histories (a Monday cashback on a 641-reward account never showed). */
  function allRewards() {
    var page = 100, max = 600;
    function get(off) { return api("POST", "/user-game-reward/list", { limit: page, offset: off, excludeExpired: false }); }
    function seq(out, off) { /* only when Nano sends no nrOfResults: the old behaviour */
      return get(off).then(function (j) {
        var items = arr(j); out = out.concat(items);
        return items.length === page && off + page < max ? seq(out, off + page) : out;
      });
    }
    return get(0).then(function (j) {
      var first = arr(j), total = j && +j.nrOfResults;
      if (first.length < page || (total && total <= page)) return first;
      if (!total) return seq(first, page);
      var oldestFirst = +first[0].id < +first[first.length - 1].id;
      var keepFirst = true, start = page, end = Math.min(total, max);
      if (oldestFirst && total > max) { keepFirst = false; start = total - max; end = total; }
      var offs = [];
      for (var o = start; o < end; o += page) offs.push(o);
      return Promise.all(offs.map(get)).then(function (pages) {
        var seen = {}, out = [];
        (keepFirst ? [first] : []).concat(pages.map(arr)).forEach(function (items) {
          items.forEach(function (r) { if (r && !seen[r.id]) { seen[r.id] = 1; out.push(r); } });
        });
        return out;
      });
    });
  }
  /* Games blocked in the player's country: same list and country source as the lobby. Fails open (nothing blocked) */
  var geoCache = null;
  function geoCountry() {
    var cc = "";
    try { cc = (localStorage.getItem("countryCode") || "").toUpperCase(); } catch (e) { /* ignore */ }
    if (cc) return Promise.resolve(cc);
    return fetch("/cdn-cgi/trace", { cache: "no-store" }).then(function (r) { return r.text(); })
      .then(function (t) { var m = t.match(/loc=([A-Z]{2})/); return m ? m[1] : ""; }).catch(function () { return ""; });
  }
  function geoList() {
    if (!CFG.geo) return Promise.resolve(null);
    return geoCountry().then(function (cc) {
      if (!cc) return null;
      if (geoCache && geoCache.cc === cc && Date.now() - geoCache.at < CFG.geo.ttl) return geoCache;
      return fetch(CFG.geo.base + "geo/" + encodeURIComponent(cc), { mode: "cors" }).then(function (r) {
        if (!r.ok) throw new Error("geo " + r.status);
        return r.json();
      }).then(function (j) {
        var ids = {};
        arr(j && j.restricted).forEach(function (id) { ids[id] = 1; });
        return (geoCache = { cc: cc, r: ids, at: Date.now() });
      });
    });
  }
  /* EUR rate per currency code from the platform settings (crypto prices) */
  function ratesFrom(s) {
    var r = { EUR: 1 };
    arr(s && s.currencies).forEach(function (c) {
      var p = c && c.cryptoPrices;
      if (p && p.EUR && +p.EUR.rate) r[c.code] = +p.EUR.rate;
      else if (p && p.USD && +p.USD.rate && r.USD) r[c.code] = +p.USD.rate * r.USD;
    });
    if (!r.USD && r.USDT) r.USD = r.USDT;
    return r;
  }
  /* Settled sportsbook bets since Monday 00:00 UTC in one currency: stakes and payouts of settled bets */
  function weekStart() {
    var n = new Date(), d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.getTime();
  }
  function sportsWeek(cur) {
    var from = weekStart(), bets = {}, settled = {}, page = 100;
    function val(x) { var a = x && x.amount; return Math.abs(+(a && typeof a === "object" ? a.amount : a) || 0); }
    function next(off) {
      return api("POST", "/transaction/list", { offset: off, limit: page, currency: cur, type: "SPORTSBOOK" }).then(function (j) {
        var items = (j && (j.transactions || j.items)) || [], older = false;
        items.forEach(function (x) {
          if (+x.timestamp < from) { older = true; return; }
          var a = x.attributes || {}, id = a.BET_ID || a.EXTERNAL_BET_ID;
          if (!id) return;
          if (a.TYPE === "SPORTSBOOK_BET") bets[id] = (bets[id] || 0) + val(x);
          else if (a.TYPE === "SPORTSBOOK_SETTLEMENT") settled[id] = (settled[id] || 0) + val(x);
          else if (a.TYPE === "SPORTSBOOK_CANCELLATION") settled[id] = null;
        });
        if (!older && items.length === page && off < 1000) return next(off + page);
        var stake = 0, paid = 0;
        for (var k in settled) if (settled[k] != null && bets[k] != null) { stake += bets[k]; paid += settled[k]; }
        return { cur: cur, stake: stake, paid: paid };
      });
    }
    return next(0);
  }
  /* The Free Bet counts sportsbook bets in all currencies together (BP v2.54, CR v2.65): one week per visible
     currency, the header currency included. Any currency that cannot be read makes the estimate unknown (null),
     never a lower tier. */
  function sportsWeekAll(cur) {
    return siteCurrencies().then(function (l) {
      var seen = {}, list = [];
      [cur].concat(l).forEach(function (c) { var k = String(c || "").toUpperCase(); if (k && !seen[k]) { seen[k] = 1; list.push(String(c)); } });
      return Promise.all(list.map(function (c) { return soft(sportsWeek(c)); }));
    }).then(function (r) {
      return r.some(function (w) { return !w; }) ? null : r;
    });
  }

  /* Example data for previews: add ?rc-demo to the page URL */
  var demoCache = null;
  function demoData() {
    if (demoCache) return demoCache;
    var H = 3600e3, D = 24 * H, n = Date.now();
    var tpl = function (type, name, icon, prod) { return { rewardType: type, name: name, iconUrl: null, imageUrl: null, product: prod }; };
    return demoCache = {
      auth: true, cur: "USDT", demo: true,
      level: /[?&]rc-demo=bronze\b/.test(location.search) ? { currentLevel: 1, currentLevelName: "bronze", nextLevelName: "silver", nextLevelProgressionPercentage: 38 }
        : { currentLevel: 2, currentLevelName: "silver", nextLevelName: "gold", nextLevelProgressionPercentage: 64 },
      rewards: [
        { id: 1, status: "NEW", expires: n + 2 * D + 5 * H, created: n - H, nrOfFreeSpins: 50, amount: 0.2, currencyCode: "USDT", gameId: 12404, rewardTemplate: tpl("freespins", "Sweet Bonanza 1000", "Weekend_Spins_240x240_4ed90cf53a.avif", "CASINO") },
        { id: 2, status: "NEW", expires: n + 40 * 60e3, created: n - 2 * H, amount: 10, currencyCode: "USDT", rewardTemplate: tpl("freebet", "Monday Free Bet", "Weekend_Spins_240x240_4ed90cf53a.avif", "SPORTSBOOK") },
        { id: 3, status: "CLAIMED", claimTime: n - 3 * H, expires: n + 4 * D, created: n - 5 * H, nrOfFreeSpins: 20, amount: 0.4, currencyCode: "USDT", gameId: 7326, rewardTemplate: tpl("freespins", "Gates of Olympus 1000", "Weekend_Spins_240x240_4ed90cf53a.avif", "CASINO") },
        { id: 4, status: "CLAIMED", claimTime: n - 6 * D, expires: n - 2 * D, created: n - 7 * D, nrOfFreeSpins: 10, amount: 0.2, currencyCode: "USDT", rewardTemplate: tpl("freespins", "Big Bass Splash", "Weekend_Spins_240x240_4ed90cf53a.avif", "CASINO") },
        { id: 5, status: "NEW", expires: n - 3 * D, created: n - 10 * D, amount: 5, currencyCode: "USDT", rewardTemplate: tpl("freebet", "Monday Free Bet", "Weekend_Spins_240x240_4ed90cf53a.avif", "SPORTSBOOK") },
        { id: 6, status: "CLAIMED", claimTime: n - 8 * D, expires: n - D, created: n - 8 * D, amount: 42.5, currencyCode: "USDT", rewardTemplate: tpl("cash", "Cashback", "", "CASINO") },
        { id: 7, status: "CLAIMED", claimTime: n - 15 * D, expires: n - 8 * D, created: n - 15 * D, amount: 31.2, currencyCode: "USDT", rewardTemplate: tpl("cash", "Cashback", "", "CASINO") },
        { id: 8, status: "CLAIMED", claimTime: n - 11 * D, expires: n - 4 * D, created: n - 11 * D, amount: 25, currencyCode: "USDT", rewardTemplate: tpl("cash", "Cash Drop", "", "CASINO") },
        { id: 9, status: "CLAIMED", claimTime: n - 13 * D, expires: n - 6 * D, created: n - 13 * D, amount: 10, currencyCode: "USDT", rewardTemplate: tpl("freebet", "Monday Free Bet", "", "SPORTSBOOK") }
      ],
      active: [{ id: 11, status: "RUNNING", currency: "USDT", totalBonusAmount: 250, currentTurnover: 4180, turnoverRequirement: 6500, expires: n + 3 * D + 7 * H,
        bonusConfig: { type: "BOUNTY", name: "Thursday Reload 50%", summary: "Get 50% extra on your Thursday deposit up to 500 USDT. Wager the deposit and bonus 26x within 7 days. Slots contribute 100%." } }],
      offers: [{ id: 21, expires: n + 22 * H, bonusConfig: { type: "BOUNTY", name: "Weekend Boost 25%", summary: "Activate to get 25% extra on your next deposit this weekend, up to 300 USDT.", monetaryConfig: { turnoverRequirementFactor: 30 } } }],
      next: [{ bonusConfig: { type: "BOUNTY", name: "Welcome Bonus", summary: "Get a 100% match on your first deposit. Wager the bonus to release it as cash.", monetaryConfig: { turnoverRequirementFactor: 66 } } }],
      nextRewards: [],
      cbUp: [{ scheduled: n + 2 * D + 3 * H + 1234e3, amount: 18.42, payoutOngoing: false, notEligibleReason: "NONE" }],
      cbInstant: [{ id: 31, amount: 3.15, currency: "USDT", type: "RAKEBACK" }],
      bonusHist: [
        { id: 41, status: "COMPLETED", timestamp: n - 9 * D, totalBonusAmount: 100, currency: "USDT", bonusConfig: { name: "Thursday Reload 50%" } },
        { id: 42, status: "EXPIRED", timestamp: n - 20 * D, totalBonusAmount: 50, currency: "USDT", bonusConfig: { name: "Weekend Boost 25%" } }
      ],
      rates: { EUR: 1, USDT: 0.89, USD: 0.89 },
      sbWeek: { cur: "USDT", stake: 260, paid: 95 },
      geo: { cc: "NL", r: { 12404: 1 } },
      ref: CFG.referrals ? {
        uid: "DEMO42", max: 100,
        _empty: /[?&]rc-demo=empty\b/.test(location.search),
        inProgress: [{ userUid: "k3f9a2", createdDate: n - 3 * D, currentProgress: 40 }],
        completed: [{ userUid: "p8x1d0", createdDate: n - 12 * D, currentProgress: 100 }],
        inviter: { rewardStats: { totalRewards: 10, totalRewardsCurrency: "EUR", totalFreeSpins: 50 } }
      } : null
    };
  }

  /* Demo mode: apply an action to the example data instead of calling the platform */
  function demoApply(a, x) {
    var d = demoCache;
    if (a === "claim") { if (x.kind === "cash") d.cbInstant = d.cbInstant.filter(function (c) { return c.id !== x.id; }); else d.rewards.forEach(function (r) { if (r.id === x.id) { r.status = "CLAIMED"; r.claimTime = Date.now(); } }); }
    else if (a === "cancel") { d.active = d.active.filter(function (b) { return b.id !== x.id; }); x.status = "CANCELED"; x.timestamp = Date.now(); d.bonusHist.unshift(x); }
    else if (a === "decline") d.offers = d.offers.filter(function (o) { return o.id !== x.id; });
    else if (a === "activate") { d.offers = d.offers.filter(function (o) { return o.id !== x.id; }); d.active.push({ id: x.id + 100, status: "RUNNING", currency: "USDT", totalBonusAmount: 75, currentTurnover: 0, turnoverRequirement: 2250, expires: Date.now() + 7 * 864e5, bonusConfig: x.bonusConfig }); }
  }

  /* ---------- Helpers ---------- */
  function trName(obj, field) {
    if (!obj) return "";
    var l = lang(), tr = obj.translations || [];
    for (var i = 0; i < tr.length; i++) if (tr[i] && tr[i].language === l && tr[i][field]) return tr[i][field];
    return obj[field] || "";
  }
  function cleanGame(n) { return String(n || "").replace(/^[^-]{2,30}\s-\s/, ""); }
  function money(v, cur) {
    v = +v || 0;
    var dp = v !== 0 && Math.abs(v) < 1 ? 4 : 2;
    var s;
    try { s = v.toLocaleString(lang(), { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: dp }); } catch (e) { s = v.toFixed(2); }
    return s + (cur ? " " + cur : "");
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function split(sec) { return [Math.floor(sec / 86400), Math.floor(sec % 86400 / 3600), Math.floor(sec % 3600 / 60), sec % 60]; }
  function left(ts) { return Math.max(0, Math.floor((ts - Date.now()) / 1000)); }
  function fmtLeft(sec) { var p = split(sec); return p[0] > 0 ? p[0] + "d " + pad(p[1]) + "h" : p[1] > 0 ? p[1] + "h " + pad(p[2]) + "m" : pad(p[2]) + ":" + pad(p[3]); }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleDateString(lang(), { day: "numeric", month: "short", year: new Date(ts).getFullYear() !== new Date().getFullYear() ? "numeric" : undefined }); } catch (e) { return new Date(ts).toDateString(); }
  }
  function fmtWhen(ts) {
    var d = new Date(ts), now = new Date(), tm;
    try { tm = d.toLocaleTimeString(lang(), { hour: "2-digit", minute: "2-digit" }); } catch (e) { tm = pad(d.getHours()) + ":" + pad(d.getMinutes()); }
    var day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var dd = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - day0) / 864e5);
    var dn;
    if (dd === 0) dn = t("today");
    else if (dd === 1) dn = t("tomorrow");
    else { try { dn = d.toLocaleDateString(lang(), { weekday: "long" }); } catch (e) { dn = d.toDateString().slice(0, 3); } dn = dn.charAt(0).toUpperCase() + dn.slice(1); }
    return dn + " " + tm;
  }
  function nextUtc(w) {
    var n = new Date(), d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), w.daily != null ? w.daily : w.hour, 0, 0));
    if (w.daily != null) { if (d <= n) d.setUTCDate(d.getUTCDate() + 1); }
    else { d.setUTCDate(d.getUTCDate() + (w.dow - d.getUTCDay() + 7) % 7); if (d <= n) d.setUTCDate(d.getUTCDate() + 7); }
    return d.getTime();
  }
  function rType(r) {
    var x = String((r.rewardTemplate && r.rewardTemplate.rewardType) || r.type || "").toLowerCase();
    if (/spin/.test(x)) return "freespins";
    if (/bet/.test(x)) return "freebet";
    if (/rake/.test(x)) return "rakeback";
    if (x === "cash") return "cash";
    if (/cash/.test(x)) return "cashback";
    return "reward";
  }
  /* label key per reward type ("cash" rewards use the generic "Reward" label) */
  function typeLabel(x) { return t(x === "cash" ? "reward" : x); }
  var TYPE_ICON = { cash: "coin", freespins: "spin", freebet: "p_freebet", cashback: "p_cashback", rakeback: "p_rakeback", reward: "gift", bonus: "p_reload" };
  function fire(el) { if (el) { try { el.click(); } catch (e) { /* ignore */ } } }
  function go(href) {
    try { history.pushState({}, "", href); window.dispatchEvent(new PopStateEvent("popstate", { state: {} })); window.scrollTo(0, 0); }
    catch (e) { location.assign(href); }
  }
  function L(p) { return "/" + lang() + p; }
  function openDeposit() { var b = document.querySelector(".top-deposit"); if (b) fire(b); else go(L("/account/deposit")); }
  function openLogin() {
    var b = document.querySelector(".top-login, .login-button, .btn-login, [data-testid='login-button'], [data-testid='header-login']");
    if (!b) { var all = document.querySelectorAll("header button, header a, .top-menu button, .top-menu a"); for (var i = 0; i < all.length; i++) if (/log\s?in|sign\s?in/i.test(all[i].className + " " + all[i].textContent)) { b = all[i]; break; } }
    if (b) fire(b); else go(L("/?login=true"));
  }
  /* Nova's side menu (nova-side-menu) shows the player's raffle tickets. The page can hold more than one: on 20 Oct the
     first was a hidden, collapsed copy with an empty button, so taking the first one showed 0 tickets while the left
     menu (which skips collapsed ones) showed 5. Skip collapsed copies and prefer one that actually shows a count. */
  function readRaffle() {
    var ws = document.querySelectorAll("nova-side-menu"), first = null;
    for (var i = 0; i < ws.length; i++) {
      if (ws[i].getAttribute("collapsed") === "true") continue;
      var r = ws[i].shadowRoot, btn = r && r.querySelector(".nova-sm-button");
      if (!btn) continue;
      var spans = btn.querySelectorAll("span"), count = "";
      for (var k = spans.length - 1; k >= 0; k--) { var s = txt(spans[k]); if (/^\d+$/.test(s)) { count = s; break; } }
      var rf = { prize: txt(r.querySelector(".font-heading")), title: txt(r.querySelector(".font-title")), count: count || "0", el: btn };
      if (count) return rf;
      if (!first) first = rf;
    }
    return first;
  }

  /* ---------- Model ---------- */
  var CLAIMED_TOP_MS = 3600000;
  function build(d) {
    var now = Date.now(), m = { ready: [], hist: [], active: [], offers: [], next: [], cb: null };
    d.rewards.forEach(function (r) {
      if (r.removed) return;
      var live = !r.expires || r.expires > now;
      var it = {
        kind: "reward", id: r.id, type: rType(r), status: r.status, expires: r.expires, live: live,
        /* v2.41 / v2.55: a sportsbook free bet is always "Sportsbook Free Bet", never the template (CRM config) name */
        name: rType(r) === "freebet" ? t("sbFreeBet") : (rType(r) === "freespins" && gameNames[gameIdOf(r)]) || cleanGame(trName(r.rewardTemplate, "name") || (r.rewardTemplate && r.rewardTemplate.description)) || typeLabel(rType(r)),
        img: r.rewardTemplate && (r.rewardTemplate.iconUrl || r.rewardTemplate.imageUrl), img2: r.rewardTemplate && r.rewardTemplate.imageUrl,
        spins: r.nrOfFreeSpins, amount: r.amount, tpl: r.rewardTemplate ? +r.rewardTemplate.defaultAmount || 0 : 0, cur: r.currencyCode || d.cur, gameId: r.gameId || (r.rewardTemplate && r.rewardTemplate.defaultCasinoGameId),
        ts: r.claimTime || r.created || r.expires
      };
      /* claimed free spins and free bets stay on top for an hour after the claim (Play now right there), then go to
         History: the list does not say whether they were played, and played ones looked claimable (v2.27) */
      var fresh = r.status === "CLAIMED" && (it.type === "freespins" || it.type === "freebet") && +r.claimTime > 0 && now - r.claimTime < CLAIMED_TOP_MS;
      if (live && (r.status === "NEW" || fresh)) m.ready.push(it); else m.hist.push(it);
    });
    d.cbInstant.forEach(function (c) {
      if (c && c.id != null && +c.amount > 0) m.ready.push({ kind: "cash", id: c.id, type: /rake/i.test(c.type || "") ? "rakeback" : "cashback", status: "NEW", live: true, amount: c.amount, cur: c.currency || c.currencyCode || d.cur, expires: c.expires || null, name: t(/rake/i.test(c.type || "") ? "rakeback" : "cashback") });
    });
    /* NEW first (soonest expiry first), then claimed */
    m.ready.sort(function (a, b) { return (a.status === "NEW" ? 0 : 1) - (b.status === "NEW" ? 0 : 1) || (a.expires || 9e15) - (b.expires || 9e15); });
    d.bonusHist.forEach(function (b) {
      if (b.status === "RUNNING") return;
      m.hist.push({ kind: "bonus", type: "bonus", status: b.status, name: trName(b.bonusConfig, "name") || t("bonus"), amount: b.totalBonusAmount, cur: b.currency, ts: b.timestamp || b.expires });
    });
    m.hist.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    /* history categories and lifetime totals (in EUR) */
    var rates = d.rates || { EUR: 1 };
    function eur(v, cur) { var r = rates[String(cur || "").toUpperCase()]; return r ? (+v || 0) * r : null; }
    function catOf(x) {
      if (x.kind === "bonus") return CFG.reloadMatch.test(x.name || "") ? "reload" : "manual";
      if (x.type === "freespins") return "freespins";
      if (x.type === "freebet") return "freebets";
      if (x.type === "cashback" || x.type === "rakeback" || CFG.cashbackMatch.test(x.name || "")) return "cashback";
      return "cash";
    }
    m.totals = {};
    CFG.totals.forEach(function (k) { m.totals[k] = { n: 0, eur: 0, spins: 0, miss: 0 }; });
    function add(x, amount) {
      var c = m.totals[x.cat];
      if (!c) return;
      c.n++;
      if (x.cat === "freespins") c.spins += +x.spins || 0;
      var e = eur(amount, x.cur);
      if (e == null) c.miss++; else c.eur += e;
    }
    m.hist.forEach(function (h) {
      h.cat = catOf(h);
      if (h.kind === "bonus" || h.status === "CLAIMED") add(h, h.type === "freespins" ? (+h.spins || 0) * (+h.amount || 0) : h.amount);
    });
    m.ready.forEach(function (it) { if (it.status === "CLAIMED") { it.cat = catOf(it); add(it, it.type === "freespins" ? (+it.spins || 0) * (+it.amount || 0) : it.amount); } });
    d.active.forEach(function (b) { var x = { kind: "bonus", name: trName(b.bonusConfig, "name"), cur: b.currency }; x.cat = catOf(x); add(x, b.totalBonusAmount); });
    /* Monday Free Bet: estimated tier from this week's settled sportsbook bets */
    var w = d.sbWeek;
    if (w) {
      /* net loss of all currencies together, in EUR; a currency with bets but no rate makes it unknown */
      var net = 0;
      [].concat(w).forEach(function (x) { if (net == null || !x || (!x.stake && !x.paid)) return; var e = eur(x.stake - x.paid, x.cur); net = e == null ? null : net + e; });
      var loss = net == null ? null : Math.max(0, net);
      var tier = 0;
      CFG.mondayFreeBet.tiers.forEach(function (tr, i) { if (loss != null && loss >= tr[0]) tier = i + 1; });
      m.mfb = { tier: tier, loss: loss, bet: tier ? CFG.mondayFreeBet.tiers[tier - 1][1] : 0 };
    } else m.mfb = null;
    m.active = d.active;
    m.offers = d.offers;
    m.next = d.next.concat(d.nextRewards);
    var up = d.cbUp.filter(function (c) { return c && c.scheduled; }).sort(function (a, b) { return a.scheduled - b.scheduled; })[0];
    m.cb = up ? { ts: up.scheduled, amount: up.amount, cur: up.currency || up.currencyCode || "EUR", ongoing: up.payoutOngoing, reason: up.notEligibleReason, real: true } : { ts: nextUtc({ dow: CFG.cashbackMock.dow, hour: CFG.cashbackMock.hour }), real: false };
    m.ready.forEach(function (x) { x.geo = !!(x.type === "freespins" && x.gameId && d.geo && d.geo.r && d.geo.r[x.gameId]); });
    m.ready = m.ready.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return (a[0].geo - b[0].geo) || (a[1] - b[1]); }).map(function (p) { return p[0]; });
    m.readyCount = m.ready.filter(function (x) { return x.status === "NEW" && !x.geo; }).length;
    return m;
  }

  /* ---------- Component ---------- */
  function mount(el) {
    var host = document.createElement("bp-reward-center");
    var root = host.attachShadow({ mode: "open" });
    root.addEventListener("error", function (e) {
      var i = e.target;
      if (!i || i.tagName !== "IMG" || !i.parentNode || !i.parentNode.classList || !i.parentNode.classList.contains("thumb")) return;
      var a = i.getAttribute("data-alt");
      if (a) { i.removeAttribute("data-alt"); i.src = a; } else i.parentNode.removeChild(i);
    }, true);
    root.innerHTML = "<style>" + CSS + '</style><div class="rc"></div><div class="toast" role="status"></div>';
    el.innerHTML = "";
    el.appendChild(host);
    var box = root.querySelector(".rc"), toastEl = root.querySelector(".toast");
    var data = null, model = null, err = false, timer = null, toastT = null;
    function myTier() {
      var lv = data && data.level, nm = lv && lv.currentLevelName && lv.currentLevelName !== "none" ? String(lv.currentLevelName).toLowerCase() : "";
      return TIERS.indexOf(nm);
    }
    /* Invite a friend terms pop-up (v2.27): texts refTermsH / refTermsX; closes on the X, the backdrop, Escape and navigation */
    var termsEl = null;
    function closeTerms() {
      if (!termsEl) return;
      var h = termsEl; termsEl = null;
      document.removeEventListener("keydown", termsKey, true);
      window.removeEventListener("popstate", closeTerms);
      if (h.parentNode) h.parentNode.removeChild(h);
    }
    function termsKey(e) { if (e.key === "Escape") { e.stopPropagation(); closeTerms(); } }
    function openTerms() {
      closeTerms();
      var h = document.createElement("bp-rc-terms"), sr = h.attachShadow({ mode: "open" });
      var vip = L("/promo/" + CFG.vipSlug + "/"), ru = esc((CFG.refer && CFG.refer.url) || "");
      var body = esc(t("refTermsX", refP())).split(/\n\s*\n/).map(function (p) {
        p = p.replace(/^(\d+\.\s[^.。]+[.。])/, "<b>$1</b>");
        return "<p>" + (ru ? p.split(ru).join('<a href="' + esc(vip) + '">' + ru.replace(/^https:\/\//, "") + "</a>") : p) + "</p>";
      }).join("");
      sr.innerHTML = "<style>" + TMCSS + '</style><div class="tm" dir="' + (lang() === "ar" ? "rtl" : "ltr") + '"><div class="tm-c" role="dialog" aria-modal="true" aria-label="' + esc(t("refTermsH")) + '">' +
        '<div class="tm-h"><h3>' + esc(t("refTermsH")) + '</h3><button class="tm-x" type="button" aria-label="' + esc(t("hide")) + '">' + svg('<path d="M6 6l12 12M18 6 6 18"/>') + "</button></div>" +
        '<div class="tm-b">' + body + "</div></div></div>";
      var tm = sr.querySelector(".tm");
      tm.addEventListener("click", function (e) {
        var a = e.target.closest ? e.target.closest("a") : null;
        if (a) { e.preventDefault(); closeTerms(); go(vip); }
        else if (e.target === tm || (e.target.closest && e.target.closest(".tm-x"))) closeTerms();
      });
      document.body.appendChild(h);
      termsEl = h;
      document.addEventListener("keydown", termsKey, true);
      window.addEventListener("popstate", closeTerms);
      void tm.offsetWidth; tm.classList.add("on");
      try { sr.querySelector(".tm-x").focus({ preventScroll: true }); } catch (x) { /* ignore */ }
    }
    /* v2.43: a bonus's terms in the same pop-up, with a Deposit button (the "On your next deposit" card) */
    function termsBody(raw) {
      raw = String(raw || "").trim();
      if (!raw) return "";
      if (!/<[a-z][^>]*>/i.test(raw)) {
        return raw.split(/\n\s*\n/).map(function (p) {
          var ls = p.split(/\n/).filter(function (l) { return l.trim(); });
          if (ls.length > 1 && ls.every(function (l) { return /^\s*([-•*]|\d+[.)])\s+/.test(l); })) {
            return "<ul>" + ls.map(function (l) { return "<li>" + esc(l.replace(/^\s*([-•*]|\d+[.)])\s+/, "")) + "</li>"; }).join("") + "</ul>";
          }
          return "<p>" + ls.map(esc).join("<br>") + "</p>";
        }).join("");
      }
      var doc;
      try { doc = new DOMParser().parseFromString(raw, "text/html"); } catch (e) { return "<p>" + esc(strip(raw)) + "</p>"; }
      function clean(n) {
        var o = "";
        for (var c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3) { o += esc(c.nodeValue); continue; }
          if (c.nodeType !== 1) continue;
          var tg = c.tagName.toLowerCase();
          if (/^(script|style|img|svg|iframe|object|embed|video|audio|form|input|button|template|noscript)$/.test(tg)) continue;
          if (tg === "br") { o += "<br>"; continue; }
          var inner = clean(c);
          if (!inner.replace(/<br>|\s|&nbsp;/g, "")) continue;
          if (/^(p|ul|ol|li)$/.test(tg)) o += "<" + tg + ">" + inner + "</" + tg + ">";
          else if (/^(b|strong)$/.test(tg)) o += "<b>" + inner + "</b>";
          else if (/^(i|em)$/.test(tg)) o += "<i>" + inner + "</i>";
          else if (/^h[1-6]$/.test(tg)) o += "<h4>" + inner + "</h4>";
          else if (/^(div|section|article|tr|blockquote)$/.test(tg)) o += "<p>" + inner + "</p>";
          else o += inner;
        }
        return o;
      }
      var h = clean(doc.body).replace(/<p>\s*<\/p>/g, "");
      return h || "<p>" + esc(strip(raw)) + "</p>";
    }
    /* v2.46 (RW, 18 Nov 2026): the old claim page's depth in the terms pop-up: general terms and the included games */
    var BTG = { cg: {}, cat: null };
    function btKind(n) { return model && model.active.indexOf(n) > -1 ? "active" : model && model.offers.indexOf(n) > -1 ? "offer" : "next"; }
    function btDate(v) {
      var d = typeof v === "number" ? v : Date.parse(v || "");
      if (isNaN(d)) return "";
      try { return new Date(d).toLocaleString(lang(), { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return new Date(d).toISOString().slice(0, 16).replace("T", " "); }
    }
    function btRow(k, v, sub) { return '<div class="tg-r"><span>' + esc(k) + "</span><b>" + esc(v) + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</b></div>"; }
    function btPct(f) { return f == null || f === "" || isNaN(+f) ? "N/A" : money(Math.round(+f * 1000000) / 10000) + "%"; }
    function termsDetail(n) {
      var c = n.bonusConfig || n.rewardTemplate || n, mc = c.monetaryConfig || {}, cur = n.currency || mc.currencyCode || "", kind = btKind(n);
      var fx = +mc.turnoverRequirementFactor || 0, ty = String(c.type || "").toUpperCase(), rows = "";
      if (ty === "PARACHUTE") rows += btRow(t("btType"), t("btParachute"), t("btParachuteD"));
      else if (ty === "BOUNTY") rows += btRow(t("btType"), t("btBounty"), t("btBountyD"));
      var amt = kind === "active" ? +n.totalBonusAmount : +(n.amount || n.totalBonusAmount) || 0;
      if (amt > 0) rows += btRow(t("btAmount"), money(amt, cur));
      else if (kind !== "active" && +mc.awardAmountFraction > 0) rows += btRow(t("btAmount"), t("btPctDep", { p: money(Math.round(+mc.awardAmountFraction * 10000) / 100) }));
      if (kind !== "active" && +mc.minInputAmount > 0) rows += btRow(t("btMinDep"), money(mc.minInputAmount, cur));
      if (kind !== "active" && +mc.maxInputAmount > 0) rows += btRow(t("btMaxDep"), money(mc.maxInputAmount, cur));
      var req = +n.turnoverRequirement || 0;
      if (req > 0) rows += btRow(t("btWager"), money(req, cur) + (fx ? " (" + money(fx) + "x)" : ""));
      else if (fx) rows += btRow(t("btWager"), money(fx) + "x");
      if (+mc.maxWagerAmount > 0) rows += btRow(t("btMaxBet"), money(mc.maxWagerAmount, cur));
      if (kind !== "active" && +c.expiresAfterDays > 0) rows += btRow(t("btDays"), String(c.expiresAfterDays));
      var ex = kind === "next" ? "" : btDate(n.expires);
      if (ex) rows += btRow(t("btExpires"), ex);
      var out = rows ? '<div class="tg"><h4 class="tg-h">' + esc(t("btGeneral")) + "</h4>" + rows + "</div>" : "";
      var tc = c.turnoverContributions, L = tc && Array.isArray(tc.contributions) ? tc.contributions : [];
      if (L.length) out += '<div class="tg"><h4 class="tg-h">' + esc(t("btGames")) + "</h4>" + L.map(function (x) {
        var p = String(x.product || "").toUpperCase(), r = btRow(t("btContrib"), btPct(x.contributionFactor));
        if (p === "SPORTSBOOK" || p === "RACING") {
          if (x.minOdds != null || x.maxOdds != null) r += btRow(t("btOdds"), t("btOddsV", { a: x.minOdds != null ? x.minOdds : "-", b: x.maxOdds != null ? x.maxOdds : "-" }));
          r += btRow(t("btLive"), t(x.liveBetting ? "btYes" : "btNo")) + btRow(t("btPre"), t(x.preMatchBetting ? "btYes" : "btNo"));
        }
        var gm = p === "CASINO" && c.id != null && x.id != null ? '<div class="tg-gm" data-cg="' + esc(c.id) + '" data-ct="' + esc(x.id) + '">' + esc(t("btLoading")) + "</div>" : "";
        return '<div class="tg-c"><span class="tg-i">' + (p === "CASINO" ? IC.casino : p === "SPORTSBOOK" || p === "RACING" ? IC.sports : IC.coin) + '</span><div class="tg-cb"><h5 class="tg-t">' +
          esc(trName(x, "description") || x.description || x.name || p) + "</h5>" + r + gm + "</div></div>";
      }).join("") + "</div>";
      return out;
    }
    function btCg(id) {
      if (DEMO) return Promise.resolve(null);
      return BTG.cg[id] || (BTG.cg[id] = api("GET", "/bonus/casino-games/" + encodeURIComponent(id)).catch(function () { delete BTG.cg[id]; return null; }));
    }
    function btCat() {
      if (!CFG.gameCatalog) return Promise.resolve(null);
      return BTG.cat || (BTG.cat = fetch(CFG.gameCatalog).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var m = {};
        ((j && j.games) || []).forEach(function (g) { if (g && g.id != null && g.name) m[g.id] = [String(g.name), +g.uap || 0]; });
        return m;
      }).catch(function () { BTG.cat = null; return null; }));
    }
    function btFill(sr) {
      var els = sr.querySelectorAll("[data-cg]");
      if (!els.length) return;
      Promise.all([btCg(els[0].getAttribute("data-cg")), btCat()]).then(function (r) {
        var map = r[0], cat = r[1];
        Array.prototype.forEach.call(els, function (el) {
          var ids = map && map[el.getAttribute("data-ct")];
          if (!Array.isArray(ids) || !ids.length) { el.remove(); return; }
          var g = cat ? ids.map(function (id) { return cat[id]; }).filter(Boolean) : [];
          var nn = g.length || ids.length, h = '<span class="tg-n">' + esc(t("btNGames", { n: money(nn) })) + "</span>";
          if (g.length) {
            var top = g.slice().sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8).map(function (x) { return x[0]; });
            h += ' · <span class="tg-p">' + esc(top.join(", ")) + (g.length > 8 ? "…" : "") + "</span>";
            if (g.length > 8) {
              var all = g.map(function (x) { return x[0]; }).sort(function (a, b) { return a.localeCompare(b); });
              h += '<button class="tg-all" type="button" data-a="' + esc(t("btShowAll", { n: money(g.length) })) + '" data-l="' + esc(t("btShowLess")) + '">' + esc(t("btShowAll", { n: money(g.length) })) + "</button>" +
                '<div class="tg-l">' + esc(all.join(", ")) + "</div>";
            }
          }
          el.innerHTML = h;
        });
      });
    }
    function openBonusTerms(n, foot) {
      closeTerms();
      var c = n.bonusConfig || n.rewardTemplate || n, mc = c.monetaryConfig || {};
      var name = trName(c, "name") || t("bonus"), sum = strip(trName(c, "summary")), desc = trName(c, "description");
      var body = termsBody(desc), ds = strip(desc);
      if (sum && (!ds || ds.indexOf(sum) < 0)) body = '<p class="tm-lead">' + esc(sum) + "</p>" + body;
      body += termsDetail(n); /* v2.46 */
      if (!body) return;
      var h = document.createElement("bp-rc-terms"), sr = h.attachShadow({ mode: "open" });
      sr.innerHTML = "<style>" + TMCSS + '</style><div class="tm" dir="' + (lang() === "ar" ? "rtl" : "ltr") + '"><div class="tm-c" role="dialog" aria-modal="true" aria-label="' + esc(name + " - " + t("terms")) + '">' +
        '<div class="tm-h"><div class="tm-t"><span class="tm-k">' + esc(t("terms")) + "</span><h3>" + esc(name) + "</h3>" +
        (mc.turnoverRequirementFactor ? '<span class="tm-v">' + esc(mc.turnoverRequirementFactor + "x") + "</span>" : "") + "</div>" +
        '<button class="tm-x" type="button" aria-label="' + esc(t("hide")) + '">' + svg('<path d="M6 6l12 12M18 6 6 18"/>') + "</button></div>" +
        '<div class="tm-b">' + body + "</div>" +
        (foot === null ? "" : '<div class="tm-f"><button class="tm-d" type="button">' + esc(foot ? foot.label : t("deposit")) + "</button></div>") + "</div></div>";
      var tm = sr.querySelector(".tm");
      tm.addEventListener("click", function (e) {
        var ga = e.target.closest && e.target.closest(".tg-all");
        if (ga) { var gw = ga.parentNode, op = gw.classList.toggle("open"); ga.textContent = ga.getAttribute(op ? "data-l" : "data-a"); return; }
        if (e.target.closest && e.target.closest(".tm-d")) { closeTerms(); if (foot) foot.go(); else openDeposit(); }
        else if (e.target === tm || (e.target.closest && e.target.closest(".tm-x"))) closeTerms();
      });
      document.body.appendChild(h);
      btFill(sr); /* v2.46 */
      termsEl = h;
      document.addEventListener("keydown", termsKey, true);
      window.addEventListener("popstate", closeTerms);
      void tm.offsetWidth; tm.classList.add("on");
      try { sr.querySelector(".tm-x").focus({ preventScroll: true }); } catch (x) { /* ignore */ }
    }
    var ui = { terms: {}, confirm: {}, busy: {}, histF: "all", histN: CFG.historyPageSize, closed: {}, just: {}, played: {}, errs: {}, tab: "claim" };
    try { ui.closed = JSON.parse(sessionStorage.getItem("bpRcClosed") || "{}"); } catch (e) { /* ignore */ }

    function toast(msg, bad) {
      toastEl.innerHTML = (bad ? IC.info : IC.check) + "<span>" + esc(msg) + "</span>";
      toastEl.classList.toggle("bad", !!bad);
      toastEl.classList.add("on");
      clearTimeout(toastT);
      toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
    }

    /* claimed free spins and free bets (Nano never marks them used): To claim keeps one only right after it was claimed
       in this visit, until its Play now is pressed; otherwise it is in History (RW, Jonathan 11 Nov) */
    function spent() {
      var gone = model.ready.filter(function (x) { var k = x.kind + x.id; return x.status === "CLAIMED" && !(ui.just[k] && !ui.played[k]); });
      if (!gone.length) return;
      model.ready = model.ready.filter(function (x) { return gone.indexOf(x) < 0; });
      model.hist = model.hist.concat(gone).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    }

    /* Sportsbook Welcome Offer progress (v2.26): the last good answer of CFG.sbWelcome.source, or null */
    var sbw = { d: null, busy: false, init: false };
    function refresh(quiet) {
      if (!quiet && !data) render();
      return load().then(function (d) {
        if (quiet && !d.auth && data && data.auth && document.querySelector(".loggedinContainer")) { ui.cf = true; render(); return; }
        data = d; err = false; ui.cf = false; model = d.auth ? build(d) : null;
        if (model) spent();
        if (model && !sbw.init) { sbw.init = true; sbwFetch(); }
        /* rewards keep their place for the session (a claimed card stays where it was); new ones go last */
        if (model) { var po = ui.pos || (ui.pos = {}), base = Object.keys(po).length; model.ready.forEach(function (x, j) { var key = x.kind + x.id; if (po[key] == null) po[key] = base + j; }); model.ready.sort(function (a, b) { return po[a.kind + a.id] - po[b.kind + b.id]; }); }
        render();
        /* v2.49: deposit rewards in the other currencies, added when they arrive */
        if (model && d.more) d.more.then(function (x) {
          if (data !== d || !model) return;
          var seen = {};
          model.next.forEach(function (n) { seen[nextKey(n)] = 1; });
          var add = x.filter(function (n) { var k = nextKey(n); if (!n || seen[k]) return false; seen[k] = 1; return true; });
          if (add.length) { model.next = model.next.concat(add); render(); }
        }).catch(function () { /* the header currency's list stays */ });
      }).catch(function (e) { err = true; ui.cf = !!(e && e.cf); if (!data || ui.cf) render(); });
    }

    /* ---- section renderers ---- */
    var TIER_ART = CFG.tierArt || {};
    function vipCard(bare) {
      var lv = data && data.level, pct = lv ? Math.max(0, Math.min(100, Math.round(lv.nextLevelProgressionPercentage || 0))) : 0;
      var name = lv && lv.currentLevelName && lv.currentLevelName !== "none" ? String(lv.currentLevelName).toLowerCase() : "";
      var cap = function (s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); };
      var art = TIER_ART[name] || TIER_ART[String((lv && lv.nextLevelName) || "bronze").toLowerCase()] || TIER_ART.bronze;
      var vip = lv ? '<div class="vipc">' + (art ? '<img src="' + esc(art) + '" alt=""' + (name ? "" : ' class="dim"') + ">" : "<span></span>") +
        '<div class="vipc-h"><b>' + esc(name ? cap(name) : t("noTier")) + "</b>" + (name && lv.currentLevel ? "<span>" + esc(t("tierN", { n: lv.currentLevel })) + "</span>" : "") + "</div>" +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="vipc-f">' + (lv.nextLevelName ? "<span><b>" + pct + "%</b> " + esc(t("toNext", { x: cap(lv.nextLevelName) })) + "</span>" : "<span>" + esc(t("maxLvl")) + "</span>") +
        (bare ? "" : '<button class="lnk" type="button" data-act="vip">' + esc(t("vipClub")) + IC.chevr + "</button>") + "</div></div>" : "";
      return vip;
    }
    function hero() {
      var vip = vipCard();
      return '<section class="hero"><div><div class="hero-t"><span class="hero-i">' + IC.chest + "</span><h2>" + esc(t("title")) + "</h2></div><p>" + esc(t("sub")) + "</p></div>" + vip + "</section>";
    }
    var TABS = ["claim", "offers", "active", "upcoming", "vip", "refer", "history"];
    /* phones (v2.32 / v2.47, RW 13 Nov 2026): this order and the short labels tabm_* */
    var TABS_M = ["claim", "active", "offers", "refer", "upcoming", "vip", "history"];
    function tabCount(k) {
      if (k === "claim") { var n = model.readyCount + (narrow() ? 0 : model.offers.length); return n ? '<span class="n hot">' + n + "</span>" : ""; }
      if (k === "offers") { var o = model.offers.length; return o ? '<span class="n hot">' + o + "</span>" : ""; }
      if (k === "active") { var a = model.active.length + (sbwOn() ? 1 : 0); return a ? '<span class="n">' + a + "</span>" : ""; }
      if (k === "upcoming") return '<span class="n cd" data-cd="' + model.cb.ts + '">' + fmtLeft(left(model.cb.ts)) + "</span>";
      if (k === "refer" && data.ref && refMax() && !refLocked()) return '<span class="n">' + (data.ref.completed.length + data.ref.inProgress.length) + "/" + refMax() + "</span>";
      return "";
    }
    var TAB_ICON = { claim: "gift", offers: "star", active: "bolt", upcoming: "clock", vip: "vip", refer: "users", history: "hist" };
    function tabs() {
      return '<div class="tabw"><nav class="tabs" role="tablist">' + (narrow() ? TABS_M : TABS).filter(function (k) { return k !== "refer" || (CFG.referrals && data.ref); }).map(function (k) {
        return '<button class="tab' + (ui.tab === k ? " on" : "") + '" type="button" role="tab" aria-selected="' + (ui.tab === k) + '" data-act="tab" data-t="' + k + '">' + IC[TAB_ICON[k]] + "<span>" + esc(t(narrow() && (k === "claim" || k === "offers" || k === "vip") ? "tabm_" + k : k === "vip" ? "vipClub" : k === "offers" ? "offers" : "tab_" + k)) + "</span>" + tabCount(k) + "</button>";
      }).join("") + '</nav><span class="tnext" aria-hidden="true">' + IC.chevr + '</span><span class="tdots" aria-hidden="true"></span></div>';
    }
    /* page dots under the tabs (v2.32 / v2.47): one per screenful when the bar scrolls sideways */
    function tabDots(n) {
      var w = n.parentNode, d = w && w.querySelector(".tdots"); if (!d) return;
      var max = n.scrollWidth - n.clientWidth, pages = max > 6 ? Math.ceil(n.scrollWidth / n.clientWidth) : 0;
      w.classList.toggle("tdon", pages > 1); w.classList.toggle("tmore", max > 6 && n.scrollLeft <= 6);
      if (d.childElementCount !== pages) d.innerHTML = new Array(pages + 1).join("<i></i>");
      var p = pages > 1 ? Math.round(n.scrollLeft / max * (pages - 1)) : 0;
      for (var i = 0; i < d.children.length; i++) d.children[i].className = i === p ? "on" : "";
    }
    function ph(title, count) { return '<div class="ph"><h3>' + esc(title) + "</h3>" + (count ? '<span class="cnt">' + count + "</span>" : "") + "</div>"; }
    function secHead(key, icon, title, count) {
      return '<div class="sec-h"><span class="hi">' + icon + "</span><h3>" + esc(title) + "</h3>" +
        (count != null ? '<span class="cnt' + (count ? "" : " z") + '">' + count + "</span>" : "") +
        '<button class="tog" type="button" data-act="fold" data-k="' + key + '" aria-label="' + esc(title) + '">' + IC.chev + "</button></div>";
    }
    function sec(key, icon, title, count, body) {
      return '<section class="sec' + (ui.closed[key] ? " closed" : "") + '" data-sec="' + key + '">' + secHead(key, icon, title, count) + '<div class="sec-b">' + body + "</div></section>";
    }
    function expChip(ts) {
      if (!ts) return "";
      var s = left(ts);
      return '<span class="chip' + (s < CFG.soonSeconds ? " soon" : "") + '" data-cd="' + ts + '" data-soon="1">' + IC.clock + "<span>" + fmtLeft(s) + "</span></span>";
    }
    /* v2.44: an image address without a host gets the media host; the type icon stays behind the image and shows
       when no image loads (the error listener on the shadow root tries data-alt first, then removes the image) */
    function imgU(u) {
      u = String(u || "").trim();
      if (!u) return "";
      if (/^https?:\/\//i.test(u)) return u;
      if (/^\/\//.test(u)) return "https:" + u;
      if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return "";
      return "https://d3ec3n7kizfkuy.cloudfront.net/" + u.replace(/^\/+/, "");
    }
    function imgTag(img, alt) {
      var a = imgU(img), b2 = imgU(alt);
      if (!a) { a = b2; b2 = ""; }
      return a ? '<img src="' + esc(a) + '"' + (b2 && b2 !== a ? ' data-alt="' + esc(b2) + '"' : "") + ' alt="" loading="lazy">' : "";
    }
    function thumb(img, type, alt) {
      return '<span class="thumb">' + imgTag(img, alt) + (IC[TYPE_ICON[type]] || IC.gift) + "</span>";
    }
    function errLine(k) {
      var e = ui.errs[k];
      if (!e) return "";
      return '<div class="err">' + esc(t("actErr")) + (e.info ? '<small class="err-why">' + esc(e.info) + "</small>" : "") + "</div>";
    }
    function geoThumb(img, type) {
      return '<span class="thumb">' + imgTag(img) + (IC[TYPE_ICON[type]] || IC.gift) +
        '<span class="gl" title="' + esc(t("geoTag")) + '"><img src="' + esc(CFG.geo.icon) + '" alt="" aria-hidden="true"></span></span>';
    }
    function spinVal(it) {
      var r = (data && data.rates) || {}, c = String(it.cur || ""), k = r[c] != null ? c : Object.keys(r).filter(function (x) { return x.toUpperCase() === c.toUpperCase(); })[0];
      if (!k || !(+it.amount > 0)) return t("perSpin", { v: money(it.amount, it.cur) });
      /* USD, as the game shows it: the campaign value (template amount) unless the credit is clearly worth more */
      if (!r.USD) return t("perSpin", { v: money(it.amount, it.cur) });
      var v = +it.amount * r[k] / r.USD, tpl = +it.tpl || 0, s;
      if (tpl && Math.abs(v - tpl) / tpl <= 0.3) v = tpl;
      try { s = v.toLocaleString(lang(), { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }); } catch (e) { s = "$" + v.toFixed(2); }
      return t("perSpin", { v: s });
    }
    function rewardCard(it, i) {
      if (it.geo) {
        var gNew = it.status === "NEW", gVal;
        if (it.type === "freespins") gVal = "<b>" + esc(t("spinsN", { n: it.spins || 0 })) + "</b>" + (it.amount ? "<br>" + esc(spinVal(it)) : "");
        else gVal = "<b>" + esc(money(it.amount, it.cur)) + "</b>";
        return '<article class="rc-card geo" title="' + esc(t("geoBody")) + '">' +
          '<div class="rc-top">' + geoThumb(it.img, it.type) + '<div class="rc-m"><span class="tag gt">' + IC.lock + esc(t("geoTag")) + "</span>" +
          '<div class="rc-n">' + esc(it.name) + '</div><div class="rc-v">' + gVal + "</div></div></div>" +
          '<div class="rc-f">' + expChip(it.expires) + '<button class="btn grow geo-b" type="button" disabled aria-disabled="true">' + IC.lock + esc(gNew ? t("claim") : t("play")) + "</button></div>" +
          "</article>";
      }
      var isNew = it.status === "NEW", k = it.kind + it.id, val;
      if (it.type === "freespins") val = "<b>" + esc(t("spinsN", { n: it.spins || 0 })) + "</b>" + (it.amount ? "<br>" + esc(spinVal(it)) : "");
      else val = "<b>" + esc(money(it.amount, it.cur)) + "</b>";
      var action;
      if (isNew) action = '<button class="btn grow' + (ui.busy[k] ? " busy" : "") + '" type="button" data-act="claim" data-i="' + i + '">' + esc(ui.busy[k] ? t("claiming") : t("claim")) + "</button>";
      else if (it.type === "freebet") action = '<button class="btn ol grow" type="button" data-act="play" data-i="' + i + '">' + IC.sports + esc(t("bet")) + "</button>";
      else action = '<button class="btn ol grow" type="button" data-act="play" data-i="' + i + '">' + IC.casino + esc(t("play")) + "</button>";
      return '<article class="rc-card' + (isNew ? " new" : "") + (ui.just[k] ? " just" : "") + '">' +
        '<div class="rc-top">' + thumb(it.img, it.type, it.img2) + '<div class="rc-m"><span class="tag' + (isNew ? "" : " ok") + '">' + (isNew ? (IC[TYPE_ICON[it.type]] || IC.gift) + esc(typeLabel(it.type)) : IC.check + esc(t("claimed"))) + "</span>" +
        '<div class="rc-n">' + esc(it.name) + '</div><div class="rc-v">' + val + "</div></div></div>" +
        '<div class="rc-f">' + expChip(it.expires) + action + "</div>" + errLine(k) + "</article>";
    }
    function vipTab() {
      return '<section class="vipt">' + vipCard(true) + '<button class="btn" type="button" data-act="vip">' + esc(t("vipClub")) + IC.chevr + "</button></section>";
    }
    function narrow() { return box.clientWidth > 0 && box.clientWidth <= 600; }
    function offersHtml() {
      return '<div class="cards">' + model.offers.map(offerCard).join("") + model.next.map(nextCard).join("") + "</div>";
    }
    function offersTab() {
      if (model.offers.length || model.next.length) return offersHtml();
      return '<div class="empty"><span class="ei">' + IC.star + "</span><h4>" + esc(t("offers")) + '</h4><button class="btn ol sm" type="button" data-act="promos">' + esc(t("seePromos")) + "</button></div>";
    }
    /* Upcoming on phones: equal squares, one opens full width with its details */
    function cdChip(ts) { return '<span class="chip" data-cd="' + ts + '">' + IC.clock + "<span>" + fmtLeft(left(ts)) + "</span></span>"; }
    function upcomingSq() {
      var s = comingSec(), items = [], cb = model.cb, c = CFG.mondayFreeBet, m = model.mfb;
      var cbSub = cb.ongoing ? t("payingOut") : cb.real && cb.reason && cb.reason !== "NONE" ? t("notEligible") : cb.real && +cb.amount > 0 ? t("estimate") + " " + money(cb.amount, cb.cur) : "";
      var cbPct = Math.round(100 * Math.max(0, 1 - left(cb.ts) / (7 * 86400)));
      items.push({ k: "cb", rich: 1, tint: "g", bar: cbPct, ic: IC.coin, n: t("weeklyCb"), v: cdChip(cb.ts), s: cbSub, d: s.cb });
      if (c) items.push({ k: "mfb", rich: 1, tint: "b", ic: IC.p_freebet, n: t("mfbTitle"), v: cdChip(nextUtc({ dow: 1, hour: c.hour })), s: !m ? "" : m.tier ? t("tierN", { n: m.tier }) : t("mfbNone"), d: mfbCard() });
      CFG.schedule.forEach(function (x) {
        var ts = nextUtc(x.when);
        items.push({ k: "p" + x.slug, tint: "p", ic: IC[x.icon] || IC.gift, n: t(x.key + "P"), v: cdChip(ts), s: fmtWhen(ts),
          d: '<button class="btn sm sq-go" type="button" data-act="promo" data-slug="' + esc(x.slug) + '">' + esc(t("learnMore")) + IC.chevr + "</button>" });
      });
      var rf = readRaffle();
      items.push({ k: "raffle", tint: "a", ic: IC.ticket, n: (rf && rf.title) || t("raffle"), v: rf && rf.prize ? '<b class="sq-pz">' + esc(rf.prize) + "</b>" : "", s: rf ? rf.count + " " + t("tickets") : "",
        d: '<button class="btn sm sq-go" type="button" data-act="raffle">' + esc(t("learnMore")) + IC.chevr + "</button>" });
      if (CFG.streak) {
        var st = CFG.streak, done = Math.min(st.done, st.total);
        items.push({ k: "streak", rich: 1, tint: "o", ic: IC.fire, n: t("streak"), v: '<b class="sq-pz">' + done + "/" + st.total + "</b>", s: done >= st.total ? t("unlocked") : (st.total - done) + " " + t("daysLeft"),
          d: s.rows.slice(s.rows.indexOf('<button class="stk')) });
      }
      return '<div class="sqs">' + items.map(function (x) {
        var open = ui.upOpen === x.k;
        return '<div class="sq t-' + x.tint + (open ? " open" : "") + (x.rich ? " rich" : "") + '"><button class="sq-b" type="button" data-act="upx" data-k="' + esc(x.k) + '" aria-expanded="' + open + '">' +
          '<span class="sq-i">' + x.ic + "</span>" +
          '<span class="sq-m"><span class="sq-n">' + esc(x.n) + "</span>" + (x.s ? '<span class="sq-s">' + esc(x.s) + "</span>" : "") + "</span>" +
          (x.v ? '<span class="sq-v">' + x.v + "</span>" : "") + '<span class="sq-c">' + IC.chev + "</span>" +
          (x.bar != null ? '<span class="sq-bar"><i style="width:' + x.bar + '%"></i></span>' : "") +
          "</button>" + (open ? '<div class="sq-d">' + x.d + "</div>" : "") + "</div>";
      }).join("") + "</div>";
    }
    function secHd(title, sub, n, right) {
      return '<div class="sh"><div class="sh-t"><h3>' + esc(title) + (n ? ' <span class="cnt">' + n + "</span>" : "") + "</h3><p>" + esc(sub) + "</p></div>" + (right || "") + "</div>";
    }
    function claimTab() {
      var out = "", all = model.ready.map(function (it, i) { return { it: it, i: i }; });
      var ok = all.filter(function (x) { return !x.it.geo; }), geo = all.filter(function (x) { return x.it.geo; });
      if (ui.sort === "new") ok.sort(function (a, b) { return (b.it.ts || 0) - (a.it.ts || 0); });
      var card = function (x) { return rewardCard(x.it, x.i); };
      ok = ok.concat(geo);
      if (ok.length) out += secHd(t("ready"), t("readySub"), 0, '<label class="sort"><span>' + esc(t("sortBy")) + '</span><select data-chg="sort">' +
        '<option value="exp"' + (ui.sort !== "new" ? " selected" : "") + ">" + esc(t("sortExp")) + '</option><option value="new"' + (ui.sort === "new" ? " selected" : "") + ">" + esc(t("sortNew")) + "</option></select>" + IC.chev + "</label>") +
        '<div class="cards">' + ok.map(card).join("") + "</div>";
      if (!narrow() && (model.offers.length || model.next.length)) out += secHd(t("offers"), t("offersSub"), model.offers.length + model.next.length) + offersHtml();
      if (!out) out = '<div class="empty"><span class="ei">' + IC.gift + "</span><h4>" + esc(t("emptyReady")) + "</h4><p>" + esc(t("emptyReadyTxt")) + '</p><button class="btn ol sm" type="button" data-act="promos">' + esc(t("seePromos")) + "</button></div>";
      return out;
    }
    function bonusCard(b, i) {
      var c = b.bonusConfig || {}, k = "b" + b.id;
      var req = +b.turnoverRequirement || 0, cur = +b.currentTurnover || 0, pct = req > 0 ? Math.min(100, Math.floor(cur / req * 100)) : 0;
      var body = '<div class="rc-top">' + thumb(c.imageUrl, "bonus", c.iconUrl) + '<div class="rc-m"><span class="tag">' + IC.bolt + esc(t("running")) + '</span><div class="rc-n">' + esc(trName(c, "name") || t("bonus")) + "</div>" +
        '<div class="rc-v"><b>' + esc(money(b.totalBonusAmount, b.currency)) + "</b></div></div></div>";
      if (req > 0) body += '<div class="pg"><div class="pg-h"><span>' + esc(t("wagered")) + " <b>" + esc(money(cur, b.currency)) + "</b> / " + esc(money(req, b.currency)) + "</span><b>" + pct + '%</b></div><div class="bar"><i style="width:' + pct + '%"></i></div></div>';
      var sum = strip(trName(c, "summary") || trName(c, "description"));
      if (ui.terms[k] && sum) body += '<div class="terms">' + esc(sum) + "</div>";
      if (ui.confirm[k]) body += '<div class="conf"><span>' + esc(t("cancelQ")) + '</span><button class="btn dg sm' + (ui.busy[k] ? " busy" : "") + '" type="button" data-act="cancelYes" data-i="' + i + '">' + esc(t("yes")) + '</button><button class="btn gh sm" type="button" data-act="cancelNo" data-k="' + k + '">' + esc(t("no")) + "</button></div>";
      else body += '<div class="acts">' + expChip(b.expires) + '<span class="sp"></span>' + (sum ? '<button class="lnk" type="button" data-act="terms" data-k="' + k + '">' + IC.info + esc(ui.terms[k] ? t("hide") : t("terms")) + "</button>" : "") +
        '<button class="btn gh sm" type="button" data-act="cancel" data-k="' + k + '">' + esc(t("cancelBonus")) + "</button></div>";
      return '<article class="bn">' + body + errLine(k) + "</article>";
    }
    /* Sportsbook Welcome Offer (v2.26): progress from CFG.sbWelcome.source. A plain fetch, not api()/soft() (those add
       /rest and rethrow auth errors). Any error, non-200 or non-JSON answer means no card. */
    function sbwFetch() {
      var w = CFG.sbWelcome;
      if (DEMO || !w || !w.source || sbw.busy) return;
      sbw.busy = true;
      var was = JSON.stringify(sbw.d);
      fetch(w.source, { credentials: "same-origin", headers: { "Accept": "application/json" } }).then(function (r) {
        return r.status === 200 ? r.text() : null;
      }).then(function (x) {
        var j = null;
        try { j = x ? JSON.parse(x) : null; } catch (e) { j = null; }
        sbw.d = j && typeof j === "object" && typeof j.status === "string" ? j : null;
      }, function () { sbw.d = null; }).then(function () {
        sbw.busy = false;
        if (JSON.stringify(sbw.d) !== was && host.isConnected) render();
      });
    }
    /* "run": in progress and not past expiresAt; "paying": completed, free bet not paid yet; otherwise null (no card) */
    function sbwLive() {
      var w = CFG.sbWelcome, d = sbw.d;
      if (DEMO || !w || !w.source || !d) return null;
      if (d.status === "IN_PROGRESS") return Date.parse(d.expiresAt) > Date.now() ? "run" : null;
      if (d.status === "COMPLETED" && !d.paidAt) return "paying";
      return null;
    }
    /* the real card when the player has it; the example card only in demo mode (?rc-demo) */
    function sbwOn() { var w = CFG.sbWelcome; return !!(w && (DEMO ? w.mode === "mock" : sbwLive())); }
    function sbwRealCard() {
      var w = CFG.sbWelcome, d = sbw.d, st = sbwLive(), cur = w.symbol || "$", fb = Math.max(0, +d.freeBetUsd || 0);
      var head = function (tag) {
        return '<div class="sbw-h">' + thumb(w.image, "freebet") + '<div class="rc-m">' + tag + '<div class="rc-n">' + esc(t("sbwTitle")) + "</div>" +
          (w.max ? '<div class="rc-v">' + esc(t("sbwSub", { v: cur + money(w.max) })) + "</div>" : "") + "</div></div>";
      };
      var terms = w.slug ? '<button class="lnk" type="button" data-act="promo" data-slug="' + esc(w.slug) + '">' + IC.info + esc(t("terms")) + "</button>" : "";
      if (st === "paying") {
        return '<article class="sbw">' + head('<span class="tag ok">' + IC.check + esc(t("completed")) + "</span>") +
          '<p class="sbw-msg">' + esc(t("sbwPaying")) + "</p>" +
          (fb > 0 ? '<div class="sbw-g" style="grid-template-columns:minmax(0,1fr)"><div><b>' + esc(cur + money(fb)) + "</b><span>" + esc(t("sbwReward")) + "</span></div></div>" : "") +
          (terms ? '<div class="acts">' + terms + "</div>" : "") + "</article>";
      }
      var target = Math.max(0, +d.targetUsd || 0), done = Math.max(0, +d.rolloverUsd || 0), pct = target > 0 ? Math.min(100, Math.floor(done / target * 100)) : 0;
      var nb = Math.max(1, +w.minBets || 4), bets = Math.min(nb, Math.max(0, Math.floor(+d.bets || 0))), dots = "";
      for (var i = 0; i < nb; i++) dots += '<i class="' + (i < bets ? "on" : "") + '"></i>';
      var days = Math.max(0, Math.ceil((Date.parse(d.expiresAt) - Date.now()) / 86400000));
      return '<article class="sbw">' + head('<span class="tag">' + IC.bolt + esc(t("running")) + "</span>") +
        '<div class="pg"><div class="pg-h"><span>' + esc(t("wagered")) + " <b>" + esc(cur + money(done)) + "</b> / " + esc(cur + money(target)) + (w.factor ? " (" + w.factor + "x)" : "") + "</span><b>" + pct + '%</b></div><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="sbw-g"><div><b>' + bets + "/" + nb + "</b><span>" + esc(t("sbwBets")) + '</span><span class="dots">' + dots + "</span></div><div><b>" + days + "</b><span>" + esc(t("sbwDays")) + "</span></div><div><b>" + esc(cur + money(fb)) + "</b><span>" + esc(t("sbwReward")) + "</span></div></div>" +
        '<div class="acts">' + terms + '<span class="sp"></span><button class="btn sm" type="button" data-act="sportsbook">' + IC.sports + esc(t("bet")) + "</button></div></article>";
    }
    function sbwCard() {
      if (!DEMO) return sbwRealCard();
      var w = CFG.sbWelcome, target = w.deposit * w.factor, pct = Math.min(100, Math.floor(w.wagered / target * 100));
      var dots = "";
      for (var i = 0; i < w.minBets; i++) dots += '<i class="' + (i < w.bets ? "on" : "") + '"></i>';
      var fb = Math.min(w.deposit, w.max), cur = w.symbol || "$";
      return '<article class="sbw"><div class="sbw-h">' + thumb(w.image, "freebet") + '<div class="rc-m"><span class="tag pv">' + IC.info + esc(t("preview")) + '</span><div class="rc-n">' + esc(t("sbwTitle")) + '</div><div class="rc-v">' + esc(t("sbwSub", { v: cur + money(w.max) })) + "</div></div></div>" +
        '<div class="pg"><div class="pg-h"><span>' + esc(t("wagered")) + " <b>" + esc(cur + money(w.wagered)) + "</b> / " + esc(cur + money(target)) + " (" + w.factor + "x)</span><b>" + pct + '%</b></div><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="sbw-g"><div><b>' + w.bets + "/" + w.minBets + "</b><span>" + esc(t("sbwBets")) + '</span><span class="dots">' + dots + "</span></div><div><b>" + w.daysLeft + "</b><span>" + esc(t("sbwDays")) + "</span></div><div><b>" + esc(cur + money(fb)) + "</b><span>" + esc(t("sbwReward")) + "</span></div></div>" +
        '<div class="acts"><button class="lnk" type="button" data-act="promo" data-slug="' + esc(w.slug) + '">' + IC.info + esc(t("terms")) + '</button><span class="sp"></span><button class="btn sm" type="button" data-act="sportsbook">' + IC.sports + esc(t("bet")) + "</button></div></article>";
    }
    function activeTab() {
      /* the Sportsbook Welcome card first; the bonuses keep their index (cancel uses it) */
      var out = (sbwOn() ? sbwCard() : "") + model.active.map(function (b, i) { return bonusCard(b, i); }).join("");
      /* open offers here too (RW, 13 Nov 2026): an open offer can block withdrawals, and this is where players look */
      if (model.offers.length) out += secHd(t("openOffers"), t("openOffersSub"), model.offers.length) + '<div class="cards">' + model.offers.map(offerCard).join("") + "</div>";
      return out || '<div class="empty"><span class="ei">' + IC.bolt + "</span><h4>" + esc(t("emptyActive")) + "</h4><p>" + esc(t("emptyActiveTxt")) + "</p></div>";
    }
    function offerCard(o, i) {
      var c = o.bonusConfig || {}, k = "o" + o.id, mc = c.monetaryConfig || {};
      var sum = strip(trName(c, "summary") || trName(c, "description"));
      var body = '<div class="rc-top">' + thumb(c.imageUrl, "bonus", c.iconUrl) + '<div class="rc-m"><span class="tag">' + IC.star + esc(t("bonus")) + '</span><div class="rc-n">' + esc(trName(c, "name") || t("bonus")) + "</div>" +
        (mc.turnoverRequirementFactor ? '<div class="rc-v">' + esc(mc.turnoverRequirementFactor + "x") + "</div>" : "") +
        (sum ? '<button class="lnk ob-t" type="button" data-act="terms" data-k="' + k + '">' + IC.info + esc(ui.terms[k] ? t("hide") : t("terms")) + "</button>" : "") + "</div></div>";
      if (ui.terms[k] && sum) body += '<div class="terms">' + esc(sum) + "</div>";
      if (ui.confirm[k]) body += '<div class="conf"><span>' + esc(t("declineQ")) + '</span><button class="btn dg sm' + (ui.busy[k + "x"] ? " busy" : "") + '" type="button" data-act="declineYes" data-i="' + i + '">' + esc(t("decline")) + '</button><button class="btn gh sm" type="button" data-act="cancelNo" data-k="' + k + '">' + esc(t("no")) + "</button></div>";
      else body += '<div class="rc-f">' + expChip(o.expires) + '<div class="ob-b"><button class="btn gh" type="button" data-act="decline" data-k="' + k + '">' + esc(t("decline")) + '</button><button class="btn' + (ui.busy[k] ? " busy" : "") + '" type="button" data-act="activate" data-i="' + i + '">' + esc(t("activate")) + "</button></div></div>";
      return '<article class="rc-card ob">' + body + errLine(k) + "</article>";
    }
    function nextCard(n, i) {
      var c = n.bonusConfig || n.rewardTemplate || n, mc = c.monetaryConfig || {};
      var sum = strip(trName(c, "summary") || trName(c, "description"));
      return '<article class="rc-card nd"><div class="rc-top">' + thumb(c.imageUrl, "bonus", c.iconUrl) + '<div class="rc-m"><span class="tag">' + IC.lock + esc(t("nextDep")) + '</span><div class="rc-n">' + esc(trName(c, "name") || t("bonus")) + "</div>" +
        (sum ? '<div class="rc-v">' + esc(sum) + "</div>" : "") +
        /* v2.43: the terms before the deposit (RW, 17 Nov 2026) */
        (sum || trName(c, "description") ? '<button class="lnk ob-t" type="button" data-act="bterms" data-n="' + i + '">' + IC.info + esc(t("terms")) + "</button>" : "") +
        '</div></div><div class="rc-f solo"><button class="btn grow" type="button" data-act="deposit" data-n="' + i + '">' + esc(t("deposit")) + "</button></div></article>";
    }
    function offersSec() {
      if (!model.offers.length && !model.next.length) return "";
      return sec("offers", IC.star, t("offers"), model.offers.length, model.offers.map(offerCard).join("") + model.next.map(nextCard).join(""));
    }
    function mfbCard() {
      var c = CFG.mondayFreeBet;
      if (!c) return "";
      var ts = nextUtc({ dow: 1, hour: c.hour }), m = model.mfb, lad = "";
      for (var i = 1; i <= c.tiers.length; i++) lad += '<i class="' + (m && i <= m.tier ? "on" : "") + '"></i>';
      var main = !m ? '<div><b>-</b><span>' + esc(t("mfbTier")) + "</span></div>"
        : m.tier ? '<div><b>' + esc(t("tierN", { n: m.tier })) + "</b><span>" + esc(t("mfbTier")) + '</span></div><div class="v"><b>' + esc(c.symbol + money(m.bet)) + "</b><span>" + esc(t("mfbEst")) + "</span></div>"
        : '<div><b>' + esc(t("mfbNone")) + "</b><span>" + esc(t("mfbTier")) + "</span></div>";
      return '<div class="mfb"><div class="mfb-h"><span class="ri">' + IC.p_freebet + "</span><h4>" + esc(t("mfbTitle")) + "<small>" + esc(t("mfbPaid")) + '</small></h4><span class="chip" data-cd="' + ts + '">' + IC.clock + "<span>" + fmtLeft(left(ts)) + "</span></span></div>" +
        '<div class="mfb-t">' + main + '</div><div class="lad">' + lad + "</div><p>" + esc(t("mfbBasis")) + "</p>" +
        '<div class="acts"><span class="sp"></span><button class="lnk" type="button" data-act="promo" data-slug="' + esc(c.slug) + '">' + esc(t("learnMore")) + IC.chevr + "</button></div></div>";
    }
    /* Upcoming on wide screens: two equal cards (cashback, Monday free bet), then full-width rows */
    function upcomingWide() {
      var cb = model.cb, c = CFG.mondayFreeBet, m = model.mfb, s = comingSec();
      var st = cb.ongoing ? t("payingOut") : cb.real && cb.reason && cb.reason !== "NONE" ? t("notEligible") : fmtWhen(cb.ts);
      var pct = Math.round(100 * Math.max(0, 1 - left(cb.ts) / (7 * 86400)));
      var cards = '<article class="up"><div class="up-h"><span class="ri">' + IC.coin + "</span><h4>" + esc(t("weeklyCb")) + '</h4><span class="upp' + (cb.ongoing ? " ok" : "") + '">' + esc(st) + "</span></div>" +
        '<span class="up-l">' + esc(t("estimate")) + '</span><b class="up-v">' + esc(cb.real && +cb.amount > 0 ? money(cb.amount, cb.cur) : t("cbNone")) + "</b>" +
        '<div class="up-r"><span>' + esc(t("payCd")) + '</span><b data-cd="' + cb.ts + '"><span>' + fmtLeft(left(cb.ts)) + "</span></b></div>" +
        '<div class="bar"><i data-cdbar style="width:' + pct + '%"></i></div><p class="up-f">' + esc(t("autoCredit")) + "</p></article>";
      if (c) {
        var ts = nextUtc({ dow: 1, hour: c.hour }), lad = "";
        for (var i = 1; i <= c.tiers.length; i++) lad += '<i class="' + (m && i <= m.tier ? "on" : "") + '"></i>';
        cards += '<article class="up"><div class="up-h"><span class="ri">' + IC.p_freebet + "</span><h4>" + esc(t("mfbTitle")) + '</h4><span class="upp">' + esc(fmtWhen(ts)) + "</span></div>" +
          '<span class="up-l">' + esc(t("mfbTier")) + '</span><b class="up-v">' + esc(!m ? "-" : m.tier ? t("tierN", { n: m.tier }) : t("mfbNone")) + "</b>" +
          (m && m.tier ? '<div class="up-r"><span>' + esc(t("mfbEst")) + "</span><b>" + esc(c.symbol + money(m.bet)) + "</b></div>" : "") +
          '<div class="lad">' + lad + '</div><p class="up-f">' + esc(t("mfbBasis")) + "</p>" +
          '<button class="lnk" type="button" data-act="promo" data-slug="' + esc(c.slug) + '">' + esc(t("learnMore")) + IC.chevr + "</button></article>";
      }
      var rows = CFG.schedule.map(function (x) {
        var ts = nextUtc(x.when);
        return '<button class="upr" type="button" data-act="promo" data-slug="' + esc(x.slug) + '"><span class="ri">' + (IC[x.icon] || IC.gift) + '</span><span class="upr-t"><b>' + esc(t(x.key + "P")) + "</b><small>" + esc(fmtWhen(ts)) + "</small></span>" +
          '<span class="chip" data-cd="' + ts + '">' + IC.clock + "<span>" + fmtLeft(left(ts)) + "</span></span></button>";
      }).join("");
      var rf = readRaffle();
      rows += '<button class="upr" type="button" data-act="raffle"><span class="ri">' + IC.ticket + '</span><span class="upr-t"><b>' + esc((rf && rf.title) || t("raffle")) + "</b>" + (rf ? "<small>" + esc(rf.count + " " + t("tickets")) + "</small>" : "") + "</span>" +
        (rf && rf.prize ? '<span class="upr-p"><b>' + esc(rf.prize) + "</b><small>" + esc(t("prizePool")) + "</small></span>" : "") + "</button>";
      if (CFG.streak) rows += s.rows.slice(s.rows.indexOf('<button class="stk'));
      var n = (c ? 2 : 1) + CFG.schedule.length + 1 + (CFG.streak ? 1 : 0);
      return secHd(t("coming"), t("upSub"), n) + '<div class="ups">' + cards + '</div><div class="upl">' + rows + "</div>";
    }
    function upcomingTab() {
      if (narrow()) return upcomingSq();
      if (box.clientWidth > 0) return upcomingWide();
      var s = comingSec();
      return '<div class="two">' + s.cb + '<div class="col">' + mfbCard() + s.rows + "</div></div>";
    }
    function comingSec() {
      var cb = model.cb, s = left(cb.ts), p = split(s);
      var status;
      if (cb.ongoing) status = '<div class="cb-s">' + IC.coin + "<span>" + esc(t("payingOut")) + "</span></div>";
      else if (cb.real && cb.reason && cb.reason !== "NONE") status = '<div class="cb-s">' + IC.info + "<span>" + esc(t("notEligible")) + "</span></div>";
      else if (cb.real && +cb.amount > 0) status = '<div class="cb-s">' + IC.coin + "<span>" + esc(t("estimate")) + "</span><b>" + esc(money(cb.amount, cb.cur)) + "</b></div>";
      else status = "";
      var cbCard = '<div class="cb"><div class="cb-h"><span class="pulse"></span><span>' + esc(t("weeklyCb")) + "</span></div>" +
        '<div class="tm">' + ["d", "h", "m", "s"].map(function (u, i) { return '<div class="tc"><b data-cdp="' + i + '">' + (i ? pad(p[i]) : p[i]) + "</b><span>" + u + "</span></div>"; }).join("") + "</div>" +
        '<div class="bar"><i data-cdbar style="width:' + Math.round(100 * Math.max(0, 1 - s / (7 * 86400))) + '%"></i></div>' + status + "</div>";
      var times = CFG.schedule.map(function (p) { return { p: p, ts: nextUtc(p.when) }; });
      var soonest = times.slice().sort(function (a, b) { return a.ts - b.ts; })[0];
      var rows = times.map(function (x) {
        return '<button class="row" type="button" data-act="promo" data-slug="' + esc(x.p.slug) + '"><span class="ri">' + (IC[x.p.icon] || IC.gift) + '</span><span class="rt"><span class="rn">' + esc(t(x.p.key + "P")) + '</span><span class="rs">' + esc(fmtWhen(x.ts)) + "</span></span>" +
          '<span class="chip' + (x === soonest ? " next" : "") + '" data-cd="' + x.ts + '">' + IC.clock + "<span>" + fmtLeft(left(x.ts)) + "</span></span></button>";
      }).join("");
      var rf = readRaffle();
      rows += '<button class="row" type="button" data-act="raffle"><span class="ri">' + IC.ticket + '</span><span class="rt"><span class="rn">' + esc((rf && rf.title) || t("raffle")) + "</span>" +
        (rf ? '<span class="rs">' + esc(rf.count + " " + t("tickets")) + "</span>" : "") + "</span>" + (rf && rf.prize ? '<span class="prz">' + esc(rf.prize) + "</span>" : "") + "</button>";
      var stk = "";
      if (CFG.streak) {
        var st = CFG.streak, done = Math.min(st.done, st.total), segs = "";
        for (var i = 0; i < st.total; i++) segs += '<i class="seg' + (i < done ? " on" : i === done ? " now" : "") + '"></i>';
        stk = '<button class="stk' + (done >= st.total ? " done" : "") + '" type="button" data-act="streak"><span class="stk-h">' + IC.fire + "<span>" + esc(t("streak")) + "</span><b>" + done + "/" + st.total + "</b></span>" +
          '<span class="segs">' + segs + '<span class="whl">' + IC.wheel + '</span></span><span class="stk-f">' + esc(done >= st.total ? t("unlocked") : (st.total - done) + " " + t("daysLeft")) + "</span></button>";
      }
      return { cb: cbCard, rows: '<div class="rows" style="margin-top:0">' + rows + "</div>" + stk };
    }
    /* ---- refer a friend ---- */
    function refLink(uid) { return location.origin + "/?referral=" + encodeURIComponent(uid); }
    function refP() {
      var c = CFG.refer || {};
      return { b: c.brand || "", n: c.spins, max: c.max, xp: c.xp, v: c.value, url: c.url || "" };
    }
    /* the invite limit shown: the platform's, capped by CFG.refer.max */
    function refMax() {
      var c = CFG.refer || {}, m = (data && data.ref && data.ref.max) || 0;
      return c.max ? (m ? Math.min(m, c.max) : c.max) : m;
    }
    /* below the tier that opens invites (only when the VIP level is known) */
    function refLocked() {
      var c = CFG.refer || {};
      return !!(c.tier && data && data.level) && myTier() < TIERS.indexOf(c.tier);
    }
    function refSec() {
      var r = data && data.ref;
      if (!CFG.referrals || !r) return "";
      var c = CFG.refer || {}, P = refP(), tierCap = String(c.tier || "").charAt(0).toUpperCase() + String(c.tier || "").slice(1);
      var md = (CFG.tierArt || {})[c.tier] || "";
      var feats = '<ul class="rh-f"><li><span class="fi">' + IC.gift + "</span>" + esc(t("rfWf")) + '</li><li><span class="fi">' + IC.bolt + "</span>" + esc(t("rfXp", P)) +
        '</li><li><span class="fi">' + IC.users + "</span>" + esc(t("rfInvUp", P)) + "</li></ul>";
      var hero = '<div class="rh rh2"><div class="rh-m"><small>' + esc(t("rfKick")) + "</small><h3>" + esc(t("rfHead", P)) + "</h3><p>" + esc(t("rfSub")) + "</p>" + feats + "</div>" +
        '<div class="rh-art" aria-hidden="true">' + (c.art ? '<span class="pa"><img src="' + esc(c.art) + '" alt=""></span>' : md ? '<img class="m1" src="' + esc(md) + '" alt=""><img class="m2" src="' + esc(md) + '" alt="">' : "") + "</div></div>";
      var steps = '<h4 class="rh4">' + esc(t("refHow")) + '</h4><div class="rs2"><ol>' + [1, 2, 3].map(function (k) {
        return '<li><span class="rs-i">' + k + '</span><span class="rs-t"><b>' + esc(t("rfS" + k, P)) + "</b>" + esc(t("rfD" + k, P)) + "</span></li>";
      }).join("") + '</ol><button class="lnk rt" type="button" data-act="refterms">' + IC.info + esc(t("refTerms")) + "</button></div>";
      function prog(p, ok) {
        if (ok) return '<span class="fq ok">' + IC.check + esc(t("rfStSil")) + "</span>";
        return '<span class="fq"><i><u style="width:' + p + '%"></u></i><em><b>' + p + "%</b> " + esc(t("toNext", { x: tierCap })) + "</em></span>";
      }
      var meRow = "", me = r.inviter && r.inviter.progress;
      if (me) {
        var mp = Math.max(0, Math.min(100, Math.round(+me.currentProgress || 0)));
        meRow = '<div class="rf rme"><ul class="fl"><li><span class="av">' + IC.star + '</span><span class="fn">' + esc(t("refInvitedBy") + " " + (me.invitedBy || "")) + '<span class="fd">' + esc(t("refYou")) + "</span></span>" + prog(mp, mp >= 100) + "</li></ul></div>";
      }
      if (refLocked()) {
        var lv = data.level, nx = String(lv.nextLevelName || "").toLowerCase(), pct = Math.max(0, Math.min(100, Math.round(+lv.nextLevelProgressionPercentage || 0)));
        return '<div class="ref">' + hero + '<div class="rk"><span class="rk-i">' + IC.lock + '</span><span class="rk-t"><b>' + esc(t("rfLock")) + "</b><span>" + esc(t("rfLockS")) + "</span></span>" +
          (nx === c.tier ? '<div class="rk-p"><div class="bar"><i style="width:' + pct + '%"></i></div><span><b>' + pct + "%</b> " + esc(t("toNext", { x: tierCap })) + "</span></div>" : "") +
          '<button class="btn" type="button" data-act="vip">' + esc(t("vipClub")) + IC.chevr + "</button></div>" + meRow + steps + "</div>";
      }
      if (r._empty) { r.completed = []; r.inProgress = []; }
      var friends = r.completed.map(function (f) { f._ok = true; return f; }).concat(r.inProgress);
      var used = friends.length, max = refMax(), full = max > 0 && used >= max;
      var st = (r.inviter && r.inviter.rewardStats) || {};
      /* your progress: invited n / max on a dot track */
      var progBox = "";
      if (max > 0) {
        var dots = "", pos = function (i) { return max > 1 ? (i / (max - 1)) * 100 : 0; };
        if (max <= 12) for (var di = 0; di < max; di++) dots += '<i class="d' + (di < used ? " on" : "") + '" style="left:' + pos(di) + '%"></i>';
        var fill = used > 0 ? (max <= 12 ? pos(Math.min(used, max) - 1) : Math.min(100, used / max * 100)) : 0;
        progBox = '<div class="rp"><span class="rp-i">' + IC.gift + '</span><div class="rp-m"><div class="rp-h"><span class="ri-h">' + esc(t("refYou")) + '</span><b class="rp-n">' + used + "/" + max + "</b></div>" +
          '<div class="rp-t"><u style="width:' + fill + '%"></u>' + dots + (used > 0 ? '<em style="left:' + fill + '%"></em>' : "") + "</div>" +
          '<span class="rp-s">' + esc(full ? t("refFull") : t("rfMore", { n: max - used })) + "</span></div></div>";
      }
      /* your invite link */
      var inv = "";
      if (r.uid) {
        inv = '<div class="ri"><div class="ri-t"><span class="ri-h">' + esc(t("rfLink")) + "</span></div>" + (full ? '<div class="ref-limit">' + esc(t("refFull")) + "</div>" :
          '<div class="link"><code><span>' + esc(refLink(r.uid).replace(/^https?:\/\//, "").replace(/[^=]*$/, "")) + "</span><b>" + esc(r.uid) + "</b></code>" +
          '<button class="ib cp" type="button" data-act="refcopy" aria-label="' + esc(t("refCopy")) + '" title="' + esc(t("refCopy")) + '">' + IC.copy + "</button></div>") + "</div>";
      }
      /* friends: header band with stats, one row per friend */
      var stats = '<span class="rf-s"><span><b>' + used + (max > 0 ? "/" + max : "") + "</b> " + esc(t("rfStInv")) + "</span><span><b>" + r.completed.length + "</b> " + esc(t("rfStSil")) +
        "</span><span><b>" + (+st.totalFreeSpins || 0) + "</b> " + esc(t("freespins")) + "</span></span>";
      var list = friends.length ? '<ul class="fl">' + friends.map(function (f) {
        var p = Math.max(0, Math.min(100, Math.round(+f.currentProgress || 0))), ok = f._ok || p >= 100;
        return '<li><span class="av' + (ok ? " ok" : "") + '">' + (ok ? IC.check : esc(String(f.userUid || "?").slice(0, 2))) + '</span><span class="fn">' + esc(t("refUser") + " " + (f.userUid || "")) +
          '<span class="fd">' + esc(f.createdDate ? t("rfJoined", { d: fmtDate(f.createdDate) }) : "") + "</span></span>" + prog(p, ok) + "</li>";
      }).join("") + "</ul>" : '<div class="fe"><span class="fe-i">' + IC.users + "</span><b>" + esc(t("rfEmpty")) + "</b><span>" + esc(t("rfEmptyS")) + "</span></div>";
      var body = '<div class="ref">' + hero + '<div class="rrow' + (progBox && inv ? "" : " one") + '">' + progBox + inv + "</div>" +
        '<div class="rf"><div class="rf-h"><h4>' + esc(t("rfFr")) + "</h4>" + stats + "</div>" + list + "</div>" + meRow + steps + "</div>";
      return body;
    }

    var CAT_ICON = { cashback: "p_cashback", freespins: "spin", freebets: "p_freebet", reload: "p_reload", manual: "hand", cash: "cash" };
    function fmtEur(v) { return "€" + money(Math.round(v * 100) / 100); }
    function histSec() {
      var f = ui.histF, since = Date.now() - 30 * 86400000;
      var list = model.hist.filter(function (h) { return (f === "all" || h.cat === f) && (h.ts || 0) >= since; });
      var tot = '<div class="tot">' + CFG.totals.map(function (k) {
        var c = model.totals[k];
        var sub = k === "freespins" ? t("spinsN", { n: c.spins }) : t("received", { n: c.n });
        return '<button class="tt' + (f === k ? " on" : "") + '" type="button" data-act="hf" data-f="' + (f === k ? "all" : k) + '"><span class="ri">' + IC[CAT_ICON[k]] + "</span><span style=\"min-width:0\"><b>" + esc(fmtEur(c.eur)) + "</b><span>" + esc(t("cat_" + k)) + "</span><small>" + esc(sub) + "</small></span></button>";
      }).join("") + "</div>";
      var pills = "";
      var stCls = function (h) {
        if (h.kind === "bonus") return h.status === "COMPLETED" ? ["ok", t("completed")] : h.status === "CANCELED" ? ["", t("cancelled")] : h.status === "BUSTED" ? ["bad", t("lost")] : ["", t("expired")];
        return h.status === "CLAIMED" ? ["ok", t("claimed")] : ["", t("expired")];
      };
      var rows = list.slice(0, ui.histN).map(function (h) {
        var s = stCls(h), v = h.type === "freespins" ? t("spinsN", { n: h.spins || 0 }) : money(h.amount, h.cur);
        return '<div class="hr"><span class="ri">' + (IC[CAT_ICON[h.cat]] || IC.gift) + '</span><span class="hn">' + esc(h.name) + '<span class="hd">' + esc(t("cat_" + h.cat) + " · " + (h.ts ? fmtDate(h.ts) : "")) + '</span></span><span class="hv">' + esc(v) + '</span><span class="st ' + s[0] + '">' + esc(s[1]) + "</span></div>";
      }).join("");
      var body = list.length ? pills + '<div class="hl">' + rows + "</div>" + (list.length > ui.histN ? '<div class="more"><button class="btn gh sm" type="button" data-act="more">' + esc(t("showMore")) + "</button></div>" : "")
        : '<div class="empty"><span class="ei">' + IC.hist + "</span><h4>" + esc(t("emptyHist")) + "</h4></div>";
      return ph(t("allTime")) + tot + ph(t("last30"), list.length) + body;
    }

    function render() {
      var html;
      if (!data && err) html = hero() + '<div class="gate"><span class="ei">' + IC.info + "</span><h4>" + esc(t("loadErr")) + '</h4><button class="btn" type="button" data-act="retry">' + esc(t("retry")) + "</button></div>";
      else if (!data) html = hero() + '<div class="skel" style="height:52px"></div><div class="skel" style="height:260px"></div>';
      else if (!data.auth) html = hero() + '<div class="gate"><span class="ei">' + IC.lock + "</span><h4>" + esc(t("login")) + "</h4><p>" + esc(t("loginTxt")) + '</p><button class="btn" type="button" data-act="login">' + esc(t("loginBtn")) + "</button></div>";
      else {
        if (TABS.indexOf(ui.tab) < 0 || (ui.tab === "refer" && !(CFG.referrals && data.ref))) ui.tab = "claim";
        if ((ui.tab === "vip" && box.clientWidth > 860) || (ui.tab === "offers" && !narrow())) ui.tab = "claim";
        var p = ui.rf ? '<div class="skel" style="height:52px"></div><div class="skel" style="height:260px"></div>' : ui.tab === "offers" ? offersTab() : ui.tab === "vip" ? vipTab() : ui.tab === "active" ? activeTab() : ui.tab === "upcoming" ? upcomingTab() : ui.tab === "refer" ? refSec() : ui.tab === "history" ? histSec() : claimTab();
        html = (ui.cf ? '<div class="stale" role="status">' + IC.info + "<span>" + esc(t("stale")) + '</span><button class="btn sm" type="button" data-act="reload">' + esc(t("reload")) + "</button></div>" : "") +
          hero() + tabs() + '<div class="panel" role="tabpanel">' + p + "</div>";
      }
      var ot = box.querySelector(".tabs"), sl = ot ? ot.scrollLeft : 0;
      box.innerHTML = html;
      ui.just = {};
      var nt = box.querySelector(".tabs"), on = nt && nt.querySelector(".tab.on");
      if (nt) {
        nt.scrollLeft = sl;
        if (on) { var l = on.offsetLeft, r = l + on.offsetWidth; if (l < nt.scrollLeft) nt.scrollLeft = l - 6; else if (r > nt.scrollLeft + nt.clientWidth) nt.scrollLeft = r - nt.clientWidth + 6; }
        tabDots(nt); nt.addEventListener("scroll", function () { tabDots(nt); }, { passive: true });
        var wn = narrow();
        try { new ResizeObserver(function () { if (narrow() !== wn) { wn = narrow(); setTimeout(render, 0); } else tabDots(nt); }).observe(nt); } catch (e) { /* old browser */ }
      }
    }

    /* live countdowns */
    function tick() {
      if (!host.isConnected) { clearInterval(timer); return; }
      var cds = root.querySelectorAll("[data-cd]");
      for (var i = 0; i < cds.length; i++) {
        var s = left(+cds[i].getAttribute("data-cd")), tgt = cds[i].querySelector("span") || cds[i];
        tgt.textContent = fmtLeft(s);
        if (cds[i].hasAttribute("data-soon")) cds[i].classList.toggle("soon", s < CFG.soonSeconds);
      }
      if (model && model.cb) {
        var s2 = left(model.cb.ts), p = split(s2), ps = root.querySelectorAll("[data-cdp]");
        for (var j = 0; j < ps.length; j++) { var k = +ps[j].getAttribute("data-cdp"); ps[j].textContent = k ? pad(p[k]) : p[k]; }
        var bar = root.querySelector("[data-cdbar]");
        if (bar) bar.style.width = (100 * Math.max(0, 1 - s2 / (7 * 86400))).toFixed(2) + "%";
        if (s2 === 0 && !ui.cbReloaded) { ui.cbReloaded = true; setTimeout(function () { ui.cbReloaded = false; refresh(true); }, 5000); }
      }
    }

    /* actions */
    function act(key, p, okMsg, demo) {
      ui.busy[key] = true; delete ui.errs[key]; render();
      var run = DEMO ? new Promise(function (r) { setTimeout(function () { if (demo) demo(); r(); }, 700); }) : p();
      return run.then(function () {
        delete ui.busy[key];
        ui.just[key] = true;
        if (okMsg) toast(okMsg);
        try { window.dispatchEvent(new Event("cr:rewards")); } catch (x) { /* ignore */ }
        return refresh(true);
      }).catch(function (e) {
        delete ui.busy[key];
        ui.errs[key] = errInfo(e);
        try { console.warn("[reward center] action failed:", key, e && e.path, e && e.status, e && e.body); } catch (x) { /* ignore */ }
        /* v2.48: closed, expired, already claimed or gone on the platform: tell the player and reload the lists */
        if (e && e.status >= 400 && e.status < 500 && /closed|expired|already (claimed|activated|used)|can ?not be claimed|not found|no longer/i.test(String(e.body || "") + " " + String(e.code || ""))) {
          toast(t("gone"), true); return refresh(true);
        }
        render(); toast(t("actErr"), true);
      });
    }
    function playReward(it) {
      if (it.type === "freebet") { go(L("/sportsbook")); return; }
      if (!it.gameId) { go(L("/casino")); return; }
      var link = function () { go(L("/casino/play/" + it.gameId + "/freespins")); };
      var B = window.betpandaLobby, ins = null;
      try { ins = B && (B.instance || (B.ensure && B.ensure())); } catch (e) { ins = null; }
      if (!ins || !ins._launch || !ins._ensureCatalog) { link(); return; }
      /* the lobby's popup launcher, in the currency the spins were credited in */
      ins._ensureCatalog().then(function () {
        var g = ins.byId && ins.byId[it.gameId];
        if (!g) { link(); return; }
        var lc = ins._launchCurrency;
        if (it.cur && lc) ins._launchCurrency = function () { ins._launchCurrency = lc; return it.cur; };
        ins._launch(g);
      }).catch(link);
    }
    root.addEventListener("change", function (e) {
      var s = e.target;
      if (s && s.getAttribute && s.getAttribute("data-chg") === "sort") { ui.sort = s.value; render(); }
    });
    root.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-act]") : null;
      if (!b) return;
      var a = b.getAttribute("data-act"), i = +b.getAttribute("data-i"), k = b.getAttribute("data-k");
      if (a === "retry") { if (ui.cf) location.reload(); else { err = false; refresh(); } }
      else if (a === "reload") location.reload();
      else if (a === "login") openLogin();
      else if (a === "jump") { var s = root.querySelector('[data-sec="' + b.getAttribute("data-to") + '"]'); if (s) { if (ui.closed[b.getAttribute("data-to")]) { delete ui.closed[b.getAttribute("data-to")]; render(); s = root.querySelector('[data-sec="' + b.getAttribute("data-to") + '"]'); } s.scrollIntoView({ behavior: "smooth", block: "start" }); } }
      else if (a === "fold") { ui.closed[k] = !ui.closed[k]; try { sessionStorage.setItem("bpRcClosed", JSON.stringify(ui.closed)); } catch (x) { /* ignore */ } render(); }
      else if (a === "claim") {
        var it = model.ready[i]; if (!it || it.geo) return;
        var key = it.kind + it.id;
        act(key, function () { return (it.kind === "cash" ? api("POST", "/user/cashback/claim/" + it.id) : api("POST", "/user-game-reward/claim/" + it.id, {})).then(function (r) { useCurrency(it.cur); return r; }); }, t("done"), function () { demoApply("claim", it); });
      }
      else if (a === "play") { var r = model.ready[i]; if (r && !r.geo) { ui.played[r.kind + r.id] = true; spent(); render(); playReward(r); } }
      else if (a === "terms") {
        /* v2.45: the same pop-up as the next-deposit card (RW, 17 Nov 2026) */
        var ofi = -1, ab = null;
        model.offers.forEach(function (o, j) { if ("o" + o.id === k) ofi = j; });
        model.active.forEach(function (x) { if ("b" + x.id === k) ab = x; });
        if (ofi > -1) openBonusTerms(model.offers[ofi], { label: t("activate"), go: function () { var o = model.offers[ofi]; if (o) act("o" + o.id, function () { return api("GET", "/bonus/claim/" + o.id).then(function (r) { useCurrency(itemCur(o)); return r; }); }, t("done"), function () { demoApply("activate", o); }); } });
        else if (ab) openBonusTerms(ab, null);
        else { ui.terms[k] = !ui.terms[k]; render(); }
      }
      else if (a === "bterms") { var nx = model.next[+b.getAttribute("data-n")]; if (nx) openBonusTerms(nx); }
      else if (a === "geox") { ui.geoOpen = !ui.geoOpen; render(); }
      else if (a === "upx") { ui.upOpen = ui.upOpen === k ? null : k; render(); }
      else if (a === "cancel" || a === "decline") { ui.confirm[k] = true; render(); }
      else if (a === "cancelNo") { delete ui.confirm[k]; render(); }
      else if (a === "cancelYes") { var bo = model.active[i]; if (bo) act("b" + bo.id, function () { return api("GET", "/bonus/cancel/" + bo.id); }, null, function () { demoApply("cancel", bo); }).then(function () { delete ui.confirm["b" + bo.id]; render(); }); }
      else if (a === "declineYes") { var of = model.offers[i]; if (of) act("o" + of.id + "x", function () { return api("GET", "/bonus/cancel/offer/" + of.id); }, null, function () { demoApply("decline", of); }).then(function () { delete ui.confirm["o" + of.id]; render(); }); }
      else if (a === "activate") { var o = model.offers[i]; if (o) act("o" + o.id, function () { return api("GET", "/bonus/claim/" + o.id).then(function (r) { useCurrency(itemCur(o)); return r; }); }, t("done"), function () { demoApply("activate", o); }); }
      else if (a === "deposit") { var dn = b.getAttribute("data-n"), nd = dn != null ? model.next[+dn] : null, dc = nd ? itemCur(nd) : ""; if (dc) { useCurrency(dc); depositIn(dc); } else openDeposit(); }
      else if (a === "promos") go(L("/promo/" + CFG.promotionsSlug + "/"));
      else if (a === "promo") go(L("/promo/" + b.getAttribute("data-slug") + "/"));
      else if (a === "raffle") { var rf = readRaffle(); if (rf && rf.el) fire(rf.el); else go(L("/promo/" + CFG.raffleSlug + "/")); }
      else if (a === "streak") { if (CFG.streak.href) go(CFG.streak.href); }
      else if (a === "hf") { ui.histF = b.getAttribute("data-f"); ui.histN = CFG.historyPageSize; render(); }
      else if (a === "more") { ui.histN += CFG.historyPageSize; render(); }
      else if (a === "refhow") { ui.refHow = !ui.refHow; render(); }
      else if (a === "tab") { var tb = b.getAttribute("data-t"); if (tb === ui.tab) { if (ui.rf) return; ui.rf = tb; render(); refresh(true).then(function () { ui.rf = null; render(); }); return; } ui.tab = tb; if (ui.tab === "active" && model) sbwFetch(); render(); }
      else if (a === "vip") go(L("/promo/" + CFG.vipSlug + "/"));
      else if (a === "sportsbook") go(L("/sportsbook"));
      else if (a === "refcopy" && data && data.ref) copyText(refLink(data.ref.uid) + "&type=registration&modal=user&isReferral=true");
      else if (a === "refshare" && data && data.ref) { try { navigator.share({ title: t("rfHead", refP()), text: t("rfMsg", refP()), url: refLink(data.ref.uid) + "&type=registration&modal=user&isReferral=true" }).catch(function () { /* cancelled */ }); } catch (x) { /* ignore */ } }
      else if (a === "refterms") openTerms();
    });

    function copyText(v) {
      var done = function () { toast(t("refCopied")); };
      try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(v).then(done, fallback); return; } } catch (x) { /* fall back */ }
      fallback();
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = v; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (x) { toast(t("actErr"), true); }
        document.body.removeChild(ta);
      }
    }

    host.__crRefresh = refresh;
    refresh();
    timer = setInterval(tick, 1000);
    var bg = setInterval(function () { if (!host.isConnected) { clearInterval(bg); return; } if (!document.hidden) refresh(true); }, CFG.refreshMs);
    return host;
  }

  /* ---------- Fit: CMS text blocks cap content at ~780px (and some collapse to 0 inside a flex row).
     Size the placeholder to the page's content area (max 1180px) and center it there. ---------- */
  var MAXW = 1180, GUTTER = 16;
  function fit(el) {
    var page = el.closest(".page, .promopage, .menu-layout-content");
    if (!page) return;
    var pw = page.getBoundingClientRect().width;
    if (!pw) return;
    var w = Math.max(0, Math.min(MAXW, pw - GUTTER * 2));
    el.style.boxSizing = "border-box";
    el.style.maxWidth = "none";
    el.style.width = w + "px";
    el.style.marginLeft = "0px";
    el.style.marginRight = "0px";
    var pr = page.getBoundingClientRect(), r = el.getBoundingClientRect();
    el.style.marginLeft = Math.round(pr.left + (pr.width - w) / 2 - r.left) + "px";
  }
  function fitAll() { var els = document.querySelectorAll(CFG.mountSelector); for (var i = 0; i < els.length; i++) fit(els[i]); }

  /* ---------- Boot: mount into every placeholder, survive SPA re-renders ---------- */
  function ensure() {
    var els = document.querySelectorAll(CFG.mountSelector);
    for (var i = 0; i < els.length; i++) {
      if (!els[i].querySelector("bp-reward-center")) mount(els[i]);
      fit(els[i]);
    }
  }
  var pending = false;
  function schedule() { if (pending) return; pending = true; setTimeout(function () { pending = false; ensure(); }, 150); }
  window.BPRewardCenter = { scan: ensure, refresh: function () { var h = document.querySelectorAll("bp-reward-center"); for (var i = 0; i < h.length; i++) if (h[i].__crRefresh) h[i].__crRefresh(true); } };
  function boot() {
    ensure();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", fitAll);
    /* the sidebar opening or closing changes the content width without a window resize */
    if (window.ResizeObserver) { var c = document.querySelector(".menu-layout-content"); if (c) new ResizeObserver(fitAll).observe(c); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
