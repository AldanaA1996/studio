export interface WhatsAppMessage {
  phone: string;
  name: string;
  message: string;
}

export class WhatsAppService {
  private baseURL: string;
  private accessToken: string;
  private phoneNumberId: string;

  constructor() {
    this.baseURL = 'https://graph.facebook.com/v17.0';
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  }

  formatPhoneNumber(phone: string): string {
    // Remover espacios, guiones y paréntesis
    let cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    // Si no empieza con +, agregar código de Argentina
    if (!cleanPhone.startsWith('+')) {
      if (cleanPhone.startsWith('54')) {
        cleanPhone = `+${cleanPhone}`;
      } else if (cleanPhone.startsWith('9')) {
        cleanPhone = `+54${cleanPhone}`;
      } else {
        cleanPhone = `+549${cleanPhone}`;
      }
    }
    
    return cleanPhone.substring(1); // Remover el + para la API
  }

  async sendConfirmationMessage(data: {
    name: string;
    phone: string;
    date: string;
    time: string;
    service: string;
  }): Promise<boolean> {
    try {
      const formattedPhone = this.formatPhoneNumber(data.phone);
      
      const message = `🌿 *Kaûna Estudio - Confirmación de Cita*

¡Hola ${data.name}! Tu cita ha sido confirmada exitosamente.

📋 *Detalles de tu cita:*
• *Servicio:* ${data.service}
• *Fecha:* ${new Date(data.date).toLocaleDateString('es-AR', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric'
})}
• *Hora:* ${data.time}

📍 *Dirección:* ${process.env.STUDIO_ADDRESS}

⚠️ *Importante:*
• Llega 10 minutos antes
• Trae una toalla pequeña
• Si necesitas cancelar, avisa con 24hs de anticipación

¡Te esperamos para cuidar tu bienestar natural! 🌱

_Este es un mensaje automático del sistema de citas de Kaûna Estudio._`;

      const response = await fetch(`${this.baseURL}/${this.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: { body: message }
        })
      });

      if (!response.ok) {
        throw new Error(`WhatsApp API error: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      return false;
    }
  }

  async sendReminderMessage(data: {
    name: string;
    phone: string;
    date: string;
    time: string;
    service: string;
  }): Promise<boolean> {
    try {
      const formattedPhone = this.formatPhoneNumber(data.phone);
      
      const message = `🔔 *Recordatorio de Cita - Kaûna Estudio*

Hola ${data.name}, te recordamos tu cita para mañana:

📅 *${new Date(data.date).toLocaleDateString('es-AR')}*
⏰ *${data.time}*
🌿 *${data.service}*

📍 ${process.env.STUDIO_ADDRESS}

¡Te esperamos! Si tienes algún inconveniente, contáctanos.

_Recordatorio automático de Kaûna Estudio_`;

      const response = await fetch(`${this.baseURL}/${this.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: { body: message }
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending WhatsApp reminder:', error);
      return false;
    }
  }
}