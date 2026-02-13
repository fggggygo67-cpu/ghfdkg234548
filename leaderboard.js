// نظام لوحة المتصدرين

window.loadLeaderboard = function() {
    const list = document.getElementById('leaderboardList');
    if (!list) return;
    list.innerHTML = '<p style="color:var(--primary); font-size:12px;">جاري جلب العمالقة...</p>';
    
    db.ref('users').orderByChild('points').limitToLast(10).once('value').then(snapshot => {
        list.innerHTML = '';
        const users = [];
        snapshot.forEach(child => {
            users.push(child.val());
        });
        
        users.reverse().forEach((u, index) => {
            const item = document.createElement('div');
            item.className = 'leaderboard-item';
            const rankIcon = index === 0 ? '👑' : (index === 1 ? '🥈' : (index === 2 ? '🥉' : index + 1));
            
            item.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px;">
                    <span style="font-weight:bold; color:var(--primary)">${rankIcon}</span>
                    <img src="${window.fixAvatar(u.avatar)}" style="width:30px;height:30px;border-radius:50%;border:1px solid var(--primary)">
                    <span style="font-size:13px; color:#eee">${u.username}</span>
                </div>
                <div style="color:var(--primary); font-weight:bold; font-size:12px;">${u.points || 0} 💰</div>
            `;
            list.appendChild(item);
        });
    });
    document.getElementById('leaderboardModal').style.display = 'flex';
};
