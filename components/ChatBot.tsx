// src/components/ChatBot.tsx
'use client'
import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, X } from 'lucide-react';

interface Appointment {
  id?: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  service: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  buttons?: { label: string; action: () => void }[];
}

interface BookingProcess {
  step: 'service' | 'date' | 'time' | 'name' | 'phone' | 'confirmation';
  selectedService?: string;
  selectedDate?: string;
  selectedTime?: string;
  name?: string;
  phone?: string;
}

const SERVICES = [
  { id: 'facial', name: 'Masaje Facial', duration: 60, price: '$8000' },
  { id: 'cosmetologia', name: 'Cosmetología Natural', duration: 90, price: '$12000' },
  { id: 'fitoterapia', name: 'Fitoterapia', duration: 45, price: '$6000' }
];

const AVAILABLE_TIMES = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];

const ChatBot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [bookingProcess, setBookingProcess] = useState<BookingProcess | null>(null);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      addBotMessage(
        "¡Hola! Soy el asistente de Kaûna Estudio 🌿<br><br>¿Te gustaría agendar una cita? Ofrecemos:<br>• Masajes faciales<br>• Cosmetología natural<br>• Fitoterapia"
      );
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const addMessage = (
    text: string,
    sender: 'user' | 'bot',
    buttons?: { label: string; action: () => void }[]
  ) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      sender,
      timestamp: new Date(),
      buttons,
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  const addBotMessage = (
    text: string,
    buttons?: { label: string; action: () => void }[]
  ) => addMessage(text, 'bot', buttons);

  const addUserMessage = (text: string) => addMessage(text, 'user');

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;
    addUserMessage(inputValue);
    processMessage(inputValue.toLowerCase());
    setInputValue('');
  };

  const processMessage = (message: string) => {
    setTimeout(() => {
      if (bookingProcess) {
        handleBookingProcess(message);
        return;
      }

      if (message.includes('agendar') || message.includes('cita') || message.includes('turno')) {
        startBookingProcess();
      } else if (message.includes('precio') || message.includes('costo')) {
        showPrices();
      } else if (message.includes('horario') || message.includes('disponible')) {
        showAvailableTimes();
      } else if (message.includes('ubicacion') || message.includes('direccion')) {
        showLocation();
      } else {
        addBotMessage(
          "¿En qué puedo ayudarte? Puedo:<br>• Agendar una cita<br>• Mostrarte precios<br>• Consultar horarios disponibles<br>• Darte la ubicación del estudio"
        );
      }
    }, 500);
  };

  const startBookingProcess = () => {
    setBookingProcess({ step: 'service' });
    const serviceButtons = SERVICES.map((service) => ({
      label: `${service.name} - ${service.price}`,
      action: () => selectService(service.id),
    }));
    addBotMessage("Perfecto! ¿Qué servicio te interesa?", serviceButtons);
  };

  const selectService = (serviceId: string) => {
    if (!bookingProcess) return;

    const service = SERVICES.find((s) => s.id === serviceId);
    if (!service) return;

    setBookingProcess((prev) => ({
      ...prev!,
      step: 'date',
      selectedService: serviceId,
    }));

    addUserMessage(service.name);
    addBotMessage(
      `Excelente elección: ${service.name} (${service.duration} min - ${service.price})<br><br>¿Para qué fecha te gustaría agendar?`
    );
  };

  const handleBookingProcess = (message: string) => {
    if (!bookingProcess) return;

    switch (bookingProcess.step) {
      case 'date':
        handleDateSelection(message);
        break;
      case 'time':
        handleTimeSelection(message);
        break;
      case 'name':
        handleNameInput(message);
        break;
      case 'phone':
        handlePhoneInput(message);
        break;
    }
  };

  const handleDateSelection = async (dateInput: string) => {
    const date = parseDate(dateInput);
    if (!date) {
      addBotMessage("Por favor, ingresa una fecha válida (ej: mañana, 15/10, hoy)");
      return;
    }

    setBookingProcess((prev) => ({
      ...prev!,
      step: 'time',
      selectedDate: date,
    }));

    const available = await getAvailableSlots(date);
    setAvailableSlots(available);

    if (available.length === 0) {
      addBotMessage("No hay horarios disponibles para esa fecha. ¿Podrías elegir otra fecha?");
      setBookingProcess((prev) => ({ ...prev!, step: 'date' }));
      return;
    }

    const timeButtons = available.map((time) => ({
      label: time,
      action: () => handleTimeSelection(time),
    }));
    addBotMessage(`Horarios disponibles para ${date}:`, timeButtons);
  };

  const handleTimeSelection = (timeInput: string) => {
    if (!availableSlots.includes(timeInput)) {
      addBotMessage("Por favor, selecciona uno de los horarios disponibles.");
      return;
    }

    setBookingProcess((prev) => ({
      ...prev!,
      step: 'name',
      selectedTime: timeInput,
    }));

    addBotMessage(`Perfecto, ${timeInput} está disponible.<br><br>¿Cuál es tu nombre completo?`);
  };

  const handleNameInput = (name: string) => {
    setBookingProcess((prev) => ({
      ...prev!,
      step: 'phone',
      name: name.trim(),
    }));

    addBotMessage(`Gracias ${name}! Ahora necesito tu número de teléfono para confirmar la cita.`);
  };

  const handlePhoneInput = (phone: string) => {
    setBookingProcess((prev) => ({
      ...prev!,
      step: 'confirmation',
      phone: phone.trim(),
    }));
    confirmBooking();
  };

  const confirmBooking = () => {
    if (!bookingProcess) return;

    const { selectedService, selectedDate, selectedTime, name, phone } = bookingProcess;
    const service = SERVICES.find((s) => s.id === selectedService);

    const confirmationText = `
📋 <b>Confirmación de Cita</b><br><br>
👤 <b>Nombre:</b> ${name}<br>
📞 <b>Teléfono:</b> ${phone}<br>
🌿 <b>Servicio:</b> ${service?.name}<br>
📅 <b>Fecha:</b> ${selectedDate}<br>
⏰ <b>Hora:</b> ${selectedTime}<br>
💰 <b>Precio:</b> ${service?.price}
    `;

    addBotMessage(confirmationText, [
      { label: "✅ Confirmar Cita", action: finalizeBooking },
      { label: "❌ Cancelar", action: cancelBooking },
    ]);
  };

  const finalizeBooking = async () => {
    if (!bookingProcess) return;

    try {
      const appointmentData = {
        name: bookingProcess.name!,
        phone: bookingProcess.phone!,
        date: bookingProcess.selectedDate!,
        time: bookingProcess.selectedTime!,
        service: bookingProcess.selectedService!,
        status: 'pending' as const,
      };

      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appointmentData),
      });

      if (response.ok) {
        await createGoogleCalendarEvent(appointmentData);
        await sendWhatsAppConfirmation(appointmentData);
        addBotMessage(
          "🎉 <b>¡Cita confirmada exitosamente!</b><br><br>Recibirás una confirmación por WhatsApp.<br><br>📍 <b>Dirección:</b> [Tu dirección aquí]<br><br>¡Te esperamos en Kaûna Estudio!"
        );
      } else {
        throw new Error('Error al crear la cita');
      }
    } catch (error) {
      addBotMessage("Hubo un error al confirmar tu cita. Por favor, contacta directamente por WhatsApp.");
    }

    setBookingProcess(null);
  };

  const cancelBooking = () => {
    setBookingProcess(null);
    addBotMessage("Proceso cancelado. ¿Hay algo más en lo que pueda ayudarte?");
  };

  const showPrices = () => {
    const priceList = SERVICES.map(
      (service) => `• ${service.name}: ${service.price} (${service.duration} min)`
    ).join('<br>');
    addBotMessage(`💰 <b>Nuestros Precios:</b><br><br>${priceList}<br><br>¿Te gustaría agendar algún servicio?`);
  };

  const showAvailableTimes = () => {
    const times = AVAILABLE_TIMES.join(', ');
    addBotMessage(`⏰ <b>Horarios de atención:</b><br><br>Lunes a Sábado: ${times}<br><br>¿Te gustaría agendar una cita?`);
  };

  const showLocation = () => {
    addBotMessage(
      `📍 <b>Kaûna Estudio</b><br><br>[Tu dirección completa]<br>[Ciudad, Código Postal]<br><br>🚗 Estacionamiento disponible<br>🚌 Cerca del transporte público<br><br>¿Te gustaría agendar una cita?`
    );
  };

  // Auxiliares
  const parseDate = (dateInput: string): string | null => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (dateInput.includes('hoy')) {
      return today.toISOString().split('T')[0];
    } else if (dateInput.includes('mañana')) {
      return tomorrow.toISOString().split('T')[0];
    }

    const dateRegex = /(\d{1,2})\/(\d{1,2})/;
    const match = dateInput.match(dateRegex);
    if (match) {
      const day = parseInt(match[1]);
      const month = parseInt(match[2]) - 1;
      const year = today.getFullYear();
      const date = new Date(year, month, day);
      return date.toISOString().split('T')[0];
    }
    return null;
  };

  const getAvailableSlots = async (date: string): Promise<string[]> => {
    try {
      const response = await fetch(`/api/calendar/available-slots?date=${date}`);
      const data = await response.json();
      return data.available || AVAILABLE_TIMES;
    } catch (error) {
      return AVAILABLE_TIMES;
    }
  };

  const createGoogleCalendarEvent = async (appointmentData: Appointment) => {
    try {
      await fetch('/api/calendar/create-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: `Cita Kaûna - ${appointmentData.name}`,
          description: `Servicio: ${appointmentData.service}\nTeléfono: ${appointmentData.phone}`,
          startTime: `${appointmentData.date}T${appointmentData.time}:00`,
          endTime: calculateEndTime(
            appointmentData.date,
            appointmentData.time,
            appointmentData.service
          ),
        }),
      });
    } catch (error) {
      console.error('Error creando evento en Google Calendar:', error);
    }
  };

  const sendWhatsAppConfirmation = async (appointmentData: Appointment) => {
    try {
      await fetch('/api/whatsapp/send-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appointmentData),
      });
    } catch (error) {
      console.error('Error enviando confirmación por WhatsApp:', error);
    }
  };

  const calculateEndTime = (date: string, startTime: string, serviceId: string): string => {
    const service = SERVICES.find((s) => s.id === serviceId);
    const duration = service?.duration || 60;
    const [hours, minutes] = startTime.split(':').map(Number);
    const endDate = new Date(`${date}T${startTime}:00`);
    endDate.setMinutes(endDate.getMinutes() + duration);
    return endDate.toISOString();
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-10 right-6 z-50 bg-green-600 hover:bg-green-700 text-white p-4 rounded-full shadow-lg transition-all duration-300 hover:scale-110"
        title="Abrir asistente Kaûna"
        aria-label="Abrir asistente Kaûna"
      >
        <Bot size={24} />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-8 top-10 z-50 w-96 h-[600px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col">
      {/* Header */}
      <div className="bg-green-600 text-white p-4 rounded-t-2xl flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Bot size={24} />
          <div>
            <h3 className="font-semibold">Asistente Kaûna</h3>
            <p className="text-xs opacity-90">En línea</p>
          </div>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="text-white hover:bg-white/20 p-1 rounded-full"
          title="Cerrar asistente"
          aria-label="Cerrar asistente"
        >
          <X size={20} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.sender === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[80%] p-3 rounded-2xl ${
                message.sender === 'user'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-800'
              }`}
            >
              <div
                dangerouslySetInnerHTML={{
                  __html: message.text.replace(/\n/g, '<br>'),
                }}
              />
              {message.buttons && (
                <div className="flex space-x-2 mt-2">
                  {message.buttons.map((btn, i) => (
                    <button
                      key={i}
                      onClick={btn.action}
                      className="px-3 py-1 bg-green-600 text-white rounded-full hover:bg-green-700 text-sm"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex space-x-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Escribe tu mensaje..."
            className="flex-1 border border-gray-300 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            onClick={handleSendMessage}
            className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-full transition-colors"
            title="Enviar mensaje"
            aria-label="Enviar mensaje"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatBot;
