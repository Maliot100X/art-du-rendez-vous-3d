/**
 * The hôtesse's script — no API keys, no network.
 * She knows the printed carte by heart and can open the book to any page.
 */

import { sections, brand } from '../data/site.js';

const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'");

const ALL_ITEMS = Object.entries(sections).flatMap(([sid, section]) =>
  section.items.map((item) => ({ ...item, sectionId: sid, sectionTitle: section.title }))
);

function findItems(query) {
  const q = norm(query);
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (!words.length) return [];

  const scored = ALL_ITEMS.map((item) => {
    const name = norm(item.name);
    let score = 0;
    if (name.includes(q) && q.length > 2) score += 6;
    words.forEach((w) => {
      if (name.startsWith(w)) score += 3;
      else if (name.includes(w)) score += 2;
      if (norm(item.desc || '').includes(w)) score += 0.5;
    });
    return { item, score };
  }).filter((s) => s.score >= 2);

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((s) => s.item);
}

function menuAnswer(category, opener) {
  const section = sections[category];
  if (!section) return null;
  const lines = section.items
    .slice(0, 5)
    .map((i) => `${i.name}${i.desc ? ` (${i.desc})` : ''} — ${i.price} €`);
  const more = section.items.length > 5 ? ` Et ${section.items.length - 5} autres sur la page.` : '';
  return {
    text: `${opener} ${section.title} : ${lines.join(', ')}.${more} Ouvrez la carte, je vous montre la page.`,
    action: { type: 'book', section: category },
  };
}

const CATEGORIES = [
  { keys: ['chaud', 'cafe', 'café', 'expresso', 'latte', 'cappuccino', 'the', 'thé', 'chocolat', 'chaudes'], id: 'chaudes' },
  { keys: ['froid', 'froide', 'eau', 'soda', 'pepsi', 'jus', 'limonade', 'glace', 'redbull'], id: 'froides' },
  { keys: ['biere', 'bière', 'pression', 'duvel', 'chimay', 'primus', 'carlsberg', 'corona'], id: 'bieres' },
  { keys: ['vin', 'rouge', 'blanc', 'rose', 'rosé', 'bouteille'], id: 'vins' },
  { keys: ['aperitif', 'apéritif', 'spritz', 'kir', 'campari', 'martini', 'porto'], id: 'aperitifs' },
  { keys: ['liqueur', 'digestif', 'amaretto', 'baileys', 'cointreau'], id: 'liqueurs' },
  { keys: ['alcool', 'vodka', 'gin', 'rhum', 'whisky', 'tequila', 'jack'], id: 'alcools' },
];

function answer(input) {
  const q = norm(input);

  // greetings
  if (/^(bonjour|salut|hello|hi|hey|bonsoir|coucou|yo)\b/.test(q) || q.length < 4) {
    return {
      text: 'Bonjour et bienvenue à l’Art du Rendez-Vous. Je suis Nekomi, votre hôtesse. Vous voulez un café, la carte, ou savoir où nous trouver ?',
    };
  }

  if (/(qui es|ton nom|tu es qui|comment tu t'appelles)/.test(q)) {
    return {
      text: 'Moi ? Nekomi. Je tiens l’accueil depuis la rénovation de 2022. Je connais la carte par cœur, alors posez-moi n’importe quelle question.',
    };
  }

  if (/(horaire|ouvert|ferme|fermé|quelle heure|ouvre)/.test(q)) {
    return {
      text: `Nous ouvrons tous les jours. Lundi à jeudi de 7h30 à 22h, vendredi et samedi jusqu’à minuit, dimanche de 8h à 20h. Dernière commande vingt minutes avant la fermeture.`,
      action: { type: 'visit' },
    };
  }

  if (/(adresse|ou etes|où êtes|situe|situé|trouver|plan|venir|parking|stationnement)/.test(q)) {
    return {
      text: `Nous sommes au ${brand.address}, ${brand.city} — juste à côté de la place. Un parking à 80 mètres, et l’arrêt de tram est devant la porte.`,
      action: { type: 'visit' },
    };
  }

  if (/(reserv|table|groupe|anniversaire|privatis)/.test(q)) {
    return {
      text: `Avec plaisir. Appelez-nous au ${brand.phone} ou écrivez à ${brand.email}. Pour un groupe de plus de huit personnes, prévenez-nous la veille.`,
    };
  }

  if (/(wifi|wi-fi|internet|prise|travailler|ordinateur)/.test(q)) {
    return { text: 'Le wifi est libre, le mot de passe est sur la petite carte au comptoir. Les prises longent le mur du fond.' };
  }

  if (/(terrasse|dehors|fumer|fumeur)/.test(q)) {
    return { text: 'La terrasse est chauffée et couverte : on y sert jusqu’à la fermeture. Les couvertures sont dans le coffre, à droite de la porte.' };
  }

  if (/(chien|animal|chat|nourrir)/.test(q)) {
    return { text: 'Les chiens sont les bienvenus, l’eau est au comptoir. Nous n’avons pas de chat à la maison, mais le voisin en a trois.' };
  }

  if (/(recommande|conseille|meilleur|qu'est-ce que je prends|quoi boire|specialite|spécialité)/.test(q)) {
    return {
      text: 'Pour une première fois : un cappuccino chantilly et un irish coffee si le temps est gris. Le soir, l’Aperol Spritz à 9 €, avec les olives de la maison.',
      action: { type: 'book', section: 'aperitifs' },
    };
  }

  if (/(combien|prix|cout|coûte|tarif)/.test(q)) {
    const item = findItems(q).find((i) => !/(combien|prix|tarif)/.test(norm(i.name)));
    if (item) {
      return {
        text: `${item.name}${item.desc ? ` (${item.desc})` : ''} : ${item.price} €. C’est dans « ${item.sectionTitle} » — dites « ouvre la carte » si vous voulez la page.`,
      };
    }
  }

  // direct item hit
  const items = findItems(input);
  if (items.length) {
    const item = items[0];
    const section = sections[item.sectionId];
    return {
      text: `${item.name}${item.desc ? ` (${item.desc})` : ''} — ${item.price} €, dans « ${section.title} ».`,
    };
  }

  // category hit
  for (const cat of CATEGORIES) {
    if (cat.keys.some((k) => q.includes(k))) {
      const res = menuAnswer(cat.id, 'Bien sûr.');
      if (res) return res;
    }
  }

  if (/(carte|menu|feuilleter|livre|page)/.test(q)) {
    return {
      text: 'La carte est un livre. Tournez les pages avec les flèches, la molette ou en glissant du doigt. Je peux l’ouvrir à la page que vous voulez.',
      action: { type: 'book', section: 'chaudes' },
    };
  }

  if (/(merci|au revoir|bonne journee|bonne journée|a bientot|à bientôt)/.test(q)) {
    return { text: 'Avec plaisir. À bientôt à l’Art du Rendez-Vous — le café vous attend.' };
  }

  return {
    text: `Je note « ${input.trim()} ». Je connais la carte, les horaires et l’adresse par cœur : demandez-moi un prix, une bière, un vin, ou dites « ouvre la carte ».`,
  };
}

export function hostReply(input) {
  return answer(input);
}

export const quickPrompts = [
  'Qu’est-ce que tu recommandes ?',
  'Un cappuccino, c’est combien ?',
  'Quelles bières avez-vous ?',
  'Vous êtes ouverts dimanche ?',
];
