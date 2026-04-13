const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMessage = document.getElementById('overlayMessage');
const actionBtn = document.getElementById('actionBtn');

const GRID_SIZE = 20;
const TILE_COUNT = canvas.width / GRID_SIZE;

let snake = [];
let dx = 0;
let dy = 0;
let food = { x: 10, y: 10 };
let hurdles = [];
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameLoopInterval;
let hurdleInterval;
let isGameOver = true;
let hurdlesSpawning = []; // To track hurdles that are about to become solid (warning phase)

const THEME = {
    bg: '#e2e8f0', // Canvas background matching CSS inner box
    snakeHead: '#0ea5e9',
    snakeBody: '#38bdf8',
    food: '#f43f5e',
    hurdle: '#f59e0b',
    hurdleWarning: 'rgba(245, 158, 11, 0.5)'
};

highScoreEl.innerText = highScore;

// Initial Draw
drawApp();

actionBtn.addEventListener('click', startGame);

function resetGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    dx = 1;
    dy = 0;
    score = 0;
    scoreEl.innerText = score;
    hurdles = [];
    hurdlesSpawning = [];
    
    // Spawn initial food
    spawnFood();
}

function startGame() {
    isGameOver = false;
    overlay.classList.add('hidden');
    resetGame();
    
    if (gameLoopInterval) clearInterval(gameLoopInterval);
    if (hurdleInterval) clearInterval(hurdleInterval);
    
    gameLoopInterval = setInterval(gameLoop, 100);
    // Try spawning hurdles every 3 seconds
    hurdleInterval = setInterval(spawnHurdle, 3000);
}

function gameOver() {
    isGameOver = true;
    clearInterval(gameLoopInterval);
    clearInterval(hurdleInterval);
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreEl.innerText = highScore;
    }
    
    overlayTitle.innerText = "Game Over!";
    overlayMessage.innerText = `Final Score: ${score}`;
    actionBtn.innerText = "Play Again";
    overlay.classList.remove('hidden');
}

function gameLoop() {
    update();
    drawApp();
}

function update() {
    if (isGameOver) return;
    
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    
    // Wall Collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        return gameOver();
    }
    
    // Self Collision
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return gameOver();
        }
    }
    
    // Hurdle Collision (only solid hurdles)
    for (let i = 0; i < hurdles.length; i++) {
        if (head.x === hurdles[i].x && head.y === hurdles[i].y) {
            return gameOver();
        }
    }
    
    // Move Snake
    snake.unshift(head);
    
    // Eat Food
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreEl.innerText = score;
        spawnFood();
        // Optional: speed up slightly as score gets very high? (kept consistent for classic feel)
    } else {
        snake.pop(); // Remove tail
    }
    
    // Update spawning hurdles timer
    for (let i = hurdlesSpawning.length - 1; i >= 0; i--) {
        hurdlesSpawning[i].timer--;
        if (hurdlesSpawning[i].timer <= 0) {
            let h = hurdlesSpawning.splice(i, 1)[0];
            // Only add hurdle if food isn't exactly there, otherwise it overlays food
            if (h.x !== food.x || h.y !== food.y) {
               hurdles.push({x: h.x, y: h.y});
            }
        }
    }
}

