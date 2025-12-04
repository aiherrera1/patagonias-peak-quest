# Implementation Plan

- [x] 1. Implement consumable item system
- [x] 1.1 Create consumeItem function that identifies water/food items in inventory
  - Map item names to consumable types ('Water Bottle', 'Fresh Water' → water)
  - Implement findConsumableInInventory helper function
  - Add keyboard event listeners for E (drink) and Q (eat) keys
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 1.2 Implement stat restoration with capping logic
  - Create restoreStat function that increases hydration/nutrition
  - Enforce maximum value of 100 for all stats
  - Remove consumed item from inventory array
  - Add confirmation messages to message log
  - _Requirements: 1.1, 1.2, 1.4, 1.5_

- [x] 1.3 Write property test for water consumption
  - **Property 1: Water consumption restores hydration and removes item**
  - **Validates: Requirements 1.1**

- [x] 1.4 Write property test for food consumption
  - **Property 2: Food consumption restores nutrition and removes item**
  - **Validates: Requirements 1.2**

- [x] 1.5 Write property test for invalid consumption
  - **Property 3: Invalid consumption preserves game state**
  - **Validates: Requirements 1.3**

- [x] 1.6 Write property test for stat capping
  - **Property 4: Stat caps are enforced**
  - **Validates: Requirements 1.4**

- [x] 2. Create instructions UI system
- [x] 2.1 Build HTML modal structure for instructions panel
  - Create instructions-panel div with modal styling
  - Add sections for movement controls, actions, survival mechanics, objectives
  - Style with nature theme colors from game-style-guide.md
  - Add close button and backdrop click handler
  - _Requirements: 2.1, 2.3_

- [x] 2.2 Implement show/hide instructions functions
  - Create showInstructions function that displays modal and sets isPaused flag
  - Create hideInstructions function that hides modal and resumes game
  - Add keyboard event listener for H key to toggle instructions
  - Implement auto-display on game start with 3-second timer
  - _Requirements: 2.1, 2.2, 2.4, 2.5_

- [x] 2.3 Add pause logic to game loop
  - Check isPaused flag in gameLoop before processing updates
  - Prevent player movement when isPaused is true
  - Prevent puma AI updates when paused
  - _Requirements: 2.2_

- [x] 2.4 Write property test for game pause
  - **Property 5: Instructions pause game state**
  - **Validates: Requirements 2.2**

- [x] 3. Implement infinite world generation system
- [x] 3.1 Create chunk data structures and coordinate conversion
  - Define Chunk object structure with x, y, tiles, entities
  - Create worldChunks Map for chunk storage
  - Implement worldToChunk coordinate conversion function
  - Implement getChunkKey helper for Map keys
  - Add camera object to gameState for viewport tracking
  - _Requirements: 3.1, 3.3_

- [x] 3.2 Implement seeded procedural chunk generation
  - Create seededRandom function for consistent generation
  - Implement generateChunk function with biome determination
  - Use chunk coordinates as seed for repeatability
  - Generate 20x20 tile arrays with terrain features
  - Ensure biome consistency with adjacent chunks
  - _Requirements: 3.1, 3.2, 3.5_

- [x] 3.3 Add chunk loading and cleanup logic
  - Implement getVisibleChunks to identify chunks in viewport
  - Generate missing chunks when player moves to new areas
  - Implement cleanupDistantChunks to remove chunks >3 away
  - Call cleanup every 10 player movements for performance
  - _Requirements: 3.1, 3.4_

- [x] 3.4 Update rendering to use chunk-based world coordinates
  - Modify renderMap to iterate through visible chunks
  - Convert world coordinates to screen coordinates
  - Update camera position to follow player
  - Keep player centered in viewport
  - _Requirements: 3.3_

- [x] 3.5 Convert existing map to chunk system
  - Migrate initial 30x20 worldMap to chunk format
  - Update player starting position to world coordinates
  - Remove hardcoded MAP_WIDTH and MAP_HEIGHT boundaries
  - Update movement bounds checking to allow infinite movement
  - _Requirements: 3.1_

- [x] 3.6 Write property test for chunk generation at boundaries
  - **Property 6: Chunk generation at boundaries**
  - **Validates: Requirements 3.1**

- [x] 3.7 Write property test for biome consistency
  - **Property 7: Biome consistency across chunks**
  - **Validates: Requirements 3.2**

- [x] 3.8 Write property test for viewport tracking
  - **Property 8: Viewport tracks player**
  - **Validates: Requirements 3.3**

- [x] 3.9 Write property test for chunk cleanup
  - **Property 9: Distant chunk cleanup**
  - **Validates: Requirements 3.4**

