# Mes heures Allin (version test pour la base)

La feuille d'heures, et en option la note de frais (à cocher dans « Mon profil »). Pas de fiches OT, pas d'IA, pas de compte.

- Les données restent **sur le téléphone de chacun** (stockage du navigateur). Rien n'est envoyé sur Internet.
- Installable sur l'écran d'accueil, marche sans réseau.
- PDF de la semaine identique à la feuille papier : impression, mail ou partage depuis le téléphone.
- Sauvegarde / restauration par fichier dans « Mon profil » (heures et frais).
- Note de frais (option) : les tickets photographiés sont lus **sur le téléphone** (Tesseract, dossier `lib/tesseract/`, chargé seulement au premier ticket). Aucune photo n'est envoyée ni gardée : seuls la date, le type, les montants, l'OT et le client sont enregistrés.

Fichiers : `index.html` (l'appli), `sw.js` + `manifest.json` + `icons/` (installation, hors ligne), `lib/` (jsPDF 2.5.1 ; Tesseract.js 5.1.1 + langue française pour lire les tickets).
Le dossier est autonome : il peut être copié tel quel sur un autre hébergement (serveur du groupe, par exemple).

En ligne : https://thirakor.github.io/Mes-heures-Allin/
