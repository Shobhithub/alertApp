
import { GoogleGenAI } from "@google/genai";
import { Contact } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const NotificationService = {
  async sendEmergencyEmail(params: {
    userName: string;
    triggerType: 'voice' | 'button';
    location: { lat: number; lng: number };
    contacts: Contact[];
    transcription?: string;
  }) {
    const { userName, triggerType, location, contacts, transcription } = params;
    const mapUrl = `https://www.google.com/maps?q=${location.lat},${location.lng}`;
    
    const recipientEmails = contacts.filter(c => c.selected).map(c => c.email);
    
    if (recipientEmails.length === 0) {
      throw new Error("No guardians selected for notification.");
    }

    // Use Gemini to generate an urgent, professional emergency body
    const prompt = `
      Generate a high-urgency emergency email body for a safety app.
      User Name: ${userName}
      Trigger: ${triggerType === 'voice' ? 'Voice Activation (Panic Word Detected)' : 'Manual Panic Button'}
      ${transcription ? `Detected Words: "${transcription}"` : ''}
      Location Link: ${mapUrl}
      
      The email should be clear, authoritative, and direct. 
      Start with: "EMERGENCY ALERT: ${userName.toUpperCase()} NEEDS HELP"
      Include the location link prominently.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      const emailBody = response.text || "Emergency alert triggered. Please check the location immediately.";

      // Simulated API Call to Email Service (e.g., SendGrid, EmailJS)
      console.group("📡 DISPATCHING EMERGENCY EMAILS");
      console.log("Recipients:", recipientEmails.join(", "));
      console.log("Subject:", `URGENT: Emergency Alert for ${userName}`);
      console.log("Body:", emailBody);
      console.groupEnd();

      // Simulate network latency
      await new Promise(resolve => setTimeout(resolve, 1500));

      return {
        success: true,
        messagePreview: emailBody,
        recipients: recipientEmails
      };
    } catch (error) {
      console.error("Failed to dispatch emergency alert:", error);
      throw error;
    }
  }
};
