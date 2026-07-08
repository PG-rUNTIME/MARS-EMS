import { GoogleGenAI } from "@google/genai";

// Do not construct GoogleGenAI at module load: the SDK throws in the browser when the key is missing,
// which would prevent the whole app from mounting (ClaimIntakeForm imports this file).

let client: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Document digitization requires GEMINI_API_KEY. Add it to your .env file and restart the dev server.",
    );
  }
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

export async function digitizeDocument(base64Image: string) {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image,
              },
            },
            {
              text: `Extract the following information from this medical call sheet or claim form in JSON format:
              - patientName
              - medicalAidNumber
              - medicalAidSuffix
              - callSheetNumber
              - treatmentDate (ISO format if possible)
              - diagnosticCodes (array)
              - distanceKm (number)
              
              If any field is not found, return null for that field.`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("OCR Error:", error);
    throw error;
  }
}
