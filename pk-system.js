// محرك تحديات الـ PK الملكي - نسخة الـعداد والـنهاية التلقائية - ابن هادي بجدارة

const PK_DURATION = 300000; // مدة التحدي: 5 دقائق (بالملي ثانية)

window.startPKWithUser = function(targetUid, targetName) {
    if(!window.roomId || !window.currentUser) return;
    if(confirm(`هل تـؤكد إعلان الـحرب الـودية (PK) ضـد [ ${targetName} ]؟`)) {
        const startTime = firebase.database.ServerValue.TIMESTAMP;
        db.ref(`rooms/${window.roomId}/pk/current`).set({
            challengerId: window.currentUser.uid,
            challengerName: window.userData.username,
            targetId: targetUid,
            targetName: targetName,
            pointsA: 0,
            pointsB: 0,
            startTime: Date.now(), // نـستخدم الوقت الـحالي لـلحساب الـدقيق لـلعداد
            status: 'active'
        });
    }
};

window.listenForPK = function() {
    if(!window.roomId) return;
    db.ref(`rooms/${window.roomId}/pk/current`).on('value', snap => {
        const pk = snap.val();
        const overlay = document.getElementById('pkOverlay');
        if(!overlay) return;

        if(pk && pk.status === 'active') {
            overlay.style.display = 'flex';
            updatePKUI(pk, overlay);
        } else {
            overlay.style.display = 'none';
            if(window.pkTimerInterval) clearInterval(window.pkTimerInterval);
        }
    });
};

function updatePKUI(pk, overlay) {
    const total = (pk.pointsA + pk.pointsB) || 1;
    const perA = (pk.pointsA / total) * 100;
    const perB = (pk.pointsB / total) * 100;

    // تـحديث الـواجهة بـدون إعـادة تـوليد الـ HTML لـضمان سلاسة الـعداد
    overlay.innerHTML = `
        <div class="pk-arena-container">
            <div class="pk-timer-header">
                <span id="pkTimerDisplay">05:00</span>
                <i class="fas fa-bolt" style="color:gold;"></i>
            </div>
            <div class="pk-fighters">
                <div class="fighter-side side-a">
                    <span class="f-name">${pk.challengerName}</span>
                    <span class="f-pts">${pk.pointsA.toLocaleString()}</span>
                </div>
                <div class="pk-vs">VS</div>
                <div class="fighter-side side-b">
                    <span class="f-pts">${pk.pointsB.toLocaleString()}</span>
                    <span class="f-name">${pk.targetName}</span>
                </div>
            </div>
            <div class="pk-power-bar">
                <div class="bar-fill fill-a" style="width:${perA}%"></div>
                <div class="bar-fill fill-b" style="width:${perB}%"></div>
            </div>
        </div>
        <style>
            .pk-arena-container { background: rgba(0,0,0,0.95); border: 2px solid gold; border-radius: 30px; padding: 15px; width: 100%; box-shadow: 0 0 50px rgba(0,0,0,1); animation: slideDown 0.5s forwards; }
            .pk-timer-header { background: #111; border-radius: 50px; padding: 5px 20px; display: inline-flex; align-items: center; gap: 10px; margin-bottom: 15px; border: 1px solid gold; }
            #pkTimerDisplay { color: #fff; font-family: monospace; font-weight: 900; font-size: 16px; }
            .pk-fighters { display: flex; align-items: center; justify-content: space-between; margin-bottom: 15px; }
            .fighter-side { display: flex; flex-direction: column; width: 40%; }
            .f-name { font-size: 11px; font-weight: 900; color: #fff; opacity: 0.8; }
            .f-pts { font-size: 22px; font-weight: 900; color: gold; text-shadow: 0 0 15px gold; }
            .pk-vs { background: #ff4757; color: #fff; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; border: 2px solid #fff; box-shadow: 0 0 20px #ff4757; }
            .pk-power-bar { height: 14px; background: #111; border-radius: 10px; overflow: hidden; display: flex; border: 1px solid #333; }
            .bar-fill { height: 100%; transition: 1s cubic-bezier(0.19, 1, 0.22, 1); }
            .fill-a { background: linear-gradient(90deg, #1e90ff, #00f3ff); }
            .fill-b { background: linear-gradient(90deg, #ff4757, #ff6b81); }
        </style>
    `;

    startCountdown(pk.startTime);
}

function startCountdown(startTime) {
    if(window.pkTimerInterval) clearInterval(window.pkTimerInterval);
    
    window.pkTimerInterval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const remaining = PK_DURATION - elapsed;

        if (remaining <= 0) {
            clearInterval(window.pkTimerInterval);
            finishPK();
            return;
        }

        const mins = Math.floor(remaining / 60000);
        const secs = Math.floor((remaining % 60000) / 1000);
        const display = document.getElementById('pkTimerDisplay');
        if(display) display.textContent = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
    }, 1000);
}

async function finishPK() {
    const snap = await db.ref(`rooms/${window.roomId}/pk/current`).once('value');
    const pk = snap.val();
    if(!pk || pk.status !== 'active') return;

    let winner = "تـعادل الـعظماء!";
    if(pk.pointsA > pk.pointsB) winner = `🏆 الـمنتصر: ${pk.challengerName}`;
    else if(pk.pointsB > pk.pointsA) winner = `🏆 الـمنتصر: ${pk.targetName}`;

    alert(`انـتهى الـتحدي!\n${winner}`);
    
    // إغلاق الـتحدي فـي قاعدة البيانات بجدارة
    await db.ref(`rooms/${window.roomId}/pk/current`).update({ status: 'finished' });
    // حذف سجل الـتحدي بـعد 5 ثوانـي لـإخفاء الـواجهة
    setTimeout(() => db.ref(`rooms/${window.roomId}/pk/current`).remove(), 5000);
}

window.addPKGiftPoints = function(receiverId, points) {
    db.ref(`rooms/${window.roomId}/pk/current`).once('value', snap => {
        const pk = snap.val();
        if(!pk || pk.status !== 'active') return;
        if(receiverId === pk.challengerId) {
            db.ref(`rooms/${window.roomId}/pk/current/pointsA`).transaction(p => (p || 0) + points);
        } else if(receiverId === pk.targetId) {
            db.ref(`rooms/${window.roomId}/pk/current/pointsB`).transaction(p => (p || 0) + points);
        }
    });
};

setTimeout(window.listenForPK, 3000);
