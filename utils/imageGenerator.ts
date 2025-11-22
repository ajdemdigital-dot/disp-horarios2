
import { GoogleGenAI } from "@google/genai";
import { User } from "../types";

// Define a standard interface for Image Generation response
export interface ImageGenerationResult {
    success: boolean;
    imageUrl?: string; // Base64 data URI or URL
    error?: string;
}

/**
 * ADAPTER PATTERN:
 * This function acts as a facade for different image generation providers.
 * It switches strategy based on the user's configuration (Cloud vs Local).
 */
export const generateImage = async (prompt: string, user: User): Promise<ImageGenerationResult> => {
    
    // STRATEGY A: LOCAL (Fooocus / Stable Diffusion)
    if (user.imageProvider === 'LOCAL') {
        const endpoint = user.localImageEndpoint || 'http://127.0.0.1:7865/v1/generation';
        
        try {
            // Standard JSON payload often used by SD webuis or simple wrappers
            // Adjust payload structure based on specific Fooocus API requirements if needed
            const payload = {
                prompt: prompt,
                negative_prompt: "low quality, bad anatomy, text, watermark",
                steps: 30, // Standard quality
                cfg_scale: 7,
                width: 1024,
                height: 1024,
                response_format: "b64_json" // Request base64 directly
            };

            console.log(`Attempting to connect to local provider at: ${endpoint}`);
            
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`Local Server Error: ${response.statusText}`);
            }

            const data = await response.json();
            
            // Handle different response structures commonly found in local AIs
            let base64Image = '';
            
            if (data.images && data.images[0]) {
                // A1111 / Standard SD format
                base64Image = data.images[0];
            } else if (data.data && data.data[0] && data.data[0].b64_json) {
                // OpenAI compatible format (sometimes used by wrappers)
                base64Image = data.data[0].b64_json;
            } else if (data.base64) {
                // Simple wrapper
                base64Image = data.base64;
            } else {
                throw new Error("Formato de respuesta local desconocido.");
            }

            // Ensure prefix
            if (!base64Image.startsWith('data:image')) {
                base64Image = `data:image/png;base64,${base64Image}`;
            }

            return { success: true, imageUrl: base64Image };

        } catch (error: any) {
            console.error("Local Generation Failed:", error);
            return { 
                success: false, 
                error: `Fallo Local: ${error.message}. Asegúrate de que Fooocus esté corriendo y permita conexiones (CORS).` 
            };
        }
    }

    // STRATEGY B: CLOUD (Google Gemini)
    // Fallback or Default
    try {
        // Initialize Gemini
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // Using Gemini 2.5 Flash Image model
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [{ text: prompt }]
            },
            config: {
                // Gemini Image Config
                imageConfig: {
                    aspectRatio: "1:1"
                }
            }
        });

        // Extract image from response
        // Note: Gemini 2.5 Flash Image returns inlineData/base64 in parts
        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    const base64String = part.inlineData.data;
                    const mimeType = part.inlineData.mimeType || 'image/png';
                    return { 
                        success: true, 
                        imageUrl: `data:${mimeType};base64,${base64String}` 
                    };
                }
            }
        }
        
        return { success: false, error: "No se generó imagen en la respuesta de Gemini." };

    } catch (error: any) {
        console.error("Cloud Generation Failed:", error);
        return { success: false, error: `Fallo Gemini: ${error.message}` };
    }
};