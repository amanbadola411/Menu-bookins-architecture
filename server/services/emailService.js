const nodemailer = require('nodemailer');
const { db } = require('../config/database');

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      auth: { user, pass }
    });
  }
  return null;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailContent(booking, items) {
  const adminBaseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const adminOrderUrl = `${adminBaseUrl}/admin/dashboard?highlight=${encodeURIComponent(booking.booking_reference)}`;

  const orderTypeFormatted = escapeHtml((booking.order_type || 'pickup').toUpperCase());

  const itemsHtml = items.map(item => `
    <tr style="border-bottom: 1px solid #e5e7eb;">
      <td style="padding: 10px; font-weight: 500;">${escapeHtml(item.dish_name_at_booking)}</td>
      <td style="padding: 10px; text-align: center;">${Number(item.quantity) || 1}</td>
      <td style="padding: 10px; text-align: right;">₹${Number(item.unit_price_at_booking).toFixed(2)}</td>
      <td style="padding: 10px; text-align: right; font-weight: 600;">₹${Number(item.subtotal).toFixed(2)}</td>
    </tr>
  `).join('');

  const itemsText = items.map(i =>
    `- ${i.dish_name_at_booking} x ${i.quantity} @ ₹${Number(i.unit_price_at_booking).toFixed(2)} = ₹${Number(i.subtotal).toFixed(2)}`
  ).join('\n');

  const subject = `🔥 New Online Order [${orderTypeFormatted}]: ${escapeHtml(booking.booking_reference)} - ${escapeHtml(booking.customer_name)} (₹${Number(booking.total_amount).toFixed(2)})`;

  const textBody = `
New Online Order Placed!
Reference: ${booking.booking_reference}
Order Type: ${orderTypeFormatted}
Customer: ${booking.customer_name}
Email: ${booking.customer_email}
Phone: ${booking.customer_phone || 'N/A'}
Schedule / Time: ${booking.requested_date} at ${booking.requested_time}
Special Notes: ${booking.special_notes || 'None'}

Ordered Dishes:
${itemsText}

Total Amount: ₹${Number(booking.total_amount).toFixed(2)}

Manage this order in the Kitchen Console:
${adminOrderUrl}
  `.trim();

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 20px; color: #1f2937; }
    .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: #1c1917; color: #ffffff; padding: 24px; text-align: center; }
    .header h1 { margin: 0; font-size: 22px; font-weight: 600; }
    .badge { display: inline-block; padding: 4px 12px; background: #ea580c; color: #fff; font-weight: 700; border-radius: 9999px; font-size: 12px; margin-top: 10px; }
    .content { padding: 24px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 20px; }
    .info-item { font-size: 13px; }
    .info-label { color: #6b7280; font-weight: 500; }
    .info-val { font-weight: 600; color: #111827; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th { background: #f3f4f6; padding: 10px; text-align: left; font-size: 12px; text-transform: uppercase; color: #4b5563; }
    .total-box { margin-top: 16px; text-align: right; font-size: 18px; font-weight: bold; color: #111827; border-top: 2px solid #e5e7eb; padding-top: 12px; }
    .btn-wrap { text-align: center; margin-top: 28px; }
    .btn { display: inline-block; background: #ea580c; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; }
    .footer { text-align: center; padding: 16px; font-size: 12px; color: #9ca3af; border-top: 1px solid #f3f4f6; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>New Customer Online Order Received</h1>
      <p style="margin: 6px 0 0; color: #fbbf24; font-weight: 600;">Type: ${orderTypeFormatted}</p>
      <div class="badge">Reference: ${escapeHtml(booking.booking_reference)}</div>
    </div>
    <div class="content">
      <div class="info-grid">
        <div class="info-item"><span class="info-label">Customer:</span> <span class="info-val">${escapeHtml(booking.customer_name)}</span></div>
        <div class="info-item"><span class="info-label">Phone:</span> <span class="info-val">${escapeHtml(booking.customer_phone || 'N/A')}</span></div>
        <div class="info-item"><span class="info-label">Email:</span> <span class="info-val">${escapeHtml(booking.customer_email)}</span></div>
        <div class="info-item"><span class="info-label">Status:</span> <span class="info-val">${escapeHtml(String(booking.status).toUpperCase())}</span></div>
        <div class="info-item"><span class="info-label">Date/Time:</span> <span class="info-val">${escapeHtml(booking.requested_date)} (${escapeHtml(booking.requested_time)})</span></div>
        <div class="info-item"><span class="info-label">Payment:</span> <span class="info-val">${escapeHtml((booking.payment_method || 'Cash at Counter').replace(/_/g, ' ').toUpperCase())}</span></div>
      </div>

      ${booking.special_notes ? `
        <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 4px; margin-bottom: 20px; font-size: 13px;">
          <strong>Customer Notes / Instructions:</strong> ${escapeHtml(booking.special_notes)}
        </div>
      ` : ''}

      <h3 style="margin: 0 0 8px; font-size: 16px; color: #111827;">Ordered Dishes (Snapshot)</h3>
      <table>
        <thead>
          <tr>
            <th>Dish</th>
            <th style="text-align: center;">Qty</th>
            <th style="text-align: right;">Unit Price</th>
            <th style="text-align: right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="total-box">
        Total Bill: ₹${Number(booking.total_amount).toFixed(2)}
      </div>

      <div class="btn-wrap">
        <a href="${adminOrderUrl}" class="btn" target="_blank">Open Order in Admin Console</a>
      </div>
    </div>
    <div class="footer">
      Automated Order Notification System • Bistro Bella
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, textBody, htmlBody };
}

async function sendBookingNotification(booking, items) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || 'admin@restaurant.com';
  const from = process.env.SMTP_FROM || '"Bistro Bella Orders" <orders@restaurant.com>';
  const { subject, textBody, htmlBody } = buildEmailContent(booking, items);

  const transporter = getTransporter();
  let status = 'failed';
  let errorMessage = null;

  try {
    if (transporter) {
      const info = await transporter.sendMail({
        from,
        to: adminEmail,
        subject,
        text: textBody,
        html: htmlBody
      });
      console.log(`✓ Email notification sent successfully to ${adminEmail} (MsgId: ${info.messageId})`);
      status = 'sent';
    } else {
      // SMTP not configured - log in preview mode
      console.log('---------------------------------------------------------');
      console.log(`✉ [ONLINE ORDER NOTIFICATION - PREVIEW MODE]`);
      console.log(`To: ${adminEmail}`);
      console.log(`Subject: ${subject}`);
      console.log(`Ref: ${booking.booking_reference} | Type: ${booking.order_type || 'pickup'}`);
      console.log(`Customer: ${booking.customer_name} (${booking.customer_phone || 'No phone'})`);
      console.log(`Items count: ${items.length} | Total: ₹${Number(booking.total_amount).toFixed(2)}`);
      console.log('---------------------------------------------------------');
      status = 'sent'; // Marked as delivered in preview mode
    }
  } catch (error) {
    console.error('✗ Failed to send email notification:', error.message);
    status = 'failed';
    errorMessage = error.message;
  }

  // Record notification log in database
  try {
    await db('notification_logs').insert({
      booking_id: booking.id,
      recipient_email: adminEmail,
      subject,
      status: status === 'sent' ? 'SENT' : 'FAILED',
      error_message: errorMessage,
      attempt_number: (booking.notification_retries || 0) + 1,
      preview_body: textBody,
      created_at: new Date()
    });

    // Update booking notification fields
    await db('bookings').where({ id: booking.id }).update({
      notification_status: status,
      notification_retries: (booking.notification_retries || 0) + 1,
      notification_last_attempt_at: new Date(),
      notification_error: errorMessage
    });
  } catch (dbErr) {
    console.error('Failed to update notification status in database:', dbErr);
  }

  return {
    success: status === 'sent',
    status,
    error: errorMessage
  };
}

async function retryBookingNotification(bookingId) {
  const booking = await db('bookings').where({ id: bookingId }).first();
  if (!booking) {
    throw new Error('Order not found');
  }

  const items = await db('booking_items').where({ booking_id: bookingId });
  return await sendBookingNotification(booking, items);
}

module.exports = {
  sendBookingNotification,
  retryBookingNotification,
  buildEmailContent
};
