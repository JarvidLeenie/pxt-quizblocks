/**
 * QuizBlocks
 *
 * Turns a MakeCode Arcade game into a mental-arithmetic game. Pick an
 * operation and a number range, then either draw the built-in answer panel
 * (one call) or spawn answer sprites (one call). Player answers are routed
 * through quiz.submitChoice(), which fires onCorrect / onIncorrect and
 * prepares the next question. Every block in this file is usable without
 * JavaScript. See README.md.
 */

//% color="#AA5585" icon="\uf128" block="QuizBlocks" weight=90
//% groups='["Setup", "Question", "Display", "Sprites", "Answer", "Events"]'
namespace quiz {

    /**
     * The arithmetic operation for generated questions.
     */
    export enum MathOperation {
        //% block="addition"
        Addition = 0,
        //% block="subtraction"
        Subtraction = 1,
        //% block="multiplication"
        Multiplication = 2,
        //% block="division"
        Division = 3
    }

    // One in-flight question: the player-facing text and choices, plus the
    // operands needed to evaluate and rebuild them.
    class QuizQuestion {
        text: string;
        op: MathOperation;
        a: number;
        b: number;
        correct: number;
        choices: string[];
        correctIndex: number;
    }

    const MIN_CHOICES = 2;
    const MAX_CHOICES = 6;
    const DEFAULT_CHOICES = 4;
    const DEFAULT_MIN = 1;
    const DEFAULT_MAX = 12;
    const FEEDBACK_MS = 1200;
    const PANEL_LETTERS = ["A", "B", "C", "D", "E", "F"];

    let numChoices = DEFAULT_CHOICES;
    let operation = MathOperation.Multiplication;
    let rangeMin = DEFAULT_MIN;
    let rangeMax = DEFAULT_MAX;
    let submitting = false;
    let lastText = "";

    let correctHandlers: (() => void)[] = [];
    let incorrectHandlers: (() => void)[] = [];
    let newQuestionHandlers: (() => void)[] = [];

    // Answer panel state.
    let panelShown = false;
    let panelX = 4;
    let panelY = 20;
    let panelSelected = 0;
    let bannerShown = false;
    let bannerY = 2;
    let keepingScore = false;
    let feedbackText = "";
    let feedbackColor = 1;
    let feedbackUntil = 0;

    // Sprites created by spawnAnswerSprites(); destroyed after each answer.
    let answerSprites: Sprite[] = [];
    // True once "move answer sprites" was used for the current sprites.
    let answersMoving = false;
    let answersMadeAt = 0;

