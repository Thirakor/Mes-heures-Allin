# Mes heures Allin — notes pour reprendre le travail

Feuille d'heures (et, en option, note de frais) pour les techniciens SAV d'Allin (Groupe Hisma).
Version « test pour la base » : le chef est intéressé, surtout par une appli **hors ligne, simple, pour les feuilles d'heures**.
Une appli sœur, plus complète et perso, existe : `Thirakor/Mes-feuilles-Allin` (compte Supabase, IA, fiches OT).
Les deux partagent la même partie « heures » : **une correction faite dans l'une est en général à reporter dans l'autre.**

## Façon de travailler
- L'utilisateur n'est pas développeur : réponses en français, simples, en le tutoyant ; textes de l'appli en français, tutoiement.
- Messages de commit en français, qui expliquent le changement pour un non-développeur.
- Travailler sur une branche, pousser, puis **demander avant de fusionner dans `main`** (`main` = site en ligne, GitHub Pages : https://thirakor.github.io/Mes-heures-Allin/).
- À chaque changement de fichier de l'appli : augmenter `CACHE` dans `sw.js` (`heures-vNN`).
- Lancer les tests avant de pousser (voir plus bas) ; vérifier le rendu de la feuille imprimée avec l'aperçu quand on touche au PDF.

## Fichiers
- `index.html` : toute l'appli (HTML + CSS + JS dans un seul fichier, code compact). Données dans `localStorage` (`allin-heures-v1`), rien n'est envoyé sur Internet.
- `sw.js` : hors ligne. Réseau d'abord, mais la copie gardée s'ouvre au bout de 3 s si le réseau traîne ; `lib/` servi depuis le cache.
- `installer.html` : fiche d'installation à imprimer (ouverte depuis « Mon profil »).
- `lib/` : jsPDF 2.5.1 ; Tesseract.js 5.1.1 + français (lecture des tickets de frais, sur le téléphone, chargé seulement au 1er ticket).
- `tests/` + `.github/workflows/tests.yml` : tests automatiques (Playwright), lancés par GitHub à chaque envoi.
- `.github/workflows/securite.yml` + `.github/securite/` : robot de sécurité à chaque envoi (clés oubliées dans tout l'historique, failles connues des bibliothèques de `lib/` listées dans `bibliotheques.txt`, bouclier CSP de la page, analyse CodeQL). Il ne corrige rien : croix rouge + explication en français dans « Summary ». **Quand une bibliothèque change de version, mettre à jour `bibliotheques.txt`.**

## Données (`localStorage`, une clé par élément)
- `profil` : prenom, nom, matricule, lieu, lieuFrais, midi {start,end}, frais (bool), recap (bool).
- `j_AAAA-MM-JJ` : une journée. `tasks` [{id,start,end,ot,mat,client,hs (minutes d'heures sup)}], `midi` (absent = pause du profil, null = retirée),
  `absence` (motif), `absDuree` ("jour" | "matin" | "am" | "heures"), `absDe`, `absA` (si heures), `lieu` (ancien, plus modifiable), `hs` (anciennes lignes d'heures sup), `ferieTravail`.
- `tr_<n° OT>` : temps de trajet par jour. `f_…` : frais. `rc_masq` : OT retirées du récap.

## Choix faits (et pourquoi)
- **Hors ligne d'abord** ; politique de sécurité dans la page : `connect-src 'self'` (rien ne peut partir ailleurs que sur le site).
- Sur iPhone, un site non installé peut perdre ses données après quelques semaines sans usage : bandeau « Installe l'appli » tant qu'elle n'est pas sur l'écran d'accueil. Rappel de sauvegarde (export .json) chaque semaine.
- **Options du profil** : « Récap OT » et « Note de frais » sont décochées pour un nouveau profil (version chef = heures seules). Un profil enregistré avant l'option Récap OT la garde.
- **Heures sup** : choisies dans chaque intervention (« Dont heures sup »), imprimées en bas de la feuille avec le n° d'OT, non ajoutées au total, non recopiées par « Recopier la veille ».
- **Absence** (bouton « Absence ») : motif (Congé, Récup, RTT, Maladie, Formation ou libre) + durée Journée / Matin / Après-midi / Heures.
  « Récup » passe directement en Heures. Les heures d'absence ne comptent pas dans le total.
  Sur la feuille : écrite dans la grille (« ABSENCE : CONGÉ », même trait que les interventions) et dans « Absence motif ».
  Horaires utilisés pour dessiner : journée 8h15 → 17h15 (16h20 le vendredi), matin 8h15 → pause midi, après-midi pause midi → fin de journée.
- **Photo de la fiche OT** (bouton en haut de « Nouvelle intervention ») : lue sur le téléphone avec Tesseract (comme les tickets, pas d'IA, rien n'envoyé),
  remplit N° OT (« CZ00062965 » → 62965), client (case en haut à droite, repérée à partir du titre « FICHE INTERVENTION » ; fiche de cession : « AA GARANTIE MATERIEL NEUF » + le client après « Pour : », sur deux lignes)
  et matériel (« Tracteur Valtra N141A » : genre + marque + type). Redresse une photo de travers, essaie aussi d'un quart de tour. Pas de fiche OT comme dans Mes feuilles (voulu).
  Réglé sur 3 vraies photos (non gardées dans le dépôt : noms de clients) ; les tests utilisent une fausse fiche dessinée.
- Plus de « Lieu du jour » (retiré à la demande) ; le lieu imprimé est celui du profil.
- Feuille PDF identique à la feuille papier : une case par quart d'heure de 07h15 à 19h45, 16h20 le vendredi.
- Une intervention qui chevauche une autre est découpée autour d'elle. Jours fériés calculés (non imprimés sauf « J'ai travaillé ce jour »).
- Design « clair & aéré » (choisi parmi 3 propositions, déc. 2026) : cartes blanches très arrondies à ombre douce, en-tête et barre du bas en verre dépoli (barre flottante),
  interventions en petites cartes avec liseré, rouge Allin en dégradé pour les actions (`--action`), Barlow / Barlow Condensed embarquées. Variables `--fill`, `--tile`, `--glass`, `--sh` (clair/sombre).
- Formulaires (intervention, pause midi, absence) en feuille qui monte du bas : toucher le fond ou tirer vers le bas = Annuler. Glisser du doigt : semaine / jour.
- **Animations** (23 déc. 2026) : `animations.css` (durées et courbes, en haut) et `animations.js` ; sans eux, l'appli marche pareil (un test le vérifie). Mouvements gratuits de transitions.dev, comme dans Mes feuilles et Quart d'heure.
  `Anim.brancher()` entoure les fonctions `render…` : photo de l'écran avant, comparaison une seule fois à l'image suivante, puis on anime ce qui a changé. Coupé si le téléphone demande moins d'animations.
  Ce qui se ferme garde `data-ferme` le temps du mouvement (pour l'appli, c'est déjà `hidden`). Dans un test qui mesure l'écran : `await auRepos(page)` d'abord.

## Tests
```
cd tests && npm ci && npx playwright test
```
(Dans une session Claude en ligne : `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers npx playwright test --trace off`.)
Le robot sert les fichiers du dépôt, fixe la date au mardi 10 mars 2026, et n'envoie rien sur Internet.

## Reste à faire / idées
- Rien en attente. Idée écartée pour l'instant : QR code sur la fiche d'installation (demandait d'installer un outil).
