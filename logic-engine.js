
class Literal {
    constructor(name, negated = false) {
        this.name = name;        // e.g., "P_1_2", "W_2_3", "B_1_1"
        this.negated = negated;  // true if ¬name
    }

    toString() {
        return this.negated ? `¬${this.name}` : this.name;
    }

    negate() {
        return new Literal(this.name, !this.negated);
    }

    equals(other) {
        return other instanceof Literal && 
               this.name === other.name && 
               this.negated === other.negated;
    }

    contradicts(other) {
        return other instanceof Literal && 
               this.name === other.name && 
               this.negated !== other.negated;
    }

    clone() {
        return new Literal(this.name, this.negated);
    }
}

class Clause {
    constructor(literals = []) {
        this.literals = [...literals];  // Set of literals (disjunction)
    }

    add(literal) {
        // Check if literal already exists
        if (!this.literals.some(l => l.equals(literal))) {
            // Check if contradicting literal exists (tautology)
            if (this.literals.some(l => l.contradicts(literal))) {
                return false; // Tautology - clause is always true
            }
            this.literals.push(literal);
        }
        return true;
    }

    remove(literal) {
        this.literals = this.literals.filter(l => !l.equals(literal));
    }

    isEmpty() {
        return this.literals.length === 0;
    }

    contains(literal) {
        return this.literals.some(l => l.equals(literal));
    }

    toString() {
        if (this.isEmpty()) return "⊥ (Empty Clause - Contradiction)";
        if (this.literals.length === 1) return this.literals[0].toString();
        return "{" + this.literals.map(l => l.toString()).join(" ∨ ") + "}";
    }

    clone() {
        return new Clause(this.literals.map(l => l.clone()));
    }

    // Check if this clause subsumes another
    subsumes(other) {
        return this.literals.every(l1 => other.literals.some(l2 => l1.equals(l2)));
    }
}

// ==================== KNOWLEDGE BASE ====================

class KnowledgeBase {
    constructor() {
        this.clauses = [];        // CNF clauses
        this.facts = new Set();   // Known facts (unit clauses)
        this.resolutionSteps = 0;
        this.inferenceLog = [];
    }

    // Add a clause to KB (simplified if possible)
    tell(clause) {
        // Remove duplicate clauses
        const clauseStr = clause.toString();
        if (this.clauses.some(c => c.toString() === clauseStr)) return;

        // Check if subsumed by existing clause
        if (this.clauses.some(c => c.subsumes(clause))) return;

        // Remove clauses subsumed by new clause
        this.clauses = this.clauses.filter(c => !clause.subsumes(c));

        this.clauses.push(clause);

        // If unit clause, add to facts
        if (clause.literals.length === 1) {
            const lit = clause.literals[0];
            this.facts.add(lit.toString());
        }
    }

    // Convert implication to CNF and add
    tellImplication(antecedent, consequent) {
        // antecedent => consequent  ===  ¬antecedent ∨ consequent
        const clause = new Clause();

        // Handle antecedent (negate each literal and add)
        if (Array.isArray(antecedent)) {
            antecedent.forEach(lit => clause.add(lit.negate()));
        } else {
            clause.add(antecedent.negate());
        }

        // Handle consequent
        if (Array.isArray(consequent)) {
            consequent.forEach(lit => clause.add(lit));
        } else {
            clause.add(consequent);
        }

        this.tell(clause);
    }

    // Convert biconditional to CNF and add
    // A ⇔ B  ===  (A ⇒ B) ∧ (B ⇒ A)
    tellBiconditional(antecedent, consequent) {
        this.tellImplication(antecedent, consequent);
        this.tellImplication(consequent, antecedent);
    }

