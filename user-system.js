/**
 * =============================================
 * محرك الرعايا والسيادة - نظام الرتب والصلاحيات
 * نسخة الترميم السيادي بجدارة - الإصدار 7.0.0
 * =============================================
 * المسؤوليات:
 * - قائمة المستخدمين المتصلين
 * - خيارات المستخدمين (profile, kick, mute, promote)
 * - نظام الرتب والصلاحيات المتقدم
 * - التحقق من صلاحية الدخول للغرف
 * =============================================
 */

// --- [ 1. مراقبة المتصلين وعرض القوائم ] ---
window.listenForOnlineUsers = function() {
    if (!window.roomId) return;
    const adminList = document.getElementById('adminList');
    const userList = document.getElementById('userList');
    const onlineBadge = document.getElementById('onlineBadge');

    const myStatusRef = db.ref(`rooms/${window.roomId}/online/${window.currentUser.uid}`);
    
    myStatusRef.set({
        uid: window.currentUser.uid,
        username: window.userData.username,
        avatar: window.userData.avatar || "",
        rank: window.userData.rank || "رعية",
        nation: window.userData.nation || "العراق",
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
    myStatusRef.onDisconnect().remove();

    db.ref(`rooms/${window.roomId}/online`).on('value', snap => {
        if (!adminList || !userList) return;
        adminList.innerHTML = '';
        userList.innerHTML = '';
        let count = 0;

        snap.forEach(child => {
            count++;
            const u = child.val();
            
            // ✅ نظام الرتب المتكامل
            const isAdmin = ['مبرمج المملكة', 'مبرمج التطبيق', 'سمو الأمير', 'وزير', 'مالك', 'المالك', 'مدير', 'مشرف'].includes(u.rank);
            const flag = (window.NATION_FLAGS && window.NATION_FLAGS[u.nation]) ? window.NATION_FLAGS[u.nation] : '🇮🇶';
            
            const item = document.createElement('div');
            item.className = 'user-online-item';
            item.style = "display:flex; align-items:center; gap:10px; padding:10px; cursor:pointer; border-radius:12px; transition:0.3s;";
            item.onclick = () => window.showUserOptions(u.uid);
            
            item.innerHTML = `
                <div style="position:relative;">
                    <img src="${window.fixAvatar(u.avatar)}" style="width:35px; height:35px; border-radius:10px; border:1.5px solid ${isAdmin ? 'gold' : '#333'}; object-fit:cover;">
                    <div style="position:absolute; bottom:-2px; right:-2px; width:10px; height:10px; background:#2ed573; border-radius:50%; border:2px solid #000;"></div>
                </div>
                <div style="flex:1;">
                    <div style="font-size:12px; font-weight:900; color:${isAdmin ? 'gold' : '#fff'};">${flag} ${u.username}</div>
                    <div style="font-size:8px; color:#888;">${u.rank || 'رعية'}</div>
                </div>
            `;
            
            if (isAdmin) adminList.appendChild(item); else userList.appendChild(item);
        });
        if (onlineBadge) onlineBadge.textContent = count;
    });

    // مراقبة الطرد
    db.ref(`rooms/${window.roomId}/kickedUsers/${window.currentUser.uid}`).on('value', snap => {
        if(snap.exists()) {
            const kickTime = snap.val();
            if (Date.now() - kickTime < 86400000) { 
                alert("⛔ تـم طردك مـن الغرفة! يـمكنك العودة بعد 24 ساعة.");
                window.location.replace("rooms.html");
            }
        }
    });
};

// --- [ 2. تبديل عرض قائمة المستخدمين ] ---
window.toggleUsersList = function() {
    const sidebar = document.getElementById('usersSidebar');
    if (sidebar) sidebar.classList.toggle('active');
};

// --- [ 3. قلب النظام - عرض خيارات المستخدم المتقدمة ] ---
window.showUserOptions = function(targetUid) {
    if(!window.currentUser) return;
    
    db.ref(`users/${targetUid}`).once('value', async snap => {
        const u = snap.val();
        if (!u) return;
        
        const modal = document.getElementById('userOptionsModal');
        const content = document.getElementById('userModalContent');
        if(!modal || !content) return;
        modal.style.display = 'flex';

        const myRank = window.userData.rank || 'رعية';
        const myUid = window.currentUser.uid;
        
        const roomRef = await db.ref(`rooms/${window.roomId}`).once('value');
        const roomData = roomRef.val() || {};
        
        // ✅ التحقق من ملكية الغرفة
        const isRoomOwner = (roomData.ownerId === myUid);
        const isTargetRoomOwner = (roomData.ownerId === targetUid);
        
        // ✅ نظام الرتب والصلاحيات المتقدم
        const isMeProgrammer = (myRank === 'مبرمج المملكة' || myRank === 'مبرمج التطبيق');
        const isMeRoomManager = (isRoomOwner || (myRank === 'مدير' && roomData.ownerId === myUid));
        const isMeSupervisor = (myRank === 'مشرف' && isRoomOwner);
        const isMeMinister = (myRank === 'الوزير' && isRoomOwner);
        const isMeOwner = isRoomOwner; // مالك الغرفة
        
        // ✅ الرتب العليا المحمية (لا يمكن المساس بها)
        const isTargetMaster = ['مبرمج المملكة', 'مبرمج التطبيق', 'المالك'].includes(u.rank) || isTargetRoomOwner;
        
        const flag = (window.NATION_FLAGS && window.NATION_FLAGS[u.nation]) ? window.NATION_FLAGS[u.nation] : '🇮🇶';

        // ✅ تحديد الصلاحيات المتاحة حسب رتبة المستخدم الحالي
        let canPromote = false;  // منح رتب
        let canDemote = false;   // سحب رتب
        let canKick = false;     // طرد
        let canMute = false;    // كتم
        let canBan = false;     // حظر دائم
        
        // 🚀 مبرمج المملكة - صلاحيات مطلقة في كل الغرف
        if (isMeProgrammer) {
            canPromote = true;
            canDemote = true;
            canKick = true;
            canMute = true;
            canBan = true;
        }
        
        // 👑 مدير/مالك الغرفة - صلاحيات كاملة في غرفته فقط
        if (isMeRoomManager) {
            canPromote = true;
            canDemote = true;
            canKick = true;
            canMute = true;
            canBan = true;
        }
        
        // 🛡️ المشرف - صلاحيات محدودة في غرفته فقط
        if (isMeSupervisor) {
            canPromote = false;
            canDemote = false;
            canKick = true;
            canMute = true;
            canBan = false;
        }
        
        // 📜 الوزير - صلاحيات مساعدة لمالك الغرفة
        if (isMeMinister) {
            canPromote = false;
            canDemote = false;
            canKick = true;
            canMute = true;
            canBan = false;
        }

        // 🎨 واجهة خيارات المستخدم الفاخرة
        content.innerHTML = `
            <div style="background:rgba(10,10,10,0.98); border:3px solid gold; border-radius:45px; padding:35px; text-align:center; box-shadow:0 0 50px rgba(255,215,0,0.2);">
                <!-- صورة البروفايل -->
                <div style="position:relative; display:inline-block;">
                    <img src="${window.fixAvatar(u.avatar)}" style="width:110px; height:110px; border-radius:30px; border:3px solid gold; margin-bottom:15px; object-fit:cover; box-shadow:0 0 30px rgba(255,215,0,0.3);">
                    ${isTargetRoomOwner ? '<div style="position:absolute; top:-10px; right:-10px; background:gold; color:#000; width:40px; height:40px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:20px; border:2px solid #fff;">👑</div>' : ''}
                </div>
                
                <!-- الاسم والرتبة -->
                <h2 style="color:#fff; font-weight:900; font-size:24px; margin-bottom:5px;">${flag} ${u.username}</h2>
                <p style="color:gold; font-size:14px; font-weight:900; background:rgba(255,215,0,0.1); padding:8px 20px; border-radius:30px; display:inline-block;">
                    ${isTargetRoomOwner ? '👑 مالك الغرفة' : (u.rank || 'رعية')}
                </p>
                
                <!-- الأزرار الأساسية -->
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:30px;">
                    <button class="btn-royal-mini" onclick="window.location.href='profile.html?uid=${targetUid}'"><i class="fas fa-id-card"></i> البروفايل</button>
                    <button class="btn-royal-mini" onclick="openPrivateChat('${targetUid}', '${u.username}')"><i class="fas fa-envelope"></i> خاص</button>
                    <button class="btn-royal-mini" onclick="window.sendGiftTo('${targetUid}', '${u.username}')"><i class="fas fa-gift"></i> هدية</button>
                    <button class="btn-royal-mini" onclick="window.startPKWithUser('${targetUid}', '${u.username}')"><i class="fas fa-swords"></i> تحدي PK</button>
                </div>

                ${!isTargetMaster ? `
                    <!-- قسم الصلاحيات الإدارية - يظهر فقط للمشرفين والمالكين -->
                    <div style="margin-top:30px; border-top:2px solid rgba(255,215,0,0.2); padding-top:25px;">
                        <p style="color:#888; font-size:12px; margin-bottom:15px;"><i class="fas fa-shield-alt"></i> ديوان السطوة الإدارية</p>
                        <div style="display:grid; grid-template-columns:1fr; gap:12px;">
                            ${canPromote ? `
                                <button class="btn-royal-admin" style="background:linear-gradient(135deg, #f39c12, #e67e22);" onclick="promoteUser('${targetUid}', '${u.username}', 'مشرف')">
                                    <i class="fas fa-user-shield"></i> منح رتبة مشرف 🛡️
                                </button>
                                <button class="btn-royal-admin" style="background:linear-gradient(135deg, #9b59b6, #8e44ad);" onclick="promoteUser('${targetUid}', '${u.username}', 'الوزير')">
                                    <i class="fas fa-crown"></i> منح رتبة وزير 🎖️
                                </button>
                            ` : ''}
                            
                            ${canDemote && (u.rank && u.rank !== 'رعية' && u.rank !== 'مالك' && u.rank !== 'مدير') ? `
                                <button class="btn-royal-admin" style="background:#34495e; color:white;" onclick="promoteUser('${targetUid}', '${u.username}', 'رعية')">
                                    <i class="fas fa-arrow-down"></i> سحب الرتبة ⚖️
                                </button>
                            ` : ''}
                            
                            ${canKick ? `
                                <button class="btn-royal-admin" style="background:linear-gradient(135deg, #ff4757, #ff6b81); color:#fff;" onclick="executeRoomKick('${targetUid}', '${u.username}')">
                                    <i class="fas fa-user-slash"></i> طرد (24 ساعة) 🚪
                                </button>
                            ` : ''}
                            
                            ${canMute ? `
                                <button class="btn-royal-admin" style="background:#7f8c8d; color:#fff;" onclick="toggleMuteUser('${targetUid}', '${u.username}')">
                                    <i class="fas fa-microphone-slash"></i> كتم/فك الصوت 🔇
                                </button>
                            ` : ''}
                            
                            ${canBan ? `
                                <button class="btn-royal-admin" style="background:#2c3e50; color:#fff;" onclick="banUser('${targetUid}', '${u.username}')">
                                    <i class="fas fa-ban"></i> حظر دائم 🚫
                                </button>
                            ` : ''}
                        </div>
                    </div>
                ` : `
                    <div style="margin-top:30px; padding:20px; background:rgba(255,215,0,0.05); border-radius:25px;">
                        <p style="color:gold; font-size:12px;">
                            <i class="fas fa-crown"></i> هذا الـمقام الـرفيع لا تـمسه السلطة 🏛️
                        </p>
                    </div>
                `}
                
                <!-- معلومات إضافية -->
                <div style="margin-top:25px; font-size:10px; color:#666; display:flex; justify-content:center; gap:20px;">
                    <span><i class="fas fa-star"></i> المستوى: ${window.calculateLevel(u.xp) || 1}</span>
                    <span><i class="fas fa-coins"></i> الرصيد: ${window.ImperialEngine?.format(u.balance) || 0}</span>
                </div>
            </div>
            
            <style>
                .btn-royal-mini { 
                    background: #1a1a1a; 
                    color: #fff; 
                    border: 1px solid #333; 
                    padding: 14px; 
                    border-radius: 20px; 
                    font-weight: 900; 
                    font-size: 12px; 
                    cursor: pointer; 
                    transition: 0.3s;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                }
                .btn-royal-mini:hover { 
                    background: #333; 
                    border-color: gold; 
                    transform: translateY(-3px);
                    box-shadow: 0 10px 20px rgba(255,215,0,0.2);
                }
                .btn-royal-admin { 
                    width: 100%; 
                    padding: 15px; 
                    border-radius: 20px; 
                    border: none; 
                    font-weight: 900; 
                    font-size: 13px; 
                    color: #fff; 
                    cursor: pointer; 
                    transition: 0.3s;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                }
                .btn-royal-admin:hover { 
                    transform: translateY(-3px); 
                    box-shadow: 0 10px 25px rgba(255,215,0,0.3);
                    filter: brightness(1.2);
                }
            </style>
        `;
    });
};

// --- [ 4. منح الرتب ] ---
window.promoteUser = async function(uid, name, rank) {
    if(confirm(`🏛️ تأكيد الإجراء السيادي لـ [ ${name} ]؟`)) {
        await db.ref(`users/${uid}/rank`).set(rank);
        
        // تسجيل الإجراء في سجل الغرفة
        if (window.roomId) {
            db.ref(`logs/${window.roomId}`).push({
                action: 'promote',
                target: uid,
                targetName: name,
                newRank: rank,
                by: window.currentUser.uid,
                byName: window.userData.username,
                timestamp: firebase.database.ServerValue.TIMESTAMP
            });
        }
        
        alert(`✅ تـم تـحديث الـديوان: ${name} أصبح ${rank} بـأمر السيادة.`);
        
        // تحديث القائمة
        const modal = document.getElementById('userOptionsModal');
        if (modal) modal.style.display = 'none';
    }
};

// --- [ 5. طرد المستخدمين ] ---
window.executeRoomKick = function(uid, name) {
    if(confirm(`🚪 تأكيد طرد [ ${name} ] لـمدة 24 ساعة؟`)) {
        db.ref(`rooms/${window.roomId}/kickedUsers/${uid}`).set(Date.now());
        db.ref(`rooms/${window.roomId}/online/${uid}`).remove();
        
        // تسجيل الطرد
        db.ref(`logs/${window.roomId}`).push({
            action: 'kick',
            target: uid,
            targetName: name,
            by: window.currentUser.uid,
            byName: window.userData.username,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        alert("✅ تـم تنفيذ الـطرد الـلحظي.");
        document.getElementById('userOptionsModal').style.display = 'none';
    }
};

// --- [ 6. كتم/فك كتم المستخدمين ] ---
window.toggleMuteUser = function(uid, name) {
    const muteRef = db.ref(`rooms/${window.roomId}/mutedUsers/${uid}`);
    muteRef.once('value', snap => {
        if (snap.exists()) {
            muteRef.remove();
            alert(`🔊 تـم فك الكتم عن [ ${name} ]`);
        } else {
            muteRef.set({
                mutedBy: window.currentUser.uid,
                mutedByName: window.userData.username,
                timestamp: Date.now(),
                duration: 3600000 // ساعة واحدة
            });
            alert(`🔇 تـم كتم [ ${name} ]`);
        }
    });
};

// --- [ 7. حظر دائم ] ---
window.banUser = async function(uid, name) {
    if(confirm(`🚫 تأكيد الحظر الدائم لـ [ ${name} ]؟ هذا الإجراء لا يمكن التراجع عنه!`)) {
        await db.ref(`users/${uid}/isBanned`).set(true);
        await db.ref(`users/${uid}/banReason`).set(`حظر من غرفة ${window.roomId}`);
        await db.ref(`users/${uid}/bannedBy`).set(window.currentUser.uid);
        await db.ref(`users/${uid}/bannedAt`).set(firebase.database.ServerValue.TIMESTAMP);
        
        // طرد من الغرفة الحالية
        db.ref(`rooms/${window.roomId}/online/${uid}`).remove();
        
        alert(`🚫 تـم حظر [ ${name} ] بشكل دائم.`);
        document.getElementById('userOptionsModal').style.display = 'none';
    }
};

// --- [ 8. التحقق من صلاحيات الدخول للغرف ] ---
window.checkRoomAccess = async function(roomId, userId) {
    const roomRef = await db.ref(`rooms/${roomId}`).once('value');
    const roomData = roomRef.val() || {};
    const userRef = await db.ref(`users/${userId}`).once('value');
    const userData = userRef.val() || {};
    
    // ✅ مبرمج المملكة - دخول أي غرفة
    if (userData.rank === 'مبرمج المملكة' || userData.rank === 'مبرمج التطبيق') {
        return { allowed: true, role: 'مبرمج' };
    }
    
    // ✅ مالك الغرفة - دخول غرفته فقط
    if (roomData.ownerId === userId) {
        return { allowed: true, role: 'مالك' };
    }
    
    // ✅ مدير الغرفة - دخول غرفته فقط
    if (userData.rank === 'مدير' && roomData.ownerId === userId) {
        return { allowed: true, role: 'مدير' };
    }
    
    // ✅ مشرف - دخول غرفته فقط
    if (userData.rank === 'مشرف' && roomData.supervisors && roomData.supervisors[userId]) {
        return { allowed: true, role: 'مشرف' };
    }
    
    // ✅ التحقق من كلمة المرور
    if (roomData.password && roomData.password.length > 0) {
        // سيتم التعامل مع كلمة المرور في واجهة الدخول
        return { allowed: true, requiresPassword: true };
    }
    
    // ✅ دخول عادي
    return { allowed: true, role: 'عضو' };
};

// --- [ 9. دالة مساعدة لجلب ألوان الرتب ] ---
window.getRankColor = function(rank) {
    const colors = {
        'مبرمج المملكة': '#ff4757',
        'مبرمج التطبيق': '#ff4757',
        'مالك': '#FFD700',
        'مدير': '#FFA500',
        'وزير': '#9b59b6',
        'مشرف': '#3498db',
        'النخبة': '#e74c3c',
        'الذهبية': '#f1c40f',
        'رعية': '#95a5a6'
    };
    return colors[rank] || '#eee';
};

console.log("✅ نظام الرتب والصلاحيات - تم التفعيل بجدارة");