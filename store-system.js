// نظام المتجر المطور - نسخة الإطارات المتحركة والسيادة الشاملة بجدارة

const STORE_ITEMS = [
    // --- قسم الإطارات الملكية المتحركة بجدارة ---
    { id: 'frame_neon_gold', name: 'إطار النبض الذهبي ✨', icon: 'اطارات/gold_neon.png', price: 25000, type: 'frame', anim: 'frame-pulse' },
    { id: 'frame_emerald_spin', name: 'زمردة السيادة الراقصة 💎', icon: 'اطارات/emerald.png', price: 30000, type: 'frame', anim: 'frame-rotate' },
    { id: 'frame_fire_neon', name: 'إطار لهب الجحيم 🔥', icon: 'اطارات/fire_neon.png', price: 28000, type: 'frame', anim: 'frame-pulse' },
    { id: 'frame_royal_blue', name: 'الوشاح الأزرق الملكي 🌌', icon: 'اطارات/royal_blue.png', price: 22000, type: 'frame', anim: 'frame-pulse' },

    // --- قسم فقاعات وزخارف الأسماء ---
    { id: 'bubble_vip', name: 'فقاعة الـ VIP 💎', icon: 'فقاعه اسماء للمستخدمين/غرفه vip.gif', price: 15000, type: 'name_bg' },
    { id: 'bubble_super', name: 'فقاعة سوبر 🔥', icon: 'فقاعه اسماء للمستخدمين/غرفه سوبر.gif', price: 12000, type: 'name_bg' },
    { id: 'bubble_neon', name: 'نبض النيون 🌌', icon: 'فقاعه اسماء للمستخدمين/تنزيل (10).gif', price: 9000, type: 'name_bg' },

    // --- قسم الألوان ---
    { id: 'color_gold', name: 'الاسم الذهبي الملكي', icon: 'fa-palette', price: 3000, type: 'color', value: '#FFD700' }
];

window.renderStore = function() {
    const list = document.getElementById('storeGrid'); // تأكد من الربط مع id الشبكة في koml.html
    if (!list) return;
    list.innerHTML = '';
    
    STORE_ITEMS.forEach(item => {
        const div = document.createElement('div');
        div.className = 'game-icon-card'; // استخدام نفس ستايل الأيقونات للفخامة
        div.style = "background:rgba(255,255,255,0.02); border:1.5px solid rgba(255,215,0,0.2); padding:20px; border-radius:25px;";
        
        let displayIcon = "";
        if (item.type === 'frame') {
            displayIcon = `
                <div style="position:relative; width:70px; height:70px; margin:0 auto;">
                    <img src="https://ui-avatars.com/api/?background=333&color=fff&name=U" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">
                    <img src="${item.icon}" class="${item.anim || ''}" style="position:absolute; top:-10%; left:-10%; width:120%; height:120%; pointer-events:none;">
                </div>`;
        } else if (item.type === 'name_bg') {
            displayIcon = `<div style="background-image:url('${item.icon}'); background-size:cover; width:100px; height:30px; margin:0 auto; border-radius:8px; border:1px solid gold;"></div>`;
        } else {
            displayIcon = `<i class="fas ${item.icon}" style="font-size:35px; color:gold;"></i>`;
        }

        div.innerHTML = `
            ${displayIcon}
            <b style="font-size:12px; margin-top:10px; display:block;">${item.name}</b>
            <span style="color:gold; font-size:10px; display:block; margin:5px 0;">${item.price.toLocaleString()} 🪙</span>
            <button class="play-btn" style="padding:8px 20px; font-size:11px; margin-top:10px;" onclick="window.buyItem('${item.id}')">تملك الآن</button>
        `;
        list.appendChild(div);
    });
};

window.buyItem = function(itemId) {
    const item = STORE_ITEMS.find(i => i.id === itemId);
    if (!item || !window.userData) return;
    
    const userPts = parseInt(window.userData.points) || 0;
    if (userPts < item.price) return alert("نقاطك لا تكفي لهذه الفخامة!");

    if(confirm(`تأكيد امتلاك [ ${item.name} ]؟ ✨`)) {
        const updates = { points: userPts - item.price };
        if (item.type === 'name_bg') updates.nameBg = item.icon;
        else if (item.type === 'frame') {
            updates.activeFrame = item.icon;
            updates.frameAnim = item.anim || ''; // حفظ نوع الحركة بجدارة
        }
        else if (item.type === 'color') updates.nameColor = item.value;

        db.ref('users/' + window.currentUser.uid).update(updates).then(() => {
            alert(`مبروك يا ملك! تم تفعيل ${item.name} بنجاح 👑`);
        });
    }
};
