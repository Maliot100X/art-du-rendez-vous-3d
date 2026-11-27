/**
 * Art du Rendez-Vous — every word and price on the site lives here.
 * Prices come straight from the printed carte.
 */

export const brand = {
  name: 'Art du Rendez-Vous',
  short: 'A.R.V',
  tagline: 'Café · Bar · Maison',
  address: 'Place du Rendez-Vous, 12',
  city: 'Centre-ville',
  phone: '+32 2 000 00 00',
  email: 'bonjour@artdurendezvous.cafe',
  instagram: 'https://instagram.com',
  maps: 'https://maps.google.com/?q=Art+du+Rendez-Vous+cafe',
  founded: '1998',
  hours: [
    { day: 'Lundi — Jeudi', open: '07:30', close: '22:00' },
    { day: 'Vendredi', open: '07:30', close: '00:00' },
    { day: 'Samedi', open: '08:00', close: '00:00' },
    { day: 'Dimanche', open: '08:00', close: '20:00' },
  ],
  lines: [
    'Torréfaction maison, tous les mardis.',
    'Le café se boit lentement. Le rendez-vous, encore plus.',
    'Terrasse chauffée, jusqu’à la fermeture.',
  ],
};

export const sections = {
  chaudes: {
    id: 'chaudes',
    title: 'Boissons Chaudes',
    kicker: 'Première page',
    note: 'Notre mélange maison — Brésil, Éthiopie, une pointe de cacao. Servi dès 07:30.',
    items: [
      { name: 'Café', price: '3,00' },
      { name: 'Expresso', price: '3,00' },
      { name: 'Thé', price: '3,00' },
      { name: 'Déca', price: '3,00' },
      { name: 'Cappuccino Chantilly', price: '3,50' },
      { name: 'Chocolat Chaud', price: '3,50' },
      { name: 'Café Latte', price: '4,50' },
      { name: 'Double Expresso', price: '4,50' },
      { name: 'Irish Coffee', price: '10,00' },
      { name: 'Supé Pule', price: '4,00' },
      { name: 'Supé Doma', price: '4,00' },
    ],
  },
  froides: {
    id: 'froides',
    title: 'Boissons Froides',
    kicker: 'Sur glace',
    note: 'Eaux, limonades et sodas. La maison ajoute un zeste d’agrume, si vous le demandez.',
    items: [
      { name: 'Eau Plate', price: '2,50' },
      { name: 'Eau Pétillante', price: '2,50' },
      { name: 'Loaza', desc: 'pêche, fraise…', price: '3,00' },
      { name: 'Val Tonic', price: '3,00' },
      { name: 'Val Agrume', price: '3,00' },
      { name: 'Val Orange', price: '3,00' },
      { name: 'Pepsi', price: '3,00' },
      { name: 'Pepsi Max 0', price: '4,00' },
      { name: 'Red Bull', price: '4,00' },
    ],
  },
  bieres: {
    id: 'bieres',
    title: 'Bières',
    kicker: 'Pression & bouteille',
    note: 'Pression servie à 4 °C, verre rincé à l’eau froide. Chimay et Westmalle à la bouteille.',
    items: [
      { name: 'Primus 25 cl', price: '3,50' },
      { name: 'Primus 33 cl', price: '4,00' },
      { name: 'Primus 50 cl', price: '6,50' },
      { name: 'Tango', price: '3,50' },
      { name: 'Carlsberg', price: '4,00' },
      { name: 'Carlsberg 0 %', price: '3,90' },
      { name: 'Blanche Super B', price: '4,50' },
      { name: 'Tongerlo', desc: 'blonde / brune', price: '4,50' },
      { name: 'Mystic Kriek', price: '4,50' },
      { name: 'Chimay', desc: 'blonde / blanche / brune', price: '5,50' },
      { name: 'Duvel', price: '5,50' },
      { name: 'Westmalle', price: '5,50' },
      { name: 'Corona', price: '6,50' },
      { name: 'Oral', price: '6,50' },
    ],
  },
  vins: {
    id: 'vins',
    title: 'Vins',
    kicker: 'Au verre ou à la bouteille',
    note: 'Trois maisons, trois couleurs. Le verre est de 15 cl ; la bouteille se partage.',
    items: [
      { name: 'Vin Rouge', desc: 'verre', price: '4,00' },
      { name: 'Vin Rouge', desc: 'bouteille', price: '20,00' },
      { name: 'Vin Blanc', desc: 'verre', price: '4,00' },
      { name: 'Vin Blanc', desc: 'bouteille', price: '20,00' },
      { name: 'Vin Rosé', desc: 'verre', price: '4,00' },
      { name: 'Vin Rosé', desc: 'bouteille', price: '20,00' },
    ],
  },
  aperitifs: {
    id: 'aperitifs',
    title: 'Apéritifs',
    kicker: 'L’heure dorée',
    note: 'De 17:00 à 19:00, chaque apéritif vient avec trois olives et un peu de fromage.',
    items: [
      { name: 'Porto', desc: 'blanc / rouge', price: '5,00' },
      { name: 'Martini', desc: 'blanc / rouge', price: '5,50' },
      { name: 'Gancia', price: '5,50' },
      { name: 'Pineau de Charentes', price: '5,50' },
      { name: 'Kir', price: '5,50' },
      { name: 'Kir Royal', price: '7,00' },
      { name: 'Campari', price: '7,00' },
      { name: 'Aperol Spritz', price: '9,00' },
    ],
  },
  liqueurs: {
    id: 'liqueurs',
    title: 'Liqueurs',
    kicker: 'Après le repas',
    note: 'Servies au verre à pied, sur glace si vous aimez. La maison offre le sucre roux.',
    items: [
      { name: 'Ricard', price: '6,50' },
      { name: 'Batida', price: '6,50' },
      { name: 'Amaretto', price: '7,00' },
      { name: 'Pisang', price: '6,50' },
      { name: 'Baileys', price: '6,50' },
      { name: 'Bacardi', price: '7,00' },
      { name: 'Cointreau', price: '7,50' },
    ],
  },
  alcools: {
    id: 'alcools',
    title: 'Alcools',
    kicker: 'Le bar',
    note: 'Tous servis à 4 cl, avec un verre d’eau fraîche. Demandez la carte des cocktails.',
    items: [
      { name: 'Vodka', price: '7,00' },
      { name: 'Gin', price: '7,00' },
      { name: 'Rhum', price: '7,00' },
      { name: 'Tequila', price: '7,00' },
      { name: 'Whisky', price: '8,00' },
      { name: 'Jack Daniel’s', price: '8,50' },
    ],
  },
};

