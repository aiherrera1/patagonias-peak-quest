// Chunk system constants
const CHUNK_SIZE = 20; // 20x20 tiles per chunk

// Chunk storage - Map with key format "x,y"
const worldChunks = new Map();

// Enemy system - Global array to track active pumas
const enemies = [];

// Puma counter for unique IDs
let pumaIdCounter = 0;

// Game State
const gameState = {
    player: {
        name: '',
        x: 5,
        y: 5,
        health: 100,
        fatigue: 0,
        hydration: 100,
        nutrition: 100,
        warmth: 100,
        inventory: ['Water Bottle', 'MRE x2', 'Basic Tent', 'Sleeping Bag'],
        packWeight: 15
    },
    world: {
        day: 1,
        timeBlock: 'Morning',
        weather: 'Sunny',
        biome: 'Coastal',
        seed: Math.floor(Math.random() * 1000000) // World generation seed
    },
    camera: {
        x: 0, // Top-left world coordinate of viewport
        y: 0
    },
    score: {
        points: 0,
        distance: 0,
        natureIntegrity: 100
    },
    isPaused: false,
    movementCount: 0 // Track movements for chunk cleanup
};

// Tile types
const TILES = {
    GRASS: { char: '.', color: '#6B9B47', walkable: true, biome: 'Coastal' },
    WATER: { char: '~', color: '#4A90A4', walkable: false, biome: 'Coastal' },
    SAND: { char: ':', color: '#D4C4B0', walkable: true, biome: 'Coastal' },
    TREE: { char: 'T', color: '#2D5016', walkable: false, biome: 'Forest' },
    FOREST: { char: '^', color: '#4A7C2C', walkable: true, biome: 'Forest' },
    MOUNTAIN: { char: 'M', color: '#8B6F47', walkable: false, biome: 'Alpine' },
    ROCK: { char: '#', color: '#5C4033', walkable: true, biome: 'Alpine' },
    CAMP: { char: 'A', color: '#F39C12', walkable: true, biome: 'Coastal' },
    RESOURCE: { char: '*', color: '#8FBC5A', walkable: true, biome: 'Coastal' }
};

// Create a 30x20 tile map
const MAP_WIDTH = 30;
const MAP_HEIGHT = 20;
const TILE_SIZE = 24;

// Chunk coordinate conversion functions

/**
 * Convert world coordinates to chunk coordinates
 * @param {number} worldX - World X coordinate
 * @param {number} worldY - World Y coordinate
 * @returns {{chunkX: number, chunkY: number, localX: number, localY: number}}
 */
function worldToChunk(worldX, worldY) {
    const chunkX = Math.floor(worldX / CHUNK_SIZE);
    const chunkY = Math.floor(worldY / CHUNK_SIZE);
    const localX = worldX - (chunkX * CHUNK_SIZE);
    const localY = worldY - (chunkY * CHUNK_SIZE);

    return { chunkX, chunkY, localX, localY };
}

/**
 * Generate a unique key for chunk storage
 * @param {number} chunkX - Chunk X coordinate
 * @param {number} chunkY - Chunk Y coordinate
 * @returns {string} Key in format "x,y"
 */
function getChunkKey(chunkX, chunkY) {
    return `${chunkX},${chunkY}`;
}

/**
 * Create a new chunk object
 * @param {number} chunkX - Chunk X coordinate
 * @param {number} chunkY - Chunk Y coordinate
 * @returns {Object} Chunk object with x, y, tiles, entities
 */
function createChunk(chunkX, chunkY) {
    return {
        x: chunkX,
        y: chunkY,
        tiles: [], // Will be filled with 20x20 tile array
        entities: [] // Pumas, resources, etc.
    };
}

/**
 * Create a new puma enemy
 * @param {number} x - World X coordinate
 * @param {number} y - World Y coordinate
 * @param {string} chunkKey - Parent chunk reference
 * @returns {Object} Puma object with id, x, y, health, damage, chunkKey
 */
function createPuma(x, y, chunkKey) {
    return {
        id: `puma_${pumaIdCounter++}`,
        x: x,
        y: y,
        health: 50,
        damage: 15,
        chunkKey: chunkKey
    };
}

/**
 * Spawn a puma in a chunk based on biome probability
 * @param {number} chunkX - Chunk X coordinate
 * @param {number} chunkY - Chunk Y coordinate
 * @param {string} biome - Biome type
 * @param {number} worldSeed - World generation seed
 * @returns {Object|null} Puma object or null if no spawn
 */
