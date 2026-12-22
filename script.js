// got the end part of some website so just copy pasted--- also i have understood the code but while writting i faced some issue so i add this code but still didnt work then i changed some lines in it and it works//

const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const modeSelect = document.getElementById("mode");
const fftSelect = document.getElementById("fftSize");
const smoothingSlider = document.getElementById("smoothing");
const smoothingVal = document.getElementById("smoothingVal");
const hueSlider = document.getElementById("hueShift");
const statusEl = document.getElementById("status");

let audioCtx;
let analyzer;
let freqData;
let timeData;
let animationId;

const particles = Array.from({ length: 65 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 1.6,
    vy: (Math.random() - 0.5) * 1.6,
    baseRadius: Math.random() * 2.5 + 1.2,
    hueOffset: Math.random() * 360
}));

file.onchange = () => {
    if (!file.files.length) return;
    const selectedFile = file.files[0];
    audio.src = URL.createObjectURL(selectedFile);
    statusEl.textContent = `Loaded: ${selectedFile.name} — press play!`;
    audio.play().catch(() => { });
}

fftSelect.onchange = () => {
    if (!analyzer) return;
    analyzer.fftSize = Number(fftSelect.value);
    freqData = new Uint8Array(analyzer.frequencyBinCount);
    timeData = new Uint8Array(analyzer.frequencyBinCount);
};

smoothingSlider.oninput = () => {
    const val = Number(smoothingSlider.value);
    smoothingVal.textContent = val.toFixed(2);
    if (analyzer) {
        analyzer.smoothingTimeConstant = val;
    }
};

audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = Number(fftSelect.value);
        analyzer.smoothingTimeConstant = Number(smoothingSlider.value);

        freqData = new Uint8Array(analyzer.frequencyBinCount);
        timeData = new Uint8Array(analyzer.frequencyBinCount);

        draw();
    }

    audioCtx.resume();
};

function getBassEnergy() {
    let sum = 0;
    const bins = Math.min(8, freqData.length);
    for (let i = 0; i < bins; i++) {
        sum += freqData[i];
    }
    return sum / bins / 255; // 0 to 1
}

function drawBars(hueShift) {
    const barWidth = canvas.width / freqData.length;
    for (let i = 0; i < freqData.length; i++) {
        const value = freqData[i];
        const percent = value / 255;
        const height = percent * (canvas.height - 20);
        const hue = (i / freqData.length) * 320 + hueShift;

        ctx.fillStyle = `hsl(${hue}, 85%, ${45 + percent * 25}%)`;
        ctx.fillRect(
            i * barWidth,
            canvas.height - height,
            Math.max(1, barWidth - 1),
            height
        );
    }
}

function drawMirroredBars(hueShift) {
    const barWidth = canvas.width / freqData.length;
    const centerY = canvas.height / 2;

    for (let i = 0; i < freqData.length; i++) {
        const value = freqData[i];
        const percent = value / 255;
        const halfHeight = percent * (canvas.height * 0.46);
        const hue = (i / freqData.length) * 320 + hueShift;

        ctx.fillStyle = `hsl(${hue}, 90%, ${48 + percent * 22}%)`;
        ctx.fillRect(
            i * barWidth,
            centerY - halfHeight,
            Math.max(1, barWidth - 1),
            halfHeight * 2
        );
    }
}

function drawCircle(hueShift, bass) {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const baseRadius = 75 + bass * 42;
    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius - 6, 0, Math.PI * 2);
    ctx.strokeStyle = `hsla(${hueShift + 200}, 90%, 65%, 0.45)`;
    ctx.lineWidth = 3;
    ctx.stroke();

    const barCount = freqData.length;
    for (let i = 0; i < barCount; i++) {
        const value = freqData[i];
        const barLen = (value / 255) * 115;
        const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;

        const x1 = centerX + Math.cos(angle) * baseRadius;
        const y1 = centerY + Math.sin(angle) * baseRadius;
        const x2 = centerX + Math.cos(angle) * (baseRadius + barLen);
        const y2 = centerY + Math.sin(angle) * (baseRadius + barLen);

        const hue = (i / barCount) * 360 + hueShift;
        ctx.strokeStyle = `hsl(${hue}, 90%, 62%)`;
        ctx.lineWidth = Math.max(2, (Math.PI * 2 * baseRadius) / barCount - 1.5);
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }
}

function drawWaveform(hueShift) {
    analyzer.getByteTimeDomainData(timeData);

    ctx.lineWidth = 3;
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, `hsl(${hueShift + 190}, 95%, 65%)`);
    gradient.addColorStop(0.5, `hsl(${hueShift + 290}, 95%, 68%)`);
    gradient.addColorStop(1, `hsl(${hueShift + 30}, 95%, 65%)`);
    ctx.strokeStyle = gradient;

    ctx.beginPath();
    const sliceWidth = canvas.width / timeData.length;
    let x = 0;

    for (let i = 0; i < timeData.length; i++) {
        const v = timeData[i] / 128.0;
        const y = (v * canvas.height) / 2;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
        x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
}

function drawParticles(hueShift, bass) {
    const speedMult = 1 + bass * 5.5;

    for (const p of particles) {
        p.x += p.vx * speedMult;
        p.y += p.vy * speedMult;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        const radius = p.baseRadius + bass * 6;
        const hue = (p.hueOffset + hueShift) % 360;

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue}, 90%, 65%, ${0.45 + bass * 0.5})`;
        ctx.fill();
    }

    drawBars(hueShift);
}

function draw() {
    animationId = requestAnimationFrame(draw);

    analyzer.getByteFrequencyData(freqData);
    const hueShift = Number(hueSlider.value);
    const bass = getBassEnergy();

    ctx.fillStyle = "rgba(7, 7, 12, 0.28)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const mode = modeSelect.value;
    if (mode === "bars") {
        drawBars(hueShift);
    } else if (mode === "mirrored") {
        drawMirroredBars(hueShift);
    } else if (mode === "circle") {
        drawCircle(hueShift, bass);
    } else if (mode === "waveform") {
        drawWaveform(hueShift);
    } else if (mode === "particles") {
        drawParticles(hueShift, bass);
    }
}