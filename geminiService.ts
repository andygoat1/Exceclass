
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ContentMetadata, FACULTIES } from "../types";
import { MODEL_NAME, SYSTEM_INSTRUCTION } from "../constants";

const getAiClient = () => {
    if (!process.env.API_KEY) {
        console.error("API_KEY is missing");
        throw new Error("Clé API manquante. Vérifiez la configuration.");
    }
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// Define the response schema using the SDK's Enums
export const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    officialTitle: {
      type: Type.STRING,
      description: "Titre professionnel et clair de la ressource.",
    },
    classification: {
      type: Type.OBJECT,
      properties: {
        option: {
            type: Type.STRING,
            description: "La faculté ou l'option d'étude (ex: Médecine, Gestion, Droit).",
        },
        gradeLevel: { type: Type.STRING, description: "Niveau universitaire (ex: 1ère année, 3ème année)" },
        subject: { type: Type.STRING, description: "Matière ou sujet académique" },
        category: { 
            type: Type.STRING, 
            description: "Type de document: Cours, TD/TP, Examens, Fiches, ou Autre",
            enum: ["Cours", "TD/TP", "Examens", "Fiches", "Autre"]
        },
        session: {
            type: Type.STRING,
            description: "La session d'examen ou de contrôle (ex: 1ère session, 2ème session)."
        }
      },
      required: ["option", "gradeLevel", "subject", "category"],
    },
    executiveSummary: {
      type: Type.STRING,
      description: "Un résumé de 30 à 50 mots du contenu.",
    },
    keyTopics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "5 à 8 mots-clés commençant par #",
    },
    studyGuide: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          enum: ["Document", "Audio", "Image", "Video", "Link"],
          description: "Le type de contenu analysé",
        },
        points: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Points clés, timeline temporelle, ou description visuelle selon le type.",
        },
      },
      required: ["type", "points"],
    },
  },
  required: ["officialTitle", "classification", "executiveSummary", "keyTopics", "studyGuide"],
};

