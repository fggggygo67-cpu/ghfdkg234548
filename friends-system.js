// نظام إدارة الصداقة الملكي - نسخة الاستقرار والإشعارات الفورية بجدارة

window.sendFriendRequest = function(targetUid) {
    if (!window.currentUser || !targetUid) return;
    if (targetUid === window.currentUser.uid) return alert("لا يمكنك مصادقة نفسك! 😂");
    
    db.ref(`friendRequests/${targetUid}/${window.currentUser.uid}`).set({
        senderName: window.userData.username,
        senderAvatar: window.fixAvatar(window.userData.avatar),
        status: 'pending',
        timestamp: firebase.database.ServerValue.TIMESTAMP
    }).then(() => {
        window.showNotification("تم إرسال طلب الصداقة بنجاح ✨", "success");
        if (document.getElementById('userOptionsModal')) document.getElementById('userOptionsModal').style.display = 'none';
    });
};

window.listenForFriendRequests = function() {
    if (!window.currentUser) return;
    
    db.ref(`friendRequests/${window.currentUser.uid}`).on('value', snap => {
        const requests = snap.val() || {};
        const pendingRequests = Object.entries(requests).filter(([id, data]) => data.status === 'pending');
        
        // تحديث إشعار الأيقونة (friendBadge) بجدارة
        const badge = document.getElementById('friendBadge');
        if (badge) {
            badge.textContent = pendingRequests.length;
            badge.style.display = pendingRequests.length > 0 ? 'block' : 'none';
        }

        // تحديث القائمة داخل النافذة
        const list = document.getElementById('friendRequestList');
        if (list) {
            list.innerHTML = '';
            if (pendingRequests.length === 0) {
                list.innerHTML = '<p style="color:#aaa; font-size:12px; padding:20px; text-align:center;">لا توجد طلبات جديدة حالياً.. ✨</p>';
            } else {
                pendingRequests.forEach(([senderId, data]) => {
                    const div = document.createElement('div');
                    div.style = "display:flex; align-items:center; justify-content:space-between; background:rgba(255,255,255,0.03); padding:12px; border-radius:15px; margin-bottom:10px; border:1px solid rgba(255,255,255,0.05);";
                    div.innerHTML = `
                        <div style="display:flex; align-items:center; gap:10px;">
                            <img src="${window.fixAvatar(data.senderAvatar)}" style="width:35px; height:35px; border-radius:50%; border:1.5px solid gold;">
                            <span style="font-size:13px; color:#fff; font-weight:900;">${data.senderName}</span>
                        </div>
                        <div style="display:flex; gap:5px;">
                            <button onclick="window.acceptFriend('${senderId}', '${data.senderName}')" style="background:#2ed573; color:#fff; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-size:11px; font-weight:900;">قبول</button>
                            <button onclick="window.rejectFriend('${senderId}')" style="background:#ff4757; color:#fff; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-size:11px; font-weight:900;">رفض</button>
                        </div>
                    `;
                    list.appendChild(div);
                });
            }
        }
    });
};

window.acceptFriend = function(senderId, senderName) {
    if (!window.currentUser) return;
    const updates = {};
    updates[`friendRequests/${window.currentUser.uid}/${senderId}/status`] = 'accepted';
    updates[`users/${window.currentUser.uid}/friends/${senderId}`] = true;
    updates[`users/${senderId}/friends/${window.currentUser.uid}`] = true;

    db.ref().update(updates).then(() => {
        window.showNotification(`أصبحت الآن صديقاً لـ [ ${senderName} ] ✨`, "success");
    });
};

window.rejectFriend = function(senderId) {
    if (!window.currentUser) return;
    db.ref(`friendRequests/${window.currentUser.uid}/${senderId}`).remove().then(() => {
        window.showNotification("تم رفض الطلب بنجاح", "info");
    });
};
