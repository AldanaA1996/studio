import type { NextApiRequest, NextApiResponse } from 'next';
import { google } from 'googleapis';

const WORKING_HOURS = [
  '09:00', '10:30', '12:00', '14:00', '15:30', '17:00'
];

async function getGoogleAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/calendar'
    ],
  });
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { date } = req.query;
    
    if (!date || typeof date !== 'string') {
      return res.status(400).json({ error: 'Fecha requerida' });
    }

    const auth = await getGoogleAuth();
    
    // 1. Obtener citas de Google Sheets
    const sheets = google.sheets({ version: 'v4', auth });
    const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

    const sheetResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Citas!A:F',
    });

    const rows = sheetResponse.data.values || [];
    const sheetBusyTimes = rows
      .filter(row => row[0] === date && row[5] !== 'cancelled')
      .map(row => row[1]); // columna B = time

    // 2. Obtener eventos de Google Calendar
    const calendar = google.calendar({ version: 'v3', auth });
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    const calendarEvents = await calendar.events.list({
      calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
    });

    const calendarBusyTimes: string[] = [];
    
    if (calendarEvents.data.items) {
      calendarEvents.data.items.forEach(event => {
        if (event.start?.dateTime) {
          const startTime = new Date(event.start.dateTime);
          const timeString = startTime.toLocaleTimeString('es-AR', { 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: false 
          });
          calendarBusyTimes.push(timeString);
        }
      });
    }

    // 3. Combinar horarios ocupados
    const allBusyTimes = [...sheetBusyTimes, ...calendarBusyTimes];
    const availableSlots = WORKING_HOURS.filter(time => 
      !allBusyTimes.includes(time)
    );

    res.status(200).json({ 
      available: availableSlots,
      busy: allBusyTimes
    });

  } catch (error) {
    console.error('Error obteniendo slots disponibles:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
}