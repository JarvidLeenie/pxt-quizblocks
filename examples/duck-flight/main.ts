// Flying game: fly into the cloud with the right answer.
quiz.onNewQuestion(function () {
    quiz.spawnAnswerColumn(sprites.skillmap.cloud, SpriteKind.Food, 175)
    quiz.moveAnswerSprites(0 - speed, 0)
})
quiz.onCorrect(function () {
    speed += 2
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    quiz.submitSpriteChoice(otherSprite)
})
info.onScore(15, function () {
    game.gameOver(true)
})
let duck: Sprite = null
let speed = 0
speed = 30
scene.setBackgroundColor(9)
quiz.setMathOperation(quiz.MathOperation.Multiplication)
quiz.setNumberRange(2, 9)
quiz.setNumberOfChoices(3)
quiz.keepScore(3)
quiz.showQuestion(2)
duck = sprites.create(sprites.duck.duck1, SpriteKind.Player)
duck.setPosition(20, 64)
duck.setStayInScreen(true)
controller.moveSprite(duck, 0, 100)