function spawnPuma(chunkX, chunkY, biome, worldSeed) {
    // Determine spawn probability based on biome
    let spawnChance = 0;
    if (biome === 'Forest') {
        spawnChance = 0.20; // 20% chance in forest
    } else if (biome === 'Alpine') {
        spawnChance = 0.30; // 30% chance in mountains
    } else {
        spawnChance = 0; // 0% chance in coastal
    }

    // Use seeded random for consistent spawning
    const spawnSeed = worldSeed + chunkX * 50000 + chunkY * 60000 + 999;
    const spawnRoll = seededRandom(spawnSeed);

    if (spawnRoll < spawnChance) {
        // Determine spawn position within chunk
        const positionSeed = spawnSeed + 123;
        const localX = Math.floor(seededRandom(positionSeed) * CHUNK_SIZE);
        const localY = Math.floor(seededRandom(positionSeed + 456) * CHUNK_SIZE);

        // Convert to world coordinates
        const worldX = chunkX * CHUNK_SIZE + localX;
        const worldY = chunkY * CHUNK_SIZE + localY;

        const chunkKey = getChunkKey(chunkX, chunkY);
        const puma = createPuma(worldX, worldY, chunkKey);

        // Add to global enemies array
        enemies.push(puma);

        return puma;
    }

    return null;
}

/**
 * Calculate Manhattan distance between puma and player
 * @param {Object} puma - Puma object
 * @returns {number} Manhattan distance to player
 */
function getDistanceToPlayer(puma) {
    const dx = Math.abs(puma.x - gameState.player.x);
    const dy = Math.abs(puma.y - gameState.player.y);
    return dx + dy;
}

/**
 * Move puma one tile toward target position using greedy pathfinding
 * @param {Object} puma - Puma object
 * @param {number} targetX - Target X coordinate
 * @param {number} targetY - Target Y coordinate
 */
function movePumaToward(puma, targetX, targetY) {
    const dx = targetX - puma.x;
    const dy = targetY - puma.y;

    // Determine which direction reduces distance more
    let newX = puma.x;
    let newY = puma.y;

    if (Math.abs(dx) > Math.abs(dy)) {
        // Move horizontally
        newX = puma.x + (dx > 0 ? 1 : -1);
    } else if (Math.abs(dy) > 0) {
        // Move vertically
        newY = puma.y + (dy > 0 ? 1 : -1);
    }

    // Check if new position is walkable
    const tileType = getTileAt(newX, newY);
    const tile = TILES[tileType];

    if (tile && tile.walkable) {
        puma.x = newX;
        puma.y = newY;
    } else {
        // Try perpendicular direction if blocked
        if (newX !== puma.x) {
            // Tried horizontal, try vertical
            newX = puma.x;
            newY = puma.y + (dy > 0 ? 1 : (dy < 0 ? -1 : 0));
        } else {
            // Tried vertical, try horizontal
            newY = puma.y;
            newX = puma.x + (dx > 0 ? 1 : (dx < 0 ? -1 : 0));
        }

        const altTileType = getTileAt(newX, newY);
        const altTile = TILES[altTileType];

        if (altTile && altTile.walkable) {
            puma.x = newX;
            puma.y = newY;
        }
        // If still blocked, puma stays in place
    }
}

/**
 * Update AI for a single puma - move toward player if within range
 * @param {Object} puma - Puma object
 */
function updatePumaAI(puma) {
    const distance = getDistanceToPlayer(puma);

    // Only move if within 10 tiles of player
    if (distance <= 10) {
        movePumaToward(puma, gameState.player.x, gameState.player.y);
    }
}

// Track last puma update time for throttling
let lastPumaUpdate = 0;

/**
 * Seeded random number generator for consistent chunk generation
 * @param {number} seed - Seed value
 * @returns {number} Random number between 0 and 1
 */
function seededRandom(seed) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
}

/**
 * Determine biome type based on chunk coordinates
 * @param {number} chunkX - Chunk X coordinate
 * @param {number} chunkY - Chunk Y coordinate
 * @param {number} worldSeed - World generation seed
 * @returns {string} Biome type: 'Coastal', 'Forest', or 'Alpine'
 */
function determineBiome(chunkX, chunkY, worldSeed) {
    // Use chunk coordinates and world seed to determine biome
    const biomeHash = seededRandom(chunkX * 1000 + chunkY * 100 + worldSeed);

    // Create biome zones with some consistency
    // Coastal areas tend to be on the left (negative X)
    // Mountains on the right (positive X)
    // Forest in the middle

    if (chunkX < -2) {
        // Far left - mostly coastal
        return biomeHash > 0.3 ? 'Coastal' : 'Forest';
    } else if (chunkX > 2) {
        // Far right - mostly mountains
        return biomeHash > 0.3 ? 'Alpine' : 'Forest';
    } else {
        // Middle area - mixed
        if (biomeHash < 0.33) return 'Coastal';
        else if (biomeHash < 0.66) return 'Forest';
        else return 'Alpine';
    }
}

/**
 * Generate a chunk with procedural terrain
 * @param {number} chunkX - Chunk X coordinate
 * @param {number} chunkY - Chunk Y coordinate
 * @param {number} worldSeed - World generation seed
 * @returns {Object} Generated chunk with tiles and entities
 */
