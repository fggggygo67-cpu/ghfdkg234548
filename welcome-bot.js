// بوت الترحيب الملكي - نسخة السيادة والحضور الطاغي بجدارة

window.initWelcomeBot = function() {
    if (!window.roomId || !window.userData || !window.currentUser) return;

    const u = window.userData;
    // تسجيل واقعة الدخول الملكي في قاعدة البيانات
    const entryRef = db.ref(`rooms/${window.roomId}/entryEvents`).push();
    entryRef.set({
        uid: window.currentUser.uid,
        username: u.username,
        avatar: window.fixAvatar(u.avatar),
        entryVideo: u.entryVideo || null,
        entryMsg: u.entryMsg || "أطل الآن ليزيد ديواننا هيبة وفخامة ✨",
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
};

window.listenForEntryEvents = function() {
    if (!window.roomId) return;
    
    // مراقبة الدخوليات لحظياً لجميع ملوك الغرفة (بجدارة)
    db.ref(`rooms/${window.roomId}/entryEvents`).limitToLast(1).on('child_added', snap => {
        const event = snap.val();
        // الحماية من الدخوليات القديمة
        if (!event || (Date.now() - event.timestamp) > 10000) return;

        // 1. عرض الفيديو الترحيبي للجميع بـ جبارة
        if (event.entryVideo) {
            showGlobalEntryVideo(event);
        }

        // 2. إرسال مرسوم الترحيب في الشات
        renderWelcomeMessage(event);
    });
};

function showGlobalEntryVideo(data) {
    let overlay = document.getElementById('globalEntryOverlay');
    if (overlay) overlay.remove();

    overlay = document.createElement('div');
    overlay.id = "globalEntryOverlay";
    overlay.style = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); backdrop-filter:blur(15px); z-index:2000000; display:flex; flex-direction:column; align-items:center; justify-content:center; animation: fadeIn 0.8s;";
    
    const isSpecialLink = data.entryVideo.includes('pinterest.com') || data.entryVideo.includes('youtube.com');
    let videoContent = isSpecialLink 
        ? `<iframe width="90%" height="60%" src="${data.entryVideo}" frameborder="0" style="border:3px solid gold; border-radius:25px; box-shadow:0 0 50px gold;" allow="autoplay"></iframe>`
        : `<video width="90%" style="border:3px solid gold; border-radius:25px; box-shadow:0 0 50px gold;" autoplay playsinline><source src="${data.entryVideo}" type="video/mp4"></video>`;

    overlay.innerHTML = `
        <div style="color:gold; font-size:26px; font-weight:900; margin-bottom:25px; text-shadow:0 0 20px gold; text-align:center; animation: bounce 1s infinite;">⚔️ حضرة السلطان: ${data.username} ⚔️</div>
        ${videoContent}
        <div style="margin-top:20px; color:#fff; font-size:14px; letter-spacing:2px; opacity:0.8;">ابن هادي الملكي</div>
    `;
    
    document.body.appendChild(overlay);
    
    // تشغيل صوت النصر بجدارة
    new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3').play().catch(()=>{});

    setTimeout(() => {
        overlay.style.opacity = '0';
        setTimeout(() => overlay.remove(), 1000);
    }, 10000);
}

function renderWelcomeMessage(event) {
    const container = document.getElementById('messagesContainer');
    if (!container) return;

    const div = document.createElement('div');
    div.className = 'system-msg-style';
    div.innerHTML = `
        <div style="background:rgba(255,215,0,0.05); border:2.5px solid gold; padding:20px; border-radius:30px; text-align:center; margin:15px 0; box-shadow:0 0 25px rgba(255,215,0,0.2);">
            <div style="position:relative; display:inline-block; margin-bottom:10px;">
                <img src="${event.avatar}" style="width:60px; height:60px; border-radius:50%; border:2px solid gold;">
                <div style="position:absolute; bottom:-5px; right:-5px; background:gold; color:#000; font-size:10px; padding:2px 6px; border-radius:10px; font-weight:900;">وصل</div>
            </div><br>
            <b style="color:gold; font-size:18px;">${event.username}</b><br>
            <span style="color:#eee; font-size:14px; font-weight:900;">[ ${event.entryMsg} ]</span>
        </div>
    `;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

// البدء في المراقبة بجدارة
setTimeout(window.listenForEntryEvents, 1500);
