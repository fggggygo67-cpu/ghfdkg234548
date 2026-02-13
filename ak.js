// ======= كود جافا سكريبت لأيقونة الشبكة والشعارات مع Firebase =======

// ======= أيقونة الشبكة =======

let gridTimeout;

// تبديل عرض الشبكة
function toggleGrid() {
    const gridContainer = document.getElementById('gridItemsContainer');
    
    // إلغاء أي timeout سابق
    if (gridTimeout) {
        clearTimeout(gridTimeout);
    }
    
    if (gridContainer.style.display === 'none' || gridContainer.style.display === '') {
        gridContainer.style.display = 'grid';
        gridContainer.style.animation = 'slideUp 0.3s ease-out';
        
        // تحقق من صلاحيات المستخدم للرسالة المميزة
        checkImportantMessagePermission();
    } else {
        closeGrid();
    }
}

// إغلاق الشبكة
function closeGrid() {
    const gridContainer = document.getElementById('gridItemsContainer');
    if (!gridContainer) return;
    
    gridContainer.style.animation = 'slideDown 0.3s ease-out';
    gridTimeout = setTimeout(() => {
        gridContainer.style.display = 'none';
    }, 280);
}

// ======= وظائف الشبكة =======

// فتح المتجر من الشبكة
function openStoreModal() {
    closeGrid();
    
    // التحقق من وجود المستخدم
    const user = firebase.auth().currentUser;
    if (!user) {
        showNotification('يجب تسجيل الدخول أولاً', 'error');
        return;
    }
    
    const storeModal = document.getElementById('storeModal');
    storeModal.style.display = 'flex';
    storeModal.style.animation = 'fadeIn 0.3s ease-out';
    
    // جلب عناصر المتجر من Firebase
    loadStoreItemsFromFirebase();
}

// فتح صندوق الهدايا من الشبكة
function openGiftBox() {
    closeGrid();
    
    const user = firebase.auth().currentUser;
    if (!user) {
        showNotification('يجب تسجيل الدخول أولاً', 'error');
        return;
    }
    
    const giftModal = document.getElementById('giftModal');
    giftModal.style.display = 'flex';
    giftModal.style.animation = 'fadeIn 0.3s ease-out';
    
    // جلب هدايا المستخدم من Firebase
    loadUserGiftsFromFirebase(user.uid);
}

// إرسال رسالة مميزة من الشبكة
function sendImportantMessage() {
    closeGrid();
    
    const user = firebase.auth().currentUser;
    if (!user) {
        showNotification('يجب تسجيل الدخول أولاً', 'error');
        return;
    }
    
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (!message) {
        showNotification('الرجاء إدخال رسالة أولاً', 'warning');
        return;
    }
    
    // التحقق من نقاط المستخدم من Firebase
    checkUserPointsForImportantMessage(user.uid, message);
}

// ======= وظائف Firebase للمتجر =======

// جلب عناصر المتجر من Firebase
function loadStoreItemsFromFirebase() {
    const storeItems = document.getElementById('storeItems');
    storeItems.innerHTML = '<div class="loading">جاري تحميل المنتجات...</div>';
    
    const db = firebase.database();
    db.ref('store/items').once('value')
        .then((snapshot) => {
            storeItems.innerHTML = '';
            
            if (!snapshot.exists()) {
                storeItems.innerHTML = '<div class="no-items">لا توجد منتجات متاحة حالياً</div>';
                return;
            }
            
            const items = snapshot.val();
            const categories = ['frames', 'badges', 'colors', 'titles'];
            
            categories.forEach(category => {
                if (items[category]) {
                    Object.entries(items[category]).forEach(([id, item]) => {
                        const itemElement = document.createElement('div');
                        itemElement.className = 'store-item';
                        itemElement.innerHTML = `
                            <div class="store-item-icon">
                                <i class="${item.icon || 'fas fa-shopping-bag'}"></i>
                            </div>
                            <div class="store-item-info">
                                <div class="store-item-name">${item.name}</div>
                                <div class="store-item-price">
                                    <i class="fas fa-coins"></i> ${item.price} نقطة
                                </div>
                            </div>
                            <button class="buy-btn" onclick="buyItem('${category}', '${id}')">
                                شراء
                            </button>
                        `;
                        storeItems.appendChild(itemElement);
                    });
                }
            });
        })
        .catch((error) => {
            console.error('Error loading store items:', error);
            storeItems.innerHTML = '<div class="error">خطأ في تحميل المنتجات</div>';
        });
}

