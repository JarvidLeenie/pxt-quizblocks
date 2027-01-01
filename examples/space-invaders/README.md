# QuizBlocks example: Space Invaders quiz

Left and Right move the ship, A fires. Shoot the enemy with the right answer.

## Build it in blocks

Add QuizBlocks from Extensions, then:

1. **on start**
   - `set math operation to addition`
   - `set numbers from 1 to 12`
   - `keep score with 3 lives`
   - `show question at y 2`
   - `set ship to sprite [picture] of kind Player`
   - `set ship position to x 80 y 110`
   - `set ship stay in screen ON`
   - `move ship with buttons vx 100 vy 0`
2. **on new question**: `spawn answer sprites with [picture] of kind Enemy at height 50`
3. **on A button pressed**: `set projectile to projectile [picture] from ship with vx 0 vy -120`
4. **on sprite of kind Projectile overlaps otherSprite of kind Enemy**
   - `destroy sprite`
   - `submit choice of sprite otherSprite`

Or paste `main.ts` into the JavaScript tab and switch to Blocks.
