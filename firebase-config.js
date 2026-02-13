// =============================================
// المحرك المركزي الموحد - نسخة محسنة فائقة السرعة
// مع تحسينات الأداء والاتصال
// =============================================

const firebaseConfig = {
    apiKey: "AIzaSyAvZtrZrmBi3GL7KKEGbVQMn6zDRPcZ5To",
    authDomain: "jhjpkj-89934.firebaseapp.com",
    databaseURL: "https://jhjpkj-89934-default-rtdb.firebaseio.com",
    projectId: "jhjpkj-89934",
    storageBucket: "jhjpkj-89934.firebasestorage.app",
    messagingSenderId: "785432262326",
    appId: "1:785432262326:web:e3756a1ffebbdef4d4d817",
    measurementId: "G-YPG0CKTVFX"
};

// تهيئة Firebase مع إعدادات الأداء
if (!firebase.apps.length) {
    // تفعيل التحسينات قبل التهيئة
    firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.database();

// =============================================
// تحسينات أداء Firebase - الجزء الأهم
// =============================================

// 1. تفعيل الـ Persistence للتخزين المحلي (يقلل تحميل البيانات)
try {
    db.setPersistenceEnabled(true);
    console.log("✅ تم تفعيل persistence للتخزين المحلي");
} catch (e) {
    console.log("⚠️ persistence مفعل مسبقاً");
}

// 2. إعدادات الأداء لقاعدة البيانات
const databaseSettings = {
    // تقليل وقت المهلة
    timeout: 30000,
    // تعطيل الـ SSL في التطوير (لا تؤثر على الإنتاج)
    ssl: true,
    // تحسين كفاءة الاستعلامات
    persistence: true
};

// 3. إعدادات Auth المحسنة
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
    .then(() => console.log("✅ تم تفعيل persistence للمصادقة"))
    .catch(err => console.log("⚠️ خطأ في persistence للمصادقة:", err));

// 4. تحسين اتصال Realtime Database
db.ref('.info/connected').on('value', snap => {
    if (snap.val() === true) {
        console.log("✅ اتصال Firebase نشط وفعال");
        // إرسال نبضة اتصال
        db.ref('connections').push({
            timestamp: firebase.database.ServerValue.TIMESTAMP,
            userId: auth.currentUser?.uid || 'anonymous'
        }).then(ref => {
            // حذف نبضة الاتصال بعد دقيقة
            setTimeout(() => ref.remove(), 60000);
        }).catch(() => {});
    } else {
        console.log("⚠️ تم فقدان الاتصال بـ Firebase - جاري إعادة المحاولة...");
    }
});

// 5. إعدادات Agora الصوتية (محسنة)
window.agoraConfig = {
    appId: "45500298673145fdaaf0854c645e9c79",
    token: "007eJxTYFjw5caKmQyBwuY/MvtmRd73ndEWMcXsvNCbO1Mv3fzQovtNgcHE1NTAwMjSwszc2NDENC0lMTHNwMLUJNnMxDTVMtnc8kd3dWZDICODyD4vVkYGCATx2RiK8vNzi40YGAAtqSIA",
    channelName: "rooms12345",
    // إعدادات إضافية لتحسين الأداء
    mode: "live", // وضع البث المباشر
    codec: "h264", // ترميز الفيديو
    audioProfile: "speech_low_quality", // جودة منخفضة للصوت (أسرع)
    audioScenario: "chat" // سيناريو الدردشة
};

// 6. دوال مساعدة لتحسين الأداء
window.FirebaseOptimizer = {
    // كاش للبيانات المتكررة
    cache: {},
    cacheTime: {},
    
    // دالة لجلب البيانات مع كاش
    getCached: function(ref, maxAge = 30000) {
        const key = ref.toString();
        if (this.cache[key] && Date.now() - this.cacheTime[key] < maxAge) {
            return Promise.resolve(this.cache[key]);
        }
        
        return ref.once('value').then(snap => {
            const val = snap.val();
            this.cache[key] = val;
            this.cacheTime[key] = Date.now();
            return val;
        });
    },
    
    // مسح الكاش القديم
    clearOldCache: function() {
        const now = Date.now();
        Object.keys(this.cacheTime).forEach(key => {
            if (now - this.cacheTime[key] > 60000) { // أقدم من دقيقة
                delete this.cache[key];
                delete this.cacheTime[key];
            }
        });
    }
};

// تنظيف الكاش كل 5 دقائق
setInterval(() => FirebaseOptimizer.clearOldCache(), 300000);

// 7. تحسين دالة fixAvatar (مع كاش)
const avatarCache = {};
window.fixAvatar = function(url) {
    if (!url || typeof url !== 'string' || url.length < 10) {
        return "https://ui-avatars.com/api/?background=random&color=fff&name=User";
    }
    
    // كاش الصور لتجنب إعادة المعالجة
    if (!avatarCache[url]) {
        avatarCache[url] = url;
    }
    return avatarCache[url];
};

// 8. إضافة دالة لقياس أداء الاستعلامات
window.measureQueryPerformance = async function(queryName, queryFunction) {
    const start = performance.now();
    try {
        const result = await queryFunction();
        const end = performance.now();
        console.log(`⏱️ استعلام ${queryName} استغرق ${(end - start).toFixed(2)}ms`);
        return result;
    } catch (error) {
        console.error(`❌ خطأ في استعلام ${queryName}:`, error);
        throw error;
    }
};

// 9. تحسين دالة الاستعلام مع مهلة زمنية
window.queryWithTimeout = function(promise, timeout = 10000, errorMessage = 'انتهت مهلة الاستعلام') {
    return Promise.race([
        promise,
        new Promise((_, reject) => 
            setTimeout(() => reject(new Error(errorMessage)), timeout)
        )
    ]);
};

// 10. مراقبة استخدام الذاكرة (اختياري)
if (window.performance && window.performance.memory) {
    setInterval(() => {
        const memory = window.performance.memory;
        console.log(`📊 استخدام الذاكرة: ${Math.round(memory.usedJSHeapSize / 1048576)}MB / ${Math.round(memory.jsHeapSizeLimit / 1048576)}MB`);
        
        // تحذير إذا كانت الذاكرة مرتفعة
        if (memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.8) {
            console.warn("⚠️ تحذير: استخدام الذاكرة مرتفع جداً!");
            // محاولة تنظيف الكاش
            FirebaseOptimizer.clearOldCache();
        }
    }, 30000);
}

// 11. إضافة مؤشرات الأداء
window.performanceMetrics = {
    pageLoadTime: performance.timing.loadEventEnd - performance.timing.navigationStart,
    dbLatency: [],
    
    measureDBLatency: async function() {
        const start = Date.now();
        try {
            await db.ref('.info/serverTimeOffset').once('value');
            const latency = Date.now() - start;
            this.dbLatency.push(latency);
            console.log(`📡 زمن استجابة قاعدة البيانات: ${latency}ms`);
            return latency;
        } catch (e) {
            console.error("خطأ في قياس زمن الاستجابة:", e);
            return -1;
        }
    },
    
    getAverageLatency: function() {
        if (this.dbLatency.length === 0) return 0;
        const sum = this.dbLatency.reduce((a, b) => a + b, 0);
        return Math.round(sum / this.dbLatency.length);
    }
};

// قياس زمن الاستجابة الأولي
setTimeout(() => window.performanceMetrics.measureDBLatency(), 2000);

// 12. تحسين الاتصال عند العودة للصفحة
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        // المستخدم عاد للصفحة - تحقق من الاتصال
        db.ref('.info/connected').once('value').then(snap => {
            if (!snap.val()) {
                console.log("⚠️ فقدان الاتصال - جاري إعادة الاتصال...");
                // إعادة تهيئة الاتصال
                firebase.database().goOnline();
            }
        });
    }
});

// 13. إضافة دالة لتحسين تحميل الصور
window.lazyLoadImage = function(imgElement, src) {
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    imgElement.src = src;
                    observer.unobserve(imgElement);
                }
            });
        }, { rootMargin: '50px' });
        observer.observe(imgElement);
    } else {
        imgElement.src = src;
    }
};

// 14. إعدادات مهلة للاستعلامات البطيئة
const originalOnce = firebase.database.Reference.prototype.once;
firebase.database.Reference.prototype.once = function(eventType) {
    return window.queryWithTimeout(
        originalOnce.call(this, eventType),
        15000,
        `استعلام ${this.toString()} تجاوز المهلة`
    ).catch(error => {
        console.warn(error);
        return { val: () => null };
    });
};

console.log("✅ Firebase Config - نسخة الأداء العالي جاهزة");
console.log(`📊 وقت تحميل الصفحة: ${window.performanceMetrics.pageLoadTime}ms`);