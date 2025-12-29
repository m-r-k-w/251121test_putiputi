class Game {
    constructor() {
        this.score = 0;
        this.timeLeft = 0;
        this.isPlaying = false;
        this.mode = null; // 'unlimited', 60, 180, 300
        this.timerInterval = null;
        this.bubbleInterval = null;
        this.bubbles = [];

        // DOM Elements
        this.uiLayer = document.getElementById('ui-layer');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.hud = document.getElementById('hud');
        this.scoreDisplay = document.getElementById('score');
        this.timerDisplay = document.getElementById('timer');
        this.timerContainer = document.getElementById('timer-container');
        this.finalScoreDisplay = document.getElementById('final-score');
        this.bubbleLayer = document.getElementById('bubble-layer');

        // Audio Context
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        this.init();
    }

    init() {
        // Event Listeners
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Resume audio context if suspended (browser policy)
                if (this.audioCtx.state === 'suspended') {
                    this.audioCtx.resume();
                }
                const mode = e.target.dataset.mode;
                this.startGame(mode === 'unlimited' ? 'unlimited' : parseInt(mode));
            });
        });

        document.getElementById('end-btn').addEventListener('click', () => this.endGame(true));
        document.getElementById('retry-btn').addEventListener('click', () => this.startGame(this.mode));
        document.getElementById('menu-btn').addEventListener('click', () => this.showMenu());
    }

    // ... (startGame, startBubbleGeneration, createBubble methods remain mostly same, but we need to ensure we don't break them. 
    // The tool replaces a chunk. I need to be careful about what I'm replacing.
    // I will replace the constructor and init, and playPopSound)



    startGame(mode) {
        this.mode = mode;
        this.score = 0;
        this.isPlaying = true;
        this.bubbles = [];
        this.bubbleLayer.innerHTML = ''; // Clear existing bubbles

        // UI Updates
        this.startScreen.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
        this.hud.classList.remove('hidden');
        this.updateScore(0);

        if (this.mode === 'unlimited') {
            this.timerContainer.classList.add('hidden');
        } else {
            this.timeLeft = this.mode;
            this.timerContainer.classList.remove('hidden');
            this.updateTimer();
            this.timerInterval = setInterval(() => this.tick(), 1000);
        }

        // Start Bubble Generation
        this.startBubbleGeneration();
    }

    startBubbleGeneration() {
        // Initial burst
        for (let i = 0; i < 5; i++) this.createBubble();

        // Continuous generation
        // Adjust rate based on mode? For now constant.
        this.bubbleInterval = setInterval(() => {
            if (!this.isPlaying) return;

            // Limit max bubbles to prevent lag
            if (document.querySelectorAll('.bubble:not(.popped)').length < 20) {
                this.createBubble();
            }
        }, 800); // New bubble every 0.8s
    }

    createBubble() {
        const bubble = document.createElement('div');
        bubble.classList.add('bubble');

        // Random Size (60px to 120px)
        const size = Math.random() * 60 + 60;
        const radius = size / 2;
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;

        // Random Position (keep within bounds)
        const padding = 20;
        const headerHeight = 90;

        const maxX = window.innerWidth - size - padding;
        const maxY = window.innerHeight - size - padding;

        const x = Math.random() * (maxX - padding) + padding;
        const y = Math.random() * (maxY - headerHeight - padding) + headerHeight;

        bubble.style.left = `${x}px`;
        bubble.style.top = `${y}px`;

        // Store data for collision detection
        const bubbleData = {
            element: bubble,
            x: x + radius, // Center X
            y: y + radius, // Center Y
            radius: radius,
            id: Math.random().toString(36).substr(2, 9)
        };
        this.bubbles.push(bubbleData);

        // Random Color Tint
        const hue = Math.random() * 360;
        bubble.style.background = `radial-gradient(circle at 30% 30%, hsla(${hue}, 70%, 90%, 0.9), hsla(${hue}, 70%, 60%, 0.1))`;

        // Interaction
        const handlePop = (e) => {
            if (e.cancelable) e.preventDefault();
            this.triggerChainReaction(bubbleData);
        };

        bubble.addEventListener('mousedown', handlePop);
        bubble.addEventListener('touchstart', handlePop);

        this.bubbleLayer.appendChild(bubble);
    }

    triggerChainReaction(startBubbleData) {
        // Set of processed IDs to avoid infinite loops
        const poppedIds = new Set();
        const queue = [startBubbleData];

        const processQueue = () => {
            if (queue.length === 0) return;

            const current = queue.shift();
            if (poppedIds.has(current.id) || current.element.classList.contains('popped')) {
                processQueue();
                return;
            }

            // Pop the current bubble
            this.popBubble(current);
            poppedIds.add(current.id);

            // Find neighbors
            const neighbors = this.bubbles.filter(b => {
                if (b.id === current.id || poppedIds.has(b.id)) return false;
                const dx = b.x - current.x;
                const dy = b.y - current.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                return distance < (b.radius + current.radius); // Touching or overlapping
            });

            // Add neighbors to queue with a slight delay for visual effect
            neighbors.forEach(neighbor => {
                if (!poppedIds.has(neighbor.id)) {
                    queue.push(neighbor);
                }
            });

            // Continue processing with a small delay for chain effect
            setTimeout(processQueue, 50);
        };

        processQueue();
    }

    popBubble(bubbleData) {
        const bubble = bubbleData.element;
        if (bubble.classList.contains('popped')) return;

        bubble.classList.add('popped');
        this.playPopSound();
        this.updateScore(this.score + 1);

        // Remove from DOM and array
        setTimeout(() => {
            if (bubble.parentNode) bubble.parentNode.removeChild(bubble);
            this.bubbles = this.bubbles.filter(b => b.id !== bubbleData.id);
        }, 200);
    }

    playPopSound() {
        const sound = new Audio('assets/pop.mp3');
        sound.volume = 0.6;
        sound.play().catch(e => console.log("Audio play failed", e));
    }

    updateScore(newScore) {
        this.score = newScore;
        this.scoreDisplay.textContent = this.score;
    }

    updateTimer() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        this.timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    tick() {
        this.timeLeft--;
        this.updateTimer();

        if (this.timeLeft <= 0) {
            this.endGame();
        }
    }

    endGame(manual = false) {
        this.isPlaying = false;
        clearInterval(this.timerInterval);
        clearInterval(this.bubbleInterval);

        if (manual) {
            this.showMenu();
        } else {
            this.showGameOver();
        }
    }

    showGameOver() {
        this.hud.classList.add('hidden');
        this.gameOverScreen.classList.remove('hidden');
        this.finalScoreDisplay.textContent = this.score;
    }

    showMenu() {
        this.isPlaying = false;
        clearInterval(this.timerInterval);
        clearInterval(this.bubbleInterval);
        this.hud.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
        this.startScreen.classList.remove('hidden');
        this.bubbleLayer.innerHTML = '';
    }
}

// Initialize Game when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
});
