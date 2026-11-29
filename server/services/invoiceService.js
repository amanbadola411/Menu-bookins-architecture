const PDFDocument = require('pdfkit');

/**
 * Generates a royal black & gold PDF invoice / receipt stream for an order
 * @param {Object} order - Full order object with items
 * @param {stream.Writable} outputStream - Stream to pipe PDF bytes into
 */
function generateOrderInvoice(order, outputStream) {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    info: {
      Title: `Receipt - ${order.booking_reference}`,
      Author: 'Bistro Bella',
      Subject: 'Restaurant Dining & Takeaway Receipt',
      Keywords: 'Bistro Bella, Invoice, Receipt, Restaurant'
    }
  });

  doc.pipe(outputStream);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 36;

  // 1. Decorative Double Golden Border
  doc.rect(margin, margin, pageWidth - (margin * 2), pageHeight - (margin * 2))
     .lineWidth(1.5)
     .strokeColor('#d97706')
     .stroke();

  doc.rect(margin + 4, margin + 4, pageWidth - (margin * 2) - 8, pageHeight - (margin * 2) - 8)
     .lineWidth(0.5)
     .strokeColor('#f59e0b')
     .stroke();

  let y = margin + 25;

  // 2. Header Banner
  doc.fontSize(22)
     .font('Helvetica-Bold')
     .fillColor('#09090b')
     .text('BISTRO BELLA', margin + 20, y, { align: 'center', letterSpacing: 2 });

  y += 24;
  doc.fontSize(9)
     .font('Helvetica')
     .fillColor('#b45309')
     .text('ARTISANAL ROYAL INDIAN KITCHEN & DINING', { align: 'center', letterSpacing: 1 });

  y += 14;
  doc.fontSize(8)
     .font('Helvetica')
     .fillColor('#52525b')
     .text('42 Heritage Promenade, Connaught Place, Central Delhi, New Delhi 110001, India', { align: 'center' });

  y += 11;
  doc.text('Phone: +91 98765 43210  |  Email: orders@bistrobella.com  |  Web: www.bistrobella.com', { align: 'center' });

  y += 11;
  doc.fontSize(7.5)
     .fillColor('#71717a')
     .text('FSSAI Lic. No: 13324001000842   •   GSTIN: 07AAAAZ9999Z1Z5', { align: 'center' });

  y += 16;
  // Gold dividing line
  doc.moveTo(margin + 20, y)
     .lineTo(pageWidth - margin - 20, y)
     .lineWidth(1)
     .strokeColor('#d97706')
     .stroke();

  y += 15;

  // 3. Invoice & Customer Details Block
  const leftX = margin + 25;
  const rightX = pageWidth / 2 + 10;

  doc.fontSize(12)
     .font('Helvetica-Bold')
     .fillColor('#09090b')
     .text('TAX INVOICE / RECEIPT', leftX, y);

  y += 18;

  // Left Column: Customer details
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#b45309').text('BILLED TO:', leftX, y);
  doc.font('Helvetica-Bold').fillColor('#18181b').text(order.customer_name || 'Guest Customer', leftX, y + 12);
  doc.font('Helvetica').fillColor('#52525b').text(`Phone: ${order.customer_phone || 'N/A'}`, leftX, y + 24);
  doc.text(`Email: ${order.customer_email || 'N/A'}`, leftX, y + 36);

  // Right Column: Order Reference and Timestamps
  const orderTypeLabel = order.order_type === 'dine_in'
    ? (order.table_number ? `Dine-In (Table ${order.table_number})` : 'Dine-In Table')
    : 'Takeaway / Counter Pickup';
  const orderDate = order.created_at ? new Date(order.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : new Date().toLocaleString();

  doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#b45309').text('ORDER REFERENCE:', rightX, y);
  doc.font('Helvetica-Bold').fillColor('#09090b').text(order.booking_reference, rightX, y + 12);
  doc.font('Helvetica').fillColor('#52525b').text(`Date & Time: ${orderDate}`, rightX, y + 24);
  doc.text(`Fulfillment: ${orderTypeLabel}`, rightX, y + 36);
  doc.text(`Status: ${(order.status || 'confirmed').toUpperCase()}`, rightX, y + 48);

  y += 66;

  // 4. Table Header
  const tableX = margin + 20;
  const tableWidth = pageWidth - (margin * 2) - 40;
  const colX = {
    sno: tableX + 8,
    name: tableX + 35,
    qty: tableX + 270,
    price: tableX + 330,
    subtotal: tableX + 410
  };

  doc.rect(tableX, y, tableWidth, 20)
     .fillColor('#18181b')
     .fill();

  doc.fontSize(8)
     .font('Helvetica-Bold')
     .fillColor('#ffffff')
     .text('#', colX.sno, y + 6)
     .text('ITEM DESCRIPTION', colX.name, y + 6)
     .text('QTY', colX.qty, y + 6)
     .text('PRICE (INR)', colX.price, y + 6)
     .text('AMOUNT (INR)', colX.subtotal, y + 6);

  y += 20;

  // 5. Table Rows
  const items = order.items || [];
  doc.font('Helvetica').fontSize(8.5);

  items.forEach((item, index) => {
    const isEven = index % 2 === 0;
    if (isEven) {
      doc.rect(tableX, y, tableWidth, 20)
         .fillColor('#f8fafc')
         .fill();
    }

    const unitPrice = Number(item.unit_price || item.price || 0).toFixed(2);
    const quantity = item.quantity || 1;
    const subtotal = Number(item.subtotal || (unitPrice * quantity)).toFixed(2);

    doc.fillColor('#18181b')
       .text(String(index + 1), colX.sno, y + 6)
       .text(item.dish_name || item.name || 'Dish Item', colX.name, y + 6, { width: 230, lineBreak: false })
       .text(String(quantity), colX.qty, y + 6)
       .text(`Rs. ${unitPrice}`, colX.price, y + 6)
       .text(`Rs. ${subtotal}`, colX.subtotal, y + 6);

    y += 20;
  });

  // Table bottom border
  doc.moveTo(tableX, y)
     .lineTo(tableX + tableWidth, y)
     .lineWidth(0.8)
     .strokeColor('#e2e8f0')
     .stroke();

  y += 12;

  // 6. Special Cooking Notes (if provided)
  if (order.special_notes && order.special_notes.trim()) {
    doc.fontSize(8)
       .font('Helvetica-Bold')
       .fillColor('#b45309')
       .text('SPECIAL COOKING INSTRUCTIONS:', tableX, y);
    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#52525b')
       .text(order.special_notes.trim(), tableX, y + 10, { width: 280 });
  }

  // 7. Totals Summary Box (Right aligned)
  const summaryX = pageWidth / 2 + 40;
  const totalAmount = Number(order.total_amount || 0);
  const taxRate = 0.05; // 5% GST (2.5% CGST + 2.5% SGST standard Indian restaurant tax)
  const subtotalBeforeTax = totalAmount / (1 + taxRate);
  const totalTax = totalAmount - subtotalBeforeTax;
  const cgst = totalTax / 2;
  const sgst = totalTax / 2;

  let sumY = y;
  doc.fontSize(8.5).font('Helvetica');

  doc.fillColor('#52525b').text('Subtotal (Net):', summaryX, sumY);
  doc.fillColor('#18181b').text(`Rs. ${subtotalBeforeTax.toFixed(2)}`, summaryX + 110, sumY, { align: 'right', width: 60 });
  sumY += 14;

  doc.fillColor('#52525b').text('CGST (2.5%):', summaryX, sumY);
  doc.fillColor('#18181b').text(`Rs. ${cgst.toFixed(2)}`, summaryX + 110, sumY, { align: 'right', width: 60 });
  sumY += 14;

  doc.fillColor('#52525b').text('SGST (2.5%):', summaryX, sumY);
  doc.fillColor('#18181b').text(`Rs. ${sgst.toFixed(2)}`, summaryX + 110, sumY, { align: 'right', width: 60 });
  sumY += 16;

  // Total Divider
  doc.moveTo(summaryX, sumY)
     .lineTo(summaryX + 170, sumY)
     .lineWidth(1)
     .strokeColor('#d97706')
     .stroke();
  sumY += 6;

  // Grand Total Highlight
  doc.rect(summaryX - 5, sumY - 2, 180, 24)
     .fillColor('#fef3c7')
     .fill();

  doc.fontSize(10)
     .font('Helvetica-Bold')
     .fillColor('#92400e')
     .text('TOTAL AMOUNT:', summaryX, sumY + 4);

  doc.fontSize(11)
     .fillColor('#09090b')
     .text(`Rs. ${totalAmount.toFixed(2)}`, summaryX + 90, sumY + 4, { align: 'right', width: 80 });

  sumY += 35;

  // 8. Footer Notes
  const footerY = pageHeight - margin - 50;

  doc.moveTo(margin + 20, footerY)
     .lineTo(pageWidth - margin - 20, footerY)
     .lineWidth(0.5)
     .strokeColor('#d97706')
     .stroke();

  doc.fontSize(8)
     .font('Helvetica-Bold')
     .fillColor('#09090b')
     .text('Thank you for dining with Bistro Bella!', margin + 20, footerY + 8, { align: 'center' });

  doc.fontSize(7)
     .font('Helvetica')
     .fillColor('#71717a')
     .text('Prepared fresh to order. Please consume within 20 minutes of pickup to enjoy peak royal flavor and temperature.', { align: 'center' });

  doc.text('This is a verified computer-generated tax invoice. No physical signature required.', { align: 'center' });

  doc.end();
}

module.exports = { generateOrderInvoice };
