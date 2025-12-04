# Design Document: Survival Mechanics Expansion

## Overview

This design document details the implementation of core survival mechanics, an endless procedurally-generated world system, hostile wildlife AI, and player instructions for Patagonia's Peak Quest. The design focuses on maintaining the existing ASCII-based rendering while adding depth through resource management, dynamic world generation, and combat encounters.

## Architecture

### High-Level Components

1. **Consumable System** - Manages item usage and stat restoration
2. **Instructions UI** - Modal overlay for displaying game help
3. **Infinite World Generator** - Chunk-based procedural terrain generation
4. **Enemy AI System** - Puma spawning, pathfinding, and combat
5. **Combat System** - Player attack mechanics and damage calculation

### Component Interactions

```
Player Input → Consumable System → Game State Update → UI Refresh
Player Input → Instructions UI → Pause/Resume Game Loop
Player Movement → World Generator → Chunk Management → Viewport Update
Game Loop → Enemy AI → Pathfinding → Collision Detection → Combat System
```

## Components and Interfaces

### 1. Consumable System

**Purpose:** Handle consumption of water and food items to restore player stats.

**Key Functions:**

```javascript
function consumeItem(itemType) {
    // itemType: 'water' or 'food'
    // Returns: boolean (success/failure)
}

function findConsumableInInventory(itemType) {
    // Returns: item name or null
}

function restoreStat(statName, amount) {
    // Increases stat, capped at 100
}
```

**Item Mapping:**
- Water items: 'Water Bottle', 'Fresh Water' → restore hydration
- Food items: 'MRE', 'Berries', 'Shellfish', 'Mushrooms' → restore nutrition

**Keyboard Controls:**
- `E` key: Drink water
- `Q` key: Eat food

### 2. Instructions UI

**Purpose:** Display comprehensive game instructions in an overlay panel.

**HTML Structure:**
```html
<div id="instructions-panel" class="modal">
    <div class="modal-content">
        <h2>How to Play</h2>
        <section>Movement Controls</section>
        <section>Actions</section>
        <section>Survival Mechanics</section>
        <section>Objectives</section>
    </div>
</div>
```

**Key Functions:**

```javascript
function showInstructions() {
    // Display modal, pause game
}

function hideInstructions() {
    // Hide modal, resume game
}
```

**Keyboard Control:**
- `H` key: Toggle instructions panel

### 3. Infinite World Generator

**Purpose:** Generate endless terrain using chunk-based procedural generation.

**Data Structures:**

```javascript
const worldChunks = new Map(); // Key: "x,y", Value: Chunk object

const Chunk = {
    x: number,        // Chunk grid position
    y: number,
    tiles: [][]       // 2D array of tile types
    entities: []      // Pumas, resources in this chunk
};

const CHUNK_SIZE = 20; // 20x20 tiles per chunk
```

**Key Functions:**

```javascript
function generateChunk(chunkX, chunkY, seed) {
    // Returns: Chunk object with procedural terrain
}

function getChunkKey(chunkX, chunkY) {
    // Returns: "x,y" string key
}

function worldToChunk(worldX, worldY) {
    // Converts world coordinates to chunk coordinates
}

function getVisibleChunks(playerX, playerY) {
    // Returns: Array of chunk keys within viewport
}

function cleanupDistantChunks(playerX, playerY) {
    // Removes chunks >3 chunks away from player
}
```

**Procedural Generation Algorithm:**
- Use seeded random number generator (based on chunk coordinates)
- Biome determination: Use Perlin noise or simple hash function
- Terrain features: Probability-based placement of trees, water, mountains
- Consistency: Same seed for same chunk coordinates ensures repeatability

**Viewport System:**
- Camera follows player (player stays centered when possible)
- Render only visible chunks (viewport = ~3x3 chunks)
- Translate world coordinates to screen coordinates

### 4. Enemy AI System

**Purpose:** Spawn, move, and manage hostile puma entities.

**Data Structure:**

```javascript
const Puma = {
    id: string,           // Unique identifier
    x: number,            // World position
    y: number,
    health: number,       // Default: 50
    damage: number,       // Default: 15
    chunkKey: string      // Parent chunk reference
};

const enemies = []; // Global array of active pumas
```

**Key Functions:**

```javascript
function spawnPuma(chunkX, chunkY) {
    // Probability: 20% in forest, 30% in mountains
    // Returns: Puma object or null
}

function updatePumaAI(puma) {
    // Calculate path toward player
    // Move one tile closer
}

function getDistanceToPlayer(puma) {
    // Returns: Manhattan distance
}

function movePumaToward(puma, targetX, targetY) {
    // Simple pathfinding: move in direction that reduces distance
}
```

**AI Behavior:**
- Detection range: 10 tiles
- Movement: Once per game loop iteration (every ~500ms)
- Pathfinding: Greedy approach toward player (no obstacle avoidance initially)
- Attack: Automatic when occupying same tile as player

