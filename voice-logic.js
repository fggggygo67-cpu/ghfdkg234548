// محرك Agora الملكي المطور (النسخة النووية) - ابن هادي بجدارة
let agoraClient, localAudioTrack;

// المعطيات السيادية
const AGORA_APP_ID = "45500298673145fdaaf0854c645e9c79";
const STATIC_TOKEN = "007eJxTYFjw5caKmQyBwuY/MvtmRd73ndEWMcXsvNCbO1Mv3fzQovtNgcHE1NTAwMjSwszc2NDENC0lMTHNwMLUJNnMxDTVMtnc8kd3dWZDICODyD4vVkYGCATx2RiK8vNzi40YGAAtqSIA";
const CHANNEL_NAME = "rooms12345";

window.initVoiceEngine = async function() {
    if (!AGORA_APP_ID) return;

    if (!agoraClient) {
        agoraClient = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    }

    // تنشيط الأثير عند أول لمسة لـلمتصفح لـتجاوز القيود بجدارة
    const resumeAudio = async () => {
        if (AgoraRTC.getAudioContext().state !== 'running') {
            await AgoraRTC.getAudioContext().resume();
            console.log("تم استحضار الأثير السمعي...");
        }
    };
    document.body.addEventListener('click', resumeAudio, { once: true });
    document.body.addEventListener('touchstart', resumeAudio, { once: true });

    db.ref(`rooms/${window.roomId}/voiceSeats`).on('value', async snap => {
        const seats = snap.val() || {};
        const mySeat = Object.values(seats).find(s => s && s.uid === window.currentUser?.uid);

        if (mySeat && !mySeat.muted) {
            joinAndPublish();
        } else {
            await unpublishAndLeave();
        }
    });

    agoraClient.on("user-published", async (user, mediaType) => {
        try {
            await agoraClient.subscribe(user, mediaType);
            if (mediaType === "audio") {
                user.audioTrack.play();
                console.log("استقبال صوت رعية جديد...");
                monitorRemoteSpeaking(user);
            }
        } catch (e) { console.error("فشل في الاشتراك بالأثير:", e); }
    });
};

async function joinAndPublish() {
    if (localAudioTrack || agoraClient.connectionState === "CONNECTED" || agoraClient.connectionState === "CONNECTING") return;
    try {
        console.log("محاولة اقتحام الأثير الصوتي...");
        // الانضمام بالهوية (0) لـضمان عمل التوكن المؤقت
        await agoraClient.join(AGORA_APP_ID, CHANNEL_NAME, STATIC_TOKEN, 0);
        localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        await agoraClient.publish(localAudioTrack);
        if(window.showNotification) window.showNotification("صوتك الملكي مسموع الآن! 🔊", "success");
        monitorMySpeaking();
    } catch (e) { 
        console.error("فشل الانضمام:", e);
        if(window.showNotification) window.showNotification("تنبيه: التوكن قد يحتاج تـجديد.", "warning");
    }
}

function monitorMySpeaking() {
    const itv = setInterval(() => {
        if (!localAudioTrack) { clearInterval(itv); return; }
        const level = localAudioTrack.getVolumeLevel();
        updateSpeakingUI(window.currentUser.uid, level > 0.15);
    }, 300);
}

function monitorRemoteSpeaking(user) {
    const itv = setInterval(() => {
        if (!user.audioTrack) { clearInterval(itv); return; }
        const level = user.audioTrack.getVolumeLevel();
        // ملاحظة: الوميض لـلآخرين سـيعتمد عـلى البيانات السحابية لـضمان الدقة
    }, 300);
}

function updateSpeakingUI(uid, isSpeaking) {
    db.ref(`rooms/${window.roomId}/voiceSeats`).once('value', snap => {
        const seats = snap.val() || {};
        Object.entries(seats).forEach(([idx, data]) => {
            if(data.uid === uid && data.isSpeaking !== isSpeaking) {
                db.ref(`rooms/${window.roomId}/voiceSeats/${idx}/isSpeaking`).set(isSpeaking);
            }
        });
    });
}

async function unpublishAndLeave() {
    if (localAudioTrack) {
        localAudioTrack.stop();
        localAudioTrack.close();
        localAudioTrack = null;
    }
    if (agoraClient && agoraClient.connectionState === "CONNECTED") {
        await agoraClient.leave();
        console.log("غادرنا الأثير بسلام.");
    }
}

setTimeout(window.initVoiceEngine, 2500);
