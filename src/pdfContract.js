import jsPDF from 'jspdf';

// ============= مولد العقود =============

export function generateContractPDF(booking, agency, lang = 'french') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // الأبعاد
  const pageWidth = 210;
  const margin = 15;
  let y = 20;

  // ============= الرأس =============
  // خلفية الرأس
  doc.setFillColor(245, 158, 11); // amber-500
  doc.rect(0, 0, pageWidth, 30, 'F');
  
  // العنوان
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('CONTRAT DE LOCATION', pageWidth / 2, 15, { align: 'center' });
  
  // الوكالة
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(agency.name || 'Karya Agency', pageWidth / 2, 23, { align: 'center' });

  y = 45;
  doc.setTextColor(0, 0, 0);

  // ============= رقم العقد + التاريخ =============
  doc.setFillColor(253, 246, 178); // amber-100
  doc.rect(margin, y, pageWidth - 2 * margin, 12, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Contrat N°: ${booking.id?.substring(0, 8).toUpperCase() || '000000'}`, margin + 5, y + 8);
  doc.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, pageWidth - margin - 5, y + 8, { align: 'right' });

  y += 20;

  // ============= معلومات الوكالة =============
  doc.setFillColor(41, 37, 36); // stone-800
  doc.rect(margin, y, pageWidth - 2 * margin, 8, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('AGENCE DE LOCATION', margin + 3, y + 5.5);
  
  y += 12;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  doc.text(`Nom: ${agency.name || ''}`, margin + 3, y);
  y += 6;
  doc.text(`Email: ${agency.email || ''}`, margin + 3, y);
  y += 6;
  if (agency.phone) {
    doc.text(`Tel: ${agency.phone}`, margin + 3, y);
    y += 6;
  }
  if (agency.city) {
    doc.text(`Ville: ${agency.city}`, margin + 3, y);
    y += 6;
  }

  y += 5;

  // ============= معلومات الزبون =============
  doc.setFillColor(41, 37, 36);
  doc.rect(margin, y, pageWidth - 2 * margin, 8, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('LOCATAIRE (CLIENT)', margin + 3, y + 5.5);
  
  y += 12;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  doc.text(`Nom: ${booking.clients?.name || ''}`, margin + 3, y);
  y += 6;
  doc.text(`Tel: ${booking.clients?.phone || ''}`, margin + 3, y);
  y += 6;
  if (booking.clients?.email) {
    doc.text(`Email: ${booking.clients.email}`, margin + 3, y);
    y += 6;
  }
  if (booking.clients?.cin) {
    doc.text(`CIN: ${booking.clients.cin}`, margin + 3, y);
    y += 6;
  }

  y += 5;

  // ============= معلومات السيارة =============
  doc.setFillColor(41, 37, 36);
  doc.rect(margin, y, pageWidth - 2 * margin, 8, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('VEHICULE LOUE', margin + 3, y + 5.5);
  
  y += 12;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  doc.text(`Modele: ${booking.cars?.name || ''}`, margin + 3, y);
  y += 6;
  doc.text(`Plaque: ${booking.cars?.plate || ''}`, margin + 3, y);
  y += 6;
  if (booking.cars?.year) {
    doc.text(`Annee: ${booking.cars.year}`, margin + 3, y);
    y += 6;
  }
  if (booking.cars?.fuel) {
    doc.text(`Carburant: ${booking.cars.fuel}`, margin + 3, y);
    y += 6;
  }

  y += 5;

  // ============= تفاصيل الكراء =============
  doc.setFillColor(245, 158, 11);
  doc.rect(margin, y, pageWidth - 2 * margin, 8, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('DETAILS DE LA LOCATION', margin + 3, y + 5.5);
  
  y += 12;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  doc.text(`Date de debut: ${booking.start_date}`, margin + 3, y);
  y += 6;
  doc.text(`Date de fin: ${booking.end_date}`, margin + 3, y);
  y += 6;
  doc.text(`Duree: ${booking.total_days} jour(s)`, margin + 3, y);
  y += 6;

  // المجموع - واضح و بارز
  doc.setFillColor(253, 246, 178);
  doc.rect(margin, y, pageWidth - 2 * margin, 12, 'F');
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(180, 83, 9); // amber-700
  doc.text(`MONTANT TOTAL: ${booking.total_amount} DH`, pageWidth / 2, y + 8, { align: 'center' });

  y += 18;

  // ============= الشروط =============
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('CONDITIONS GENERALES:', margin, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  
  const conditions = [
    "1. Le locataire s'engage a restituer le vehicule dans l'etat ou il a ete recu.",
    "2. Le carburant est a la charge du locataire.",
    "3. En cas de retard, des frais supplementaires de 20% par jour seront appliques.",
    "4. Le locataire est responsable de toute infraction au code de la route.",
    "5. L'agence n'est pas responsable des objets laisses dans le vehicule.",
    "6. Une caution est exigee au depart et restituee au retour.",
    "7. Tout litige sera regle conformement a la loi marocaine."
  ];

  conditions.forEach(condition => {
    doc.text(condition, margin, y);
    y += 4;
  });

  y += 8;

  // ============= التوقيعات =============
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text("Signature de l'agence:", margin, y);
  doc.text('Signature du client:', pageWidth - margin - 50, y);
  
  y += 5;
  // خطوط للتوقيع
  doc.line(margin, y + 15, margin + 60, y + 15);
  doc.line(pageWidth - margin - 60, y + 15, pageWidth - margin, y + 15);

  // ============= التذييل =============
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(120, 113, 108); // stone-500
  doc.text('Document genere par Karya - karya.ma', pageWidth / 2, 285, { align: 'center' });
  doc.text(`${new Date().toLocaleString('fr-FR')}`, pageWidth / 2, 290, { align: 'center' });

  // ============= التنزيل =============
  const filename = `Contrat_${booking.clients?.name || 'Client'}_${booking.start_date}.pdf`;
  doc.save(filename);
}