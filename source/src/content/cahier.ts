/**
 * « Cahier des fondamentaux — Handball seniors » (niveau départemental, saison 2026–2027).
 * Transcription fidèle du document LaTeX CA_fondamentaux1.tex (parties 1 à 3 + annexes).
 * Les fiches pratiques et les séances sont dans ./fiches.ts.
 */
import type {
  ArbreNoeud,
  Cycle,
  Famille,
  FamilleInfo,
  Intention,
  Ligne,
  Paragraphe,
} from './types';

// ============================================================================
// PARTIE 1 — LE JOUEUR
// ============================================================================

/** Introduction de la section « Les neuf intentions défensives regroupées par famille » */
export const INTRO_JOUEUR =
  "Une intention n’est pas un geste : c’est une **décision**. L’entraîneur ne demande pas « fais un pas chassé », il demande « empêche-le de recevoir ». Les neuf intentions se rangent en trois familles, chacune répondant à un objectif distinct.";

/** Paragraphe « Lecture de la progression pédagogique » (après le tableau des familles) */
export const PROGRESSION_PEDAGOGIQUE =
  "**Lecture de la progression pédagogique** : on enseigne d’abord PROTÉGER (sécurité, tenir le duel), puis PERTURBER (agressivité, gagner du temps), puis RÉCUPÉRER (prise de risque maîtrisée). L’entraîneur ne lance pas la récupération avant que la protection soit fiable.";

/** resume = colonne « Objectif » du tableau des trois familles */
export const FAMILLES: FamilleInfo[] = [
  {
    id: 'perturber',
    nom: 'Perturber',
    couleur: '#C0392B',
    resume: "Empêcher l’attaquant de s’organiser : l’attaquer avant qu’il ne joue",
  },
  {
    id: 'proteger',
    nom: 'Protéger',
    couleur: '#1F6FB2',
    resume: "Empêcher le but : fermer l’espace, soutenir, s’opposer",
  },
  {
    id: 'recuperer',
    nom: 'Récupérer',
    couleur: '#1E8449',
    resume: "Prendre le ballon",
  },
];

/** Colonne « Somme des actions » du tableau des trois familles */
export const ACTIONS_FAMILLE: Record<Famille, string> = {
  perturber: "Agir avant, sur l’attaquant",
  proteger: "Tenir, résister",
  recuperer: "Prendre l’initiative sur le ballon",
};

/** « Principe de famille » de chaque sous-section Famille 1/2/3 */
export const PRINCIPES_FAMILLE: Record<Famille, string> = {
  perturber:
    "L’attaquant est plus efficace quand il a le temps de lire. On lui retire ce temps. On agit sur l’attaquant, pas sur le but : on accepte donc un risque d’espace, compensé par le placement des partenaires.",
  proteger:
    "C’est la famille de la sécurité. On accepte de concéder des tirs de loin plutôt que des tirs de près. Tout se joue sur la distance, l’orientation du corps et la solidarité entre voisins.",
  recuperer:
    "La plus rentable et la plus risquée. Elle ne s’exerce que quand la protection est assurée et que le rapport de forces est favorable. On enseigne d’abord à **ne pas tenter** une interception perdante.",
};

/**
 * Les neuf intentions. `definition` : le document n’a pas de phrase de définition par intention ;
 * on reprend le glossaire (annexe) quand il existe, sinon l’objectif de la fiche associée
 * (Neutraliser → fiche 4, Contrer → fiche 6).
 */
