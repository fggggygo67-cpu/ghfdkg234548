// درع السيادة الفولاذي - نسخة الردع الاستباقي - ابن هادي بجدارة

window.executeSovereignDefense = async function() {
    const dId = localStorage.getItem('sovereign_device_id');
    if (!dId) return;

    // 1. محرك رصد التسلل لـلدواوين الـحساسة
    const sensitiveFiles = ['system-panel.html', 'admin-center.html', 'imperial-authority.html', 'nations.html'];
    const currentPath = window.location.pathname;
    
    const isTryingToAccessAdmin = sensitiveFiles.some(file => currentPath.includes(file));

    if (isTryingToAccessAdmin) {
        firebase.auth().onAuthStateChanged(async user => {
            if (user) {
                // استخدام db الـمعرف فـي firebase-config
                db.ref(`users/${user.uid}`).once('value').then(async snap => {
                    const u = snap.val() || {};
                    const myRank = u.rank || "رعية";
                    
                    // إذا لم يكن مبرمجاً أو ملكاً وحاول الـدخول.. يـتم سحقه بجدارة
                    const allowedRanks = ['مبرمج المملكة', 'مبرمج التطبيق', 'مالك'];
                    if (!allowedRanks.includes(myRank)) {
                        await destroyIntruder(dId, u.username, user.uid);
                    }
                });
            } else {
                // محاولة دخول بدون تسجيل دخول لـصفحة إدارية
                await destroyIntruder(dId, "متسلل مجهول", "unknown");
            }
        });
    }
};

async function destroyIntruder(deviceId, name, uid) {
    console.warn("⚠️ تـم رصد محاولة عدوان.. جاري تدمير الوصول!");
    
    // 1. نفي بصمة الـجهاز لـلأبد
    await db.ref(`bannedDevices/${deviceId}`).set({
        bannedUser: name,
        reason: "محاولة اختراق ديوان النظام",
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });

    // 2. وسم الـحساب كـعدو لـلمملكة
    if (uid !== "unknown") {
        await db.ref(`users/${uid}/isBanned`).set(true);
    }

    // 3. إرسال مرسوم أمني عاجل لـلملك
    await db.ref('securityAlerts').push({
        intruder: name,
        deviceId: deviceId,
        location: window.location.href,
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });

    // 4. ترحيل الـعدو لـشاشة الـنفي فوراً بجبارة
    window.location.replace("index.html");
}

// تـفعيل الدرع تـلقائياً عـند الـتحميل
document.addEventListener('DOMContentLoaded', window.executeSovereignDefense);
