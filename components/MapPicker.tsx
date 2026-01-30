
import React, { useEffect, useRef, useState } from 'react';

interface MapPickerProps {
  initialLat?: number;
  initialLng?: number;
  onConfirm: (lat: number, lng: number) => void;
  onClose: () => void;
}

export const MapPicker: React.FC<MapPickerProps> = ({ initialLat, initialLng, onConfirm, onClose }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<any>(null);
  const markerRef = useRef<any>(null);
  
  // Internal state to track the real-time position of the map center
  const [currentPos, setCurrentPos] = useState({ 
    lat: initialLat || 40.7128, 
    lng: initialLng || -74.0060 
  });

  useEffect(() => {
    if (!mapRef.current) return;

    const startLat = initialLat || 40.7128;
    const startLng = initialLng || -74.0060;

    const L = (window as any).L;
    if (!L) return;

    // Initialize map
    leafletMap.current = L.map(mapRef.current, {
      center: [startLat, startLng],
      zoom: 15,
      zoomControl: false // Cleaner mobile UI
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(leafletMap.current);

    // Add a visible marker that always stays at the center
    markerRef.current = L.marker([startLat, startLng]).addTo(leafletMap.current);

    // Update coordinates as the user moves the map
    leafletMap.current.on('move', () => {
      const newCenter = leafletMap.current.getCenter();
      markerRef.current.setLatLng(newCenter);
      setCurrentPos({ lat: newCenter.lat, lng: newCenter.lng });
    });

    // Auto-locate user if no initial position is provided
    if (!initialLat && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        leafletMap.current.setView([latitude, longitude], 16);
        setCurrentPos({ lat: latitude, lng: longitude });
      });
    }

    return () => {
      if (leafletMap.current) {
        leafletMap.current.remove();
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] flex flex-col items-center justify-end sm:justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-2xl h-[90vh] sm:h-[600px] rounded-t-3xl sm:rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-300">
        
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white z-10 shadow-sm">
          <div>
            <h2 className="text-xl font-black text-slate-900">Pin Location</h2>
            <p className="text-xs text-slate-500 font-medium">Drag the map to position the center pin</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 relative">
          <div ref={mapRef} className="w-full h-full z-0" />
          
          {/* Custom Visual Center Indicator */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[1001]">
             <div className="relative flex items-center justify-center">
                {/* Outer pulsing ring */}
                <div className="absolute w-12 h-12 bg-indigo-600/10 rounded-full animate-ping"></div>
                {/* Static crosshair */}
                <div className="w-8 h-8 border-2 border-indigo-600 rounded-full flex items-center justify-center bg-white/40 backdrop-blur-[2px] shadow-lg">
                   <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></div>
                </div>
                {/* Pointer tip */}
                <div className="absolute -bottom-1 w-0.5 h-2 bg-indigo-600"></div>
             </div>
          </div>
        </div>

        <div className="p-6 bg-white border-t border-slate-100 shadow-inner">
          <button 
            onClick={() => onConfirm(currentPos.lat, currentPos.lng)}
            className="w-full bg-indigo-600 text-white py-5 rounded-3xl font-black shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            Confirm Pin Location
          </button>
        </div>
      </div>
    </div>
  );
};