### 5. Combat System

**Purpose:** Handle player attacks and puma damage/death.

**Key Functions:**

```javascript
function attackPuma() {
    // Find adjacent puma
    // Apply damage
    // Check for puma death
}

function findAdjacentPuma(playerX, playerY) {
    // Returns: Puma object or null
}

function damagePuma(puma, amount) {
    // Reduce health, handle death
}

function dropLoot(x, y) {
    // 50% chance to drop resource
}
```

**Combat Mechanics:**
- Base damage: 25
- Weapon multiplier: 1.5x if player has 'Knife' or 'Axe' in inventory
- Fatigue cost: +10 per attack
- Attack range: Adjacent tiles only (8 directions)

**Keyboard Control:**
- `Space` key: Attack adjacent puma

## Data Models

### Extended Game State

```javascript
const gameState = {
    player: {
        name: string,
        x: number,              // World coordinates (not chunk-relative)
        y: number,
        health: number,
        fatigue: number,
        hydration: number,
        nutrition: number,
        warmth: number,
        inventory: string[],
        packWeight: number
    },
    world: {
        day: number,
        timeBlock: string,
        weather: string,
        biome: string,
        seed: number            // NEW: World generation seed
    },
    camera: {                   // NEW: Viewport tracking
        x: number,              // Top-left world coordinate
        y: number
    },
    score: {
        points: number,
        distance: number,
        natureIntegrity: number,
        pumasDefeated: number   // NEW: Combat tracking
    },
    isPaused: boolean           // NEW: For instructions panel
};
```

### Chunk Storage

```javascript
// Map structure for efficient chunk lookup
const worldChunks = new Map();
// Key format: "chunkX,chunkY"
// Value: Chunk object

// Example:
worldChunks.set("0,0", {
    x: 0,
    y: 0,
    tiles: [[...], [...], ...],
    entities: [puma1, puma2]
});
```

## 

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Consumable System Properties

Property 1: Water consumption restores hydration and removes item
*For any* game state where the player inventory contains a water item, consuming water should increase the hydration stat by a fixed amount and remove exactly one water item from inventory.
**Validates: Requirements 1.1**

Property 2: Food consumption restores nutrition and removes item
*For any* game state where the player inventory contains a food item, consuming food should increase the nutrition stat by a fixed amount and remove exactly one food item from inventory.
**Validates: Requirements 1.2**

Property 3: Invalid consumption preserves game state
*For any* game state where the player inventory lacks the requested consumable type, attempting to consume that item should leave all game state values unchanged.
**Validates: Requirements 1.3**

Property 4: Stat caps are enforced
*For any* game state where a stat is above 90, consuming an item that restores that stat should result in the stat being capped at exactly 100, never exceeding it.
**Validates: Requirements 1.4**

### Instructions UI Properties

Property 5: Instructions pause game state
*For any* game state, when the instructions panel is displayed, the isPaused flag should be true and player movement functions should return false.
**Validates: Requirements 2.2**

### Infinite World Properties

Property 6: Chunk generation at boundaries
*For any* player position near a chunk boundary, moving toward unexplored territory should result in new chunks being added to the worldChunks map.
**Validates: Requirements 3.1**

Property 7: Biome consistency across chunks
*For any* generated chunk, at least 60% of adjacent chunks should share the same primary biome type to maintain terrain coherence.
**Validates: Requirements 3.2**

Property 8: Viewport tracks player
*For any* player movement, the camera viewport should adjust such that the player remains within the center third of the visible canvas area.
**Validates: Requirements 3.3**

Property 9: Distant chunk cleanup
*For any* player position, all chunks in the worldChunks map should be within 3 chunks Manhattan distance from the player's current chunk.
**Validates: Requirements 3.4**

Property 10: Chunk regeneration consistency
*For any* chunk coordinates and world seed, generating a chunk, removing it from memory, then regenerating it should produce identical tile arrays.
**Validates: Requirements 3.5**

### Enemy AI Properties

Property 11: Puma spawning in appropriate biomes
*For any* set of 100 generated chunks in forest or mountain biomes, at least 10% should contain spawned pumas, and no pumas should spawn in coastal biomes.
**Validates: Requirements 4.1**

Property 12: Puma AI tracking behavior
*For any* puma within 10 tiles of the player, after an AI update cycle, the Manhattan distance between the puma and player should be less than or equal to the distance before the update.
**Validates: Requirements 4.2, 4.4**

Property 13: Puma collision damage
*For any* game state where a puma occupies the same coordinates as the player, the player's health should be reduced by the puma's damage value.
**Validates: Requirements 4.3**

Property 14: Puma rendering consistency
*For any* puma entity, the rendered output should contain the character 'P' and the color code '#E67E22' at the puma's coordinates.
**Validates: Requirements 4.5**

### Combat System Properties

