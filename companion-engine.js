// محرك الرفيق الملكي العالمي المطور - مملكة ابن هادي بجدارة
(function() {
    function fixRoyalPath(path) {
        return path.split('/').map(segment => encodeURIComponent(segment)).join('/');
    }

    const COMPANION_MAP = {
        'p1': 'رفيق الشخصي/Cat Love Sticker by TutoTOONS - Find & Share on GIPHY.gif',
        'p2': 'رفيق الشخصي/Happy Dog Sticker by TutoTOONS - Find & Share on GIPHY.gif',
        'p3': 'رفيق الشخصي/Play Time Dog Sticker by Little Tikes - Find & Share on GIPHY.gif',
        'p4': 'رفيق الشخصي/Im Here Hello Sticker - Find & Share on GIPHY.gif',
        'p5': 'رفيق الشخصي/White Cat Love Sticker by TutoTOONS - Find & Share on GIPHY.gif',
        'p6': 'رفيق الشخصي/Happy Tom And Jerry Sticker by Cartoon Network Asia - Find & Share on GIPHY.gif',
        'p7': 'رفيق الشخصي/Mimmo Papel Higiênico Folha Dupla e Tripla.gif',
        'p8': 'رفيق الشخصي/تنزيل (10).gif',
        'p9': 'رفيق الشخصي/تنزيل (11).gif',
        'p10': 'رفيق الشخصي/Лисенок - Анимационные картинки - Красивые картинки анимации - Открытки لـلتهنئة.gif',
        'p11': 'رفيق الشخصي/15404186_gif (500×500).gif',
        'p12': 'رفيق الشخصي/تنزيل (13).gif',
        'p13': 'رفيق الشخصي/تنزيل (14).gif'
    };

    function initRoyalCompanion() {
        firebase.auth().onAuthStateChanged(user => {
            if (user) {
                firebase.database().ref(`users/${user.uid}/activeCompanion`).on('value', snap => {
                    const petId = snap.val();
                    let petEl = document.getElementById('globalRoyalPet');
                    
                    if (!petId || !COMPANION_MAP[petId]) {
                        if (petEl) petEl.remove();
                        return;
                    }

                    const imgUrl = fixRoyalPath(COMPANION_MAP[petId]);
                    if (!petEl) {
                        petEl = document.createElement('img');
                        petEl.id = 'globalRoyalPet';
                        petEl.style.cssText = `
                            position: fixed;
                            bottom: 85px;
                            left: 15px;
                            width: 70px;
                            height: 70px;
                            z-index: 1000000;
                            pointer-events: none;
                            filter: drop-shadow(0 0 10px gold);
                            animation: petFloat 3s infinite ease-in-out;
                            border-radius: 12px;
                            image-rendering: auto;
                        `;
                        document.body.appendChild(petEl);
                    }
                    petEl.src = imgUrl;
                });
            }
        });
    }

    if (!document.getElementById('petAnimationStyle')) {
        const style = document.createElement('style');
        style.id = 'petAnimationStyle';
        style.textContent = `@keyframes petFloat { 0%, 100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-12px) rotate(3deg); } }`;
        document.head.appendChild(style);
    }

    const checkFB = setInterval(() => {
        if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
            clearInterval(checkFB);
            initRoyalCompanion();
        }
    }, 1000);
})();
