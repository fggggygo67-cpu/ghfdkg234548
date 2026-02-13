/**
 * ==========================================================
 * المحرك الإمبراطوري الشامل - نسخة محسنة فائقة السرعة
 * الإصدار: 6.1.1 - نسخة التحميل الذكي والتدريجي
 * ----------------------------------------------------------
 * تم التحديث: تحسين الأداء - تشغيل تدريجي للمكونات
 * ==========================================================
 */

// --- [ 1. المكتبة المركزية والـثوابت ] ---
const KINGDOM_CORE = {
    VER: "6.1.1",
    MASTER: "IBN HADI",
    INTEREST: 0.001,
    XP_UNIT: 10,
    ENTRY_DURATION: 10000,
    DECREE_TIME: 15000
};

// نظام التحميل الذكي
window.LOADING_PRIORITY = {
    CRITICAL: 0,     // لازم يتحمل فوراً (auth, user data)
    HIGH: 1,         // يتحمل بعد ثانية (chat, online users)
    MEDIUM: 2,       // يتحمل بعد 3 ثواني (gifts, friend requests)
    LOW: 3           // يتحمل بعد 5 ثواني (decrees, entry events)
};

// مراجع السيطرة العالمية
window.roomId = new URLSearchParams(window.location.search).get('roomId') || 'general';
window.calculateLevel = (xp) => Math.floor(Math.sqrt((xp || 0) / 100)) + 1;

// كاش للبيانات المتكررة
window.cache = {
    userPermissions: {},
    roomData: {},
    lastFetch: {}
};

// خريطة أعلام السيادة الوطنية
window.NATION_FLAGS = {
    'العراق': '🇮🇶', 'السعودية': '🇸🇦', 'سوريا': '🇸🇾', 'فلسطين': '🇵🇸', 'الأردن': '🇯🇴',
    'مصر': '🇪🇬', 'الكويت': '🇰🇼', 'الإمارات': '🇦🇪', 'قطر': '🇶🇦', 'عمان': '🇴🇲',
    'البحرين': '🇧🇭', 'لبنان': '🇱🇧', 'اليمن': '🇾🇪', 'المغرب': '🇲🇦', 'الجزائر': '🇩🇿', 
    'تونس': '🇹🇳', 'السودان': '🇸🇩', 'ليبيا': '🇱🇾'
};

// --- [ 2. محرك الـواجهة والـتنبيهات (محسن) ] ---
const RoyalUI = {
    notifications: [],
    maxNotifications: 3,
    
    notify: (msg, type = "info") => {
        // تجنب تكرار نفس الإشعار
        const notifKey = msg + type;
        if (RoyalUI.notifications.includes(notifKey)) return;
        RoyalUI.notifications.push(notifKey);
        
        let hub = document.getElementById('royal-notif-hub');
        if (!hub) {
            hub = document.createElement('div'); 
            hub.id = 'royal-notif-hub';
            hub.style = "position:fixed; top:25px; left:50%; transform:translateX(-50%); z-index:9999999; display:flex; flex-direction:column; gap:12px; width:90%; max-width:380px; pointer-events:none;";
            document.body.appendChild(hub);
        }
        
        const toast = document.createElement('div');
        const colors = { success: "#2ed573", error: "#ff4757", info: "#ffd700", warning: "#ffa500" };
        toast.style = `background:rgba(10,10,10,0.95); border:2px solid ${colors[type]}; color:#fff; padding:18px; border-radius:25px; font-size:13px; font-weight:900; text-align:center; animation: royalFadeIn 0.5s forwards; backdrop-filter:blur(15px); box-shadow:0 15px 40px rgba(0,0,0,0.6);`;
        toast.innerHTML = msg; 
        hub.appendChild(toast);
        
        setTimeout(() => { 
            if(toast) { 
                toast.style.opacity = '0'; 
                setTimeout(() => {
                    toast.remove();
                    RoyalUI.notifications = RoyalUI.notifications.filter(n => n !== notifKey);
                }, 600); 
            }
        }, 5000);
    },
    
    play: (url) => { 
        // تشغيل الصوت فقط إذا كان المستخدم متفاعل
        if (document.visibilityState === 'visible') {
            try { new Audio(url).play().catch(() => {}); } catch(e){} 
        }
    }
};
window.showNotification = RoyalUI.notify;