function generateChunk(chunkX, chunkY, worldSeed) {
    const chunk = createChunk(chunkX, chunkY);
    const biome = determineBiome(chunkX, chunkY, worldSeed);

    // Initialize tiles array
    chunk.tiles = [];

    // Generate 20x20 tile array
    for (let localY = 0; localY < CHUNK_SIZE; localY++) {
        chunk.tiles[localY] = [];
        for (let localX = 0; localX < CHUNK_SIZE; localX++) {
            // Create unique seed for this tile
            const tileSeed = worldSeed + chunkX * 10000 + chunkY * 1000 + localY * 100 + localX;
            const rand = seededRandom(tileSeed);

            let tileType;

            if (biome === 'Coastal') {
                // Coastal biome: water, sand, grass, resources
                if (rand < 0.15) {
                    tileType = 'WATER';
                } else if (rand < 0.30) {
                    tileType = 'SAND';
                } else if (rand < 0.35) {
                    tileType = 'RESOURCE';
                } else {
                    tileType = 'GRASS';
                }
            } else if (biome === 'Forest') {
                // Forest biome: trees, forest floor, resources
                if (rand < 0.25) {
                    tileType = 'TREE';
                } else if (rand < 0.30) {
                    tileType = 'RESOURCE';
                } else {
                    tileType = 'FOREST';
                }
            } else { // Alpine
                // Mountain biome: mountains, rocks
                if (rand < 0.40) {
                    tileType = 'MOUNTAIN';
                } else if (rand < 0.45) {
                    tileType = 'RESOURCE';
                } else {
                    tileType = 'ROCK';
                }
            }

            chunk.tiles[localY][localX] = tileType;
        }
    }

    // Spawn puma in this chunk based on biome
    const puma = spawnPuma(chunkX, chunkY, biome, worldSeed);
    if (puma) {
        chunk.entities.push(puma);
    }

    return chunk;
}

/**
 * Get or generate a chunk at the specified coordinates
 * @param {number} chunkX - Chunk X coordinate
 * @param {number} chunkY - Chunk Y coordinate
 * @returns {Object} The chunk at the specified coordinates
 */
function getOrCreateChunk(chunkX, chunkY) {
    const key = getChunkKey(chunkX, chunkY);

    if (!worldChunks.has(key)) {
        const chunk = generateChunk(chunkX, chunkY, gameState.world.seed);
        worldChunks.set(key, chunk);
    }

    return worldChunks.get(key);
}

/**
 * Get all visible chunks based on viewport
 * @param {number} playerX - Player world X coordinate
 * @param {number} playerY - Player world Y coordinate
 * @returns {Array} Array of chunk keys that should be visible
 */
function getVisibleChunks(playerX, playerY) {
    const playerChunk = worldToChunk(playerX, playerY);
    const visibleChunks = [];

    // Load chunks in a 3x3 grid around the player
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const chunkX = playerChunk.chunkX + dx;
            const chunkY = playerChunk.chunkY + dy;
            visibleChunks.push(getChunkKey(chunkX, chunkY));

            // Ensure chunk is generated
            getOrCreateChunk(chunkX, chunkY);
        }
    }

    return visibleChunks;
}

/**
 * Remove chunks that are far from the player
 * @param {number} playerX - Player world X coordinate
 * @param {number} playerY - Player world Y coordinate
 */
function cleanupDistantChunks(playerX, playerY) {
    const playerChunk = worldToChunk(playerX, playerY);
    const chunksToRemove = [];

    // Find chunks more than 3 chunks away (Manhattan distance)
    for (const [key, chunk] of worldChunks.entries()) {
        const dx = Math.abs(chunk.x - playerChunk.chunkX);
        const dy = Math.abs(chunk.y - playerChunk.chunkY);
        const distance = dx + dy;

        if (distance > 3) {
            chunksToRemove.push(key);
        }
    }

    // Remove distant chunks
    for (const key of chunksToRemove) {
        worldChunks.delete(key);
    }
}

/**
 * Get tile type at world coordinates
 * @param {number} worldX - World X coordinate
 * @param {number} worldY - World Y coordinate
 * @returns {string} Tile type or 'GRASS' if not found
 */
function getTileAt(worldX, worldY) {
    const { chunkX, chunkY, localX, localY } = worldToChunk(worldX, worldY);
    const chunk = getOrCreateChunk(chunkX, chunkY);

    if (chunk && chunk.tiles[localY] && chunk.tiles[localY][localX]) {
        return chunk.tiles[localY][localX];
    }

    return 'GRASS'; // Default fallback
}

/**
 * Set tile type at world coordinates
 * @param {number} worldX - World X coordinate
 * @param {number} worldY - World Y coordinate
 * @param {string} tileType - Tile type to set
 */
function setTileAt(worldX, worldY, tileType) {
    const { chunkX, chunkY, localX, localY } = worldToChunk(worldX, worldY);
    const chunk = getOrCreateChunk(chunkX, chunkY);

    if (chunk && chunk.tiles[localY] && chunk.tiles[localY][localX]) {
        chunk.tiles[localY][localX] = tileType;
    }
}

/**
 * Update camera position to follow player
 */
function updateCamera() {
    // Center camera on player
    const viewportTilesX = Math.floor(canvas.width / TILE_SIZE);
    const viewportTilesY = Math.floor(canvas.height / TILE_SIZE);

    gameState.camera.x = gameState.player.x - Math.floor(viewportTilesX / 2);
    gameState.camera.y = gameState.player.y - Math.floor(viewportTilesY / 2);
}