// شراء عنصر من المتجر
function buyItem(category, itemId) {
    const user = firebase.auth().currentUser;
    if (!user) return;
    
    const db = firebase.database();
    const userRef = db.ref(`users/${user.uid}`);
    const storeRef = db.ref(`store/items/${category}/${itemId}`);
    
    // الحصول على معلومات العنصر والنقاط
    Promise.all([
        storeRef.once('value'),
        userRef.child('points').once('value')
    ]).then(([itemSnapshot, pointsSnapshot]) => {
        const item = itemSnapshot.val();
        const userPoints = pointsSnapshot.val() || 0;
        
        if (userPoints < item.price) {
            showNotification('نقاطك غير كافية', 'error');
            return;
        }
        
        // تحديث نقاط المستخدم
        const newPoints = userPoints - item.price;
        userRef.update({
            points: newPoints,
            [`purchasedItems/${category}/${itemId}`]: {
                ...item,
                purchaseDate: firebase.database.ServerValue.TIMESTAMP
            }
        }).then(() => {
            // تحديث واجهة المستخدم
            const pointsBadge = document.getElementById('userPointsBadge');
            if (pointsBadge) pointsBadge.textContent = newPoints;
            
            showNotification(`تم شراء ${item.name} بنجاح`, 'success');
            
            // إضافة العنصر إلى صندوق الهدايا
            addItemToGiftBox(user.uid, item, category);
        });
    }).catch(error => {
        console.error('Error buying item:', error);
        showNotification('خطأ في عملية الشراء', 'error');
    });
}

// ======= وظائف Firebase لصندوق الهدايا =======

// جلب هدايا المستخدم من Firebase
function loadUserGiftsFromFirebase(userId) {
    const giftItems = document.getElementById('giftItems');
    giftItems.innerHTML = '<div class="loading">جاري تحميل الهدايا...</div>';
    
    const db = firebase.database();
    db.ref(`users/${userId}/gifts`).once('value')
        .then((snapshot) => {
            giftItems.innerHTML = '';
            
            if (!snapshot.exists()) {
                giftItems.innerHTML = '<div class="no-gifts">لا توجد هدايا لديك</div>';
                return;
            }
            
            const gifts = snapshot.val();
            Object.entries(gifts).forEach(([giftId, gift]) => {
                const giftElement = document.createElement('div');
                giftElement.className = 'gift-item';
                giftElement.innerHTML = `
                    <div class="gift-icon">
                        <i class="${gift.icon || 'fas fa-gift'}"></i>
                    </div>
                    <div class="gift-info">
                        <div class="gift-name">${gift.name}</div>
                        <div class="gift-date">
                            ${formatDate(gift.receivedDate)}
                        </div>
                        <div class="gift-sender">
                            ${gift.senderName ? `من: ${gift.senderName}` : ''}
                        </div>
                    </div>
                    <button class="use-gift-btn" onclick="useGift('${giftId}')">
                        استخدام
                    </button>
                `;
                giftItems.appendChild(giftElement);
            });
        })
        .catch((error) => {
            console.error('Error loading gifts:', error);
            giftItems.innerHTML = '<div class="error">خطأ في تحميل الهدايا</div>';
        });
}

// استخدام هدية
function useGift(giftId) {
    const user = firebase.auth().currentUser;
    if (!user) return;
    
    const db = firebase.database();
    const giftRef = db.ref(`users/${user.uid}/gifts/${giftId}`);
    
    giftRef.once('value').then(snapshot => {
        if (!snapshot.exists()) return;
        
        const gift = snapshot.val();
        
        // تطبيق تأثير الهدية
        applyGiftEffect(gift);
        
        // حذف الهدية بعد استخدامها
        giftRef.remove().then(() => {
            showNotification('تم استخدام الهدية بنجاح', 'success');
            loadUserGiftsFromFirebase(user.uid);
        });
    });
}

// إضافة عنصر إلى صندوق الهدايا
function addItemToGiftBox(userId, item, category) {
    const db = firebase.database();
    const giftRef = db.ref(`users/${userId}/gifts`).push();
    
    giftRef.set({
        ...item,
        category: category,
        receivedDate: firebase.database.ServerValue.TIMESTAMP,
        isUsed: false
    });
}

// ======= وظائف Firebase للرسالة المميزة =======

