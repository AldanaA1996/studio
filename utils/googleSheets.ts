// utils/googleSheets.ts - Utilidades para Google Sheets
import { google } from 'googleapis';

export interface SheetAppointment {
  date: string;
  time: string;
  name: string;
  phone: string;
  service: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  googleEventId?: string;
  createdAt: string;
  reminderSent: boolean;
}

export class GoogleSheetsService {
  private auth: any;
  private sheets: any;
  private spreadsheetId: string;

  constructor() {
    this.spreadsheetId = process.env.GOOGLE_SHEETS_ID || '';
    this.init();
  }

  private async init() {
    this.auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: [
        'https://www.googleapis.com/auth/spreadsheets',
        'https://www.googleapis.com/auth/calendar'
      ],
    });
    
    this.sheets = google.sheets({ version: 'v4', auth: this.auth });
  }

  async createAppointment(appointment: Omit<SheetAppointment, 'createdAt' | 'reminderSent'>): Promise<boolean> {
    try {
      const newRow = [
        appointment.date,
        appointment.time,
        appointment.name,
        appointment.phone,
        appointment.service,
        appointment.status,
        appointment.googleEventId || '',
        new Date().toISOString(),
        'false'
      ];

      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: 'Citas!A:I',
        valueInputOption: 'RAW',
        requestBody: {
          values: [newRow]
        }
      });

      return true;
    } catch (error) {
      console.error('Error creating appointment in Google Sheets:', error);
      return false;
    }
  }

  async getAppointments(date?: string): Promise<SheetAppointment[]> {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'Citas!A:I',
      });

      const rows = response.data.values || [];
      
      return rows
        .filter(row => row[0] && (!date || row[0] === date))
        .map(row => ({
          date: row[0],
          time: row[1],
          name: row[2],
          phone: row[3],
          service: row[4],
          status: row[5] as 'pending' | 'confirmed' | 'cancelled',
          googleEventId: row[6],
          createdAt: row[7],
          reminderSent: row[8] === 'true'
        }));

    } catch (error) {
      console.error('Error getting appointments from Google Sheets:', error);
      return [];
    }
  }

  async updateAppointmentStatus(rowIndex: number, status: string): Promise<boolean> {
    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `Citas!F${rowIndex + 1}`, // +1 porque las hojas empiezan en 1
        valueInputOption: 'RAW',
        requestBody: {
          values: [[status]]
        }
      });

      return true;
    } catch (error) {
      console.error('Error updating appointment status:', error);
      return false;
    }
  }

  async markReminderSent(rowIndex: number): Promise<boolean> {
    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `Citas!I${rowIndex + 1}`,
        valueInputOption: 'RAW',
        requestBody: {
          values: [['true']]
        }
      });

      return true;
    } catch (error) {
      console.error('Error marking reminder as sent:', error);
      return false;
    }
  }

  async getAppointmentsForReminders(): Promise<{ appointment: SheetAppointment, rowIndex: number }[]> {
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'Citas!A:I',
      });

      const rows = response.data.values || [];
      
      return rows
        .map((row, index) => ({ row, index }))
        .filter(({ row }) => 
          row[0] === tomorrowStr && 
          row[5] === 'confirmed' && 
          row[8] !== 'true'
        )
        .map(({ row, index }) => ({
          appointment: {
            date: row[0],
            time: row[1],
            name: row[2],
            phone: row[3],
            service: row[4],
            status: row[5] as 'confirmed',
            googleEventId: row[6],
            createdAt: row[7],
            reminderSent: row[8] === 'true'
          },
          rowIndex: index
        }));

    } catch (error) {
      console.error('Error getting appointments for reminders:', error);
      return [];
    }
  }

  async initializeSheet(): Promise<boolean> {
    try {
      // Crear headers si no existen
      const headers = [
        'Fecha', 'Hora', 'Nombre', 'Teléfono', 'Servicio', 
        'Estado', 'ID_Evento_Google', 'Fecha_Creación', 'Recordatorio_Enviado'
      ];

      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: 'Citas!A1:I1',
        valueInputOption: 'RAW',
        requestBody: {
          values: [headers]
        }
      });

      return true;
    } catch (error) {
      console.error('Error initializing sheet:', error);
      return false;
    }
  }
}
