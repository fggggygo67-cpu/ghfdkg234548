// إدارة المستخدمين، الرتب، والصلاحيات - نسخة احترافية

// 1. مراقبة المتواجدين في الغرفة
function listenForOnlineUsers() {
    const userList = document.getElementById('userList');
    if (!userList) return;

    // تسجيل دخولي كـ "متصل" في هذه الغرفة
    const myPresenceRef = db.ref(`rooms/${window.roomId}/online/${window.currentUser.uid}`);
    myPresenceRef.set({
        uid: window.currentUser.uid,
        username: window.userData.username,
        avatar: window.userData.avatar,
        rank: window.userData.rank || 'عضو',
        status: 'online',
        lastSeen: firebase.database.ServerValue.TIMESTAMP
    });
    myPresenceRef.onDisconnect().remove();

    // الاستماع لجميع المتواجدين وتحديث القائمة
    db.ref(`rooms/${window.roomId}/online`).on('value', (snapshot) => {
        userList.innerHTML = '';
        const users = snapshot.val() || {};
        
        // تحديث العدد في الهيدر
        const count = Object.keys(users).length;
        if (document.getElementById('memberCount')) {
            document.getElementById('memberCount').textContent = count;
        }

        // ترتيب المستخدمين حسب الرتبة (مالك -> مدير -> مساعد -> عضو)
        const sortedUsers = Object.values(users).sort((a, b) => {
            const ranks = { 'مالك': 1, 'مدير': 2, 'مساعد': 3, 'عضو': 4 };
            return (ranks[a.rank] || 5) - (ranks[b.rank] || 5);
        });

        sortedUsers.forEach(user => {
            const userDiv = document.createElement('div');
            userDiv.className = 'user-item';
            userDiv.onclick = () => showUserOptions(user.uid, user.username);
            
            let rankColor = '#70a1ff';
            if (user.rank === 'مالك') rankColor = '#FFD700';
            else if (user.rank === 'مدير') rankColor = '#ff4757';
            else if (user.rank === 'مساعد') rankColor = '#2ed573';

            userDiv.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px; padding:10px; cursor:pointer;">
                    <img src="${user.avatar}" style="width:35px;height:35px;border-radius:50%;border:2px solid ${rankColor}">
                    <div>
                        <div style="font-weight:bold; color:${rankColor}; font-size:13px;">${user.username}</div>
                        <div style="font-size:10px; color:#aaa;">${user.rank}</div>
                    </div>
                </div>
            `;
            userList.appendChild(userDiv);
        });
    });
}

// 2. نافذة خيارات المستخدم والصلاحيات
function showUserOptions(userId, username) {
    const modal = document.getElementById('userOptionsModal');
    if (!modal) return;

    db.ref(`users/${userId}`).once('value').then(snapshot => {
        const targetData = snapshot.val() || {};
        window.selectedUserId = userId;
        window.selectedUserData = targetData;

        // ملء البيانات في النافذة
        document.getElementById('selectedUserName').textContent = targetData.username || username;
        document.getElementById('selectedUserRank').textContent = targetData.rank || 'عضو';
        document.getElementById('selectedUserAvatar').src = targetData.avatar;

        // إظهار أزرار الإدارة فقط للمسؤولين (المالك والمدير)
        const myRank = window.userData.rank;
        const isAdminArea = document.getElementById('adminOptions');
        if (isAdminArea) {
            isAdminArea.style.display = (myRank === 'مالك' || myRank === 'مدير') ? 'block' : 'none';
        }

        modal.style.display = 'flex';
    });
}

// 3. وظائف الإدارة (تغيير الرتب، الطرد)
function changeUserRank(newRank) {
    if (!window.selectedUserId) return;
    
    db.ref(`users/${window.selectedUserId}/rank`).set(newRank).then(() => {
        showNotification(`تم تغيير رتبة ${window.selectedUserData.username} إلى ${newRank}`, 'success');
        closeUserOptions();
    });
}

function kickUser() {
    if (confirm("هل أنت متأكد من طرد هذا المستخدم؟")) {
        db.ref(`rooms/${window.roomId}/online/${window.selectedUserId}`).remove();
        showNotification("تم طرد المستخدم من الغرفة", "error");
        closeUserOptions();
    }
}

function closeUserOptions() {
    document.getElementById('userOptionsModal').style.display = 'none';
}
