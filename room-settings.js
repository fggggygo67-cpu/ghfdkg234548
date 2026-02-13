/**
 * =============================================
 * ديوان إعدادات الغرفة - نظام الإدارة المتكامل
 * نسخة السيادة والاستجابة الفورية بجدارة
 * الإصدار: 2.0.0 - متوافق مع نظام الرتب
 * =============================================
 */

// --- [ 1. الثوابت والمتغيرات العامة ] ---
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('roomId') || 'general';
window.tempRoomImg = null;

// --- [ 2. التحقق من الصلاحيات المتقدم - متوافق مع نظام الرتب ] ---
firebase.auth().onAuthStateChanged(user => {
    if (user) {
        window.currentUser = user;
        
        Promise.all([
            db.ref(`users/${user.uid}`).once('value'),
            db.ref(`rooms/${roomId}`).once('value')
        ]).then(([userSnap, roomSnap]) => {
            const u = userSnap.val() || {};
            const room = roomSnap.val() || {};
            
            window.userData = u;
            window.roomData = room;
            
            // ✅ نظام الصلاحيات المتكامل من user-system.js
            const isProgrammer = (u.rank === 'مبرمج المملكة' || u.rank === 'مبرمج التطبيق');
            const isOwner = (room.ownerId === user.uid);
            const isManager = (u.rank === 'مدير' && room.ownerId === user.uid);
            const isSupervisor = (u.rank === 'مشرف' && room.supervisors && room.supervisors[user.uid]);
            const isStaff = room.staff && room.staff[user.uid];
            
            // ✅ صلاحية تعديل إعدادات الغرفة
            const canEditSettings = isProgrammer || isOwner || isManager || isStaff === 'مدير';
            
            if (canEditSettings) {
                loadInitialRoomData();
                loadKickedUsers();      // قائمة المحظورين
                loadSupervisors();      // قائمة المشرفين
                loadRoomLogs();         // سجل التعديلات
                setupRealTimeListeners(); // استماع للتحديثات
            } else {
                alert("🛡️ عذراً، لا تملك صلاحية تعديل هذا الديوان! هذه الغرفة مملوكة لـ: " + (room.ownerName || 'مالك آخر'));
                window.location.href = 'rooms.html';
            }
        }).catch(error => {
            console.error("خطأ في التحقق من الصلاحيات:", error);
            alert("حدث خطأ في التحقق من الصلاحيات");
        });
    } else { 
        window.location.href = 'login.html'; 
    }
});

// --- [ 3. تحميل البيانات الأولية للغرفة ] ---
function loadInitialRoomData() {
    db.ref(`rooms/${roomId}`).once('value', snap => {
        const d = snap.val() || {};
        
        // العناصر الأساسية
        const nameEl = document.getElementById('roomName');
        const welcomeEl = document.getElementById('roomWelcome');
        const passEl = document.getElementById('roomPassword');
        const imgPreview = document.getElementById('roomImgPreview');
        const muteToggle = document.getElementById('muteToggle');
        const supervisorMode = document.getElementById('supervisorMode');

        if (nameEl) nameEl.value = d.name || "غرفة عامة";
        if (welcomeEl) welcomeEl.value = d.welcomeMessage || d.welcomeTitle || "أهلاً وسهلاً بكم في ديواننا الملكي";
        if (passEl) passEl.value = d.password || "";
        if (muteToggle) muteToggle.checked = d.isMuted || false;
        if (supervisorMode) supervisorMode.checked = d.supervisorMode || false;
        
        // صورة الغرفة
        if (imgPreview && d.imageUrl) {
            imgPreview.src = d.imageUrl;
            imgPreview.style.display = 'block';
        } else if (imgPreview) {
            imgPreview.style.display = 'none';
        }
        
        // تحديث معاينة الغرفة
        updateRoomPreview();
    });
}

