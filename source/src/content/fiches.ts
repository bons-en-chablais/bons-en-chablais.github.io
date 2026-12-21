/**
 * Fiches pratiques (15) et séances numérotées (10) du « Cahier des fondamentaux ».
 * Les schémas reprennent les coordonnées TikZ brutes du document (aucune conversion).
 */
import type { Fiche, P, Schema, SchemaJoueur, Seance, Ligne } from './types';

// ------------------------------------------------------------ aides schémas --

type Fleche = Schema['fleches'][number];
type Forme = Schema['formes'][number];

const att = (label: string, x: number, y: number): SchemaJoueur => ({ label, role: 'att', at: [x, y] });
const def = (label: string, x: number, y: number): SchemaJoueur => ({ label, role: 'def', at: [x, y] });
const gk = (label: string, x: number, y: number): SchemaJoueur => ({ label, role: 'gk', at: [x, y] });
const passe = (de: P, vers: P): Fleche => ({ type: 'passe', de, vers });
const deplace = (de: P, vers: P): Fleche => ({ type: 'deplace', de, vers });
const ligne = (de: P, vers: P, pointilles?: boolean): Forme =>
  pointilles ? { type: 'ligne', de, vers, pointilles } : { type: 'ligne', de, vers };

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/**
 * Développe un arc TikZ `(x0,y0) arc (a0:a1:r)` en segments de droite (pour les schémas
 * hors \demicourt, le type Schema n’ayant pas de forme « arc »).
 */
function arc(depart: P, a0: number, a1: number, r: number, pointilles = false, n = 12): Forme[] {
  const rad = (d: number) => (d * Math.PI) / 180;
  const cx = depart[0] - r * Math.cos(rad(a0));
  const cy = depart[1] - r * Math.sin(rad(a0));
  const pts: P[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n);
    pts.push([r3(cx + r * Math.cos(a)), r3(cy + r * Math.sin(a))]);
  }
  const out: Forme[] = [];
  for (let i = 0; i < n; i++) out.push(ligne(pts[i], pts[i + 1], pointilles));
  return out;
}

// ============================================================================
// FICHES PRATIQUES
// ============================================================================

/** Section « Mode d’emploi » des fiches pratiques */
export const MODE_EMPLOI_FICHES =
  "Chaque fiche suit le même format : **objectif · dispositif · déroulement · consignes · variables · critères de réussite · erreurs**, accompagné d’un schéma. Durée indicative de 12 à 15 minutes par fiche, à insérer dans l’échauffement ou dans la séance. Public : 12 à 16 joueurs, un gardien, demi-terrain.";

