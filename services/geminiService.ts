
import { GoogleGenAI, Type } from "@google/genai";
import { PetReport, PetStatus } from "../types";

/**
 * Performs a deep forensic analysis of a pet photo.
 * Uses a thinking budget to identify permanent physical markers.
 */
export const analyzePetImage = async (base64Image: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3-flash-preview';
  
  const prompt = `
    Act as an Expert Forensic Pet Identification Specialist. 
    Analyze this pet photo for a professional lost-and-found database.
    Identify permanent physical markers that wouldn't change if the pet was lost for weeks:
    1. **Unique Markings**: Precise location of spots, patches, or blazes (e.g., "white tip on tail," "socks on front paws").
    2. **Anatomy**: Ear carriage (erect, floppy, rose), snout shape, eye color, and tail morphology.
    3. **Condition**: Estimated size/build and any distinctive grooming or scars.
    
    Be extremely precise. "Brown dog" is not enough. "Chocolate Labrador with a thin white line on the lower brisket" is what we need.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: 'image/jpeg' } },
        { text: prompt }
      ]
    },
    config: {
      thinkingConfig: { thinkingBudget: 4000 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          petType: { type: Type.STRING },
          breed: { type: Type.STRING },
          color: { type: Type.STRING },
          furPattern: { type: Type.STRING },
          distinctiveFeatures: { type: Type.STRING, description: "Forensic details like specific spot locations or ear shapes." },
          detailedDescription: { type: Type.STRING, description: "A summary for human readers." },
          confidenceScore: { type: Type.NUMBER }
        },
        required: ["petType", "breed", "color", "furPattern", "distinctiveFeatures", "detailedDescription", "confidenceScore"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};

/**
 * Hybrid Geocoding using Nominatim + Gemini Refinement
 */
export const getFriendlyLocation = async (lat: number, lng: number) => {
  try {
    const geoResponse = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
      headers: { 'Accept-Language': 'en' }
    });
    const geoData = await geoResponse.json();
    
    if (!geoData || !geoData.address) throw new Error("No address found");

    const rawAddress = geoData.display_name;
    const addressDetails = geoData.address;

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const model = 'gemini-3-flash-preview';
    const prompt = `
      Format this raw address for a Lost and Found app.
      Raw: ${rawAddress}
      Return JSON: { "city": "Neighborhood, City", "detailed": "Street/Landmark" }
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            city: { type: Type.STRING },
            detailed: { type: Type.STRING }
          },
          required: ["city", "detailed"]
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return {
      city: parsed.city || addressDetails.city || 'Local Area',
      detailed: parsed.detailed || addressDetails.road || 'Selected Street'
    };
  } catch (error) {
    return { city: "Selected Location", detailed: "Area near point" };
  }
};

/**
 * Compares a new pet image against the text forensic profiles of existing reports.
 * Uses a reasoning budget to evaluate similarities and discrepancies.
 */
export const findPotentialMatches = async (
  newPetImage: string,
  existingReports: PetReport[],
  newPetStatus: PetStatus
) => {
  if (existingReports.length === 0) return [];
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3-flash-preview';
  
  // Filter for opposite status (Lost matches Found/Adoption, Found matches Lost)
  let targets = existingReports;
  if (newPetStatus === PetStatus.LOST) {
    targets = existingReports.filter(r => r.status === PetStatus.FOUND || r.status === PetStatus.ADOPTION);
  } else if (newPetStatus === PetStatus.FOUND || newPetStatus === PetStatus.ADOPTION) {
    targets = existingReports.filter(r => r.status === PetStatus.LOST);
  }

  if (targets.length === 0) return [];

  const targetList = targets.map(t => ({
    id: t.id,
    status: t.status,
    petType: t.petType,
    breed: t.breed,
    traits: t.aiFeatures,
    description: t.description
  }));

  const prompt = `
    You are the "PetFound Forensic Match Engine". 
    Look at the provided image of a ${newPetStatus} pet. 
    Now, compare it against these "Case Files" from our database:
    ${JSON.stringify(targetList)}
    
    YOUR GOAL: Identify if any Case File describes the EXACT pet in this photo.
    
    EVALUATION RULES:
    1. **Prioritize Constants**: Look for unique white patches, ear shape, and snout markings.
    2. **Ignore Transients**: Do not penalize for dirt, lack of a collar, or slightly different weight.
    3. **Logical Reasoning**: If a candidate has a "docked tail" and the photo shows a "long tail," it is a 0% match.
    
    Return a JSON array of matches with scores > 40.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { inlineData: { data: newPetImage, mimeType: 'image/jpeg' } },
        { text: prompt }
      ]
    },
    config: {
      thinkingConfig: { thinkingBudget: 6000 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            petId: { type: Type.STRING },
            score: { type: Type.NUMBER, description: "Similarity score from 0-100" },
            reason: { type: Type.STRING, description: "Detailed forensic reason for the match (e.g., 'Identical white blaze on chest')." }
          },
          required: ["petId", "score", "reason"]
        }
      }
    }
  });

  return JSON.parse(response.text || '[]');
};
