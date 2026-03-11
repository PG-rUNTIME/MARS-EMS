import { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Ambulance,
  Navigation,
  AlertCircle,
  Building2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { getAmbulances, getAmbulanceLocations } from '@/app/services/ambulances';
import { getHospitals, type Hospital as ApiHospital } from '@/app/services/hospitals';
import { useAppState } from '@/app/contexts/AppStateContext';

// Inject pulse animation CSS once into document.head (avoids it rendering as visible text in Leaflet divIcon)
if (typeof document !== 'undefined' && !document.getElementById('mars-map-styles')) {
  const style = document.createElement('style');
  style.id = 'mars-map-styles';
  style.textContent = '@keyframes marsPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.7; transform: scale(1.1); } } .mars-pulse { animation: marsPulse 2s infinite; }';
  document.head.appendChild(style);
}

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface AmbulanceLocation {
  id: string;
  callSign: string;
  status: 'available' | 'dispatched' | 'on_scene' | 'transporting' | 'offline';
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  crew: string[];
  currentIncident?: string;
  speed?: number;
  heading?: number;
}

interface IncidentLocation {
  id: string;
  type: string;
  priority: 'critical' | 'urgent' | 'routine';
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  status: string;
}

interface HospitalLocation {
  id: string;
  name: string;
  location: {
    lat: number;
    lng: number;
  };
  type: string;
  capacity: string;
}

// Mock data - Harare, Zimbabwe coordinates
const mockAmbulances: AmbulanceLocation[] = [
  {
    id: 'AMB-001',
    callSign: 'MARS-01',
    status: 'available',
    location: {
      lat: -17.8252,
      lng: 31.0335,
      address: 'Base Station - Harare',
    },
    crew: ['Dr. Tendai C.', 'EMT Lisa M.'],
    speed: 0,
  },
  {
    id: 'AMB-002',
    callSign: 'MARS-02',
    status: 'dispatched',
    location: {
      lat: -17.8292,
      lng: 31.0522,
      address: 'En route to Borrowdale',
    },
    crew: ['Paramedic John N.', 'EMT Sarah K.'],
    currentIncident: 'INC-2026-001',
    speed: 65,
    heading: 45,
  },
  {
    id: 'AMB-003',
    callSign: 'MARS-03',
    status: 'dispatched',
    location: {
      lat: -17.8206,
      lng: 31.0472,
      address: 'Samora Machel Ave',
    },
    crew: ['Lead James S.', 'Paramedic Grace T.'],
    currentIncident: 'INC-2026-002',
    speed: 45,
    heading: 120,
  },
  {
    id: 'AMB-004',
    callSign: 'MARS-04',
    status: 'available',
    location: {
      lat: -18.0106,
      lng: 31.0677,
      address: 'Base Station - Chitungwiza',
    },
    crew: ['Paramedic Michael D.', 'EMT Peter B.'],
    speed: 0,
  },
];

const mockIncidents: IncidentLocation[] = [
  {
    id: 'INC-2026-001',
    type: 'Cardiac Arrest',
    priority: 'critical',
    location: {
      lat: -17.8031,
      lng: 31.0672,
      address: 'Borrowdale Road, Borrowdale',
    },
    status: 'dispatched',
  },
];

const mockHospitals: HospitalLocation[] = [
  {
    id: 'HOSP-001',
    name: 'Parirenyatwa Hospital',
    location: { lat: -17.8087, lng: 31.0531 },
    type: 'General',
    capacity: 'Large',
  },
  {
    id: 'HOSP-002',
    name: 'Sally Mugabe Hospital',
    location: { lat: -17.8369, lng: 31.0453 },
    type: 'General',
    capacity: 'Large',
  },
  {
    id: 'HOSP-003',
    name: 'Avenues Clinic',
    location: { lat: -17.7996, lng: 31.0530 },
    type: 'Private',
    capacity: 'Medium',
  },
  {
    id: 'HOSP-004',
    name: 'Borrowdale Hospital',
    location: { lat: -17.7946, lng: 31.0827 },
    type: 'Private',
    capacity: 'Medium',
  },
  {
    id: 'HOSP-005',
    name: 'Trauma Centre',
    location: { lat: -17.8188, lng: 31.0354 },
    type: 'Trauma',
    capacity: 'Medium',
  },
  {
    id: 'HOSP-006',
    name: 'Dandaro Clinic',
    location: { lat: -17.8412, lng: 31.0628 },
    type: 'Clinic',
    capacity: 'Small',
  },
  {
    id: 'HOSP-007',
    name: 'Westend Clinic',
    location: { lat: -17.8293, lng: 31.0189 },
    type: 'Clinic',
    capacity: 'Small',
  },
  {
    id: 'HOSP-008',
    name: 'Mbuya Nehanda Hospital',
    location: { lat: -17.8567, lng: 31.0453 },
    type: 'General',
    capacity: 'Medium',
  },
  {
    id: 'HOSP-009',
    name: 'Chitungwiza Hospital',
    location: { lat: -18.0056, lng: 31.0729 },
    type: 'General',
    capacity: 'Large',
  },
  {
    id: 'HOSP-010',
    name: 'Belvedere Clinic',
    location: { lat: -17.7854, lng: 31.0433 },
    type: 'Clinic',
    capacity: 'Small',
  },
  {
    id: 'HOSP-011',
    name: 'Chivara Clinic',
    location: { lat: -17.8673, lng: 31.0312 },
    type: 'Clinic',
    capacity: 'Small',
  },
  {
    id: 'HOSP-012',
    name: 'Eastlea Clinic',
    location: { lat: -17.8167, lng: 31.0733 },
    type: 'Clinic',
    capacity: 'Small',
  },
];

// Custom icon creators
const createAmbulanceIcon = (status: string) => {
  const color = 
    status === 'available' ? '#22c55e' :
    status === 'dispatched' ? '#f59e0b' :
    status === 'on_scene' ? '#8b5cf6' :
    status === 'transporting' ? '#3b82f6' :
    '#6b7280';

  return L.divIcon({
    html: `
      <div style="position: relative;">
        <div style="
          background: ${color};
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          border: 3px solid white;
        ">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 10H6"/>
            <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
            <path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.579l-1.402-4.206a1 1 0 0 0-.949-.683H8"/>
            <circle cx="7" cy="18" r="2"/>
            <circle cx="17" cy="18" r="2"/>
          </svg>
        </div>
      </div>
    `,
    className: 'custom-ambulance-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
};

const createIncidentIcon = (priority: string) => {
  const color = 
    priority === 'critical' ? '#ef4444' :
    priority === 'urgent' ? '#f97316' :
    '#3b82f6';

  return L.divIcon({
    html: `
      <div class="mars-pulse" style="
        background: ${color};
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        border: 3px solid white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/>
          <path d="M12 9v4"/>
          <path d="M12 17h.01"/>
        </svg>
      </div>
    `,
    className: 'custom-incident-marker',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
};

const createHospitalIcon = () => {
  return L.divIcon({
    html: `
      <div style="
        background: #3b82f6;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        border: 2px solid white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 21h18"/>
          <path d="M5 21V7l8-4v18"/>
          <path d="M19 21V11l-6-3"/>
          <path d="M9 9v.01"/>
          <path d="M9 12v.01"/>
          <path d="M9 15v.01"/>
          <path d="M9 18v.01"/>
        </svg>
      </div>
    `,
    className: 'custom-hospital-marker',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
};

interface MapViewProps {
  ambulances?: AmbulanceLocation[];
  incidents?: IncidentLocation[];
  hospitals?: HospitalLocation[];
}

export function MapView({
  ambulances: propAmbulances,
  incidents: propIncidents,
}: MapViewProps) {
  const { incidents: ctxIncidents } = useAppState();
  const [searchParams] = useSearchParams();
  const focusCallSign = searchParams.get('focus'); // e.g. ?focus=MARS-04
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.Layer[]>([]);
  const focusAppliedRef = useRef(false); // only fly once per navigation
  const [mapFilter, setMapFilter] = useState<'all' | 'traffic' | 'incidents'>('all');
  const [liveAmbulances, setLiveAmbulances] = useState<AmbulanceLocation[]>(propAmbulances ?? mockAmbulances);
  const [hospitals, setHospitals] = useState<HospitalLocation[]>(mockHospitals);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [refreshing, setRefreshing] = useState(false);

  const loadAmbulances = useCallback(async () => {
    setRefreshing(true);
    try {
      // Fetch fleet status + live GPS in parallel
      const [fleet, gpsData] = await Promise.all([
        getAmbulances(),
        getAmbulanceLocations().catch(() => []),
      ]);

      // Build GPS lookup by callSign (MARS-XX only — filter noise)
      const gpsMap = new Map<string, typeof gpsData[0]>();
      for (const g of gpsData) {
        if (/^MARS-\d+$/.test(g.callSign) && g.lat !== 0 && g.lng !== 0) {
          gpsMap.set(g.callSign, g);
        }
      }

      const mapped: AmbulanceLocation[] = fleet.map((a: Awaited<ReturnType<typeof getAmbulances>>[0]) => {
        const gps = gpsMap.get(a.callSign);
        return {
          id: a.id,
          callSign: a.callSign,
          status: (a.status === 'out_of_service' ? 'offline' : a.status) as AmbulanceLocation['status'],
          location: {
            // Prefer live GPS; fall back to DB base coords
            lat: gps?.lat ?? a.location?.lat ?? -17.8252,
            lng: gps?.lng ?? a.location?.lng ?? 31.0335,
            address: a.base,
          },
          crew: Array.isArray(a.crew) ? a.crew : [],
          speed: gps?.speed,
          heading: gps?.heading,
        };
      });

      setLiveAmbulances(mapped);
      setLastRefresh(new Date());

      // Fly to focused ambulance once after first successful load
      if (focusCallSign && !focusAppliedRef.current && mapRef.current) {
        const target = mapped.find(a => a.callSign === focusCallSign);
        if (target) {
          focusAppliedRef.current = true;
          mapRef.current.flyTo([target.location.lat, target.location.lng], 15, { duration: 1.2 });
        }
      }
    } catch {
      // Keep previous data on error
    } finally {
      setRefreshing(false);
    }
  }, [focusCallSign]);

  // Initial load + 15s auto-refresh
  useEffect(() => {
    loadAmbulances();
    const interval = setInterval(loadAmbulances, 15_000);
    return () => clearInterval(interval);
  }, [loadAmbulances]);

  // Load hospitals once on mount (data is fairly static)
  useEffect(() => {
    getHospitals().then((data: ApiHospital[]) => {
      const mapped: HospitalLocation[] = data
        .filter((h: ApiHospital) => h.lat != null && h.lng != null)
        .map((h: ApiHospital) => ({
          id: h.id,
          name: h.name,
          location: { lat: h.lat!, lng: h.lng! },
          type: h.type,
          capacity: h.province ?? h.city,
        }));
      if (mapped.length > 0) setHospitals(mapped);
    }).catch(() => {
      // Keep mockHospitals as fallback on error
    });
  }, []);

  // Use real data; fall back to props/mock
  const ambulances = liveAmbulances;

  // Convert AppStateContext incidents to map format
  const incidents: IncidentLocation[] = (propIncidents ?? ctxIncidents)
    .filter(i => i.status !== 'completed' && i.status !== 'cancelled' && i.location?.lat && i.location?.lng)
    .map(i => ({
      id: i.id,
      type: i.type,
      priority: (i.priority === 'high' ? 'urgent' : i.priority === 'low' ? 'routine' : i.priority) as IncidentLocation['priority'],
      location: {
        lat: i.location.lat,
        lng: i.location.lng,
        address: i.location.address,
      },
      status: i.status,
    }));

  const availableAmbulances = ambulances.filter(a => a.status === 'available');
  const dispatchedAmbulances = ambulances.filter(a => a.status === 'dispatched' || a.status === 'on_scene' || a.status === 'transporting');
  const criticalIncidents = incidents.filter(i => i.priority === 'critical');

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Initialize map
    const map = L.map(mapContainerRef.current).setView([-17.8252, 31.0335], 12);
    mapRef.current = map;

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      mapRef.current?.removeLayer(marker);
    });
    markersRef.current = [];

    // Add ambulance markers
    if (mapFilter === 'all' || mapFilter === 'traffic') {
      ambulances.forEach(ambulance => {
        if (!mapRef.current) return;

        const marker = L.marker([ambulance.location.lat, ambulance.location.lng], {
          icon: createAmbulanceIcon(ambulance.status),
        });

        const statusBadge = ambulance.status === 'available'
          ? '<span style="display:inline-block;padding:2px 8px;background:#dcfce7;color:#166534;border-radius:4px;font-size:11px;font-weight:600;margin-bottom:8px;">AVAILABLE</span>'
          : ambulance.status === 'dispatched'
          ? '<span style="display:inline-block;padding:2px 8px;background:#fef3c7;color:#92400e;border-radius:4px;font-size:11px;font-weight:600;margin-bottom:8px;">DISPATCHED</span>'
          : '<span style="display:inline-block;padding:2px 8px;background:#dbeafe;color:#1e3a8a;border-radius:4px;font-size:11px;font-weight:600;margin-bottom:8px;">' + ambulance.status.replace('_', ' ').toUpperCase() + '</span>';

        const speedInfo = ambulance.speed !== undefined && ambulance.speed > 0
          ? `<div style="margin-top:4px;color:#4b5563;font-size:13px;"><strong>Speed:</strong> ${ambulance.speed} km/h</div>`
          : '';

        const incidentInfo = ambulance.currentIncident
          ? `<div style="margin-top:8px;padding:8px;background:#fef3c7;border:1px solid #fde047;border-radius:4px;">
               <strong style="font-size:11px;">Responding to:</strong>
               <div style="font-size:11px;font-family:monospace;margin-top:2px;">${ambulance.currentIncident}</div>
             </div>`
          : '';

        marker.bindPopup(`
          <div style="padding:8px;min-width:200px;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
              <span style="font-weight:700;font-size:16px;">${ambulance.callSign}</span>
            </div>
            ${statusBadge}
            <div style="font-size:13px;color:#4b5563;margin-top:4px;">
              📍 ${ambulance.location.address}
            </div>
            <div style="margin-top:4px;color:#4b5563;font-size:13px;">
              <strong>Crew:</strong> ${ambulance.crew.join(', ')}
            </div>
            ${speedInfo}
            ${incidentInfo}
          </div>
        `);

        marker.addTo(mapRef.current);
        markersRef.current.push(marker);
      });
    }

    // Add incident markers
    if (mapFilter === 'all' || mapFilter === 'incidents') {
      incidents.forEach(incident => {
        if (!mapRef.current) return;

        const marker = L.marker([incident.location.lat, incident.location.lng], {
          icon: createIncidentIcon(incident.priority),
        });

        const priorityBadge = incident.priority === 'critical'
          ? '<span style="display:inline-block;padding:2px 8px;background:#fee2e2;color:#991b1b;border-radius:4px;font-size:11px;font-weight:600;margin-bottom:8px;">CRITICAL</span>'
          : incident.priority === 'urgent'
          ? '<span style="display:inline-block;padding:2px 8px;background:#ffedd5;color:#9a3412;border-radius:4px;font-size:11px;font-weight:600;margin-bottom:8px;">URGENT</span>'
          : '<span style="display:inline-block;padding:2px 8px;background:#dbeafe;color:#1e3a8a;border-radius:4px;font-size:11px;font-weight:600;margin-bottom:8px;">ROUTINE</span>';

        marker.bindPopup(`
          <div style="padding:8px;min-width:200px;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
              <span style="font-weight:700;">${incident.type}</span>
            </div>
            ${priorityBadge}
            <div style="font-size:11px;color:#6b7280;font-family:monospace;margin-top:4px;">${incident.id}</div>
            <div style="font-size:13px;margin-top:4px;">${incident.location.address}</div>
            <div style="margin-top:8px;">
              <span style="display:inline-block;padding:2px 8px;background:#fef3c7;color:#92400e;border-radius:4px;font-size:11px;">
                ${incident.status.toUpperCase()}
              </span>
            </div>
          </div>
        `);

        marker.addTo(mapRef.current);
        markersRef.current.push(marker);

        // Add incident radius circle
        const circle = L.circle([incident.location.lat, incident.location.lng], {
          radius: 500,
          color: incident.priority === 'critical' ? '#ef4444' : '#f97316',
          fillColor: incident.priority === 'critical' ? '#ef4444' : '#f97316',
          fillOpacity: 0.1,
          weight: 2,
          dashArray: '5, 5',
        });

        circle.addTo(mapRef.current);
        markersRef.current.push(circle);
      });
    }

    // Add hospital markers
    if (mapFilter === 'all') {
      hospitals.forEach(hospital => {
        if (!mapRef.current) return;

        const marker = L.marker([hospital.location.lat, hospital.location.lng], {
          icon: createHospitalIcon(),
        });

        marker.bindPopup(`
          <div style="padding:8px;min-width:180px;">
            <div style="font-weight:700;margin-bottom:8px;">${hospital.name}</div>
            <div style="font-size:13px;color:#4b5563;">
              <strong>Type:</strong> ${hospital.type}
            </div>
            <div style="font-size:13px;color:#4b5563;margin-top:4px;">
              <strong>Capacity:</strong> ${hospital.capacity}
            </div>
          </div>
        `);

        marker.addTo(mapRef.current);
        markersRef.current.push(marker);
      });
    }
  }, [ambulances, incidents, hospitals, mapFilter]);

  return (
    <div className="relative h-full w-full bg-gray-900">
      {/* Filter Tabs */}
      <div className="absolute top-6 left-6 z-[1000] flex gap-2">
        <Button
          size="sm"
          onClick={() => setMapFilter('all')}
          className={`${
            mapFilter === 'all'
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          All
        </Button>
        <Button
          size="sm"
          onClick={() => setMapFilter('traffic')}
          className={`${
            mapFilter === 'traffic'
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          Traffic
        </Button>
        <Button
          size="sm"
          onClick={() => setMapFilter('incidents')}
          className={`${
            mapFilter === 'incidents'
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          Incidents
        </Button>
      </div>

      {/* Map Controls */}
      <div className="absolute top-6 right-6 z-[1000] flex flex-col gap-2">
        <Button
          size="sm"
          variant="outline"
          className="bg-white border-gray-300 w-10 h-10 p-0"
          onClick={() => mapRef.current?.zoomIn()}
        >
          <ZoomIn className="h-5 w-5" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="bg-white border-gray-300 w-10 h-10 p-0"
          onClick={() => mapRef.current?.zoomOut()}
        >
          <ZoomOut className="h-5 w-5" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="bg-white border-gray-300 w-10 h-10 p-0"
        >
          <Maximize2 className="h-5 w-5" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="bg-white border-gray-300 w-10 h-10 p-0"
        >
          <Layers className="h-5 w-5" />
        </Button>
      </div>

      {/* Legend — compact horizontal bar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-4 bg-gray-900/90 backdrop-blur-sm border border-gray-700 rounded-full px-5 py-2 text-white text-xs shadow-lg">
        {/* Refresh + timestamp */}
        <button
          onClick={loadAmbulances}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors"
          title="Refresh now"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{lastRefresh.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
        </button>

        <div className="h-4 w-px bg-gray-600" />

        {/* Available */}
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 bg-green-500 rounded-full" />
          <span className="text-gray-300">Available</span>
          <span className="font-bold text-white">{availableAmbulances.length}</span>
        </div>

        <div className="h-4 w-px bg-gray-600" />

        {/* Dispatched */}
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 bg-orange-500 rounded-full" />
          <span className="text-gray-300">Deployed</span>
          <span className="font-bold text-white">{dispatchedAmbulances.length}</span>
        </div>

        <div className="h-4 w-px bg-gray-600" />

        {/* Critical */}
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 bg-red-500 rounded-full" />
          <span className="text-gray-300">Critical</span>
          <span className="font-bold text-white">{criticalIncidents.length}</span>
        </div>

        <div className="h-4 w-px bg-gray-600" />

        {/* Hospitals */}
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 bg-blue-500 rounded-full" />
          <span className="text-gray-300">Hospitals</span>
          <span className="font-bold text-white">{hospitals.length}</span>
        </div>
      </div>

      {/* Map Container */}
      <div ref={mapContainerRef} className="h-full w-full" />
    </div>
  );
}