export const INTENTIONS: Intention[] = [
  {
    n: 1,
    id: 'harceler',
    nom: 'Harceler',
    famille: 'perturber',
    definition: "Perturber le porteur pour l’obliger à des transmissions difficiles.",
    cible: 'Porteur',
    repondA: "Au porteur de balle, dès la réception.",
    reperes: [
      "Le défenseur est sur le porteur *avant* qu’il n’ait le ballon en mains",
      "Mains actives",
      "L’attaquant doit jouer dos au but ou latéralement",
    ],
    prerequis: ["Vitesse de réaction", "Position fléchie", "Pas chassés", "Contact réglementaire"],
    erreurs: ["Arriver trop tard", "Se jeter", "Plaquer par l’arrière"],
    fiches: [1],
    prerequisCle: "Réaction, pas chassés",
    erreurN1: "Arriver trop tard",
  },
  {
    n: 2,
    id: 'dissuader',
    nom: 'Dissuader',
    famille: 'perturber',
    definition: "Empêcher un attaquant de recevoir la balle par le placement.",
    cible: 'Non-porteur',
    repondA: "Au non-porteur, sur la ligne de passe.",
    reperes: [
      "Le défenseur coupe le trajet de la passe",
      "L’attaquant renonce ou joue long",
      "La passe n’est pas tentée",
    ],
    prerequis: [
      "Placement dans le triangle ballon–adversaire–but",
      "Prise d’information simultanée",
      "Distance juste",
    ],
    erreurs: [
      "Tendre le bras sans bouger les jambes",
      "Fixer le ballon",
      "Se faire passer dans le dos",
    ],
    fiches: [2],
    prerequisCle: "Placement sur la ligne de passe",
    erreurN1: "Bras sans jambes",
  },
  {
    n: 3,
    id: 'excentrer',
    nom: 'Excentrer',
    famille: 'perturber',
    definition: "Interdire l’intérieur, obliger l’attaquant à jouer vers l’extérieur (fermer l’intérieur).",
    cible: 'Porteur',
    repondA: "Au porteur, quand il attaque l’axe.",
    reperes: [
      "Le défenseur place son corps entre le ballon et l’intérieur",
      "Un pied sur l’axe",
      "Il « invite » vers l’extérieur",
    ],
    prerequis: [
      "Demi-retrait",
      "Connaissance du couloir du bras tireur",
      "Coordination avec le voisin",
    ],
    erreurs: ["Ouvrir l’intérieur sur un contre-pied", "Reculer droit", "Croiser les jambes"],
    fiches: [3],
    prerequisCle: "Demi-retrait, orientation",
    erreurN1: "Ouvrir l’intérieur",
  },
  {
    n: 4,
    id: 'neutraliser',
    nom: 'Neutraliser',
    famille: 'proteger',
    definition: "S’opposer licitement à la progression du porteur.",
    cible: 'Porteur',
    repondA: "Au porteur qui progresse balle en main.",
    reperes: [
      "Le défenseur gagne du terrain vers l’avant, ferme les appuis",
      "L’attaquant doit s’arrêter, passer ou reculer",
      "Pas de faute",
    ],
    prerequis: ["Équilibre", "Gainage", "Position du corps", "Maîtrise des règles de contact"],
    erreurs: ["Se jeter", "Plaquer", "Reculer en ligne droite", "Ceinturer"],
    fiches: [4],
    prerequisCle: "Équilibre, corps-obstacle",
    erreurN1: "Se jeter",
  },
  {
    n: 5,
    id: 'aider',
    nom: 'Aider / couvrir',
    famille: 'proteger',
    definition: "Soutenir l’action défensive d’un partenaire en difficulté face au porteur.",
    cible: 'Partenaire',
    repondA: "Au partenaire battu, ou au pivot en danger.",
    reperes: [
      "Quand un partenaire est éliminé, le voisin glisse et prend la ligne de tir",
      "Le pivot est pris à deux (devant/derrière)",
    ],
    prerequis: [
      "Lecture du duel du partenaire",
      "Déplacement sans ouvrir son propre secteur",
      "Communication",
    ],
    erreurs: [
      "Aider trop tôt (ouvrir son secteur)",
      "Aider sans bouger les jambes",
      "Se retrouver à deux sur le porteur et seul sur le pivot",
    ],
    fiches: [5],
    prerequisCle: "Lecture du duel, communication",
    erreurN1: "Aider trop tôt",
  },
  {
    n: 6,
    id: 'contrer',
    nom: 'Contrer',
    famille: 'proteger',
    definition: "S’opposer à la trajectoire du tir, en lien avec le gardien.",
    cible: 'Tireur',
    repondA: "Au tireur.",
    reperes: [
      "Le ballon est touché par le défenseur sans qu’il sorte de sa zone",
      "Le tireur doit lever ou changer son tir",
    ],
    prerequis: [
      "Lecture de l’appel et du bras",
      "Timing (pas de retard avant la détente)",
      "Détente",
      "Travail avec le gardien",
    ],
    erreurs: [
      "Contrer à contretemps (faute sur le tireur)",
      "Bras levés trop longtemps",
      "Contrer le mauvais bras",
    ],
    fiches: [6],
    prerequisCle: "Timing, détente",
    erreurN1: "Contrer à contretemps",
  },
  {
    n: 7,
    id: 'glisser',
    nom: 'S’aligner / glisser',
    famille: 'proteger',
    definition: "Déplacement collectif du bloc du côté du ballon.",
    cible: 'Le bloc',
    repondA: "Au mouvement du ballon le long de la ligne.",
    reperes: [
      "La ligne se déplace d’un seul bloc",
      "Les intervalles restent constants",
      "Personne ne traverse le ballon",
    ],
    prerequis: ["Synchronisation", "Communication", "Endurance de force", "Pas chassés"],
    erreurs: [
      "Glisser trop tard (trou)",
      "Glisser trop tôt (déséquilibre)",
      "Casser la ligne sur une feinte",
    ],
    fiches: [7],
    prerequisCle: "Synchronisation, endurance",
    erreurN1: "Glisser trop tard",
  },
  {
    n: 8,
    id: 'intercepter',
    nom: 'Intercepter',
    famille: 'recuperer',
    definition: "Récupérer, en anticipant, le ballon adressé à un partenaire.",
    cible: 'Passe',
    repondA: "À la passe.",
    reperes: ["Le défenseur part au moment de la passe, capte ou dévie le ballon"],
    prerequis: [
      "Triple prise d’information (porteur, cible, adversaire direct)",
      "Démarrage explosif",
      "Gestion du risque",
    ],
    erreurs: [
      "Intercepter par jeu (laisser un trou)",
      "Partir trop tôt",
      "Regarder la passe et pas le ballon",
    ],
    fiches: [8],
    prerequisCle: "Triple prise d’info, démarrage",
    erreurN1: "Intercepter par jeu",
  },
  {
    n: 9,
    id: 'subtiliser',
    nom: 'Subtiliser',
    famille: 'recuperer',
    definition: "Prendre le ballon sans arracher ni frapper.",
    cible: 'Porteur',
    repondA: "Au porteur, sur son dribble ou sa réception.",
    reperes: [
      "Le défenseur agit sur le ballon au moment du dribble",
      "La prise est propre, sans faute",
    ],
    prerequis: [
      "Timing sur le dribble",
      "Vigilance",
      "Maîtrise du contact",
      "Rapidité de main",
    ],
    erreurs: ["Griffer", "Arracher", "Se jeter sur le ballon et être éliminé"],
    fiches: [9],
    prerequisCle: "Timing sur le dribble",
    erreurN1: "Arracher, griffer",
  },
];

