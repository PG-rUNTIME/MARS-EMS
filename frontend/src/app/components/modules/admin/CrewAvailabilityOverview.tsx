import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import {
  UserCheck,
  UserX,
  Calendar,
  AlertTriangle,
  Users,
  Building,
  Shield,
  TrendingUp,
  Clock,
} from 'lucide-react';

interface BaseAvailability {
  base: string;
  onDuty: number;
  offDuty: number;
  onLeave: number;
  total: number;
  skillMix: {
    doctors: number;
    paramedics: number;
    emts: number;
    drivers: number;
  };
  alerts: string[];
}

const mockBaseData: BaseAvailability[] = [
  {
    base: 'Harare Central',
    onDuty: 8,
    offDuty: 4,
    onLeave: 1,
    total: 13,
    skillMix: {
      doctors: 2,
      paramedics: 3,
      emts: 2,
      drivers: 1,
    },
    alerts: [],
  },
  {
    base: 'Bulawayo',
    onDuty: 4,
    offDuty: 6,
    onLeave: 0,
    total: 10,
    skillMix: {
      doctors: 1,
      paramedics: 2,
      emts: 1,
      drivers: 0,
    },
    alerts: ['No drivers on duty'],
  },
  {
    base: 'Chitungwiza',
    onDuty: 3,
    offDuty: 4,
    onLeave: 1,
    total: 8,
    skillMix: {
      doctors: 0,
      paramedics: 1,
      emts: 2,
      drivers: 0,
    },
    alerts: ['No doctors on duty', 'Low coverage'],
  },
];

export function CrewAvailabilityOverview() {
  const totalOnDuty = mockBaseData.reduce((acc, base) => acc + base.onDuty, 0);
  const totalOffDuty = mockBaseData.reduce((acc, base) => acc + base.offDuty, 0);
  const totalOnLeave = mockBaseData.reduce((acc, base) => acc + base.onLeave, 0);
  const totalCrew = mockBaseData.reduce((acc, base) => acc + base.total, 0);
  const totalAlerts = mockBaseData.reduce((acc, base) => acc + base.alerts.length, 0);

  const coveragePercentage = Math.round((totalOnDuty / totalCrew) * 100);

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Crew</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold">{totalCrew}</span>
              <Users className="h-8 w-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">On Duty</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold text-green-600">{totalOnDuty}</span>
              <UserCheck className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Off Duty</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold text-gray-600">{totalOffDuty}</span>
              <UserX className="h-8 w-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">On Leave</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold text-blue-600">{totalOnLeave}</span>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className={totalAlerts > 0 ? 'border-red-200 bg-red-50' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Coverage Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className={`text-3xl font-bold ${totalAlerts > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                {totalAlerts}
              </span>
              <AlertTriangle className={`h-8 w-8 ${totalAlerts > 0 ? 'text-red-600' : 'text-gray-600'}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Coverage Percentage */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Overall Coverage Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{coveragePercentage}%</span>
              <Badge className={
                coveragePercentage >= 60 ? 'bg-green-100 text-green-800' :
                coveragePercentage >= 40 ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }>
                {coveragePercentage >= 60 ? 'Optimal' : coveragePercentage >= 40 ? 'Adequate' : 'Low'}
              </Badge>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className={`h-3 rounded-full ${
                  coveragePercentage >= 60 ? 'bg-green-600' :
                  coveragePercentage >= 40 ? 'bg-yellow-600' :
                  'bg-red-600'
                }`}
                style={{ width: `${coveragePercentage}%` }}
              />
            </div>
            <p className="text-sm text-gray-600">
              {totalOnDuty} out of {totalCrew} crew members currently on duty
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Base-by-Base Breakdown */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Base Coverage Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mockBaseData.map((base) => {
            const baseCoverage = Math.round((base.onDuty / base.total) * 100);
            const hasAlerts = base.alerts.length > 0;

            return (
              <Card key={base.base} className={hasAlerts ? 'border-red-300' : ''}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      {base.base}
                    </CardTitle>
                    {hasAlerts && (
                      <Badge className="bg-red-100 text-red-800">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {base.alerts.length} Alert{base.alerts.length > 1 ? 's' : ''}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Coverage Bar */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Coverage</span>
                      <span className="text-sm font-bold">{baseCoverage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          baseCoverage >= 60 ? 'bg-green-600' :
                          baseCoverage >= 40 ? 'bg-yellow-600' :
                          'bg-red-600'
                        }`}
                        style={{ width: `${baseCoverage}%` }}
                      />
                    </div>
                  </div>

                  {/* Duty Status Breakdown */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <UserCheck className="h-4 w-4 text-green-600" />
                        <span className="text-lg font-bold text-green-600">{base.onDuty}</span>
                      </div>
                      <p className="text-xs text-gray-600">On Duty</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <UserX className="h-4 w-4 text-gray-600" />
                        <span className="text-lg font-bold text-gray-600">{base.offDuty}</span>
                      </div>
                      <p className="text-xs text-gray-600">Off Duty</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Calendar className="h-4 w-4 text-blue-600" />
                        <span className="text-lg font-bold text-blue-600">{base.onLeave}</span>
                      </div>
                      <p className="text-xs text-gray-600">On Leave</p>
                    </div>
                  </div>

                  {/* Skill Mix */}
                  <div className="border-t pt-3">
                    <p className="text-xs text-gray-500 font-medium mb-2 flex items-center gap-1">
                      <Shield className="h-3 w-3" />
                      ON-DUTY SKILL MIX
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Doctors:</span>
                        <span className="font-semibold">{base.skillMix.doctors}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Paramedics:</span>
                        <span className="font-semibold">{base.skillMix.paramedics}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">EMTs:</span>
                        <span className="font-semibold">{base.skillMix.emts}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Drivers:</span>
                        <span className="font-semibold">{base.skillMix.drivers}</span>
                      </div>
                    </div>
                  </div>

                  {/* Alerts */}
                  {hasAlerts && (
                    <div className="border-t pt-3">
                      <div className="space-y-1">
                        {base.alerts.map((alert, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-xs text-red-600">
                            <AlertTriangle className="h-3 w-3" />
                            <span>{alert}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Important Notice */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-blue-900 mb-1">Read-Only View</p>
              <p className="text-blue-800">
                This is a governance and readiness overview. For real-time crew assignment to live incidents, 
                please refer to the Dispatcher Dashboard. Admin users cannot dispatch crews to active emergencies.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
