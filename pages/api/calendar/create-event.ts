// pages/api/calendar/create-event.ts - Actualizado para Google Sheets
import type { NextApiRequest, NextApiResponse } from 'next';
import { google } from 'googleapis';

async function getGoogleAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/spreadsheets'
    ],
  });
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { summary, description, startTime, endTime, appointmentRow } = req.body;

    if (!summary || !startTime || !endTime) {
      return res.status(400).json({ error: 'Datos requeridos faltantes' });
    }

    const auth = await getGoogleAuth();

    // 1. Crear evento en Google Calendar
    const calendar = google.calendar({ version: 'v3', auth });

    const event = {
      summary: summary,
      description: description,
      start: {
        dateTime: new Date(startTime).toISOString(),
        timeZone: 'America/Argentina/Buenos_Aires',
      },
      end: {
        dateTime: new Date(endTime).toISOString(),
        timeZone: 'America/Argentina/Buenos_Aires',
      },
      colorId: '10', // Verde para citas del estudio
    };

    const calendarResponse = await calendar.events.insert({
      calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
      requestBody: event,
    });

    // 2. Actualizar Google Sheet con el ID del evento
    if (appointmentRow && calendarResponse.data.id) {
      const sheets = google.sheets({ version: 'v4', auth });
      const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `Citas!G${appointmentRow}`, // Columna G = google_event_id
        valueInputOption: 'RAW',
        requestBody: {
          values: [[calendarResponse.data.id]]
        }
      });
    }

    res.status(201).json({ 
      success: true, 
      eventId: calendarResponse.data.id,
      eventUrl: calendarResponse.data.htmlLink
    });

  } catch (error) {
    console.error('Error creando evento en Google Calendar:', error);
    res.status(500).json({ error: 'Error creando evento' });
  }
}