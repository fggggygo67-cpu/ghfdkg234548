<script>
// ================================================
// محرك المقاعد الصوتية - نسخة حقيقية مع عرض فوري
// ================================================

// إعدادات Agora
window.AGORA_CONFIG = {
    appId: "3abb1d2430924874aa0f3e18e71d6546",
    channelName: "kkkk",
    token: "007eJxTYIj4J9Z/ImXhw7QCxr5/50+pG5YkvIiTE06aYpJdfOhfgKgCg3FiUpJhipGJsYGlkYmFuUliokGacaqhRaq5YYqZqYmZWVtfZkMgI8NdPT9GRgYIBPFZGLKBgIEBADEoHnI=",
    uid: null,
    client: null,
    localTracks: null,
    initialized: false
};

// تهيئة المقاعد الصوتية
window.initVoiceSeats = function() {
    console.log("🚀 تهيئة المقاعد الصوتية...");
    
    const seatsContainer = document.getElementById('voiceSeatsBar');
    if (!seatsContainer) {
        console.error("❌ voiceSeatsBar غير موجود");
        return;
    }
    
    // إنشاء 6 مقاعد صوتية
    seatsContainer.innerHTML = '';
    for (let i = 1; i <= 6; i++) {
        const seatDiv = document.createElement('div');
        seatDiv.className = 'voice-seat vacant';
        seatDiv.id = `voiceSeat${i}`;
        seatDiv.setAttribute('onclick', `window.handleSeatClick(${i})`);
        seatDiv.innerHTML = `
            <div class="seat-number">${i}</div>
            <img src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png" class="seat-avatar" id="seatAvatar${i}" alt="مقعد شاغر">
            <div class="seat-name" id="seatName${i}">مقعد ${i}</div>
            <div class="seat-status muted" id="seatStatus${i}"><i class="fas fa-volume-mute"></i></div>
            <div class="seat-controls">
                <button class="seat-btn join-btn" onclick="event.stopPropagation(); window.joinVoiceSeat(${i})"><i class="fas fa-microphone"></i></button>
                <button class="seat-btn leave-btn" onclick="event.stopPropagation(); window.leaveVoiceSeat(${i})" style="display:none;"><i class="fas fa-sign-out-alt"></i></button>
                <button class="seat-btn mute-btn" onclick="event.stopPropagation(); window.toggleMuteSeat(${i})"><i class="fas fa-volume-mute"></i></button>
            </div>
        `;
        seatsContainer.appendChild(seatDiv);
    }
    console.log("✅ تم إنشاء 6 مقاعد صوتية");
    
    // الاستماع لتغييرات Firebase
    if (window.roomId && window.db) {
        db.ref(`rooms/${window.roomId}/voiceSeats`).on('value', function(snap) {
            window.updateVoiceSeatsFromFirebase(snap.val() || {});
        });
    }
};

// تحديث المقاعد من Firebase
window.updateVoiceSeatsFromFirebase = function(seats) {
    for (let i = 1; i <= 6; i++) {
        const seat = document.getElementById(`voiceSeat${i}`);
        if (!seat) continue;
        
        const data = seats[i];
        
        if (data && data.uid) {
            // مقعد مشغول
            seat.classList.remove('vacant');
            seat.classList.add('occupied');
            
            const avatar = document.getElementById(`seatAvatar${i}`);
            const name = document.getElementById(`seatName${i}`);
            const status = document.getElementById(`seatStatus${i}`);
            const joinBtn = seat.querySelector('.join-btn');
            const leaveBtn = seat.querySelector('.leave-btn');
            
            // عرض صورة واسم المستخدم
            if (data.avatar) {
                avatar.src = window.fixAvatar(data.avatar);
            } else {
                avatar.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
            }
            
            name.textContent = data.username || 'مستخدم';
            name.style.background = 'rgba(0, 100, 0, 0.7)';
            
            // حالة الكتم
            if (data.muted) {
                seat.classList.add('muted-active');
                status.classList.add('muted');
                status.innerHTML = '<i class="fas fa-volume-mute"></i>';
            } else {
                seat.classList.remove('muted-active');
                status.classList.remove('muted');
                status.innerHTML = '<i class="fas fa-volume-up"></i>';
            }
            
            // حالة التحدث
            if (data.isSpeaking) {
                seat.classList.add('is-speaking');
            } else {
                seat.classList.remove('is-speaking');
            }
            
            // التحقق إذا كان المستخدم الحالي
            if (window.currentUser && data.uid === window.currentUser.uid) {
                joinBtn.style.display = 'none';
                leaveBtn.style.display = 'flex';
                window.currentMySeat = i;
                
                const mainBtn = document.getElementById('mainSeatControl');
                if (mainBtn) {
                    mainBtn.classList.add('on-seat');
                    mainBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i>';
                }
            } else {
                joinBtn.style.display = 'flex';
                leaveBtn.style.display = 'none';
            }
        } else {
            // مقعد شاغر
            seat.classList.add('vacant');
            seat.classList.remove('occupied', 'is-speaking', 'muted-active');
            
            const avatar = document.getElementById(`seatAvatar${i}`);
            const name = document.getElementById(`seatName${i}`);
            const status = document.getElementById(`seatStatus${i}`);
            
            avatar.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
            name.textContent = `مقعد ${i}`;
            name.style.background = 'rgba(0, 0, 0, 0.7)';
            
            status.classList.add('muted');
            status.innerHTML = '<i class="fas fa-volume-mute"></i>';
            
            const joinBtn = seat.querySelector('.join-btn');
            const leaveBtn = seat.querySelector('.leave-btn');
            joinBtn.style.display = 'flex';
            leaveBtn.style.display = 'none';
        }
    }
};

