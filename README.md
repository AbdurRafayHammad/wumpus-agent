#  Wumpus World - Dynamic Logic Agent

A web-based Knowledge-Based Agent that navigates a Wumpus World using **Propositional Logic** and **Resolution Refutation**. Built with vanilla JavaScript and HTML5 Canvas.


##  Live Demo
https://wumpus-agent-ehkfcdm9j-abdurrafayhammads-projects.vercel.app/
##  Overview

This project implements a complete Knowledge-Based Agent for the classic Wumpus World problem:

- **Dynamic Grid**: Configurable grid dimensions (4×4 to 12×12)
- **Propositional Logic KB**: Maintains a CNF Knowledge Base with logical rules
- **Resolution Refutation**: Automated theorem proving for safety checking
- **Real-time Visualization**: Canvas-based grid with color-coded cells
- **Inference Metrics**: Live tracking of resolution steps and KB growth

##  How It Works

### The Agent's Logic Engine

1. **Percept Processing**: When the agent moves to a cell, it receives percepts:
   -  **Breeze** → Adjacent to a Pit
   -  **Stench** → Adjacent to the Wumpus
   -  **Glitter** → Gold is present

2. **Knowledge Base (CNF)**: Each percept generates logical rules:
   ```
   B_1,1 ⇔ P_1,2 ∨ P_2,1
   S_1,1 ⇔ W_1,2 ∨ W_2,1
   ```

3. **Resolution Refutation**: Before moving to an unvisited cell, the agent:
   - Negates the safety query: `¬(¬P_x,y ∧ ¬W_x,y)`
   - Adds it to the KB
   - Resolves clauses until contradiction (empty clause) is found
   - If contradiction → cell is **SAFE** ✅
   - If no contradiction → status **UNKNOWN** ❓


##  Project Structure

```
wumpus-world-logic-agent/
├── index.html          # Main HTML entry point
├── styles.css          # Complete UI styling
├── logic-engine.js     # Propositional Logic + Resolution Engine
├── renderer.js         # HTML5 Canvas grid renderer
├── app.js              # Main application controller
├── vercel.json         # Vercel deployment configuration
└── README.md           
```

##  Algorithm Details

### CNF Conversion
The engine converts logical rules to Conjunctive Normal Form:

```
Biconditional:  B_1,1 ⇔ (P_1,2 ∨ P_2,1)
                ↓
Implications:   B_1,1 ⇒ (P_1,2 ∨ P_2,1)
                (P_1,2 ∨ P_2,1) ⇒ B_1,1
                ↓
CNF Clauses:    ¬B_1,1 ∨ P_1,2 ∨ P_2,1
                ¬P_1,2 ∨ B_1,1
                ¬P_2,1 ∨ B_1,1
```


##  Features

| Feature | Description |
|---------|-------------|
|  Dynamic Grid | Set rows, columns, and pit probability |
|  Logic Engine | Full propositional logic with CNF |
|  Resolution | Automated refutation with step counter |
|  Real-time Metrics | KB clauses, inference steps, visited cells |
|  Visual Grid | Color-coded: Safe(Green), Unknown(Gray), Visited(Blue), Hazard(Red) |
|  Agent Controls | Step-by-step or auto-run with speed control |
|  Mental Map | Agent's internal knowledge visualization |


