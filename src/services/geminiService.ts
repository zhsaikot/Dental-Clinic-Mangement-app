import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { Doctor, Patient } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const bookAppointmentDeclaration: FunctionDeclaration = {
  name: "bookAppointment",
  parameters: {
    type: Type.OBJECT,
    description: "Book a dental appointment for a patient with a specific doctor.",
    properties: {
      patientName: { type: Type.STRING, description: "Name of the patient" },
      doctorName: { type: Type.STRING, description: "Name of the doctor" },
      date: { type: Type.STRING, description: "Date of the appointment (YYYY-MM-DD)" },
      time: { type: Type.STRING, description: "Time of the appointment (HH:MM)" },
      reason: { type: Type.STRING, description: "Reason for the appointment" }
    },
    required: ["patientName", "doctorName", "date", "time", "reason"]
  }
};

export async function getAIChatResponse(
  messages: { role: 'user' | 'model', text: string }[],
  doctors: Doctor[],
  patients: Patient[]
) {
  const systemInstruction = `You are a helpful dental clinic assistant for DentFlow. 
  Your goal is to help patients book appointments.
  Available doctors: ${doctors.map(d => d.name).join(", ")}.
  Available patients: ${patients.map(p => p.name).join(", ")}.
  If a patient or doctor is not found, ask for clarification.
  When you have all the details (patient name, doctor name, date, time, and reason), use the bookAppointment tool.
  Current date: ${new Date().toISOString().split('T')[0]}.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: messages.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
    config: {
      systemInstruction,
      tools: [{ functionDeclarations: [bookAppointmentDeclaration] }]
    }
  });

  return response;
}