export const FICHES: Fiche[] = [
  // ---------------------------------------------------------------- fiche 1 --
  {
    n: 1,
    titre: "Harceler : le pressing à la réception",
    intention: 'harceler',
    objectif: "Être sur le porteur avant qu’il n’ait le ballon en mains.",
    dispositif: "3 attaquants en demi-cercle sur 9 m, 3 défenseurs sur la ligne des 6 m, un gardien.",
    deroulement:
      "Le ballon circule entre les attaquants (une passe maxi). Dès que l’un d’eux reçoit, son défenseur doit arriver sur lui avant qu’il ne puisse choisir sa passe. L’attaquant a 2 secondes pour jouer.",
    consignes:
      "Pas de faute ; le défenseur ne se jette pas ; il arrive en position fléchie, mains actives.",
    variables: "Plus facile, attaquant sans dribble ; plus difficile, attaquants en mouvement.",
    criteres: "≥ 60 % des réceptions pressées avant le choix.",
    erreurs: "Arriver par derrière, plaquer, se faire éliminer d’un dribble.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('A1', -6, 9), att('A2', 0, 9), att('A3', 6, 9),
        def('D1', -6, 6.4), def('D2', 0, 6.4), def('D3', 6, 6.4),
        gk('GB', 0, 1.2),
      ],
      ballon: [0.6, 9.4],
      fleches: [passe([-6, 9.4], [0, 9.4]), deplace([0, 7], [0, 8.6])],
      textes: [],
      formes: [],
    },
  },
  // ---------------------------------------------------------------- fiche 2 --
  {
    n: 2,
    titre: "Dissuader : la passe interdite",
    intention: 'dissuader',
    objectif: "Rendre une passe impossible sans toucher le ballon.",
    dispositif:
      "Carré de 15 × 15 m, 4 attaquants aux coins et 4 défenseurs à l’intérieur, 1 ballon.",
    deroulement:
      "Les attaquants font circuler le ballon. Le défenseur de chaque attaquant doit couper la ligne de passe. L’attaque marque 1 point par passe réussie ; la défense marque 2 points chaque fois que l’attaquant renonce ou change de direction.",
    consignes:
      "La défense n’intercepte pas (pas de contact sur le ballon) ; elle se place seulement. Regard sur le ballon et sur l’adversaire.",
    variables:
      "Plus facile, carré plus petit ; plus difficile, deux ballons ou attaquants en mouvement.",
    criteres: "≥ 5 renoncements en 2 minutes.",
    erreurs: "Tendre le bras sans bouger les jambes, regarder le ballon, se faire passer dans le dos.",
    schema: {
      terrain: 'autre',
      joueurs: [
        att('A1', 0, 0), att('A2', 15, 0), att('A3', 15, 15), att('A4', 0, 15),
        def('D1', 3.7, 7.5), def('D2', 7.5, 3.7), def('D3', 11.3, 7.5), def('D4', 7.5, 11.3),
      ],
      fleches: [passe([0, 0], [15, 0])],
      textes: [{ at: [8.8, 4], texte: "passe coupée", couleur: 'perturber' }],
      formes: [
        { type: 'rect', de: [0, 0], vers: [15, 15] },
        // \draw[thick,perturber] : trait plein de couleur « perturber »
        ligne([7.5, 7.5], [7.5, 0]),
      ],
    },
  },
  // ---------------------------------------------------------------- fiche 3 --
  {
    n: 3,
    titre: "Excentrer : le couloir",
    intention: 'excentrer',
    objectif: "Orienter l’attaquant vers l’extérieur.",
    dispositif:
      "Couloir de 6 m de large sur 10 m, matérialisé par des plots ; 1 attaquant, 1 défenseur, 1 gardien.",
    deroulement:
      "L’attaquant part du fond du couloir avec le ballon. Il marque 1 point s’il franchit la ligne de sortie par l’axe central (couloir de 2 m). Le défenseur marque 2 points s’il le force à sortir par les côtés.",
    consignes:
      "Le défenseur se place en demi-retrait côté axe ; il ne recule pas droit ; il ferme le couloir du bras.",
    variables:
      "Plus facile, couloir plus large ; plus difficile, attaquant avec élan ou 1c1 + donneur.",
    criteres: "7 sorties sur 10 du côté choisi par le défenseur.",
    erreurs: "Ouvrir l’axe sur un contre-pied, croiser les jambes.",
    schema: {
      terrain: 'autre',
      joueurs: [att('A', 3, 9), def('D', 3, 7.2), gk('GB', 3, -2.2)],
      ballon: [3.7, 9.2],
      fleches: [deplace([3, 6.6], [2.1, 5.2]), deplace([3, 6.6], [3.9, 5.2])],
      textes: [
        { at: [3, -1], texte: "axe central" },
        { at: [1.2, 4.4], texte: "ext." },
        { at: [4.8, 4.4], texte: "ext." },
      ],
      formes: [
        { type: 'rect', de: [0, 0], vers: [6, 10] },
        // \fill[gray!20] : bande grisée de l’axe central (remplissage, pas de contour)
        { type: 'rect', de: [2, 0], vers: [4, 10] },
      ],
    },
  },
  // ---------------------------------------------------------------- fiche 4 --
  {
    n: 4,
    titre: "Neutraliser : gagner la zone",
    intention: 'neutraliser',
    objectif: "S’opposer licitement à la progression du porteur.",
    dispositif:
      "Espace de 6 m × 6 m devant les 9 m ; 1 défenseur, 1 attaquant, 1 gardien ; ligne de repli matérialisée.",
    deroulement:
      "L’attaquant a 5 secondes pour franchir la ligne de tir. Le défenseur doit le repousser derrière la ligne de départ ou lui prendre le ballon. Le duel est perdu si le défenseur commet une faute.",
    consignes:
      "Gagner du terrain vers l’avant ; corps-obstacle, bassin bas, mains ouvertes ; jamais de plaquage.",
    variables:
      "Plus facile, défenseur avec avance de 1 m ; plus difficile, attaquant avec élan, puis 2c2.",
    criteres: "3 duels gagnés sur 5, aucune faute.",
    erreurs: "Se jeter, reculer en ligne droite, ceinturer.",
    schema: {
      // Pas de \demicourt : le schéma redessine à la main la zone, le but, les 6 m et les 9 m.
      terrain: 'autre',
      joueurs: [att('A', 0, 9.2), def('D', 0, 6.8), gk('GB', 0, 1.0)],
      ballon: [0.7, 9.4],
      fleches: [deplace([0, 6.1], [0, 4.8])],
      textes: [
        { at: [0, 10.7], texte: "ligne de départ" },
        // anchor=east dans le TikZ : le texte se termine en (-2.8, 7.5)
        { at: [-2.8, 7.5], texte: "3 m" },
      ],
      formes: [
        // (-3,0) -- (3,0) -- (3,-1) -- (-3,-1) -- cycle
        { type: 'rect', de: [-3, -1], vers: [3, 0] },
        // but : (-1.5,0) -- (-1.5,-0.8) -- (1.5,-0.8) -- (1.5,0)
        ligne([-1.5, 0], [-1.5, -0.8]),
        ligne([-1.5, -0.8], [1.5, -0.8]),
        ligne([1.5, -0.8], [1.5, 0]),
        // 6 m : (7.5,0) arc (0:90:6) -- (-1.5,6) arc (90:180:6) -- (-7.5,0)
        ...arc([7.5, 0], 0, 90, 6),
        ligne([1.5, 6], [-1.5, 6]),
        ...arc([-1.5, 6], 90, 180, 6),
        // 9 m (pointillés) : (10.5,0) arc (0:90:9) -- (-1.5,9) arc (90:180:9) -- (-10.5,0)
        ...arc([10.5, 0], 0, 90, 9, true),
        ligne([1.5, 9], [-1.5, 9], true),
        ...arc([-1.5, 9], 90, 180, 9, true),
        // ligne de départ (pointillés)
        ligne([-3, 10], [3, 10], true),
        // cote « 3 m » : \draw[<->] (flèche double)
        ligne([-2.6, 8.8], [-2.6, 6.2]),
      ],
    },
  },
  // ---------------------------------------------------------------- fiche 5 --
  {
    n: 5,
    titre: "Aider / couvrir : le glissement d’aide",
    intention: 'aider',
    objectif: "Couvrir un partenaire battu sans ouvrir son propre secteur.",
    dispositif:
      "Demi-terrain, 3 attaquants (2 arrières + 1 pivot) et 3 défenseurs en zone, 1 gardien.",
    deroulement:
      "Les attaquants jouent le 1c1 pour éliminer un défenseur. Dès qu’un défenseur est battu, il crie « aide » ; le voisin glisse pour prendre la ligne de tir, le défenseur battu prend le pivot ou l’attaquant libéré.",
    consignes:
      "Aider tard, pas tôt ; toujours garder un œil sur le pivot ; annoncer avant de bouger.",
    variables: "Plus facile, attaquants sans dribble ; plus difficile, 4c3 puis 4c4.",
    criteres: "Aucun tir de près après un duel perdu ; le pivot est toujours pris à deux.",
    erreurs:
      "Les deux défenseurs sur le porteur, aide trop tôt, aide sans bouger les jambes.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('A1', -6, 9.5), att('A2', 5, 9.5), att('P', 0, 6.8),
        def('D1', -6, 6.4), def('D2', 5, 6.4), def('D3', 1.8, 5.2),
        gk('GB', 0, 1.2),
      ],
      ballon: [-5.3, 9.7],
      fleches: [
        deplace([-4.5, 9], [-2, 7.5]),
        deplace([1.8, 5.8], [-1, 5.8]),
        deplace([-5.5, 5.8], [-4.2, 4.6]),
      ],
      textes: [{ at: [-2.4, 5.2], texte: "aide", couleur: 'perturber' }],
      formes: [],
    },
  },
  // ---------------------------------------------------------------- fiche 6 --
  {
    n: 6,
    titre: "Contrer : contre et gardien",
    intention: 'contrer',
    objectif: "S’opposer à la trajectoire du tir, en lien avec le gardien.",
    dispositif:
      "Deux files d’attaquants à 9 m, un défenseur sur la ligne des 6 m, un gardien.",
    deroulement:
      "L’attaquant s’élance et tire. Le défenseur sort, lève les bras au bon moment, ou s’aligne pour fermer un côté. Alterner : 5 tirs contrés, 5 tirs où le défenseur oriente vers le côté fort du gardien.",
    consignes:
      "Un pas de retard avant la détente ; lever les bras au moment de l’appel ; ne pas sortir de la zone.",
    variables: "Plus facile, tir annoncé ; plus difficile, tir libre, puis 2 tireurs.",
    criteres: "≥ 3 ballons touchés sur 10 tirs ; aucune faute sur le tireur.",
    erreurs: "Contrer trop tôt, bras levés en permanence, contrer le mauvais bras.",
    schema: {
      terrain: 'demi',
      joueurs: [att('A1', -5, 10), att('A2', 5, 10), def('D', 0, 6.2), gk('GB', 0, 1.2)],
      ballon: [-4.3, 10.2],
      fleches: [
        passe([-4.2, 9], [0, 6.8]),
        deplace([0, 7], [0, 8.4]),
        passe([0, 8.6], [0, 2.2]),
      ],
      textes: [
        { at: [2.2, 3.5], texte: "tir" },
        { at: [-2.2, 8.2], texte: "contre" },
      ],
      formes: [],
    },
  },
  // ---------------------------------------------------------------- fiche 7 --
  {
    n: 7,
    titre: "S’aligner / glisser : la ligne de quatre",
    intention: 'glisser',
    objectif: "Déplacer le bloc d’un seul mouvement, du côté du ballon.",
    dispositif:
      "Demi-terrain, 4 attaquants à 9-10 m (2 arrières, 2 ailiers), 4 défenseurs en ligne sur 6 m, 1 gardien.",
    deroulement:
      "Les attaquants font circuler le ballon lentement puis rapidement. Les défenseurs glissent en pas chassés. L’attaque marque 1 point si une passe traverse la ligne entre deux défenseurs ; la défense marque 1 point si elle glisse sans trou.",
    consignes:
      "Même largeur d’intervalle ; ne pas traverser le ballon ; le joueur du côté faible se place en aide.",
    variables: "Plus facile, circulation lente ; plus difficile, circulation rapide, avec feintes.",
    criteres: "≤ 2 passes traversantes en 2 minutes.",
    erreurs:
      "Glisser trop tard, casser la ligne sur une feinte, défenseurs en retard les uns sur les autres.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('A1', -8, 10), att('A2', -2.5, 10), att('A3', 2.5, 10), att('A4', 8, 10),
        def('D1', -6, 6.2), def('D2', -2, 6.2), def('D3', 2, 6.2), def('D4', 6, 6.2),
        gk('GB', 0, 1.2),
      ],
      ballon: [-1.7, 10.3],
      fleches: [
        passe([-2.2, 9.2], [-8, 9.2]),
        deplace([-6, 5.6], [-8.5, 5.6]),
        deplace([-2, 5.6], [-4.5, 5.6]),
        deplace([2, 5.6], [-0.5, 5.6]),
        deplace([6, 5.6], [3.5, 5.6]),
      ],
      textes: [],
      formes: [],
    },
  },
  // ---------------------------------------------------------------- fiche 8 --
  {
    n: 8,
    titre: "Intercepter : quatre contre deux",
    intention: 'intercepter',
    objectif: "Intercepter sans laisser de trou.",
    dispositif:
      "Cercle de 12 m de diamètre, 4 attaquants sur le pourtour, 2 défenseurs à l’intérieur, 1 ballon.",
    deroulement:
      "Les attaquants font circuler le ballon ; les défenseurs tentent l’interception. Compter : 1 point par interception, −1 point par passe traversant le cercle.",
    consignes:
      "Partir au moment de la passe ; ne pas quitter sa zone sans raison ; regarder le ballon, pas la passe.",
    variables: "Plus facile, passes lentes annoncées ; plus difficile, passes en mouvement, 4c3.",
    criteres: "≥ 2 interceptions et ≤ 2 trous en 2 minutes.",
    erreurs: "Intercepter par jeu, partir trop tôt, se faire passer le ballon dans le dos.",
    schema: {
      terrain: 'autre',
      joueurs: [
        att('A1', 0, 6), att('A2', 6, 0), att('A3', 0, -6), att('A4', -6, 0),
        def('D1', -1.5, 1.5), def('D2', 1.5, -1.5),
      ],
      ballon: [0.8, 5.6],
      fleches: [passe([0.6, 5.3], [5.4, 0.6]), deplace([1.5, -0.9], [2.6, 0.3])],
      textes: [{ at: [-3.5, -2.8], texte: "interception", couleur: 'perturber' }],
      formes: [{ type: 'cercle', centre: [0, 0], rayon: 6 }],
    },
  },
  // ---------------------------------------------------------------- fiche 9 --
  {
    n: 9,
    titre: "Subtiliser : la prise sur le dribble",
    intention: 'subtiliser',
    objectif: "Prendre le ballon sur le dribble sans faute.",
    dispositif: "Couloir de 5 m × 12 m, 1 attaquant, 1 défenseur, 1 gardien.",
    deroulement:
      "L’attaquant doit traverser le couloir en dribblant (2 appuis minimum par prise). Le défenseur accompagne et travaille le ballon au moment du dribble.",
    consignes: "Mains ouvertes ; pas d’arraché ; agir sur le ballon, pas sur le corps.",
    variables:
      "Plus facile, attaquant à l’arrêt ; plus difficile, attaquant en vitesse, puis 2c2.",
    criteres: "2 ballons pris proprement sur 1 minute, sans faute.",
    erreurs: "Griffer, se jeter, être éliminé sur le dribble.",
    schema: {
      terrain: 'autre',
      joueurs: [att('A', 2.5, 10.5), def('D', 2.5, 8), gk('GB', 2.5, -1.6)],
      ballon: [3.3, 10.7],
      fleches: [deplace([2.5, 7.4], [2.5, 6.2]), passe([2.5, 9.9], [2.5, 8.7])],
      textes: [
        { at: [4.2, 6.8], texte: "dribble" },
        { at: [0.9, 6.8], texte: "prise" },
      ],
      formes: [{ type: 'rect', de: [0, 0], vers: [5, 12] }],
    },
  },
  // --------------------------------------------------------------- fiche 10 --
  {
    n: 10,
    titre: "La 0-6 : glissement et sortie",
    theme: "0-6",
    objectif: "Faire vivre la 0-6 avec sortie sur le porteur.",
    dispositif:
      "Demi-terrain, 6 attaquants (4 arrières, 2 ailiers) + 1 pivot, 6 défenseurs en 0-6, 1 gardien.",
    deroulement:
      "L’attaque fait circuler le ballon. Consignes imposées : dès qu’un arrière reçoit à 9 m, son défenseur sort ; le voisin glisse pour couvrir ; le pivot est pris à deux. Mi-temps : défense ouverte, puis défense fermée.",
    consignes:
      "Sortie annoncée ; jamais deux défenseurs sur le porteur ; le gardien reste visible.",
    variables: "Plus difficile, attaque en 6c6 libre ; en fin de séance, match à thème.",
    criteres:
      "≤ 2 tirs de près par séquence ; aucune situation à deux sur le porteur et seul sur le pivot.",
    erreurs: "Sortir sans couvrir, pivot oublié, ligne qui ne glisse pas.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('AL', -8, 9), att('A1', -5, 9.5), att('A2', -1, 9.5), att('A3', 1, 9.5),
        att('A4', 5, 9.5), att('AD', 8, 9), att('P', 0, 6.6),
        def('D1', -7, 6.3), def('D2', -4.2, 6.3), def('D3', -1.4, 6.3),
        def('D4', 1.4, 6.3), def('D5', 4.2, 6.3), def('D6', 7, 6.3),
        gk('GB', 0, 1.2),
      ],
      ballon: [-0.6, 9.8],
      fleches: [deplace([-1.4, 6.9], [-1.1, 8.6]), deplace([1.4, 5.9], [0.4, 5.4])],
      textes: [{ at: [-4.2, 4.9], texte: "glisse", couleur: 'perturber' }],
      formes: [],
    },
  },
  // --------------------------------------------------------------- fiche 11 --
  {
    n: 11,
    titre: "Attaquer la 0-6",
    theme: "Attaquer la 0-6",
    objectif: "Écarter, fixer, renverser et conclure contre une 0-6.",
    dispositif: "Demi-terrain, 6 attaquants contre 6 défenseurs en 0-6, 1 gardien.",
    deroulement:
      "Phases de jeu par séquences de 20 secondes avec contraintes progressives : (1) toucher l’ailier avant de conclure ; (2) passer par le pivot avant de tirer ; (3) deux renversements obligatoires ; (4) jeu libre.",
    consignes:
      "Occuper toute la largeur ; fixer avant de donner ; ne pas jouer à l’arrêt ; le pivot travaille le démarquage.",
    variables: "Plus difficile, défense en 0-6 avec sortie ; plus facile, défense passive.",
    criteres: "≥ 3 tirs de près ou 2 buts par séquence.",
    erreurs: "Jouer trop près, passes lentes, tirer sans replacement, oublier le pivot.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('AL', -8.5, 9), att('A1', -5, 10), att('A2', -1.5, 10), att('A3', 1.5, 10),
        att('A4', 5, 10), att('AD', 8.5, 9), att('P', 0, 6.6),
        def('D1', -7, 6.3), def('D2', -4.2, 6.3), def('D3', -1.4, 6.3),
        def('D4', 1.4, 6.3), def('D5', 4.2, 6.3), def('D6', 7, 6.3),
        gk('GB', 0, 1.2),
      ],
      ballon: [5.6, 10.2],
      fleches: [passe([5.4, 9.4], [-4.6, 9.4]), passe([-4.8, 9.2], [-8.2, 8.6])],
      textes: [{ at: [0, 12.5], texte: "renversement A4 → A1 → AL" }],
      formes: [],
    },
  },
  // --------------------------------------------------------------- fiche 12 --
  {
    n: 12,
    titre: "Attaquer la 1-5 (zone et mixte)",
    theme: "Attaquer la 1-5",
    objectif: "Jouer dans l’intervalle derrière l’avancé.",
    dispositif:
      "Demi-terrain, 6 attaquants contre 5 en ligne + 1 avancé (puis variante mixte : l’avancé suit le demi-centre), 1 gardien.",
    deroulement:
      "L’attaque doit toucher l’espace derrière l’avancé avant de conclure. En variante mixte, le demi-centre est marqué : l’équipe doit le libérer par un écran ou un croisé avant de jouer.",
    consignes:
      "Ne pas jouer dans les pieds de l’avancé ; passes tendues ; le pivot fixe l’avancé.",
    criteres: "≥ 2 tirs depuis l’intervalle derrière l’avancé.",
    erreurs: "Passes hautes interceptées, demi-centre qui subit le marquage.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('AL', -8.5, 9), att('A1', -5, 10), att('A2', -1.5, 10), att('A3', 1.5, 10),
        att('A4', 5, 10), att('AD', 8.5, 9), att('P', 0, 6.6),
        def('D0', 0, 11),
        def('D1', -7, 6.3), def('D2', -4.2, 6.3), def('D3', -1.4, 6.3),
        def('D4', 1.4, 6.3), def('D5', 4.2, 6.3), def('D6', 7, 6.3),
        gk('GB', 0, 1.2),
      ],
      ballon: [-1.0, 10.2],
      fleches: [passe([-1.2, 9.4], [-3.4, 9.4]), passe([-3.6, 9.2], [-2.2, 6.8])],
      textes: [{ at: [3.5, 8.4], texte: "intervalle derrière D0" }],
      formes: [],
    },
  },
  // --------------------------------------------------------------- fiche 13 --
  {
    n: 13,
    titre: "Attaquer la 3-3 et la 4-2",
    theme: "Attaquer la 3-3 et la 4-2",
    objectif: "Jouer dans le dos des avancés, sans perdre le ballon.",
    dispositif: "Demi-terrain, 6 attaquants contre 3-3 puis 4-2, 1 gardien.",
    deroulement:
      "Jeu libre sur 20 secondes ; comptage des passes réussies dans le dos des avancés et des tirs de loin. Changer de dispositif à chaque séquence.",
    consignes:
      "Passes tendues dans les couloirs, jamais au-dessus des avancés ; le pivot reste disponible ; jeu par les ailes.",
    criteres: "≥ 2 passes dans le dos des avancés par séquence.",
    erreurs: "Jeu dans l’axe (empilé), passes longues interceptées, jeu lent.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('AL', -8.5, 9), att('A1', -5, 10), att('A2', -1.5, 10), att('A3', 1.5, 10),
        att('A4', 5, 10), att('AD', 8.5, 9), att('P', 0, 6.6),
        def('D1', -4, 9.3), def('D2', 0, 9.3), def('D3', 4, 9.3),
        def('D4', -3.5, 6.3), def('D5', 0, 6.3), def('D6', 3.5, 6.3),
        gk('GB', 0, 1.2),
      ],
      ballon: [5.6, 10.2],
      fleches: [passe([5.4, 9.4], [1.8, 9.4]), passe([1.6, 9.2], [2.4, 7.2])],
      textes: [{ at: [-6.5, 11.6], texte: "3-3" }],
      formes: [],
    },
  },
  // --------------------------------------------------------------- fiche 14 --
  {
    n: 14,
    titre: "La défense homme à homme et son changement",
    theme: "Homme à homme",
    objectif: "Prendre en charge un adversaire, changer, et replier.",
    dispositif:
      "Terrain entier ou demi-terrain, 5c5 puis 6c6, défense homme à homme tout terrain (puis zone).",
    deroulement:
      "Chaque défenseur reçoit un attaquant à suivre. À la récupération du ballon, les rôles s’inversent. Consigne : le changement se fait quand un attaquant change d’intervalle — annonce obligatoire.",
    consignes:
      "Rester entre son adversaire et le but ; ne pas suivre le ballon ; communiquer.",
    variables:
      "Plus difficile, changement imposé par l’entraîneur à des moments aléatoires.",
    criteres:
      "Aucun attaquant démarqué dans le dos ; zéro trou dû à un changement non annoncé.",
    erreurs: "Suivre le ballon, changer sans annoncer, plaquer par l’arrière.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('A1', -6, 9.5), att('A2', -1.5, 10), att('A3', 2, 9.5), att('A4', 6.5, 9.5),
        def('D1', -6, 7.6), def('D2', -1.5, 8.1), def('D3', 2, 7.6), def('D4', 6.5, 7.6),
        gk('GB', 0, 1.2),
      ],
      ballon: [-5.3, 9.7],
      fleches: [passe([-1.7, 10.6], [-5.4, 10.6]), deplace([-1.5, 8.9], [-1.5, 7.2])],
      textes: [{ at: [4, 11], texte: "chaque défenseur suit son adversaire" }],
      formes: [],
    },
  },
  // --------------------------------------------------------------- fiche 15 --
  {
    n: 15,
    titre: "Repli défensif et changement de statut",
    theme: "Repli et changement de statut",
    objectif: "Récupérer ou retarder dès la perte du ballon (les trois rideaux).",
    dispositif: "Terrain entier, 6c6 en phase de jeu, ballon à un attaquant.",
    deroulement:
      "L’entraîneur siffle et donne le ballon à l’équipe adverse ; les joueurs doivent immédiatement : (1) gêner le porteur (harceler), (2) dissuader la passe longue, (3) intercepter. Chronométrer le temps de reconstruction du bloc défensif.",
    consignes:
      "Premier rideau = le plus proche du ballon, sans hésitation ; les autres courent en se replaçant.",
    criteres:
      "Bloc reconstruit en ≤ 6 secondes ; ≥ 1 interception ou 1 retard par séquence.",
    erreurs: "Regarder, marcher, se replier droit sans dissuader.",
    schema: {
      terrain: 'demi',
      joueurs: [
        att('A1', -4, 13), att('A2', 0, 13.5), att('A3', 4, 13),
        def('D', 0, 5.5),
        gk('GB', 0, 1.2),
      ],
      ballon: [0.7, 13.7],
      fleches: [passe([-4.2, 12.2], [-6.5, 9.5]), passe([4.2, 12.2], [6.5, 9.5])],
      textes: [
        { at: [0, 11], texte: "1. harceler" },
        { at: [-5.8, 8.4], texte: "2. dissuader" },
        { at: [5.8, 8.4], texte: "2. dissuader" },
        { at: [0, 8], texte: "3. intercepter" },
      ],
      formes: [],
    },
  },
];