    // Ask if a literal is entailed (using resolution refutation)
    ask(query) {
        this.resolutionSteps = 0;

        // Negate the query
        const negatedQuery = new Clause([query.negate()]);

        // Create temporary KB with negated query
        const tempKB = new KnowledgeBase();
        this.clauses.forEach(c => tempKB.tell(c.clone()));
        tempKB.tell(negatedQuery);

        this.inferenceLog.push(`🔍 ASK: Is "${query.toString()}" true?`);
        this.inferenceLog.push(`   Negated query added: ${negatedQuery.toString()}`);

        // Resolution algorithm
        const result = this.resolve(tempKB);

        if (result.found) {
            this.inferenceLog.push(`✅ CONTRADICTION FOUND! "${query.toString()}" is PROVEN TRUE`);
            return { result: true, steps: this.resolutionSteps, log: this.inferenceLog };
        } else {
            this.inferenceLog.push(`❌ No contradiction. "${query.toString()}" cannot be proven.`);
            return { result: false, steps: this.resolutionSteps, log: this.inferenceLog };
        }
    }

    // Resolution refutation algorithm
       resolve(kb) {
        let clauses = kb.clauses.map(c => c.clone());
        let newClauses = [];
        const maxIterations = 500;
        const maxClauses = 300;  // NEW: prevent explosion

        for (let iteration = 0; iteration < maxIterations; iteration++) {
            let addedNew = false;

            for (let i = 0; i < clauses.length; i++) {
                if (clauses.length > maxClauses) {
                    this.inferenceLog.push(`   ⚠️ KB too large (${clauses.length} clauses), stopping resolution`);
                    return { found: false };
                }
                for (let j = i + 1; j < clauses.length; j++) {
                    const ci = clauses[i];
                    const cj = clauses[j];

                    for (let li of ci.literals) {
                        for (let lj of cj.literals) {
                            if (li.contradicts(lj)) {
                                this.resolutionSteps++;
                                const resolvent = new Clause();
                                ci.literals.forEach(l => { if (!l.equals(li)) resolvent.add(l.clone()); });
                                cj.literals.forEach(l => { if (!l.equals(lj)) resolvent.add(l.clone()); });

                                if (resolvent.isEmpty()) {
                                    this.inferenceLog.push(`   Step ${this.resolutionSteps}: CONTRADICTION!`);
                                    return { found: true, emptyClause: resolvent };
                                }

                                const resStr = resolvent.toString();
                                const exists = clauses.some(c => c.toString() === resStr) ||
                                               newClauses.some(c => c.toString() === resStr);

                                if (!exists && resolvent.literals.length > 0) {
                                    newClauses.push(resolvent);
                                    addedNew = true;
                                    if (this.resolutionSteps <= 20) {
                                        this.inferenceLog.push(`   Step ${this.resolutionSteps}: ${resolvent.toString()}`);
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (!addedNew) break;
            clauses = [...clauses, ...newClauses];
            newClauses = [];
        }

        return { found: false };
    }

    getStats() {
        return {
            clauses: this.clauses.length,
            facts: this.facts.size,
            resolutionSteps: this.resolutionSteps
        };
    }

    toString() {
        return this.clauses.map((c, i) => `${i + 1}. ${c.toString()}`).join("\n");
    }
}

// ==================== WUMPUS WORLD LOGIC RULES ====================

class WumpusLogic {
    constructor(rows, cols) {
        this.rows = rows;
        this.cols = cols;
        this.kb = new KnowledgeBase();
        this.setupRules();
    }

    // Generate cell name for pit/wumpus/breeze/stench
    static pit(r, c) { return new Literal(`P_${r}_${c}`); }
    static wumpus(r, c) { return new Literal(`W_${r}_${c}`); }
    static breeze(r, c) { return new Literal(`B_${r}_${c}`); }
    static stench(r, c) { return new Literal(`S_${r}_${c}`); }
    static safe(r, c) { return new Literal(`Safe_${r}_${c}`); }

    // Get adjacent cells
    getAdjacent(r, c) {
        const adj = [];
        const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        for (let [dr, dc] of directions) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 1 && nr <= this.rows && nc >= 1 && nc <= this.cols) {
                adj.push([nr, nc]);
            }
        }
        return adj;
    }

    // Setup initial rules for the grid
    setupRules() {
        // Rule: Each cell has at most one hazard (no pit and wumpus in same cell)
        for (let r = 1; r <= this.rows; r++) {
            for (let c = 1; c <= this.cols; c++) {
                // ¬(P_r,c ∧ W_r,c) === ¬P_r,c ∨ ¬W_r,c
                const clause = new Clause([
                    WumpusLogic.pit(r, c).negate(),
                    WumpusLogic.wumpus(r, c).negate()
                ]);
                this.kb.tell(clause);
            }
        }

        // Rule: Breeze ⇔ Adjacent Pit
        for (let r = 1; r <= this.rows; r++) {
            for (let c = 1; c <= this.cols; c++) {
                const adj = this.getAdjacent(r, c);
                const pitLits = adj.map(([ar, ac]) => WumpusLogic.pit(ar, ac));

                // B_r,c ⇔ (P_adj1 ∨ P_adj2 ∨ ...)
                this.kb.tellBiconditional(
                    WumpusLogic.breeze(r, c),
                    pitLits
                );
            }
        }

        // Rule: Stench ⇔ Adjacent Wumpus
        for (let r = 1; r <= this.rows; r++) {
            for (let c = 1; c <= this.cols; c++) {
                const adj = this.getAdjacent(r, c);
                const wumpusLits = adj.map(([ar, ac]) => WumpusLogic.wumpus(ar, ac));

                // S_r,c ⇔ (W_adj1 ∨ W_adj2 ∨ ...)
                this.kb.tellBiconditional(
                    WumpusLogic.stench(r, c),
                    wumpusLits
                );
            }
        }
    }

    // Add percept observation to KB
    addPercept(r, c, percepts) {
        // Tell KB what we observe
        if (percepts.breeze) {
            this.kb.tell(new Clause([WumpusLogic.breeze(r, c)]));
        } else {
            this.kb.tell(new Clause([WumpusLogic.breeze(r, c).negate()]));
        }

        if (percepts.stench) {
            this.kb.tell(new Clause([WumpusLogic.stench(r, c)]));
        } else {
            this.kb.tell(new Clause([WumpusLogic.stench(r, c).negate()]));
        }
    }

    // Check if a cell is safe using resolution
    isSafe(r, c) {
        // Ask: Is there NO pit at (r,c)?
        const noPit = this.kb.ask(WumpusLogic.pit(r, c).negate());

        // Ask: Is there NO wumpus at (r,c)?
        const noWumpus = this.kb.ask(WumpusLogic.wumpus(r, c).negate());

        return {
            safe: noPit.result && noWumpus.result,
            noPit: noPit.result,
            noWumpus: noWumpus.result,
            steps: noPit.steps + noWumpus.steps,
            log: [...noPit.log, ...noWumpus.log]
        };
    }

    // Check if cell definitely has a pit
    hasPit(r, c) {
        return this.kb.ask(WumpusLogic.pit(r, c));
    }

    // Check if cell definitely has wumpus
    hasWumpus(r, c) {
        return this.kb.ask(WumpusLogic.wumpus(r, c));
    }
}

// ==================== AGENT ====================

class WumpusAgent {
    constructor(rows, cols, pitProb = 0.2) {
        this.rows = rows;
        this.cols = cols;
        this.pitProb = pitProb;

        // Agent state
        this.pos = { r: 1, c: 1 };  // Start at bottom-left
        this.visited = new Set();
        this.safe = new Set();       // Proven safe cells
        this.unsafe = new Set();     // Proven unsafe cells
        this.frontier = new Set();   // Adjacent to visited, not yet checked

        // Game state
        this.pits = new Set();
        this.wumpus = null;
        this.gold = null;
        this.hasGold = false;
        this.alive = true;
        this.moves = 0;
        this.score = 0;

        // Logic engine
        this.logic = new WumpusLogic(rows, cols);

        // Percepts at current location
        this.currentPercepts = { breeze: false, stench: false, glitter: false, bump: false };

        // Path for returning home
        this.pathHome = [];
        this.returning = false;

        this.initializeWorld();
        this.visit(1, 1);
    }

    initializeWorld() {
        // Place pits randomly (not at start)
        for (let r = 1; r <= this.rows; r++) {
            for (let c = 1; c <= this.cols; c++) {
                if (r === 1 && c === 1) continue; // Never pit at start
                if (Math.random() < this.pitProb) {
                    this.pits.add(`${r},${c}`);
                }
            }
        }

        // Place wumpus randomly (not at start)
        let wumpusPlaced = false;
        while (!wumpusPlaced) {
            const wr = Math.floor(Math.random() * this.rows) + 1;
            const wc = Math.floor(Math.random() * this.cols) + 1;
            if (wr !== 1 || wc !== 1) {
                this.wumpus = { r: wr, c: wc };
                wumpusPlaced = true;
            }
        }

        // Place gold randomly (not at start)
        let goldPlaced = false;
        while (!goldPlaced) {
            const gr = Math.floor(Math.random() * this.rows) + 1;
            const gc = Math.floor(Math.random() * this.cols) + 1;
            if (gr !== 1 || gc !== 1) {
                this.gold = { r: gr, c: gc };
                goldPlaced = true;
            }
        }
    }

    getPercepts(r, c) {
        const percepts = { breeze: false, stench: false, glitter: false, bump: false };

        // Check adjacent cells for pits
        const adj = this.getAdjacent(r, c);
        for (let [ar, ac] of adj) {
            if (this.pits.has(`${ar},${ac}`)) percepts.breeze = true;
        }

        // Check adjacent for wumpus
        if (this.wumpus) {
            for (let [ar, ac] of adj) {
                if (ar === this.wumpus.r && ac === this.wumpus.c) percepts.stench = true;
            }
        }

        // Check for gold
        if (this.gold && r === this.gold.r && c === this.gold.c) {
            percepts.glitter = true;
        }

        return percepts;
    }

    getAdjacent(r, c) {
        const adj = [];
        const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        for (let [dr, dc] of directions) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 1 && nr <= this.rows && nc >= 1 && nc <= this.cols) {
                adj.push([nr, nc]);
            }
        }
        return adj;
    }

    visit(r, c) {
        const key = `${r},${c}`;
        this.visited.add(key);
        this.pos = { r, c };
        this.safe.add(key);
        this.frontier.delete(key);

        // Get percepts
        this.currentPercepts = this.getPercepts(r, c);

        // Add to KB
        this.logic.addPercept(r, c, this.currentPercepts);

        // Mark start as safe
        if (r === 1 && c === 1) {
            this.logic.kb.tell(new Clause([WumpusLogic.pit(r, c).negate()]));
            this.logic.kb.tell(new Clause([WumpusLogic.wumpus(r, c).negate()]));
        }

        // Update frontier
        const adj = this.getAdjacent(r, c);
        for (let [ar, ac] of adj) {
            const akey = `${ar},${ac}`;
            if (!this.visited.has(akey)) {
                this.frontier.add(akey);
            }
        }

        // Check if we found gold
        if (this.currentPercepts.glitter) {
            this.hasGold = true;
            this.score += 1000;
        }

        // Check if we died
        if (this.pits.has(key) || (this.wumpus && r === this.wumpus.r && c === this.wumpus.c)) {
            this.alive = false;
            this.score -= 1000;
        }

        this.moves++;
        this.score -= 1;
    }

    // Agent decides next move using logic inference
    think() {
        if (!this.alive) return null;

        // If we have gold, return home
        if (this.hasGold && !this.returning) {
            this.returning = true;
            this.pathHome = this.findPath(this.pos.r, this.pos.c, 1, 1);
        }

        if (this.returning && this.pathHome.length > 0) {
            const next = this.pathHome.shift();
            return { action: 'move', r: next.r, c: next.c };
        }

        if (this.returning && this.pathHome.length === 0) {
            // Reached home with gold!
            this.score += 500;
            return { action: 'climb' };
        }

        // Evaluate frontier cells for safety
        const candidates = [];
        for (let key of this.frontier) {
            const [fr, fc] = key.split(',').map(Number);

            // Use resolution to check safety
            const safety = this.logic.isSafe(fr, fc);

            if (safety.safe) {
                candidates.push({ r: fr, c: fc, priority: 1, safety });
            } else if (!safety.noPit && !safety.noWumpus) {
                // Unknown - risky but possible
                candidates.push({ r: fr, c: fc, priority: 3, safety });
            } else {
                // Known unsafe
                this.unsafe.add(key);
            }
        }

        // Sort by priority (safe first)
        candidates.sort((a, b) => a.priority - b.priority);

        if (candidates.length > 0) {
            const target = candidates[0];
            return { action: 'move', r: target.r, c: target.c, safety: target.safety };
        }

        // No safe moves - try to find path through known safe cells to unexplored
        return this.exploreSafely();
    }

    exploreSafely() {
        // Find a safe cell adjacent to frontier
        for (let key of this.safe) {
            const [sr, sc] = key.split(',').map(Number);
            const adj = this.getAdjacent(sr, sc);

            for (let [ar, ac] of adj) {
                const akey = `${ar},${ac}`;
                if (!this.visited.has(akey) && !this.unsafe.has(akey)) {
                    // Try to prove safety from this cell's perspective
                    const safety = this.logic.isSafe(ar, ac);
                    if (safety.safe) {
                        const path = this.findPath(this.pos.r, this.pos.c, sr, sc);
                        if (path.length > 0) {
                            const next = path[0];
                            return { action: 'move', r: next.r, c: next.c };
                        }
                    }
                }
            }
        }

        return null; // Stuck
    }

    findPath(fromR, fromC, toR, toC) {
        // BFS pathfinding through visited/safe cells
        const queue = [[{ r: fromR, c: fromC }]];
        const seen = new Set([`${fromR},${fromC}`]);

        while (queue.length > 0) {
            const path = queue.shift();
            const current = path[path.length - 1];

            if (current.r === toR && current.c === toC) {
                return path.slice(1); // Exclude starting position
            }

            const adj = this.getAdjacent(current.r, current.c);
            for (let [ar, ac] of adj) {
                const key = `${ar},${ac}`;
                if (!seen.has(key) && (this.safe.has(key) || this.visited.has(key))) {
                    seen.add(key);
                    queue.push([...path, { r: ar, c: ac }]);
                }
            }
        }

        return [];
    }

    step() {
        const decision = this.think();

        if (!decision) {
            return { status: 'stuck', message: 'Agent is stuck - no safe moves available' };
        }

        if (decision.action === 'move') {
            this.visit(decision.r, decision.c);

            if (!this.alive) {
                return { status: 'dead', message: 'Agent died!', percepts: this.currentPercepts };
            }

            return { 
                status: 'moved', 
                message: `Agent moved to (${decision.r}, ${decision.c})`,
                percepts: this.currentPercepts,
                safety: decision.safety
            };
        }

        if (decision.action === 'climb') {
            return { status: 'escaped', message: 'Agent escaped with gold!', score: this.score };
        }

        return { status: 'thinking', message: 'Agent is thinking...' };
    }

    getState() {
        return {
            pos: this.pos,
            visited: Array.from(this.visited),
            safe: Array.from(this.safe),
            unsafe: Array.from(this.unsafe),
            frontier: Array.from(this.frontier),
            percepts: this.currentPercepts,
            hasGold: this.hasGold,
            alive: this.alive,
            moves: this.moves,
            score: this.score,
            pits: Array.from(this.pits),
            wumpus: this.wumpus,
            gold: this.gold,
            kb: this.logic.kb,
            resolutionLog: this.logic.kb.inferenceLog
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WumpusAgent, WumpusLogic, KnowledgeBase, Literal, Clause };
}
