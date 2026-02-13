// محرك التأثيرات الملكية - نسخة المزامنة العالمية والاستقرار الفني

const DECORATION_PRICE = 2000; 

// 1. تفعيل زخرفة الاسم (شراء وتطبيق)
window.changeNameBg = function(bgClass) {
    if (!window.currentUser || !window.userData) return;

    if (!bgClass || bgClass === "") {
        db.ref(`users/${window.currentUser.uid}/nameBg`).set("").then(() => {
            window.showNotification("تمت إزالة الزخرفة", "info");
            if(document.getElementById('nameBgModal')) document.getElementById('nameBgModal').style.display = 'none';
        });
        return;
    }

    const currentPts = parseInt(window.userData.points) || 0;
    if (currentPts < DECORATION_PRICE) {
        window.showNotification(`تحتاج إلى ${DECORATION_PRICE} نقطة!`, "error");
        return;
    }

    if (confirm(`هل تود تفعيل هذه الزخرفة مقابل ${DECORATION_PRICE} نقطة؟`)) {
        db.ref(`users/${window.currentUser.uid}`).update({
            points: currentPts - DECORATION_PRICE,
            nameBg: bgClass
        }).then(() => {
            window.showNotification("تم تفعيل الزخرفة الملكية ✨", "success");
            if(document.getElementById('nameBgModal')) document.getElementById('nameBgModal').style.display = 'none';
        });
    }
};

// 2. تفعيل تغيير الخلفية (مع المزامنة لجميع المستخدمين في الغرفة)
window.changeBackground = function(bgClass) {
    if (!window.roomId) return;

    // حفظ الخلفية في قاعدة البيانات لتظهر للجميع
    db.ref(`rooms/${window.roomId}/currentBg`).set(bgClass).then(() => {
        window.showNotification("تم تحديث مظهر المملكة للجميع 🎨", "success");
        if(document.getElementById('bgModal')) document.getElementById('bgModal').style.display = 'none';
    });
};

// الاستماع لتغييرات الخلفية وتطبيقها لحظياً لجميع المستخدمين
window.listenForBackgroundChanges = function() {
    if (!window.roomId) return;
    db.ref(`rooms/${window.roomId}/currentBg`).on('value', snap => {
        const bgClass = snap.val() || 'bg-default';
        const body = document.body;
        if (body) {
            // إزالة فئات الخلفيات السابقة
            const classesToRemove = Array.from(body.classList).filter(c => c.startsWith('bg-local'));
            body.classList.remove(...classesToRemove, 'bg-default');
            
            // تطبيق الخلفية الجديدة للجميع
            body.classList.add(bgClass);
        }
    });
};

// بدء الاستماع فور تحميل الصفحة
setTimeout(window.listenForBackgroundChanges, 1000);