/**
 * Arbre de décision « Comment un défenseur choisit son intention ».
 * Le document donne deux branches (défenseur du porteur / du non-porteur) et leurs situations ;
 * les questions du 2e niveau sont des intitulés d’affichage.
 */
export const ARBRE: ArbreNoeud = {
  question: "Comment un défenseur choisit son intention : de qui suis-je le défenseur ?",
  choix: [
    {
      reponse: "Je suis le défenseur du porteur de balle",
      suite: {
        question: "Que fait le porteur ?",
        choix: [
          { reponse: "L’attaquant vient de recevoir", suite: { intention: 'harceler' } },
          { reponse: "Il cherche à pénétrer par l’axe", suite: { intention: 'excentrer' } },
          {
            reponse: "Il progresse balle en main vers le but",
            suite: { intention: 'neutraliser' },
          },
          { reponse: "Il arme son tir", suite: { intention: 'contrer' } },
        ],
      },
    },
    {
      reponse: "Je suis le défenseur du non-porteur",
      suite: {
        question: "Que se passe-t-il ?",
        choix: [
          { reponse: "Mon adversaire veut recevoir", suite: { intention: 'dissuader' } },
          {
            reponse: "Mon voisin est battu ou sollicité par le pivot",
            suite: { intention: 'aider', note: "Aider / couvrir" },
          },
          {
            reponse: "Le ballon circule le long de la ligne",
            suite: { intention: 'glisser', note: "M’aligner / glisser" },
          },
          {
            reponse: "La passe part vers mon adversaire",
            suite: { intention: 'intercepter' },
          },
          { reponse: "L’adversaire dribble", suite: { intention: 'subtiliser' } },
        ],
      },
    },
  ],
};

// ------------------------------------------------- organisation individuelle --

/** Phrase d’introduction de « L’organisation individuelle du joueur » */
export const CHAINE_DEFENSIVE =
  "La chaîne défensive : **je vois → je me place → je m’oriente → je me déplace → j’agis → je communique → je gère la faute.**";

export const ORGA_INDIVIDUELLE: Paragraphe[] = [
  {
    titre: 'Je vois',
    texte:
      "Quatre sources lues en permanence : le ballon, le but à défendre (gardien, angle), mon adversaire direct (bras fort, appuis), mes partenaires (qui a besoin d’aide) et le pivot. Un défenseur qui ne voit que le ballon est toujours en retard.",
  },
  {
    titre: 'Je me place',
    texte:
      "Distance de combat : un bras tendu + un pas (1 à 1,5 m), adaptée à la vitesse du porteur. Corps fléchi, bassin bas, pieds largeur de bassin, demi-retrait, appuis sur l’avant du pied. Je suis entre mon adversaire et le but, en légère avance. Je me place par rapport au bras tireur sans perdre l’intérieur. Mains : une vers le ballon, l’autre en protection ou en signal.",
  },
  {
    titre: 'Je m’oriente',
    texte:
      "J’ouvre le corps pour voir ballon *et* but. J’oriente le porteur vers mon aide, vers l’extérieur ou vers le côté faible. Je refuse le couloir de jeu direct.",
  },
  {
    titre: 'Je me déplace',
    texte:
      "Pas chassés sans croiser les jambes ; courses arrière et latérales ; reprises d’appuis ; jamais de saut sans raison. Le déplacement suit le ballon, pas la feinte. Après un duel perdu : repli immédiat, sans traîner.",
  },
  {
    titre: 'J’agis sur le ballon',
    texte:
      "Au bon moment : à la réception (harcèlement), sur la passe (interception), sur le dribble (subtilisation), sur le tir (contre). Sans faute : mains ouvertes, pas d’arraché, pas de contact dans le dos.",
  },
  {
    titre: 'Je communique',
    texte:
      "Annonces courtes, avant l’action : « seul », « prends-le », « change », « pivot », « glisse », « aide », « je sors ». La communication s’entraîne comme un geste.",
  },
  {
    titre: 'Je gère la faute',
    texte:
      "Trois issues du duel : gagner le ballon (risque maximal), retarder et orienter (risque moyen), concéder la faute utile (dernier recours). Règle d’entraînement : « on ne prend jamais une faute par défaut de jambes ».",
  },
];