/**
 * Initialize the starting area with a camp
 */
function initializeStartingArea() {
    // Place camp at player starting position
    setTileAt(gameState.player.x, gameState.player.y, 'CAMP');
}

// Generate map
const worldMap = [];
for (let y = 0; y < MAP_HEIGHT; y++) {
    worldMap[y] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
        // Coastal area (left side)
        if (x < 10) {
            if (y < 3 || y > 16) {
                worldMap[y][x] = 'WATER';
            } else if (x < 3) {
                worldMap[y][x] = 'SAND';
            } else {
                worldMap[y][x] = Math.random() > 0.8 ? 'RESOURCE' : 'GRASS';
            }
        }
        // Forest area (middle)
        else if (x < 20) {
            if (Math.random() > 0.7) {
                worldMap[y][x] = 'TREE';
            } else {
                worldMap[y][x] = Math.random() > 0.9 ? 'RESOURCE' : 'FOREST';
            }
        }
        // Mountain area (right side)
        else {
            if (Math.random() > 0.6) {
                worldMap[y][x] = 'MOUNTAIN';
            } else {
                worldMap[y][x] = 'ROCK';
            }
        }
    }
}

// Place camp at start
worldMap[5][5] = 'CAMP';

// Canvas setup (only in browser environment)
let canvas, ctx;
if (typeof document !== 'undefined') {
    canvas = document.getElementById('game-canvas');
    if (canvas) {
        ctx = canvas.getContext('2d');
        canvas.width = MAP_WIDTH * TILE_SIZE;
        canvas.height = MAP_HEIGHT * TILE_SIZE;
    }

    // Initialize game
    const startBtn = document.getElementById('start-btn');
    if (startBtn) {
        startBtn.addEventListener('click', startGame);
    }
}

function startGame() {
    const nameInput = document.getElementById('player-name').value.trim();
    if (!nameInput) {
        alert('Please enter your name!');
        return;
    }

    gameState.player.name = nameInput;
    document.getElementById('start-screen').classList.remove('active');
    document.getElementById('game-screen').classList.add('active');
    document.getElementById('player-display').textContent = nameInput;

    // Initialize starting area with camp
    initializeStartingArea();

    updateDisplay();
    renderMap();
    addMessage(`Welcome, ${nameInput}! Use arrow keys, WASD, or vim keys (hjkl) to move.`, 'success');

    // Auto-display instructions for 3 seconds
    showInstructions();
    setTimeout(() => {
        hideInstructions();
    }, 3000);

    // Start game loop
    setInterval(gameLoop, 100);
}

// Instructions UI functions
function showInstructions() {
    const panel = document.getElementById('instructions-panel');
    panel.classList.add('active');
    gameState.isPaused = true;
}

function hideInstructions() {
    const panel = document.getElementById('instructions-panel');
    panel.classList.remove('active');
    gameState.isPaused = false;
}

// Event listeners (only in browser environment)
if (typeof document !== 'undefined') {
    // Close button handler
    const closeBtn = document.getElementById('close-instructions');
    if (closeBtn) {
        closeBtn.addEventListener('click', hideInstructions);
    }

    // Backdrop click handler
    const instructionsPanel = document.getElementById('instructions-panel');
    if (instructionsPanel) {
        instructionsPanel.addEventListener('click', (e) => {
            if (e.target.id === 'instructions-panel') {
                hideInstructions();
            }
        });
    }

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        if (document.getElementById('start-screen').classList.contains('active')) return;

        // Toggle instructions with Shift+H key (capital H only)
        if (e.key === 'H') {
            if (gameState.isPaused) {
                hideInstructions();
            } else {
                showInstructions();
            }
            e.preventDefault();
            return;
        }

        let moved = false;

        // Arrow keys
        if (e.key === 'ArrowUp') moved = movePlayer(0, -1);
        else if (e.key === 'ArrowDown') moved = movePlayer(0, 1);
        else if (e.key === 'ArrowLeft') moved = movePlayer(-1, 0);
        else if (e.key === 'ArrowRight') moved = movePlayer(1, 0);

        // WASD
        else if (e.key === 'w' || e.key === 'W') moved = movePlayer(0, -1);
        else if (e.key === 's' || e.key === 'S') moved = movePlayer(0, 1);
        else if (e.key === 'a' || e.key === 'A') moved = movePlayer(-1, 0);
        else if (e.key === 'd' || e.key === 'D') moved = movePlayer(1, 0);

        // Vim keys
        else if (e.key === 'h') moved = movePlayer(-1, 0);
        else if (e.key === 'k') moved = movePlayer(0, -1);
        else if (e.key === 'j') moved = movePlayer(0, 1);
        else if (e.key === 'l') moved = movePlayer(1, 0);

        // Actions
        else if (e.key === 'f' || e.key === 'F') forage();
        else if (e.key === 'r' || e.key === 'R') rest();
        else if (e.key === 'c' || e.key === 'C') camp();
        else if (e.key === 'i' || e.key === 'I') showInventory();

        // Consumables
        else if (e.key === 'e' || e.key === 'E') consumeItem('water');
        else if (e.key === 'q' || e.key === 'Q') consumeItem('food');

        // Drink from water source
        else if (e.key === 'x' || e.key === 'X') drinkWater();

        // Combat
        else if (e.key === ' ') {
            attackPuma();
            e.preventDefault();
        }

        if (moved) {
            e.preventDefault();
        }
    });

    // Action buttons
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = e.target.dataset.action;
            handleAction(action);
        });
    });
}

