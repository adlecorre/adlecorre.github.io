export type Motif = 'profile' | 'orbit';
export type Face = 'paper' | 'night' | 'theatre' | 'pmd' | 'github';

export interface Channel {
  id: string;
  title: string;
  face: Face;
  motif?: Motif;
  counter?: { value: number; unit: string };
  wide?: boolean;
  url?: string;
  legal?: string;
}

export const channels: Channel[] = [
  {
    id: 'github', title: 'GitHub', face: 'github',
    url: 'https://github.com/adlecorre',
    legal: `Lien vers mon profil GitHub.
      GitHub et son logo sont des marques de GitHub, Inc.
      Ce site n'est ni affilié à GitHub ni approuvé par GitHub.`,
  },
  { id: 'cv', title: 'Profil et CV', motif: 'profile', face: 'paper' },
  { id: 'passions', title: 'Passions', motif: 'orbit', face: 'night' },
  {
    id: 'hershel', title: 'Hershel', face: 'theatre', counter: { value: 163, unit: 'énigme' },
    url: 'https://adlecorre.github.io/hershel/',
    legal: `Projet de fan autour de <cite>Professeur Layton et l'Étrange Village</cite>.
      Le jeu, ses personnages, textes et images (dont l'emblème de la vignette) ©&nbsp;<span class="nowrap">LEVEL-5</span> Inc.
      Ce projet n'est ni affilié à <span class="nowrap">LEVEL-5</span> ni approuvé par <span class="nowrap">LEVEL-5</span>.
      Crédits complets sur <a href="https://adlecorre.github.io/hershel/">le site du projet</a>.`,
  },
  {
    id: 'test-personnalite', title: 'Test de personnalité', face: 'pmd',
    url: 'https://adlecorre.github.io/pmd-personality-test/',
    legal: `Projet de fan autour de <cite>Pokémon Donjon Mystère</cite>.
      Pokémon et ses personnages ©&nbsp;Nintendo, Creatures, GAME FREAK, The Pokémon Company ; portraits de Spike Chunsoft, via le <a href="https://sprites.pmdcollab.org/">PMD Sprite Repository</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/deed.fr">CC BY-NC 4.0</a>) ; police <a href="https://fontstruct.com/fontstructions/show/2196222/pkmn-mystery-dungeon-extended">PKMN Mystery Dungeon (Extended)</a> de N0tHumqn (<a href="https://openfontlicense.org">SIL Open Font License</a>).
      Ce projet n'est ni affilié à ces ayants droit ni approuvé par eux.
      Crédits complets sur <a href="https://adlecorre.github.io/pmd-personality-test/">le site du projet</a>.`,
  },
];

export const hrefOf = (channel: Channel) => channel.url ?? `#${channel.id}`;