export const PREREQUIS_TRANSVERSAUX: Ligne[] = [
  {
    domaine: 'Physique',
    prerequis: "Vitesse de réaction (10 m), répétition des pas chassés, gainage, mobilité",
    observe: "Tenir la position fléchie 30 s ; vitesse de glissement sur 4 m",
  },
  {
    domaine: 'Technique',
    prerequis: "Pas chassés, courses arrière, reprise d’appuis, contact, prise de balle",
    observe: "Déplacement latéral sans croiser les jambes",
  },
  {
    domaine: 'Cognitif',
    prerequis: "Prises d’information multiples, lecture du duel, décision",
    observe:
      "Le joueur regarde-t-il le ballon ou son adversaire ? Sait-il expliquer son choix ?",
  },
  {
    domaine: 'Réglementaire',
    prerequis: "Contact de face sur le porteur, 6 m, 3 s, 3 pas, 2 minutes",
    observe: "Nombre et nature des fautes par séance",
  },
  {
    domaine: 'Mental',
    prerequis: "Concentration, courage, persévérance",
    observe: "Comportement après un duel perdu",
  },
];

// ---------------------------------------------------------------- le 1c1 --

export const DUELS: Ligne[] = [
  {
    situation: "Face à face à l’arrêt",
    cherche: "Fixer, passer, tirer",
    reponse:
      "Distance de combat, fermer le couloir du bras, ne pas reculer au-delà de deux pas",
  },
  {
    situation: "Débordement intérieur",
    cherche: "Gagner l’axe",
    reponse: "Demi-retrait côté intérieur, orienter vers la ligne de touche",
  },
  {
    situation: "Débordement extérieur",
    cherche: "Gagner la ligne de fond",
    reponse: "Accompagner sans se faire passer, fermer la ligne de fond",
  },
  {
    situation: "Duel avec dribble",
    cherche: "Passer en vitesse",
    reponse: "Travailler le ballon sur le dribble, maintenir la distance, ne pas plonger",
  },
  {
    situation: "Changement de direction / de rythme",
    cherche: "Surprendre",
    reponse: "Reprise d’appuis, ne pas se faire déporter, rester entre ballon et but",
  },
  {
    situation: "Pivot dos au but",
    cherche: "S’ouvrir un espace, tirer",
    reponse: "Contact de face, ne pas tourner le dos, une main sur le ballon",
  },
  {
    situation: "1c1 + donneur",
    cherche: "Jouer le 2c1",
    reponse:
      "Dissuader le donneur, ne pas sortir sur le porteur, rester dans le couloir du tireur",
  },
];

export const ISSUES_DUEL: Paragraphe[] = [
  {
    titre: "Gagner le ballon (interception, subtilisation, contre)",
    texte: "Le plus rentable, le plus risqué.",
  },
  {
    titre: "Retarder et orienter",
    texte: "Gagner du temps jusqu’à l’aide, envoyer l’attaquant vers le côté faible.",
  },
  {
    titre: "Concéder la faute utile",
    texte: "Faute propre, de face, sans risque de 2 minutes, quand le tir est imminent.",
  },
];

export const UN_C_UN_OFFENSIF: {
  armes: string;
  prerequis: string;
  erreurs: string;
  progression: string[];
} = {
  armes:
    "Feinte (passe, corps, tir, regard) · changement de direction (crochet, virage, contre-pied) · changement de rythme (arrêt-départ) · débordement interne ou externe · appui sur le partenaire (écran, croisé, relais, passe-et-va) · tir varié (appui, suspension, course, effet, bras raccourci).",
  prerequis:
    "Passe et réception en course, dribble, arrêts-départs, appuis, tir varié ; vitesse sur 5-10 m, coordination, dissociation, équilibre ; lecture du défenseur (distance, côté fort, orientation), décision rapide, acceptation du duel ; 3 pas, 3 secondes, dribble, contact.",
  erreurs:
    "Reculer en ligne droite ; croiser les jambes ; regarder le ballon au lieu de l’adversaire ; se jeter ; mains trop hautes ou trop basses ; se faire passer sur le dribble ; perdre le contact au changement de direction ; plaquer par l’arrière.",
  progression: [
    "1c1 sans ballon",
    "1c1 avec ballon dans un couloir",
    "1c1 avec donneur",
    "2c2",
    "3c3 avec obligation de duel",
  ],
};

export const DUEL_GARDIEN =
  "Le gardien est un défenseur comme les autres : mêmes intentions (dissuader, contrer, s’aligner). Prérequis : position de base (pieds largeur de bassin, épaules face au tireur), déplacement latéral sans croiser, réactivité, dissociation, lecture du tireur (appel, épaule, bras), réduction de l’angle, choix sortie/maintien. **Lien défenseur–gardien** : le défenseur oriente le tireur vers le côté fort du gardien, ferme un bras, ne masque jamais son gardien.";

/** « Profil de prérequis minimal (seniors, département) » */
export const PROFIL_PREREQUIS: Paragraphe[] = [
  {
    titre: 'Technique',
    texte:
      "Passe et réception en course, dribble, tir en appui et en suspension, tir de 9 m, démarquage, arrêts-départs.",
  },
  {
    titre: 'Physique',
    texte:
      "Vitesse de réaction et d’accélération sur 10 m, endurance de force, équilibre, gainage.",
  },
  {
    titre: 'Tactique',
    texte:
      "Prise d’information multiple, lecture du duel, respect des consignes, changement de statut.",
  },
  {
    titre: 'Mental',
    texte: "Concentration, engagement, gestion de l’échec, communication.",
  },
  {
    titre: 'Réglementaire',
    texte: "Contact, zone, temps de jeu — condition de la défense licite.",
  },
];