function handleAction(action) {
    switch (action) {
        case 'forage':
            forage();
            break;
        case 'rest':
            rest();
            break;
        case 'camp':
            camp();
            break;
        case 'inventory':
            showInventory();
            break;
    }
}

function movePlayer(dx, dy) {
    // Prevent movement when paused
    if (gameState.isPaused) {
        return false;
    }

    const newX = gameState.player.x + dx;
    const newY = gameState.player.y + dy;

    // No bounds checking - infinite world!
    // Just check if tile is walkable
    const tileType = getTileAt(newX, newY);
    const tile = TILES[tileType];

    if (!tile || !tile.walkable) {
        addMessage(`You cannot walk through ${tileType.toLowerCase()}.`, 'warning');
        return false;
    }

    // Move player
    gameState.player.x = newX;
    gameState.player.y = newY;

    // Movement costs
    gameState.player.fatigue += 2;
    gameState.player.hydration -= 1;
    gameState.player.nutrition -= 1;
    gameState.score.distance += 0.1;
    gameState.score.points += 1;

    // Increment movement counter
    gameState.movementCount++;

    // Cleanup distant chunks every 10 movements
    if (gameState.movementCount % 10 === 0) {
        cleanupDistantChunks(gameState.player.x, gameState.player.y);
    }

    // Update biome
    gameState.world.biome = tile.biome;

    // Check for special tiles
    if (tileType === 'RESOURCE') {
        addMessage('You found a resource spot! Press F to forage.', 'success');
    } else if (tileType === 'CAMP') {
        addMessage('You are at the camp. Press C to rest.', 'success');
    }

    // Check if near water
    if (isWaterAdjacent(gameState.player.x, gameState.player.y)) {
        addMessage('Water nearby! Press X to drink.', 'success');
    }

    renderMap();
    updateDisplay();
    checkStats();

    return true;
}

function forage() {
    const tileType = getTileAt(gameState.player.x, gameState.player.y);

    if (tileType !== 'RESOURCE') {
        addMessage('Nothing to forage here. Look for * tiles.', 'warning');
        return;
    }

    const resources = {
        'Coastal': ['Berries', 'Fresh Water', 'Shellfish'],
        'Forest': ['Mushrooms', 'Firewood', 'Herbs'],
        'Alpine': ['Ice', 'Rare Herbs']
    };

    const biomeResources = resources[gameState.world.biome] || resources['Coastal'];
    const resource = biomeResources[Math.floor(Math.random() * biomeResources.length)];

    gameState.player.inventory.push(resource);
    gameState.player.fatigue += 5;
    gameState.score.points += 10;

    // Remove resource from map - replace with appropriate ground tile
    const tile = TILES[tileType];
    const replacementTile = tile.biome === 'Forest' ? 'FOREST' : (tile.biome === 'Alpine' ? 'ROCK' : 'GRASS');
    setTileAt(gameState.player.x, gameState.player.y, replacementTile);

    addMessage(`You foraged: ${resource}`, 'success');
    advanceTime();
    renderMap();
    updateDisplay();
}

function rest() {
    if (gameState.world.timeBlock === 'Night') {
        addMessage('You are already resting for the night.', 'warning');
        return;
    }

    gameState.player.fatigue = Math.max(0, gameState.player.fatigue - 20);
    gameState.player.health = Math.min(100, gameState.player.health + 5);

    addMessage('You rest for a while. Fatigue reduced.', 'success');
    advanceTime();
    updateDisplay();
}

function camp() {
    if (gameState.world.timeBlock !== 'Evening' && gameState.world.timeBlock !== 'Night') {
        addMessage('You can only set up camp in the evening.', 'warning');
        return;
    }

    if (!gameState.player.inventory.includes('Basic Tent')) {
        addMessage('You need a tent to make camp!', 'danger');
        return;
    }

    // Camping restores stats
    gameState.player.fatigue = 0;
    gameState.player.health = Math.min(100, gameState.player.health + 10);
    gameState.player.warmth = 100;

    gameState.world.day += 1;
    gameState.world.timeBlock = 'Morning';
    gameState.score.points += 20;

    addMessage('You set up camp and sleep through the night. A new day begins!', 'success');
    updateDisplay();
    renderLocation();
}

function showInventory() {
    const items = gameState.player.inventory.join(', ');
    addMessage(`Inventory: ${items}`, 'success');
}

