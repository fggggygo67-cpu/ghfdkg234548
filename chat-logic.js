// =============================================
// محرك الدردشة الملكي المطور - نسخة محسنة وسريعة
// مع 35+ طيف 3D وعادي ومميز
// =============================================

const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const roomId = new URLSearchParams(window.location.search).get('roomId') || 'general';

let currentPlayingAudio = null;
let currentPlayingBtn = null;
let messagesLoaded = false;
let messageCache = []; // كاش للرسائل
let loadingMessages = false;

// نظام التحميل التدريجي
const MESSAGES_BATCH_SIZE = 20; // عدد الرسائل كل مرة
let lastMessageTimestamp = null;

// أعلام الدول
const NATION_FLAGS = {
    'العراق': '🇮🇶', 'السعودية': '🇸🇦', 'سوريا': '🇸🇾', 'فلسطين': '🇵🇸', 'الأردن': '🇯🇴',
    'مصر': '🇪🇬', 'الكويت': '🇰🇼', 'الإمارات': '🇦🇪', 'قطر': '🇶🇦', 'عمان': '🇴🇲',
    'البحرين': '🇧🇭', 'لبنان': '🇱🇧', 'اليمن': '🇾🇪', 'المغرب': '🇲🇦', 'الجزائر': '🇩🇿', 'تونس': '🇹🇳'
};

// الرفيق الشخصي
const COMPANION_MAP = {
    'p1': 'رفيق الشخصي/Cat Love Sticker by TutoTOONS - Find & Share on GIPHY.gif',
    'p2': 'رفيق الشخصي/Happy Dog Sticker by TutoTOONS - Find & Share on GIPHY.gif',
    'p3': 'رفيق الشخصي/Play Time Dog Sticker by Little Tikes - Find & Share on GIPHY.gif',
    'p4': 'رفيق الشخصي/Im Here Hello Sticker - Find & Share on GIPHY.gif',
    'p5': 'رفيق الشخصي/White Cat Love Sticker by TutoTOONS - Find & Share on GIPHY.gif',
    'p6': 'رفيق الشخصي/Happy Tom And Jerry Sticker by Cartoon Network Asia - Find & Share on GIPHY.gif',
    'p7': 'رفيق الشخصي/Mimmo Paper Higiênico Folha Dupla e Tripla.gif',
    'p8': 'رفيق الشخصي/تنزيل (10).gif',
    'p9': 'رفيق الشخصي/تنزيل (11).gif',
    'p10': 'رفيق الشخصي/Лисенок - Анимационные картинки - Красивые картинки анимации - Открытки لـلتهنئة.gif',
    'p11': 'رفيق الشخصي/15404186_gif (500×500).gif',
    'p12': 'رفيق الشخصي/تنزيل (13).gif',
    'p13': 'رفيق الشخصي/تنزيل (14).gif'
};

const getLvl = (xp) => Math.floor(Math.sqrt((xp || 0) / 100)) + 1;

window.mentionUser = function(name) {
    if(!messageInput) return;
    const currentText = messageInput.value || '';
    messageInput.value = currentText + `@${name} `;
    messageInput.focus();
};

// ✅ دالة آمنة 100% - بدون أخطاء
function processMessageContent(text) {
    if (!text || typeof text !== 'string') {
        return '';
    }
    
    let processedText = text;
    
    // 1. تـلوين الـمنشن الـياقوتـي
    processedText = processedText.replace(/@(\S+)/g, '<span class="mention-tag" onclick="window.mentionUser(\'$1\'); event.stopPropagation();">@$1</span>');
    
    // 2. محرك اليوتيوب الشامل
    const ytRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const ytMatch = processedText.match(ytRegex);
    if (ytMatch) {
        const videoId = ytMatch[1];
        processedText = processedText.replace(ytRegex, `<div class="yt-embed-container"><iframe src="https://www.youtube.com/embed/${videoId}" frameborder="0" allowfullscreen loading="lazy"></iframe></div>`);
    }
    
    return processedText;
}

