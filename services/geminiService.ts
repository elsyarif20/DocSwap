
import { GoogleGenAI, Type } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const refineDocumentContent = async (content: string, mode: 'word2pdf' | 'pdf2word'): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `
      Act as the DocSwap Pro Engine (High-Fidelity Document Transformer).
      Target Operation: ${mode === 'word2pdf' ? 'Word Document to Corrected PDF Text' : 'PDF to Refined Word Content'}

      Logic Requirements (Mirroring DocSwapEngine Python logic):
      1. ANALYZE for Arabic characters (Unicode 0600–06FF).
      2. If Arabic is found, perform virtual RESHAPING (connect characters correctly) and BIDI REORDERING (visual right-to-left layout).
      3. FIX logical wrapping: Ensure sentences that were split across lines during extraction are rejoined correctly.
      4. STRIP excessive harakat if they interfere with legibility, but maintain semantic integrity.
      5. FORMAT: Return the text as clean, logically structured paragraphs.

      Raw Input Content:
      ---
      ${content}
      ---
      
      Return ONLY the final processed text.
    `
  });

  return response.text || '';
};