function drawApp() {
    // Clear canvas
    ctx.fillStyle = THEME.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Checkerboard subtle pattern
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    for (let y = 0; y < TILE_COUNT; y++) {
        for (let x = 0; x < TILE_COUNT; x++) {
            if ((x + y) % 2 === 0) {
                ctx.fillRect(x * GRID_SIZE, y * GRID_SIZE, GRID_SIZE, GRID_SIZE);
            }
        }
    }

    // Draw solid hurdles
    ctx.fillStyle = THEME.hurdle;
    for (let h of hurdles) {
        ctx.beginPath();
        // Spiky trap look
        ctx.moveTo(h.x * GRID_SIZE + GRID_SIZE/2, h.y * GRID_SIZE);
        ctx.lineTo(h.x * GRID_SIZE + GRID_SIZE, h.y * GRID_SIZE + GRID_SIZE);
        ctx.lineTo(h.x * GRID_SIZE, h.y * GRID_SIZE + GRID_SIZE);
        ctx.fill();
        ctx.closePath();
    }
    
    // Draw spawning hurdles (blinking warning)
    for (let h of hurdlesSpawning) {
        if (Math.floor(Date.now() / 150) % 2 === 0) {
            ctx.fillStyle = THEME.hurdleWarning;
            ctx.beginPath();
            ctx.moveTo(h.x * GRID_SIZE + GRID_SIZE/2, h.y * GRID_SIZE);
            ctx.lineTo(h.x * GRID_SIZE + GRID_SIZE, h.y * GRID_SIZE + GRID_SIZE);
            ctx.lineTo(h.x * GRID_SIZE, h.y * GRID_SIZE + GRID_SIZE);
            ctx.fill();
            ctx.closePath();
        }
    }

    // Draw snake
    for (let i = 0; i < snake.length; i++) {
        ctx.fillStyle = i === 0 ? THEME.snakeHead : THEME.snakeBody;
        
        ctx.beginPath();
        if (i === 0) {
            ctx.roundRect(snake[i].x * GRID_SIZE, snake[i].y * GRID_SIZE, GRID_SIZE, GRID_SIZE, 6);
        } else {
            ctx.roundRect(snake[i].x * GRID_SIZE + 1, snake[i].y * GRID_SIZE + 1, GRID_SIZE - 2, GRID_SIZE - 2, 4);
        }
        ctx.fill();
    }

    // Draw Food (Apple)
    ctx.fillStyle = THEME.food;
    ctx.beginPath();
    // Pulse effect
    const pulse = Math.sin(Date.now() / 200) * 2 + 10; 
    ctx.arc(food.x * GRID_SIZE + GRID_SIZE / 2, food.y * GRID_SIZE + GRID_SIZE / 2, pulse * 0.7, 0, Math.PI * 2);
    ctx.fill();
    
    // Add leaf to apple
    ctx.fillStyle = '#10b981'; // Green
    ctx.beginPath();
    ctx.ellipse(food.x * GRID_SIZE + GRID_SIZE/2 + 2, food.y * GRID_SIZE + GRID_SIZE/2 - 6, 2, 4, Math.PI/4, 0, Math.PI*2);
    ctx.fill();
}

function spawnFood() {
    let newFood;
    let safe = false;
    
    while (!safe) {
        newFood = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
        safe = true;
        
        // Don't spawn on snake
        for (let s of snake) {
            if (s.x === newFood.x && s.y === newFood.y) safe = false;
        }
        // Don't spawn on hurdles
        for (let h of hurdles) {
            if (h.x === newFood.x && h.y === newFood.y) safe = false;
        }
    }
    
    food = newFood;
}

function spawnHurdle() {
    // Only spawn up to a max hurdles at a time
    if (hurdles.length > score / 10 + 2) return; 
    
    let targetHoles = Math.floor(Math.random() * 3) + 1; // spawn 1 to 3 blocks
    
    for (let k = 0; k < targetHoles; k++) {
        let hPos = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
        
        let valid = true;
        
        // Don't spawn too close to head (within 3 cells)
        let dist = Math.abs(hPos.x - snake[0].x) + Math.abs(hPos.y - snake[0].y);
        if (dist <= 3) valid = false;
        
        if (valid) {
            hurdlesSpawning.push({ x: hPos.x, y: hPos.y, timer: 15 }); // 15 ticks ~ 1.5s warning
        }
    }
    
    // After long times, remove an old hurdle to keep moving things around
    if (hurdles.length > Math.max(5, score / 20)) {
        hurdles.shift(); // remove oldest
    }
}

// Controls
window.addEventListener('keydown', e => {
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (dy === 1) break;
            dx = 0; dy = -1;
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (dy === -1) break;
            dx = 0; dy = 1;
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (dx === 1) break;
            dx = -1; dy = 0;
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (dx === -1) break;
            dx = 1; dy = 0;
            break;
    }
});
