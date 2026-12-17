# PokéGuide 1.2.1

[Português](README.md) · [Contributing](CONTRIBUTING.md) · [Licensing](LICENSING.md)

Follow Pokémon Emerald or Platinum from the opening scene to the Hall of Fame. The app and guides are in Brazilian Portuguese, with English in-game names.

| Home | Type chart |
|:---:|:---:|
| ![Library and active guide](docs/inicio.png) | ![Attack and defense matrix](docs/tipos.png) |

## Getting started

1. Open the project over HTTPS. Choose Emerald or Platinum in the library. **Estou aqui** lets you jump to your location and optionally mark earlier required objectives complete. Optional goals stay unchanged.
2. Choose **Concluir e avançar** to finish a step, or browse without checking it off. Search the expanded **Índice** offline. Spoiler protection starts off, including after migration from 1.1.0. Select **Ocultar spoilers** to enable it. Your choice persists.
3. Use **Ferramentas → Favoritos e notas** for bookmarks and notes. **Ferramentas** includes the generation I–IX type chart with an integrated dual-type calculator and Emerald3DS Beta 0.6.0 notes.

The two main stories include 128 steps and 26 diagrams. Postgame and optional legendary quests are outside story completion. The calculator does not simulate abilities or weather. Optional data packs enable the Pokédex, team and reserves, level tracking, moves, evolutions, encounters and analysis. Confirm evolution in the team profile to preserve member notes and legacy fields. Analysis uses potential same-type attacks (STAB) and does not assume known moves. Alternate forms and special conditions have partial coverage.

## Game data

Choose **Equipe** or **Ferramentas → Pokédex**, select Emerald, FireRed, Platinum, HeartGold, Black, Black 2, X, Omega Ruby or Ultra Sun and tap **Baixar dados deste jogo**. The first download uses 16.15 MB of shared tables before compression plus a small version lookup. Only the chosen game is built. Additional games reuse the tables. Manage downloads in **Ajustes → Conteúdo disponível offline**. Resume reuses verified tables. Updates rebuild the reviewed revision. Removing the last installed or partial package frees the shared cache. Requires a modern secure browser with IndexedDB and module workers. The content estimate counts shared tables once and excludes the app shell and browser overhead.

## Installation and offline use

Choose **Install app** in a supported browser or **Share → Add to Home Screen** in Safari on iOS. The initial installation prepares the interface and Emerald. Open Platinum online or download it in **Ajustes → Conteúdo disponível offline**. Check for **Disponível offline** before disconnecting. Removing a pack keeps progress. Close all tabs and reopen the app to activate a pending update.

## Privacy

Requesting a pack or update may contact pokeapi.co (edition number) and raw.githubusercontent.com (PokéAPI tables). These services see your IP and standard headers. Requests omit credentials and referrer. No team, favorites, notes or progress are sent. IndexedDB packages are separate from backups.

Progress, preferences, notes and bookmarks stay in this browser on this device. The app does not transmit backups or use advertising, analytics, trackers or cloud sync. Reference links open other sites only when selected. [GitHub Pages logs IP addresses for security](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

The app does not encrypt browser storage. Other pages on the same origin can share it. Avoid sensitive notes. Use **Ajustes → Exportar progresso** before clearing storage or changing address, device or browser. Keep the JSON private. Validated imports replace local data after confirmation.

## Development and licensing

Serve the files from a secure static development server. No build step is required. See [testing instructions](CONTRIBUTING.md). Original code is [MIT licensed](LICENSE). See [sources and scope](LICENSING.md) and [third-party notices](THIRD_PARTY_NOTICES.md).

An independent fan project, not officially affiliated with or sponsored by Nintendo, Game Freak, Creatures or The Pokémon Company. All trademarks belong to their respective holders.