    function randomInt(min: number, max: number): number {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function shuffle<T>(arr: T[]): T[] {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = randomInt(0, i);
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function symbolFor(op: MathOperation): string {
        switch (op) {
            case MathOperation.Addition: return "+";
            case MathOperation.Subtraction: return "-";
            case MathOperation.Division: return "÷";
            default: return "×";
        }
    }

    // The true result of `a op b` for the current operation. Only called
    // with operands that the generator has already made valid.
    function evaluate(op: MathOperation, a: number, b: number): number {
        switch (op) {
            case MathOperation.Addition: return a + b;
            case MathOperation.Subtraction: return a - b;
            case MathOperation.Division: return a / b;
            default: return a * b;
        }
    }

    function isPlausibleAnswer(v: number): boolean {
        return v >= 0 && v < 100000 && v == Math.floor(v);
    }

    // Picks operands so the answer is always a whole number that is valid
    // for the operation (no negative subtraction results, no division by
    // zero, no fractional quotients). Retries to avoid repeating a question.
    function generateQuestionData(): { text: string; op: MathOperation; a: number; b: number; correct: number } {
        const op = operation;
        const lo = rangeMin;
        const hi = rangeMax;
        let a = 0;
        let b = 0;
        let text = "";
        for (let attempt = 0; attempt < 5; attempt++) {
            if (op == MathOperation.Division) {
                // Build the dividend from a divisor and a whole quotient.
                const divisorLo = lo < 1 ? 1 : lo;
                b = randomInt(divisorLo, hi);
                const quotient = randomInt(divisorLo, hi);
                a = b * quotient;
            } else {
                a = randomInt(lo, hi);
                b = randomInt(lo, hi);
                if (op == MathOperation.Subtraction && a < b) {
                    const tmp = a;
                    a = b;
                    b = tmp;
                }
            }
            text = a + " " + symbolFor(op) + " " + b + " = ?";
            if (text != lastText) {
                break;
            }
        }
        lastText = text;
        return { text: text, op: op, a: a, b: b, correct: evaluate(op, a, b) };
    }

    // Plausible wrong answers: off-by-one slips, one operand off by one
    // (the neighbouring times-table entry), a forgotten or extra ten, and
    // swapped digits. The last two are only used where they stay close
    // enough to the answer to be tempting.
    function distractorCandidates(op: MathOperation, a: number, b: number, correct: number): number[] {
        const raw = [
            correct + 1, correct - 1,
            correct + 2, correct - 2
        ];
        if (a - 1 >= 0) raw.push(evaluate(op, a - 1, b));
        raw.push(evaluate(op, a + 1, b));
        if (b - 1 >= 0) raw.push(evaluate(op, a, b - 1));
        raw.push(evaluate(op, a, b + 1));
        if (correct >= 20) {
            raw.push(correct + 10);
            raw.push(correct - 10);
        }
        if (correct >= 10 && correct <= 99) {
            const swapped = (correct % 10) * 10 + Math.floor(correct / 10);
            if (Math.abs(swapped - correct) <= 18) {
                raw.push(swapped);
            }
        }

        const seen: { [key: number]: boolean } = {};
        const result: number[] = [];
        for (let i = 0; i < raw.length; i++) {
            const v = raw[i];
            if (isPlausibleAnswer(v) && v !== correct && !seen[v]) {
                seen[v] = true;
                result.push(v);
            }
        }
        return shuffle(result);
    }

    function fillDistractors(candidates: number[], correct: number, count: number): number[] {
        const chosen: number[] = [];
        const used: { [key: number]: boolean } = {};
        used[correct] = true;

        for (let i = 0; i < candidates.length && chosen.length < count - 1; i++) {
            const v = candidates[i];
            if (!used[v]) {
                used[v] = true;
                chosen.push(v);
            }
        }

        // Fallback when plausible candidates run out (small ranges, many
        // choices): fabricate distinct non-negative values near the answer.
        let spread = 1;
        while (chosen.length < count - 1 && spread < 1000) {
            const low = correct - spread;
            const high = correct + spread;
            for (let v = low; v <= high && chosen.length < count - 1; v++) {
                if (v >= 0 && !used[v]) {
                    used[v] = true;
                    chosen.push(v);
                }
            }
            spread++;
        }
        return chosen;
    }

    function buildChoices(op: MathOperation, a: number, b: number, correct: number, count: number): { choices: string[]; correctIndex: number } {
        const candidates = distractorCandidates(op, a, b, correct);
        const distractors = fillDistractors(candidates, correct, count);
        const values = shuffle([correct].concat(distractors));
        const correctIndex = values.indexOf(correct);
        const choices = values.map(v => v.toString());
        return { choices: choices, correctIndex: correctIndex };
    }

    function generateNewQuestion(): QuizQuestion {
        const data = generateQuestionData();
        const built = buildChoices(data.op, data.a, data.b, data.correct, numChoices);
        const q = new QuizQuestion();
        q.text = data.text;
        q.op = data.op;
        q.a = data.a;
        q.b = data.b;
        q.correct = data.correct;
        q.choices = built.choices;
        q.correctIndex = built.correctIndex;
        return q;
    }

    // Initialized at load time, before any user code runs, so question(),
    // choice(), and correctChoice() are always safe to read.
    let currentQuestion: QuizQuestion = generateNewQuestion();

    function fireHandlers(handlers: (() => void)[]) {
        const snapshot = handlers.slice();
        for (let i = 0; i < snapshot.length; i++) {
            snapshot[i]();
        }
    }

    // on new question must run after the user's own top-level code has
    // registered its handlers. game.onUpdate fires on the first frame of the
    // game loop, which is after every top-level block has run.
    let hasFiredInitialQuestion = false;
    let newQuestionQueued = false;

    // Fires onNewQuestion after submitChoice() returns, so a handler can
    // open a dialog (show long text, ask for number) without freezing.
    function queueNewQuestion() {
        hasFiredInitialQuestion = true;
        if (newQuestionQueued) {
            return;
        }
        newQuestionQueued = true;
        control.runInParallel(function () {
            pause(1);
            newQuestionQueued = false;
            fireHandlers(newQuestionHandlers);
        });
    }

    game.onUpdate(function () {
        if (!hasFiredInitialQuestion) {
            hasFiredInitialQuestion = true;
            fireHandlers(newQuestionHandlers);
        } else if (!submitting && correctSpriteIsGone()) {
            finishQuestion(false);
        }
        unblockAnswerSprites();
    });

    // Called after a setup block changes. Replaces the current question so a
    // new setting applies right away (otherwise an addition game would open
    // with a multiplication question). While an answer is being submitted,
    // submitChoice() is about to make the next question anyway.
    function settingsChanged() {
        if (submitting) {
            return;
        }
        destroyAnswerSprites();
        currentQuestion = generateNewQuestion();
        panelSelected = 0;
        if (hasFiredInitialQuestion) {
            queueNewQuestion();
        }
    }

    function isInvalidIndex(index: number, length: number): boolean {
        return index === undefined || index === null || isNaN(index) ||
            Math.floor(index) !== index || index < 0 || index >= length;
    }

    function destroyAnswerSprites() {
        for (let i = 0; i < answerSprites.length; i++) {
            answerSprites[i].destroy();
        }
        answerSprites = [];
        answersMoving = false;
    }

    // Makes one labelled sprite per choice. Callers position them.
    function makeAnswerSprites(image: Image, kind: number): Sprite[] {
        destroyAnswerSprites();
        const list = currentQuestion.choices;
        for (let i = 0; i < list.length; i++) {
            const s = sprites.create(image, kind);
            s.data["quizChoice"] = i;
            s.sayText(list[i]);
            answerSprites.push(s);
        }
        answersMadeAt = game.runtime();
        return answerSprites;
    }

    // An answer that appears on top of the player must not count as chosen.
    // It is ignored until the player has moved off it.
    function unblockAnswerSprites() {
        for (let i = 0; i < answerSprites.length; i++) {
            const s = answerSprites[i];
            if (s.data["quizBlocked"]) {
                const players = sprites.allOfKind(SpriteKind.Player);
                let touching = false;
                for (let j = 0; j < players.length; j++) {
                    if (players[j].overlapsWith(s)) {
                        touching = true;
                    }
                }
                s.data["quizBlocked"] = touching;
            }
        }
    }

    // Possible spots for scattered answers, in random order: open tiles when
    // the game has a tilemap, otherwise points on the screen that leave room
    // for the question and the speech bubbles.
    function openSpots(): { x: number; y: number }[] {
        const spots: { x: number; y: number }[] = [];
        if (game.currentScene().tileMap) {
            const map = game.currentScene().tileMap.data;
            const cols = map.width;
            for (let c = 0; c < cols; c++) {
                for (let r = 0; r < map.height; r++) {
                    const loc = tiles.getTileLocation(c, r);
                    // The top rows would put labels behind the score and question.
                    if (loc.y >= 32 && !tiles.tileAtLocationIsWall(loc)) {
                        spots.push({ x: loc.x, y: loc.y });
                    }
                }
            }
        } else {
            for (let i = 0; i < 60; i++) {
                spots.push({
                    x: randomInt(16, screen.width - 16),
                    y: randomInt(44, screen.height - 12)
                });
            }
        }
        return shuffle(spots);
    }

    function isFarFrom(spot: { x: number; y: number }, others: Sprite[], distance: number): boolean {
        for (let i = 0; i < others.length; i++) {
            const dx = others[i].x - spot.x;
            const dy = others[i].y - spot.y;
            if (dx * dx + dy * dy < distance * distance) {
                return false;
            }
        }
        return true;
    }

    // The correct answer can no longer be reached: it was moved off the
    // screen or destroyed without being submitted.
    function correctSpriteIsGone(): boolean {
        const s = answerSprites[currentQuestion.correctIndex];
        if (!s) {
            return false;
        }
        if (s.flags & sprites.Flag.Destroyed) {
            return true;
        }
        if (!answersMoving) {
            return false;
        }
        const left = scene.cameraProperty(CameraProperty.Left);
        const top = scene.cameraProperty(CameraProperty.Top);
        return (s.vx < 0 && s.right < left) || (s.vx > 0 && s.left > left + screen.width) ||
            (s.vy < 0 && s.bottom < top) || (s.vy > 0 && s.top > top + screen.height);
    }

    function printCentered(text: string, y: number, color: number) {
        const w = text.length * image.font8.charWidth;
        const x = (screen.width - w) >> 1;
        screen.fillRect(x - 2, y - 1, w + 4, image.font8.charHeight + 2, 15);
        screen.print(text, x, y, color, image.font8);
    }

    function drawBanner() {
        printCentered(currentQuestion.text, bannerY, 1);
        if (!panelShown && game.runtime() < feedbackUntil) {
            printCentered(feedbackText, bannerY + 11, feedbackColor);
        }
    }

    function drawPanel() {
        const n = currentQuestion.choices.length;
        screen.print(currentQuestion.text, panelX, panelY, 1, image.font8);
        for (let i = 0; i < n; i++) {
            const marker = i == panelSelected ? ">" : " ";
            screen.print(marker + PANEL_LETTERS[i] + ") " + currentQuestion.choices[i],
                panelX, panelY + 14 + i * 12, i == panelSelected ? 5 : 1, image.font8);
        }
        if (game.runtime() < feedbackUntil) {
            screen.print(feedbackText, panelX, panelY + 16 + n * 12, feedbackColor, image.font8);
        }
    }

    /**
     * The current question's text, e.g. "7 × 8 = ?"
     */
    //% blockId=quiz_question block="question"
    //% group="Question" weight=100
    export function question(): string {
        return currentQuestion.text;
    }

    /**
     * All answer choices, as a copy. JavaScript only; in blocks use
     * "for each choice" or "choice at index".
     */
    //% blockId=quiz_choices
    //% blockHidden=true
    export function choices(): string[] {
        return currentQuestion.choices.slice();
    }

    /**
     * One answer choice from the current question, as text.
     * Returns an empty string if index is out of range.
     * @param index zero-based choice index, eg: 0
     */
    //% blockId=quiz_choice block="choice at index %index"
    //% index.defl=0
    //% group="Question" weight=80
    export function choice(index: number): string {
        if (isInvalidIndex(index, currentQuestion.choices.length)) {
            return "";
        }
        return currentQuestion.choices[index];
    }

    /**
     * The correct answer for the current question, as text.
     */
    //% blockId=quiz_answer block="answer"
    //% group="Question" weight=75
    export function answer(): string {
        return currentQuestion.choices[currentQuestion.correctIndex];
    }

    /**
     * The zero-based index of the correct answer among the choices.
     */
    //% blockId=quiz_correct_choice block="correct choice index"
    //% group="Question" weight=70
    export function correctChoice(): number {
        return currentQuestion.correctIndex;
    }

    /**
     * How many answer choices the current question has.
     */
    //% blockId=quiz_number_of_choices block="number of choices"
    //% group="Question" weight=60
    export function numberOfChoices(): number {
        return currentQuestion.choices.length;
    }

    /**
     * Runs the given code once for each answer choice, in display order.
     * The index and text of the choice are available as the handler's
     * parameters.
     * @param handler code to run for each choice
     */
    //% blockId=quiz_for_each_choice block="for each choice $index $text"
    //% handlerStatement=1 draggableParameters="reporter"
    //% group="Question" weight=55
    export function forEachChoice(handler: (index: number, text: string) => void): void {
        const list = currentQuestion.choices.slice();
        for (let i = 0; i < list.length; i++) {
            handler(i, list[i]);
        }
    }

    /**
     * Sets the arithmetic operation. Makes a new question right away.
     * @param op the operation, eg: multiplication
     */
    //% blockId=quiz_set_math_operation block="set math operation to %op"
    //% group="Setup" weight=50
    export function setMathOperation(op: MathOperation): void {
        operation = op;
        settingsChanged();
    }

    /**
     * Sets the smallest and largest numbers used in questions. For division,
     * the smallest value used is at least 1.
     * Makes a new question right away.
     * @param min smallest number, eg: 1
     * @param max largest number, eg: 12
     */
    //% blockId=quiz_set_number_range block="set numbers from %min to %max"
    //% min.defl=1 max.defl=12
    //% group="Setup" weight=45
    export function setNumberRange(min: number, max: number): void {
        let lo = Math.floor(min);
        let hi = Math.floor(max);
        if (isNaN(lo)) lo = DEFAULT_MIN;
        if (isNaN(hi)) hi = DEFAULT_MAX;
        if (lo < 0) lo = 0;
        if (hi < lo) hi = lo;
        rangeMin = lo;
        rangeMax = hi;
        settingsChanged();
    }

    /**
     * Sets how many answer choices questions use (2-6). Values outside that
     * range are clamped. Makes a new question right away.
     * @param count number of choices, eg: 4
     */
    //% blockId=quiz_set_number_of_choices block="set number of choices to %count"
    //% count.defl=4 count.min=2 count.max=6
    //% group="Setup" weight=40
    export function setNumberOfChoices(count: number): void {
        let c = Math.floor(count);
        if (isNaN(c)) {
            c = DEFAULT_CHOICES;
        }
        if (c < MIN_CHOICES) {
            c = MIN_CHOICES;
        }
        if (c > MAX_CHOICES) {
            c = MAX_CHOICES;
        }
        numChoices = c;
        settingsChanged();
    }

    /**
     * Starts the score at 0 and sets the lives. After this, every correct
     * answer adds a point and every wrong answer costs a life.
     * @param lives how many lives the player starts with, eg: 3
     */
    //% blockId=quiz_keep_score block="keep score with %lives lives"
    //% lives.defl=3 lives.min=1 lives.max=10
    //% group="Setup" weight=35
    export function keepScore(lives: number): void {
        info.setScore(0);
        info.setLife(lives);
        keepingScore = true;
    }

    /**
     * Keeps the current question on screen, centered, in front of sprites.
     * At the default height it sits between the lives and the score.
     * @param y distance from the top of the screen, eg: 2
     */
    //% blockId=quiz_show_question block="show question at y %y"
    //% y.defl=2 y.min=0 y.max=110
    //% group="Display" weight=95
    export function showQuestion(y: number): void {
        bannerY = y;
        if (bannerShown) {
            return;
        }
        bannerShown = true;
        game.onShade(drawBanner);
    }

    /**
     * Draws the question and its lettered choices on the screen every frame,
     * with a ">" cursor. The player moves the cursor with Up and Down and
     * submits with A. After each answer it briefly shows "Correct!" or the
     * right answer. Call this once, from on start.
     * @param x left edge of the panel, eg: 4
     * @param y top edge of the panel, eg: 20
     */
    //% blockId=quiz_show_panel block="show question panel at x %x y %y"
    //% x.defl=4 y.defl=20
    //% group="Display" weight=90
    export function showPanel(x: number, y: number): void {
        panelX = x;
        panelY = y;
        if (panelShown) {
            return;
        }
        panelShown = true;
        game.onShade(drawPanel);
        controller.up.onEvent(ControllerButtonEvent.Pressed, function () {
            const n = currentQuestion.choices.length;
            panelSelected = (panelSelected + n - 1) % n;
        });
        controller.down.onEvent(ControllerButtonEvent.Pressed, function () {
            panelSelected = (panelSelected + 1) % currentQuestion.choices.length;
        });
        controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
            submitChoice(panelSelected);
        });
    }