// الانضمام إلى مقعد صوتي - عرض فوري بدون انتظار Firebase
window.joinVoiceSeat = function(seatNumber) {
    if (!window.currentUser || !window.userData) {
        alert('❌ يجب تسجيل الدخول أولاً');
        return;
    }
    
    if (!window.roomId) {
        alert('❌ لا توجد غرفة نشطة');
        return;
    }
    
    console.log(`🎤 محاولة الانضمام إلى المقعد ${seatNumber}`);
    
    // عرض فوري للمستخدم في المقعد
    const seat = document.getElementById(`voiceSeat${seatNumber}`);
    const avatar = document.getElementById(`seatAvatar${seatNumber}`);
    const name = document.getElementById(`seatName${seatNumber}`);
    const status = document.getElementById(`seatStatus${seatNumber}`);
    const joinBtn = seat.querySelector('.join-btn');
    const leaveBtn = seat.querySelector('.leave-btn');
    
    // تحديث الواجهة فوراً
    seat.classList.remove('vacant');
    seat.classList.add('occupied');
    
    // عرض صورة المستخدم
    if (window.userData.avatar) {
        avatar.src = window.fixAvatar(window.userData.avatar);
    } else {
        avatar.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
    }
    
    // عرض اسم المستخدم
    name.textContent = window.userData.username || 'مستخدم';
    name.style.background = 'rgba(0, 100, 0, 0.7)';
    
    // تحديث حالة الصوت
    status.classList.remove('muted');
    status.innerHTML = '<i class="fas fa-volume-up"></i>';
    
    // إظهار/إخفاء الأزرار
    joinBtn.style.display = 'none';
    leaveBtn.style.display = 'flex';
    
    // تحديث المتغيرات
    window.currentMySeat = seatNumber;
    
    // تحديث زر التحكم الرئيسي
    const mainBtn = document.getElementById('mainSeatControl');
    if (mainBtn) {
        mainBtn.classList.add('on-seat');
        mainBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i>';
    }
    
    // حفظ في Firebase (خلف الكواليس)
    const seatRef = db.ref(`rooms/${window.roomId}/voiceSeats/${seatNumber}`);
    seatRef.once('value').then((snap) => {
        if (!snap.val()) {
            seatRef.set({
                uid: window.currentUser.uid,
                username: window.userData.username,
                avatar: window.userData.avatar || '',
                muted: false,
                isSpeaking: false,
                timestamp: firebase.database.ServerValue.TIMESTAMP
            }).then(() => {
                console.log(`✅ تم حفظ المقعد ${seatNumber} في Firebase`);
                // تهيئة Agora
                if (!window.AGORA_CONFIG.initialized) {
                    window.initAgora();
                }
            });
        }
    });
};

// مغادرة المقعد الصوتي - إزالة فورية
window.leaveVoiceSeat = function(seatNumber) {
    if (!window.currentUser || !window.roomId) return;
    
    console.log(`🚪 مغادرة المقعد ${seatNumber}`);
    
    // إزالة من الواجهة فوراً
    const seat = document.getElementById(`voiceSeat${seatNumber}`);
    const avatar = document.getElementById(`seatAvatar${seatNumber}`);
    const name = document.getElementById(`seatName${seatNumber}`);
    const status = document.getElementById(`seatStatus${seatNumber}`);
    const joinBtn = seat.querySelector('.join-btn');
    const leaveBtn = seat.querySelector('.leave-btn');
    
    // إعادة تعيين المقعد
    seat.classList.add('vacant');
    seat.classList.remove('occupied', 'is-speaking', 'muted-active');
    
    avatar.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
    name.textContent = `مقعد ${seatNumber}`;
    name.style.background = 'rgba(0, 0, 0, 0.7)';
    
    status.classList.add('muted');
    status.innerHTML = '<i class="fas fa-volume-mute"></i>';
    
    joinBtn.style.display = 'flex';
    leaveBtn.style.display = 'none';
    
    // تحديث المتغيرات
    window.currentMySeat = null;
    
    // تحديث زر التحكم الرئيسي
    const mainBtn = document.getElementById('mainSeatControl');
    if (mainBtn) {
        mainBtn.classList.remove('on-seat');
        mainBtn.innerHTML = '<i class="fas fa-chair"></i>';
    }
    
    // حذف من Firebase (خلف الكواليس)
    const seatRef = db.ref(`rooms/${window.roomId}/voiceSeats/${seatNumber}`);
    seatRef.once('value').then((snap) => {
        const data = snap.val();
        if (data && data.uid === window.currentUser.uid) {
            seatRef.remove().then(() => {
                console.log(`✅ تم حذف المقعد ${seatNumber} من Firebase`);
            });
        }
    });
};

