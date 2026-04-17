// VenueSync - Core Application Logic

// Initialize Icons
lucide.createIcons();

// GLOBAL FAILSAFE: Force hide loader after 5 seconds no matter what
setTimeout(() => {
    const loader = document.getElementById('map-loading');
    if (loader && loader.style.display !== 'none') {
        loader.style.display = 'none';
        console.warn("Global failsafe: Loader hidden due to timeout.");
    }
}, 5000);


// State Management
const state = {
    activeScreen: 'home',
    queues: [
        { id: 1, name: 'Main Entry Gate 1', time: 10, status: 'high', category: 'Entry' },
        { id: 2, name: 'North Entry Gate 4', time: 4, status: 'low', category: 'Entry' },
        { id: 3, name: 'Food Stall A', time: 5, status: 'low', category: 'Food' },
        { id: 4, name: 'Food Stall B', time: 15, status: 'high', category: 'Food' },
        { id: 5, name: 'Washroom B', time: 2, status: 'low', category: 'Restroom' },
    ],
    notifications: [
        { id: 1, title: 'Queue Update', message: 'Gate 2 crowded, use Gate 4.', type: 'urgent', time: '1m ago' },
        { id: 2, title: 'Exclusive Offer', message: 'Discount on Food Stall B 🍔.', type: 'offer', time: '5m ago' },
        { id: 3, title: 'Game Alert', message: 'Match starting in 5 min.', type: 'info', time: '10m ago' },
    ],
    venues: [
        { 
            id: 'gate-1', 
            queueId: 1,
            name: 'Main Entry Gate 1', 
            coords: [-74.010, 40.7150],
            rating: 4.5,
            image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=800',
            desc: 'The primary entrance for the West Wing. Fast-track available for VIP members.',
        },
        { 
            id: 'food-court', 
            queueId: 3,
            name: 'Skyline Food Court', 
            coords: [-74.002, 40.7100],
            rating: 4.8,
            image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=800',
            desc: 'A premium selection of local and international cuisines with a view of the pitch.',
        },
        { 
            id: 'lounge', 
            queueId: null, // No queue for VIP lounge
            name: 'Platinum Lounge', 
            coords: [-74.006, 40.7128],
            rating: 4.9,
            image: 'https://images.unsplash.com/photo-1551218808-94e220e0349c?auto=format&fit=crop&q=80&w=800',
            desc: 'Exclusive access to our luxury lounge. All-inclusive drinks and snacks.',
        }
    ]
};

// Simple but smart Crowd Prediction Logic
function predictCrowd(peopleCount) {
    if (peopleCount > 100) return "High";
    else if (peopleCount > 50) return "Medium";
    else return "Low";
}

// Screen Navigation Logic
function showScreen(screenId) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    
    // Deactivate all nav items
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    
    if (screenId !== 'map') {
        const screen = document.getElementById(`${screenId}-screen`);
        if (screen) screen.classList.add('active');
        
        // Hide entire map container
        document.querySelector('.heatmap-container').style.display = 'none';
    } else {
        // Show map container
        document.querySelector('.heatmap-container').style.display = 'block';
        // Force map resize to fix display issues
        if (venueMap && typeof venueMap.resize === 'function') {
            setTimeout(() => venueMap.resize(), 100);
        }
    }

    // Set active nav item
    const navItems = document.querySelectorAll('.nav-item');
    const indexMap = { map: 0, queues: 1, nav: 2, notif: 3, admin: 4, home: -1 };
    if (indexMap[screenId] !== -1 && navItems[indexMap[screenId]]) navItems[indexMap[screenId]].classList.add('active');
    
    state.activeScreen = screenId;
    
    if (screenId === 'queues') renderQueues();
    if (screenId === 'notif') renderNotifications();
}

