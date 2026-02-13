// محرك البوتات الإمبراطوري (المسابقات والاستفسارات) - نسخة الـثبات والـعدل - ابن هادي بجدارة

const QUIZ_QUESTIONS = [
    { q: "ما هي عاصمة مملكـة ابن هادي الرقمية؟", a: "السيادة", prize: 5000 },
    { q: "من هو مؤسس ومهندس هذه المملكة؟", a: "ابن هادي", prize: 10000 },
    { q: "ما هو الـكنز الـرسمي لـلمملكة؟", a: "الياقوت", prize: 3000 },
    { q: "كم عدد أطياف الرسائل الـملكية؟", a: "15", prize: 4000 },
    { q: "من هو الشخص الذي يملك السطوة البرمجية؟", a: "مبرمج المملكة", prize: 15000 }
];

let currentQuestion = null;
let quizTimer = null;

window.initKingdomBots = function() {
    // تـفعيل البوتات فـقط فـي ديوان المسابقات بجدارة
    if (window.roomId !== 'competition_hall') return;

    console.log("تم استحضار وزير الذكاء ودليل المملكة...");

    // 1. بدء محرك المسابقات (سؤال كل دقيقة)
    if(!quizTimer) {
        startNewQuiz();
        quizTimer = setInterval(startNewQuiz, 60000);
    }

    // 2. محرك الرصد والـرد الـلحظي بجبارة
    db.ref(`messages/${window.roomId}`).on('child_added', snap => {
        const msg = snap.val();
        if (!msg || msg.senderId === "BOT_SYSTEM") return;

        // رصد الإجابة الـصحيحة
        if (currentQuestion && msg.content.trim() === currentQuestion.a) {
            handleWinner(msg.senderId, msg.senderName);
        }

        // رصد الاستفسارات والـرد الـذكـي
        const text = msg.content.toLowerCase();
        const keywords = ["كيف", "ماهي", "ياقوت", "رتبة", "متجر", "مساعدة"];
        if (keywords.some(k => text.includes(k))) {
            setTimeout(() => {
                sendBotReply(`أهلاً بك يا [ ${msg.senderName} ].. لـلترقية والشحن اذهب لـلمتجر، ولـطلب الـدعم راسل المبرمج بـالخاص. ✨`);
            }, 1000);
        }
    });
};

function startNewQuiz() {
    currentQuestion = QUIZ_QUESTIONS[Math.floor(Math.random() * QUIZ_QUESTIONS.length)];
    sendBotMessage(`🏆 سؤال الـمسابقة الـملكي:\n${currentQuestion.q}\n(الـجائزة: ${currentQuestion.prize} ياقوتة)`);
}

async function handleWinner(uid, name) {
    const prize = currentQuestion.prize;
    currentQuestion = null; // إغلاق السؤال فوراً لـمنع التكرار

    // منح الـياقوت لـلفائز بجدارة
    await db.ref(`users/${uid}/points`).transaction(p => (p || 0) + prize);
    
    sendBotMessage(`🎉 مبارك لـلفارس الـذكي [ ${name} ]! تـم منحك ${prize} ياقوتة لـسرعة بديهتك.`);
    new Audio('https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3').play().catch(()=>{});
}

function sendBotMessage(text) {
    db.ref(`messages/${window.roomId}`).push({
        senderId: "BOT_SYSTEM",
        senderName: "وزير الـذكاء الـملكي 🤖",
        senderAvatar: "https://cdn-icons-png.flaticon.com/512/4712/4712027.png",
        content: text,
        type: 'text',
        msgBar: 'bar-1', // ستايل ذهبي مـتوهج
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
}

function sendBotReply(text) {
    db.ref(`messages/${window.roomId}`).push({
        senderId: "BOT_SYSTEM",
        senderName: "دليل المملكة الـذكي 📖",
        senderAvatar: "https://cdn-icons-png.flaticon.com/512/2040/2040523.png",
        content: text,
        type: 'text',
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
}

// بوت الـكرم الـساعـي (تـوزيع عشوائـي)
setInterval(() => {
    if (window.roomId === 'competition_hall') {
        sendBotMessage("🎁 مـرسوم الـكرم الـساعـي: تـم تـوزيع 1000 ياقوتة لكل مـن فـي الديوان الآن!");
        db.ref(`rooms/${window.roomId}/online`).once('value', snap => {
            snap.forEach(child => {
                db.ref(`users/${child.key}/points`).transaction(p => (p || 0) + 1000);
            });
        });
    }
}, 3600000);