// --- [ 3. محرك الـمصادقة والـحماية (محسن) ] ---
let authInitialized = false;
firebase.auth().onAuthStateChanged((user) => {
    // تطبيق الثيم بشكل فوري
    requestAnimationFrame(() => applyKingdomTheme());
    
    if (user) {
        window.currentUser = user;
        
        // تحميل بيانات المستخدم مع Debouncing
        let userDataTimeout;
        db.ref(`users/${user.uid}`).on('value', snap => {
            clearTimeout(userDataTimeout);
            userDataTimeout = setTimeout(() => {
                const data = snap.val();
                if (!data) return;

                // رصد التسلل أو الحظر
                if (data.isBanned) {
                    window.location.replace("index.html");
                    return;
                }

                // رصد الترقية للمستويات العليا (باستخدام requestAnimationFrame)
                const oldLvl = window.calculateLevel(window.userData?.xp || 0);
                const newLvl = window.calculateLevel(data.xp || 0);
                if (newLvl > oldLvl && window.userData) {
                    requestAnimationFrame(() => triggerImperialLevelUp(newLvl));
                }

                window.userData = data;
                
                // تشغيل الأنظمة بشكل تدريجي
                if(!authInitialized) {
                    authInitialized = true;
                    // تأخير تشغيل الأنظمة لتحميل الصفحة أولاً
                    setTimeout(() => igniteKingdomSystems(), 100);
                }
            }, 300); // Debounce 300ms
        });
    } else {
        const path = window.location.pathname;
        if (!path.includes('login.html') && !path.includes('index.html') && !path.includes('rooms.html')) {
            window.location.replace('login.html');
        }
    }
});

// --- [ 4. بـدء تـشغيل الـأنظمة الـسيادية (بشكل تدريجي) ] ---
async function igniteKingdomSystems() {
    console.log(`%c 🔱 KINGDOM CORE v${KINGDOM_CORE.VER} ONLINE 🔱 `, "background: gold; color: #000; font-weight: bold; padding: 5px;");
    
    // المستوى 0: أساسيات فورية
    await loadCriticalSystems();
    
    // المستوى 1: بعد ثانية
    setTimeout(() => loadHighPrioritySystems(), 1000);
    
    // المستوى 2: بعد 3 ثواني
    setTimeout(() => loadMediumPrioritySystems(), 3000);
    
    // المستوى 3: بعد 5 ثواني
    setTimeout(() => loadLowPrioritySystems(), 5000);
}

// أنظمة حرجة تتحمل فوراً
async function loadCriticalSystems() {
    try {
        // ✅ التحقق من صلاحية الدخول للغرفة
        if (window.roomId && window.currentUser && window.userData) {
            if (typeof window.checkRoomAccess === 'function') {
                const access = await window.checkRoomAccess(window.roomId, window.currentUser.uid);
                if (!access.allowed) {
                    RoyalUI.notify(`🚫 لا تملك صلاحية دخول هذه الغرفة!`, "error");
                    setTimeout(() => window.location.replace("rooms.html"), 3000);
                    return false;
                }
            }
        }
        
        // تفعيل العداد الفوري
        if (typeof activateOnlineCounter === 'function') {
            activateOnlineCounter();
        }
        
        return true;
    } catch (e) {
        console.error("خطأ في الأنظمة الحرجة:", e);
        return false;
    }
}

// أنظمة عالية الأولوية
function loadHighPrioritySystems() {
    console.log("📦 تحميل الأنظمة عالية الأولوية...");
    
    // الدردشة أولاً
    if(typeof window.listenForMessages === 'function') {
        window.listenForMessages();
    }
    
    // المستخدمين المتصلين
    if(typeof window.listenForOnlineUsers === 'function') {
        window.listenForOnlineUsers();
    }
    
    // تحديث واجهة الصلاحيات
    if(typeof activateUIVisibility === 'function') {
        activateUIVisibility();
    }
}