/** A spread = the two facing pages of an open book. */
export const spreads = [
  { left: { type: 'title' }, right: { type: 'section', id: 'chaudes' }, label: 'Boissons Chaudes' },
  { left: { type: 'section', id: 'froides' }, right: { type: 'section', id: 'bieres' }, label: 'Froides & Bières' },
  { left: { type: 'section', id: 'vins' }, right: { type: 'section', id: 'aperitifs' }, label: 'Vins & Apéritifs' },
  { left: { type: 'section', id: 'liqueurs' }, right: { type: 'section', id: 'alcools' }, label: 'Liqueurs & Alcools' },
  { left: { type: 'closing' }, right: { type: 'back' }, label: 'La maison' },
];

export const sectionToSpread = spreads.reduce((acc, spread, i) => {
  [spread.left, spread.right].forEach((page) => {
    if (page.type === 'section') acc[page.id] = i;
  });
  return acc;
}, {});

export const houseRules = [
  'On commande au comptoir, on s’assoit où l’on veut.',
  'La terrasse est chauffée : couvertures dans le coffre, à droite.',
  'Un café, un livre, une heure — personne ne vous presse.',
  'Les chiens sont les bienvenus, les tuyaux aussi.',
];

export const stats = [
  { value: '1998', label: 'depuis' },
  { value: '14', label: 'cafés à la carte' },
  { value: '32', label: 'places assises' },
  { value: '07:30', label: 'premier service' },
];
