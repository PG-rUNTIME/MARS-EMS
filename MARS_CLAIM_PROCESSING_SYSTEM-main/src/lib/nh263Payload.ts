import { Claim } from '../types';

/** NH263 datetime format: yyyyMMddHHmmss */
export function toNh263DateTime(isoOrDate?: string | null): string {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return formatNh263(now);
  }
  return formatNh263(d);
}

function formatNh263(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`
  );
}

export function buildNh263ClaimPayload(claim: Claim): Record<string, unknown> {
  const txNumber = `TX-${claim.id}-${Date.now()}`;
  const claimNum = claim.claimNumber || `CLM-${claim.incidentId || claim.id}`;
  const claimDateTime = toNh263DateTime(claim.treatmentDate || claim.createdAt);
  const gross = claim.totalAmount || 0;

  const services = (claim.procedures || []).map((proc, idx) => ({
    lineNumber: idx + 1,
    serviceType: 'AMB',
    serviceCode: proc.slice(0, 20),
    serviceDescription: proc,
    quantity: 1,
    grossAmount: 0,
    nettAmount: 0,
  }));

  if (claim.distanceKm && claim.distanceKm > 0 && services.length === 0) {
    services.push({
      lineNumber: 1,
      serviceType: 'AMB',
      serviceCode: 'KM',
      serviceDescription: `Ambulance transport ${claim.distanceKm} km`,
      quantity: claim.distanceKm,
      grossAmount: gross,
      nettAmount: gross,
    });
  }

  const nameParts = (claim.patientName || 'Unknown Patient').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Unknown';
  const surname = nameParts.length > 1 ? nameParts.slice(1).join(' ') : firstName;

  return {
    transaction: {
      versionNumber: '2.1',
      type: 'CL',
      number: txNumber,
      softwareIdentifier: 'MARS',
      dateTime: claimDateTime,
      testClaimIndicator: 'Y',
      countryISOCode: 'ZW',
    },
    provider: {
      role: 'SP',
      practiceName: 'MARS Ambulance',
    },
    patient: {
      dependantCode: claim.medicalAidSuffix || '01',
      newBornIndicator: 'N',
      personal: {
        surname,
        firstName,
        Gender: 'U',
      },
    },
    claimHeader: {
      claimNumber: claimNum,
      claimDateTime,
      totalServices: services.length,
      totalConsumables: (claim.equipmentUsed || []).length,
      whomToPay: 'P',
      inHospitalIndicator: 'N',
      authorisation: [],
      message: claim.incidentId
        ? [{ type: 'N', text: `MARS ticket ${claim.incidentId}` }]
        : [],
      totalValues: {
        grossAmount: gross,
        NettAmount: gross,
        patientPayAmount: 0,
        settledAmount: 0,
      },
    },
    service: services,
  };
}
