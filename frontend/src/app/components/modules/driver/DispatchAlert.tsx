import { AlertTriangle, MapPin, Clock, User, Phone, X } from 'lucide-react';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent } from '@/app/components/ui/card';
import type { Incident } from '@/app/utils/mockData';
import { useEffect, useState } from 'react';

interface DispatchAlertProps {
  incident: Incident;
  onAccept: () => void;
  onReject: () => void;
}

export function DispatchAlert({ incident, onAccept, onReject }: DispatchAlertProps) {
  const [timeRemaining, setTimeRemaining] = useState(60); // 60 seconds to respond
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (timeRemaining <= 0) {
      setIsExpired(true);
      return;
    }

    const timer = setInterval(() => {
      setTimeRemaining((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining]);

  useEffect(() => {
    if (isExpired) {
      // Auto-escalate after timeout
      const timeout = setTimeout(() => {
        onReject();
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [isExpired, onReject]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-600';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      default: return 'bg-green-600';
    }
  };

  const getPriorityRingColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'ring-red-600';
      case 'high': return 'ring-orange-500';
      case 'medium': return 'ring-yellow-500';
      default: return 'ring-green-600';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
      {/* Pulsing background for critical incidents */}
      {incident.priority === 'critical' && (
        <div className="absolute inset-0 bg-red-600 opacity-20 animate-pulse" />
      )}

      <div className="relative w-full max-w-lg">
        {/* Alert Card */}
        <Card className={`border-4 ${getPriorityRingColor(incident.priority)} shadow-2xl`}>
          <CardContent className="p-6 space-y-6">
            {/* Header with priority badge */}
            <div className="text-center space-y-3">
              <div className={`h-20 w-20 rounded-full ${getPriorityColor(incident.priority)} mx-auto flex items-center justify-center animate-bounce`}>
                <AlertTriangle className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-2xl font-bold">NEW DISPATCH</h1>
              <Badge className={`${getPriorityColor(incident.priority)} text-white text-lg px-4 py-1`}>
                {incident.priority.toUpperCase()} PRIORITY
              </Badge>
            </div>

            {/* Incident Details */}
            <div className="space-y-4 bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-sm text-gray-600 mb-1">Incident Type</p>
                <p className="text-xl font-bold">{incident.type}</p>
                <p className="text-sm text-gray-500">{incident.id}</p>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-gray-600">Location</p>
                  <p className="font-semibold">{incident.location.address}</p>
                </div>
              </div>

              {incident.patientInfo?.name && (
                <div className="flex items-start gap-3">
                  <User className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Patient Information</p>
                    <p className="font-semibold">{incident.patientInfo.name}</p>
                    <p className="text-sm text-gray-600">
                      {incident.patientInfo.age} yrs • {incident.patientInfo.gender}
                    </p>
                    {incident.patientInfo.membership && (
                      <p className="text-xs text-gray-500 mt-1">{incident.patientInfo.membership}</p>
                    )}
                  </div>
                </div>
              )}

              {incident.notes && (
                <div className="pt-3 border-t">
                  <p className="text-sm text-gray-600 mb-1">Dispatch Notes</p>
                  <p className="text-sm font-medium">{incident.notes}</p>
                </div>
              )}

              <div className="flex items-center gap-3 pt-3 border-t">
                <Clock className="h-5 w-5 text-gray-600" />
                <div className="flex-1">
                  <p className="text-sm text-gray-600">Call Time</p>
                  <p className="font-semibold">{new Date(incident.callTime).toLocaleTimeString()}</p>
                </div>
              </div>
            </div>

            {/* Timer */}
            <div className="text-center">
              <div className={`text-4xl font-bold ${timeRemaining <= 10 ? 'text-red-600 animate-pulse' : 'text-gray-900'}`}>
                {timeRemaining}s
              </div>
              <p className="text-sm text-gray-600 mt-1">
                {isExpired ? 'Escalating to dispatch...' : 'Time to respond'}
              </p>
            </div>

            {/* Action Buttons - Large touch targets */}
            {!isExpired && (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={onReject}
                  className="h-16 text-base border-2"
                  disabled={isExpired}
                >
                  <X className="mr-2 h-5 w-5" />
                  Decline
                </Button>
                <Button
                  onClick={onAccept}
                  className="h-16 text-base bg-green-600 hover:bg-green-700"
                  disabled={isExpired}
                >
                  <Phone className="mr-2 h-5 w-5" />
                  Accept
                </Button>
              </div>
            )}

            {isExpired && (
              <div className="text-center text-red-600 font-semibold">
                No response - escalating to dispatch
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contact Dispatch Button */}
        <div className="text-center mt-4">
          <button className="text-white text-sm underline">
            Contact Dispatch Control
          </button>
        </div>
      </div>
    </div>
  );
}
