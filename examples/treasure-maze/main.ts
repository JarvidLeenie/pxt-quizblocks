// Maze game: walk to the treasure chest with the right answer and avoid the bat.
quiz.onNewQuestion(function () {
    quiz.scatterAnswerSprites(sprites.dungeon.chestClosed, SpriteKind.Food)
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    quiz.submitSpriteChoice(otherSprite)
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (sprite, otherSprite) {
    info.changeLifeBy(-1)
    otherSprite.setPosition(136, 88)
})
info.onScore(10, function () {
    game.gameOver(true)
})
let bat: Sprite = null
let hero: Sprite = null
tiles.setTilemap(tiles.createTilemap(hex`0a0008000202020202020202020202010101010101010102020102020102020102020201010101010101010202010201020201020102020101010101010101020201020201010202010202020202020202020202`, img`
    2 2 2 2 2 2 2 2 2 2
    2 . . . . . . . . 2
    2 . 2 2 . 2 2 . 2 2
    2 . . . . . . . . 2
    2 . 2 . 2 2 . 2 . 2
    2 . . . . . . . . 2
    2 . 2 2 . . 2 2 . 2
    2 2 2 2 2 2 2 2 2 2
    `, [img`
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    . . . . . . . . . . . . . . . .
    `, sprites.castle.tilePath5, sprites.castle.tileDarkGrass1], TileScale.Sixteen))
quiz.setMathOperation(quiz.MathOperation.Addition)
quiz.setNumberRange(1, 20)
quiz.setNumberOfChoices(3)
quiz.keepScore(3)
quiz.showQuestion(2)
hero = sprites.create(sprites.castle.princessFront0, SpriteKind.Player)
hero.setPosition(24, 88)
controller.moveSprite(hero, 80, 80)
bat = sprites.create(sprites.builtin.forestBat0, SpriteKind.Enemy)
bat.setPosition(136, 24)
bat.setVelocity(40, 30)
bat.setBounceOnWall(true)
