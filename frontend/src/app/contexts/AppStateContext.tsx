// App-level shared state context
// Loads incidents from the real API on mount, polls every 10 s for updates.
// All mutation actions (dispatch, status update, PCR) call the real API and
// then refresh local state from the response so the UI stays consistent.

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { Incident } from '@/app/utils/mockData';
import { inventoryItems as mockInventoryItems, type InventoryItem } from '@/app/utils/mockData';
import {
  getIncidents,
  dispatchAmbulance as apiDispatchAmbulance,
  updateIncidentStatus as apiUpdateIncidentStatus,
  attachPatientCareReport,
} from '@/app/services/incidents';

interface PCRData {
  incidentId: string;
  patientName: string;
  patientAge: string;
  patientGender: string;
  membership: string;
  consciousness: string;
  visibleInjuries: string;
  observations: string;
  vitals: {
    bloodPressure: string;
    heartRate: string;
    respiratoryRate: string;
    oxygenSaturation: string;
    temperature: string;
    glucoseLevel: string;
  };
  interventions: string[];
  medicationsGiven: string;
  transportNotes: string;
  ambulanceId: string;
  driverName: string;
  submittedAt: string;
}

interface AppStateContextType {
  // Incident state (shared between dispatcher and driver)
  incidents: Incident[];
  dispatchIncident: (incidentId: string, ambulanceId: string, crew: string[], dispatcherName: string) => void;
  addIncident: (incident: Incident) => void;
  updateIncidentStatus: (incidentId: string, status: Incident['status'], user: string, reason?: string) => void;

  // Driver's active dispatch
  activeDispatch: Incident | null;
  setActiveDispatch: (incident: Incident | null) => void;

  // PCR submissions (driver → claims)
  submittedPCRs: PCRData[];
  submitPCR: (pcr: PCRData) => void;
  getPCRForIncident: (incidentId: string) => PCRData | undefined;

  // Inventory (shared between driver usage and inventory module)
  inventoryItems: InventoryItem[];
  logInventoryUsage: (usedItems: Array<{ itemId: string; quantity: number }>) => void;
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeDispatch, setActiveDispatch] = useState<Incident | null>(null);
  const [submittedPCRs, setSubmittedPCRs] = useState<PCRData[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(mockInventoryItems);

  // Load incidents from real API on mount, then poll every 10 s
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getIncidents();
        if (!cancelled) setIncidents(data);
      } catch {
        // Backend unreachable — keep whatever is already in state
      }
    }

    load();
    const interval = setInterval(load, 10_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // addIncident: called after createIncident() in the dispatcher so the new
  // incident appears immediately without waiting for the next poll cycle.
  const addIncident = useCallback((incident: Incident) => {
    setIncidents((prev) => [incident, ...prev]);
  }, []);

  const dispatchIncident = useCallback(
    (incidentId: string, ambulanceId: string, crew: string[], dispatcherName: string) => {
      // Optimistic update so the dispatcher sees the change instantly
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                status: 'dispatched' as Incident['status'],
                assignedAmbulance: ambulanceId,
                crew,
              }
            : inc
        )
      );

      // Set active dispatch for the driver view
      setIncidents((prev) => {
        const dispatched = prev.find((inc) => inc.id === incidentId);
        if (dispatched) {
          setActiveDispatch({ ...dispatched, status: 'dispatched', assignedAmbulance: ambulanceId, crew });
        }
        return prev;
      });

      // Real API call — update server state
      apiDispatchAmbulance(incidentId, ambulanceId, crew, dispatcherName).then((updated) => {
        if (updated) {
          setIncidents((prev) => prev.map((inc) => (inc.id === incidentId ? updated : inc)));
        }
      });
    },
    []
  );

  const updateIncidentStatus = useCallback(
    (incidentId: string, status: Incident['status'], user: string, reason?: string) => {
      // Optimistic update
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId ? { ...inc, status } : inc
        )
      );

      // Real API call — sync timeline from server response
      apiUpdateIncidentStatus(incidentId, status, user, reason).then((updated) => {
        if (updated) {
          setIncidents((prev) => prev.map((inc) => (inc.id === incidentId ? updated : inc)));
        }
      });
    },
    []
  );

  const submitPCR = useCallback((pcr: PCRData) => {
    setSubmittedPCRs((prev) => [pcr, ...prev]);

    // Optimistic: mark incident completed locally
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === pcr.incidentId
          ? { ...inc, status: 'completed' as Incident['status'] }
          : inc
      )
    );

    // Clear active dispatch for the driver
    setActiveDispatch((current) => (current?.id === pcr.incidentId ? null : current));

    // Real API call — attach PCR and let server set completed status
    attachPatientCareReport(pcr.incidentId, pcr as unknown as Incident['patientCareReport']);
  }, []);

  const getPCRForIncident = useCallback(
    (incidentId: string) => submittedPCRs.find((p) => p.incidentId === incidentId),
    [submittedPCRs]
  );

  const logInventoryUsage = useCallback(
    (usedItems: Array<{ itemId: string; quantity: number }>) => {
      setInventoryItems((prev) =>
        prev.map((item) => {
          const used = usedItems.find((u) => u.itemId === item.id);
          if (used) {
            return {
              ...item,
              currentStock: Math.max(0, item.currentStock - used.quantity),
              lastUpdated: new Date().toISOString(),
            };
          }
          return item;
        })
      );
    },
    []
  );

  return (
    <AppStateContext.Provider
      value={{
        incidents,
        addIncident,
        dispatchIncident,
        updateIncidentStatus,
        activeDispatch,
        setActiveDispatch,
        submittedPCRs,
        submitPCR,
        getPCRForIncident,
        inventoryItems,
        logInventoryUsage,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return context;
}
