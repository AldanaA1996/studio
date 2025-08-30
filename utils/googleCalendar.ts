import { google } from 'googleapis';

export interface CalendarEvent {
  summary: string;
  description?: string;
  startTime: string;
  endTime: string;
  attendeeEmail?: string;
}

export class GoogleCalendarService {
  private auth: any;
  private calendar: any;

  constructor() {
    this.auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/calendar'],
    });
    
    this.calendar = google.calendar({ version: 'v3', auth: this.auth });
  }

  async createEvent(eventData: CalendarEvent): Promise<string | null> {
    try {
      const event = {
        summary: eventData.summary,
        description: eventData.description,
        start: {
          dateTime: new Date(eventData.startTime).toISOString(),
          timeZone: 'America/Argentina/Buenos_Aires',
        },
        end: {
          dateTime: new Date(eventData.endTime).toISOString(),
          timeZone: 'America/Argentina/Buenos_Aires',
        },
        colorId: '10', // Verde
        ...(eventData.attendeeEmail && {
          attendees: [{ email: eventData.attendeeEmail }]
        })
      };

      const response = await this.calendar.events.insert({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        requestBody: event,
        sendUpdates: 'all'
      });

      return response.data.id;
    } catch (error) {
      console.error('Error creating Google Calendar event:', error);
      return null;
    }
  }

  async getAvailableSlots(date: string): Promise<string[]> {
    try {
      const startOfDay = new Date(`${date}T00:00:00.000Z`);
      const endOfDay = new Date(`${date}T23:59:59.999Z`);

      const response = await this.calendar.events.list({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        timeMin: startOfDay.toISOString(),
        timeMax: endOfDay.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
      });

      const busySlots: string[] = [];
      
      if (response.data.items) {
        response.data.items.forEach((event: any) => {
          if (event.start?.dateTime) {
            const startTime = new Date(event.start.dateTime);
            const timeString = startTime.toLocaleTimeString('es-AR', { 
              hour: '2-digit', 
              minute: '2-digit', 
              hour12: false 
            });
            busySlots.push(timeString);
          }
        });
      }

      const allSlots = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];
      return allSlots.filter(slot => !busySlots.includes(slot));

    } catch (error) {
      console.error('Error getting available slots:', error);
      return ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00']; // Fallback
    }
  }

  async deleteEvent(eventId: string): Promise<boolean> {
    try {
      await this.calendar.events.delete({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        eventId: eventId,
        sendUpdates: 'all'
      });
      return true;
    } catch (error) {
      console.error('Error deleting Google Calendar event:', error);
      return false;
    }
  }
}