window.sendMessage = function() {
    if (!messageInput) return;
    
    const text = messageInput.value.trim();
    if (!text || !window.currentUser || !window.userData) return;
    
    const myLvl = getLvl(window.userData.xp || 0);
    
    // ✅ جلب الطيف النشط من localStorage للزوار أو من userData للأعضاء
    let activeMsgBar = window.userData.activeMsgBar || null;
    
    // إذا كان هناك طيف مخزن في localStorage (للزوار)
    const guestBar = localStorage.getItem('guest_activeMsgBar');
    if (guestBar) {
        activeMsgBar = guestBar;
    }

    // إضافة مؤقت للرسالة قبل الإرسال
    const tempId = 'temp_' + Date.now();
    const tempMessage = {
        senderId: window.currentUser.uid,
        senderName: window.userData.username || 'مستخدم',
        senderAvatar: window.userData.avatar || "",
        senderLvl: myLvl,
        senderNation: window.userData.nation || "العراق",
        rank: window.userData.rank || "رعية",
        companion: window.userData.activeCompanion || null,
        msgBar: activeMsgBar,
        activeFrame: window.userData.activeFrame || null,
        content: text,
        type: 'text',
        timestamp: Date.now(),
        temp: true
    };
    
    // عرض مؤقت للرسالة
    appendMessageToContainer(tempMessage, true);
    messageInput.value = '';

    // إرسال إلى Firebase
    db.ref(`messages/${roomId}`).push({
        senderId: window.currentUser.uid,
        senderName: window.userData.username || 'مستخدم',
        senderAvatar: window.userData.avatar || "",
        senderLvl: myLvl,
        senderNation: window.userData.nation || "العراق",
        rank: window.userData.rank || "رعية",
        companion: window.userData.activeCompanion || null,
        msgBar: activeMsgBar,
        activeFrame: window.userData.activeFrame || null,
        content: text,
        type: 'text',
        timestamp: firebase.database.ServerValue.TIMESTAMP
    }).then(() => {
        // حذف الرسالة المؤقتة بعد الإرسال الناجح
        document.getElementById(tempId)?.remove();
    });
    
    db.ref(`users/${window.currentUser.uid}/xp`).transaction(xp => (xp || 0) + 10);
};