// Render Queues
function renderQueues() {
    const list = document.getElementById('queue-list');
    if (!list) return;
    list.innerHTML = state.queues.map(q => `
        <div class="queue-item">
            <div class="queue-info">
                <h3>${q.name}</h3>
                <p>${q.category}</p>
            </div>
            <div class="wait-time">
                <div class="time" style="color: ${q.status === 'high' ? 'var(--danger)' : q.status === 'med' ? 'var(--accent)' : 'var(--secondary)'}">
                    ${q.time} min
                </div>
                <div class="wait-label">Wait Time</div>
            </div>
        </div>
    `).join('');

    // Update shortest queue suggestion
    const shortest = state.queues.reduce((prev, curr) => prev.time < curr.time ? prev : curr);
    const suggestion = document.getElementById('shortest-suggestion');
    if (suggestion) suggestion.innerText = `Go to ${shortest.name} for the shortest queue (${shortest.time} min wait).`;
}

// Render Notifications
function renderNotifications() {
    const list = document.getElementById('notif-list');
    if (!list) return;
    list.innerHTML = state.notifications.map(n => `
        <div class="notif-card ${n.type}">
            <i data-lucide="${n.type === 'urgent' ? 'alert-triangle' : n.type === 'offer' ? 'ticket' : 'info'}"></i>
            <div style="flex: 1;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <strong style="font-size: 0.95rem;">${n.title}</strong>
                    <span style="font-size: 0.75rem; color: var(--text-dim);">${n.time}</span>
                </div>
                <p style="font-size: 0.85rem; color: var(--text-dim); margin-top: 4px;">${n.message}</p>
            </div>
        </div>
    `).join('');
    lucide.createIcons();
}

// Leaflet Initialization
function initMap() {
    try {
        // Create map centered at New York Stadium coords [lat, lng]
        venueMap = L.map('map', {
            zoomControl: false,
            attributionControl: false
        }).setView([40.7128, -74.006], 14);

        // Add Dark Mode Tiles (using CartoDB Dark Matter)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 19
        }).addTo(venueMap);

        // Hide loader
        const loader = document.getElementById('map-loading');
        if (loader) loader.style.display = 'none';

        // Add features
        addCustomMarkers();
    } catch (e) {
        console.error("Leaflet logic error:", e);
        showOfflineFallback();
    }
}

function showOfflineFallback() {
    const mapEl = document.getElementById('map');
    if (!mapEl) return;
    mapEl.innerHTML = `
        <div style="height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; background:#1e293b; color:var(--text-dim); padding:20px; text-align:center;">
            <i data-lucide="map-pin" style="width:48px; height:48px; margin-bottom:16px; color:var(--primary);"></i>
            <h3>Direct Map Access Unavailable</h3>
            <p>The map engine is taking longer to respond. Using offline venue layout.</p>
            <div style="margin-top:20px; width:100%; height:200px; border:2px dashed var(--glass-border); border-radius:12px; display:flex; flex-direction:column; align-items:center; justify-content:center; background: rgba(255,255,255,0.05);">
                <div style="width:120px; height:60px; border:2px solid var(--secondary); border-radius:30px; margin-bottom:10px; display:flex; align-items:center; justify-content:center; color:var(--secondary); font-size:0.7rem;">PITCH</div>
                <span style="font-size:0.8rem; opacity:0.5;">SECTOR A | SECTOR B</span>
            </div>
        </div>
    `;
    lucide.createIcons();
}

function addHeatmapData() {
    if (!venueMap) return;
    const map = venueMap;
    // Layer logic remains same...
    const densityData = {
        "type": "FeatureCollection",
        "features": Array.from({ length: 30 }, () => ({
            "type": "Feature",
            "properties": { "intensity": Math.random() },
            "geometry": {
                "type": "Point",
                "coordinates": [-74.006 + (Math.random() - 0.5) * 0.02, 40.7128 + (Math.random() - 0.5) * 0.02]
            }
        }))
    };

    map.addSource('crowd-density', { 'type': 'geojson', 'data': densityData });
    map.addLayer({
        'id': 'crowd-heat',
        'type': 'heatmap',
        'source': 'crowd-density',
        'paint': {
            'heatmap-weight': ['get', 'intensity'],
            'heatmap-color': [
                'interpolate', ['linear'], ['heatmap-density'],
                0, 'rgba(0, 255, 0, 0)',
                0.2, '#10b981',
                0.5, '#f59e0b',
                0.8, '#ef4444'
            ],
            'heatmap-opacity': 0.7
        }
    });
}