// ============================================================================
// PARTIE 2 — LE COLLECTIF
// ============================================================================

export const INTRO_COLLECTIF =
  "Un système n’est jamais une fin : c’est le moyen de faire vivre les intentions.";

export const PRINCIPES_COLLECTIFS: Paragraphe[] = [
  { titre: 'Alignement', texte: "La ligne est une chaîne ; un pas de retard = un trou." },
  {
    titre: 'Étagement et profondeur',
    texte: "Lignes décalées (6 m / 9 m) ; la profondeur protège le centre.",
  },
  {
    titre: 'Glissement',
    texte: "Le bloc glisse du côté du ballon ; le joueur du côté faible se place en aide.",
  },
  {
    titre: 'Changement',
    texte:
      "Quand un attaquant change d’intervalle, on le passe au voisin et on prend le nouvel adversaire.",
  },
  {
    titre: 'Aide et couverture',
    texte: "Le voisin du défenseur qui sort couvre son secteur.",
  },
  {
    titre: 'Sortie ou non',
    texte: "La décision de sortir sur le porteur est collective et annoncée.",
  },
  {
    titre: 'Prise en charge du pivot',
    texte: "À deux (devant/derrière), sans ceinturer.",
  },
  {
    titre: 'Communication',
    texte: "Annonce avant l’action (« je sors », « je glisse », « change », « pivot »).",
  },
  {
    titre: 'Relation avec le gardien',
    texte: "Le défenseur oriente, le gardien protège ; on ne masque jamais.",
  },
  {
    titre: 'Infériorité',
    texte: "Après une exclusion, on se resserre (3-2 ou 2-3), on ferme l’axe.",
  },
  {
    titre: 'Repli',
    texte: "Trois rideaux — gêner la relance, dissuader la passe longue, intercepter.",
  },
];

export const SYSTEMES: Ligne[] = [
  {
    systeme: "Homme à homme tout terrain",
    principe: "Chacun suit un adversaire dès la perte du ballon",
    forces: "Pression, récupération haute",
    limites: "Espaces dans le dos",
    prerequis: "1c1 solide, condition physique, règles de changement",
    quand: "Adversaire lent à s’organiser",
  },
  {
    systeme: "Homme à homme dans la zone (1-5 H/H)",
    principe: "Un marquage individuel, les autres en zone",
    forces: "Marque un joueur clé sans déséquilibrer le bloc",
    limites: "L’individuel peut être éliminé",
    prerequis: "Un joueur capable de suivre un adversaire précis",
    quand: "Neutraliser un demi-centre",
  },
  {
    systeme: "0-6",
    principe: "Six en ligne sur 6 m, glissement",
    forces: "Solidité, simplicité, protège le gardien",
    limites: "Tirs de loin, dépend du gardien",
    prerequis: "Glissement, communication, endurance",
    quand: "Base de référence",
  },
  {
    systeme: "1-5 (zone)",
    principe: "Un avancé qui flotte, cinq en ligne",
    forces: "Gêne la première passe, coupe le jeu vers le centre",
    limites: "L’avancé dépense beaucoup ; intervalles si la ligne ne glisse pas",
    prerequis: "L’avancé lit quand sortir/rentrer",
    quand: "Adversaire qui joue par le centre",
  },
  {
    systeme: "1-5 mixte",
    principe: "L’avancé marque le demi-centre, cinq en zone",
    forces: "Neutralise le meneur",
    limites: "Dépend de la qualité de l’individuel",
    prerequis: "1c1, discipline collective",
    quand: "Adversaire qui dépend de son demi-centre",
  },
  {
    systeme: "3-3",
    principe: "Trois avancés, trois en ligne",
    forces: "Pression sur les arrières, dissuasion intérieure",
    limites: "Dépense physique, intervalles",
    prerequis: "Vitesse, lecture, couverture",
    quand: "Adversaire à deux demis-centres",
  },
  {
    systeme: "4-2",
    principe: "Quatre avancés, deux en ligne",
    forces: "Agressive, récupération haute",
    limites: "Espace dans la profondeur",
    prerequis: "Lecture, vitesse, couverture",
    quand: "Adversaire à jeu lent",
  },
  {
    systeme: "5-1",
    principe: "Cinq avancés, un libéro",
    forces: "Pression maximale",
    limites: "Très exigeante, vulnérable aux passes longues",
    prerequis: "Condition physique, couverture du libéro",
    quand: "Fin de mi-temps, retard au score",
  },
  {
    systeme: "3-2-1",
    principe: "Trois lignes étagées",
    forces: "Défense de récupération, couvre l’axe",
    limites: "Lecture fine, vitesse de glissement",
    prerequis: "Automatismes, communication",
    quand: "Adversaire rapide et large",
  },
  {
    systeme: "2-4",
    principe: "Deux avancés, quatre en ligne",
    forces: "Couvre l’axe, s’adapte",
    limites: "Pression limitée",
    prerequis: "Placement, glissement",
    quand: "Attaque à deux pivots",
  },
];

/** « Changer de système en cours de match » */
export const CHANGER_SYSTEME =
  "Le changement s’annonce (un joueur donne le signal), se fait sur un temps mort ou sur une situation identifiable, et se répète à l’entraînement. Risque principal : l’intervalle ouvert pendant la transition. Un système ne se change pas « pour voir » : il se change pour répondre à un problème identifié.";

