import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Location {
  lat: number;
  lng: number;
  address: string;
}

interface MapIncident {
  id: string;
  location: Location;
  type: string;
  priority: string;
}

interface MapAmbulance {
  id: string;
  location: Location;
  callSign: string;
  type: string;
  status: string;
}

interface DispatchMapProps {
  incidents: MapIncident[];
  ambulances: MapAmbulance[];
  center?: [number, number];
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'critical': return '#DC2626';
    case 'high': return '#F59E0B';
    case 'medium': return '#3B82F6';
    case 'low': return '#10B981';
    default: return '#6B7280';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'available': return '#10B981';
    case 'dispatched': return '#F59E0B';
    case 'on_scene': return '#3B82F6';
    case 'transporting': return '#8B5CF6';
    default: return '#6B7280';
  }
};

export function DispatchMap({ incidents, ambulances, center = [-17.8292, 31.0522] }: DispatchMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Initialize map
    const map = L.map(containerRef.current).setView(center, 13);
    mapRef.current = map;

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    // Clear existing layers except tile layer
    map.eachLayer((layer) => {
      if (layer instanceof L.Circle || layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    // Add incident markers
    incidents.forEach((incident) => {
      const circle = L.circle([incident.location.lat, incident.location.lng], {
        color: getPriorityColor(incident.priority),
        fillColor: getPriorityColor(incident.priority),
        fillOpacity: 0.3,
        radius: 300
      }).addTo(map);

      circle.bindPopup(`
        <div class="p-2">
          <h3 class="font-bold">${incident.type}</h3>
          <p class="text-sm mt-1">${incident.location.address}</p>
          <p class="text-xs text-gray-600 mt-1">Priority: ${incident.priority}</p>
        </div>
      `);
    });

    // Add ambulance markers
    ambulances.forEach((ambulance) => {
      const circle = L.circle([ambulance.location.lat, ambulance.location.lng], {
        color: getStatusColor(ambulance.status),
        fillColor: getStatusColor(ambulance.status),
        fillOpacity: 0.5,
        radius: 150
      }).addTo(map);

      circle.bindPopup(`
        <div class="p-2">
          <h3 class="font-bold">${ambulance.callSign}</h3>
          <p class="text-sm">${ambulance.type}</p>
          <p class="text-xs text-gray-600 mt-1">Status: ${ambulance.status}</p>
        </div>
      `);
    });
  }, [incidents, ambulances]);

  return <div ref={containerRef} style={{ height: '100%', width: '100%' }} />;
}