    /**
     * Creates one sprite per answer choice, spread across the screen at the
     * given height, each labelled with its choice text. Sprites are removed
     * automatically after the player answers, so call this from on new question.
     * Shoot or touch a sprite with "submit choice of sprite".
     * @param image the picture for each answer sprite
     * @param kind the sprite kind, eg: SpriteKind.Enemy
     * @param y height of the row, eg: 40
     */
    //% blockId=quiz_spawn_answer_sprites block="spawn answer sprites with %image=screen_image_picker of kind %kind=spritekind at height %y"
    //% y.defl=40
    //% group="Sprites" weight=80
    export function spawnAnswerSprites(image: Image, kind: number, y: number): void {
        const made = makeAnswerSprites(image, kind);
        const spacing = Math.floor(screen.width / made.length);
        const left = scene.cameraProperty(CameraProperty.Left);
        for (let i = 0; i < made.length; i++) {
            made[i].setPosition(left + i * spacing + Math.floor(spacing / 2), y);
        }
    }

    /**
     * Creates one sprite per answer choice, stacked from top to bottom at the
     * given distance from the left. Use a distance a little over the screen
     * width, such as 170, and then "move answer sprites" to bring them in from
     * the right.
     * @param image the picture for each answer sprite
     * @param kind the sprite kind, eg: SpriteKind.Food
     * @param x distance from the left edge, eg: 150
     */
    //% blockId=quiz_spawn_answer_column block="spawn answer sprites with %image=screen_image_picker of kind %kind=spritekind in column at x %x"
    //% x.defl=150
    //% group="Sprites" weight=78
    export function spawnAnswerColumn(image: Image, kind: number, x: number): void {
        const made = makeAnswerSprites(image, kind);
        // Leave the top of the screen free for the question.
        const spacing = Math.floor((screen.height - 20) / made.length);
        const left = scene.cameraProperty(CameraProperty.Left);
        for (let i = 0; i < made.length; i++) {
            made[i].setPosition(left + x, 24 + i * spacing + Math.floor(spacing / 2));
        }
    }

