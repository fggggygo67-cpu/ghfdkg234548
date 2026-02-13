// إدارة الرسائل، المنشن، ونظام المسابقات التفاعلي

const QUESTIONS = [
    { q: "ما هي عاصمة فلسطين؟", a: "القدس" },
    { q: "من هو لقب بـ 'سيف الله المسلول'؟", a: "خالد بن الوليد" },
    { q: "ما هو أكبر كوكب في المجموعة الشمسية؟", a: "المشتري" },
    { q: "كم عدد سور القرآن الكريم؟", a: "114" },
    { q: "ما هو الشيء الذي كلما زاد نقص؟", a: "العمر" }
];

let currentQuestion = null;

// إرسال رسالة
function sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text || !currentUser) return;

    // التحقق من الإجابة إذا كانت هناك مسابقة نشطة
    checkQuizAnswer(text);

    const hasMention = text.includes('@');
    const processedText = text.replace(/@(\S+)/g, '<span class="mention-tag" style="color: #ff4757; font-weight: bold;">@$1</span>');

    const msgData = {
        senderId: currentUser.uid,
        senderName: window.userData.username,
        senderAvatar: window.userData.avatar,
        content: processedText,
        hasMention: hasMention,
        rank: window.userData.rank || 'عضو',
        timestamp: firebase.database.ServerValue.TIMESTAMP
    };

    db.ref(`messages/${roomId}`).push().set(msgData).then(() => {
        input.value = '';
        scrollToBottom();
    });
}

// نظام المسابقات
function startAutoQuiz() {
    if (currentQuestion) return; // منع تداخل الأسئلة

    currentQuestion = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
    
    const quizMsg = {
        senderName: "💡 مسابقة ابن هادي",
        senderAvatar: "https://ui-avatars.com/api/?name=Quiz&background=FFD700&color=000",
        content: `<div style="color: #FFD700; font-weight: bold; border: 1px dashed #FFD700; padding: 10px; border-radius: 10px;">السؤال: ${currentQuestion.q} <br> <span style="font-size: 10px; color: #aaa;">(أجب بسرعة لتربح 50 نقطة!)</span></div>`,
        isSystem: true,
        timestamp: firebase.database.ServerValue.TIMESTAMP
    };

    db.ref(`messages/${roomId}`).push().set(quizMsg);
}

function checkQuizAnswer(text) {
    if (currentQuestion && text.includes(currentQuestion.a)) {
        const winnerName = window.userData.username;
        const prize = 50;

        // منح النقاط للفائز
        const newPoints = (window.userData.points || 0) + prize;
        db.ref(`users/${currentUser.uid}/points`).set(newPoints);

        // إعلان الفائز
        const winMsg = {
            senderName: "🎉 مبروك الفائز",
            senderAvatar: "https://ui-avatars.com/api/?name=Win&background=2ed573&color=fff",
            content: `<span style="color: #2ed573; font-weight: bold;">تهانينا لـ ${winnerName}!</span> أجاب بشكل صحيح وحصل على <b style="color: #FFD700">${prize} نقطة</b>.`,
            isSystem: true,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        };

        db.ref(`messages/${roomId}`).push().set(winMsg);
        currentQuestion = null; // إنهاء المسابقة الحالية
    }
}

// تشغيل مسابقة تلقائية كل 5 دقائق
setInterval(startAutoQuiz, 300000);

// الاستماع للرسائل
function listenForMessages() {
    const container = document.getElementById('messagesContainer');
    if (!container) return;

    const messagesRef = db.ref(`messages/${roomId}`).limitToLast(50);
    messagesRef.off();

    messagesRef.on('child_added', snapshot => {
        const msg = snapshot.val();
        const msgId = snapshot.key;

        if (document.getElementById(`msg-${msgId}`)) return;

        const msgDiv = document.createElement('div');
        msgDiv.id = `msg-${msgId}`;
        msgDiv.className = `message ${msg.hasMention ? 'mention-msg' : ''}`;
        
        let nameColor = '#70a1ff';
        if (msg.rank === 'مدير') nameColor = '#ff4757';
        if (msg.rank === 'مالك') nameColor = '#FFD700';

        msgDiv.innerHTML = `
            <div class="message-header">
                <img src="${msg.senderAvatar}" class="sender-avatar" onclick="showUserOptions('${msg.senderId}', '${msg.senderName}')">
                <div class="sender-info">
                    <span class="sender-name" style="color: ${nameColor}" onclick="mentionUser('${msg.senderName}')">${msg.senderName}</span>
                    <span class="message-time">${new Date(msg.timestamp).toLocaleTimeString('ar-SA', {hour:'2-digit', minute:'2-digit'})}</span>
                </div>
            </div>
            <div class="message-content" style="${msg.hasMention ? 'color: #ff4757;' : ''}">${msg.content}</div>
        `;
        
        container.appendChild(msgDiv);
        scrollToBottom();
    });
}

function mentionUser(username) {
    const input = document.getElementById('messageInput');
    if (!input.value.includes(`@${username}`)) {
        input.value = `@${username} ` + input.value;
        input.focus();
    }
}

function scrollToBottom() {
    const container = document.getElementById('messagesContainer');
    if (container) container.scrollTop = container.scrollHeight;
}
