# A static web game on GitHub Pages, with no server

The game is a Phaser 4, TypeScript and Vite app built to plain files and published to GitHub Pages on every push to `main`. It runs entirely in the browser, on phones and computers, with nothing to host, pay for or patch.

## Considered Options

- **Keep the original single HTML file**: simple, but it had outgrown one file and had no types or build.
- **A game server or backend**: would allow cloud saves and shared features, but adds hosting, cost and security work for a single-player game.

## Consequences

Anything that needs a server, such as cloud saves, leaderboards or visiting other players, is out of scope unless this decision is revisited.