    /**
     * Creates one sprite per answer choice at random places, apart from each
     * other and away from the player. In a game with a tilemap they are placed
     * on tiles that are not walls.
     * @param image the picture for each answer sprite
     * @param kind the sprite kind, eg: SpriteKind.Food
     */
    //% blockId=quiz_scatter_answer_sprites block="spawn answer sprites with %image=screen_image_picker of kind %kind=spritekind at random places"
    //% group="Sprites" weight=76
    export function scatterAnswerSprites(image: Image, kind: number): void {
        const players = sprites.allOfKind(SpriteKind.Player);
        const made = makeAnswerSprites(image, kind);
        const spots = openSpots();
        const placed: Sprite[] = [];
        // Prefer wide gaps, and settle for smaller ones when space is tight.
        for (let gap = 44; gap >= 0 && placed.length < made.length; gap -= 11) {
            for (let i = 0; i < spots.length && placed.length < made.length; i++) {
                if (isFarFrom(spots[i], placed, gap) && isFarFrom(spots[i], players, gap)) {
                    const s = made[placed.length];
                    s.setPosition(spots[i].x, spots[i].y);
                    placed.push(s);
                }
            }
        }
    }

    /**
     * Makes the answer sprites move. Use it right after a "spawn answer
     * sprites" block. If the correct answer leaves the screen, the question
     * counts as answered wrong and a new one appears.
     * @param vx sideways speed, eg: 0
     * @param vy downward speed, eg: 20
     */
    //% blockId=quiz_move_answer_sprites block="move answer sprites vx %vx vy %vy"
    //% vx.shadow=spriteSpeedPicker vy.shadow=spriteSpeedPicker
    //% vx.defl=0 vy.defl=20
    //% group="Sprites" weight=74
    export function moveAnswerSprites(vx: number, vy: number): void {
        for (let i = 0; i < answerSprites.length; i++) {
            answerSprites[i].setVelocity(vx, vy);
        }
        answersMoving = true;
    }

