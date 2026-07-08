import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Claim } from '../types';

export const generateClaimPDF = (claim: Claim) => {
  const doc = new jsPDF();
  const primaryColor = [10, 29, 55]; // mars-navy #0a1d37
  const accentColor = [196, 38, 58]; // mars-accent #c4263a

  // Header
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('MARS', 20, 25);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('CLAIMS PROCESSING SYSTEM', 20, 32);
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.text(`CLAIM #${claim.claimNumber || claim.callSheetNumber || 'N/A'}`, 190, 25, { align: 'right' });
  doc.text(`STATUS: ${(claim.status || 'Pending').toUpperCase()}`, 190, 32, { align: 'right' });

  // Patient Info Section
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Patient Information', 20, 55);
  
  doc.setDrawColor(230, 230, 230);
  doc.line(20, 58, 190, 58);

  const patientData = [
    ['MARS Claim No.', claim.claimNumber || 'N/A'],
    ['Patient Name', claim.patientName || 'N/A'],
    ['Medical Aid No.', claim.medicalAidNumber || 'N/A'],
    ['Treatment Date', claim.treatmentDate ? claim.treatmentDate.split('T')[0] : 'N/A'],
    ['Call Sheet No.', claim.callSheetNumber || 'N/A'],
    ['Incident ID', claim.incidentId || 'N/A'],
  ];

  autoTable(doc, {
    startY: 62,
    head: [],
    body: patientData,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40 } },
    margin: { left: 20 }
  });

  // Claim Details Section
  const currentY = ((doc as any).lastAutoTable?.finalY || 100) + 15;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Claim Details', 20, currentY);
  doc.line(20, currentY + 3, 190, currentY + 3);

  const claimDetails = [
    ['Diagnostic Codes', Array.isArray(claim.diagnosticCodes) ? claim.diagnosticCodes.join(', ') : 'N/A'],
    ['Distance (KM)', `${claim.distanceKm || 0} km`],
    ['Total Amount', `$${(claim.totalAmount || 0).toFixed(2)}`],
  ];

  autoTable(doc, {
    startY: currentY + 7,
    head: [],
    body: claimDetails,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40 } },
    margin: { left: 20 }
  });

  // Digital Verification Section
  const verificationY = ((doc as any).lastAutoTable?.finalY || 150) + 20;
  doc.setFillColor(245, 245, 240);
  doc.rect(20, verificationY, 170, 60, 'F');
  
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Digital Verification', 25, verificationY + 10);

  if (claim.signature) {
    try {
      doc.addImage(claim.signature, 'PNG', 25, verificationY + 15, 40, 20);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.text('Digitally Signed', 25, verificationY + 38);
    } catch (e) {
      doc.text('[Signature Image Error]', 25, verificationY + 25);
    }
  }

  if (claim.digitalStamp) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`MARS Claim No: ${claim.digitalStamp.claimNumber}`, 80, verificationY + 12);
    doc.text(`Stamped By: ${claim.digitalStamp.stampedBy}`, 80, verificationY + 20);
    doc.text(`Stamped At: ${new Date(claim.digitalStamp.stampedAt).toLocaleString()}`, 80, verificationY + 28);
    
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(`Verification Hash: ${claim.digitalStamp.hash}`, 80, verificationY + 36);
  }

  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('This is a digitally generated claim document from the MARS Claims Processing System.', 105, pageHeight - 15, { align: 'center' });
  doc.text(`Generated on ${new Date().toLocaleString()}`, 105, pageHeight - 10, { align: 'center' });

  doc.save(`MARS_Claim_${claim.claimNumber || claim.callSheetNumber}.pdf`);
};
