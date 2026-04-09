let model = null;
const video = document.getElementById('webcam');
const canvas = document.createElement('canvas'); // Internal canvas
const staticPreview = document.getElementById('static-preview');
const aiIndicator = document.getElementById('ai-indicator');
const loadingOverlay = document.getElementById('loading-overlay');

const botanyBrain = {
    species: { "monstera": "Monstera Deliciosa", "pothos": "Epipremnum Aureum", "snake plant": "Snake Plant", "tomato": "Tomato", "rose": "Rose", "leaf": "Generic Foliage", "buckeye": "Buckeye Leaf" },
    conditions: { "spot": "Bacterial Spot", "yellow": "Chlorosis (Yellowing)", "brown": "Scorched Leaf", "mildew": "Powdery Mildew", "rot": "Root Rot", "wilt": "Wilting" },
    protocols: {
        "spot": "Remove infected leaves. Apply copper fungicide. Keep leaves dry.",
        "yellow": "Add Nitrogen-rich fertilizer. Check for overwatering.",
        "brown": "Increase humidity. Move away from direct hot sunlight.",
        "mildew": "Spray with a mix of water and baking soda. Improve airflow.",
        "rot": "Repot in dry, well-draining soil. Cut off any mushy roots.",
        "wilt": "Water immediately. Check if soil is extremely compacted.",
        "healthy": "Optimal health. Maintain current light and water cycle.",
        "default": "Species identified. Check soil moisture 1 inch deep."
    }
};

// --- NAVIGATION & HISTORY ---
function navigateTo(pageId) {
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    const target = document.getElementById(pageId);
    if (target) target.style.display = 'flex';
    if (pageId !== 'upload-page') stopCamera();
    if (pageId === 'hero-page') renderHistory();
}

function saveToHistory(sp, cond) {
    let history = JSON.parse(localStorage.getItem('leafHistory') || '[]');
    history.unshift({ sp, cond, date: new Date().toLocaleDateString() });
    localStorage.setItem('leafHistory', JSON.stringify(history.slice(0, 5)));
}

function renderHistory() {
    const list = document.getElementById('history-list');
    const history = JSON.parse(localStorage.getItem('leafHistory') || '[]');
    list.innerHTML = history.length ? history.map(h => `
        <div class="history-item">
            <div><strong>${h.sp}</strong><br><span>${h.cond}</span></div>
            <div style="font-size:9px; color:#666">${h.date}</div>
        </div>`).join('') : '<p style="font-size:11px; color:#444; text-align:center">No records yet.</p>';
}

function clearHistory() { localStorage.removeItem('leafHistory'); renderHistory(); }

// --- AI LOGIC ---
async function initAI() {
    try {
        model = await mobilenet.load();
        aiIndicator.innerText = "AI ONLINE";
        aiIndicator.style.color = "#b7ff00";
    } catch (e) { aiIndicator.innerText = "CONNECTION ERROR"; }
}

async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        video.srcObject = stream;
        video.classList.remove('hidden');
        document.getElementById('placeholder').classList.add('hidden');
        document.getElementById('start-camera-btn').classList.add('hidden');
        document.getElementById('capture-btn').classList.remove('hidden');
    } catch (e) { alert("Camera Error"); }
}

function stopCamera() { if (video.srcObject) video.srcObject.getTracks().forEach(t => t.stop()); }

function capturePhoto() {
    const ctx = canvas.getContext('2d');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    analyzeImage(canvas);
}

function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        staticPreview.src = event.target.result;
        staticPreview.classList.remove('hidden');
        video.classList.add('hidden');
        document.getElementById('placeholder').classList.add('hidden');
        staticPreview.onload = () => analyzeImage(staticPreview);
    };
    reader.readAsDataURL(file);
}

async function analyzeImage(src) {
    if (!model) return;
    loadingOverlay.classList.remove('hidden');
    try {
        const res = await model.classify(src, 3);
        const labels = res.map(p => p.className.toLowerCase()).join(' ');
        
        let sp = "Unknown Plant", cond = "Stable", prot = "default";
        for (let k in botanyBrain.species) if (labels.includes(k)) sp = botanyBrain.species[k];
        for (let k in botanyBrain.conditions) if (labels.includes(k)) { cond = botanyBrain.conditions[k]; prot = k; }

        document.getElementById('final-image').src = (src instanceof HTMLCanvasElement) ? src.toDataURL() : src.src;
        document.getElementById('species-text').innerText = sp.toUpperCase();
        document.getElementById('condition-text').innerText = cond.toUpperCase();
        document.getElementById('protocol-text').innerText = botanyBrain.protocols[prot];
        
        saveToHistory(sp, cond);
        setTimeout(() => { loadingOverlay.classList.add('hidden'); navigateTo('result-page'); }, 1000);
    } catch (e) { loadingOverlay.classList.add('hidden'); }
}

window.onload = () => { initAI(); renderHistory(); };