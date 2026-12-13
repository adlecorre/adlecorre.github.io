# adlecorre.github.io

Mon portfolio, et la porte d'entrée vers mes autres projets.

**→ [adlecorre.github.io](https://adlecorre.github.io)**

![Accueil du site : une grille de chaînes animées au-dessus d'une horloge](.github/preview.png)

L'accueil s'inspire du menu des chaînes de la Wii : chaque projet est une chaîne, avec sa propre
vignette animée. Au clic, la vignette s'agrandit jusqu'à remplir l'écran, et « Démarrer » mène au projet.

## Les chaînes

- **GitHub** : mon profil.
- **[Hershel](https://github.com/adlecorre/hershel)** : les 163 énigmes de *Professeur Layton et l'Étrange Village*, jouables dans le navigateur.
- **[Test de personnalité](https://github.com/adlecorre/pmd-personality-test)** : le test de *Pokémon Donjon Mystère*, en français et en anglais.
- **Profil et CV**, **Passions** : en construction.

## Sous le capot

- [Astro](https://astro.build), TypeScript, CSS natif et [GSAP](https://gsap.com), sans framework d'interface.
- Vignettes dessinées en canvas et en WebGL, mises en pause dès qu'elles quittent l'écran.
- Utilisable au clavier, à la souris et au doigt ; les animations se coupent si le système le demande.
- Politique de sécurité du contenu (CSP) stricte et polices auto-hébergées.

## En local

```sh
npm install
npm run dev
```

Le site est publié sur GitHub Pages à chaque push sur `main`.

## Licence

Le code est sous [licence MIT](LICENSE). Les éléments de tiers (bruitages, images et noms des jeux,
polices) restent à leurs ayants droit : voir [CREDITS.md](CREDITS.md).
Ce site est un projet personnel, non affilié à Nintendo.
