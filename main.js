import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, get } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// --- KONSOLU TEMİZLEME ---
setInterval(() => { console.clear(); console.log("%cRAVEN ROLEPLAY", "color: #7c3aed; font-size: 20px; font-weight: bold;"); }, 3000);

const firebaseConfig = {
    apiKey: "AIzaSyB_j3eAIKfKTLE9_hvHlKsDYb3qz8S3tWc",
    authDomain: "raven-78bff.firebaseapp.com",
    databaseURL: "https://raven-78bff-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "raven-78bff",
    storageBucket: "raven-78bff.firebasestorage.app",
    messagingSenderId: "779336991674",
    appId: "1:779336991674:web:fa171e008e14a683fc5383",
    measurementId: "G-GMD7YKD756"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// GLOBAL DEĞİŞKENLER
window.db = db; window.dbGet = get; window.dbRef = ref;

// --- 1. KURALLARI YÜKLE (Rules.js'den) ---
function loadRules() {
    const list = document.getElementById('category-list');
    const title = document.getElementById('rules-title');
    const body = document.getElementById('rules-body');
    
    // Eğer rules.js yüklenmişse ve sayfada alan varsa
    if(window.RAVEN_RULES && list) {
        list.innerHTML = "";
        window.RAVEN_RULES.forEach((rule, index) => {
            const li = document.createElement('li');
            li.innerHTML = `${rule.title} <i class="fa-solid fa-chevron-right" style="font-size:0.8rem"></i>`;
            li.addEventListener('click', () => {
                document.querySelectorAll('.rules-list li').forEach(l => l.classList.remove('active'));
                li.classList.add('active');
                title.textContent = rule.title;
                body.innerHTML = '';
                rule.content.forEach(text => {
                    const div = document.createElement('div');
                    div.className = 'rule-item';
                    div.innerHTML = text;
                    body.appendChild(div);
                });
            });
            list.appendChild(li);
            if(index === 0) li.click();
        });
    }
}
// Sayfa açılınca kuralları yükle
loadRules();

// --- 2. HABERLER (Ana Sayfa Slider - TIKLANABİLİR) ---
let currentSlide = 0;
let newsItems = [];
let newsInterval;

const newsTrack = document.getElementById('newsTrack');
if (newsTrack) {
    onValue(ref(db, 'news'), (snapshot) => {
        const data = snapshot.val();
        newsTrack.innerHTML = "";
        
        if (data) {
            newsItems = Object.values(data).sort((a, b) => b.timestamp - a.timestamp);
            
            newsItems.forEach(item => {
                let catColor = '#3b82f6';
                if (item.category === 'sondakika') catColor = '#ef4444';
                if (item.category === 'spor') catColor = '#22c55e';
                if (item.category === 'magazin') catColor = '#d946ef';
                const catName = item.category ? item.category.toUpperCase() : 'GENEL';

                // Tıklanabilir Kart Yapısı (onclick eklendi)
                const card = document.createElement('div');
                card.className = "news-card-mini";
                card.innerHTML = `
                    <img src="${item.image}" style="width: 80px; height: 50px; object-fit: cover; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1);" onerror="this.src='https://placehold.co/100x60/333/fff?text=NEWS'">
                    <div style="display: flex; flex-direction: column; justify-content: center;">
                        <span style="font-size: 0.65rem; font-weight: 700; color: ${catColor}; text-transform: uppercase;">${catName}</span>
                        <div style="font-size: 1rem; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 500px;">${item.title}</div>
                    </div>
                `;
                // JS üzerinden click eventi ata (daha güvenli)
                card.onclick = () => { if(window.openHomeNewsModal) window.openHomeNewsModal(item); };
                
                newsTrack.appendChild(card);
            });
            startSlider();
        } else {
            newsTrack.innerHTML = '<div style="width:100%; text-align:center; color:#aaa; padding:20px;">Henüz haber yayını yok.</div>';
        }
    });
}

window.slideNews = function(direction) {
    if(newsItems.length === 0) return;
    currentSlide += direction;
    if (currentSlide >= newsItems.length) currentSlide = 0;
    if (currentSlide < 0) currentSlide = newsItems.length - 1;
    updateSliderPosition();
    resetSliderTimer();
}

function updateSliderPosition() { const track = document.getElementById('newsTrack'); if(track) track.style.transform = `translateX(-${currentSlide * 100}%)`; }
function startSlider() { if(newsInterval) clearInterval(newsInterval); newsInterval = setInterval(() => { window.slideNews(1); }, 5000); }
function resetSliderTimer() { clearInterval(newsInterval); startSlider(); }

// --- 3. UPDATES (Sadece Yeni Varsa Yanar) ---
let latestUpdateKey = ""; 
onValue(ref(db, 'updates'), (snapshot) => {
    const content = document.getElementById('updates-content');
    const badge = document.getElementById('navBadge');
    
    if (!content) return; 

    const data = snapshot.val();
    if (data) {
        content.innerHTML = "";
        const updatesArray = Object.entries(data).reverse();
        latestUpdateKey = updatesArray[0][0]; 
        
        const seenKey = localStorage.getItem('seenUpdate');
        // Sadece anahtar farklıysa badge göster
        if (badge) {
            if(seenKey !== latestUpdateKey) badge.style.display = "block"; 
            else badge.style.display = "none"; 
        }

        updatesArray.forEach(([key, item]) => {
            content.innerHTML += `
                <div class="update-item">
                    <span class="update-date">${item.date}</span>
                    <div class="update-title">${item.title}</div>
                    <div style="color:#aaa; font-size:0.9rem;">${item.desc}</div>
                    ${item.image ? `<img src="${item.image}" class="update-img">` : ''}
                </div>`;
        });
    } else {
        if(badge) badge.style.display = "none";
        content.innerHTML = "<div style='text-align:center; padding:20px; color:gray;'>Henüz not yok.</div>";
    }
});

window.markUpdatesAsRead = function() {
    const modal = document.getElementById('updatesModal');
    if (modal) { modal.style.display = 'flex'; setTimeout(()=>modal.classList.add('active'),10); }
    
    if(latestUpdateKey) {
        localStorage.setItem('seenUpdate', latestUpdateKey);
        const badge = document.getElementById('navBadge');
        if(badge) badge.style.display = 'none';
    }
}
window.openUpdates = window.markUpdatesAsRead;

// --- DİĞER FONKSİYONLAR (Galeri, Ekip, vb.) ---
// Galeri
onValue(ref(db, 'gallery'), (s) => {
    const c = document.getElementById('galleryContainer'); if(!c) return; c.innerHTML = "";
    if(s.val()) Object.values(s.val()).reverse().forEach(i => { c.innerHTML += `<div class="slide-item"><img src="${i.url}" onclick="openLightbox(this.src)" onerror="this.src='https://placehold.co/600x400/111/333?text=Hata'"></div>`; });
    else c.innerHTML = "<p style='color:gray; width:100%; text-align:center;'>Henüz fotoğraf eklenmemiş.</p>";
});

// Haftanın Kartı
onValue(ref(db, 'weekly_card'), (s) => {
    const d = s.val(); const sec = document.getElementById('weeklySection'); if(!sec) return;
    if(d && d.name) {
        sec.style.display = 'flex';
        document.getElementById('weeklyName').innerText = d.name;
        document.getElementById('weeklyDesc').innerText = d.desc || "";
        document.getElementById('weeklyImg').src = d.image || "https://placehold.co/300x450";
        document.getElementById('weeklyRarity').innerText = d.rarity ? d.rarity.toUpperCase() : "COMMON";
        const cols = { common: "gray", rare: "#a855f7", legendary: "#fbbf24" };
        document.querySelector('.weekly-badge').style.background = cols[d.rarity] || "gray";
    } else sec.style.display = 'none'; 
});

// Yönetim Ekibi
const ROLES_CONFIG = { "FOUNDER": { label: "FOUNDER", color: "#ffffff", weight: 5 }, "MANAGEMENT": { label: "MANAGEMENT", color: "#ef4444", weight: 4 }, "SUPERVISOR": { label: "SUPERVISOR", color: "#3b82f6", weight: 3 }, "ADMIN": { label: "ADMIN", color: "#eab308", weight: 2 }, "SUPPORT": { label: "SUPPORT", color: "#22c55e", weight: 1 } };
onValue(ref(db, 'public_team'), (s) => {
    const g = document.getElementById('team-grid'); if(!g) return; g.innerHTML = ""; const d = s.val();
    if (d) {
        Object.values(d).sort((a, b) => (ROLES_CONFIG[b.role]?.weight || 0) - (ROLES_CONFIG[a.role]?.weight || 0))
        .forEach(m => {
            const c = ROLES_CONFIG[m.role] || { label: m.role, color: "#888" };
            const ava = m.avatar && m.avatar.startsWith('http') ? m.avatar : (m.avatar ? `https://cdn.discordapp.com/avatars/${m.id}/${m.avatar}.png?size=256` : `https://placehold.co/200`);
            g.innerHTML += `<div class="team-card" style="--role-color: ${c.color}; --role-color-dim: ${c.color}20;"><div class="avatar-box"><img src="${ava}"></div><div class="shiny-name">${m.username}</div><div class="role-badge">${c.label}</div></div>`;
        });
    } else g.innerHTML = "<p style='text-align:center; color:gray; width:100%;'>Henüz ekip üyesi eklenmemiş.</p>";
});

// AUTH
const CLIENT_ID = "1458757371819069450"; 
let REDIRECT_URI = (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") ? "http://127.0.0.1:5500/index.html" : "https://dulcet-lily-07a429.netlify.app/index.html";
const FOUNDERS = { "681923652479877160": { role: "FOUNDER", color: "#ffffff", glow: "0 0 40px rgba(255, 255, 255, 0.6)" }, "295499121089839106": { role: "MANAGEMENT", color: "#ef4444", glow: "0 0 40px rgba(239, 68, 68, 0.6)" }, "906876769230012416": { role: "LEAD DEVELOPER", color: "#a855f7", glow: "0 0 40px rgba(168, 85, 247, 0.6)" } };

window.loginWithDiscord = function() { window.location.href = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=token&scope=identify`; }
function logout() { localStorage.removeItem('rvn_user'); location.reload(); }
function checkAuth() {
    const s = localStorage.getItem('rvn_user'); if (s) { const u = JSON.parse(s); updateUserInterface(u); if(window.startTimerCheck) window.startTimerCheck(u); return; }
    const f = new URLSearchParams(window.location.hash.slice(1)); const t = f.get('access_token');
    if(t) fetch('https://discord.com/api/users/@me', { headers: { authorization: `Bearer ${t}` } }).then(r => r.json()).then(u => { localStorage.setItem('rvn_user', JSON.stringify(u)); updateUserInterface(u); window.history.pushState({}, document.title, window.location.pathname); });
}
function updateUserInterface(u) {
    document.getElementById('discordBtn').style.display = 'none'; const p = document.getElementById('userProfile');
    if(p) { p.style.display = 'flex'; if (!document.getElementById('logoutBtn')) { const l = document.createElement('i'); l.id = 'logoutBtn'; l.className = 'fa-solid fa-right-from-bracket'; l.style.cssText = "color: #ef4444; cursor: pointer; margin-left: 10px; font-size: 1.1rem; transition:0.3s;"; l.onclick = logout; p.appendChild(l); } document.getElementById('userName').innerText = u.username; document.getElementById('userAvatar').src = `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png`; }
    if (FOUNDERS[u.id]) { if(document.getElementById('heroAdminBtn')) document.getElementById('heroAdminBtn').style.display = 'inline-block'; playNeonEffect(u, FOUNDERS[u.id]); } 
    else { if(window.dbGet && window.dbRef) window.dbGet(window.dbRef(window.db, 'admin_users/' + u.id)).then((s) => { if (s.exists() && document.getElementById('heroAdminBtn')) document.getElementById('heroAdminBtn').style.display = 'inline-block'; }); }
}
function playNeonEffect(u, c) {
    if (sessionStorage.getItem('intro_played')) return;
    const o = document.getElementById('vip-overlay'); if(!o) return;
    const i = document.getElementById('vip-img'); const r = document.getElementById('vip-role'); const n = document.getElementById('vip-user');
    i.src = `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png`; r.innerText = c.role; n.innerText = u.global_name || u.username;
    i.style.borderColor = c.color; i.style.boxShadow = c.glow; r.style.color = c.color; r.style.textShadow = c.glow; n.style.color = "#fff";
    o.style.display = 'flex'; setTimeout(()=>o.classList.add('active'),10);
    setTimeout(() => { o.style.opacity = '0'; setTimeout(() => { o.classList.remove('active'); o.style.display='none'; sessionStorage.setItem('intro_played', 'true'); }, 800); }, 4000);
}

// Oyuncu Sayısı
async function fetchPlayerCount() {
    const s = document.getElementById('playerCount'); const d = document.getElementById('statusDot'); if(!s||!d) return;
    try { const r = await fetch('https://servers-frontend.fivem.net/api/servers/single/okmrmy'); const j = await r.json(); if (j && j.Data && j.Data.clients !== undefined) { s.innerText = `${j.Data.clients} / ${j.Data.sv_maxclients} OYUNCU`; d.classList.add('online'); } else { s.innerText = "Çevrimdışı"; d.classList.remove('online'); } } catch (e) { s.innerText = "Çevrimdışı"; d.classList.remove('online'); }
}
fetchPlayerCount(); setInterval(fetchPlayerCount, 30000);

// Global
window.openLightbox = function(src) { const lb = document.getElementById('lightbox'); const img = document.getElementById('lightbox-img'); if(lb&&img) { img.src = src; lb.style.display='flex'; setTimeout(()=>lb.classList.add('active'),10); } }
window.closeLightbox = function() { const lb = document.getElementById('lightbox'); if(lb) { lb.classList.remove('active'); setTimeout(()=>lb.style.display='none',300); } }
window.slideGallery = function(dir) { document.getElementById('galleryContainer').scrollBy({ left: dir * 300, behavior: 'smooth' }); }
window.connectServer = function() { window.location.href = `fivem://connect/cfx.re/join/okmrmy`; }

window.addEventListener('DOMContentLoaded', () => { checkAuth(); const p = new URLSearchParams(window.location.search); if (p.get('action') === 'openRules') { window.openModal('rulesModal'); window.history.replaceState({}, document.title, window.location.pathname); } });