// نظام الترابط الملكي (الزواج والعلاقات) - نسخة الاستقرار بجدارة

window.sendMarriageProposal = function() {
    if (!window.selectedUserId || !window.currentUser) return;
    
    const targetId = window.selectedUserId;
    const myId = window.currentUser.uid;

    if (targetId === myId) {
        alert("لا يمكنك طلب الزواج من نفسك!");
        return;
    }

    if (confirm(`هل تود إرسال طلب زواج رسمي إلى ${document.getElementById('selectedUserName').textContent}؟`)) {
        db.ref(`marriageRequests/${targetId}/${myId}`).set({
            senderName: window.userData.username,
            senderAvatar: window.userData.avatar,
            timestamp: firebase.database.ServerValue.TIMESTAMP,
            status: 'pending'
        }).then(() => {
            window.showNotification("تم إرسال طلب الزواج الملكي بنجاح 💍", "success");
            document.getElementById('userOptionsModal').style.display = 'none';
        });
    }
};

window.listenForMarriageRequests = function() {
    if (!window.currentUser) return;
    
    db.ref(`marriageRequests/${window.currentUser.uid}`).on('value', snap => {
        const requests = snap.val() || {};
        const badge = document.getElementById('marriageBadge');
        const list = document.getElementById('marriageRequestList');
        
        const count = Object.keys(requests).length;
        if (badge) badge.textContent = count;
        if (badge) badge.style.display = count > 0 ? 'flex' : 'none';

        if (list) {
            list.innerHTML = count === 0 ? "<div style='padding:20px; color:#666;'>لا توجد طلبات حالياً</div>" : "";
            Object.keys(requests).forEach(senderId => {
                const req = requests[senderId];
                const div = document.createElement('div');
                div.className = 'entry-item';
                div.style = "background:rgba(255,215,0,0.05); border:1px solid gold; margin-bottom:10px; padding:15px; border-radius:15px;";
                div.innerHTML = `
                    <div style="font-weight:900; color:gold; margin-bottom:10px;">طلب زواج من: ${req.senderName} 💍</div>
                    <div style="display:flex; gap:10px;">
                        <button class="buy-btn" style="background:#2ed573;" onclick="window.acceptMarriage('${senderId}')">قبول</button>
                        <button class="buy-btn" style="background:#ff4757;" onclick="window.rejectMarriage('${senderId}')">رفض</button>
                    </div>
                `;
                list.appendChild(div);
            });
        }
    });
};

window.acceptMarriage = function(senderId) {
    // منطق القبول (يمكن توسيعه لاحقاً لحفظ الشريك في بروفايل المستخدم)
    db.ref(`users/${window.currentUser.uid}/partner`).set(senderId);
    db.ref(`users/${senderId}/partner`).set(window.currentUser.uid);
    db.ref(`marriageRequests/${window.currentUser.uid}/${senderId}`).remove();
    alert("مبروك! تم إتمام مراسم الزواج الملكي 🎉");
    document.getElementById('marriageModal').style.display = 'none';
};

window.rejectMarriage = function(senderId) {
    db.ref(`marriageRequests/${window.currentUser.uid}/${senderId}`).remove();
    window.showNotification("تم رفض الطلب بصمت", "info");
};
