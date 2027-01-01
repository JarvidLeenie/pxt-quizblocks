# QuizBlocks

QuizBlocks makes mental-arithmetic games easy to build in MakeCode Arcade
**using blocks only**. Choose an operation (addition, subtraction,
multiplication, or division) and a number range. QuizBlocks writes the
questions, picks plausible wrong answers, checks the player's answer, and
prepares the next question. Your game decides how the question is shown
and what happens on right and wrong answers.

## Install

In the MakeCode Arcade editor:

1. Click the gear menu (or the **Extensions** toolbox category).
2. Click **Extensions**.
3. Paste `https://github.com/JarvidLeenie/pxt-quizblocks` into the search box.
4. Click the result to add it.

A **QuizBlocks** category appears in the toolbox.

## The simplest game

Put these four blocks in **on start**:

1. `set math operation to multiplication`
2. `set numbers from 1 to 10`
3. `keep score with 3 lives`
4. `show question panel at x 4 y 20`

That is a complete game. Up and Down choose an answer, **A** submits it.

## Blocks

### Setup

| Block | Effect |
|---|---|
| `set math operation to [addition]` | Addition, subtraction, multiplication, or division. Default: multiplication |
| `set numbers from [1] to [12]` | Smallest and largest numbers used. For division these limit the divisor and the answer, and the smallest is at least 1 |
| `set number of choices to [4]` | Answer choices per question, 2 to 6. Default 4 |
| `keep score with [3] lives` | Correct answers add a point, wrong answers cost a life |

The first three make a new question right away, so they can also be used
mid-game, for example to make the game harder.

Subtraction never gives a negative answer. Division always gives a whole
number. Questions look like `7 x 8 = ?`.

### Display

| Block | Effect |
|---|---|
| `show question at y [2]` | Keeps the question on screen, centered between the lives and the score. Use it when answers are sprites |
| `show question panel at x [4] y [20]` | Shows the question and its choices as a menu. Up/Down choose, A submits |

Both briefly show "Correct!" or the right answer after each submission.
The panel uses `A` for submitting. If your game also uses A (for example to
shoot), use the sprite blocks below, or `submit choice` with your own
controls.

### Question and choices (readers)

| Block | Returns |
|---|---|
| `question` | Question text, e.g. `7 x 8 = ?` |
| `choice at index [0]` | One answer choice as text (empty if out of range) |
| `answer` | The correct answer as text |
| `correct choice index` | Its zero-based position among the choices |
| `number of choices` | How many choices the current question has |
| `for each choice [index] [text]` | Runs the blocks inside once per choice, in order |

### Sprite answers

| Block | Effect |
|---|---|
| `spawn answer sprites with [image] of kind [kind] at height [40]` | One sprite per choice, spread across the screen, each labelled with its answer. Sprites are removed automatically after each answer |
| `submit choice of sprite [s]` | Submits the answer that a sprite stands for. Use it in an overlap or hit handler |

### Submitting

| Block | Effect |
|---|---|
| `submit choice [0]` | Submits by index. Out-of-range or non-integer values are ignored |
| `submit answer [56]` | Submits by number or text. Values that aren't choices are ignored |

### Events

| Block | Fires when |
|---|---|
| `on correct answer` | The submitted answer was right |
| `on incorrect answer` | The submitted answer was wrong |
| `on new question` | A question is ready. Also fires once for the first question, after the game starts |

When an answer is submitted, the events run first, then the answer sprites
are removed, then the next question is made, then `on new question` runs.
Inside `on new question`, spawn answer sprites or update your display.

## Example games (all block-buildable)

- [`examples/simple-quiz`](./examples/simple-quiz): the panel quiz above.
- [`examples/space-invaders`](./examples/space-invaders): move a ship, shoot
  enemies that carry the answers.

To open one, paste its `main.ts` into the JavaScript tab and switch to
Blocks. Both convert with no grey JavaScript blocks.

## Tests and builds

`test.ts` covers every operation, number ranges, choice counts, and invalid
input. Build and test with the [pxt CLI](https://github.com/microsoft/pxt):

```bash
npm install -g pxt
pxt target arcade
pxt install
pxt build
pxt test
```

Both commands only compile. To run the assertions, `main.ts` and `test.ts`
have to be executed, for example in Node with stubs for the engine calls.

## Design notes

- Everything except `quiz.choices()` (an array, JavaScript only) is a block.
- Question generation is one internal function, separate from the blocks.
  Future question sources can replace it without changing any block.
- Wrong answers are built from the operation itself (for example, the
  result with one operand off by one), so they look like real mistakes.
