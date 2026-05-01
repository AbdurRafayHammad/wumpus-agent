/**
 * Wumpus World - Main Application Controller
 * Connects UI, Logic Engine, and Renderer
 */

class WumpusApp {
    constructor() {
        this.agent = null;
        this.renderer = new WumpusRenderer('game-canvas');
        this.autoInterval = null;
        this.episodeCount = 1;

        this.initUI();
        this.updateDisplay();
    }

    initUI() {
        // Grid config
        document.getElementById('btn-new-game').addEventListener('click', () => this.newGame());

        // Agent controls
        document.getElementById('btn-step').addEventListener('click', () => this.step());
        document.getElementById('btn-auto').addEventListener('click', () => this.toggleAuto());
        document.getElementById('btn-reset').addEventListener('click', () => this.resetAgent());

        // Speed control
        const speedSlider = document.getElementById('auto-speed');
        speedSlider.addEventListener('input', (e) => {
            document.getElementById('speed-value').textContent = `${e.target.value}ms`;
            if (this.autoInterval) {
                this.toggleAuto();
                this.toggleAuto();
            }
        });

        // Help modal
        document.getElementById('btn-help').addEventListener('click', () => {
            document.getElementById('help-modal').classList.add('active');
        });
        document.querySelector('.modal-close').addEventListener('click', () => {
            document.getElementById('help-modal').classList.remove('active');
        });
        document.getElementById('help-modal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('help-modal')) {
                document.getElementById('help-modal').classList.remove('active');
            }
        });
    }

    newGame() {
        const rows = parseInt(document.getElementById('grid-rows').value) || 6;
        const cols = parseInt(document.getElementById('grid-cols').value) || 6;
        const pitProb = parseFloat(document.getElementById('pit-prob').value) || 0.2;

        this.agent = new WumpusAgent(rows, cols, pitProb);
        this.stopAuto();
        this.episodeCount++;

        document.getElementById('episode-num').textContent = this.episodeCount;
        document.getElementById('game-status').textContent = 'Exploring';
        document.getElementById('status-text').textContent = 'New episode started. Agent at (1,1).';

        this.updateDisplay();
    }

    step() {
        if (!this.agent) {
            this.newGame();
            return;
        }

        if (!this.agent.alive) {
            document.getElementById('status-text').textContent = 'Agent is dead. Start a new episode.';
            return;
        }

        const result = this.agent.step();

        // Update status
        document.getElementById('status-text').textContent = result.message;
        document.getElementById('moves').textContent = this.agent.moves;
        document.getElementById('score').textContent = this.agent.score;

        if (result.status === 'dead') {
            document.getElementById('game-status').textContent = 'DEAD 💀';
            document.getElementById('game-status').style.color = '#ef4444';
            this.stopAuto();
        } else if (result.status === 'escaped') {
            document.getElementById('game-status').textContent = 'ESCAPED! 🎉';
            document.getElementById('game-status').style.color = '#22c55e';
            this.stopAuto();
        } else if (result.status === 'stuck') {
            document.getElementById('game-status').textContent = 'STUCK 😵';
            document.getElementById('game-status').style.color = '#f59e0b';
            this.stopAuto();
        }

        this.updateDisplay();
    }

    toggleAuto() {
        if (this.autoInterval) {
            this.stopAuto();
        } else {
            const speed = parseInt(document.getElementById('auto-speed').value) || 800;
            document.getElementById('btn-auto').textContent = '⏸️ Pause';
            document.getElementById('btn-auto').classList.remove('btn-success');
            document.getElementById('btn-auto').classList.add('btn-warning');

            this.autoInterval = setInterval(() => {
                if (!this.agent || !this.agent.alive || this.agent.hasGold && this.agent.returning && this.agent.pathHome.length === 0) {
                    this.stopAuto();
                    return;
                }
                this.step();
            }, speed);
        }
    }

    stopAuto() {
        if (this.autoInterval) {
            clearInterval(this.autoInterval);
            this.autoInterval = null;
        }
        document.getElementById('btn-auto').textContent = '▶️ Auto Run';
        document.getElementById('btn-auto').classList.remove('btn-warning');
        document.getElementById('btn-auto').classList.add('btn-success');
    }

    resetAgent() {
        if (!this.agent) return;

        const rows = this.agent.rows;
        const cols = this.agent.cols;
        const pitProb = this.agent.pitProb;

        // Keep same world layout, reset agent position
        const oldPits = this.agent.pits;
        const oldWumpus = this.agent.wumpus;
        const oldGold = this.agent.gold;

        this.agent = new WumpusAgent(rows, cols, pitProb);
        this.agent.pits = oldPits;
        this.agent.wumpus = oldWumpus;
        this.agent.gold = oldGold;
        this.agent.pos = { r: 1, c: 1 };
        this.agent.visited = new Set();
        this.agent.safe = new Set();
        this.agent.unsafe = new Set();
        this.agent.frontier = new Set();
        this.agent.hasGold = false;
        this.agent.alive = true;
        this.agent.moves = 0;
        this.agent.score = 0;
        this.agent.returning = false;
        this.agent.pathHome = [];
        this.agent.currentPercepts = { breeze: false, stench: false, glitter: false, bump: false };

        // Reset logic
        this.agent.logic = new WumpusLogic(rows, cols);
        this.agent.visit(1, 1);

        this.stopAuto();
        document.getElementById('game-status').textContent = 'Exploring';
        document.getElementById('game-status').style.color = '';
        document.getElementById('status-text').textContent = 'Agent reset to (1,1) with same world.';

        this.updateDisplay();
    }

    updateDisplay() {
        if (!this.agent) return;

        const state = this.agent.getState();
        state.rows = this.agent.rows;
        state.cols = this.agent.cols;

        // Render grid
        this.renderer.render(state);

        // Update percepts display
        this.updatePercepts(state.percepts);

        // Update metrics
        this.updateMetrics(state);

        // Update KB display
        this.updateKB(state.kb);

        // Update resolution log
        this.updateResolutionLog(state.resolutionLog);

        // Update mental map
        this.updateMentalMap(state);
    }

    updatePercepts(percepts) {
        const container = document.getElementById('percepts-display');
        container.innerHTML = '';

        if (!percepts || (!percepts.breeze && !percepts.stench && !percepts.glitter)) {
            container.innerHTML = '<div class="percept-item empty">No percepts at current location</div>';
            return;
        }

        if (percepts.breeze) {
            container.innerHTML += '<div class="percept-item breeze">💨 Breeze detected - Pit nearby!</div>';
        }
        if (percepts.stench) {
            container.innerHTML += '<div class="percept-item stench">👃 Stench detected - Wumpus nearby!</div>';
        }
        if (percepts.glitter) {
            container.innerHTML += '<div class="percept-item glitter">✨ Glitter! Gold is here!</div>';
        }
    }

    updateMetrics(state) {
        const kb = state.kb;
        document.getElementById('metric-resolution-steps').textContent = kb.resolutionSteps;
        document.getElementById('metric-kb-clauses').textContent = kb.clauses.length;
        document.getElementById('metric-cells-visited').textContent = state.visited.length;
        document.getElementById('metric-safe-deduced').textContent = state.safe.length;
    }

    updateKB(kb) {
        const container = document.getElementById('kb-display');

        if (!kb || kb.clauses.length === 0) {
            container.innerHTML = '<div class="kb-empty">KB is empty</div>';
            return;
        }

        let html = '';
        kb.clauses.forEach((clause, i) => {
            html += `<div class="kb-clause">${i + 1}. ${clause.toString()}</div>`;
        });
        container.innerHTML = html;

        // Auto-scroll to bottom
        container.scrollTop = container.scrollHeight;
    }

    updateResolutionLog(log) {
        const container = document.getElementById('resolution-log');

        if (!log || log.length === 0) {
            container.innerHTML = '<div class="log-empty">No inferences yet</div>';
            return;
        }

        let html = '';
        log.forEach(entry => {
            let className = 'log-entry';
            if (entry.includes('CONTRADICTION')) className += ' contradiction';
            else if (entry.includes('ASK')) className += ' resolution';
            else if (entry.includes('cannot be proven')) className += ' unsafe';

            html += `<div class="${className}">${entry}</div>`;
        });
        container.innerHTML = html;
        container.scrollTop = container.scrollHeight;
    }

    updateMentalMap(state) {
        const container = document.getElementById('mental-map');

        if (!state || !this.agent) {
            container.innerHTML = '<div class="mental-empty">No knowledge yet</div>';
            return;
        }

        let html = '';
        for (let r = this.agent.rows; r >= 1; r--) {
            let rowHtml = '<div class="mental-row">';
            for (let c = 1; c <= this.agent.cols; c++) {
                const key = `${r},${c}`;
                let cellClass = 'unknown';
                let content = '?';

                if (state.pos.r === r && state.pos.c === c) {
                    cellClass = 'agent';
                    content = 'A';
                } else if (state.visited.includes(key)) {
                    cellClass = 'visited';
                    content = '✓';
                } else if (state.safe.includes(key)) {
                    cellClass = 'safe';
                    content = 'S';
                } else if (state.unsafe.includes(key)) {
                    cellClass = 'unsafe';
                    content = 'X';
                }

                rowHtml += `<div class="mental-cell ${cellClass}">${content}</div>`;
            }
            rowHtml += '</div>';
            html += rowHtml;
        }

        container.innerHTML = html;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new WumpusApp();

    // Start with a default game
    window.app.newGame();
});
