export type VitalStatus = 'normal' | 'warning' | 'critical';

export interface VitalCheck {
  status: VitalStatus;
  message: string;
}

export type VitalType =
  | 'heartRate'
  | 'bpSystolic'
  | 'bpDiastolic'
  | 'spo2'
  | 'respiratoryRate'
  | 'gcs'
  | 'temperature';

export function checkVital(type: VitalType, value: number): VitalCheck {
  switch (type) {
    case 'heartRate':
      if (value < 40 || value > 150) return { status: 'critical', message: 'Critical — verify immediately' };
      if (value < 50 || value > 120) return { status: 'warning', message: 'Abnormal heart rate' };
      return { status: 'normal', message: 'Normal' };

    case 'bpSystolic':
      if (value < 70 || value > 180) return { status: 'critical', message: 'Critical BP — act now' };
      if (value < 90 || value > 160) return { status: 'warning', message: 'Abnormal BP' };
      return { status: 'normal', message: 'Normal' };

    case 'bpDiastolic':
      if (value < 40 || value > 120) return { status: 'critical', message: 'Critical diastolic BP' };
      if (value < 50 || value > 100) return { status: 'warning', message: 'Abnormal diastolic BP' };
      return { status: 'normal', message: 'Normal' };

    case 'spo2':
      if (value < 90) return { status: 'critical', message: 'Critical SpO2 — urgent intervention' };
      if (value < 94) return { status: 'warning', message: 'Low SpO2' };
      return { status: 'normal', message: 'Normal' };

    case 'respiratoryRate':
      if (value < 6 || value > 30) return { status: 'critical', message: 'Critical RR — airway risk' };
      if (value < 10 || value > 24) return { status: 'warning', message: 'Abnormal respiratory rate' };
      return { status: 'normal', message: 'Normal' };

    case 'gcs':
      if (value < 9) return { status: 'critical', message: 'Critical GCS — airway risk' };
      if (value < 13) return { status: 'warning', message: 'Reduced consciousness' };
      return { status: 'normal', message: 'Normal' };

    case 'temperature':
      if (value < 34 || value > 40) return { status: 'critical', message: 'Critical temperature' };
      if (value < 35 || value > 38.5) return { status: 'warning', message: 'Abnormal temperature' };
      return { status: 'normal', message: 'Normal' };

    default:
      return { status: 'normal', message: 'Normal' };
  }
}

export const VITAL_LABELS: Record<VitalType, string> = {
  heartRate: 'Heart Rate (bpm)',
  bpSystolic: 'BP Systolic (mmHg)',
  bpDiastolic: 'BP Diastolic (mmHg)',
  spo2: 'SpO2 (%)',
  respiratoryRate: 'Respiratory Rate (/min)',
  gcs: 'GCS (3–15)',
  temperature: 'Temperature (°C)',
};

export const VITAL_RANGES: Record<VitalType, string> = {
  heartRate: '50–120 bpm',
  bpSystolic: '90–160 mmHg',
  bpDiastolic: '50–100 mmHg',
  spo2: '≥94%',
  respiratoryRate: '10–24 /min',
  gcs: '13–15',
  temperature: '35–38.5°C',
};