// أنظمة متوسطة الأولوية
function loadMediumPrioritySystems() {
    console.log("📦 تحميل الأنظمة المتوسطة...");
    
    // طلبات الصداقة
    if(typeof window.listenForFriendRequests === 'function') {
        window.listenForFriendRequests();
    }
    
    // نظام الكتم
    if(typeof activateModeration === 'function') {
        activateModeration();
    }
    
    // نظام التحكم عن بعد (مهم لكن ليس حرج)
    setTimeout(() => {
        if(typeof activateRemoteControl === 'function') {
            activateRemoteControl();
        }
    }, 500);
}

// أنظمة منخفضة الأولوية
function loadLowPrioritySystems() {
    console.log("📦 تحميل الأنظمة المنخفضة...");
    
    // الهدايا - تحميل متأخر
    if(typeof window.listenForGifts === 'function') {
        window.listenForGifts();
    }
    
    // مراسم الدخول
    if(typeof activateEntryProtocol === 'function') {
        activateEntryProtocol();
    }
    
    // المراسيم العالمية
    if(typeof activateGlobalDecrees === 'function') {
        activateGlobalDecrees();
    }
    
    // الأرباح التلقائية (مرة كل ساعة مش كل يوم)
    processWealthGrowth();
}

// --- [ 5. مركز الـقيادة والـسيطرة (محسن) ] ---
function activateRemoteControl() {
    // استخدام once بدل on للتخفيف
    db.ref('globalCommands').limitToLast(1).on('child_added', snap => {
        const cmd = snap.val();
        if(!cmd || (Date.now() - cmd.timestamp > 12000)) return;

        const execute = {
            'freeze': () => {
                document.body.innerHTML = '<div style="height:100vh; display:flex; align-items:center; justify-content:center; background:#000; color:gold; font-weight:900; text-align:center; padding:30px; flex-direction:column; animation:fadeIn 1s;"><i class="fas fa-snowflake" style="font-size:100px; margin-bottom:30px; filter:drop-shadow(0 0 20px cyan);"></i><h1 style="font-size:32px;">لقد تـم تـجميد وصولك بـأمر السيادة! ❄️</h1><p style="margin-top:20px; color:#555;">المملكة تـرصد كل حـركة...</p></div>';
                RoyalUI.play('https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3');
            },
            'shutdown': () => { document.body.style.opacity = '0'; document.body.style.pointerEvents = 'none'; },
            'poweron': () => { document.body.style.opacity = '1'; document.body.style.pointerEvents = 'auto'; },
            'logout': () => firebase.auth().signOut().then(() => window.location.replace("index.html")),
            'redirect': () => window.location.href = "https://google.com",
            'wipe': () => { localStorage.clear(); sessionStorage.clear(); location.reload(); }
        };
        if(execute[cmd.type]) execute[cmd.type]();
    });
}

// --- [ 6. ميزات الـمالك والـسطوة الإدارية (محسنة) ] ---
function activateModeration() {
    if (!window.roomId) return;
    
    // محرك "إطباق الصمت" على الغرفة (مع debounce)
    let muteTimeout;
    db.ref(`rooms/${window.roomId}/isMuted`).on('value', snap => {
        clearTimeout(muteTimeout);
        muteTimeout = setTimeout(() => {
            const isMuted = snap.val() || false;
            const input = document.getElementById('messageInput');
            if (!window.userData || !input) return;
            
            const rank = window.userData.rank || 'رعية';
            const isProgrammer = ['مبرمج المملكة', 'مبرمج التطبيق'].includes(rank);
            
            // استخدام الكاش لتفادي استعلام Firebase المتكرر
            if (isProgrammer) {
                if (input) input.disabled = false;
                return;
            }
            
            checkRoomOwner(window.roomId, window.currentUser?.uid).then(isOwner => {
                if (input) {
                    if (isMuted && !isOwner && !isProgrammer) {
                        input.disabled = true;
                        input.placeholder = "🔇 الـديوان فـي حالة صـمت...";
                    } else {
                        input.disabled = false;
                        input.placeholder = "✍️ اكتب هنا...";
                    }
                }
            });
        }, 300);
    });
    
    // محرك كتم المستخدمين الفردي (مع تحسين)
    db.ref(`rooms/${window.roomId}/mutedUsers`).on('child_added', snap => {
        const mutedUid = snap.key;
        if (mutedUid === window.currentUser?.uid) {
            const input = document.getElementById('messageInput');
            if (input) {
                input.disabled = true;
                input.placeholder = "🔇 تـم كتمك من قبل الإدارة";
            }
        }
    });
    
    db.ref(`rooms/${window.roomId}/mutedUsers`).on('child_removed', snap => {
        const mutedUid = snap.key;
        if (mutedUid === window.currentUser?.uid) {
            const input = document.getElementById('messageInput');
            if (input) {
                input.disabled = false;
                input.placeholder = "✍️ اكتب هنا...";
            }
        }
    });
}

