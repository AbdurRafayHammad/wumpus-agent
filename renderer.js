/**
 * Wumpus World Canvas Renderer
 */

class WumpusRenderer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);

        if (!this.canvas) {
            console.error("Canvas not found!");
            return;
        }

        this.ctx = this.canvas.getContext('2d');
        this.cellSize = 60;
        this.padding = 20;
        this.gridOffset = { x: 0, y: 0 };
    }

    resize(rows, cols) {
        const maxWidth = Math.min(window.innerWidth - 700, 800);
        const maxHeight = Math.min(window.innerHeight - 200, 700);

        this.cellSize = Math.min(
            Math.floor((maxWidth - 2 * this.padding) / cols),
            Math.floor((maxHeight - 2 * this.padding) / rows),
            80
        );

        this.canvas.width = cols * this.cellSize + 2 * this.padding;
        this.canvas.height = rows * this.cellSize + 2 * this.padding;

        this.gridOffset = {
            x: this.padding,
            y: this.padding
        };
    }

    toCanvas(r, c) {
        return {
            x: this.gridOffset.x + (c - 1) * this.cellSize,
            y: this.gridOffset.y + (this.rows - r) * this.cellSize
        };
    }

    render(state) {
        if (!this.ctx) return;

        this.rows = state.rows || 6;
        this.cols = state.cols || 6;

        this.resize(this.rows, this.cols);

        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        for (let r = 1; r <= this.rows; r++) {
            for (let c = 1; c <= this.cols; c++) {
                this.drawCell(r, c, state);
            }
        }

        this.drawGridLines();
        this.drawCoordinates();

        if (state.pos) {
            this.drawAgent(state.pos.r, state.pos.c, state.alive);
        }

        if (state.percepts && state.pos) {
            this.drawPercepts(state.pos.r, state.pos.c, state.percepts);
        }
    }

    drawCell(r, c, state) {
        const pos = this.toCanvas(r, c);
        const key = `${r},${c}`;

        let fillStyle = '#334155';
        let strokeStyle = '#475569';

        if (state.visited && state.visited.includes(key)) {
            fillStyle = '#0c4a6e';
            strokeStyle = '#0284c7';
        }

        if (state.safe && state.safe.includes(key)) {
            fillStyle = '#14532d';
            strokeStyle = '#16a34a';
        }

        if (state.unsafe && state.unsafe.includes(key)) {
            fillStyle = '#450a0a';
            strokeStyle = '#dc2626';
        }

        this.ctx.fillStyle = fillStyle;
        this.ctx.fillRect(pos.x, pos.y, this.cellSize, this.cellSize);

        this.ctx.strokeStyle = strokeStyle;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(pos.x, pos.y, this.cellSize, this.cellSize);

        // ✅ FIXED safety checks
        if (state.pits && state.pits.includes(key)) {
            if (!state.alive || (state.visited && state.visited.includes(key))) {
                this.drawPit(r, c);
            }
        }

        if (state.wumpus && r === state.wumpus.r && c === state.wumpus.c) {
            if (!state.alive || (state.visited && state.visited.includes(key))) {
                this.drawWumpus(r, c);
            }
        }

        // ✅ FIXED GOLD BUG HERE
        if (state.gold && r === state.gold.r && c === state.gold.c) {
            if (state.hasGold || (state.visited && state.visited.includes(key))) {
                this.drawGold(r, c);
            }
        }

        if (state.visited && state.visited.includes(key)) {
            const cellPercepts = this.calculatePercepts(r, c, state);
            this.drawCellPercepts(r, c, cellPercepts);
        }
    }

    calculatePercepts(r, c, state) {
        const percepts = { breeze: false, stench: false };
        const adj = [[r, c+1], [r, c-1], [r+1, c], [r-1, c]];

        for (let [ar, ac] of adj) {
            if (ar < 1 || ar > this.rows || ac < 1 || ac > this.cols) continue;
            const akey = `${ar},${ac}`;
            if (state.pits && state.pits.includes(akey)) percepts.breeze = true;
            if (state.wumpus && ar === state.wumpus.r && ac === state.wumpus.c) percepts.stench = true;
        }

        return percepts;
    }

    drawCellPercepts(r, c, percepts) {
        const pos = this.toCanvas(r, c);

        if (percepts.breeze) {
            this.ctx.font = `14px Arial`;
            this.ctx.fillText('💨', pos.x + 4, pos.y + 14);
        }

        if (percepts.stench) {
            this.ctx.font = `14px Arial`;
            this.ctx.fillText('👃', pos.x + this.cellSize - 18, pos.y + 14);
        }
    }

    drawPit(r, c) {
        const pos = this.toCanvas(r, c);
        const cx = pos.x + this.cellSize / 2;
        const cy = pos.y + this.cellSize / 2;

        this.ctx.beginPath();
        this.ctx.arc(cx, cy, this.cellSize * 0.3, 0, Math.PI * 2);
        this.ctx.fillStyle = '#1a0505';
        this.ctx.fill();
        this.ctx.strokeStyle = '#ef4444';
        this.ctx.stroke();
    }

    drawWumpus(r, c) {
        const pos = this.toCanvas(r, c);
        const cx = pos.x + this.cellSize / 2;
        const cy = pos.y + this.cellSize / 2;

        this.ctx.beginPath();
        this.ctx.arc(cx, cy, this.cellSize * 0.35, 0, Math.PI * 2);
        this.ctx.fillStyle = '#7c2d12';
        this.ctx.fill();
        this.ctx.strokeStyle = '#ea580c';
        this.ctx.stroke();
    }

    drawGold(r, c) {
        const pos = this.toCanvas(r, c);
        const cx = pos.x + this.cellSize / 2;
        const cy = pos.y + this.cellSize / 2;

        this.ctx.beginPath();
        this.ctx.arc(cx, cy, this.cellSize * 0.25, 0, Math.PI * 2);
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.fill();
    }

    drawAgent(r, c, alive) {
        const pos = this.toCanvas(r, c);
        const cx = pos.x + this.cellSize / 2;
        const cy = pos.y + this.cellSize / 2;

        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy - 20);
        this.ctx.lineTo(cx - 20, cy + 10);
        this.ctx.lineTo(cx + 20, cy + 10);
        this.ctx.closePath();

        this.ctx.fillStyle = alive ? '#fbbf24' : '#64748b';
        this.ctx.fill();
    }

    drawPercepts(r, c, percepts) {
        const pos = this.toCanvas(r, c);

        if (percepts.glitter) {
            this.ctx.fillText('✨', pos.x + this.cellSize / 2, pos.y - 10);
        }
    }

    drawGridLines() {
        this.ctx.strokeStyle = '#475569';

        for (let r = 0; r <= this.rows; r++) {
            const y = this.gridOffset.y + r * this.cellSize;
            this.ctx.beginPath();
            this.ctx.moveTo(this.gridOffset.x, y);
            this.ctx.lineTo(this.gridOffset.x + this.cols * this.cellSize, y);
            this.ctx.stroke();
        }

        for (let c = 0; c <= this.cols; c++) {
            const x = this.gridOffset.x + c * this.cellSize;
            this.ctx.beginPath();
            this.ctx.moveTo(x, this.gridOffset.y);
            this.ctx.lineTo(x, this.gridOffset.y + this.rows * this.cellSize);
            this.ctx.stroke();
        }
    }

    drawCoordinates() {
        this.ctx.fillStyle = '#64748b';
        this.ctx.font = `12px monospace`;

        for (let c = 1; c <= this.cols; c++) {
            const x = this.gridOffset.x + (c - 1) * this.cellSize + this.cellSize / 2;
            this.ctx.fillText(c.toString(), x, this.gridOffset.y - 5);
        }

        for (let r = 1; r <= this.rows; r++) {
            const y = this.gridOffset.y + (this.rows - r) * this.cellSize + this.cellSize / 2;
            this.ctx.fillText(r.toString(), this.gridOffset.x - 10, y);
        }
    }
}