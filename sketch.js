const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d');
const video = document.getElementById('videoSource');

let faceResults = null;
let stars = [];

// 初始化星星位置與屬性
function initStars() {
    stars = [];
    const starCount = 150; // 星星數量
    for (let i = 0; i < starCount; i++) {
        stars.push({
            x: Math.random(), // 比例座標 (0~1)
            y: Math.random(),
            size: Math.random() * 1.5, // 隨機大小
            opacity: Math.random() * 0.8 + 0.2 // 隨機透明度
        });
    }
}
initStars();

// 1. 初始化 MediaPipe FaceMesh
const faceMesh = new FaceMesh({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
});

faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

faceMesh.onResults((results) => {
    faceResults = results;
});

// 初始化畫布大小
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// 啟動攝影機
async function setupCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 1280, height: 720 }, 
            audio: false 
        });
        video.srcObject = stream;
        video.play();

        // 2. 建立辨識循環：將攝影機影像傳給 FaceMesh
        const processVideo = async () => {
            if (video.readyState >= 2) {
                await faceMesh.send({ image: video });
            }
            requestAnimationFrame(processVideo);
        };
        processVideo();
    } catch (err) {
        console.error("無法取得攝影機權限:", err);
        alert("請允許攝影機存取以執行此程式。");
    }
}

function draw() {
    // 1. 清除畫布並填充背景顏色 #e7c6ff
    ctx.fillStyle = "#e7c6ff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. 設定影像尺寸為全螢幕的 50%
    const imgWidth = canvas.width * 0.5;
    const imgHeight = canvas.height * 0.5;

    // 3. 計算置中座標
    const x = (canvas.width - imgWidth) / 2;
    const y = (canvas.height - imgHeight) / 2;

    // 4. 繪製鏡像影像
    ctx.save(); // 保存目前的繪圖狀態

    // 水平翻轉邏輯：
    // 先移動到影像右側邊界，然後縮放 -1 倍
    ctx.translate(x + imgWidth, y);
    ctx.scale(-1, 1);

    // 檢查 video 是否已準備好資料
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        // 先在影像區域填滿黑色背景
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, imgWidth, imgHeight);

        // 繪製隨機星星
        ctx.fillStyle = "white";
        stars.forEach(star => {
            ctx.globalAlpha = star.opacity;
            ctx.beginPath();
            ctx.arc(star.x * imgWidth, star.y * imgHeight, star.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0; // 恢復透明度設定，以免影響後續繪圖

        // 3. 繪製指定的辨識點連線
        if (faceResults && faceResults.multiFaceLandmarks && faceResults.multiFaceLandmarks.length > 0) {
            const landmarks = faceResults.multiFaceLandmarks[0];

            // 定義臉部最外層輪廓索引 (用於裁切與後續繪製)
            const faceOvalIndices = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

            // --- 開始裁切影像 (只保留臉部) ---
            ctx.save(); // 儲存狀態以進行裁切
            ctx.beginPath();
            faceOvalIndices.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.closePath();
            ctx.clip(); // 建立裁切遮罩

            // 在遮罩內繪製影像
            ctx.drawImage(video, 0, 0, imgWidth, imgHeight);
            ctx.restore(); // 恢復狀態，後續繪圖不受裁切影響
            // --- 裁切結束 ---

            const targetIndices = [409, 270, 269, 267, 0, 37, 39, 40, 185, 61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291];

            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.lineWidth = 15;
            ctx.lineJoin = "round";
            ctx.lineCap = "round";

            targetIndices.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.stroke();

            // 4. 繪製第二組指定的辨識點連線 (粗細為 1)
            const secondaryIndices = [76, 77, 90, 180, 85, 16, 315, 404, 320, 307, 306, 408, 304, 303, 302, 11, 72, 73, 74, 184];
            
            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.lineWidth = 1;
            
            secondaryIndices.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.stroke();

            // 5. 繪製右眼外圈 (包含 247)
            const rightEyeOuter = [247, 30, 29, 27, 28, 56, 190, 243, 112, 26, 22, 23, 24, 110, 25, 226];
            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.lineWidth = 2;
            
            rightEyeOuter.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.closePath(); // 形成閉合的一圈
            ctx.stroke();

            // 6. 繪製右眼內圈 (包含 246)
            const rightEyeInner = [246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7, 33];
            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.lineWidth = 2;
            
            rightEyeInner.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.closePath(); // 形成閉合的一圈
            ctx.stroke();

            // 7. 繪製左眼外圈 (包含 467)
            const leftEyeOuter = [467, 260, 259, 257, 258, 286, 414, 463, 341, 256, 252, 253, 254, 339, 255, 446];
            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.lineWidth = 2;
            
            leftEyeOuter.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.closePath(); // 形成閉合的一圈
            ctx.stroke();

            // 8. 繪製左眼內圈 (包含 466)
            const leftEyeInner = [466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249, 263];
            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.lineWidth = 2;
            
            leftEyeInner.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.closePath(); // 形成閉合的一圈
            ctx.stroke();

            // 9. 繪製臉部最外層輪廓 (Face Oval)
            const faceOval = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
            ctx.beginPath();
            ctx.strokeStyle = "red";
            ctx.lineWidth = 3; // 稍微加粗讓霓虹感更紮實

            // 設定光暈效果 (霓虹燈感)
            ctx.shadowColor = "red";
            ctx.shadowBlur = 20; // 數值越大光暈越散
            
            faceOval.forEach((idx, i) => {
                const point = landmarks[idx];
                const px = point.x * imgWidth;
                const py = point.y * imgHeight;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.closePath(); // 形成閉合的臉部輪廓
            ctx.stroke();

            // 重置陰影屬性，確保不會影響到下一幀或其他物件的繪製
            ctx.shadowBlur = 0;
        }
    }

    ctx.restore(); // 恢復狀態，避免影響下一幀

    requestAnimationFrame(draw);
}

// 啟動
setupCamera().then(() => {
    requestAnimationFrame(draw);
});