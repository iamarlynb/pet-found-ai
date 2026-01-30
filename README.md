
# PetFound AI - Smart Lost & Found Community 🐾

PetFound AI is a sophisticated, mobile-first ecosystem designed to reunite missing pets with their families using the power of **Google Gemini AI**. It bridges the gap between tragedy and reunion through high-precision visual forensic analysis and intelligent location grounding.

## 🧠 AI-Powered Forensic Intelligence
*   **Visual Trait Extraction**: Utilizes `gemini-3-flash-preview` to identify permanent physical markers. The system ignores transient markers (like dirt or collars) and focuses on "forensic" constants: ear carriage, snout morphology, eye color, and unique fur patterns (e.g., "white blaze on brisket").
*   **Hybrid Matching Engine**: A reasoning-based comparison system that matches "Lost" reports against "Found" and "Adoption" listings. It provides a **Confidence Score** and a human-readable reason for why two pets might be the same.
*   **Intelligent Location Refinement**: Combines OpenStreetMap (Nominatim) with `gemini-3-flash` to translate raw GPS coordinates into friendly neighborhood descriptions, ensuring location data is both accurate and readable.

## 📍 Advanced Location & Privacy
*   **Interactive Map Picker**: Integrated **Leaflet.js** allows users to drop a precise pin on the exact "last seen" spot.
*   **Privacy-First Logic**:
    *   **Public Layer**: Only Neighborhood/City level data is shown on feed cards.
    *   **Recovery Layer**: Precise location data is reserved for full report details to assist in actual physical searches.
*   **Geospatial Sort**: Real-time distance calculation (Haversine formula) to sort reports by proximity to the user.

## 📱 Premium Mobile Experience
*   **Lifecycle Management**: 
    *   **Reunited Status**: A celebratory amber-themed state for pets found by their owners.
    *   **Adopted Status**: A violet-themed state for pets that have found new "forever homes" through the platform.
*   **Multi-View Architecture**: Seamless navigation between Home (Feed), History (Dashboard), Reporting, and Profile management.
*   **High-Fidelity UI**: Built with Tailwind CSS, featuring "Glassmorphism" overlays, pulsing "Discovery Radar" animations, and haptic-feedback-style transitions.

## 🤝 Community Recovery Tools
*   **Discovery Radar**: Immediate full-screen match notifications during the reporting process. If a match is found, the user is prompted to "Connect with Reporter" instantly.
*   **Communication Bridge**: Direct "One-Tap" Call and SMS actions integrated into the match results to minimize time-to-reunion.
*   **Adaptive Sharing**: A robust native sharing system that handles platform-specific URL constraints and provides clipboard fallbacks for maximum reach.

## 👤 Persistence & Identity
*   **Anonymous Profiles**: Users are assigned a unique Global UID, allowing them to track their report history without a complex login wall.
*   **Persistent Preferences**: Neighborhood settings, contact info, and avatar data are stored locally for a personalized experience.

## 🛠 Tech Stack
*   **Frontend**: React (v19)
*   **Styling**: Tailwind CSS
*   **Intelligence**: Google Gemini API (@google/genai)
*   **Mapping**: Leaflet.js & Nominatim API
*   **Icons**: Heroicons & Lucide
