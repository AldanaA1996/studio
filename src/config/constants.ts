// src/config/constants.ts
export const WHATSAPP_NUMBER = "2342470427"; 

export const WHATSAPP_MESSAGE = "Hola, me gustaría reservar un turno.";
export const WHATSAPP_LABEL = "Reserva tu turno";

export const WHATSAPP_MASAJE_LABEL = "Reserva tu masaje facial";
export const WHATSAPP_MASAJE_MESSAGE = "Hola, me gustaría reservar un masaje facial.";

export const WHATSAPP_FITOTERAPIA_LABEL = "Reserva tu consulta";
export const WHATSAPP_FITOTERAPIA_MESSAGE = "Hola, me gustaría reservar una consulta de fitoterapia.";

export const WHATSAPP_COSMETOLOGIA_LABEL = "Reserva tu consulta";
export const WHATSAPP_COSMETOLOGIA_MESSAGE = "Hola, me gustaría reservar una consulta de fitodermocosmetica.";


export const WHATSAPP_CONFIG = {
  phoneNumber: process.env.STUDIO_PHONE || "2342470427",
  businessName: "Kaûna Estudio"
};

export const STUDIO_CONFIG = {
  name: "Kaûna Estudio",
  address: "Rauch 186, Bragado",
  phone: "+5492342470427",
  email: "kaunabragado@gmail.com",
  workingHours: {
    monday: "09:00-18:00",
    tuesday: "09:00-18:00",
    wednesday: "09:00-18:00",
    thursday: "09:00-18:00",
    friday: "09:00-18:00",
    saturday: "Cerrado",
    sunday: "Cerrado"
  }
};

export const SERVICES = [
  {
    id: 'facial',
    name: 'Masaje Facial',
    description: 'Masaje relajante y revitalizante para el rostro',
    duration: 60,
    price: 8000,
    category: 'facial'
  },
  {
    id: 'cosmetologia',
    name: 'Fitodermocosmetica',
    description: 'Tratamientos cosmetológicos con productos naturales',
    duration: 90,
    price: 12000,
    category: 'cosmetologia'
  },
  {
    id: 'fitoterapia',
    name: 'Fitoterapia',
    description: 'Terapia natural con plantas medicinales',
    duration: 45,
    price: 6000,
    category: 'terapia'
  }
];