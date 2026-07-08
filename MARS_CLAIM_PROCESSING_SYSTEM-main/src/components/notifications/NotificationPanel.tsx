import React, { useState, useEffect } from 'react';
import { Bell, X, Database, Clock, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { InternalNotification } from '../../types';
import { subscribeToNotifications, markAsRead, simulateIncomingCallSheet } from '../../services/notificationService';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface NotificationPanelProps {
  onProcess: (callSheetNumber: string, notificationId: string) => void;
}

export default function NotificationPanel({ onProcess }: NotificationPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<InternalNotification[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToNotifications((data) => {
      setNotifications(data);
    });
    return () => unsubscribe();
  }, []);

  const unreadCount = notifications.filter(n => n.status === 'new').length;

  const handleSimulate = async () => {
    setIsSimulating(true);
    await simulateIncomingCallSheet();
    setTimeout(() => setIsSimulating(false), 500);
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors"
      >
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full border-2 border-white flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-4 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden"
            >
              <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Internal Module Alerts</h3>
                  <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Real-time Call Sheet Sync</p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={handleSimulate}
                    disabled={isSimulating}
                    className="p-1.5 text-gray-400 hover:text-[#c4263a] transition-colors rounded-lg hover:bg-[#c4263a]/10"
                    title="Simulate Incoming Call Sheet"
                  >
                    {isSimulating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Database className="w-3 h-3" />}
                  </button>
                  <button 
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-[400px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-12 text-center space-y-3">
                    <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto">
                      <Bell className="w-6 h-6 text-gray-300" />
                    </div>
                    <p className="text-sm text-gray-400 italic">No incoming call sheets detected</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {notifications.map((notification) => (
                      <div 
                        key={notification.id}
                        className={cn(
                          "p-4 transition-colors hover:bg-gray-50 group",
                          notification.status === 'new' ? "bg-blue-50/30" : ""
                        )}
                        onClick={() => markAsRead(notification.id)}
                      >
                        <div className="flex gap-3">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                            notification.sourceModule === 'Dispatch' ? "bg-orange-100 text-orange-600" :
                            notification.sourceModule === 'Inventory' ? "bg-purple-100 text-purple-600" : "bg-green-100 text-green-600"
                          )}>
                            <Database className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                {notification.sourceModule} Module
                              </span>
                              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(notification.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-gray-900 truncate">
                              New Call Sheet: {notification.callSheetNumber}
                            </h4>
                            <p className="text-xs text-gray-500 truncate">
                              Patient: {notification.patientName}
                            </p>
                            
                            <div className="mt-3 flex items-center justify-between">
                              {notification.status === 'processed' ? (
                                <span className="flex items-center gap-1 text-[10px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                                  <CheckCircle2 className="w-3 h-3" />
                                  PROCESSED
                                </span>
                              ) : (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onProcess(notification.callSheetNumber, notification.id);
                                    setIsOpen(false);
                                  }}
                                  className="flex items-center gap-1 text-[10px] font-bold text-[#c4263a] hover:underline"
                                >
                                  Process Claim
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                              {notification.status === 'new' && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-3 bg-gray-50 border-t border-gray-100 text-center">
                <button className="text-[10px] font-bold text-gray-400 uppercase tracking-widest hover:text-gray-600">
                  View All Activity
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
