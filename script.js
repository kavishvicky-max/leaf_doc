/**
 * LeafDoc PRO - Full Integrated Logic
 * Features: Priority Disease Matching, History Tracking, and Offline Support
 */

let model = null;
const video = document.getElementById('webcam');
const canvas = document.createElement('canvas'); 
const staticPreview = document.getElementById('static-preview');
const aiIndicator = document.getElementById('ai-indicator');
const loadingOverlay = document.getElementById('loading-overlay');

// 1. THE EXPERT DATABASE (Keep keys short for better matching)
const botanyBrain = {
    species: { 
        "monstera": "Monstera Deliciosa", 
        "pothos": "Pothos", 
        "snake plant": "Snake Plant", 
        "tomato": "Tomato", 
        "rose": "Rose", 
        "leaf": "Generic Foliage", 
        "buckeye": "Buckeye Leaf",
        "fiddle": "Fiddle Leaf Fig",
        "aloe": "Aloe Vera",
        "cactus": "Cactus",
        "lily": "Peace Lily"
    },
    conditions: { 
        "spot": "Bacterial Leaf Spot", 
        "mildew": "Powdery Mildew", 
        "rust": "Rust Fungus",
        "mite": "Spider Mites", 
        "bug": "Mealybugs / Aphids", 
        "yellow": "Nitrogen Deficiency", 
        "brown": "Scorched / Low Humidity", 
        "wilt": "Dehydration", 
        "curl": "Heat Stress / Virus",
        "edge": "Potassium Deficiency", 
        "vein": "Iron Chlorosis"
    },
    protocols: {
        "spot": "Remove infected leaves. Apply copper fungicide. Keep foliage dry and improve airflow.",
        "mildew": "Mix 1tbsp baking soda + 1tsp neem oil in 1L water. Spray every 3 days until gone.",
        "rust": "Remove infected leaves. Apply sulfur-based fungicide. Avoid overhead watering.",
        "mite": "Blast leaves with water. Apply Neem Oil every 7 days for a month to kill larvae.",
        "bug": "Dab bugs with 70% rubbing alcohol. Use insecticidal soap for larger areas.",
        "yellow": "Add a balanced liquid fertilizer (10-10-10). Check soil for compaction.",
        "brown": "Increase humidity with a pebble tray. Move away from direct sunlight/AC vents.",
        "wilt": "Deep water immediately. If soil is bone-dry, soak the pot for 20 minutes.",
        "curl": "Move to a cooler location. Check for hot drafts or viral Mosaic disease.",
        "edge": "Add compost or potassium-rich fertilizer. Use filtered water to avoid salt buildup.",
        "vein": "Add Chelated Iron to soil. Check if soil pH is too high (needs acidification).",
        "healthy": "Plant looks strong. Maintain current light and watering schedule.",
        "default": "No specific disease markers found. Check soil moisture and rotate for even growth."
    }
};

// 2. NAVIGATION & HISTORY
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
        </div>`).join('') : '<p style="font-size:11px; color:#444; text-align:center">No records found.</p>';
}

function clearHistory() { localStorage.removeItem('leafHistory'); renderHistory(); }

// 3. AI INITIALIZATION
async function initAI() {
    try {
        model = await mobilenet.load();
        aiIndicator.innerText = "AI ONLINE";
        aiIndicator.style.color = "#b7ff00";
    } catch (e) { 
        aiIndicator.innerText = "OFFLINE MODE"; 
        console.error("AI Load Error:", e);
    }
}

// 4. CAMERA & FILE HANDLING
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        video.srcObject = stream;
        video.classList.remove('hidden');
        document.getElementById('placeholder').classList.add('hidden');
        document.getElementById('start-camera-btn').classList.add('hidden');
        document.getElementById('capture-btn').classList.remove('hidden');
    } catch (e) { alert("Camera Error: Allow permissions."); }
}

function stopCamera() { if (video.srcObject) video.srcObject.getTracks().forEach(t => t.stop()); }

function capturePhoto() {
    const ctx = canvas.getContext('2d');
    canvas.width = video.videoWidth; 
    canvas.height = video.videoHeight;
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

// 5. ANALYSIS ENGINE (Priority Matching Logic)
async function analyzeImage(src) {
    if (!model) {
        alert("AI is warming up. Give it a moment.");
        return;
    }
    loadingOverlay.classList.remove('hidden');

    try {
        // Look at top 5 results to catch subtle symptoms
        const predictions = await model.classify(src, 5);
        const labels = predictions.map(p => p.className.toLowerCase()).join(' ');
        
        let sp = "Undetermined Plant";
        let cond = "Stable / Healthy";
        let protKey = "default";

        // PRIORITY MATCH: Search for disease symptoms FIRST
        for (let key in botanyBrain.conditions) {
            if (labels.includes(key)) {
                cond = botanyBrain.conditions[key];
                protKey = key;
                break; // Stop at first disease found
            }
        }

        // SECONDARY MATCH: Search for plant species
        for (let key in botanyBrain.species) {
            if (labels.includes(key)) {
                sp = botanyBrain.species[key];
                break;
            }
        }

        // HEALTHY FALLBACK: If AI is very sure (>80%) and no disease was found
        if (protKey === "default" && predictions[0].probability > 0.8) {
            cond = "Optimal Health";
            protKey = "healthy";
        }

        // Update Results Page
        document.getElementById('final-image').src = (src instanceof HTMLCanvasElement) ? src.toDataURL() : src.src;
        document.getElementById('species-text').innerText = sp.toUpperCase();
        document.getElementById('condition-text').innerText = cond.toUpperCase();
        document.getElementById('protocol-text').innerText = botanyBrain.protocols[protKey];
        
        saveToHistory(sp, cond);
        
        setTimeout(() => { 
            loadingOverlay.classList.add('hidden'); 
            navigateTo('result-page'); 
        }, 1000);

    } catch (e) { 
        console.error(e);
        loadingOverlay.classList.add('hidden');
        alert("Analysis failed. Try a different angle.");
    }
}

// 6. SERVICE WORKER & BOOT
window.onload = () => { 
    initAI(); 
    renderHistory(); 
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
};
