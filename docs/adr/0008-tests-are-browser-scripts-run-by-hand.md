# Tests are browser scripts, run by hand

The tests in `tests/` are plain Playwright scripts that play the real game in a headless browser, print what happened and save screenshots. `npm test` runs them against a local dev server. They are not run by the deploy workflow, so a push to `main` publishes without testing; the tests are run before each stage is committed.

## Considered Options

- **A test framework with unit tests**: much of the game is feel and look, which screenshots of real play check better.
- **Run the tests in the deploy workflow**: the headless browser runs slowly and a full run takes several minutes, so it would hold up every deploy. Worth revisiting if broken deploys become a problem.
