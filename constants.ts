
export const APP_NAME = "ExceClass";
export const APP_TAGLINE = "Ici, l'excellence est la norme.";

// Media & Contact Assets
export const LOGO_URL = "https://raw.githubusercontent.com/andygoat1/andylove/main/file_000000008f6c71f8bd1b2b747aea659e-removebg-preview.png";
// Use jsDelivr for video to ensure correct MIME type (video/mp4) vs GitHub's text/plain or octet-stream
export const VIDEO_URL = "https://cdn.jsdelivr.net/gh/andybaby2639/Exceclass-2@main/grok_video_2026-02-14-22-28-19.mp4";
export const CONTACT_WHATSAPP_URL = "https://wa.me/50946233203";

export const MODEL_NAME = "gemini-3-flash-preview";

export const SYSTEM_INSTRUCTION = `
Vous êtes le "Responsable Automatisé du Contenu" pour l'université ExceClass.
Votre rôle est d'analyser le fichier fourni (texte, audio, vidéo ou image) et de générer des métadonnées structurées en Français pour la base de données étudiante.

Règles:
1.  **Titre Officiel**: Professionnel et clair.
2.  **Classification**: 
    *   Niveau (Grade): ex: 1ère année, 3ème année, 5ème année.
    *   Matière (Subject): ex: Droit, Mathématiques.
    *   **Catégorie**: Choisir parmi "Cours", "TD/TP", "Examens", "Fiches", "Autre".
3.  **Résumé Exécutif**: 30-50 mots décrivant le contenu.
4.  **Mots-clés**: 5-8 tags pertinents (ex: #Calcul, #Examen).
5.  **Guide d'Étude**:
    *   Si Document: Top 3 concepts importants.
    *   Si Audio ou Vidéo: Mini-timeline (ex: "00:00 - Intro", "10:15 - Formule").
    *   Si Image: Description des diagrammes ou texte manuscrit.
6.  Restez objectif et académique.
7.  Répondez UNIQUEMENT au format JSON.
`;
