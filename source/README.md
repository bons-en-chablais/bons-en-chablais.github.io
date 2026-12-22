# Playbook Handball

Éditeur et lecteur d'animations tactiques de handball (attaque et défense), installable en PWA.

## Lancer

```bash
npm install
npm run dev      # développement : http://localhost:5173
npm run build    # version de production dans dist/
npm run preview  # tester la version de production (PWA incluse)
```

## Créer une animation

1. **Départ** : glissez les joueurs à leur place.
2. **+ Étape** (ou touche `N`) : déplacez les joueurs, une flèche montre leur course.
3. Tirez le **petit rond blanc** au milieu d'une flèche pour courber la course (double-clic = ligne droite).
4. **Ballon** : glissez-le sur un joueur ou double-cliquez le receveur, la passe s'anime toute seule.
5. **▶** (ou Espace) pour l'aperçu, **Présenter** pour le plein écran.

### Outils pour l'équipe

- **Fiche tactique** : phase de jeu (attaque placée, contre-attaque, engagement, jet franc, remise en jeu, défense placée, repli, pressing), rapport de force (6c6, 7c6, 6c5, 5c6…), nom de code / annonce.
- **Conventions des schémas** : course = trait plein, **dribble = zigzag** (automatique quand le joueur garde la balle en se déplaçant), passe = pointillés jaunes, **tir = flèche orange** (balle lâchée dans le but), **écran = barre ⊥** (case « Pose un écran » sur le joueur à l'étape voulue).
- **Mon équipe** (`#/equipe`) : effectif avec prénom, numéro et postes. Dans l'éditeur, « Attribuer les joueurs selon leurs postes » distribue les rôles ; les prénoms s'affichent sous les jetons, et on peut afficher les numéros à la place des postes.
- **Suivre un joueur** (vue présentation) : estompe les autres et trace tout le parcours du joueur choisi, pour que chacun apprenne son rôle.
- **Mode match** (`#/match`) : les combinaisons étoilées ★ en grosses tuiles avec leur nom de code, pour le banc.
- **Fiche imprimable / PDF** (`#/fiche/:id`, `#/fiche/match`) : une vignette par étape avec consignes, légende et attribution des joueurs, sur fond clair.

## Playbook officiel du club (visible par tous)

Les combinaisons créées ou importées restent dans le navigateur de chaque appareil. Pour que **toute l'équipe** voie les mêmes combinaisons :

1. L'entraîneur clique sur **Publier pour le club**, coche les combinaisons à publier (et, s'il le veut, l'effectif), puis télécharge `playbook.json`.
2. **Ouvrir la page d'envoi GitHub** (connecté avec le compte du club), glisser le fichier, puis **Commit changes**. Le fichier est rangé dans `club/playbook.json`.
3. En 1 à 2 minutes, tous ceux qui ouvrent le site voient ces combinaisons avec le badge **CLUB** (filtre « Club »). Elles restent disponibles hors ligne.

Une combinaison du club est en lecture seule : « Modifier » crée une copie sur l'appareil (badge « CLUB · MA COPIE »). Supprimer cette copie fait réapparaître la version du club. Pour diffuser une modification, il faut republier.

**Publication directe** : dans « Publier », collez une clé d'accès GitHub limitée au dépôt (permission *Contents : Read and write*), puis « Publier maintenant ». La clé reste dans le navigateur de l'appareil, jamais dans les sauvegardes. Sans clé, on peut toujours télécharger `playbook.json` et le déposer à la main.

## Cahier des fondamentaux (`#/cahier`)

Le cahier du coach (CA_fondamentaux1) est intégré et public :

- **Le joueur** : les 3 familles et 9 intentions, l'arbre de décision interactif, l'organisation individuelle, le 1c1. Chaque intention a sa page avec l'animation de sa fiche.
- **Le collectif** : principes, 10 systèmes défensifs schématisés, attaquer chaque dispositif, transition.
- **Le planning** : les 7 cycles de la saison (le cycle en cours est mis en avant), un cycle détaillé, les tests, la grille d'observation.
- **Fiches** (`#/fiches`) : les 15 exercices animés, copiables dans son playbook pour les modifier.
- **Séances** (`#/seances`) : 10 séances de 90 min et un **mode terrain** chronométré (bip à chaque bloc, écran maintenu allumé).
- **Glossaire** et sources.

Le contenu est dans `src/content/` (`cahier.ts`, `fiches.ts`, `fichePlays.ts` pour les animations).

## Recherche, impression, vidéo, hors ligne

- **Recherche** : touche `/` ou `Ctrl+K` dans le cahier (intentions, fiches, séances, systèmes, tests, glossaire).
- **Impression / PDF** : bouton imprimante sur chaque fiche (schéma en étapes), séance, grille et suivi.
- **Vidéo** : bouton « Vidéo » sur chaque fiche (MP4/WebM avec intentions et tracés), pour WhatsApp.
- **Hors ligne** : le cahier, les 15 fiches animées et le suivi fonctionnent sans réseau une fois l'app ouverte une fois (PWA).

## Suivi des joueurs (`#/suivi`)

Pour l'entraîneur : **appel** à chaque entraînement (ou depuis une séance, bouton « Faire l'appel »), assiduité sur la saison, **grille d'observation** à 4 niveaux par joueur avec évolution, **tableau de tests** et notes. Les données restent dans le navigateur de l'appareil (rien n'est publié) : bouton **Sauvegarder / Restaurer** pour les déplacer ou les protéger. L'effectif se gère dans « Mon équipe ».

## Intentions, orientation et tracés

- Les défenseurs automatiques affichent leur **intention** (Harceler, Aider, Glisser…) : case « Intentions » dans l'éditeur et le lecteur. On peut la forcer par joueur et par étape.
- Chaque joueur a un **nez** qui montre son orientation (automatique : défenseurs vers le ballon, porteur vers le but). Molette sur un joueur pour la tourner, ou le cadran du panneau.
- **Tracés** : ligne, flèche, zone, rectangle, cercle, texte, avec couleur et visibilité par étape.

## Défense automatique

Le bouton **Défense auto** fait réagir les défenseurs au ballon : glissement du bloc, sortie sur le porteur, aide intérieure, prise du pivot, avancé qui suit le ballon, gardien bien placé. Ils réagissent avec environ 0,3 s de retard, comme de vrais joueurs.
- Leur **poste de base** se règle en les déplaçant à l'étape « Départ » (6-0, 5-1, 3-2-1… au choix).
- Déplacer un défenseur automatique à une autre étape le repasse en **manuel**, sans saut de position.
- La « Sortie sur le porteur » règle l'agressivité : Prudente, Normale ou Agressive.
- Le moteur est dans `src/lib/defense.ts`.

Raccourcis : `Ctrl+Z` / `Ctrl+Y`, `←` `→` pour changer d'étape, `Suppr` pour retirer le joueur sélectionné.

## Partage et export

- Lien de partage : toute l'animation est encodée dans l'URL, aucun serveur n'est nécessaire.
- Vidéo MP4 (ou WebM selon le navigateur), image PNG, fichier `.json` réimportable.
- Les données sont sauvegardées automatiquement sur l'appareil (localStorage). Pensez à « Tout exporter » pour faire une sauvegarde.

## Déployer sur GitHub Pages

`base: './'` dans `vite.config.ts` : le contenu de `dist/` fonctionne tel quel, à la racine comme dans un sous-dossier.
Le routage utilise le `#`, donc aucune configuration serveur n'est nécessaire.

## Stack

Vite 8 · React 19 · TypeScript · Zustand + Immer (état, annuler/rétablir) · Tailwind CSS 4 · rendu SVG à 60 fps via `requestAnimationFrame` · `vite-plugin-pwa` (service worker Workbox, hors-ligne).

Code clé :
- `src/lib/engine.ts` : interpolation (courbes de Bézier, easing, passes)
- `src/components/Stage.tsx` : terrain et interactions (souris et tactile)
- `src/components/Editor.tsx` : l'éditeur
- `src/lib/video.ts` : export vidéo/PNG via canvas

## Vue 3D (ordinateur)

Dans une animation ou une fiche, bouton **3D** : caméras Coach, Dessus, Gardien, Côté ou « dans les yeux » d'un joueur ; glisser pour tourner, molette pour zoomer. Elle n'est pas proposée sur téléphone.