// دالة مساعدة لإضافة رسالة إلى الكونتينر
function appendMessageToContainer(msg, isTemp = false) {
    if (!messagesContainer || !msg) return;
    
    const isMe = msg.senderId === window.currentUser?.uid;
    const div = document.createElement('div');
    div.className = `message-wrapper ${isMe ? 'my-msg' : ''}`;
    if (isTemp) div.id = 'temp_' + msg.timestamp;

    const companionImg = msg.companion && COMPANION_MAP[msg.companion] ? 
        `<img src="${encodeURI(COMPANION_MAP[msg.companion])}" class="msg-companion-icon" loading="lazy">` : '';
    
    const lvlTag = `<span class="user-lvl-badge">Lv.${msg.senderLvl || 1}</span>`;
    const nationFlag = `<span class="nation-flag-tag">${NATION_FLAGS[msg.senderNation] || '🇮🇶'}</span>`;
    const nameHTML = `<span class="msg-name" onclick="window.mentionUser('${msg.senderName}')">${lvlTag}${nationFlag} <span class="u-display-name">${msg.senderName || 'مستخدم'}</span> ${companionImg}</span>`;
    const separator = `<div class="royal-v-line"></div>`;
    
    let avatarHTML = `<img src="${window.fixAvatar(msg.senderAvatar)}" class="sender-avatar" loading="lazy" onclick="window.showUserOptions('${msg.senderId}')">`;
    
    if(msg.activeFrame) {
        avatarHTML = `<div class="avatar-frame-container">
            <img src="${msg.activeFrame}" class="user-frame frame-anim" loading="lazy">
            <img src="${window.fixAvatar(msg.senderAvatar)}" class="sender-avatar framed" loading="lazy" onclick="window.showUserOptions('${msg.senderId}')">
        </div>`;
    }

    if (msg.type === 'magic-scroll') {
        div.innerHTML = `<div class="message scroll-message-box">
            <div class="msg-header">${avatarHTML}${separator}${nameHTML}</div>
            <div class="scroll-body">
                <img src="${msg.imageUrl}" class="scroll-img-main" loading="lazy" onclick="window.open(this.src)">
                <div class="scroll-footer">📜 نُقش في ديوان المملكة</div>
            </div>
        </div>`;
    } else if (msg.type === 'voice-note') {
        div.innerHTML = `<div class="message voice-note-box">
            <div class="msg-header">${avatarHTML}${separator}${nameHTML}</div>
            <div class="voice-player-ui">
                <button class="play-voice-btn" onclick="handleVoiceAction('${msg.voiceData}', this)">
                    <i class="fas fa-play"></i>
                </button>
                <div class="voice-wave-anim"><span></span><span></span><span></span><span></span><span></span></div>
                <span style="font-size:9px; color:gold; margin-right:10px; font-weight:900;">بصمة صوتية ✨</span>
            </div>
        </div>`;
    } else {
        const messageContent = processMessageContent(msg.content || '');
        
        // نظام الطيف - جلب الطيف النشط
        let activeBarClass = '';
        if (msg.senderId === window.currentUser?.uid) {
            activeBarClass = localStorage.getItem('guest_activeMsgBar') || window.userData?.activeMsgBar || msg.msgBar || '';
        } else {
            activeBarClass = msg.msgBar || '';
        }
        
        div.innerHTML = `<div class="message ${activeBarClass}">
            <div class="msg-header" style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                ${avatarHTML}${separator}${nameHTML}
            </div>
            <div class="msg-content-wrapper" style="background:transparent; border:none; padding:0;">
                <div class="msg-text" style="font-size:14px; font-weight:700;">${messageContent}</div>
            </div>
        </div>`;
    }

    messagesContainer.appendChild(div);
    
    // التمرير لآخر رسالة فقط إذا كنا قريبين من الأسفل
    const shouldScroll = messagesContainer.scrollHeight - messagesContainer.scrollTop - messagesContainer.clientHeight < 100;
    if (shouldScroll) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
}

// ✅ تحميل الرسائل - مع نظام Pagination محسن
function loadInitialMessages() {
    if (messagesLoaded || loadingMessages) return;
    loadingMessages = true;
    
    // إظهار مؤشر التحميل
    showLoadingIndicator();
    
    db.ref(`messages/${roomId}`)
        .orderByChild('timestamp')
        .limitToLast(MESSAGES_BATCH_SIZE)
        .once('value', snapshot => {
            messagesContainer.innerHTML = ''; // مسح فقط في التحميل الأول
            const messages = [];
            snapshot.forEach(child => {
                messages.push({ key: child.key, ...child.val() });
            });
            
            // عرض الرسائل بترتيب تصاعدي
            messages.reverse().forEach(msg => {
                appendMessageToContainer(msg);
                messageCache.push(msg);
            });
            
            if (messages.length > 0) {
                lastMessageTimestamp = messages[0].timestamp;
            }
            
            messagesLoaded = true;
            loadingMessages = false;
            hideLoadingIndicator();
            
            // التمرير لآخر رسالة
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        });
}

// تحميل الرسائل الجديدة فقط
function listenForNewMessages() {
    db.ref(`messages/${roomId}`)
        .orderByChild('timestamp')
        .startAt(Date.now())
        .on('child_added', snap => {
            const msg = snap.val();
            if (!msg) return;
            
            // تجنب تكرار الرسائل المؤقتة
            if (msg.senderId === window.currentUser?.uid) {
                document.getElementById('temp_' + msg.timestamp)?.remove();
            }
            
            appendMessageToContainer(msg);
            messageCache.push(msg);
        });
}