- [x] 3.10 Write property test for chunk regeneration
  - **Property 10: Chunk regeneration consistency**
  - **Validates: Requirements 3.5**

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement puma enemy system
- [x] 5.1 Create puma data structure and global enemies array
  - Define Puma object with id, x, y, health, damage, chunkKey
  - Create global enemies array to track active pumas
  - Set default puma stats: health=50, damage=15
  - _Requirements: 4.1, 4.3_

- [x] 5.2 Implement puma spawning in chunk generation
  - Add spawnPuma function with biome-based probability
  - 20% spawn chance in forest biomes
  - 30% spawn chance in mountain biomes
  - 0% spawn chance in coastal biomes
  - Add spawned pumas to chunk.entities array
  - _Requirements: 4.1_

- [x] 5.3 Create puma AI pathfinding logic
  - Implement getDistanceToPlayer using Manhattan distance
  - Create movePumaToward with greedy pathfinding
  - Implement updatePumaAI to move pumas within 10 tile range
  - Call updatePumaAI for each puma in game loop
  - Move pumas once per ~500ms (not every frame)
  - _Requirements: 4.2, 4.4_

- [x] 5.4 Add puma collision detection and damage
  - Check for puma-player collisions in game loop
  - Apply puma damage to player health when occupying same tile
  - Add damage message to message log
  - Trigger checkStats after damage
  - _Requirements: 4.3_

- [x] 5.5 Implement puma rendering
  - Add puma rendering to renderMap function
  - Display pumas with 'P' character
  - Use color #E67E22 for puma rendering
  - Only render pumas within visible viewport
  - _Requirements: 4.5_

- [x] 5.6 Write property test for puma spawning
  - **Property 11: Puma spawning in appropriate biomes**
  - **Validates: Requirements 4.1**

- [x] 5.7 Write property test for puma AI tracking
  - **Property 12: Puma AI tracking behavior**
  - **Validates: Requirements 4.2, 4.4**

- [x] 5.8 Write property test for puma collision damage
  - **Property 13: Puma collision damage**
  - **Validates: Requirements 4.3**

- [x] 5.9 Write property test for puma rendering
  - **Property 14: Puma rendering consistency**
  - **Validates: Requirements 4.5**

- [x] 6. Implement combat system
- [x] 6.1 Create attack function and adjacent enemy detection
  - Implement findAdjacentPuma to check 8 surrounding tiles
  - Create attackPuma function triggered by Space key
  - Add keyboard event listener for Space key
  - Display "No enemy in range" if no adjacent puma
  - _Requirements: 5.1_

- [x] 6.2 Implement damage calculation with weapon multiplier
  - Set base damage to 25
  - Check inventory for 'Knife' or 'Axe' items
  - Apply 1.5x multiplier if weapon present
  - Create damagePuma function to reduce puma health
  - _Requirements: 5.1, 5.4_

- [x] 6.3 Add attack fatigue cost and feedback
  - Increase player fatigue by 10 per attack
  - Add attack message to message log with damage dealt
  - Update display after attack
  - _Requirements: 5.3_

- [x] 6.4 Implement puma death and loot drops
  - Check puma health after damage
  - Remove puma from enemies array when health <= 0
  - Award points to player (e.g., +50 points)
  - Implement dropLoot with 50% probability
  - Add resource item to chunk at puma location
  - Display defeat message
  - _Requirements: 5.2, 5.5_

- [x] 6.5 Write property test for attack damage
  - **Property 15: Attack reduces puma health**
  - **Validates: Requirements 5.1**

- [x] 6.6 Write property test for puma death
  - **Property 16: Puma death and cleanup**
  - **Validates: Requirements 5.2**

- [x] 6.7 Write property test for attack fatigue
  - **Property 17: Attack fatigue cost**
  - **Validates: Requirements 5.3**

- [x] 6.8 Write property test for weapon multiplier
  - **Property 18: Weapon damage multiplier**
  - **Validates: Requirements 5.4**

- [x] 6.9 Write property test for loot drops
  - **Property 19: Loot drop probability**
  - **Validates: Requirements 5.5**

- [x] 7. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Polish and integration
- [x] 8.1 Update HTML to include instructions panel structure
  - Add modal HTML to index.html
  - Ensure proper z-index layering
  - _Requirements: 2.1, 2.3_

- [x] 8.2 Add CSS styling for new UI elements
  - Style instructions modal with nature theme
  - Add puma color styling
  - Ensure responsive layout
  - _Requirements: 2.1, 4.5_

- [x] 8.3 Test full gameplay loop
  - Verify all keyboard controls work
  - Test consumable usage in various scenarios
  - Explore world to verify infinite generation
  - Encounter and defeat pumas
  - Verify instructions display correctly
  - _Requirements: All_