// التحقق من نقاط المستخدم للرسالة المميزة
function checkUserPointsForImportantMessage(userId, message) {
    const db = firebase.database();
    const userRef = db.ref(`users/${userId}`);
    
    userRef.child('points').once('value')
        .then((snapshot) => {
            const userPoints = snapshot.val() || 0;
            const requiredPoints = 50; // 50 نقطة للرسالة المميزة
            
            if (userPoints < requiredPoints) {
                showNotification(`تحتاج إلى ${requiredPoints} نقطة لإرسال رسالة مميزة`, 'error');
                return;
            }
            
            // خصم النقاط وإرسال الرسالة
            const newPoints = userPoints - requiredPoints;
            userRef.update({
                points: newPoints
            }).then(() => {
                // تحديث واجهة المستخدم
                const pointsBadge = document.getElementById('userPointsBadge');
                if (pointsBadge) pointsBadge.textContent = newPoints;
                
                // إرسال الرسالة المميزة
                sendImportantMessageToFirebase(userId, message);
            });
        })
        .catch((error) => {
            console.error('Error checking user points:', error);
            showNotification('خطأ في التحقق من النقاط', 'error');
        });
}

// إرسال الرسالة المميزة إلى Firebase
function sendImportantMessageToFirebase(userId, message) {
    const db = firebase.database();
    const messagesRef = db.ref('room/messages').push();
    const userRef = db.ref(`users/${userId}`);
    
    // الحصول على معلومات المستخدم
    userRef.once('value')
        .then((snapshot) => {
            const userData = snapshot.val();
            
            // إرسال الرسالة
            messagesRef.set({
                userId: userId,
                userName: userData.username || userData.email,
                userAvatar: userData.avatar || '',
                message: message,
                isImportant: true,
                timestamp: firebase.database.ServerValue.TIMESTAMP,
                pointsCost: 50,
                roomId: 'main-room' // أو معرف الغرفة الحالية
            }).then(() => {
                showNotification('تم إرسال الرسالة المميزة بنجاح', 'success');
                const messageInput = document.getElementById('messageInput');
                if (messageInput) messageInput.value = '';
                
                // تحديث إحصائيات الرسائل المميزة
                updateImportantMessageStats(userId);
            });
        })
        .catch((error) => {
            console.error('Error sending important message:', error);
            showNotification('خطأ في إرسال الرسالة', 'error');
        });
}

// تحديث إحصائيات الرسائل المميزة
function updateImportantMessageStats(userId) {
    const db = firebase.database();
    const statsRef = db.ref(`users/${userId}/stats`);
    
    statsRef.transaction((currentStats) => {
        if (!currentStats) {
            currentStats = { importantMessages: 0, totalPointsSpent: 0 };
        }
        
        currentStats.importantMessages = (currentStats.importantMessages || 0) + 1;
        currentStats.totalPointsSpent = (currentStats.totalPointsSpent || 0) + 50;
        
        return currentStats;
    });
}

// ======= وظائف Firebase للشعارات =======

// فتح نافذة الشعارات
function openBadgesModal() {
    const user = firebase.auth().currentUser;
    if (!user) {
        showNotification('يجب تسجيل الدخول أولاً', 'error');
        return;
    }
    
    const badgesModal = document.getElementById('badgesModal');
    badgesModal.style.display = 'flex';
    badgesModal.style.animation = 'fadeIn 0.3s ease-out';
    
    // جلب شعارات المستخدم من Firebase
    loadUserBadgesFromFirebase(user.uid);
}

// جلب شعارات المستخدم من Firebase
function loadUserBadgesFromFirebase(userId) {
    const badgesList = document.getElementById('badgesList');
    badgesList.innerHTML = '<div class="loading">جاري تحميل الشعارات...</div>';
    
    const db = firebase.database();
    
    // جلب شعارات المستخدم والشعارات المتاحة
    Promise.all([
        db.ref(`users/${userId}/badges`).once('value'),
        db.ref('badges/all').once('value')
    ]).then(([userBadgesSnapshot, allBadgesSnapshot]) => {
        badgesList.innerHTML = '';
        
        const userBadges = userBadgesSnapshot.val() || {};
        const allBadges = allBadgesSnapshot.val() || {};
        
        // عرض جميع الشعارات مع حالة المستخدم
        Object.entries(allBadges).forEach(([badgeId, badge]) => {
            const hasBadge = userBadges[badgeId];
            const earnedDate = hasBadge ? userBadges[badgeId].earnedDate : null;
            
            const badgeElement = document.createElement('div');
            badgeElement.className = `badge-item ${hasBadge ? 'earned' : 'locked'}`;
            badgeElement.innerHTML = `
                <div class="badge-icon" style="color: ${badge.color || '#FFD700'}">
                    <i class="${badge.icon || 'fas fa-award'}"></i>
                </div>
                <div class="badge-info">
                    <div class="badge-name">${badge.name}</div>
                    <div class="badge-description">${badge.description}</div>
                    <div class="badge-status">
                        ${hasBadge ? 
                            `<span class="badge-earned">
                                <i class="fas fa-check-circle"></i> 
                                تم الحصول عليه: ${formatDate(earnedDate)}
                            </span>` :
                            `<span class="badge-locked">
                                <i class="fas fa-lock"></i> 
                                مطلوب: ${badge.requirement || 'إكمال متطلبات خاصة'}
                            </span>`
                        }
                    </div>
                </div>
            `;
            
            badgesList.appendChild(badgeElement);
        });
        
        if (Object.keys(allBadges).length === 0) {
            badgesList.innerHTML = '<div class="no-badges">لا توجد شعارات متاحة</div>';
        }
    }).catch((error) => {
        console.error('Error loading badges:', error);
        badgesList.innerHTML = '<div class="error">خطأ في تحميل الشعارات</div>';
    });
}

