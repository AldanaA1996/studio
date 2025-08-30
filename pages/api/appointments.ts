import type { NextApiRequest, NextApiResponse } from 'next';
import { GoogleCalendarService } from '../../utils/googleCalendar';
import { GoogleSheetsService } from '../../utils/googleSheets';
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    try {
      const { name, phone, service, date, time } = req.body;

      // 1️⃣ Guardar en Sheets (provisorio sin eventId)
      const appointment = await GoogleSheetsService.createAppointment({
        name,
        phone,
        service,
        date,
        time,
        status: 'confirmed',
      });

      // 2️⃣ Crear evento en Google Calendar
      const eventId = await googleCalendarService.createEvent({
        name,
        phone,
        service,
        date,
        time,
      });

      // 3️⃣ Actualizar la fila de Sheets con eventId
      await googleSheetsService.updateAppointment(appointment.row, { eventId });

      // 4️⃣ Responder al frontend
      return res.status(200).json({ ...appointment, eventId });
    } catch (error: any) {
      console.error('Error creating appointment:', error);
      return res.status(500).json({ error: error.message });
    }
  }

  if (req.method === 'GET') {
    try {
      const appointments = await googleSheetsService.getAppointments();
      return res.status(200).json(appointments);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  res.setHeader('Allow', ['POST', 'GET']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
