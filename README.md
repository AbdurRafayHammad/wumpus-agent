# 🧠 Wumpus World - Dynamic Logic Agent

A web-based Knowledge-Based Agent that navigates a Wumpus World using **Propositional Logic** and **Resolution Refutation**. Built with vanilla JavaScript and HTML5 Canvas.

![Wumpus World](https://img.shields.io/badge/AI-Logic%20Agent-blue)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow)
![Resolution](https://img.shields.io/badge/Algorithm-Resolution%20Refutation-green)

## 🌐 Live Demo

**[View Live App](YOUR_VERCEL_URL_HERE)** ← Replace after deployment

## 📖 Overview

This project implements a complete Knowledge-Based Agent for the classic Wumpus World problem:

- **Dynamic Grid**: Configurable grid dimensions (4×4 to 12×12)
- **Propositional Logic KB**: Maintains a CNF Knowledge Base with logical rules
- **Resolution Refutation**: Automated theorem proving for safety checking
- **Real-time Visualization**: Canvas-based grid with color-coded cells
- **Inference Metrics**: Live tracking of resolution steps and KB growth

## 🎮 How It Works

### The Agent's Logic Engine

1. **Percept Processing**: When the agent moves to a cell, it receives percepts:
   - 💨 **Breeze** → Adjacent to a Pit
   - 👃 **Stench** → Adjacent to the Wumpus
   - ✨ **Glitter** → Gold is present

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

## 🚀 Quick Start

### Local Development
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/wumpus-world-logic-agent.git
cd wumpus-world-logic-agent

# Open in browser (no build step needed!)
open index.html
# or
python -m http.server 8000
```

### Deploy to Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Or use the **Vercel Git Integration**:
1. Push this repo to GitHub
2. Import project on [vercel.com](https://vercel.com)
3. Deploy automatically on every push!

## 📁 Project Structure

```
wumpus-world-logic-agent/
├── index.html          # Main HTML entry point
├── styles.css          # Complete UI styling
├── logic-engine.js     # Propositional Logic + Resolution Engine
├── renderer.js         # HTML5 Canvas grid renderer
├── app.js              # Main application controller
├── vercel.json         # Vercel deployment configuration
└── README.md           # This file
```

## 🧪 Algorithm Details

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

### Resolution Refutation Loop
```
function resolve(KB, query):
    clauses = KB ∪ {¬query}

    while true:
        new = []
        for each pair (Ci, Cj) in clauses:
            resolvent = resolvePair(Ci, Cj)

            if resolvent is empty:
                return CONTRADICTION_FOUND  // Query is TRUE

            if resolvent not in clauses ∪ new:
                new.add(resolvent)

        if new is empty:
            return NO_CONTRADICTION  // Query cannot be proven

        clauses = clauses ∪ new
```

## 🎨 Features

| Feature | Description |
|---------|-------------|
| 🗺️ Dynamic Grid | Set rows, columns, and pit probability |
| 🧠 Logic Engine | Full propositional logic with CNF |
| 🔍 Resolution | Automated refutation with step counter |
| 📊 Real-time Metrics | KB clauses, inference steps, visited cells |
| 🎨 Visual Grid | Color-coded: Safe(Green), Unknown(Gray), Visited(Blue), Hazard(Red) |
| 🤖 Agent Controls | Step-by-step or auto-run with speed control |
| 🗺️ Mental Map | Agent's internal knowledge visualization |

## 📝 Assignment Context

This project was developed as **Assignment 6** for an Artificial Intelligence course, demonstrating:
- Knowledge-Based Agent architecture
- Propositional Logic representation
- CNF conversion algorithms
- Resolution refutation theorem proving
- Interactive web-based visualization

## 👤 Author

**[Your Name]**
- GitHub: [@yourusername](https://github.com/yourusername)
- LinkedIn: [Your LinkedIn](https://linkedin.com/in/yourprofile)

## 📄 License

MIT License - feel free to use and modify!

---

⭐ Star this repo if you found it helpful!