    /**
     * Submits the answer that a sprite made by "spawn answer sprites" stands for.
     * Use it in an overlap handler. An answer that appeared on top of the
     * player is ignored until the player moves off it.
     * @param s the sprite that was hit
     */
    //% blockId=quiz_submit_sprite block="submit choice of sprite %s=variables_get(otherSprite)"
    //% group="Sprites" weight=70
    export function submitSpriteChoice(s: Sprite): void {
        if (s == undefined) {
            return;
        }
        const index = s.data["quizChoice"];
        if (index === undefined || s.data["quizBlocked"]) {
            return;
        }
        if (game.runtime() - answersMadeAt < 100) {
            s.data["quizBlocked"] = true;
            return;
        }
        submitChoice(index);
    }

    /**
     * Submits the player's answer for the current question by choice index.
     *
     * An out-of-range or non-integer index is ignored: it does not count as
     * incorrect and does not advance the question. Otherwise it fires
     * onCorrect or onIncorrect, clears any answer sprites, and generates the
     * next question. onNewQuestion fires after this returns.
     * @param index the chosen answer's zero-based index, eg: 0
     */
    //% blockId=quiz_submit_choice block="submit choice %index"
    //% index.defl=0
    //% group="Answer" weight=30
    export function submitChoice(index: number): void {
        if (submitting) {
            return;
        }
        if (isInvalidIndex(index, currentQuestion.choices.length)) {
            return;
        }
        finishQuestion(index === currentQuestion.correctIndex);
    }