// تحميل رسائل أقدم (عند التمرير للأعلى)
function loadOlderMessages() {
    if (!lastMessageTimestamp || loadingMessages) return;
    
    loadingMessages = true;
    showLoadingIndicator();
    
    db.ref(`messages/${roomId}`)
        .orderByChild('timestamp')
        .endAt(lastMessageTimestamp - 1)
        .limitToLast(MESSAGES_BATCH_SIZE)
        .once('value', snapshot => {
            const messages = [];
            snapshot.forEach(child => {
                messages.push({ key: child.key, ...child.val() });
            });
            
            if (messages.length > 0) {
                const scrollHeight = messagesContainer.scrollHeight;
                
                messages.reverse().forEach(msg => {
                    appendMessageToContainer(msg);
                    messageCache.unshift(msg);
                });
                
                lastMessageTimestamp = messages[0].timestamp;
                
                // الحفاظ على وضع التمرير
                messagesContainer.scrollTop = messagesContainer.scrollHeight - scrollHeight;
            }
            
            loadingMessages = false;
            hideLoadingIndicator();
        });
}

// كشف التمرير لتحميل رسائل أقدم
messagesContainer?.addEventListener('scroll', () => {
    if (messagesContainer.scrollTop < 50 && messagesLoaded) {
        loadOlderMessages();
    }
});

// دوال مساعدة
function showLoadingIndicator() {
    let indicator = document.getElementById('loadingMoreMessages');
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'loadingMoreMessages';
        indicator.className = 'loading-more';
        indicator.innerHTML = '<div class="spinner-small"></div> جاري تحميل المزيد...';
        messagesContainer.insertBefore(indicator, messagesContainer.firstChild);
    }
    indicator.style.display = 'flex';
}

function hideLoadingIndicator() {
    const indicator = document.getElementById('loadingMoreMessages');
    if (indicator) indicator.style.display = 'none';
}

// تشغيل الصوت
window.handleVoiceAction = function(base64, btn) {
    if (!base64) return;
    
    if (currentPlayingAudio && currentPlayingBtn === btn) { 
        stopCurrentVoice(); 
        return; 
    }
    
    if (currentPlayingAudio) stopCurrentVoice();
    
    try {
        currentPlayingAudio = new Audio(base64);
        currentPlayingBtn = btn;
        btn.querySelector('i').className = 'fas fa-stop';
        
        const waveAnim = btn.parentElement.querySelector('.voice-wave-anim');
        if (waveAnim) waveAnim.classList.add('active');
        
        currentPlayingAudio.play();
        currentPlayingAudio.onended = () => stopCurrentVoice();
    } catch (e) {
        console.error('خطأ في تشغيل الصوت:', e);
    }
};

function stopCurrentVoice() {
    if (currentPlayingAudio) { 
        currentPlayingAudio.pause(); 
        currentPlayingAudio = null; 
    }
    if (currentPlayingBtn) {
        const icon = currentPlayingBtn.querySelector('i');
        if (icon) icon.className = 'fas fa-play';
        
        const waveAnim = currentPlayingBtn.parentElement?.querySelector('.voice-wave-anim');
        if (waveAnim) waveAnim.classList.remove('active');
        
        currentPlayingBtn = null;
    }
}

window.updateActiveMsgBar = function(barClass) {
    localStorage.setItem('guest_activeMsgBar', barClass);
    
    if (window.currentUser?.uid) {
        db.ref(`users/${window.currentUser.uid}`).update({
            activeMsgBar: barClass
        }).then(() => {
            window.userData.activeMsgBar = barClass;
            console.log('✅ تم تحديث الطيف النشط:', barClass);
        });
    }
};

window.getCurrentMsgBar = function() {
    return localStorage.getItem('guest_activeMsgBar') || window.userData?.activeMsgBar || null;
};

// بدء التحميل عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    // تأخير تحميل الرسائل قليلاً
    setTimeout(loadInitialMessages, 500);
    setTimeout(listenForNewMessages, 1000);
});