/** « Principes offensifs communs » */
export const PRINCIPES_OFFENSIFS: string[] = [
  "Écartement",
  "Étagement et profondeur (trapèze)",
  "Fixer pour décaler",
  "Désaligner",
  "Traverser et contourner",
  "Jeu à deux (passe-et-va, appui, relais, écran)",
  "Jeu au travers",
  "Alternance intérieur/extérieur",
  "Renversement",
  "Supériorité numérique",
];

export const ATTAQUER: Ligne[] = [
  {
    dispositif: "0-6",
    lecture: "Six alignés, un par intervalle ; espaces sur les ailes, dos du pivot, 9-10 m",
    solutions:
      "Écarter au maximum ; fixer et déborder ; jouer le pivot ; écran ; traversée du demi-centre ; renversement ; tir de loin",
    pieges: "Jouer trop près, passes lentes, tirer sans replacement, oublier le pivot",
  },
  {
    dispositif: "1-5 (zone)",
    lecture: "Un avancé flotte devant, ligne de cinq découverte",
    solutions:
      "Jouer dans l’intervalle derrière l’avancé ; pivot pour le fixer ; renversement ; tir de loin pour le faire sortir ; 2c1",
    pieges: "Jouer dans les pieds de l’avancé, passes hautes",
  },
  {
    dispositif: "1-5 mixte",
    lecture: "L’avancé suit le demi-centre",
    solutions:
      "Libérer le demi-centre (écran, croisé) ; 2c1 sur l’avancé ; jouer l’espace laissé ; attaquer le côté opposé ; profiter du surnombre",
    pieges: "Subir le marquage, oublier le surnombre",
  },
  {
    dispositif: "3-3",
    lecture: "Trois avancés, trois en ligne",
    solutions:
      "Jeu dans le dos des avancés ; pivot ; jeu à deux sur les ailes ; tir de loin pour fixer ; renversement",
    pieges: "Passes longues interceptées, entrer dans la zone des avancés",
  },
  {
    dispositif: "4-2",
    lecture: "Quatre avancés, deux en ligne",
    solutions: "Jeu par les ailes (2c1) ; axe avec le pivot ; écrans ; tir de loin",
    pieges: "Passer au centre, oublier l’ailier",
  },
  {
    dispositif: "5-1",
    lecture: "Cinq avancés, un libéro",
    solutions:
      "Passe au pivot entre libéro et cinquième ; écrans sur le libéro ; 2c1 contre le libéro ; renversements rapides ; tir de loin",
    pieges: "Passes au-dessus des cinq, jeu lent",
  },
  {
    dispositif: "3-2-1",
    lecture: "Trois lignes étagées",
    solutions:
      "Jeu par les côtés ; passes dans le dos des lignes ; pivot ; changement d’aile rapide",
    pieges: "Jeu dans l’axe, jeu lent",
  },
  {
    dispositif: "Homme à homme",
    lecture: "Chaque défenseur suit son adversaire",
    solutions:
      "Jeu en profondeur, courses croisées, écrans, 1c1, démarquage du pivot, jeu rapide",
    pieges: "Jouer à l’arrêt, subir le contact",
  },
];

export const SUPERIORITE: Paragraphe[] = [
  {
    titre: '6 contre 5',
    texte: "Étirer, renverser, jouer le pivot, tirer de loin, ne pas se précipiter.",
  },
  {
    titre: '5 contre 6',
    texte: "Garder le ballon, gagner du temps, jouer à deux.",
  },
];

export const TRANSITION: Paragraphe[] = [
  {
    titre: 'Montée de balle',
    texte:
      "Écartement, étagement, profondeur ; trois vagues — contre-attaque (0-4 s), attaque rapide (4-8 s), attaque placée.",
  },
  {
    titre: 'Repli',
    texte: "Trois rideaux — harceler le porteur, dissuader la passe longue, intercepter.",
  },
  {
    titre: 'Changement de statut',
    texte: "Le premier réflexe après la perte du ballon déclenche tout le reste.",
  },
];

// ============================================================================
// PARTIE 3 — LE PLANNING
// ============================================================================

export const PERIODISATION =
  "Une saison de seniors département se joue sur **6 cycles** (environ 32 semaines de travail). Le principe : **une intention dominante par cycle**, toujours associée à un système défensif et à une attaque de dispositif. On ne travaille pas tout en même temps ; on construit par couches.";

/** « Chaque cycle suit la même ossature » */
export const OSSATURE: Ligne[] = [
  { etape: 'Découverte', contenu: "Le problème est posé, on nomme l’intention", seances: '1' },
  { etape: 'Construction', contenu: "Situations analytiques, fiches 1 à 9", seances: '2 à 3' },
  { etape: 'Application', contenu: "Jeu collectif, fiches 10 à 15", seances: '2' },
  { etape: 'Évaluation', contenu: "Grille d’observation, match à thème", seances: '1' },
];