// تبديل كتم الصوت
window.toggleMuteSeat = function(seatNumber) {
    if (!window.currentUser || !window.roomId) return;
    
    const status = document.getElementById(`seatStatus${seatNumber}`);
    const seat = document.getElementById(`voiceSeat${seatNumber}`);
    
    // تحديث الواجهة فوراً
    if (status.classList.contains('muted')) {
        status.classList.remove('muted');
        status.innerHTML = '<i class="fas fa-volume-up"></i>';
        seat.classList.remove('muted-active');
    } else {
        status.classList.add('muted');
        status.innerHTML = '<i class="fas fa-volume-mute"></i>';
        seat.classList.add('muted-active');
    }
    
    // تحديث Firebase
    const seatRef = db.ref(`rooms/${window.roomId}/voiceSeats/${seatNumber}`);
    seatRef.once('value').then((snap) => {
        const data = snap.val();
        if (data && data.uid === window.currentUser.uid) {
            seatRef.update({
                muted: !data.muted
            }).then(() => {
                console.log(`✅ تم تحديث حالة الكتم للمقعد ${seatNumber}`);
            });
        }
    });
};

// التبديل التلقائي للمقعد
window.toggleAutoSeat = function() {
    if (!window.currentUser) {
        alert('❌ يجب تسجيل الدخول أولاً');
        return;
    }
    
    if (!window.roomId) {
        alert('❌ لا توجد غرفة نشطة');
        return;
    }
    
    if (window.currentMySeat) {
        window.leaveVoiceSeat(window.currentMySeat);
    } else {
        // البحث عن مقعد شاغر
        let foundSeat = null;
        for (let i = 1; i <= 6; i++) {
            const seat = document.getElementById(`voiceSeat${i}`);
            if (seat && seat.classList.contains('vacant')) {
                foundSeat = i;
                break;
            }
        }
        
        if (foundSeat) {
            window.joinVoiceSeat(foundSeat);
        } else {
            alert('❌ جميع المقاعد مشغولة');
        }
    }
};

// التعامل مع النقر على المقعد
window.handleSeatClick = function(index) {
    if (!window.currentUser) {
        alert('❌ يجب تسجيل الدخول أولاً');
        return;
    }
    
    if (!window.roomId) {
        alert('❌ لا توجد غرفة نشطة');
        return;
    }
    
    const seat = document.getElementById(`voiceSeat${index}`);
    
    if (seat.classList.contains('occupied')) {
        // التحقق إذا كان المستخدم الحالي
        const leaveBtn = seat.querySelector('.leave-btn');
        if (leaveBtn.style.display === 'flex') {
            window.toggleMuteSeat(index);
        }
    } else {
        window.joinVoiceSeat(index);
    }
};

// تهيئة Agora
window.initAgora = async function() {
    if (!window.currentUser || window.AGORA_CONFIG.initialized) return;
    
    try {
        console.log('🎥 تهيئة Agora...');
        
        window.AGORA_CONFIG.client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
        
        window.AGORA_CONFIG.client.on('user-published', async (user, mediaType) => {
            await window.AGORA_CONFIG.client.subscribe(user, mediaType);
            if (mediaType === 'audio') {
                user.audioTrack.play();
            }
        });
        
        window.AGORA_CONFIG.uid = await window.AGORA_CONFIG.client.join(
            window.AGORA_CONFIG.appId,
            window.AGORA_CONFIG.channelName,
            window.AGORA_CONFIG.token,
            null
        );
        
        window.AGORA_CONFIG.localTracks = await AgoraRTC.createMicrophoneAudioTrack();
        await window.AGORA_CONFIG.client.publish(window.AGORA_CONFIG.localTracks);
        
        window.AGORA_CONFIG.initialized = true;
        console.log('✅ Agora جاهز');
        
        // تحديث حالة التحدث
        setInterval(() => {
            if (window.currentMySeat && window.AGORA_CONFIG.localTracks) {
                const volume = window.AGORA_CONFIG.localTracks.getVolumeLevel();
                const isSpeaking = volume > 0.01;
                
                db.ref(`rooms/${window.roomId}/voiceSeats/${window.currentMySeat}`).update({
                    isSpeaking: isSpeaking
                });
                
                // تحديث الواجهة
                const seat = document.getElementById(`voiceSeat${window.currentMySeat}`);
                if (isSpeaking) {
                    seat.classList.add('is-speaking');
                } else {
                    seat.classList.remove('is-speaking');
                }
            }
        }, 500);
        
    } catch (error) {
        console.error('❌ خطأ في Agora:', error);
    }
};

// ================================================
// تهيئة الصفحة
// ================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log("🚀 بدء تشغيل النظام...");
    window.initVoiceSeats();
});
</script>