// منطق الألعاب الجماعية والمسابقات التفاعلية لربح النقاط

const QUIZ_QUESTIONS = [
    { q: "ما هو أسرع حيوان بري في العالم؟", a: "الفهد" },
    { q: "ما هي عاصمة فلسطين؟", a: "القدس" },
    { q: "كم عدد قارات العالم؟", a: "7" },
    { q: "ما هو أكبر كوكب في المجموعة الشمسية؟", a: "المشتري" },
    { q: "من هو مكتشف أمريكا؟", a: "كولومبوس" },
    { q: "ما هو الغاز الذي يتنفسه الإنسان؟", a: "الأكسجين" }
];

let currentActiveQuiz = null;

// 1. لعبة نرد الحظ (Dice Game)
window.playDiceGame = function() {
    if (!window.userData || (window.userData.points || 0) < 10) {
        window.showNotification("تحتاج إلى 10 نقاط على الأقل للعب!", "error");
        return;
    }

    const modal = document.getElementById('gamesModal');
    if (modal) modal.style.display = 'none';
    
    const result = Math.floor(Math.random() * 6) + 1;
    let prize = 0;
    let statusMsg = "";

    if (result >= 4) {
        prize = result * 10;
        statusMsg = `مبروك! ربحت ${prize} نقطة 🎉`;
    } else {
        prize = -10;
        statusMsg = `للأسف! خسرت 10 نقاط 💔`;
    }

    // تحديث النقاط في قاعدة البيانات
    const newTotalPoints = (window.userData.points || 0) + prize;
    db.ref(`users/${window.currentUser.uid}/points`).set(newTotalPoints);

    // إرسال رسالة تفاعلية في الشات
    db.ref(`messages/${window.roomId}`).push().set({
        senderName: "🎲 نرد الحظ",
        senderAvatar: "https://ui-avatars.com/api/?name=Dice&background=2ed573&color=fff",
        content: `<div style="text-align:center; padding:10px; border:2px solid #2ed573; border-radius:15px; background:rgba(46, 213, 115, 0.05);">
                    ألقى <b>${window.userData.username}</b> النرد وظهر الرقم: <b style="color:#2ed573; font-size:20px;">${result}</b><br>
                    <span style="color:${prize > 0 ? '#2ed573' : '#ff4757'}; font-weight:bold;">${statusMsg}</span>
                  </div>`,
        isSystem: true,
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
    
    if (typeof window.addXP === 'function') window.addXP(10);
};

// 2. محرك المسابقات التلقائية
window.launchAutoGame = function() {
    if (currentActiveQuiz) return;

    currentActiveQuiz = QUIZ_QUESTIONS[Math.floor(Math.random() * QUIZ_QUESTIONS.length)];
    
    db.ref(`messages/${window.roomId}`).push().set({
        senderName: "🤖 بوت المسابقات",
        senderAvatar: "https://ui-avatars.com/api/?name=Quiz&background=FFD700&color=000",
        content: `<div style="border:2px dashed var(--primary); padding:15px; border-radius:12px; color:var(--primary); text-align:center; background:rgba(255,215,0,0.05);">
                    <div style="font-weight:bold; margin-bottom:10px;">💡 تحدي جديد للجميع:</div>
                    <div style="font-size:16px; color:#fff;">${currentActiveQuiz.q}</div>
                    <div style="font-size:11px; color:#aaa; margin-top:10px;">(أول إجابة صحيحة تربح 100 نقطة!)</div>
                  </div>`,
        isSystem: true,
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });

    // حفظ السؤال النشط في الغرفة لكي يراه الجميع
    db.ref(`rooms/${window.roomId}/activeQuiz`).set(currentActiveQuiz);
};

// 3. التحقق من الإجابات (يتم استدعاؤها من chat-logic.js)
window.checkGameAnswer = function(text, user) {
    db.ref(`rooms/${window.roomId}/activeQuiz`).once('value').then(snap => {
        const quiz = snap.val();
        if (quiz && text.includes(quiz.a)) {
            const prize = 100;
            
            // منح الجائزة
            db.ref(`users/${user.uid}/points`).transaction(current => (current || 0) + prize);
            
            // إعلان الفائز وحذف السؤال
            db.ref(`messages/${window.roomId}`).push().set({
                senderName: "🎉 مبروك الفائز",
                senderAvatar: "https://ui-avatars.com/api/?name=Winner&background=2ed573&color=fff",
                content: `<span style="color:#2ed573; font-weight:bold;">أحسنت يا ${window.userData.username}!</span> إجابتك صحيحة، حصلت على <b style="color:#FFD700">${prize} نقطة</b>.`,
                isSystem: true,
                timestamp: firebase.database.ServerValue.TIMESTAMP
            });

            db.ref(`rooms/${window.roomId}/activeQuiz`).remove();
            currentActiveQuiz = null;
            if (typeof window.addXP === 'function') window.addXP(25);
        }
    });
};

// تشغيل مسابقة تلقائية كل 5 دقائق
setInterval(() => {
    if (window.currentUser) window.launchAutoGame();
}, 300000);
