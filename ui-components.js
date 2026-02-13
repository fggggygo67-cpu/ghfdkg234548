// مكونات واجهة المستخدم - نسخة الاستقرار (بدون روابط معطلة)

const STABLE_AVATAR = "https://ui-avatars.com/api/?background=random&color=fff&name=User";

function showUserOptions(userId, username) {
    const modal = document.getElementById('userOptionsModal');
    if (!modal) return;

    db.ref(`users/${userId}`).once('value').then(snapshot => {
        const userData = snapshot.val() || {};
        
        document.getElementById('selectedUserName').textContent = userData.username || username;
        document.getElementById('selectedUserBio').textContent = userData.bio || 'لا يوجد وصف';
        document.getElementById('selectedUserPoints').innerHTML = `<i class="fas fa-coins" style="color:#FFD700"></i> النقاط: ${userData.points || 0}`;
        
        // استخدام الرابط المستقر للصور
        const avatarImg = document.getElementById('selectedUserAvatar');
        if (avatarImg) avatarImg.src = userData.avatar || STABLE_AVATAR;
        
        modal.style.display = 'flex';
    });
}

function closeUserOptions() {
    const modal = document.getElementById('userOptionsModal');
    if (modal) modal.style.display = 'none';
}

function showNotification(msg, type = 'info') {
    const box = document.getElementById('notification');
    const txt = document.getElementById('notificationMessage');
    if (box && txt) {
        txt.textContent = msg;
        box.className = `notification ${type} show`;
        setTimeout(() => box.classList.remove('show'), 3000);
    }
}
