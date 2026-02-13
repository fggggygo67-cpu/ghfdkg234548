// نظام المراسيم الدموية - نسخة التطهير الذاتي والاستقبال اللحظي بجدارة

// وظيفة فتح ديوان المراسيم من الأيقونة العلوية مع التطهير بجدارة
window.openNotifications = function() {
    const modal = document.getElementById('notificationsModal');
    if (modal) {
        modal.style.display = 'flex';
        loadMyNotifications();
        
        // تطهير السجل بعد الفتح لكي لا يتراكم بجبارة
        if (window.currentUser) {
            db.ref(`notifications/${window.currentUser.uid}`).once('value').then(snap => {
                snap.forEach(child => {
                    if (child.key !== 'unread') child.ref.remove();
                });
                db.ref(`notifications/${window.currentUser.uid}/unread`).set(false);
            });
        }
    }
};

// رادار الاستقبال الهجومي - يقتنص المراسيم ويفجر الشاشة فوراً
window.startRealtimeNotifListener = function() {
    if (!window.currentUser) return;
    
    const myUid = window.currentUser.uid;
    const notifRef = db.ref(`notifications/${myUid}`);
    
    // طابع زمن البداية لتجاهل القديم
    const startTime = Date.now();

    notifRef.limitToLast(1).on('child_added', snap => {
        if (snap.key === 'unread') return;
        const notif = snap.val();
        
        // تفجير المرسوم إذا كان جديداً وبنوع bloody_popup
        if (notif && notif.type === 'bloody_popup' && (notif.timestamp || 0) > (startTime - 5000)) {
            triggerFullScreenChaos(notif, snap.key);
        }
    });

    // مراقبة شارة التنبيهات
    notifRef.child('unread').on('value', snap => {
        const badge = document.getElementById('notificationsBadge');
        if (badge) badge.style.display = snap.val() ? 'flex' : 'none';
    });
};

function triggerFullScreenChaos(notif, msgId) {
    let portal = document.getElementById('decree-portal');
    if (!portal) {
        portal = document.createElement('div');
        portal.id = 'decree-portal';
        document.body.appendChild(portal);
    }

    portal.style = "position:fixed; inset:0; z-index:99999999; background:#000; display:flex; align-items:center; justify-content:center; pointer-events:auto; overflow:hidden;";
    portal.innerHTML = `
        <div style="width:100%; height:100%; background:rgba(20,0,0,0.98); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:30px; text-align:center; animation: bloodStrobe 0.3s infinite;">
            <div style="animation: scaryShake 0.1s infinite;">
                <i class="fas fa-skull-crossbones" style="font-size:120px; color:#ff0000; filter:drop-shadow(0 0 30px #ff0000); margin-bottom:20px;"></i>
                <h1 style="color:#ff0000; font-weight:900; font-size:38px; text-shadow:0 0 20px #ff0000; letter-spacing:5px;">إنذار ملكي قسري</h1>
            </div>
            <div style="width:80%; height:5px; background:#ff0000; margin:30px 0; box-shadow:0 0 20px #ff0000;"></div>
            <h2 style="color:#fff; font-size:28px; font-weight:900; margin-bottom:20px;">${notif.title}</h2>
            <div style="background:rgba(0,0,0,0.8); border:3px solid #ff0000; padding:30px; border-radius:25px; width:95%; max-width:550px; margin-bottom:50px;">
                <p style="color:#ffcccc; font-size:22px; line-height:1.6; font-weight:900;">${notif.message}</p>
            </div>
            <!-- زر الخضوع يقوم بحذف المرسوم من السيرفر نهائياً بجدارة -->
            <button onclick="acceptAndClearDecree('${msgId}')" style="width:100%; max-width:450px; padding:25px; background:#ff0000; color:#000; border:none; border-radius:20px; font-weight:900; cursor:pointer; font-size:26px; box-shadow:0 0 60px #ff0000;">خضوع وطاعة عمياء لـ ابن هادي 💀</button>
        </div>
        <style>
            @keyframes bloodStrobe { 0% { background:#000; } 50% { background:#300; } 100% { background:#000; } }
            @keyframes scaryShake { 0% { transform: translate(3px, 3px) rotate(0deg); } 20% { transform: translate(-3px, -2px) rotate(-1deg); } 40% { transform: translate(-1px, -1px) rotate(1deg); } 60% { transform: translate(3px, 2px) rotate(0deg); } 80% { transform: translate(1px, -1px) rotate(1deg); } 100% { transform: translate(-1px, 2px) rotate(-1deg); } }
        </style>
    `;
    new Audio('https://assets.mixkit.co/active_storage/sfx/2997/2997-preview.mp3').play().catch(()=>{});
}

// وظيفة التطهير والحذف من السيرفر بجدارة
window.acceptAndClearDecree = function(msgId) {
    if (!window.currentUser) return;
    db.ref(`notifications/${window.currentUser.uid}/${msgId}`).remove().then(() => {
        const portal = document.getElementById('decree-portal');
        if (portal) { portal.innerHTML = ''; portal.style.display = 'none'; portal.style.pointerEvents = 'none'; }
        db.ref(`notifications/${window.currentUser.uid}/unread`).set(false);
    });
};

function loadMyNotifications() {
    const list = document.getElementById('notificationsList');
    if (!list || !window.currentUser) return;

    db.ref(`notifications/${window.currentUser.uid}`).limitToLast(20).once('value', snap => {
        list.innerHTML = '';
        const data = snap.val();
        if (!data) { list.innerHTML = '<div style="text-align:center; padding:20px; color:#888;">لا توجد مراسيم نشطة حالياً</div>'; return; }
        
        const items = [];
        Object.keys(data).forEach(k => { if(k !== 'unread') items.push({id:k, ...data[k]}); });
        items.reverse().forEach(n => {
            const div = document.createElement('div');
            div.style = "padding:15px; border-bottom:1px solid #400; background:rgba(139,0,0,0.05); margin-bottom:10px; border-radius:15px; border-right:5px solid #ff0000; text-align:right;";
            div.innerHTML = `<div style="font-weight:900; color:#ff4444; font-size:13px; margin-bottom:5px;">${n.title}</div><div style="color:#eee; font-size:11px;">${n.message}</div>`;
            list.appendChild(div);
        });
    });
}

// تشغيل الرادار فور الاستقرار بجدارة
firebase.auth().onAuthStateChanged(user => {
    if (user) {
        if(typeof window.startRealtimeNotifListener === 'function') window.startRealtimeNotifListener();
    }
});