// Consumable item system
function findConsumableInInventory(itemType) {
    const waterItems = ['Water Bottle', 'Fresh Water'];
    const foodItems = ['MRE', 'Berries', 'Shellfish', 'Mushrooms'];

    const targetItems = itemType === 'water' ? waterItems : foodItems;

    for (let item of gameState.player.inventory) {
        // Handle items with quantities (e.g., "MRE x2")
        const itemName = item.split(' x')[0];
        if (targetItems.includes(itemName)) {
            return item;
        }
    }

    return null;
}

function restoreStat(statName, amount) {
    if (statName === 'hydration') {
        gameState.player.hydration = Math.min(100, gameState.player.hydration + amount);
    } else if (statName === 'nutrition') {
        gameState.player.nutrition = Math.min(100, gameState.player.nutrition + amount);
    }
}

function consumeItem(itemType) {
    const item = findConsumableInInventory(itemType);

    if (!item) {
        const itemTypeName = itemType === 'water' ? 'water' : 'food';
        addMessage(`You don't have any ${itemTypeName} to consume!`, 'warning');
        return;
    }

    // Determine restoration amount and stat
    let statName, restoreAmount, itemTypeName;
    if (itemType === 'water') {
        statName = 'hydration';
        restoreAmount = 20;
        itemTypeName = 'water';
    } else {
        statName = 'nutrition';
        restoreAmount = 20;
        itemTypeName = 'food';
    }

    // Restore the stat
    restoreStat(statName, restoreAmount);

    // Remove item from inventory
    const itemIndex = gameState.player.inventory.indexOf(item);
    if (itemIndex > -1) {
        const itemName = item.split(' x')[0];
        const match = item.match(/x(\d+)/);

        if (match) {
            // Item has quantity
            const quantity = parseInt(match[1]);
            if (quantity > 1) {
                // Decrease quantity
                gameState.player.inventory[itemIndex] = `${itemName} x${quantity - 1}`;
            } else {
                // Remove item completely
                gameState.player.inventory.splice(itemIndex, 1);
            }
        } else {
            // Single item, remove it
            gameState.player.inventory.splice(itemIndex, 1);
        }
    }

    // Add confirmation message
    addMessage(`You consumed ${item}. ${statName.charAt(0).toUpperCase() + statName.slice(1)} restored by ${restoreAmount}.`, 'success');

    // Update display
    updateDisplay();
}

function advanceTime() {
    const times = ['Morning', 'Afternoon', 'Evening', 'Night'];
    const currentIndex = times.indexOf(gameState.world.timeBlock);

    if (currentIndex < times.length - 1) {
        gameState.world.timeBlock = times[currentIndex + 1];
    }

    // Passive stat decay
    gameState.player.hydration = Math.max(0, gameState.player.hydration - 2);
    gameState.player.nutrition = Math.max(0, gameState.player.nutrition - 2);

    if (gameState.world.timeBlock === 'Night') {
        gameState.player.warmth = Math.max(0, gameState.player.warmth - 10);
    }
}

function checkStats() {
    if (gameState.player.health <= 0 || gameState.player.hydration <= 0 ||
        gameState.player.nutrition <= 0 || gameState.player.warmth <= 0) {
        gameOver();
    }

    // Warnings
    if (gameState.player.hydration < 30) {
        addMessage('⚠️ You are severely dehydrated!', 'danger');
    }
    if (gameState.player.nutrition < 30) {
        addMessage('⚠️ You are starving!', 'danger');
    }
    if (gameState.player.warmth < 30) {
        addMessage('⚠️ You are freezing!', 'danger');
    }
}

function gameOver() {
    addMessage('💀 GAME OVER - You did not survive the journey.', 'danger');
    setTimeout(() => {
        if (confirm('Game Over! Try again?')) {
            location.reload();
        }
    }, 1000);
}

