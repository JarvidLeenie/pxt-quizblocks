// Shoot the enemy that carries the right answer.
quiz.onNewQuestion(function () {
    quiz.spawnAnswerSprites(img`
        . . . 5 . . . 5 . .
        . . . . 5 5 5 5 . .
        . . 5 5 5 5 5 5 5 .
        . 5 5 . 5 5 . 5 5 .
        5 5 5 5 5 5 5 5 5 5
        5 . 5 5 5 5 5 5 . 5
        5 . 5 . . . . 5 . 5
        `, SpriteKind.Enemy, 50)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    projectile = sprites.createProjectileFromSprite(img`
        . 7 .
        7 7 7
        . 7 .
        `, ship, 0, -120)
})
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    quiz.submitSpriteChoice(otherSprite)
})
let projectile: Sprite = null
let ship: Sprite = null
quiz.setMathOperation(quiz.MathOperation.Addition)
quiz.setNumberRange(1, 12)
quiz.keepScore(3)
quiz.showQuestion(2)
ship = sprites.create(img`
    . . . . 1 1 . . . .
    . . . 1 1 1 1 . . .
    . . . 1 1 1 1 . . .
    . 1 1 1 1 1 1 1 1 .
    1 1 1 1 1 1 1 1 1 1
    `, SpriteKind.Player)
ship.setPosition(80, 110)
ship.setStayInScreen(true)
controller.moveSprite(ship, 100, 0)
