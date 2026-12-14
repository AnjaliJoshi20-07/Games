# Neon Arcade

Neon Arcade is a small games website with a glowing neon theme, built with plain HTML, CSS and JavaScript. It has two games for now: **Tic Tac Toe** and **Word Jumble**. No frameworks and no build step.

## Games

### Tic Tac Toe
- Play against the computer or with a friend on the same screen
- Two computer levels: **Unbeatable** (minimax, so the best you can do is draw) and **Easy** (random moves)
- The first move alternates each round
- Scoreboard for wins and draws, saved separately for each mode
- The winning line pulses in lime

### Word Jumble
- 40 words in four categories: Animals, Tech, Food and Space (or all together)
- Tap the letter tiles or type on your keyboard. Backspace removes a letter
- 30-second timer per word. Faster answers score more
- Hint reveals the next correct letter and costs 3 points
- Shuffle, clear or skip a word. Skipping or a wrong answer resets your streak
- Tracks your score and streak, and saves your best score

## Project structure

```
neon-arcade/
├── index.html   # Menu and both game screens
├── style.css    # Neon theme, buttons, layouts
├── app.js       # Game logic and page switching
└── README.md
```

## Getting started

1. Put all three files in one folder.
2. Open `index.html` in any modern browser.

An internet connection is needed to load the Google Fonts (Orbitron and Rajdhani). Without it, the site still works with fallback fonts.

Optional: to serve it locally, run `python -m http.server 8000` in the folder and visit `http://localhost:8000`.

## How it works

- Pages are switched with the URL hash: `#/` (menu), `#/tictactoe` and `#/words`. The browser back button works.
- Scores and settings are stored in `localStorage`, with keys starting with `neon-`. If storage is blocked, the games still work but won't save.

## Customizing

- **Colors:** Change the variables in the `:root` block of `style.css` (`--cyan`, `--pink`, `--lime`, `--violet`).
- **Words:** Edit the `WORDS` object in `app.js`. Add words to a category or add a new category and its button appears automatically.
- **Word timer:** Change `TIME` (seconds) in `app.js`.
- **Neon buttons:** Give any `.neon-btn` its own glow color with `style="--c:var(--pink)"`.

## Adding another game

1. Add a new `<section class="view">` in `index.html` and a card on the menu.
2. Add its route to the `route()` function in `app.js`.
3. Put its styles in `style.css`.

## Limitations

- No backend, accounts or online leaderboards. Scores stay in your own browser
- Tic Tac Toe 2-player mode is on one shared screen, not online

## License

Free to use and modify for learning and personal projects.
