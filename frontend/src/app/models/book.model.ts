// Un livre tel que renvoyé par l'API (jamais de coordonnées du vendeur)
export interface Book {
  id: number;
  title: string;
  level: string;
  condition: string;
  price: number;
  description: string | null;
  status: 'disponible' | 'vendu';
  seller_name: string;
  created_at: string;
}

// Les moyens de contact d'une personne (au moins un est renseigné)
export interface Contact {
  phone: string | null;
  facebook: string | null;
  instagram: string | null;
}

// Le détail d'un livre : en plus, ce que l'utilisateur connecté peut en faire
export interface BookDetail extends Book {
  is_mine: boolean;
  already_requested: boolean;
  is_favorite: boolean;
  contact: Contact | null; // seulement après une demande
}

// Une de mes annonces, avec le nombre de demandes reçues
export interface MyBook extends Book {
  requests_count: number;
}

// Une de mes demandes : le livre et le contact du vendeur
export interface MyRequest {
  id: number;
  created_at: string;
  book: Book;
  contact: Contact;
}

// Les données du formulaire "Publier un livre"
export interface NewBook {
  title: string;
  level: string;
  condition: string;
  price: number;
  description: string | null;
}

// Un utilisateur connecté
export interface User extends Contact {
  id: number;
  name: string;
  email: string;
}

// Les données du formulaire d'inscription
export interface Registration extends Partial<Contact> {
  name: string;
  email: string;
  password: string;
}

// Les coordonnées renseignées, prêtes à afficher : [["Téléphone", "+216 …"], …]
export function contactLines(contact: Contact | null): [string, string][] {
  if (!contact) return [];
  const lines: [string, string | null][] = [
    ['Téléphone', contact.phone],
    ['Facebook', contact.facebook],
    ['Instagram', contact.instagram],
  ];
  return lines.filter((line): line is [string, string] => !!line[1]);
}

export const LEVELS = ['Primaire', 'Collège', 'Lycée', 'Université'];
export const CONDITIONS = ['Comme neuf', 'Bon état', 'Acceptable'];

// Couleurs (fond / texte) de chaque niveau et de chaque état, tirées de la charte graphique.
// Les couples fond / texte respectent un contraste d'au moins 4,5:1.
export interface BadgeStyle {
  bg: string;
  fg: string;
}

export const DEFAULT_STYLE: BadgeStyle = { bg: '#eaf4ef', fg: '#1f5c4a' };

export const LEVEL_STYLES: Record<string, BadgeStyle> = {
  Primaire: { bg: '#fcebcb', fg: '#7a4b00' },
  Collège: { bg: '#e3f0cf', fg: '#3f5a1b' },
  Lycée: { bg: '#d6e6f2', fg: '#1d4e73' },
  Université: { bg: '#cfe5dc', fg: '#1f5c4a' },
};

export const CONDITION_STYLES: Record<string, BadgeStyle> = {
  'Comme neuf': { bg: '#e3f0cf', fg: '#3f5a1b' },
  'Bon état': { bg: '#d6e6f2', fg: '#1d4e73' },
  Acceptable: { bg: '#fcebcb', fg: '#7a4b00' },
};

// Met en minuscules et retire les accents, pour que "lycee" trouve "Lycée"
export function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