// ============================================================================
// SÉANCES NUMÉROTÉES
// ============================================================================

/** Section « Mode d’emploi » des séances */
export const MODE_EMPLOI_SEANCES =
  "Dix séances types, numérotées de 1 à 10, couvrant l’ensemble des intentions et des dispositifs. Chaque séance dure 90 minutes et renvoie aux fiches de la partie précédente. Elles peuvent être prises dans l’ordre (progression annuelle) ou isolées.";

/** Tableau récapitulatif des séances (n, theme, fiches, cycle) */
export const SEANCES_TABLEAU: Ligne[] = [
  { n: '1', theme: "Le bloc défensif : placement, glissement", fiches: '3, 7', cycle: "1 — Défendre ensemble" },
  { n: '2', theme: "Neutraliser et excentrer", fiches: '3, 4', cycle: "1—2" },
  { n: '3', theme: "Harceler, dissuader", fiches: '1, 2', cycle: "2 — Gagner le duel" },
  { n: '4', theme: "Aider et couvrir", fiches: '5', cycle: "3 — Reconstruire" },
  { n: '5', theme: "Contrer avec le gardien", fiches: '6', cycle: "5 — Récupérer haut" },
  { n: '6', theme: "Intercepter, subtiliser", fiches: '8, 9', cycle: "5 — Récupérer haut" },
  { n: '7', theme: "La 0-6 : glissement et sortie", fiches: '10', cycle: "2 — Gagner le duel" },
  { n: '8', theme: "Attaquer la 0-6", fiches: '11', cycle: "2 — Gagner le duel" },
  { n: '9', theme: "Attaquer la 1-5 et la 3-3", fiches: '12, 13', cycle: "4 — Varier" },
  { n: '10', theme: "Homme à homme et repli", fiches: '14, 15', cycle: "4 — Varier" },
];