/** Tableau « Le planning de la saison » + paragraphe descriptif de chaque cycle */
export const CYCLES: Cycle[] = [
  {
    n: 0,
    nom: 'Reprise',
    semaines: 2,
    periode: 'Mi-août',
    theme: 'Remise en route',
    intentions: 'Toutes (révision)',
    collectif: '0-6 de référence',
    evaluation: 'Batterie de tests initiale',
    contenus: 'Appuis, condition physique, révision',
    texte:
      "Tests physiques et techniques, remise en route des appuis, installation du 0-6 de référence. Aucune charge tactique nouvelle.",
  },
  {
    n: 1,
    nom: 'Défendre ensemble',
    semaines: 6,
    periode: 'Sept–oct',
    theme: 'Tenir le bloc',
    intentions: 'Neutraliser · glisser',
    collectif: '0-6',
    evaluation: 'Grille individuelle (placement, déplacement)',
    contenus: 'Distance de combat, glissement, pivot',
    texte:
      "On construit le bloc : placement, distance de combat, glissement, prise du pivot. L’attaque travaille l’écartement et la fixation contre une 0-6.",
  },
  {
    n: 2,
    nom: 'Gagner le duel',
    semaines: 5,
    periode: 'Nov–déc',
    theme: 'Le 1c1',
    intentions: 'Harceler · excentrer · neutraliser',
    collectif: '0-6 + sortie',
    evaluation: 'Test 1c1 chiffré',
    contenus: 'Duels, sortie, débordement',
    texte:
      "Le 1c1 devient l’outil central, des deux côtés du ballon. La défense ajoute la sortie sur le porteur (défense ouverte/fermée). L’attaque travaille le débordement et le jeu à deux.",
  },
  {
    n: 3,
    nom: 'Reconstruire',
    semaines: 3,
    periode: 'Janv',
    theme: 'Reprise après trêve',
    intentions: 'Aider/couvrir · dissuader',
    collectif: '0-6 + 1-5',
    evaluation: 'Observation des aides',
    contenus: 'Aide, couverture, dissuasion',
    texte:
      "Après la trêve : condition physique, révision, puis introduction de l’aide et de la couverture, de la dissuasion. Introduction de la 1-5.",
  },
  {
    n: 4,
    nom: 'Varier',
    semaines: 6,
    periode: 'Fév–mars',
    theme: 'Changer de système',
    intentions: 'Toutes + intercepter',
    collectif: '1-5, 1-5 mixte, 3-3',
    evaluation: 'Match à thème + grille',
    contenus: 'Changement de système, attaque des dispositifs',
    texte:
      "Le groupe apprend à changer de système et à attaquer plusieurs dispositifs : 1-5, 1-5 mixte, 3-3. Les intentions sont réinvesties dans des contextes différents.",
  },
  {
    n: 5,
    nom: 'Récupérer haut',
    semaines: 4,
    periode: 'Avril',
    theme: 'Défenses hautes',
    intentions: 'Intercepter · subtiliser · contrer',
    collectif: '4-2, 5-1, H/H',
    evaluation: 'Test d’interception',
    contenus: 'Pressing, prise de risque, contre',
    texte:
      "Défenses hautes (4-2, 5-1), homme à homme, travail de l’interception et de la subtilisation. Préparation de la phase finale.",
  },
  {
    n: 6,
    nom: 'Finaliser',
    semaines: 5,
    periode: 'Mai–juin',
    theme: 'Le match',
    intentions: 'Toutes en situation',
    collectif: 'Tous, changements',
    evaluation: 'Batterie de tests finale',
    contenus: 'Situations spéciales, fin de match',
    texte:
      "Tout en situation : match à thème, supériorité/infériorité, situations spéciales, gestion de fin de match. Évaluation finale.",
  },
];

export const CYCLE_DETAILLE: { titre: string; semaines: Ligne[] } = {
  titre: "Un cycle détaillé : « Gagner le duel » (5 semaines, 2 séances + 1 match)",
  semaines: [
    {
      sem: '1',
      a: "Diagnostic : 1c1 dans un couloir, comptage",
      b: "Technique : pas chassés, fermeture du couloir du bras",
      situation: "Fiche 3 (le couloir)",
      objectif: "« Ne jamais être battu par l’axe »",
    },
    {
      sem: '2',
      a: "Harcèlement : pressing à la réception",
      b: "1c1 + donneur",
      situation: "Fiche 1 + fiche 9",
      objectif: "Gagner des ballons sur la relance",
    },
    {
      sem: '3',
      a: "Neutraliser : gagner la zone",
      b: "2c2 en largeur",
      situation: "Fiche 4",
      objectif: "Zéro faute inutile",
    },
    {
      sem: '4',
      a: "Défense de la 0-6 avec sortie",
      b: "Attaque de la 0-6 par le débordement",
      situation: "Fiches 10 et 11",
      objectif: "Sortir sur le porteur sans ouvrir d’intervalle",
    },
    {
      sem: '5',
      a: "Évaluation : test 1c1 chiffré",
      b: "Match à thème 6c6",
      situation: "Grille d’observation",
      objectif: "Bilan de cycle",
    },
  ],
};

