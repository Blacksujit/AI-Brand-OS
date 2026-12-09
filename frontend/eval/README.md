# Eval set for the judge (spec 015)

`npm run eval` scores every post in `posts.json` with the word rules and with the model judge, and applies the ship gate
(judge beats the rules by 15 points of label agreement; its label changes on at most 10% of posts between 3 runs).

## Adding a post
Each entry: `id`, `source` (`founder` = a post you wrote, `public` = a post anyone can read; never someone's private text),
`text`, `label`, `struck`, `reviewed`.

- `label`: `generic` (could be under anyone's name), `mixed`, or `specific` (details only the author knows).
- `struck`: phrases you would cross out, copied from the text. Names, numbers and real events are never struck. Empty if none.
- `reviewed`: set to `true` only after you checked the label yourself. Posts with `false` are ignored by the runner.

Label before you look at either score. Label by reading, not by what the tool says, or the test proves nothing.
Aim for 30 to 50 posts, a mix of all three labels, from several authors. Do not commit private text.

## Running
`npm run eval` reads `GEMINI_API_KEY` from `.env.local`. Post text is sent to that model and nowhere else.
Results change with the model and prompt: the run prints both, so record them with any number you quote.