// دالة مساعدة مع كاش
async function checkRoomOwner(roomId, uid) {
    if (!roomId || !uid) return false;
    
    const cacheKey = `owner_${roomId}_${uid}`;
    if (window.cache[cacheKey] && Date.now() - window.cache[`${cacheKey}_time`] < 30000) {
        return window.cache[cacheKey];
    }
    
    try {
        const snap = await db.ref(`rooms/${roomId}/ownerId`).once('value');
        const ownerId = snap.val();
        const isOwner = ownerId === uid;
        
        window.cache[cacheKey] = isOwner;
        window.cache[`${cacheKey}_time`] = Date.now();
        
        return isOwner;
    } catch {
        return false;
    }
}

// --- [ 6.1. تفعيل أزرار التحكم حسب الصلاحيات ] ---
function activateUIVisibility() {
    const settingsBtn = document.getElementById('btnRoomSettings');
    const clearChatBtn = document.getElementById('toolClearChat');
    if (!window.userData || !window.roomId || !window.currentUser) return;

    const rank = window.userData.rank || 'رعية';
    const myUid = window.currentUser.uid;
    const isProgrammer = (rank === 'مبرمج المملكة' || rank === 'مبرمج التطبيق');
    
    // مبرمج المملكة يرى كل الأزرار فوراً
    if (isProgrammer) {
        if (settingsBtn) settingsBtn.style.display = 'flex';
        if (clearChatBtn) clearChatBtn.style.display = 'flex';
        return;
    }
    
    // للبقية، تحقق من الملكية
    checkRoomOwner(window.roomId, myUid).then(isOwner => {
        const isRoomManager = (isOwner || rank === 'مدير');
        const isMinister = (rank === 'الوزير' && isOwner);
        
        if (settingsBtn) {
            settingsBtn.style.display = isRoomManager ? 'flex' : 'none';
        }
        
        if (clearChatBtn) {
            clearChatBtn.style.display = (isRoomManager || isMinister) ? 'flex' : 'none';
        }
    });
}

// --- [ 7. مـراسم الـدخول والـمراسيم الـملكـية (محسنة) ] ---
function activateEntryProtocol() {
    if(!window.userData?.entryVideo || !window.roomId) return;
    
    // إعلان الدخول (مرة واحدة فقط)
    if (!sessionStorage.getItem(`entered_${window.roomId}`)) {
        db.ref(`rooms/${window.roomId}/entryEvents`).push({ 
            name: window.userData.username, 
            video: window.userData.entryVideo, 
            timestamp: firebase.database.ServerValue.TIMESTAMP 
        });
        sessionStorage.setItem(`entered_${window.roomId}`, 'true');
    }

    // رصد دخول الآخرين
    db.ref(`rooms/${window.roomId}/entryEvents`).limitToLast(1).on('child_added', snap => {
        const entry = snap.val();
        if (entry && entry.video && (Date.now() - (entry.timestamp || 0)) < 15000) {
            triggerEntryVideo(entry.video, entry.name);
        }
    });
}

