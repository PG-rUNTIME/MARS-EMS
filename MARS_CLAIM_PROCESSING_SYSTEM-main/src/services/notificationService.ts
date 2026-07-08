import { api } from '../lib/api';
import { InternalNotification } from '../types';

export function subscribeToNotifications(callback: (notifications: InternalNotification[]) => void) {
  const fetchNotifications = async () => {
    try {
      const data = await api.getNotifications();
      callback(data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  fetchNotifications();
  const interval = setInterval(fetchNotifications, 5000); // Poll every 5s
  return () => clearInterval(interval);
}

export async function markAsRead(notificationId: string) {
  try {
    await api.updateNotification(notificationId, 'read');
  } catch (error) {
    console.error('Error marking as read:', error);
  }
}

export async function markAsProcessed(notificationId: string) {
  try {
    await api.updateNotification(notificationId, 'processed');
  } catch (error) {
    console.error('Error marking as processed:', error);
  }
}

export async function markCallSheetAsProcessed(callSheetNumber: string) {
  try {
    const notifications = await api.getNotifications();
    const toUpdate = notifications.filter(n => n.callSheetNumber === callSheetNumber);
    await Promise.all(toUpdate.map(n => api.updateNotification(n.id, 'processed')));
  } catch (error) {
    console.error('Error marking call sheet as processed:', error);
  }
}

export async function simulateIncomingCallSheet() {
  try {
    await api.simulateNotification();
  } catch (error) {
    console.error('Error simulating notification:', error);
  }
}
