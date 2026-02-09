import { X } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';
import type { Incident } from '@/app/utils/mockData';

interface PatientCareReportGeneratorProps {
  incident: Incident;
  claimId: string;
  onClose: () => void;
}

export function PatientCareReportGenerator({ incident, claimId, onClose }: PatientCareReportGeneratorProps) {
  const pcr = incident.patientCareReport;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Create HTML content for download
    const content = document.getElementById('pcr-content');
    if (!content) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Patient Care Report - ${incident.id}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; line-height: 1.6; }
            .header { text-align: center; border-bottom: 3px solid #dc2626; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { color: #dc2626; font-size: 24px; font-weight: bold; }
            .section { margin-bottom: 25px; page-break-inside: avoid; }
            .section-title { background: #dc2626; color: white; padding: 8px 12px; font-weight: bold; margin-bottom: 10px; }
            .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
            .info-item { margin-bottom: 10px; }
            .label { color: #666; font-size: 12px; margin-bottom: 2px; }
            .value { font-weight: 600; color: #000; }
            .list-item { padding: 6px 0; border-bottom: 1px solid #eee; }
            table { width: 100%; border-collapse: collapse; }
            th, td { padding: 10px; border: 1px solid #ddd; text-align: left; }
            th { background: #f3f4f6; font-weight: 600; }
            @media print {
              body { padding: 20px; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          ${content.innerHTML}
        </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PCR-${incident.id}-${claimId}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!pcr) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-md w-full p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Patient Care Report</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="text-gray-600">No patient care report available for this incident.</p>
          <Button onClick={onClose} className="mt-4 w-full">Close</Button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #pcr-content, #pcr-content * {
            visibility: visible;
          }
          #pcr-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Modal */}
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-lg max-w-4xl w-full my-8 max-h-[90vh] flex flex-col">
          {/* Modal Header - No Print */}
          <div className="no-print flex items-center justify-between p-6 border-b flex-shrink-0">
            <div>
              <h2 className="text-xl font-bold">Patient Care Report</h2>
              <p className="text-sm text-gray-600">Incident {incident.id} • Claim {claimId}</p>
            </div>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Report Content - Scrollable */}
          <div className="overflow-y-auto flex-1">
            <div id="pcr-content" className="p-8">
              {/* Header */}
              <div className="text-center border-b-2 border-red-600 pb-6 mb-8">
                <div className="text-red-600 text-2xl font-bold mb-2">MARS EMS</div>
                <div className="text-lg font-semibold mb-1">PATIENT CARE REPORT</div>
                <div className="text-sm text-gray-600">Emergency Medical Services</div>
              </div>

              {/* Incident & Claim Information */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  INCIDENT INFORMATION
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Incident ID</Label>
                    <p className="font-semibold">{incident.id}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Claim ID</Label>
                    <p className="font-semibold">{claimId}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Emergency Call Time</Label>
                    <p className="font-semibold">{new Date(incident.callTime).toLocaleString()}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Priority</Label>
                    <p className="font-semibold uppercase">{incident.priority}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Incident Type</Label>
                    <p className="font-semibold">{incident.type}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Ambulance</Label>
                    <p className="font-semibold">{incident.assignedAmbulance || 'N/A'}</p>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs text-gray-500">Location</Label>
                    <p className="font-semibold">{incident.location.address}</p>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs text-gray-500">Emergency Call Summary</Label>
                    <p className="text-sm bg-gray-50 p-3 rounded border border-gray-200">{incident.description}</p>
                  </div>
                </div>
              </div>

              {/* Patient Demographics */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  PATIENT DEMOGRAPHICS
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Name</Label>
                    <p className="font-semibold">{incident.patientInfo.name || 'Unknown'}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Age</Label>
                    <p className="font-semibold">{incident.patientInfo.age || 'Unknown'}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Gender</Label>
                    <p className="font-semibold">{incident.patientInfo.gender || 'Unknown'}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Membership</Label>
                    <p className="font-semibold">{incident.patientInfo.membership || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Chief Complaint & Presenting Condition */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  CHIEF COMPLAINT & ASSESSMENT
                </div>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-gray-500">Chief Complaint</Label>
                    <p className="text-sm">{pcr.chiefComplaint}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Presenting Condition</Label>
                    <p className="text-sm">{pcr.presentingCondition}</p>
                  </div>
                </div>
              </div>

              {/* Vital Signs */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  VITAL SIGNS
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Blood Pressure</Label>
                    <p className="font-semibold text-lg">{pcr.vitals.bloodPressure} mmHg</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Heart Rate</Label>
                    <p className="font-semibold text-lg">{pcr.vitals.heartRate} bpm</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Respiratory Rate</Label>
                    <p className="font-semibold text-lg">{pcr.vitals.respiratoryRate} /min</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">SpO2</Label>
                    <p className="font-semibold text-lg">{pcr.vitals.oxygenSaturation}%</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Temperature</Label>
                    <p className="font-semibold text-lg">{pcr.vitals.temperature}°C</p>
                  </div>
                  {pcr.vitals.glucoseLevel && (
                    <div>
                      <Label className="text-xs text-gray-500">Glucose</Label>
                      <p className="font-semibold text-lg">{pcr.vitals.glucoseLevel} mmol/L</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Patient History */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  PATIENT HISTORY
                </div>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-gray-500">Allergies</Label>
                    <p className="text-sm">
                      {pcr.patientHistory.allergies.length > 0
                        ? pcr.patientHistory.allergies.join(', ')
                        : 'None reported'}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Current Medications</Label>
                    <p className="text-sm">
                      {pcr.patientHistory.medications.length > 0
                        ? pcr.patientHistory.medications.join(', ')
                        : 'None reported'}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Medical Conditions</Label>
                    <p className="text-sm">
                      {pcr.patientHistory.medicalConditions.length > 0
                        ? pcr.patientHistory.medicalConditions.join(', ')
                        : 'None reported'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Physical Examination */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  PHYSICAL EXAMINATION
                </div>
                <p className="text-sm">{pcr.physicalExam}</p>
              </div>

              {/* Treatment Provided */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  TREATMENT PROVIDED
                </div>
                <ul className="list-disc list-inside space-y-1">
                  {pcr.treatmentProvided.map((treatment, idx) => (
                    <li key={idx} className="text-sm">{treatment}</li>
                  ))}
                </ul>
              </div>

              {/* Medications Administered */}
              {pcr.medicationsAdministered.length > 0 && (
                <div className="mb-6">
                  <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                    MEDICATIONS ADMINISTERED
                  </div>
                  <table className="w-full border-collapse border">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Medication</th>
                        <th className="border p-2 text-left">Dose</th>
                        <th className="border p-2 text-left">Route</th>
                        <th className="border p-2 text-left">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pcr.medicationsAdministered.map((med, idx) => (
                        <tr key={idx}>
                          <td className="border p-2">{med.medication}</td>
                          <td className="border p-2">{med.dose}</td>
                          <td className="border p-2">{med.route}</td>
                          <td className="border p-2">{med.time}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Patient Disposition */}
              <div className="mb-6">
                <div className="bg-red-600 text-white px-4 py-2 font-semibold mb-3">
                  PATIENT DISPOSITION
                </div>
                <p className="text-sm mb-4">{pcr.patientDisposition}</p>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Response Time</Label>
                    <p className="font-semibold">{pcr.responseTime}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Arrival Time</Label>
                    <p className="font-semibold">{pcr.arrivalTime}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Departure Time</Label>
                    <p className="font-semibold">{pcr.departureTime}</p>
                  </div>
                  {pcr.hospitalArrivalTime && (
                    <div>
                      <Label className="text-xs text-gray-500">Hospital Arrival</Label>
                      <p className="font-semibold">{pcr.hospitalArrivalTime}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="mt-8 pt-6 border-t text-center text-xs text-gray-500">
                <p>This is a computer-generated document from MARS EMS Management Platform</p>
                <p className="mt-1">Generated on {new Date().toLocaleString()}</p>
                <p className="mt-1">© {new Date().getFullYear()} MARS Emergency Medical Services</p>
              </div>
            </div>
          </div>

          {/* Modal Footer - No Print */}
          <div className="no-print flex items-center justify-end gap-3 p-6 border-t">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button variant="outline" onClick={handleDownload}>
              <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download HTML
            </Button>
            <Button onClick={handlePrint} className="bg-red-600 hover:bg-red-700">
              <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print Report
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}