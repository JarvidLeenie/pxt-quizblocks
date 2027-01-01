// Battle game: every right answer hits the monster. Bigger monsters use
// bigger numbers.
quiz.onCorrect(function () {
    monsterHealth += -1
    monster.startEffect(effects.fire, 300)
    monster.sayText("HP " + monsterHealth)
    if (monsterHealth == 0) {
        level += 1
        if (level == 4) {
            game.gameOver(true)
        } else {
            nextMonster()
        }
    }
})
quiz.onIncorrect(function () {
    scene.cameraShake(4, 500)
})
function nextMonster () {
    monsterHealth = 2 + level
    quiz.setNumberRange(2, 3 + level * 3)
    monster.startEffect(effects.disintegrate, 500)
    monster.sayText("HP " + monsterHealth)
}
let level = 0
let monsterHealth = 0
let monster: Sprite = null
scene.setBackgroundColor(12)
monster = sprites.create(sprites.kaiju.kaijuMomLarge, SpriteKind.Enemy)
monster.setPosition(118, 78)
level = 1
quiz.setMathOperation(quiz.MathOperation.Division)
nextMonster()
quiz.keepScore(3)
quiz.showPanel(4, 24)