function addCustomMarkers() {
    if (!venueMap) return;
    
    // Clear existing markers
    if (window.markers) {
        window.markers.forEach(m => m.remove());
    }
    window.markers = [];

    state.venues.forEach(venue => {
        const queue = venue.queueId ? state.queues.find(q => q.id === venue.queueId) : null;
        const statusColor = queue ? (queue.status === 'high' ? 'var(--danger)' : queue.status === 'med' ? 'var(--accent)' : 'var(--secondary)') : 'var(--primary)';

        // Create Custom Icon
        const icon = L.divIcon({
            className: 'custom-marker-container',
            html: `
                <div class="custom-marker" style="background: ${statusColor}; transform: rotate(-45deg);">
                    <i data-lucide="${venue.id.includes('food') ? 'utensils' : venue.id.includes('gate') ? 'log-in' : 'star'}" style="transform: rotate(45deg); color: white; display: block; margin: 8px;"></i>
                    ${queue ? `<div class="marker-badge">${queue.time}m</div>` : ''}
                </div>
            `,
            iconSize: [40, 40],
            iconAnchor: [20, 40]
        });

        // Add to Leaflet (Note: coords are [lng, lat] in state, Leaflet needs [lat, lng])
        const marker = L.marker([venue.coords[1], venue.coords[0]], { icon: icon }).addTo(venueMap);
        
        marker.on('click', () => {
            openVenueCard(venue, queue);
            flyToLocation(venue.coords);
        });

        window.markers.push(marker);
    });
    lucide.createIcons();
}

function openVenueCard(venue, queue) {
    const card = document.getElementById('venue-card');
    if (!card) return;
    document.getElementById('venue-title').innerText = venue.name;
    document.getElementById('venue-rating').innerText = venue.rating;
    document.getElementById('venue-desc').innerText = venue.desc;
    document.getElementById('venue-img').src = venue.image;
    
    const statusEl = document.getElementById('venue-status');
    if (queue) {
        statusEl.innerText = `${queue.time} min wait`;
        statusEl.style.background = queue.status === 'high' ? 'var(--danger)' : queue.status === 'med' ? 'var(--accent)' : 'var(--secondary)';
    } else {
        statusEl.innerText = 'Exclusive';
        statusEl.style.background = 'var(--primary)';
    }
    
    card.style.display = 'block';
    
    // Set website button
    const btn = document.getElementById('venue-btn');
    if (btn) btn.onclick = () => window.open('https://example.com', '_blank');
}

function closeVenueCard() {
    const card = document.getElementById('venue-card');
    if (card) card.style.display = 'none';
}

function flyToLocation(coords) {
    if (venueMap && typeof venueMap.flyTo === 'function') {
        // Mapbox flyTo
        venueMap.flyTo({ center: coords, zoom: 16 });
    } else if (venueMap && typeof venueMap.flyTo === 'undefined') {
        // Leaflet flyTo
        venueMap.flyTo([coords[1], coords[0]], 16);
    }
}

function startNavFromCard() {
    const titleEl = document.getElementById('venue-title');
    if (!titleEl) return;
    const title = titleEl.innerText;
    closeVenueCard();
    startNav(title);
}