function activateGlobalDecrees() {
    const overlay = document.getElementById('globalDecreeOverlay');
    if(!overlay) return;
    
    db.ref('globalDecrees').limitToLast(1).on('child_added', snap => {
        const decree = snap.val();
        if(!decree || (Date.now() - decree.timestamp > 15000)) return;
        
        overlay.innerHTML = `<div class="decree-bar ${decree.style || ''}"><div style="font-size:11px; opacity:0.8; margin-bottom:8px; font-weight:900;">📢 مرسوم من [ ${decree.senderName} ]</div><div style="font-size:18px;">${decree.message}</div></div>`;
        overlay.style.display = 'flex';
        RoyalUI.play('https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3');
        
        setTimeout(() => { 
            overlay.style.display = 'none'; 
        }, 12000);
    });
}

// --- [ 8. أنظمة الـنمو الـمالـي والـترقية ] ---
function triggerImperialLevelUp(lvl) {
    // تجنب تكرار الرسالة
    if (sessionStorage.getItem(`levelup_${lvl}`)) return;
    sessionStorage.setItem(`levelup_${lvl}`, 'true');
    
    const div = document.createElement('div');
    div.style = "position:fixed; inset:0; z-index:999999; background:rgba(0,0,0,0.9); display:flex; align-items:center; justify-content:center; backdrop-filter:blur(20px); animation: fadeIn 0.6s;";
    div.innerHTML = `<div style="text-align:center; animation:royalPop 0.8s forwards;"><i class="fas fa-crown" style="font-size:130px; color:gold; filter:drop-shadow(0 0 40px gold);"></i><h1 style="color:#fff; font-size:45px; margin-top:25px; font-weight:900; font-family:'Amiri';">ارتقاء سيادي!</h1><p style="color:gold; font-size:26px; font-weight:900;">لقد وصلت لـلمستوى [ ${lvl} ]</p><div style="margin-top:30px; height:4px; width:150px; background:gold; border-radius:10px; margin-left:auto; margin-right:auto;"></div></div>`;
    document.body.appendChild(div);
    
    RoyalUI.play('https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3');
    
    setTimeout(() => { 
        div.style.opacity = '0'; 
        setTimeout(() => div.remove(), 800); 
    }, 6000);
}

async function processWealthGrowth() {
    if (!window.userData || !window.currentUser) return;
    
    // تحقق إذا تم اليوم
    const lastInterest = localStorage.getItem('last_interest_' + window.currentUser.uid);
    const today = new Date().toDateString();
    
    if (lastInterest === today) return;
    
    const savings = window.userData.bankSavings || 0;
    if (savings > 0) {
        const profit = Math.floor(savings * KINGDOM_CORE.INTEREST);
        await db.ref(`users/${window.currentUser.uid}/bankSavings`).transaction(s => (s || 0) + profit);
        RoyalUI.notify(`🪙 أرباح الـخزنة: +${profit}`, "success");
        localStorage.setItem('last_interest_' + window.currentUser.uid, today);
    }
}

// --- [ 9. الـتنسيق والـجمالية الـعليا (محسنة) ] ---
function applyKingdomTheme() {
    const theme = localStorage.getItem('royal_chat_theme') || 'default';
    const themes = {
        'default': { bg: 'radial-gradient(circle at center, #1a0520 0%, #000 100%)', accent: '#FFD700' },
        'ruby': { bg: 'radial-gradient(circle at center, #2a0505 0%, #000 100%)', accent: '#ff4757' },
        'emerald': { bg: 'radial-gradient(circle at center, #052a05 0%, #000 100%)', accent: '#2ed573' },
        'ocean': { bg: 'radial-gradient(circle at center, #05052a 0%, #000 100%)', accent: '#1e90ff' }
    };
    const t = themes[theme] || themes['default'];
    
    // استخدام transform بدل تغيير style مباشرة للتقليل من reflow
    requestAnimationFrame(() => {
        document.body.style.background = t.bg;
        document.documentElement.style.setProperty('--gold', t.accent);
    });
    
    // إضافة الأنماط مرة واحدة فقط
    if (!document.getElementById('imperial-core-style')) {
        let style = document.createElement('style');
        style.id = 'imperial-core-style';
        style.innerHTML = `
            .top-icons-bar .side-icon i, .nav-royal-item i, .btn-menu i, .main-seat-btn, .send-btn i { color: ${t.accent} !important; }
            .badge, .points-badge, .btn-gold, .btn-recharge { background: ${t.accent} !important; }
            .top-icons-bar, .bottom-nav-royal, .royal-sidebar { border-color: ${t.accent}33 !important; }
            @keyframes royalFadeIn { from { opacity:0; transform:translateY(-20px); } to { opacity:1; transform:translateY(0); } }
            @keyframes royalPop { 0% { transform:scale(0.5); opacity:0; } 100% { transform:scale(1); opacity:1; } }
        `;
        document.head.appendChild(style);
    }
}

