const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');

// Game constants
const GRID_SIZE = 80;
const LEAF_RADIUS = 35;
const FROG_RADIUS = 20;

let gameActive = false;
let score = 0;
let frog = { x: 0, y: 0, targetX: 0, targetY: 0, jumping: false, jumpProgress: 0, direction: 'up' };
let leaves = [];
let ripples = [];

// Initialize canvas size
function resize() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
}
window.addEventListener('resize', resize);
resize();

// Frog movement
const keys = {
    ArrowUp: { x: 0, y: -1, dir: 'up' },
    ArrowDown: { x: 0, y: 1, dir: 'down' },
    ArrowLeft: { x: -1, y: 0, dir: 'left' },
    ArrowRight: { x: 1, y: 0, dir: 'right' },
    w: { x: 0, y: -1, dir: 'up' },
    s: { x: 0, y: 1, dir: 'down' },
    a: { x: -1, y: 0, dir: 'left' },
    d: { x: 1, y: 0, dir: 'right' }
};

window.addEventListener('keydown', (e) => {
    if (!gameActive || frog.jumping) return;

    if (keys[e.key]) {
        const move = keys[e.key];
        jump(move.x, move.y, move.dir);
    }
});

function jump(dx, dy, dir) {
    frog.targetX = frog.x + dx * (GRID_SIZE + 20);
    frog.targetY = frog.y + dy * (GRID_SIZE + 20);
    frog.direction = dir;
    frog.jumping = true;
    frog.jumpProgress = 0;

    // Add ripple effect at start of jump
    ripples.push({ x: frog.x, y: frog.y, radius: 0, opacity: 1 });
}

function initGame() {
    score = 0;
    scoreEl.textContent = score;
    frog = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        targetX: canvas.width / 2,
        targetY: canvas.height / 2,
        jumping: false,
        jumpProgress: 0,
        direction: 'up'
    };

    // Initial leaves around frog
    leaves = [];
    spawnInitialLeaves();
    gameActive = true;
    overlay.classList.remove('visible');
}

function spawnInitialLeaves() {
    // Current leaf
    leaves.push({ x: frog.x, y: frog.y, id: Date.now() });

    // More leaves
    for (let i = 0; i < 15; i++) {
        spawnRandomLeaf();
    }
}

function spawnRandomLeaf() {
    let x, y, tooClose;
    let attempts = 0;
    do {
        tooClose = false;
        x = Math.random() * (canvas.width - 100) + 50;
        y = Math.random() * (canvas.height - 100) + 50;

        for (let leaf of leaves) {
            const dist = Math.hypot(x - leaf.x, y - leaf.y);
            if (dist < GRID_SIZE) tooClose = true;
        }
        attempts++;
    } while (tooClose && attempts < 50);

    if (!tooClose) {
        leaves.push({ x, y, id: Date.now() + Math.random() });
    }
}

function checkLanding() {
    let onLeaf = false;
    for (let i = 0; i < leaves.length; i++) {
        const dist = Math.hypot(frog.x - leaves[i].x, frog.y - leaves[i].y);
        if (dist < LEAF_RADIUS + 5) {
            onLeaf = true;
            break;
        }
    }

    if (onLeaf) {
        score++;
        scoreEl.textContent = score;
        spawnRandomLeaf();
        // Remove old leaves eventually? 
        if (leaves.length > 20) leaves.shift();
    } else {
        gameOver();
    }
}

function gameOver() {
    gameActive = false;
    overlayTitle.textContent = "Splash!";
    overlayDesc.textContent = `You fell into the deep pond. You made ${score} leaps today.`;
    startBtn.textContent = "Try Again";
    overlay.classList.add('visible');
}

// Rendering
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Ripples
    ctx.lineWidth = 2;
    for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        ctx.strokeStyle = `rgba(255, 255, 255, ${r.opacity})`;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();

        r.radius += 1.5;
        r.opacity -= 0.02;
        if (r.opacity <= 0) ripples.splice(i, 1);
    }

    // Draw Leaves
    leaves.forEach(leaf => {
        // Leaf Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.arc(leaf.x + 4, leaf.y + 4, LEAF_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        // Main Leaf
        const grad = ctx.createRadialGradient(leaf.x, leaf.y, 5, leaf.x, leaf.y, LEAF_RADIUS);
        grad.addColorStop(0, '#4caf50');
        grad.addColorStop(1, '#2e7d32');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(leaf.x, leaf.y, LEAF_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        // Detail vein
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.moveTo(leaf.x, leaf.y);
        ctx.lineTo(leaf.x + LEAF_RADIUS, leaf.y);
        ctx.stroke();
    });

    // Draw Frog
    if (gameActive || !overlay.classList.contains('visible')) {
        updateFrog();
        drawFrog(frog.x, frog.y, frog.direction, frog.jumping, frog.jumpProgress);
    }

    requestAnimationFrame(draw);
}

function updateFrog() {
    if (frog.jumping) {
        frog.jumpProgress += 0.05;

        // Quadratic arc for visually better jump if we had side-view, 
        // but for top-down we'll just interpolate and scale
        frog.x = frog.x + (frog.targetX - frog.x) * 0.15;
        frog.y = frog.y + (frog.targetY - frog.y) * 0.15;

        if (frog.jumpProgress >= 1) {
            frog.x = frog.targetX;
            frog.y = frog.targetY;
            frog.jumping = false;
            frog.jumpProgress = 0;
            checkLanding();
        }
    }
}

function drawFrog(x, y, dir, jumping, progress) {
    ctx.save();
    ctx.translate(x, y);

    // Rotation based on direction
    const angles = { up: 0, down: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
    ctx.rotate(angles[dir]);

    // Jump scale effect (squash and stretch)
    let scaleX = 1;
    let scaleY = 1;
    if (jumping) {
        const s = Math.sin(progress * Math.PI);
        scaleX = 1 - s * 0.2;
        scaleY = 1 + s * 0.3;
        // Shadow during jump
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.beginPath();
        ctx.ellipse(0, 5 + s * 10, FROG_RADIUS * 1.2, FROG_RADIUS, 0, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // Idle breath
        const s = Math.sin(Date.now() / 500) * 0.05;
        scaleX = 1 + s;
        scaleY = 1 - s;

        // Normal shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 4, FROG_RADIUS * 1.1, FROG_RADIUS, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.scale(scaleX, scaleY);

    // Body
    ctx.fillStyle = '#4caf50';
    ctx.beginPath();
    ctx.ellipse(0, 0, FROG_RADIUS, FROG_RADIUS * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(-8, -12, 6, 0, Math.PI * 2);
    ctx.arc(8, -12, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(-8, -14, 3, 0, Math.PI * 2);
    ctx.arc(8, -14, 3, 0, Math.PI * 2);
    ctx.fill();

    // Legs (simplified)
    ctx.strokeStyle = '#388e3c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-15, 5); ctx.lineTo(-22, 15);
    ctx.moveTo(15, 5); ctx.lineTo(22, 15);
    ctx.stroke();

    ctx.restore();
}

startBtn.addEventListener('click', initGame);

// Start loop
requestAnimationFrame(draw);
window.onload = resize;
