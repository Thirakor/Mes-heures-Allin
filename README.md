# Mes heures Allin (version test pour la base)

La feuille d'heures, et en option la note de frais (à cocher dans « Mon profil »). Pas de fiches OT, pas d'IA, pas de compte.

- Les données restent **sur le téléphone de chacun** (stockage du navigateur). Rien n'est envoyé sur Internet.
- Installable sur l'écran d'accueil, marche sans réseau (avec un réseau faible, la copie gardée s'ouvre au bout de 3 s). **À installer** : sur iPhone, un site non installé peut perdre ses données après quelques semaines sans être ouvert ; l'appli affiche un bandeau qui explique comment faire.
- Rien ne peut partir ailleurs que sur le site de l'appli : la page l'interdit elle-même (`connect-src 'self'`).
- PDF de la semaine identique à la feuille papier : impression, mail ou partage depuis le téléphone.
- Sauvegarde / restauration par fichier dans « Mon profil » (heures et frais).
- Note de frais (option) : les tickets photographiés sont lus **sur le téléphone** (Tesseract, dossier `lib/tesseract/`, chargé seulement au premier ticket). Aucune photo n'est envoyée ni gardée : seuls la date, le type, les montants, l'OT et le client sont enregistrés.

Fichiers : `index.html` (l'appli), `installer.html` (fiche d'installation à imprimer, ouverte depuis « Mon profil »), `sw.js` + `manifest.json` + `icons/` (installation, hors ligne), `lib/` (jsPDF 2.5.1 ; Tesseract.js 5.1.1 + langue française pour lire les tickets).
Le dossier est autonome : il peut être copié tel quel sur un autre hébergement (serveur du groupe, par exemple).

- `tests/` + `.github/workflows/tests.yml` : tests automatiques. À chaque modification envoyée sur GitHub, un robot ouvre l'appli avec de fausses données et vérifie : profil, saisie d'heures, chevauchement, heures sup, absences (congé, récup), jours fériés, PDF, import, sécurité. Coche verte = tout va bien, croix rouge = quelque chose est cassé (détail dans l'onglet « Actions »).
- `CLAUDE.md` : notes de travail (choix faits, façon de travailler), relues automatiquement par Claude.

En ligne : https://thirakor.github.io/Mes-heures-Allin/
