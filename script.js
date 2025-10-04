// 赛博朋克吃豆人游戏
class CyberPacManGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gridSize = 20;
        this.cols = this.canvas.width / this.gridSize;
        this.rows = this.canvas.height / this.gridSize;
        
        // 游戏状态
        this.gameState = 'menu'; // menu, playing, paused, gameOver
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameSpeed = 150;
        
        // 音效系统
        this.audioContext = null;
        this.initAudio();
        
        // 游戏对象
        this.pacman = null;
        this.ghosts = [];
        this.dots = [];
        this.powerPellets = [];
        
        // 输入处理
        this.keys = {};
        this.lastDirection = { x: 0, y: 0 };
        
        // AI对话系统
        this.aiResponses = {
            '如何提高游戏技巧？': '建议你：1) 观察幽灵的移动模式 2) 优先收集角落的能量点 3) 利用隧道快速移动 4) 记住地图布局',
            '游戏有什么隐藏功能？': '隐藏功能包括：1) 连续吃豆可获得连击奖励 2) 特定路径有速度加成 3) 幽灵AI会根据你的行为调整策略',
            '解释一下赛博朋克风格': '赛博朋克融合了高科技与低生活，以霓虹灯、全息投影、AI为特色，营造未来感与反乌托邦氛围',
            'default': '我是你的AI助手，可以回答关于游戏技巧、赛博朋克文化、编程技术等问题。有什么想了解的吗？'
        };
        
        this.init();
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    playSound(frequency, duration, type = 'sine') {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    init() {
        this.setupEventListeners();
        this.createParticles();
        this.generateMaze();
        this.createPacman();
        this.createGhosts();
        this.generateDots();
        this.updateDisplay();
        this.gameLoop();
    }
    
    setupEventListeners() {
        // 键盘控制
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            this.handleInput(e.key.toLowerCase());
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // 按钮事件
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        document.getElementById('talkToAiBtn').addEventListener('click', () => this.showAiModal());
        document.getElementById('playAgainBtn').addEventListener('click', () => this.restartGame());
        document.getElementById('closeAiModal').addEventListener('click', () => this.hideAiModal());
        document.getElementById('sendBtn').addEventListener('click', () => this.sendAiMessage());
        
        // AI建议按钮
        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const question = e.target.getAttribute('data-question');
                document.getElementById('userInput').value = question;
                this.sendAiMessage();
            });
        });
        
        // 输入框回车发送
        document.getElementById('userInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendAiMessage();
            }
        });
    }
    
    createParticles() {
        const particlesContainer = document.getElementById('particles');
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.left = Math.random() * 100 + '%';
                particle.style.animationDelay = Math.random() * 6 + 's';
                particle.style.animationDuration = (Math.random() * 3 + 3) + 's';
                particlesContainer.appendChild(particle);
                
                // 移除粒子
                setTimeout(() => {
                    if (particle.parentNode) {
                        particle.parentNode.removeChild(particle);
                    }
                }, 6000);
            }, i * 100);
        }
    }
    
    generateMaze() {
        // 创建简单的迷宫布局
        this.maze = [];
        for (let y = 0; y < this.rows; y++) {
            this.maze[y] = [];
            for (let x = 0; x < this.cols; x++) {
                // 边界墙
                if (x === 0 || x === this.cols - 1 || y === 0 || y === this.rows - 1) {
                    this.maze[y][x] = 1;
                } else {
                    // 随机内部墙
                    this.maze[y][x] = Math.random() < 0.15 ? 1 : 0;
                }
            }
        }
        
        // 确保有通道
        for (let y = 1; y < this.rows - 1; y += 2) {
            for (let x = 1; x < this.cols - 1; x += 2) {
                this.maze[y][x] = 0;
            }
        }
    }
    
    createPacman() {
        this.pacman = {
            x: 1,
            y: 1,
            direction: { x: 0, y: 0 },
            nextDirection: { x: 0, y: 0 },
            mouthAngle: 0,
            mouthSpeed: 0.3
        };
    }
    
    createGhosts() {
        this.ghosts = [
            {
                x: this.cols - 2,
                y: 1,
                color: '#ff0000',
                direction: { x: -1, y: 0 },
                mode: 'chase', // chase, scatter, frightened
                target: { x: 0, y: 0 },
                speed: 0.8
            },
            {
                x: this.cols - 2,
                y: this.rows - 2,
                color: '#ff8800',
                direction: { x: -1, y: 0 },
                mode: 'chase',
                target: { x: 0, y: 0 },
                speed: 0.7
            },
            {
                x: 1,
                y: this.rows - 2,
                color: '#00ff00',
                direction: { x: 1, y: 0 },
                mode: 'chase',
                target: { x: 0, y: 0 },
                speed: 0.6
            }
        ];
    }
    
    generateDots() {
        this.dots = [];
        this.powerPellets = [];
        
        for (let y = 1; y < this.rows - 1; y++) {
            for (let x = 1; x < this.cols - 1; x++) {
                if (this.maze[y][x] === 0) {
                    // 角落放置能量豆
                    if ((x === 1 && y === 1) || (x === this.cols - 2 && y === 1) ||
                        (x === 1 && y === this.rows - 2) || (x === this.cols - 2 && y === this.rows - 2)) {
                        this.powerPellets.push({ x, y, collected: false });
                    } else {
                        this.dots.push({ x, y, collected: false });
                    }
                }
            }
        }
    }
    
    handleInput(key) {
        if (this.gameState !== 'playing') return;
        
        switch (key) {
            case 'w':
            case 'arrowup':
                this.pacman.nextDirection = { x: 0, y: -1 };
                break;
            case 's':
            case 'arrowdown':
                this.pacman.nextDirection = { x: 0, y: 1 };
                break;
            case 'a':
            case 'arrowleft':
                this.pacman.nextDirection = { x: -1, y: 0 };
                break;
            case 'd':
            case 'arrowright':
                this.pacman.nextDirection = { x: 1, y: 0 };
                break;
        }
    }
    
    updatePacman() {
        // 检查是否可以改变方向
        const nextX = this.pacman.x + this.pacman.nextDirection.x;
        const nextY = this.pacman.y + this.pacman.nextDirection.y;
        
        if (this.isValidPosition(nextX, nextY)) {
            this.pacman.direction = { ...this.pacman.nextDirection };
        }
        
        // 移动吃豆人
        const newX = this.pacman.x + this.pacman.direction.x;
        const newY = this.pacman.y + this.pacman.direction.y;
        
        if (this.isValidPosition(newX, newY)) {
            this.pacman.x = newX;
            this.pacman.y = newY;
        }
        
        // 更新嘴巴动画
        this.pacman.mouthAngle += this.pacman.mouthSpeed;
        
        // 检查收集豆子
        this.checkDotCollection();
        
        // 检查与幽灵碰撞
        this.checkGhostCollision();
    }
    
    updateGhosts() {
        this.ghosts.forEach(ghost => {
            // 简单的AI：朝向吃豆人移动
            const dx = this.pacman.x - ghost.x;
            const dy = this.pacman.y - ghost.y;
            
            // 随机性增加难度
            if (Math.random() < 0.3) {
                const directions = [
                    { x: 1, y: 0 }, { x: -1, y: 0 },
                    { x: 0, y: 1 }, { x: 0, y: -1 }
                ];
                ghost.direction = directions[Math.floor(Math.random() * directions.length)];
            } else {
                // 朝向吃豆人
                if (Math.abs(dx) > Math.abs(dy)) {
                    ghost.direction = { x: dx > 0 ? 1 : -1, y: 0 };
                } else {
                    ghost.direction = { x: 0, y: dy > 0 ? 1 : -1 };
                }
            }
            
            // 移动幽灵
            const newX = ghost.x + ghost.direction.x;
            const newY = ghost.y + ghost.direction.y;
            
            if (this.isValidPosition(newX, newY)) {
                ghost.x = newX;
                ghost.y = newY;
            }
        });
    }
    
    isValidPosition(x, y) {
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) {
            return false;
        }
        return this.maze[y][x] === 0;
    }
    
    checkDotCollection() {
        // 检查普通豆子
        this.dots.forEach(dot => {
            if (!dot.collected && dot.x === this.pacman.x && dot.y === this.pacman.y) {
                dot.collected = true;
                this.score += 10;
                this.createCollectEffect(dot.x, dot.y, '#00ffff');
                this.playSound(800, 0.1); // 吃豆音效
            }
        });
        
        // 检查能量豆
        this.powerPellets.forEach(pellet => {
            if (!pellet.collected && pellet.x === this.pacman.x && pellet.y === this.pacman.y) {
                pellet.collected = true;
                this.score += 50;
                this.createCollectEffect(pellet.x, pellet.y, '#ff00ff');
                this.playSound(1200, 0.3, 'square'); // 能量豆音效
                // 幽灵进入恐惧模式
                this.ghosts.forEach(ghost => {
                    ghost.mode = 'frightened';
                    setTimeout(() => {
                        ghost.mode = 'chase';
                    }, 5000);
                });
            }
        });
        
        // 检查是否收集完所有豆子
        const allDotsCollected = this.dots.every(dot => dot.collected) && 
                                this.powerPellets.every(pellet => pellet.collected);
        
        if (allDotsCollected) {
            this.nextLevel();
        }
    }
    
    checkGhostCollision() {
        this.ghosts.forEach(ghost => {
            if (ghost.x === this.pacman.x && ghost.y === this.pacman.y) {
                if (ghost.mode === 'frightened') {
                    // 吃豆人吃掉幽灵
                    ghost.x = this.cols - 2;
                    ghost.y = 1;
                    this.score += 200;
                    this.createCollectEffect(ghost.x, ghost.y, '#ffff00');
                    this.playSound(1500, 0.2, 'triangle'); // 吃幽灵音效
                } else {
                    // 吃豆人死亡
                    this.loseLife();
                }
            }
        });
    }
    
    loseLife() {
        this.lives--;
        this.createDeathEffect();
        this.playSound(200, 1, 'sawtooth'); // 死亡音效
        
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            // 重置位置
            this.pacman.x = 1;
            this.pacman.y = 1;
            this.pacman.direction = { x: 0, y: 0 };
            this.pacman.nextDirection = { x: 0, y: 0 };
            
            this.ghosts.forEach(ghost => {
                ghost.x = this.cols - 2;
                ghost.y = 1;
            });
        }
    }
    
    nextLevel() {
        this.level++;
        this.gameSpeed = Math.max(100, this.gameSpeed - 10);
        this.generateMaze();
        this.generateDots();
        this.pacman.x = 1;
        this.pacman.y = 1;
        this.ghosts.forEach(ghost => {
            ghost.x = this.cols - 2;
            ghost.y = 1;
        });
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalLevel').textContent = this.level;
        document.getElementById('gameOverModal').style.display = 'block';
    }
    
    createCollectEffect(x, y, color) {
        // 创建收集特效
        const effect = document.createElement('div');
        effect.style.position = 'absolute';
        effect.style.left = (x * this.gridSize + this.canvas.offsetLeft) + 'px';
        effect.style.top = (y * this.gridSize + this.canvas.offsetTop) + 'px';
        effect.style.width = this.gridSize + 'px';
        effect.style.height = this.gridSize + 'px';
        effect.style.background = `radial-gradient(circle, ${color}, transparent)`;
        effect.style.borderRadius = '50%';
        effect.style.animation = 'collectEffect 0.5s ease-out forwards';
        effect.style.pointerEvents = 'none';
        effect.style.zIndex = '1000';
        
        document.body.appendChild(effect);
        
        setTimeout(() => {
            if (effect.parentNode) {
                effect.parentNode.removeChild(effect);
            }
        }, 500);
    }
    
    createDeathEffect() {
        // 创建死亡特效
        const effect = document.createElement('div');
        effect.style.position = 'absolute';
        effect.style.left = (this.pacman.x * this.gridSize + this.canvas.offsetLeft) + 'px';
        effect.style.top = (this.pacman.y * this.gridSize + this.canvas.offsetTop) + 'px';
        effect.style.width = this.gridSize + 'px';
        effect.style.height = this.gridSize + 'px';
        effect.style.background = 'radial-gradient(circle, #ff0000, transparent)';
        effect.style.borderRadius = '50%';
        effect.style.animation = 'deathEffect 1s ease-out forwards';
        effect.style.pointerEvents = 'none';
        effect.style.zIndex = '1000';
        
        document.body.appendChild(effect);
        
        setTimeout(() => {
            if (effect.parentNode) {
                effect.parentNode.removeChild(effect);
            }
        }, 1000);
    }
    
    render() {
        // 清空画布
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格线（赛博朋克效果）
        this.ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        for (let x = 0; x <= this.cols; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * this.gridSize, 0);
            this.ctx.lineTo(x * this.gridSize, this.canvas.height);
            this.ctx.stroke();
        }
        for (let y = 0; y <= this.rows; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * this.gridSize);
            this.ctx.lineTo(this.canvas.width, y * this.gridSize);
            this.ctx.stroke();
        }
        
        // 绘制墙壁
        this.ctx.fillStyle = '#00ffff';
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                if (this.maze[y][x] === 1) {
                    this.ctx.fillRect(x * this.gridSize, y * this.gridSize, this.gridSize, this.gridSize);
                    // 添加霓虹灯效果
                    this.ctx.shadowColor = '#00ffff';
                    this.ctx.shadowBlur = 10;
                    this.ctx.fillRect(x * this.gridSize, y * this.gridSize, this.gridSize, this.gridSize);
                    this.ctx.shadowBlur = 0;
                }
            }
        }
        
        // 绘制豆子
        this.dots.forEach(dot => {
            if (!dot.collected) {
                this.ctx.fillStyle = '#ffff00';
                this.ctx.beginPath();
                this.ctx.arc(
                    dot.x * this.gridSize + this.gridSize / 2,
                    dot.y * this.gridSize + this.gridSize / 2,
                    2, 0, Math.PI * 2
                );
                this.ctx.fill();
            }
        });
        
        // 绘制能量豆
        this.powerPellets.forEach(pellet => {
            if (!pellet.collected) {
                this.ctx.fillStyle = '#ff00ff';
                this.ctx.beginPath();
                this.ctx.arc(
                    pellet.x * this.gridSize + this.gridSize / 2,
                    pellet.y * this.gridSize + this.gridSize / 2,
                    6, 0, Math.PI * 2
                );
                this.ctx.fill();
                // 霓虹灯效果
                this.ctx.shadowColor = '#ff00ff';
                this.ctx.shadowBlur = 15;
                this.ctx.fill();
                this.ctx.shadowBlur = 0;
            }
        });
        
        // 绘制幽灵
        this.ghosts.forEach(ghost => {
            const x = ghost.x * this.gridSize + this.gridSize / 2;
            const y = ghost.y * this.gridSize + this.gridSize / 2;
            
            this.ctx.fillStyle = ghost.mode === 'frightened' ? '#0000ff' : ghost.color;
            this.ctx.beginPath();
            this.ctx.arc(x, y, this.gridSize / 2 - 2, 0, Math.PI * 2);
            this.ctx.fill();
            
            if (ghost.mode === 'frightened') {
                this.ctx.shadowColor = '#0000ff';
                this.ctx.shadowBlur = 10;
                this.ctx.fill();
                this.ctx.shadowBlur = 0;
            }
        });
        
        // 绘制吃豆人
        if (this.pacman) {
            const x = this.pacman.x * this.gridSize + this.gridSize / 2;
            const y = this.pacman.y * this.gridSize + this.gridSize / 2;
            const radius = this.gridSize / 2 - 2;
            
            this.ctx.fillStyle = '#ffff00';
            this.ctx.beginPath();
            
            // 根据方向调整嘴巴角度
            let startAngle = this.pacman.mouthAngle;
            let endAngle = Math.PI * 2 - this.pacman.mouthAngle;
            
            if (this.pacman.direction.x === 1) { // 右
                startAngle = -this.pacman.mouthAngle;
                endAngle = this.pacman.mouthAngle;
            } else if (this.pacman.direction.x === -1) { // 左
                startAngle = Math.PI - this.pacman.mouthAngle;
                endAngle = Math.PI + this.pacman.mouthAngle;
            } else if (this.pacman.direction.y === -1) { // 上
                startAngle = Math.PI / 2 - this.pacman.mouthAngle;
                endAngle = Math.PI / 2 + this.pacman.mouthAngle;
            } else if (this.pacman.direction.y === 1) { // 下
                startAngle = 3 * Math.PI / 2 - this.pacman.mouthAngle;
                endAngle = 3 * Math.PI / 2 + this.pacman.mouthAngle;
            }
            
            this.ctx.arc(x, y, radius, startAngle, endAngle);
            this.ctx.lineTo(x, y);
            this.ctx.fill();
            
            // 霓虹灯效果
            this.ctx.shadowColor = '#ffff00';
            this.ctx.shadowBlur = 15;
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
        }
    }
    
    updateDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('level').textContent = this.level;
    }
    
    gameLoop() {
        if (this.gameState === 'playing') {
            this.updatePacman();
            this.updateGhosts();
            this.updateDisplay();
        }
        
        this.render();
        setTimeout(() => this.gameLoop(), this.gameSpeed);
    }
    
    startGame() {
        this.gameState = 'playing';
        document.getElementById('startBtn').style.display = 'none';
        this.playSound(600, 0.5); // 开始游戏音效
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            document.getElementById('pauseBtn').textContent = 'RESUME';
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            document.getElementById('pauseBtn').textContent = 'PAUSE';
        }
    }
    
    restartGame() {
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameSpeed = 150;
        this.gameState = 'menu';
        
        this.generateMaze();
        this.createPacman();
        this.createGhosts();
        this.generateDots();
        this.updateDisplay();
        
        document.getElementById('startBtn').style.display = 'inline-block';
        document.getElementById('pauseBtn').textContent = 'PAUSE';
        document.getElementById('gameOverModal').style.display = 'none';
        document.getElementById('aiModal').style.display = 'none';
    }
    
    showAiModal() {
        document.getElementById('gameOverModal').style.display = 'none';
        document.getElementById('aiModal').style.display = 'block';
        
        // 模拟AI分析
        setTimeout(() => {
            const aiResponse = document.getElementById('aiResponse');
            aiResponse.textContent = this.aiResponses['default'];
        }, 2000);
    }
    
    hideAiModal() {
        document.getElementById('aiModal').style.display = 'none';
    }
    
    sendAiMessage() {
        const userInput = document.getElementById('userInput');
        const question = userInput.value.trim();
        
        if (!question) return;
        
        // 显示用户问题
        const chatContainer = document.querySelector('.ai-chat-container');
        const userMessage = document.createElement('div');
        userMessage.className = 'user-message';
        userMessage.innerHTML = `
            <div class="message-bubble user-bubble">
                <p>${question}</p>
            </div>
        `;
        chatContainer.insertBefore(userMessage, document.querySelector('.user-input-section'));
        
        // 清空输入框
        userInput.value = '';
        
        // 显示AI回复
        const aiResponse = document.getElementById('aiResponse');
        aiResponse.textContent = '正在思考...';
        
        setTimeout(() => {
            const response = this.aiResponses[question] || this.aiResponses['default'];
            aiResponse.textContent = response;
        }, 1500);
    }
}

// 添加CSS动画
const style = document.createElement('style');
style.textContent = `
    @keyframes collectEffect {
        0% {
            transform: scale(0);
            opacity: 1;
        }
        100% {
            transform: scale(3);
            opacity: 0;
        }
    }
    
    @keyframes deathEffect {
        0% {
            transform: scale(1);
            opacity: 1;
        }
        50% {
            transform: scale(2);
            opacity: 0.5;
        }
        100% {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    .user-bubble {
        background: linear-gradient(135deg, #ff00ff, #8000ff);
        color: #fff;
        margin-left: auto;
        box-shadow: 0 0 15px rgba(255, 0, 255, 0.3);
    }
    
    .user-message {
        margin-bottom: 15px;
        display: flex;
        justify-content: flex-end;
    }
`;
document.head.appendChild(style);

// 启动游戏
document.addEventListener('DOMContentLoaded', () => {
    new CyberPacManGame();
});