function renderMap() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update camera to follow player
    updateCamera();

    // Load visible chunks
    getVisibleChunks(gameState.player.x, gameState.player.y);

    // Calculate viewport dimensions in tiles
    const viewportTilesX = Math.ceil(canvas.width / TILE_SIZE);
    const viewportTilesY = Math.ceil(canvas.height / TILE_SIZE);

    // Draw tiles from chunks
    for (let screenY = 0; screenY < viewportTilesY; screenY++) {
        for (let screenX = 0; screenX < viewportTilesX; screenX++) {
            // Convert screen coordinates to world coordinates
            const worldX = gameState.camera.x + screenX;
            const worldY = gameState.camera.y + screenY;

            // Get tile from chunk system
            const tileType = getTileAt(worldX, worldY);
            const tile = TILES[tileType];

            if (tile) {
                // Draw tile background
                ctx.fillStyle = tile.color;
                ctx.fillRect(screenX * TILE_SIZE, screenY * TILE_SIZE, TILE_SIZE, TILE_SIZE);

                // Draw tile character
                ctx.fillStyle = '#F5F5DC';
                ctx.font = 'bold 16px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(tile.char, screenX * TILE_SIZE + TILE_SIZE / 2, screenY * TILE_SIZE + TILE_SIZE / 2);
            }
        }
    }

    // Draw pumas (only those within visible viewport)
    for (const puma of enemies) {
        const pumaScreenX = puma.x - gameState.camera.x;
        const pumaScreenY = puma.y - gameState.camera.y;

        // Only render if within viewport
        if (pumaScreenX >= 0 && pumaScreenX < viewportTilesX &&
            pumaScreenY >= 0 && pumaScreenY < viewportTilesY) {
            ctx.fillStyle = '#E67E22';
            ctx.font = 'bold 20px monospace';
            ctx.fillText('P', pumaScreenX * TILE_SIZE + TILE_SIZE / 2, pumaScreenY * TILE_SIZE + TILE_SIZE / 2);
        }
    }

    // Draw player (convert world coordinates to screen coordinates)
    const playerScreenX = gameState.player.x - gameState.camera.x;
    const playerScreenY = gameState.player.y - gameState.camera.y;

    ctx.fillStyle = '#F39C12';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('@', playerScreenX * TILE_SIZE + TILE_SIZE / 2, playerScreenY * TILE_SIZE + TILE_SIZE / 2);

    // Draw grid
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= viewportTilesX; x++) {
        ctx.beginPath();
        ctx.moveTo(x * TILE_SIZE, 0);
        ctx.lineTo(x * TILE_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= viewportTilesY; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * TILE_SIZE);
        ctx.lineTo(canvas.width, y * TILE_SIZE);
        ctx.stroke();
    }
}

function gameLoop() {
    // Skip updates when paused
    if (gameState.isPaused) {
        return;
    }

    // Passive effects every few seconds
    if (Math.random() < 0.01) {
        gameState.player.hydration = Math.max(0, gameState.player.hydration - 0.5);
        gameState.player.nutrition = Math.max(0, gameState.player.nutrition - 0.3);
        updateDisplay();
    }

    // Update puma AI every ~500ms
    const currentTime = Date.now();
    if (currentTime - lastPumaUpdate >= 500) {
        for (const puma of enemies) {
            updatePumaAI(puma);
        }
        lastPumaUpdate = currentTime;

        // Check for puma-player collisions after AI update
        checkPumaCollisions();
    }
}

/**
 * Check for collisions between pumas and player, apply damage
 */
function checkPumaCollisions() {
    for (const puma of enemies) {
        if (puma.x === gameState.player.x && puma.y === gameState.player.y) {
            // Puma is on same tile as player - apply damage
            gameState.player.health -= puma.damage;
            addMessage(`A puma attacks you! You take ${puma.damage} damage.`, 'danger');
            updateDisplay();
            checkStats();
        }
    }
}

function updateDisplay() {
    // Update stats
    updateStat('health', gameState.player.health);
    updateStat('fatigue', gameState.player.fatigue);
    updateStat('hydration', gameState.player.hydration);
    updateStat('nutrition', gameState.player.nutrition);
    updateStat('warmth', gameState.player.warmth);

    // Update score panel
    document.getElementById('day-count').textContent = gameState.world.day;
    document.getElementById('time-block').textContent = gameState.world.timeBlock;
    document.getElementById('score').textContent = gameState.score.points;
    document.getElementById('distance').textContent = gameState.score.distance.toFixed(1);
    document.getElementById('biome').textContent = gameState.world.biome;
}

function updateStat(stat, value) {
    const bar = document.getElementById(`${stat}-bar`);
    const valueSpan = document.getElementById(`${stat}-value`);

    // For fatigue, invert the logic (higher is worse)
    let percentage = stat === 'fatigue' ? value : value;

    bar.style.width = `${percentage}%`;
    valueSpan.textContent = Math.round(value);

    // Color coding
    bar.classList.remove('low', 'critical');
    if (stat !== 'fatigue') {
        if (value < 30) bar.classList.add('critical');
        else if (value < 50) bar.classList.add('low');
    } else {
        if (value > 70) bar.classList.add('critical');
        else if (value > 50) bar.classList.add('low');
    }
}

function addMessage(text, type = '') {
    const log = document.getElementById('message-log');
    const msg = document.createElement('div');
    msg.className = `message ${type}`;
    msg.textContent = `[${gameState.world.timeBlock}] ${text}`;
    log.appendChild(msg);
    log.scrollTop = log.scrollHeight;
}

// Water Drinking System

/**
 * Check if there's a water tile adjacent to the player
 * @param {number} playerX - Player world X coordinate
 * @param {number} playerY - Player world Y coordinate
 * @returns {boolean} True if water is adjacent, false otherwise
 */
function isWaterAdjacent(playerX, playerY) {
    // Check all 8 surrounding tiles plus current tile
    const directions = [
        [0, 0],           // Current tile
        [-1, -1], [0, -1], [1, -1],  // Top row
        [-1, 0], [1, 0],    // Middle row (left and right)
        [-1, 1], [0, 1], [1, 1]     // Bottom row
    ];

    for (const [dx, dy] of directions) {
        const checkX = playerX + dx;
        const checkY = playerY + dy;
        const tileType = getTileAt(checkX, checkY);

        if (tileType === 'WATER') {
            return true;
        }
    }

    return false;
}

