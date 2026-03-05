// Events service — mock implementation
// Replace mock logic with apiGet/apiPost/apiPut calls when backend is ready.

import type { Event } from '@/app/utils/mockData';
import { events as mockEvents } from '@/app/utils/mockData';

let eventsStore = [...mockEvents];

let listeners: Array<() => void> = [];

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function onEventsChange(fn: () => void) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

export async function getEvents(): Promise<Event[]> {
  return [...eventsStore];
}

export async function getEventById(id: string): Promise<Event | undefined> {
  return eventsStore.find((e) => e.id === id);
}

export async function getActiveEvents(): Promise<Event[]> {
  return eventsStore.filter((e) => e.status === 'active' || e.status === 'scheduled');
}

export async function createEvent(data: Omit<Event, 'id'>): Promise<Event> {
  const event: Event = {
    ...data,
    id: `EVT-${String(eventsStore.length + 1).padStart(3, '0')}`,
  };
  eventsStore = [event, ...eventsStore];
  notifyListeners();
  return event;
}

export async function updateEventStatus(
  id: string,
  status: Event['status']
): Promise<Event | undefined> {
  const index = eventsStore.findIndex((e) => e.id === id);
  if (index === -1) return undefined;

  eventsStore[index] = { ...eventsStore[index], status };
  notifyListeners();
  return eventsStore[index];
}
