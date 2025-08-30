// pages/api/cron/send-reminders.ts - Versión con Google Sheets
import type { NextApiRequest, NextApiResponse } from 'next';
import { GoogleSheetsService } from '../../../utils/googleSheets';
import { WhatsAppService } from '../../../utils/whatsapp';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verificar autorización para el cron job
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const sheetsService = new GoogleSheetsService();
    const whatsappService = new WhatsAppService();

    const appointmentsToRemind = await sheetsService.getAppointmentsForReminders();

    let sentCount = 0;

    for (const { appointment, rowIndex } of appointmentsToRemind) {
      const reminderSent = await whatsappService.sendReminderMessage({
        name: appointment.name,
        phone: appointment.phone,
        date: appointment.date,
        time: appointment.time,
        service: appointment.service
      });

      if (reminderSent) {
        await sheetsService.markReminderSent(rowIndex);
        sentCount++;
      }
    }

    res.json({ 
      success: true, 
      totalAppointments: appointmentsToRemind.length,
      remindersSent: sentCount
    });

  } catch (error) {
    console.error('Error sending reminders:', error);
    res.status(500).json({ error: error.message });
  }
}