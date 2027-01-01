// Chase game: eat the food with the right answer before time runs out.
quiz.onNewQuestion(function () {
    quiz.scatterAnswerSprites(sprites.food.smallApple, SpriteKind.Food)
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    quiz.submitSpriteChoice(otherSprite)
})
info.onCountdownEnd(function () {
    game.gameOver(true)
})
let monkey: Sprite = null
scene.setBackgroundColor(7)
quiz.setMathOperation(quiz.MathOperation.Subtraction)
quiz.setNumberRange(1, 15)
quiz.keepScore(3)
quiz.showQuestion(14)
monkey = sprites.create(sprites.builtin.forestMonkey0, SpriteKind.Player)
monkey.setStayInScreen(true)
controller.moveSprite(monkey, 100, 100)
info.startCountdown(60)