Property 15: Attack reduces puma health
*For any* game state where a puma is adjacent to the player, executing an attack should reduce the puma's health by the calculated damage amount.
**Validates: Requirements 5.1**

Property 16: Puma death and cleanup
*For any* puma with health at or below zero, the puma should be removed from the enemies array and the player's score should increase.
**Validates: Requirements 5.2**

Property 17: Attack fatigue cost
*For any* attack action, the player's fatigue stat should increase by a fixed amount representing physical exertion.
**Validates: Requirements 5.3**

Property 18: Weapon damage multiplier
*For any* game state where the player has a weapon item in inventory, the calculated attack damage should be greater than the base damage by the weapon multiplier factor.
**Validates: Requirements 5.4**

Property 19: Loot drop probability
*For any* set of 100 defeated pumas, at least 30 should result in a resource item being placed at the defeat location, demonstrating the probability-based loot system.
**Validates: Requirements 5.5**

## Error Handling

### Consumable System Errors
- **Missing Item**: Display warning message, do not modify game state
- **Invalid Item Type**: Log error, ignore consumption attempt
- **Stat Overflow**: Silently cap at maximum value (100)

### World Generation Errors
- **Chunk Generation Failure**: Retry with modified seed, fallback to default grass terrain
- **Memory Overflow**: Aggressively cleanup distant chunks, reduce cleanup threshold if needed
- **Invalid Coordinates**: Clamp to valid world bounds, log warning

### Enemy AI Errors
- **Pathfinding Stuck**: If puma cannot move closer for 5 turns, teleport to random nearby valid tile
- **Invalid Spawn Location**: Skip spawn attempt, do not crash
- **Collision Detection Failure**: Log error, skip damage calculation for that frame

### Combat Errors
- **No Adjacent Enemy**: Display "No enemy in range" message
- **Invalid Damage Calculation**: Use base damage value, log error
- **Loot Drop Failure**: Skip loot, do not prevent puma removal

## Testing Strategy

### Unit Testing Approach

We will use **Mocha** as the testing framework with **Chai** for assertions. Unit tests will cover:

- **Consumable System**: Test individual item consumption with specific inventory states
- **Chunk Generation**: Test single chunk generation with known seeds
- **Puma AI**: Test pathfinding logic with fixed player/puma positions
- **Combat**: Test damage calculations with various weapon states

Example unit tests:
- Consuming water with 50 hydration should result in 70 hydration (assuming +20 restore)
- Generating chunk (0,0) with seed 12345 should produce consistent terrain
- Puma at (5,5) with player at (5,8) should move to (5,6)

### Property-Based Testing Approach

We will use **fast-check** (JavaScript property-based testing library) for verifying universal properties. Each property-based test will run a minimum of 100 iterations with randomized inputs.

**Test Configuration:**
```javascript
fc.assert(
    fc.property(/* generators */, (/* inputs */) => {
        // Property assertion
    }),
    { numRuns: 100 }
);
```

**Property Test Coverage:**
- All 19 correctness properties will be implemented as property-based tests
- Each test will be tagged with: `**Feature: survival-mechanics-expansion, Property X: [property text]**`
- Generators will create random game states, chunk coordinates, puma positions, and inventory configurations

**Generator Examples:**
- `gameStateGenerator()`: Creates random valid game states
- `inventoryGenerator()`: Creates random item arrays
- `chunkCoordinateGenerator()`: Creates valid chunk x,y pairs
- `pumaGenerator()`: Creates puma entities with random positions and health

### Integration Testing

- Test full consumption flow: key press → item removal → stat update → UI refresh
- Test world exploration: player movement → chunk generation → viewport update → rendering
- Test combat encounter: puma spawn → AI movement → collision → damage → death → loot

### Testing Execution Order

1. Implement core functionality first
2. Write property-based tests immediately after each feature
3. Run tests to catch bugs early
4. Write unit tests for specific edge cases discovered during property testing
5. Integration tests after all systems are connected

## Implementation Notes

### Performance Considerations

- **Chunk Cleanup**: Run every 10 player movements, not every frame
- **Puma AI**: Limit to 20 active pumas maximum, despawn distant ones
- **Rendering**: Only render entities within viewport bounds
- **Map Storage**: Use Map() for O(1) chunk lookup by coordinate key

### Seeded Random Generation

Use a simple seeded RNG for consistent chunk generation:

```javascript
function seededRandom(seed) {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
}
```

### Biome Transition Logic

Biomes should blend gradually:
- Use chunk coordinates to determine base biome
- Add noise/variation within chunks
- Ensure adjacent chunks have compatible biomes (forest → mountain, not forest → water)

### Puma Pathfinding

Simple greedy algorithm:
1. Calculate dx = playerX - pumaX
2. Calculate dy = playerY - pumaY
3. Move in direction of larger absolute difference
4. If blocked, try perpendicular direction
5. If still blocked, stay in place

This provides believable behavior without expensive A* pathfinding.