// Navigation Logic
function startNav(destination) {
    const navInfo = document.getElementById('nav-info');
    const arBtn = document.getElementById('ar-toggle-btn');
    const navDest = document.getElementById('nav-dest');
    const navRoute = document.getElementById('nav-route');
    
    if (navDest) navDest.innerText = destination;
    if (navInfo) navInfo.style.display = 'block';
    if (arBtn) arBtn.style.display = 'flex';
    
    if (navRoute) {
        if (destination === 'Restroom') {
            navRoute.innerText = 'Go through Section B Gate, take second left';
        } else if (destination === 'Food Court') {
            navRoute.innerText = 'Use North Corridor to avoid congestion at South Gate';
        } else {
            navRoute.innerText = 'Following fastest path via Section C Concourse';
        }
    }

    // Switch back to map to show route
    showScreen('map');
    
    // Draw path on map
    drawPathOnMap(destination);
}

function drawPathOnMap(destination) {
    if (!venueMap) return;

    const points = {
        'Restroom': [40.712, -74.005],
        'Food Court': [40.7100, -74.002],
        'Seat 42B': [40.714, -74.008],
        'Exit': [40.716, -74.012],
        'Main Entry Gate 1': [40.7150, -74.010],
        'Skyline Food Court': [40.7100, -74.002],
        'Platinum Lounge': [40.7128, -74.006]
    };

    const destCoords = points[destination] || [40.7128, -74.006];
    const startCoords = [40.714, -74.008];

    // Clear existing route
    if (window.routeLine) {
        venueMap.removeLayer(window.routeLine);
    }

    // Draw Polyline for Leaflet
    window.routeLine = L.polyline([startCoords, destCoords], {
        color: '#7c3aed',
        weight: 6,
        opacity: 0.8,
        dashArray: '10, 10'
    }).addTo(venueMap);

    venueMap.fitBounds(window.routeLine.getBounds(), { padding: [50, 50] });
}


// AR Toggle Logic
async function toggleAR() {
    const arView = document.getElementById('ar-view');
    const arVideo = document.getElementById('ar-video');
    const isShowing = arView.style.display === 'block';

    if (!isShowing) {
        arView.style.display = 'block';
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            arVideo.srcObject = stream;
        } catch (err) {
            console.log("Camera not available, simulating with static background");
            arVideo.style.background = 'url(https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&q=80&w=1000) center/cover';
        }
    } else {
        arView.style.display = 'none';
        if (arVideo.srcObject) {
            arVideo.srcObject.getTracks().forEach(track => track.stop());
        }
    }
}

// Voice Assistant Simulation
const micBtn = document.querySelector('.search-bar i[data-lucide="mic"]');
if (micBtn) {
    micBtn.addEventListener('click', () => {
        const input = document.querySelector('.search-bar input');
        input.placeholder = "Listening...";
        setTimeout(() => {
            input.value = "Find nearest restroom";
            input.placeholder = "Find gate, food, or seat...";
            setTimeout(() => {
                startNav('Restroom');
            }, 1000);
        }, 2000);
    });
}

// Prediction Simulation (Basic rule-based logic)
function updateWaitTimes() {
    state.queues = state.queues.map(q => {
        const change = Math.floor(Math.random() * 3) - 1; // -1, 0, or 1
        q.time = Math.max(1, q.time + change);
        q.status = q.time > 20 ? 'high' : q.time > 10 ? 'med' : 'low';
        return q;
    });
    
    if (state.activeScreen === 'queues') renderQueues();
}

// Helper for additional button setup (e.g., event listeners)
function setupButtons() {
    console.log("Buttons initialized");
    // Add any specific button handlers here if needed
}

// Brand animation logic
function venueSyncAnimation() {
    const logo = document.querySelector('.logo-icon');
    if (logo) {
        logo.classList.add('pulse');
    }
}


// Initialize application
document.addEventListener("DOMContentLoaded", () => {
    try { initMap(); } catch(e) { console.error(e); }
    try { setupButtons(); } catch(e) { console.error(e); }
    try { venueSyncAnimation(); } catch(e) { console.error(e); }
    
    setInterval(updateWaitTimes, 10000);

    // ✅ Force open map screen
    setTimeout(() => {
        showScreen("map");
    }, 500);
});