// التحقق من صلاحيات الرسالة المميزة
function checkImportantMessagePermission() {
    const user = firebase.auth().currentUser;
    if (!user) return;
    
    const db = firebase.database();
    const userRef = db.ref(`users/${user.uid}/permissions`);
    
    userRef.once('value')
        .then((snapshot) => {
            const permissions = snapshot.val() || {};
            const canSendImportant = permissions.canSendImportant || false;
            
            // تحديث واجهة الزر حسب الصلاحية
            const messageBtn = document.querySelector('.grid-item:nth-child(3)');
            if (messageBtn) {
                if (!canSendImportant) {
                    messageBtn.style.opacity = '0.5';
                    messageBtn.style.cursor = 'not-allowed';
                    messageBtn.onclick = null;
                    messageBtn.onclick = function() {
                        showNotification('ليس لديك صلاحية إرسال رسائل مميزة', 'error');
                    };
                } else {
                    messageBtn.style.opacity = '1';
                    messageBtn.style.cursor = 'pointer';
                    messageBtn.onclick = sendImportantMessage;
                }
            }
        })
        .catch((error) => {
            console.error('Error checking permissions:', error);
        });
}

// ======= وظائف مساعدة =======

// تنسيق التاريخ
function formatDate(timestamp) {
    if (!timestamp) return 'غير معروف';
    
    const date = new Date(timestamp);
    return date.toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// تطبيق تأثير الهدية
function applyGiftEffect(gift) {
    // تطبيق التأثير حسب نوع الهدية
    switch(gift.type) {
        case 'points':
            addPointsToUser(gift.value);
            break;
        case 'badge':
            awardBadgeToUser(gift.badgeId);
            break;
        case 'effect':
            applyVisualEffect(gift.effect);
            break;
        default:
            showNotification('تم تفعيل الهدية بنجاح', 'success');
    }
}

// إضافة نقاط للمستخدم
function addPointsToUser(points) {
    const user = firebase.auth().currentUser;
    if (!user) return;
    
    const db = firebase.database();
    const userRef = db.ref(`users/${user.uid}/points`);
    
    userRef.transaction((currentPoints) => {
        return (currentPoints || 0) + points;
    }).then(() => {
        showNotification(`تم إضافة ${points} نقطة لك`, 'success');
    });
}

// منح شعار للمستخدم
function awardBadgeToUser(badgeId) {
    const user = firebase.auth().currentUser;
    if (!user) return;
    
    const db = firebase.database();
    const userBadgeRef = db.ref(`users/${user.uid}/badges/${badgeId}`);
    const badgeRef = db.ref(`badges/all/${badgeId}`);
    
    badgeRef.once('value').then(snapshot => {
        if (!snapshot.exists()) return;
        
        const badgeData = snapshot.val();
        userBadgeRef.set({
            ...badgeData,
            earnedDate: firebase.database.ServerValue.TIMESTAMP
        }).then(() => {
            showNotification(`تهانينا! لقد حصلت على شعار: ${badgeData.name}`, 'success');
        });
    });
}

// تطبيق تأثير بصري
function applyVisualEffect(effectType) {
    const container = document.body;
    const effectElement = document.createElement('div');
    effectElement.className = `visual-effect effect-${effectType}`;
    
    container.appendChild(effectElement);
    
    // إزالة التأثير بعد انتهاء الأنميشن
    setTimeout(() => {
        effectElement.style.opacity = '0';
        setTimeout(() => effectElement.remove(), 1000);
    }, 3000);
}

// إغلاق النوافذ عند النقر خارجها
window.addEventListener('click', (event) => {
    const modals = ['storeModal', 'giftModal', 'badgesModal'];
    modals.forEach(id => {
        const modal = document.getElementById(id);
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
});