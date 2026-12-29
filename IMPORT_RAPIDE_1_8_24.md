# Peak Music 1.8.24 — Import de playlists

Cette archive contient les sources de la 1.8.23 avec les optimisations de la 1.8.24. Elle conserve le réglage `macos-26-intel` de la capture. Si tu as modifié ton workflow GitHub depuis, garde ton dossier `.github` actuel.

## Utilisation

Dans **+ → Coller un lien**, active **Deux téléchargements simultanés** pour les playlists. Le réglage reste mémorisé. La recherche de paroles est indépendante de cette option : jusqu’à deux titres sont recherchés en parallèle. Une pochette disponible se charge pendant le transfert audio, avec les mêmes priorités et le même choix pour la miniature YouTube.

Un titre **Ajouté ✓** dont les paroles sont encore en attente est déjà enregistré. Si tu dois interrompre la recherche, sélectionne **Mettre en pause**, puis **Reprendre l’import précédent**. Pour ces titres, seules les paroles manquantes sont recherchées. Les paroles déjà présentes restent prioritaires. Le bouton **Oublier la file précédente** abandonne les tâches restantes.

Les recherches peuvent attendre le retour dans l’application si iOS suspend le traitement. Pour mesurer la différence, essaie une série de titres absents de la bibliothèque sur la même connexion. Une réimportation des mêmes liens mesure surtout la détection des doublons.

## Vérifications

- 109 tests JavaScript réussis, notamment la reprise des paroles après interruption, les doublons, les pochettes temporaires, la sauvegarde et les correctifs du lecteur.
- Simulation locale de 300 nouveaux titres nécessitant une correction audio, avec un enregistrement des paroles par titre : 300 vérifications des fichiers normalisés au lieu de 90 300. Les 300 associations audio/paroles sont conservées. Le nettoyage complet des anciennes copies est maintenu au chargement de la bibliothèque.
- Les données réseau et les fichiers audio du scénario étaient simulés. Le débit réel et la compilation de l’IPA restent à vérifier sur iPhone et macOS.

Pour mettre à jour le dépôt 1.8.23, copie le contenu de `LocalMusicExpoV1` à la racine de `PeakMusic-Git`, en gardant ton dossier `.git`. Vérifie que le nouveau fichier `src/services/importLyrics.js` est présent avant de publier. Après le build, installe la mise à jour par-dessus l’application existante dans SideStore.
