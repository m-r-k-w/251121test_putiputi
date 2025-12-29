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
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;

        // Random Position (keep within bounds)
        // Padding to avoid edge clipping
        const padding = 20;
        const headerHeight = 90; // HUD height + buffer

        const maxX = window.innerWidth - size - padding;
        const maxY = window.innerHeight - size - padding;

        const x = Math.random() * (maxX - padding) + padding;
        // Ensure y starts below the header
        const y = Math.random() * (maxY - headerHeight - padding) + headerHeight;

        bubble.style.left = `${x}px`;
        bubble.style.top = `${y}px`;

        // Random Color Tint (subtle)
        const hue = Math.random() * 360;
        bubble.style.background = `radial-gradient(circle at 30% 30%, hsla(${hue}, 70%, 90%, 0.9), hsla(${hue}, 70%, 60%, 0.1))`;

        // Interaction
        bubble.addEventListener('mousedown', (e) => this.popBubble(e, bubble));
        bubble.addEventListener('touchstart', (e) => {
            e.preventDefault(); // Prevent mouse emulation
            this.popBubble(e, bubble);
        });

        this.bubbleLayer.appendChild(bubble);

        // Auto-remove if not popped after a long time (optional, maybe for harder modes)
        // For now, they stay until popped.
    }

    popBubble(e, bubble) {
        if (bubble.classList.contains('popped')) return;

        bubble.classList.add('popped');
        this.playPopSound();
        this.updateScore(this.score + 1);

        // Remove from DOM after animation
        setTimeout(() => {
            if (bubble.parentNode) bubble.parentNode.removeChild(bubble);
        }, 200);

        // Chance to spawn a new one immediately for "chain" feeling
        if (Math.random() > 0.5) {
            setTimeout(() => this.createBubble(), 100);
        }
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
