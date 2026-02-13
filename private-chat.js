// نظام الدردشة السرية الملكي - نسخة الاستقرار القصوى والمزامنة اللحظية بجدارة

// 1. فتح المحادثة مع صديق مختار
window.openPrivateChatWithSelected = function() {
    if (!window.selectedUserId || !window.currentUser) return;
    
    const targetId = window.selectedUserId;
    const myId = window.currentUser.uid;

    // التحقق من الصداقة بجدارة (المالك يرسل للجميع)
    db.ref(`users/${myId}/friends/${targetId}`).once('value').then(snap => {
        if (!snap.exists() && window.userData.rank !== 'مالك') {
            alert("🔒 يجب أن تكونوا أصدقاء لتبادل الأسرار!");
            return;
        }

        if (document.getElementById('userOptionsModal')) document.getElementById('userOptionsModal').style.display = 'none';
        if (document.getElementById('privateInboxModal')) document.getElementById('privateInboxModal').style.display = 'none';
        
        const modal = document.getElementById('privateModal');
        if (modal) {
            modal.style.display = 'flex';
            document.getElementById('privateFriendName').textContent = `أسرار مع: ${window.selectedUserName}`;
            startPrivateChatEngine(targetId);
        }
    });
};

// 2. محرك الدردشة (إرسال واستقبال)
function startPrivateChatEngine(targetId) {
    const list = document.getElementById('privateChatList');
    const input = document.getElementById('privateMessageInput');
    const sendBtn = document.getElementById('btnSendPrivate');
    if (!list || !input || !sendBtn) return;

    const myId = window.currentUser.uid;
    const chatId = myId < targetId ? `${myId}_${targetId}` : `${targetId}_${myId}`;
    
    // تنظيف وعمل مستمع جديد بجدارة
    db.ref(`privateMessages/${chatId}`).off();
    db.ref(`privateMessages/${chatId}`).limitToLast(50).on('value', snap => {
        list.innerHTML = '';
        if (!snap.exists()) {
            list.innerHTML = '<p style="text-align:center; color:#aaa; font-size:11px; padding:20px;">لا توجد أسرار هنا.. ابدأ الحديث 🔐</p>';
        } else {
            snap.forEach(child => {
                const msg = child.val();
                const isMe = msg.senderId === myId;
                const div = document.createElement('div');
                div.style = `
                    margin-bottom: 12px; padding: 10px 15px; border-radius: 18px; font-size: 13px; max-width: 85%;
                    ${isMe ? 'background:linear-gradient(135deg, #FFD700, #b8860b); color:#000; align-self: flex-start; border-bottom-left-radius:2px;' : 'background:rgba(255,255,255,0.9); color:#333; align-self: flex-end; border-bottom-right-radius:2px; box-shadow:0 2px 8px rgba(0,0,0,0.1);'}
                `;
                div.innerHTML = `<b>${isMe ? 'أنا' : msg.senderName}:</b><br>${msg.text}`;
                list.appendChild(div);
            });
        }
        list.scrollTop = list.scrollHeight;
    });

    // محرك الإرسال (بجبارة)
    sendBtn.onclick = () => {
        const text = input.value.trim();
        if (!text) return;

        const msgData = {
            senderId: myId,
            senderName: window.userData.username,
            text: text,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        };

        db.ref(`privateMessages/${chatId}`).push().set(msgData).then(() => {
            input.value = '';
            input.focus();
            // تحديث سجل المحادثات للطرفين للتنبيه
            db.ref(`userChats/${myId}/${targetId}`).set({ lastMsg: text, timestamp: firebase.database.ServerValue.TIMESTAMP });
            db.ref(`userChats/${targetId}/${myId}`).set({ lastMsg: text, timestamp: firebase.database.ServerValue.TIMESTAMP });
        }).catch(err => alert("خطأ في الإرسال: تأكد من قواعد البيانات Rules"));
    };
}

// 3. محرك الاستماع العالمي للرسائل الخاصة (إشعارات لحظية)
window.initPrivateInbox = function() {
    if (!window.currentUser) return;
    const myId = window.currentUser.uid;

    db.ref(`userChats/${myId}`).on('value', snap => {
        const chats = snap.val() || {};
        const chatIds = Object.keys(chats);
        const badge = document.getElementById('privateBadge');
        const inboxList = document.getElementById('privateConversationsList');

        if (badge) {
            badge.textContent = chatIds.length;
            badge.style.display = chatIds.length > 0 ? 'block' : 'none';
        }

        if (inboxList) {
            inboxList.innerHTML = chatIds.length === 0 ? '<p style="text-align:center; padding:30px; color:#aaa;">صندوق الوارد فارغ.. ✨</p>' : '';
            chatIds.forEach(fId => {
                db.ref(`users/${fId}`).once('value').then(uSnap => {
                    const u = uSnap.val() || { username: "عضو" };
                    const div = document.createElement('div');
                    div.style = "display:flex; align-items:center; gap:12px; padding:15px; background:rgba(255,255,255,0.03); border-radius:20px; margin-bottom:10px; cursor:pointer; border:1px solid rgba(255,215,0,0.1);";
                    div.onclick = () => {
                        window.selectedUserId = fId;
                        window.selectedUserName = u.username;
                        window.openPrivateChatWithSelected();
                    };
                    div.innerHTML = `
                        <img src="${window.fixAvatar(u.avatar)}" style="width:45px; height:45px; border-radius:50%; border:2px solid gold;">
                        <div style="flex:1;">
                            <div style="font-weight:900; color:#fff; font-size:14px;">${u.username}</div>
                            <div style="font-size:11px; color:#888; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${chats[fId].lastMsg || 'فتح المحادثة..'}</div>
                        </div>
                        <i class="fas fa-chevron-left" style="color:gold; font-size:12px;"></i>
                    `;
                    inboxList.appendChild(div);
                });
            });
        }
    });
};

// تفعيل المحرك فور الاستقرار
setTimeout(() => { if(window.currentUser) window.initPrivateInbox(); }, 2000);