// --- [ 4. الاستماع للتحديثات المباشرة ] ---
function setupRealTimeListeners() {
    // استماع لتحديثات الغرفة
    db.ref(`rooms/${roomId}`).on('value', snap => {
        const d = snap.val() || {};
        window.roomData = d;
        
        // تحديث الواجهة بشكل فوري
        const nameEl = document.getElementById('roomName');
        const welcomeEl = document.getElementById('roomWelcome');
        const passEl = document.getElementById('roomPassword');
        const imgPreview = document.getElementById('roomImgPreview');
        
        if (nameEl && nameEl !== document.activeElement) nameEl.value = d.name || "غرفة عامة";
        if (welcomeEl && welcomeEl !== document.activeElement) welcomeEl.value = d.welcomeMessage || d.welcomeTitle || "";
        if (passEl && passEl !== document.activeElement) passEl.value = d.password || "";
        
        if (imgPreview && d.imageUrl) {
            imgPreview.src = d.imageUrl;
            imgPreview.style.display = 'block';
        }
    });
}

// --- [ 5. حفظ إعدادات الغرفة ] ---
window.saveSettings = async function() {
    try {
        const nameInput = document.getElementById('roomName');
        const welcomeInput = document.getElementById('roomWelcome');
        const passInput = document.getElementById('roomPassword');
        
        const updates = {
            name: nameInput?.value.trim() || "غرفة عامة",
            welcomeMessage: welcomeInput?.value.trim() || "أهلاً وسهلاً بكم",
            password: passInput?.value.trim() || "",
            lastUpdated: firebase.database.ServerValue.TIMESTAMP,
            updatedBy: window.currentUser?.uid,
            updatedByName: window.userData?.username
        };

        // إضافة صورة الغرفة إذا تم رفعها
        if (window.tempRoomImg) {
            updates.imageUrl = window.tempRoomImg;
        }

        await db.ref(`rooms/${roomId}`).update(updates);
        
        // تسجيل التعديل في السجل
        db.ref(`logs/${roomId}`).push({
            action: 'settings_update',
            by: window.currentUser?.uid,
            byName: window.userData?.username,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        // إشعار النجاح
        if (window.showNotification) {
            window.showNotification("✅ تم حفظ المرسوم الملكي لتعديل الغرفة!", "success");
        } else {
            alert("✅ تم حفظ المرسوم الملكي لتعديل الغرفة! ✨");
        }
        
        window.tempRoomImg = null;
    } catch (error) {
        console.error("خطأ في الحفظ:", error);
        alert("❌ حدث خطأ في حفظ الإعدادات");
    }
};

// --- [ 6. معالجة رفع صورة الغرفة ] ---
window.handleRoomImg = function(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        
        // التحقق من حجم الصورة (حد أقصى 2 ميجابايت)
        if (file.size > 2 * 1024 * 1024) {
            alert("❌ حجم الصورة كبير جداً! الحد الأقصى 2 ميجابايت");
            return;
        }
        
        // التحقق من نوع الملف
        if (!file.type.startsWith('image/')) {
            alert("❌ يرجى اختيار ملف صورة صالح");
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            window.tempRoomImg = e.target.result;
            const img = document.getElementById('roomImgPreview');
            const preview = document.getElementById('roomPreview');
            
            if (img) {
                img.src = window.tempRoomImg;
                img.style.display = 'block';
            }
            
            if (preview) {
                preview.style.backgroundImage = `url('${window.tempRoomImg}')`;
            }
            
            // إشعار مؤقت
            if (window.showNotification) {
                window.showNotification("🖼️ تم تحميل الصورة، اضغط حفظ لتأكيد التغيير", "info");
            }
        };
        reader.readAsDataURL(input.files[0]);
    }
};

// --- [ 7. تفعيل/تعطيل كتم الغرفة ] ---
window.toggleRoomMute = async function(val) {
    await db.ref(`rooms/${roomId}/isMuted`).set(val);
    await db.ref(`rooms/${roomId}/mutedBy`).set(window.currentUser?.uid);
    await db.ref(`rooms/${roomId}/mutedAt`).set(firebase.database.ServerValue.TIMESTAMP);
    
    const msg = val ? "🔇 تم إطباق الصمت على الديوان" : "🔊 تم تحرير الحديث";
    
    if (window.showNotification) {
        window.showNotification(msg, val ? "warning" : "success");
    }
};

// --- [ 8. تفعيل/تعطيل وضع المشرفين ] ---
window.toggleSupervisorMode = async function(val) {
    await db.ref(`rooms/${roomId}/supervisorMode`).set(val);
    
    if (window.showNotification) {
        window.showNotification(val ? "🛡️ تم تفعيل نظام المشرفين" : "⚖️ تم إلغاء نظام المشرفين", "info");
    }
};

// --- [ 9. مسح محادثة الغرفة ] ---
window.clearRoomChat = function() {
    if (confirm("🛡️ سيتم هدم سجل الرسائل بالكامل.. هل أنت متأكد؟")) {
        db.ref(`messages/${roomId}`).remove().then(() => {
            if (window.showNotification) {
                window.showNotification("🧹 تم تنظيف الديوان من الرسائل بنجاح", "success");
            } else {
                alert("🧹 تم تنظيف الشات بنجاح");
            }
            
            // تسجيل العملية
            db.ref(`logs/${roomId}`).push({
                action: 'clear_chat',
                by: window.currentUser?.uid,
                byName: window.userData?.username,
                timestamp: firebase.database.ServerValue.TIMESTAMP
            });
        });
    }
};

// --- [ 10. تحميل قائمة المطرودين ] ---
function loadKickedUsers() {
    const listDiv = document.getElementById('kickedUsersList');
    if (!listDiv) return;
    
    db.ref(`rooms/${roomId}/kickedUsers`).on('value', async snap => {
        if (!snap.exists()) {
            listDiv.innerHTML = '<p style="color: #888; text-align: center; padding: 20px;">✨ لا يوجد محظورون في هذه الغرفة</p>';
            return;
        }
        
        let html = '';
        let count = 0;
        
        for (const [uid, timestamp] of Object.entries(snap.val())) {
            const timeLeft = 86400000 - (Date.now() - timestamp);
            if (timeLeft > 0) {
                count++;
                const userSnap = await db.ref(`users/${uid}`).once('value');
                const user = userSnap.val() || { username: 'مستخدم' };
                
                const hoursLeft = Math.floor(timeLeft / 3600000);
                const minutesLeft = Math.floor((timeLeft % 3600000) / 60000);
                
                html += `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:15px; background:rgba(255,71,87,0.1); border:1px solid #ff4757; border-radius:15px; margin-bottom:10px;">
                        <div>
                            <i class="fas fa-user-slash" style="color:#ff4757; margin-left:10px;"></i>
                            <span style="font-weight:900;">${user.username}</span>
                            <span style="color:#888; font-size:11px; display:block;">
                                ⏳ متبقي: ${hoursLeft} ساعة ${minutesLeft} دقيقة
                            </span>
                        </div>
                        <button onclick="unbanUser('${uid}')" style="background:#2ed573; border:none; border-radius:15px; padding:8px 15px; color:#000; font-weight:900; cursor:pointer;">
                            <i class="fas fa-check"></i> فك الحظر
                        </button>
                    </div>
                `;
            }
        }
        
        if (count === 0) {
            html = '<p style="color: #888; text-align: center; padding: 20px;">✨ لا يوجد محظورون نشطون</p>';
        }
        
        listDiv.innerHTML = html;
    });
}

// --- [ 11. فك الحظر عن مستخدم ] ---
window.unbanUser = async function(uid) {
    await db.ref(`rooms/${roomId}/kickedUsers/${uid}`).remove();
    
    if (window.showNotification) {
        window.showNotification("✅ تم فك الحظر عن المستخدم", "success");
    }
    
    // تسجيل العملية
    db.ref(`logs/${roomId}`).push({
        action: 'unban',
        target: uid,
        by: window.currentUser?.uid,
        byName: window.userData?.username,
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
};

// --- [ 12. تحميل قائمة المشرفين ] ---
function loadSupervisors() {
    const select = document.getElementById('supervisorSelect');
    if (!select) return;
    
    db.ref(`rooms/${roomId}/online`).once('value', snap => {
        select.innerHTML = '<option value="">-- اختر مستخدم --</option>';
        
        snap.forEach(child => {
            const u = child.val();
            if (u.uid !== window.currentUser?.uid) {
                const option = document.createElement('option');
                option.value = u.uid;
                option.textContent = `${u.username} - ${u.rank || 'رعية'}`;
                select.appendChild(option);
            }
        });
    });
}

// --- [ 13. تعيين مشرف ] ---
window.assignSupervisor = async function() {
    const select = document.getElementById('supervisorSelect');
    if (!select || !select.value) {
        alert("❌ يرجى اختيار مستخدم أولاً");
        return;
    }
    
    const uid = select.value;
    const userSnap = await db.ref(`users/${uid}`).once('value');
    const user = userSnap.val() || {};
    
    await db.ref(`rooms/${roomId}/supervisors/${uid}`).set(true);
    await db.ref(`users/${uid}/rank`).set('مشرف');
    
    if (window.showNotification) {
        window.showNotification(`🛡️ تم تعيين ${user.username} كمشرف للغرفة`, "success");
    }
};

// --- [ 14. تحديث معاينة الغرفة ] ---
window.updateRoomPreview = function() {
    const preview = document.getElementById('roomPreview');
    const nameInput = document.getElementById('roomName');
    const previewText = document.getElementById('roomPreviewText');
    
    if (previewText && nameInput) {
        previewText.innerHTML = nameInput.value || 'غرفة عامة';
    }
};

// --- [ 15. تحميل سجل التعديلات ] ---
function loadRoomLogs() {
    const logsDiv = document.getElementById('roomLogs');
    if (!logsDiv) return;
    
    db.ref(`logs/${roomId}`).limitToLast(10).on('value', snap => {
        if (!snap.exists()) {
            logsDiv.innerHTML = '<p style="color: #888; text-align: center;">لا توجد تعديلات حديثة</p>';
            return;
        }
        
        let html = '';
        const logs = [];
        
        snap.forEach(child => {
            logs.push(child.val());
        });
        
        logs.reverse().forEach(log => {
            const date = new Date(log.timestamp || Date.now());
            const timeStr = `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
            
            let actionText = '';
            if (log.action === 'settings_update') actionText = 'تحديث إعدادات الغرفة';
            else if (log.action === 'clear_chat') actionText = 'مسح المحادثة';
            else if (log.action === 'promote') actionText = `منح رتبة ${log.newRank}`;
            else if (log.action === 'kick') actionText = 'طرد عضو';
            else if (log.action === 'unban') actionText = 'فك حظر';
            else actionText = log.action || 'تعديل';
            
            html += `
                <div style="padding:12px; border-bottom:1px solid #222; font-size:12px;">
                    <span style="color:gold;">👑 ${log.byName || 'مالك'}</span>
                    <span style="color:#888;"> - ${actionText}</span>
                    <div style="color:#666; font-size:10px; margin-top:5px;">🕐 ${timeStr}</div>
                </div>
            `;
        });
        
        logsDiv.innerHTML = html;
    });
}

// --- [ 16. إعادة ضبط الغرفة ] ---
window.resetRoomSettings = async function() {
    if (confirm("⚠️ هل أنت متأكد من إعادة ضبط الغرفة؟ سيتم حذف جميع الإعدادات ما عدا الملكية!")) {
        await db.ref(`rooms/${roomId}`).update({
            name: "غرفة عامة",
            welcomeMessage: "أهلاً وسهلاً بكم",
            password: "",
            isMuted: false,
            imageUrl: null,
            supervisorMode: false,
            lastReset: firebase.database.ServerValue.TIMESTAMP,
            resetBy: window.currentUser?.uid
        });
        
        window.tempRoomImg = null;
        
        if (window.showNotification) {
            window.showNotification("⚙️ تم إعادة ضبط الغرفة بنجاح", "success");
        }
        
        // إعادة تحميل البيانات
        loadInitialRoomData();
    }
};

// --- [ 17. نقل ملكية الغرفة ] ---
window.transferOwnership = async function() {
    const newOwnerId = prompt("👑 أدخل معرف المستخدم (UID) لمالك الغرفة الجديد:");
    if (newOwnerId) {
        const userSnap = await db.ref(`users/${newOwnerId}`).once('value');
        if (userSnap.exists()) {
            await db.ref(`rooms/${roomId}/ownerId`).set(newOwnerId);
            await db.ref(`rooms/${roomId}/ownerName`).set(userSnap.val().username);
            await db.ref(`users/${newOwnerId}/rank`).set('مالك');
            
            if (window.showNotification) {
                window.showNotification("👑 تم نقل الملكية بنجاح", "success");
            }
        } else {
            alert("❌ المستخدم غير موجود!");
        }
    }
};

console.log("✅ ديوان إعدادات الغرفة - تم التفعيل بنجاح");