    // Scores the current question, fires its events, and makes the next one.
    function finishQuestion(wasCorrect: boolean) {
        submitting = true;
        feedbackText = wasCorrect ? "Correct!" :
            currentQuestion.text.replace("?", answer());
        feedbackColor = wasCorrect ? 7 : 2;
        feedbackUntil = game.runtime() + FEEDBACK_MS;
        if (wasCorrect) {
            if (keepingScore) {
                info.changeScoreBy(1);
            }
            fireHandlers(correctHandlers);
        } else {
            if (keepingScore) {
                info.changeLifeBy(-1);
            }
            fireHandlers(incorrectHandlers);
        }

        destroyAnswerSprites();
        currentQuestion = generateNewQuestion();
        panelSelected = 0;
        submitting = false;
        queueNewQuestion();
    }

    /**
     * Submits the player's answer as a number or as text. The value is matched
     * against the current choices, so 56 and "56" are the same choice. A value
     * that is not a choice is ignored.
     * @param value the chosen answer, eg: 56
     */
    //% blockId=quiz_submit_answer block="submit answer %value"
    //% value.shadow=text
    //% value.defl="56"
    //% group="Answer" weight=29
    export function submitAnswer(value: any): void {
        if (submitting || value === undefined || value === null) {
            return;
        }
        const index = currentQuestion.choices.indexOf(value.toString());
        if (index < 0) {
            return;
        }
        submitChoice(index);
    }

    /**
     * Runs when the player submits the correct answer.
     */
    //% blockId=quiz_on_correct block="on correct answer"
    //% group="Events" weight=20 blockGap=8
    export function onCorrect(handler: () => void): void {
        correctHandlers.push(handler);
    }

    /**
     * Runs when the player submits an incorrect answer.
     */
    //% blockId=quiz_on_incorrect block="on incorrect answer"
    //% group="Events" weight=19 blockGap=8
    export function onIncorrect(handler: () => void): void {
        incorrectHandlers.push(handler);
    }

    /**
     * Runs whenever a new question is ready, including the first one after
     * the game starts. Use it to spawn answer sprites or set up the display.
     */
    //% blockId=quiz_on_new_question block="on new question"
    //% group="Events" weight=18 blockGap=8
    export function onNewQuestion(handler: () => void): void {
        newQuestionHandlers.push(handler);
    }
}