// --- [ 10. الـأدوات والـمقتنيات ] ---
function activateOnlineCounter() {
    const badge = document.getElementById('onlineBadge');
    if (badge) {
        db.ref(`rooms/${window.roomId}/online`).on('value', snap => {
            requestAnimationFrame(() => {
                const count = snap.numChildren();
                badge.textContent = count;
                badge.style.display = count > 0 ? 'flex' : 'none';
            });
        });
    }
}

window.toggleQuickTools = function() {
    const qt = document.getElementById('quickTools');
    if(qt) {
        qt.style.display = (qt.style.display === 'flex' ? 'none' : 'flex');
    }
};

window.fixAvatar = function(url) { 
    if (!url || typeof url !== 'string' || url.length < 10) {
        return "https://ui-avatars.com/api/?background=random&color=fff&name=User";
    }
    return url; 
};

// --- [ 11. وظائف الـسطوة الـبرمجية ] ---
window.ImperialEngine = {
    sanitize: (text) => { 
        const d = document.createElement('div'); 
        d.textContent = text; 
        return d.innerHTML; 
    },
    
    format: (n) => new Intl.NumberFormat('ar-EG').format(n),
    
    getRankColor: (r) => { 
        const c = { 
            'مبرمج المملكة': '#ff4757', 
            'مبرمج التطبيق': '#ff4757',
            'مالك': 'gold', 
            'مدير': '#FFD700',
            'وزير': 'orange',
            'مشرف': '#3498db',
            'النخبة': '#9b59b6',
            'الذهبية': '#f1c40f',
            'رعية': '#95a5a6'
        };
        return c[r] || '#eee';
    },
    
    // التحقق من صلاحيات المستخدم (مع كاش)
    hasPermission: async function(roomId, permission) {
        if (!window.userData || !window.currentUser) return false;
        
        const rank = window.userData.rank || 'رعية';
        const isProgrammer = (rank === 'مبرمج المملكة' || rank === 'مبرمج التطبيق');
        
        if (isProgrammer) return true;
        
        const cacheKey = `perm_${roomId}_${permission}`;
        if (window.cache[cacheKey] && Date.now() - window.cache[`${cacheKey}_time`] < 10000) {
            return window.cache[cacheKey];
        }
        
        try {
            const isOwner = await checkRoomOwner(roomId, window.currentUser.uid);
            let result = false;
            
            switch(permission) {
                case 'manage_room':
                    result = isOwner || rank === 'مدير';
                    break;
                case 'kick':
                case 'mute':
                    result = isOwner || rank === 'مدير' || rank === 'مشرف' || rank === 'وزير';
                    break;
                case 'clear_chat':
                    result = isOwner || rank === 'مدير' || rank === 'وزير';
                    break;
                case 'promote':
                    result = isOwner || rank === 'مدير';
                    break;
                default:
                    result = false;
            }
            
            window.cache[cacheKey] = result;
            window.cache[`${cacheKey}_time`] = Date.now();
            
            return result;
        } catch {
            return false;
        }
    }
};

console.log(`%c [SUCCESS] IMPERIAL CORE v${KINGDOM_CORE.VER} - نسخة التحميل الذكي`, "color: #2ed573; font-weight: bold;");
console.log(`%c ✅ تم تحسين الأداء: تشغيل تدريجي + كاش ذكي`, "color: gold; font-weight: bold;");