// Falling game: catch the donut with the right answer.
quiz.onNewQuestion(function () {
    quiz.spawnAnswerSprites(sprites.food.smallDonut, SpriteKind.Food, 30)
    quiz.moveAnswerSprites(0, speed)
})
quiz.onCorrect(function () {
    speed += 1
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    quiz.submitSpriteChoice(otherSprite)
})
info.onScore(15, function () {
    game.gameOver(true)
})
let cat: Sprite = null
let speed = 0
speed = 15
scene.setBackgroundColor(8)
quiz.setMathOperation(quiz.MathOperation.Subtraction)
quiz.setNumberRange(1, 12)
quiz.keepScore(3)
quiz.showQuestion(2)
cat = sprites.create(sprites.builtin.cat0, SpriteKind.Player)
cat.setPosition(80, 108)
cat.setStayInScreen(true)
controller.moveSprite(cat, 120, 0)
