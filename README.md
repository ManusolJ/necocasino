# Necocasino

The website of the casino of the [Necobot](https://github.com/ManusolJ/Necobot) Discord bot, live at
[casino.necobotultimus.org](https://casino.necobotultimus.org). Players log in with Discord, turn their
bot points into chips and play. Built with Angular and Tailwind CSS.

The casino is three projects:

| Project                                                          | What it does                                           | Locally                 |
| ---------------------------------------------------------------- | ------------------------------------------------------ | ----------------------- |
| This one                                                         | The pages, and the frame the games are played in       | `http://localhost:4200` |
| [api-necocasino](https://github.com/ManusolJ/api-necocasino)     | Logins, chips, and the result and prize of every round | `http://localhost:8082` |
| [necocasino-games](https://github.com/ManusolJ/necocasino-games) | The games themselves, made with Godot                  | `http://localhost:8060` |

## Running it locally

Each project runs in its own terminal, in this order. Use exactly these addresses: the projects look for
each other there.

### 1. The API

Clone [api-necocasino](https://github.com/ManusolJ/api-necocasino) and follow
[its README](https://github.com/ManusolJ/api-necocasino#running-it-locally). The first time, you
set up a Discord application. Without the API the site opens, but nobody can log in.

### 2. The site

You need **Node 24**, 24.15 or newer. In this folder:

```bash
npm ci
npm start
```

`npm ci` is only needed the first time and when `package-lock.json` changes. You can ignore its warnings
about blocked install scripts and vulnerabilities. Don't run `npm audit fix`: it changes the versions
everyone uses.

The first `npm start` may ask two questions, about autocompletion and about sharing usage data. Answer `n`
to both. The second answer adds a line to `angular.json`: don't commit it.

Open <http://localhost:4200>, log in with Discord, and
[get some chips](https://github.com/ManusolJ/api-necocasino#4-get-some-chips).

### 3. The games, to play them

Without them the site works, but a game's page can't load its game. You need **Godot 4.8** (the standard
build, not .NET) and **Python 3**. Clone
[necocasino-games](https://github.com/ManusolJ/necocasino-games), open its `project.godot` in Godot, and follow
[Running a game with the site](https://github.com/ManusolJ/necocasino-games/blob/main/docs/making-a-game.md#running-a-game-with-the-site).

The game cards have no picture here. Only the published ones have it.

## Before you push

```bash
npm run check
npm run build
```

`npm run check` runs the lint, the format check and the tests.

`npm run format` fixes the format.

**Every push to `main` goes live**: Cloudflare builds it, runs `npm run check` and publishes it only if
everything passes. It doesn't wait for the checks on GitHub.
