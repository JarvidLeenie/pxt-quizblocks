// Tests for QuizBlocks. `pxt test` only compiles this file; the assertions
// run when it executes (see "Tests" in README.md).

function assert(cond: boolean, message: string): void {
    if (!cond) {
        throw "FAILED: " + message;
    }
}

let correctCount = 0;
let incorrectCount = 0;
quiz.onCorrect(function () { correctCount++; });
quiz.onIncorrect(function () { incorrectCount++; });

// Recomputes the answer from the question text, so a generator bug can't
// hide behind the extension's own arithmetic.
function checkQuestion(symbol: string, lo: number, hi: number): void {
    const text = quiz.question();
    const parts = text.split(" ");
    const a = parseFloat(parts[0]);
    const b = parseFloat(parts[2]);
    assert(parts[1] == symbol, "expected " + symbol + " in " + text);
    let expected = a * b;
    if (symbol == "+") expected = a + b;
    if (symbol == "-") expected = a - b;
    if (symbol == "÷") expected = a / b;
    assert(expected >= 0 && expected == Math.floor(expected), "whole, non-negative: " + text);
    assert(quiz.answer() == expected.toString(), "answer matches: " + text);
    assert(b >= lo && b <= hi, "second number in range: " + text);
    if (symbol == "÷") {
        assert(expected >= lo && expected <= hi, "quotient in range: " + text);
    } else {
        assert(a >= lo && a <= hi, "first number in range: " + text);
    }

    const n = quiz.numberOfChoices();
    let matches = 0;
    for (let i = 0; i < n; i++) {
        if (quiz.choice(i) == quiz.answer()) matches++;
        for (let j = i + 1; j < n; j++) {
            assert(quiz.choice(i) != quiz.choice(j), "no duplicate choices: " + text);
        }
    }
    assert(matches == 1, "one correct choice: " + text);
    assert(quiz.choice(quiz.correctChoice()) == quiz.answer(), "correct index: " + text);
}

function checkOperation(op: quiz.MathOperation, symbol: string): void {
    quiz.setMathOperation(op);
    for (let n = 2; n <= 6; n++) {
        quiz.setNumberOfChoices(n);
        assert(quiz.numberOfChoices() == n, "number of choices is " + n);
        quiz.setNumberRange(2, 9);
        for (let round = 0; round < 100; round++) {
            checkQuestion(symbol, 2, 9);
            quiz.submitChoice(round % n);
        }
        // Smallest possible range: still needs n distinct choices.
        quiz.setNumberRange(1, 1);
        checkQuestion(symbol, 1, 1);
    }
}

checkQuestion("×", 1, 12);
checkOperation(quiz.MathOperation.Addition, "+");
checkOperation(quiz.MathOperation.Subtraction, "-");
checkOperation(quiz.MathOperation.Multiplication, "×");
checkOperation(quiz.MathOperation.Division, "÷");

// Zero in the range must never cause division by zero.
quiz.setNumberRange(0, 3);
for (let i = 0; i < 100; i++) {
    checkQuestion("÷", 1, 3);
    quiz.submitChoice(0);
}

// Choice count is clamped.
quiz.setNumberOfChoices(1);
assert(quiz.numberOfChoices() == 2, "clamped up to 2");
quiz.setNumberOfChoices(10);
assert(quiz.numberOfChoices() == 6, "clamped down to 6");

// Invalid submissions change nothing; valid ones fire exactly one event.
correctCount = 0;
incorrectCount = 0;
const before = quiz.question();
quiz.submitChoice(-1);
quiz.submitChoice(99);
quiz.submitChoice(1.5);
quiz.submitAnswer("not a choice");
assert(quiz.question() == before && correctCount + incorrectCount == 0, "invalid input ignored");
quiz.submitChoice(quiz.correctChoice());
assert(correctCount == 1 && incorrectCount == 0, "correct fires once");
quiz.submitChoice((quiz.correctChoice() + 1) % quiz.numberOfChoices());
assert(correctCount == 1 && incorrectCount == 1, "incorrect fires once");
quiz.submitAnswer(quiz.answer());
assert(correctCount == 2, "submit answer accepts the answer text");

let seen = 0;
quiz.forEachChoice(function (index, text) {
    assert(index == seen && text == quiz.choice(index), "for each choice " + index);
    seen++;
});
assert(seen == quiz.numberOfChoices(), "for each choice visits all");

// Wrong answers stay close enough to the right one to be tempting.
quiz.setMathOperation(quiz.MathOperation.Addition);
quiz.setNumberRange(1, 12);
quiz.setNumberOfChoices(4);
for (let round = 0; round < 200; round++) {
    const right = parseFloat(quiz.answer());
    for (let i = 0; i < 4; i++) {
        assertClose(parseFloat(quiz.choice(i)), right);
    }
    quiz.submitChoice(0);
}
function assertClose(value: number, right: number): void {
    assert(Math.abs(value - right) <= 18, value + " is too far from " + right);
}