/** « Batterie de tests (repères seniors, département) » */
export const TESTS: Ligne[] = [
  {
    test: "Vitesse de réaction",
    protocole: "Départ sur signal, 10 m chronométré",
    repere: "< 1,9 s",
    renseigne: "Harcèlement, interception",
  },
  {
    test: "Glissement",
    protocole: "4 × 9 m en pas chassés, sans croiser",
    repere: "< 9 s, sans faute de pas",
    renseigne: "Alignement, glissement",
  },
  {
    test: "Gainage",
    protocole: "Position fléchie de défense, tenue chronométrée",
    repere: "> 45 s",
    renseigne: "Neutraliser, tenir la position",
  },
  {
    test: "1c1 chiffré",
    protocole: "10 duels contre un adversaire de même niveau, dans un couloir",
    repere: "60 % de duels gagnés ou retardés",
    renseigne: "Toutes les intentions",
  },
  {
    test: "Tirs de 9 m",
    protocole: "10 tirs, 5 à gauche, 5 à droite",
    repere: "50 % cadrés",
    renseigne: "Attaque, relation avec le gardien",
  },
  {
    test: "Interception",
    protocole: "4c2 en circulation, 2 minutes",
    repere: "≥ 2 interceptions, ≤ 2 trous",
    renseigne: "Dissuasion, prise de risque",
  },
];

/** « Grille d’observation individuelle » : niveaux 1 à 4 */
export const GRILLE: { critere: string; niveaux: [string, string, string, string] }[] = [
  {
    critere: "Prise d’information",
    niveaux: [
      "Ne voit que le ballon",
      "Voit ballon + adversaire",
      "Voit aussi le but",
      "Voit aussi ses partenaires",
    ],
  },
  {
    critere: "Placement",
    niveaux: [
      "À côté de l’adversaire",
      "Entre adversaire et but",
      "Distance de combat, demi-retrait",
      "Orienté, ferme le couloir du bras",
    ],
  },
  {
    critere: "Déplacement",
    niveaux: [
      "Croise les jambes",
      "Pas chassés sur 2-3 m",
      "Glisse sur la ligne",
      "Glisse et change de direction à vitesse maximale",
    ],
  },
  {
    critere: "1c1",
    niveaux: ["Se jette", "Retarde", "Oriente", "Gagne le ballon ou ferme sans faute"],
  },
  {
    critere: "Aide",
    niveaux: ["Ne couvre pas", "Couvre trop tard", "Couvre son voisin", "Couvre et communique"],
  },
  {
    critere: "Faute",
    niveaux: [
      "Faute grossière",
      "Faute par défaut de jambes",
      "Faute utile",
      "Zéro faute inutile",
    ],
  },
  {
    critere: "Communication",
    niveaux: ["Muet", "Réagit", "Annonce avant", "Organise le bloc"],
  },
];

// ============================================================================
// ANNEXES
// ============================================================================

export const GLOSSAIRE: { terme: string; definition: string }[] = [
  { terme: "Aide", definition: "Soutenir l’action défensive d’un partenaire en difficulté face au porteur" },
  { terme: "Alignement", definition: "Position sur une même ligne de plusieurs défenseurs, qui permet les changements" },
  { terme: "Changement", definition: "Prise en charge d’un adversaire qui change d’intervalle, en le passant au voisin" },
  { terme: "Couloir de jeu direct", definition: "Espace entre le porteur et le but, que le défenseur doit fermer" },
  { terme: "Couverture", definition: "Placement de soutien d’un défenseur proche du partenaire situé face au porteur" },
  { terme: "Distance de combat", definition: "Distance de duel : un bras tendu + un pas (1 à 1,5 m)" },
  { terme: "Dissuader", definition: "Empêcher un attaquant de recevoir la balle par le placement" },
  { terme: "Excentrer", definition: "Interdire l’intérieur, obliger l’attaquant à jouer vers l’extérieur" },
  { terme: "Glissement", definition: "Déplacement collectif du bloc du côté du ballon" },
  { terme: "Harceler", definition: "Perturber le porteur pour l’obliger à des transmissions difficiles" },
  { terme: "Intercepter", definition: "Récupérer, en anticipant, le ballon adressé à un partenaire" },
  { terme: "Libéro", definition: "Joueur en retrait, en couverture, dans les défenses hautes (5-1, 4-2)" },
  { terme: "Mixte", definition: "Défense combinant marquage individuel et zone" },
  { terme: "PIDA", definition: "Presser, Intercepter, Dissuader, Aider" },
  { terme: "Subtiliser", definition: "Prendre le ballon sans arracher ni frapper" },
  { terme: "Traverser", definition: "Déplacement d’un joueur à travers la défense pour désaligner" },
  { terme: "Renverser", definition: "Faire circuler la balle d’un côté à l’autre pour déplacer la défense" },
];

export const SOURCES: string[] = [
  "Lexique du handball (D. Costantini), handball75.fr",
  "Comité de Gironde de handball, *Livret pédagogique* (intentions défensives, formation)",
  "BHB08, *Connaissance 4* (PIDA, intentions tactiques, Anim’h@nd)",
  "handball-gardeen.com, document de formation (défenseur proche / éloigné du porteur)",
  "entrainement-handball.fr : séances « intentions défensives », « l’attaque d’une 0-6 »",
  "Comité de handball 34, *Contenu de formation U7-U13* ; CDBB 12, *Livret de formation 11-13 ans*",
  "Gaël Michaud, *Handball — Defensive Play* (me placer, m’orienter, me déplacer, communiquer)",
];