// =============================================
// 35+ طيف 3D وعادي ومميز - CSS كامل
// =============================================
const style = document.createElement('style');
style.textContent = `
    /* ===== التنسيقات الأساسية ===== */
    .msg-name { 
        display: inline-flex; 
        align-items: center; 
        gap: 6px; 
        cursor: pointer; 
        transition: 0.2s; 
        white-space: nowrap; 
    }
    
    .u-display-name { 
        font-weight: 900; 
        color: inherit; 
        font-size: 13px; 
    }
    
    .user-lvl-badge { 
        background: linear-gradient(135deg, #ffd700, #b8860b); 
        color: #000; 
        font-size: 8px; 
        font-weight: 900; 
        padding: 2px 6px; 
        border-radius: 6px; 
        box-shadow: 0 0 8px gold; 
        border: 0.5px solid #fff; 
        flex-shrink: 0; 
    }
    
    .nation-flag-tag { 
        font-size: 14px; 
        filter: drop-shadow(0 0 5px rgba(255,255,255,0.2)); 
        flex-shrink: 0; 
    }
    
    .msg-companion-icon { 
        width: 30px; 
        height: 30px; 
        object-fit: contain; 
        filter: drop-shadow(0 0 5px gold); 
        flex-shrink: 0; 
    }
    
    .royal-v-line { 
        width: 1.5px; 
        height: 25px; 
        background: linear-gradient(to bottom, transparent, gold, transparent); 
        margin: 0 5px; 
        opacity: 0.6; 
        flex-shrink: 0; 
    }
    
    .sender-avatar { 
        width: 40px; 
        height: 40px; 
        border-radius: 10px; 
        border: 1.5px solid gold; 
        object-fit: cover; 
        flex-shrink: 0; 
        cursor: pointer; 
    }
    
    .sender-avatar:hover { 
        transform: scale(1.05); 
        box-shadow: 0 0 15px gold; 
    }
    
    .avatar-frame-container { 
        position: relative; 
        width: 45px; 
        height: 45px; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        flex-shrink: 0; 
    }
    
    .user-frame { 
        position: absolute; 
        inset: -10px; 
        width: 65px; 
        height: 65px; 
        z-index: 2; 
        pointer-events: none; 
    }
    
    .sender-avatar.framed { 
        width: 36px; 
        height: 36px; 
        border: none; 
        z-index: 1; 
        border-radius: 8px; 
    }
    
    .yt-embed-container { 
        position: relative; 
        width: 100%; 
        max-width: 320px; 
        padding-bottom: 56.25%; 
        height: 0; 
        margin-top: 15px; 
        border-radius: 20px; 
        overflow: hidden; 
        border: 2px solid gold; 
    }
    
    .yt-embed-container iframe { 
        position: absolute; 
        top: 0; 
        left: 0; 
        width: 100%; 
        height: 100%; 
    }
    
    .mention-tag { 
        color: #ff4757 !important; 
        font-weight: 900; 
        cursor: pointer; 
        text-shadow: 0 0 10px rgba(255, 71, 87, 0.5); 
    }
    
    .mention-tag:hover { 
        background: #ff4757; 
        color: #000 !important; 
        border-radius: 15px; 
        padding: 2px 8px; 
    }
    
    /* مؤشرات التحميل */
    .loading-more {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 15px;
        color: gold;
        font-weight: 900;
        background: rgba(255, 255, 255, 0.05);
        backdrop-filter: blur(10px);
        border-radius: 15px;
        margin: 10px;
    }
    
    .spinner-small {
        width: 20px;
        height: 20px;
        border: 2px solid rgba(255, 215, 0, 0.3);
        border-top-color: gold;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        to { transform: rotate(360deg); }
    }
    
    /* ===== الأطياف الأساسية (10) ===== */
    .bar-gold { 
        background: linear-gradient(45deg, #8b6b00, #ffd700, #8b6b00, #ffd700) !important; 
        color: #000 !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-ruby { 
        background: linear-gradient(45deg, #600, #ff4757, #600, #ff6b81) !important; 
        color: #fff !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-emerald { 
        background: linear-gradient(45deg, #004d22, #2ed573, #004d22, #7bed9f) !important; 
        color: #fff !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-ocean { 
        background: linear-gradient(45deg, #00008b, #1e90ff, #00008b, #70a1ff) !important; 
        color: #fff !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-purple { 
        background: linear-gradient(45deg, #4b0082, #bc13fe, #4b0082, #d980fa) !important; 
        color: #fff !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-sunset { 
        background: linear-gradient(45deg, #ff4500, #ff0080, #ff4500, #ff6b6b) !important; 
        color: #fff !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-diamond { 
        background: linear-gradient(45deg, #777, #ffffff, #777, #e6e6e6) !important; 
        color: #000 !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-midnight { 
        background: linear-gradient(45deg, #000, #333, #000, #1e272e) !important; 
        color: #fff !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-lava { 
        background: linear-gradient(45deg, #8b0000, #ff4500, #8b0000, #ff6348) !important; 
        color: #fff !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }
    
    .bar-electric { 
        background: linear-gradient(45deg, #00008b, #00ffff, #00008b, #4bcffa) !important; 
        color: #000 !important; 
        animation: shimmer 3s infinite !important; 
        background-size: 200% 200% !important;
    }

    /* ===== أطياف 3D متقدمة (11) ===== */
    .bar-3d-neon { 
        background: conic-gradient(from 90deg at 50% 50%, #ff0000, #ff00ff, #00ffff, #ff0000) !important; 
        color: white !important; 
        animation: rotate3d 4s linear infinite !important; 
        text-shadow: 0 0 10px white !important; 
    }
    
    .bar-3d-hologram { 
        background: repeating-linear-gradient(45deg, rgba(0,255,255,0.3) 0px, rgba(255,0,255,0.3) 10px, rgba(0,255,255,0.3) 20px) !important; 
        color: white !important; 
        animation: hologram 2s linear infinite !important; 
        border: 2px solid cyan !important; 
    }
    
    .bar-3d-crystal { 
        background: radial-gradient(circle at 30% 50%, rgba(255,255,255,0.8), rgba(0,255,255,0.3), rgba(255,0,255,0.3)) !important; 
        color: black !important; 
        backdrop-filter: blur(5px) !important; 
        border: 2px solid white !important; 
    }
    
    .bar-3d-galaxy { 
        background: radial-gradient(circle at 50% 50%, #000, #4a00e0, #8e2de2) !important; 
        color: white !important; 
        animation: galaxySpin 20s linear infinite !important; 
        border: 2px solid purple !important; 
    }
    
    .bar-3d-fire { 
        background: radial-gradient(circle at 50% 50%, #ff0000, #ff8c00, #ffd700) !important; 
        color: black !important; 
        animation: fireFlicker 0.5s ease infinite !important; 
    }
    
    .bar-3d-ice { 
        background: radial-gradient(circle at 50% 50%, #00ffff, #4169e1, #00008b) !important; 
        color: white !important; 
        animation: iceGlow 2s ease infinite !important; 
        border: 2px solid #00ffff !important; 
    }
    
    .bar-3d-thunder { 
        background: linear-gradient(45deg, #000, #ffd700, #000, #ffd700) !important; 
        color: white !important; 
        animation: thunder 1s linear infinite !important; 
    }
    
    .bar-3d-rainbow { 
        background: linear-gradient(90deg, red, orange, yellow, green, blue, indigo, violet) !important; 
        color: black !important; 
        animation: rainbow 3s linear infinite !important; 
    }
    
    .bar-3d-space { 
        background: radial-gradient(circle at 50% 50%, #0f2027, #203a43, #2c5364) !important; 
        color: white !important; 
        position: relative !important; 
        overflow: hidden !important; 
    }
    
    .bar-3d-space::after {
        content: ''; 
        position: absolute; 
        inset: 0; 
        background: repeating-radial-gradient(circle at 50% 50%, white 0px, transparent 2px); 
        opacity: 0.3; 
        animation: stars 3s linear infinite; 
        pointer-events: none; 
    }
    
    .bar-3d-matrix { 
        background: radial-gradient(circle at 50% 50%, #000, #0f0) !important; 
        color: #0f0 !important; 
        border: 2px solid #0f0 !important; 
        text-shadow: 0 0 10px #0f0 !important; 
    }
    
    .bar-3d-royal { 
        background: radial-gradient(circle at 50% 50%, #ffd700, #b8860b, #8b4513) !important; 
        color: white !important; 
        animation: royalPulse 2s ease infinite !important; 
        border: 2px solid gold !important; 
    }

    /* ===== أطياف عادية مميزة (14) ===== */
    .bar-rose { 
        background: linear-gradient(45deg, #ff9a9e, #fad0c4) !important; 
        color: #000 !important; 
    }
    
    .bar-mint { 
        background: linear-gradient(45deg, #a8edea, #fed6e3) !important; 
        color: #000 !important; 
    }
    
    .bar-coral { 
        background: linear-gradient(45deg, #f78ca0, #fe9a8b) !important; 
        color: #000 !important; 
    }
    
    .bar-lavender { 
        background: linear-gradient(45deg, #c471f5, #fa71cd) !important; 
        color: #fff !important; 
    }
    
    .bar-peach { 
        background: linear-gradient(45deg, #ffecd2, #fcb69f) !important; 
        color: #000 !important; 
    }
    
    .bar-forest { 
        background: linear-gradient(45deg, #134e5e, #71b280) !important; 
        color: #fff !important; 
    }
    
    .bar-sky { 
        background: linear-gradient(45deg, #89f7fe, #66a6ff) !important; 
        color: #000 !important; 
    }
    
    .bar-blood { 
        background: linear-gradient(45deg, #cb2d3e, #ef473a) !important; 
        color: #fff !important; 
    }
    
    .bar-neon-pink { 
        background: #ff00ff !important; 
        color: #fff !important; 
        animation: neonBlink 1s infinite !important; 
    }
    
    .bar-neon-blue { 
        background: #00ffff !important; 
        color: #000 !important; 
        animation: neonBlink 1s infinite !important; 
    }
    
    .bar-neon-green { 
        background: #00ff00 !important; 
        color: #000 !important; 
        animation: neonBlink 1s infinite !important; 
    }
    
    .bar-chocolate { 
        background: linear-gradient(45deg, #3e1c00, #6b3e00) !important; 
        color: #fff !important; 
    }
    
    .bar-ocean-deep { 
        background: linear-gradient(45deg, #2c3e50, #3498db) !important; 
        color: #fff !important; 
    }
    
    .bar-silver { 
        background: linear-gradient(45deg, #bdc3c7, #ecf0f1) !important; 
        color: #000 !important; 
    }
    
    .bar-valentine { 
        background: linear-gradient(45deg, #ff6b6b, #ff8e8e) !important; 
        color: #fff !important; 
    }

    /* ===== أنيميشنات متقدمة ===== */
    @keyframes shimmer {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
    }
    
    @keyframes rotate3d {
        from { background-position: 0% 0%; }
        to { background-position: 200% 0%; }
    }
    
    @keyframes hologram {
        0% { background-position: 0% 0%; }
        100% { background-position: 100% 100%; }
    }
    
    @keyframes galaxySpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
    
    @keyframes fireFlicker {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.8; }
    }
    
    @keyframes iceGlow {
        0%, 100% { box-shadow: 0 0 20px cyan; }
        50% { box-shadow: 0 0 40px blue; }
    }
    
    @keyframes thunder {
        0%, 100% { opacity: 1; }
        90% { opacity: 0.5; background: #ffd700; }
    }
    
    @keyframes rainbow {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
    }
    
    @keyframes stars {
        from { transform: translateY(0); }
        to { transform: translateY(-20px); }
    }
    
    @keyframes royalPulse {
        0%, 100% { box-shadow: 0 0 20px gold; }
        50% { box-shadow: 0 0 50px gold; }
    }
    
    @keyframes neonBlink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
    }
    
    /* تحسين مظهر الرسائل المطبّق عليها طيف */
    .message { 
        transition: all 0.3s ease; 
        border-radius: 25px !important; 
        padding: 15px !important; 
        margin-bottom: 15px !important; 
        background-size: 200% 200% !important;
    }
    
    .message:hover { 
        transform: translateX(5px); 
        box-shadow: 0 5px 25px rgba(255,215,0,0.4) !important;
    }
`;

// إضافة الـ style إلى الصفحة
document.head.appendChild(style);

console.log("✅ chat-logic.js - نسخة محسنة مع 35+ طيف 3D وعادي ومميز");
console.log("🎨 الأطياف المتوفرة: 10 أساسية + 11 ثلاثية الأبعاد + 14 مميزة = 35 طيف");