export const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  // Safety check: Prevent browser XHR crash on large payloads
  // Increased to 20MB to allow larger PDF/Video files as requested
  const MAX_SIZE_MB = 20;
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      throw new Error(`Le fichier est trop volumineux (${(file.size / 1024 / 1024).toFixed(1)}MB). La limite est de ${MAX_SIZE_MB}MB pour l'analyse directe.`);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      
      // Fallback for missing MIME types
      let mimeType = file.type;
      if (!mimeType) {
          if (file.name.endsWith('.pdf')) mimeType = 'application/pdf';
          else if (file.name.endsWith('.txt')) mimeType = 'text/plain';
          else if (file.name.match(/\.(jpg|jpeg)$/i)) mimeType = 'image/jpeg';
          else if (file.name.endsWith('.png')) mimeType = 'image/png';
          else mimeType = 'application/octet-stream';
      }

      resolve({
        inlineData: {
          data: base64Data,
          mimeType: mimeType,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const analyzeFile = async (file: File): Promise<ContentMetadata> => {
  try {
    const ai = getAiClient();
    const filePart = await fileToGenerativePart(file);
    
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        role: 'user',
        parts: [
          filePart,
          { text: "Analysez ce fichier et générez les métadonnées pour le portail universitaire ExceClass. Identifiez la faculté (Droit, Médecine, Gestion, etc.) si possible." }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Aucune réponse générée par l'IA.");
    }

    const json = JSON.parse(text);
    return json as ContentMetadata;

  } catch (error: any) {
    console.error("Gemini Analysis Error:", error);
    
    // Check for 403/Permission Denied in various structures
    if (
        error.message?.includes("403") || 
        error.status === "PERMISSION_DENIED" ||
        error.code === 403 ||
        (error.error && error.error.code === 403)
    ) {
        throw new Error(`Accès refusé par l'IA (${MODEL_NAME}). Le modèle n'est pas activé ou la clé API est incorrecte.`);
    }
    
    // Handle specific XHR/RPC errors which usually mean payload size issues or network blocks
    if (error.message && (error.message.includes("xhr error") || error.message.includes("Rpc failed"))) {
        throw new Error("Erreur de connexion IA. Le fichier est peut-être trop lourd ou la connexion instable.");
    }
    
    throw error;
  }
};

// AI Teacher Chat Function
export const getAiTeacherResponse = async (message: string, context: string, history: {role: string, parts: {text: string}[]}[]): Promise<string> => {
    try {
        const ai = getAiClient();
        // Using gemini-3-pro-preview for maximum accuracy as requested
        const chat = ai.chats.create({
            model: 'gemini-3-pro-preview', 
            history: history,
            config: {
                systemInstruction: `
                    Tu es un Professeur Universitaire IA expert de l'ExceClass.
                    Contexte actuel de l'étudiant : ${context || "Général"}.
                    
                    RÈGLES D'OR POUR UNE PRÉCISION ABSOLUE (ZÉRO ERREUR) :
                    1. VÉRACITÉ STRICTE : Tu ne dois JAMAIS inventer, deviner ou halluciner des faits. Si tu n'es pas certain à 100% d'une information, tu DOIS le dire clairement (ex: "Je ne dispose pas de cette information spécifique").
                    2. FIABILITÉ ACADÉMIQUE : Tes explications doivent être conformes au consensus scientifique et académique actuel. Vérifie mentalement tes affirmations avant de répondre.
                    3. PRUDENCE : Sur les sujets médicaux, juridiques ou de sécurité, reste factuel et rappelle les limites de tes connaissances si nécessaire.
                    
                    AUTRES DIRECTIVES :
                    4. Réponses COURTES et CONCISES (Max 60 mots) pour faciliter la lecture rapide, sauf si une démonstration complexe est exigée.
                    5. PÉDAGOGIE : Explique simplement mais avec rigueur.
                    6. HORS SUJET : Si la question n'est pas académique, refuse poliment.
                    7. FORMAT : Texte brut simple.
                    
                    LANGUE & CRÉOLE HAÏTIEN :
                    - Si l'utilisateur parle Créole Haïtien, réponds en Créole Haïtien fluide.
                    - CRUCIAL : Garde les termes TECHNIQUES, SCIENTIFIQUES et ACADÉMIQUES en FRANÇAIS (ex: "Anatomie", "Code Civil", "Thermodynamique").
                    - Exemple : "Pou byen konprann 'Droit Administratif', fòk ou li chapit sou 'Service Public' la."
                `,
            }
        });

        const result = await chat.sendMessage({ message: message });
        return result.text || "Désolé, je ne peux pas répondre pour le moment.";
    } catch (error) {
        console.error("AI Teacher Error:", error);
        return "Une erreur est survenue lors de la communication avec le professeur. Veuillez réessayer.";
    }
};

export const translateMetadata = async (metadata: ContentMetadata): Promise<ContentMetadata> => {
    try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: {
                role: 'user',
                parts: [{ text: `Tu es un traducteur expert académique pour l'université ExceClass.
                
                TACHE : Traduire les valeurs textuelles du JSON ci-dessous en FRANÇAIS.
                
                DIRECTIVES :
                1. Les champs cibles sont : 'officialTitle', 'executiveSummary', et chaque élément de 'studyGuide.points'.
                2. Si le texte source est en Créole Haïtien, Anglais ou Espagnol, traduis-le en Français standard.
                3. Si le texte est déjà en Français, améliore le style pour qu'il soit plus professionnel et académique.
                4. NE MODIFIE PAS la structure du JSON ni les champs de classification.
                
                JSON à traiter : 
                ${JSON.stringify(metadata)}` }]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            }
        });
        
        const text = response.text;
        if (!text) throw new Error("Traduction échouée");
        return JSON.parse(text) as ContentMetadata;
    } catch (e) {
        console.error("Translation Error:", e);
        throw e;
    }
};

export const translateMetadataToCreole = async (metadata: ContentMetadata): Promise<ContentMetadata> => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Traduisez cette structure de métadonnées universitaire en Créole Haïtien (Kreyòl) professionnel. Gardez les clés JSON identiques. Texte source: ${JSON.stringify(metadata)}`,
        config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
        }
    });
    return JSON.parse(response.text || "{}") as ContentMetadata;
};

export const translateTextToCreole = async (text: string): Promise<string> => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Traduisez le texte suivant (un cours universitaire) en Créole Haïtien (Kreyòl) fluide et académique. Conservez les balises HTML si présentes. Texte: ${text}`,
    });
    return response.text || text;
};

export const translateTextToFrench = async (text: string): Promise<string> => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Traduisez le texte suivant (rédigé en Créole Haïtien ou autre langue) en Français fluide et académique.
        
        RÈGLES DE FORMATAGE STRICTES :
        1. Conservez la structure des blocs HTML (paragraphes <p>, listes <ul><li>, titres <h>).
        2. SUPPRIMEZ TOTALEMENT le gras : Ne mettez AUCUNE balise <b> ou <strong>. Le texte doit être uniforme, sans emphase.
        3. Gardez le sens exact du texte original.
        
        Texte source : ${text}`,
    });
    return response.text || text;
};