/**
 * Drink water from an adjacent water source
 */
function drinkWater() {
    // Prevent action when paused
    if (gameState.isPaused) {
        return;
    }

    if (!isWaterAdjacent(gameState.player.x, gameState.player.y)) {
        addMessage('No water nearby! You need to be next to a water tile (~).', 'warning');
        return;
    }

    // Restore hydration
    const restoreAmount = 30;
    gameState.player.hydration = Math.min(100, gameState.player.hydration + restoreAmount);

    // Small fatigue cost for the action
    gameState.player.fatigue += 2;

    addMessage(`You drink from the water source. Hydration restored by ${restoreAmount}.`, 'success');
    updateDisplay();
}

// Combat System

/**
 * Find a puma adjacent to the player (8 surrounding tiles)
 * @param {number} playerX - Player world X coordinate
 * @param {number} playerY - Player world Y coordinate
 * @returns {Object|null} Adjacent puma or null if none found
 */
function findAdjacentPuma(playerX, playerY) {
    // Check all 8 surrounding tiles
    const directions = [
        [-1, -1], [0, -1], [1, -1],  // Top row
        [-1, 0], [1, 0],    // Middle row (left and right)
        [-1, 1], [0, 1], [1, 1]     // Bottom row
    ];

    for (const [dx, dy] of directions) {
        const checkX = playerX + dx;
        const checkY = playerY + dy;

        // Check if any puma is at this position
        for (const puma of enemies) {
            if (puma.x === checkX && puma.y === checkY) {
                return puma;
            }
        }
    }

    return null;
}

/**
 * Calculate attack damage with weapon multiplier
 * @returns {number} Calculated damage amount
 */
function calculateDamage() {
    const baseDamage = 25;
    let damage = baseDamage;

    // Check for weapon in inventory
    const hasWeapon = gameState.player.inventory.some(item => {
        const itemName = item.split(' x')[0]; // Handle items with quantities
        return itemName === 'Knife' || itemName === 'Axe';
    });

    // Apply weapon multiplier
    if (hasWeapon) {
        damage = baseDamage * 1.5;
    }

    return damage;
}

/**
 * Reduce puma health by damage amount
 * @param {Object} puma - Puma object
 * @param {number} amount - Damage amount
 */
function damagePuma(puma, amount) {
    puma.health -= amount;
}

/**
 * Drop loot at a location with 50% probability
 * @param {number} x - World X coordinate
 * @param {number} y - World Y coordinate
 */
function dropLoot(x, y) {
    // 50% chance to drop loot
    if (Math.random() < 0.5) {
        // Place a resource item at the location
        setTileAt(x, y, 'RESOURCE');
        addMessage('The puma dropped a resource!', 'success');
    }
}

/**
 * Handle puma death - remove from enemies array, award points, drop loot
 * @param {Object} puma - Puma object
 */
function handlePumaDeath(puma) {
    // Remove puma from enemies array
    const index = enemies.indexOf(puma);
    if (index > -1) {
        enemies.splice(index, 1);
    }

    // Award points to player
    gameState.score.points += 50;

    // Drop loot at puma location
    dropLoot(puma.x, puma.y);

    // Display defeat message
    addMessage('You defeated the puma! +50 points', 'success');

    // Re-render map to remove puma
    renderMap();
}

/**
 * Attack an adjacent puma
 */
function attackPuma() {
    const adjacentPuma = findAdjacentPuma(gameState.player.x, gameState.player.y);

    if (!adjacentPuma) {
        addMessage('No enemy in range!', 'warning');
        return;
    }

    // Calculate damage
    const damage = calculateDamage();

    // Apply damage to puma
    damagePuma(adjacentPuma, damage);

    // Increase player fatigue
    gameState.player.fatigue += 10;

    // Check if puma is dead
    if (adjacentPuma.health <= 0) {
        handlePumaDeath(adjacentPuma);
    } else {
        // Add attack message with damage dealt
        addMessage(`You attack the puma for ${damage} damage! (Puma health: ${adjacentPuma.health})`, 'success');
    }

    // Update display
    updateDisplay();
}

// Export functions for testing
export {
    findConsumableInInventory,
    restoreStat,
    consumeItem,
    gameState,
    worldToChunk,
    getChunkKey,
    createChunk,
    createPuma,
    spawnPuma,
    getDistanceToPlayer,
    movePumaToward,
    updatePumaAI,
    checkPumaCollisions,
    worldChunks,
    enemies,
    CHUNK_SIZE,
    seededRandom,
    determineBiome,
    generateChunk,
    getOrCreateChunk,
    getVisibleChunks,
    cleanupDistantChunks,
    getTileAt,
    setTileAt,
    updateCamera,
    initializeStartingArea,
    isWaterAdjacent,
    drinkWater,
    findAdjacentPuma,
    attackPuma,
    calculateDamage,
    damagePuma,
    dropLoot,
    handlePumaDeath
};
