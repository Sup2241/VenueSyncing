# VenueSync - Smart Event Experience

VenueSync is a mobile-first web application designed to enhance the attendee experience at large-scale sporting venues. By integrating real-time crowd data, predictive analytics, and smart navigation, VenueSync ensures a seamless and efficient journey for every fan.

## 🚀 Key Features

- **Real-Time Crowd Heatmap**: Visual density monitoring using Mapbox GL JS.
- **Queue Prediction System**: Live wait-time estimator for entry gates, food stalls, and restrooms.
- **Smart Navigation**: Dynamic pathfinding to seats, exits, and facilities with **AR Navigation** support.
- **Personalized Alerts**: Real-time notifications for traffic updates, offers, and emergencies.
- **Admin Dashboard**: Live coordination panel for venue managers to monitor occupancy and manage hotspots.

## 🧠 Core Logic (Crowd Prediction)

VenueSync uses a simple but effective logic to predict congestion based on real-time sensor and mock data:

```javascript
// Predictive logic
function predictCrowd(peopleCount) {
    if (peopleCount > 100) return "High";    // Red Zone 🔴
    else if (peopleCount > 50) return "Medium"; // Yellow Zone 🟡
    else return "Low";                      // Green Zone 🟢
}
```

## ⚙️ Key Features for Judges

- **🔥 Real-Time Crowd Heatmap**: Dynamic visual zones (Green/Yellow/Red) across the stadium.
- **🧭 Smart Navigation**: "Fastest Route" calculation to avoid heavy congestion points.
- **⏳ Queue Prediction**: Live wait-time estimation with "Shortest Queue" smart suggestions.
- **🚨 Emergency Alerts**: Instant broadcast system for safety and evacuation.
- **📊 Admin Dashboard**: Central control for monitoring occupancy and managing hotspots.

## 📱 How to Use (Prototype)

1.  **Map**: View the crowd density across the stadium. Use the search bar for locations.
2.  **Queues**: Check live wait times. The system automatically suggests faster alternatives.
3.  **Path**: Select a destination to see the fastest route. Click **Launch AR** to simulate indoor navigation.
4.  **Alerts**: Stay updated with personalized notifications.
5.  **Admin**: Monitor total occupancy and congestion hotspots (Hidden in production).

### Innovation Bonus:
- **Voice Assistant**: Click the microphone in the search bar to simulate a voice query (e.g., "Find nearest restroom").
- **AR Navigation**: Simulated AR view using the device camera (or fallback image) with directional overlays.

---
*Developed by Antigravity*
