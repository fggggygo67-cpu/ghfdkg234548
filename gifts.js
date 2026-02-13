// نظام المهرجان الملكي للهدايا المطور - نسخة الـخبرة والأنميشن الكوني بجدارة

const ROYAL_GIFTS = [
    { id: 'g1', name: "أحـبـك الـخالدة ❤️", price: 25000, img: "هدايا/احبك.gif" },
    { id: 'g2', name: "عـزيزي الـوفي ✨", price: 30000, img: "هدايا/عزيزي.gif" },
    { id: 'g3', name: "لنـرقص بـهيبة 💃", price: 40000, img: "هدايا/لنرقص.gif" },
    { id: 'g4', name: "نـجمتـي الـمضيئة ⭐", price: 50000, img: "هدايا/نجمتي.gif" },
    { id: 'g5', name: "جنـية الـقلب 🧚", price: 60000, img: "هدايا/جنيه القلب.gif" }
];

window.sendGiftTo = function(uid, name) {
    window.selectedUserId = uid;
    window.selectedUserName = name;
    const modal = document.getElementById('giftModal');
    if(modal) {
        modal.style.display = 'flex';
        window.renderGifts();
    }
};

window.renderGifts = function() {
    const grid = document.getElementById('giftsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    ROYAL_GIFTS.forEach(gift => {
        const div = document.createElement('div');
        div.className = 'gift-item';
        div.style = "background:rgba(255,255,255,0.02); border:1.5px solid rgba(255,215,0,0.15); padding:15px; border-radius:25px; text-align:center; cursor:pointer; transition:0.3s; position:relative; overflow:hidden;";
        div.onclick = () => window.sendGiftAction(gift);
        div.innerHTML = `
            <img src="${gift.img}" style="width:85px; height:85px; object-fit:contain; filter:drop-shadow(0 0 10px gold);" loading="lazy">
            <div style="font-weight:900; font-size:11px; color:gold; margin-top:10px;">${gift.name}</div>
            <div style="color:#eee; font-size:10px; background:rgba(0,0,0,0.5); border-radius:10px; display:inline-block; padding:2px 10px; margin-top:5px;">${gift.price.toLocaleString()} 🪙</div>
        `;
        grid.appendChild(div);
    });
};

window.sendGiftAction = function(gift) {
    if (!window.selectedUserId || !window.currentUser || !window.roomId) return;
    if (window.userData.points < gift.price) return alert("يا ملك، ياقوتك لا يكفي!");

    if(confirm(`هل تـؤكد إرسال [ ${gift.name} ] إلى ${window.selectedUserName}؟`)) {
        // خصم الياقوت ومنح الخبرة لـلمرسل بجدارة
        db.ref(`users/${window.currentUser.uid}`).transaction(u => {
            if(u) {
                u.points = (u.points || 0) - gift.price;
                u.xp = (u.xp || 0) + (gift.price / 10); // خبرة لـلمرسل
            }
            return u;
        });

        // منح الخبرة لـلمستلم بجدارة
        db.ref(`users/${window.selectedUserId}/xp`).transaction(xp => (xp || 0) + gift.price);
        
        const giftRef = db.ref(`roomGifts/${window.roomId}`).push();
        giftRef.set({
            img: gift.img,
            name: gift.name,
            sender: window.userData.username,
            receiver: window.selectedUserName,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        setTimeout(() => { giftRef.remove(); }, 1000);

        db.ref(`roomGiftLogs/${window.roomId}`).push({
            senderName: window.userData.username,
            receiverName: window.selectedUserName,
            giftIcon: gift.img,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });

        if(window.addPKGiftPoints) window.addPKGiftPoints(window.selectedUserId, gift.price);
        document.getElementById('giftModal').style.display = 'none';
        if(window.showNotification) window.showNotification(`تـم إرسال الهدية ومنح الخبرة ✨`, "success");
    }
};

window.listenForGifts = function() {
    if (!window.roomId) return;
    db.ref(`roomGifts/${window.roomId}`).limitToLast(1).on('child_added', snap => {
        const gift = snap.val();
        if (!gift || (Date.now() - (gift.timestamp || 0)) > 5000) return;

        const anim = document.getElementById('giftAnimationContainer');
        if (anim) {
            new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3').play().catch(()=>{});
            anim.innerHTML = `
                <div class="grand-gift-overlay">
                    <div class="gift-content" style="text-align:center; animation: popUp 0.6s forwards;">
                        <img src="${gift.img}" style="width:100%; max-width:400px; filter:drop-shadow(0 0 50px gold);">
                        <div style="margin-top:25px; background:rgba(0,0,0,0.85); border:3px solid gold; padding:15px 50px; border-radius:100px; color:#fff; font-weight:900; font-size:24px; box-shadow:0 0 40px gold;">
                            ${gift.sender} <span style="color:gold;">👑</span> ${gift.receiver}
                        </div>
                    </div>
                </div>
                <style>
                    .grand-gift-overlay { position:fixed; inset:0; z-index:1000000; background:rgba(0,0,0,0.8); display:flex; justify-content:center; align-items:center; animation: fadeIn 0.5s; backdrop-filter:blur(10px); pointer-events:none; }
                    @keyframes popUp { from { transform: scale(0); opacity:0; } to { transform: scale(1); opacity:1; } }
                </style>
            `;
            setTimeout(() => { if(anim) anim.innerHTML = ''; }, 8000);
        }
    });
};
setTimeout(window.listenForGifts, 3000);