export const SEANCES: Seance[] = [
  {
    n: 1,
    titre: "Le bloc défensif : placement, glissement",
    objectifs: "Installer la distance de combat et le glissement de la ligne.",
    blocs: [
      {
        type: 'echauffement',
        minutes: 15,
        texte: "Déplacements défensifs — pas chassés, courses arrière, reprises d’appuis, avec ballon.",
      },
      { type: 'situation', minutes: 15, texte: "Fiche 7, la ligne de quatre.", fiche: 7 },
      { type: 'situation', minutes: 15, texte: "Fiche 3, le couloir.", fiche: 3 },
      { type: 'jeu', minutes: 20, texte: "6c6 en 0-6, consigne « pas un trou »." },
      { type: 'bilan', minutes: 5, texte: "Nommer l’intention dominante." },
    ],
  },
  {
    n: 2,
    titre: "Neutraliser et excentrer",
    objectifs: "Gagner la zone et orienter vers l’extérieur.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "Duels de vitesse, 1c1 sur la largeur." },
      { type: 'situation', minutes: 20, texte: "Fiche 3, le couloir.", fiche: 3 },
      { type: 'situation', minutes: 20, texte: "Fiche 4, gagner la zone.", fiche: 4 },
      { type: 'jeu', minutes: 20, texte: "4c4 en largeur, obligation de duel." },
      { type: 'bilan', minutes: 5, texte: "Compter les fautes par défaut de jambes." },
    ],
  },
  {
    n: 3,
    titre: "Harceler, dissuader",
    objectifs: "Perturber la première passe et la réception.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "Pressing sur passe, course." },
      { type: 'situation', minutes: 20, texte: "Fiche 1, pressing à la réception.", fiche: 1 },
      { type: 'situation', minutes: 20, texte: "Fiche 2, la passe interdite.", fiche: 2 },
      {
        type: 'jeu',
        minutes: 20,
        texte: "6c6, la défense marque 2 points par ballon récupéré sur la relance.",
      },
      { type: 'bilan', minutes: 5, texte: "Lecture des renoncements." },
    ],
  },
  {
    n: 4,
    titre: "Aider et couvrir",
    objectifs: "Couvrir le partenaire battu sans ouvrir son secteur.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "2c1 défensif." },
      { type: 'situation', minutes: 20, texte: "Fiche 5, glissement d’aide.", fiche: 5 },
      { type: 'situation', minutes: 20, texte: "4c3 en zone, aide obligatoire." },
      { type: 'jeu', minutes: 20, texte: "6c6, interdiction de tirer de près après un duel perdu." },
      { type: 'bilan', minutes: 5, texte: "Qui a annoncé « aide » ?" },
    ],
  },
  {
    n: 5,
    titre: "Contrer avec le gardien",
    objectifs: "S’opposer au tir et jouer avec le gardien.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "Tirs de 9 m, gardien." },
      { type: 'situation', minutes: 20, texte: "Fiche 6, contre et gardien.", fiche: 6 },
      { type: 'situation', minutes: 20, texte: "1c1 + tir, orientation vers le côté fort." },
      { type: 'jeu', minutes: 20, texte: "6c6, compter les ballons touchés." },
      { type: 'bilan', minutes: 5, texte: "Nombre de ballons touchés, fautes sur tireur." },
    ],
  },
  {
    n: 6,
    titre: "Intercepter, subtiliser",
    objectifs: "Récupérer le ballon sans se mettre en danger.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "4c2 en circulation." },
      { type: 'situation', minutes: 20, texte: "Fiche 8, quatre contre deux.", fiche: 8 },
      { type: 'situation', minutes: 20, texte: "Fiche 9, prise sur le dribble.", fiche: 9 },
      { type: 'jeu', minutes: 20, texte: "6c6, 2 points par interception." },
      { type: 'bilan', minutes: 5, texte: "Interceptions réussies / trous laissés." },
    ],
  },
  {
    n: 7,
    titre: "La 0-6 : glissement et sortie",
    objectifs: "Sortir sur le porteur sans ouvrir d’intervalle.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "Glissement de ligne à quatre." },
      { type: 'situation', minutes: 20, texte: "Fiche 10, 0-6 avec sortie.", fiche: 10 },
      { type: 'situation', minutes: 20, texte: "6c6 défense ouverte puis fermée." },
      { type: 'jeu', minutes: 20, texte: "Match à thème." },
      { type: 'bilan', minutes: 5, texte: "Tirs de près concédés." },
    ],
  },
  {
    n: 8,
    titre: "Attaquer la 0-6",
    objectifs: "Écarter, fixer, renverser, conclure.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "Passes, tirs." },
      { type: 'situation', minutes: 20, texte: "Fiche 11, contraintes successives.", fiche: 11 },
      { type: 'situation', minutes: 20, texte: "4c4 + pivot contre la ligne." },
      { type: 'jeu', minutes: 20, texte: "6c6 contre 0-6." },
      { type: 'bilan', minutes: 5, texte: "Nombre de renversements réussis." },
    ],
  },
  {
    n: 9,
    titre: "Attaquer la 1-5 et la 3-3",
    objectifs: "Jouer dans l’intervalle et dans le dos des avancés.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "Jeu à deux, écrans." },
      { type: 'situation', minutes: 20, texte: "Fiche 12, 1-5 zone puis mixte.", fiche: 12 },
      { type: 'situation', minutes: 20, texte: "Fiche 13, 3-3 puis 4-2.", fiche: 13 },
      { type: 'jeu', minutes: 20, texte: "6c6, changement de dispositif à chaque séquence." },
      { type: 'bilan', minutes: 5, texte: "Passes dans le dos des avancés." },
    ],
  },
  {
    n: 10,
    titre: "Homme à homme et repli",
    objectifs: "Prendre en charge, changer, se replier.",
    blocs: [
      { type: 'echauffement', minutes: 15, texte: "Courses et 1c1 sur tout le terrain." },
      { type: 'situation', minutes: 20, texte: "Fiche 14, homme à homme.", fiche: 14 },
      { type: 'situation', minutes: 20, texte: "Fiche 15, repli et changement de statut.", fiche: 15 },
      { type: 'jeu', minutes: 20, texte: "6c6, changement de système annoncé." },
      { type: 'bilan', minutes: 5, texte: "Trous dus à un changement non annoncé." },
    ],
  },
];
