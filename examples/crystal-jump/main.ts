// Platform game: jump onto the right answer.
quiz.onNewQuestion(function () {
    quiz.spawnAnswerSprites(sprites.dungeon.collectibleRedCrystal, SpriteKind.Food, 64)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (hero.isHittingTile(CollisionDirection.Bottom)) {
        hero.vy = -190
    }
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    quiz.submitSpriteChoice(otherSprite)
})
info.onScore(10, function () {
    game.gameOver(true)
})
let hero: Sprite = null
scene.setBackgroundColor(9)
tiles.setTilemap(tiles.createTilemap(hex`14000f00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001010100000001010100000000010101000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000101010101010101010101010101010101010101`, img`
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . 2 2 2 . . . 2 2 2 . . . . 2 2 2 . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . . . . . .
    2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
    `, [img`
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    . . . . . . . .
    `, img`
    7 7 7 7 7 7 7 7
    7 7 7 7 7 7 7 7
    6 7 6 7 6 7 6 7
    e 6 e 6 e 6 e 6
    e e e e e e e e
    e e e 4 e e e e
    e e e e e e 4 e
    e e e e e e e e
    `], TileScale.Eight))
quiz.setMathOperation(quiz.MathOperation.Division)
quiz.setNumberRange(2, 10)
quiz.setNumberOfChoices(3)
quiz.keepScore(3)
quiz.showQuestion(2)
hero = sprites.create(sprites.castle.heroWalkFront1, SpriteKind.Player)
hero.setPosition(52, 104)
hero.ay = 400
hero.setStayInScreen(true)
controller.moveSprite(hero, 80, 0)
