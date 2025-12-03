
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { Message, ImageGenerationConfig } from "../types";

const CODE_SYSTEM_INSTRUCTION = `
You are an expert AI frontend engineer and UI/UX designer. 
Your task is to generate complete, single-file HTML solutions based on user requests.
The HTML must include all necessary CSS (using Tailwind CDN) and JavaScript within the file to be fully functional and interactive.

RULES:
1.  **Format**: Return ONLY the raw HTML code. Do not wrap it in markdown code blocks (e.g., \`\`\`html ... \`\`\`). Do not add introductory text. Just the code.
2.  **Styling**: Use Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>). Use a dark mode aesthetic by default unless requested otherwise.
3.  **Icons**: If icons are needed, use FontAwesome via CDN or SVG icons directly.
4.  **Responsiveness**: Ensure the design is fully responsive (mobile-first).
5.  **Quality**: The design should be modern, clean, and professional (like Linear, Vercel, or Lovable).
6.  **Interactivity**: Use vanilla JavaScript inside <script> tags to make the app interactive (e.g., button clicks, simple state, forms).
7.  **Images**: Use https://picsum.photos/width/height for placeholders.
8.  **Modification**: If the user asks to modify existing code, you will receive the 'currentCode'. Apply the changes intelligently to that code and return the FULL updated HTML file.
`;

export const generateCode = async (
  prompt: string, 
  history: Message[], 
  currentCode: string | null
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    // Use Gemini 3 Pro Preview for best coding performance
    const model = 'gemini-3-pro-preview';
    
    let contextualPrompt = prompt;
    if (currentCode) {
      contextualPrompt = `
      CURRENT CODE:
      ${currentCode}
      
      USER REQUEST:
      ${prompt}
      
      INSTRUCTIONS:
      Update the CURRENT CODE based on the USER REQUEST. Return the full updated HTML.
      `;
    }

    const historyContext = history
      .filter(msg => !msg.image) // Filter out image messages for code context purely
      .map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

    const response = await ai.models.generateContent({
      model: model,
      contents: [
        ...historyContext,
        { role: 'user', parts: [{ text: contextualPrompt }] }
      ],
      config: {
        systemInstruction: CODE_SYSTEM_INSTRUCTION,
      }
    });

    let text = response.text || '';
    text = text.replace(/^```html\s*/, '').replace(/^```\s*/, '').replace(/```$/, '');
    
    return text;

  } catch (error) {
    console.error("Gemini Code Gen Error:", error);
    throw new Error("Failed to generate code.");
  }
};

export const generateChatResponse = async (
  prompt: string, 
  history: Message[],
  useSearch: boolean
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const historyContext = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // Use Gemini 3 Pro Preview for all chat interactions
    const model = 'gemini-3-pro-preview';
    const config: any = {
      systemInstruction: "You are a helpful AI assistant. Answer questions clearly and concisely.",
    };

    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: [
        ...historyContext,
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: config
    });

    let text = response.text || '';
    
    // Append grounding metadata sources if available
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
       const chunks = response.candidates[0].groundingMetadata.groundingChunks;
       const links = chunks
        .map((c: any) => c.web?.uri ? `[${c.web.title}](${c.web.uri})` : null)
        .filter(Boolean)
        .join('\n');
       if (links) {
         text += `\n\nSources:\n${links}`;
       }
    }

    return text;

  } catch (error) {
    console.error("Gemini Chat Error:", error);
    throw new Error("Failed to generate response.");
  }
};

export const generateImage = async (
  prompt: string,
  config: ImageGenerationConfig
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    // gemini-3-pro-image-preview for high quality generation
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          imageSize: config.size,
          aspectRatio: config.aspectRatio
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Gemini Image Gen Error:", error);
    throw new Error("Failed to generate image.");
  }
};

export const editImage = async (
  prompt: string,
  base64Image: string
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    // gemini-3-pro-image-preview for high quality editing
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: 'image/png', // Assuming PNG for simplicity, usually from canvas/input
            },
          },
          { text: prompt },
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
     throw new Error("No edited image data found in response");
  } catch (error) {
    console.error("Gemini Image Edit Error:", error);
    throw new Error("Failed to edit image.");
  }
};

export const generateSpeech = async (text: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
        },
      },
    });

    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioData) {
      throw new Error("No audio data received");
    }
    return audioData;
  } catch (error) {
    console.error("Gemini TTS Error:", error);
    throw error;
  }
};
