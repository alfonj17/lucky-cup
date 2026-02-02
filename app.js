// --- 1. Data Models ---

const PLAYERS = [
    "Lucas", "Alfon", "Miguel", "Alvarito",
    "Yago", "Chito", "Nico", "Alex",
    "Chano", "Fon", "Isa", "Pablo"
];

// --- 2. State Management ---

let scheduleState = []; // Will be loaded from server // Initial Schedule Data (The layout of the tournament)

// Fetch data from server (Single Source of Truth)
async function fetchData() {
    try {
        const res = await fetch('/api/data');
        if (res.status === 401) {
            window.location.href = '/login';
            return;
        }
        const data = await res.json();

        // Only re-render if data changed significantly? 
        // For simplicity, re-render always is fine for this size app
        scheduleState = data;
        renderMatches();
        renderLeaderboard();
    } catch (e) {
        console.error("Error fetching data:", e);
    }
}

// Push update to server
async function sendScoreUpdate(matchId, scoreA, scoreB) {
    try {
        await fetch('/api/score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ matchId, scoreA, scoreB })
        });
        // Immediately fetch validation
        fetchData();
    } catch (e) {
        console.error("Error saving score:", e);
        alert("Error al guardar. Comprueba tu conexión.");
    }
}

// --- 3. UI Logic ---

const roundsListEl = document.getElementById('rounds-list');
const leaderboardBodyEl = document.getElementById('leaderboard-body');
const scoreModal = document.getElementById('score-modal');
const closeModalBtn = document.querySelector('.close-modal');
const saveScoreBtn = document.getElementById('save-score-btn');

// Modal Elements
const modalTeam1 = document.getElementById('modal-team1');
const modalTeam2 = document.getElementById('modal-team2');
const score1Input = document.getElementById('score1');
const score2Input = document.getElementById('score2');

let currentMatchId = null;

function init() {
    // Initial fetch
    fetchData();

    // Poll every 5 seconds for sync
    setInterval(fetchData, 5000);

    setupEventListeners();
}

function setupEventListeners() {
    // Tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });

    // Close Modal
    closeModalBtn.addEventListener('click', () => {
        scoreModal.classList.add('hidden');
    });

    window.addEventListener('click', (e) => {
        if (e.target === scoreModal) {
            scoreModal.classList.add('hidden');
        }
    });

    // Save Score
    saveScoreBtn.addEventListener('click', () => {
        if (!currentMatchId) return;

        const val1 = score1Input.value.trim();
        const val2 = score2Input.value.trim();

        if (val1 === '' || val2 === '') {
            alert("Por favor, introduce ambos resultados.");
            return;
        }

        // Optimistic UI update could be done here, but let's rely on server for consistency
        sendScoreUpdate(currentMatchId, parseInt(val1), parseInt(val2));
        scoreModal.classList.add('hidden');
    });

    // Delete Score
    document.getElementById('delete-score-btn').addEventListener('click', () => {
        if (!currentMatchId) return;

        if (confirm("¿Seguro que quieres borrar este resultado?")) {
            sendScoreUpdate(currentMatchId, null, null);
            scoreModal.classList.add('hidden');
        }
    });
}

function renderMatches() {
    roundsListEl.innerHTML = '';

    if (scheduleState.length === 0) {
        roundsListEl.innerHTML = '<div style="text-align:center; padding:20px;">Cargando partidos...</div>';
        return;
    }

    scheduleState.forEach(round => {
        const roundEl = document.createElement('div');
        roundEl.className = 'round-section';

        roundEl.innerHTML = `
            <div class="round-header">
                <span>${round.roundName}</span>
                <span>${round.time}</span>
            </div>
        `;

        round.matches.forEach(match => {
            const isPlayed = match.scoreA !== null && match.scoreB !== null;
            const card = document.createElement('div');
            card.className = `match-card ${isPlayed ? 'played' : ''}`;
            card.dataset.id = match.id;

            card.innerHTML = `
                <div class="match-info">
                    <span class="match-location">${match.court}</span>
                    <div class="team-row">
                        <div class="vs-col">VS</div>
                        <span>${match.p1} / ${match.p2}</span>
                    </div>
                    <div class="team-row">
                        <div class="vs-col">VS</div>
                        <span>${match.p3} / ${match.p4}</span>
                    </div>
                </div>
                <div class="score-display ${!isPlayed ? 'empty' : ''}">
                    ${isPlayed ? `${match.scoreA} - ${match.scoreB}` : '-'}
                </div>
            `;

            card.addEventListener('click', () => openScoreModal(match));
            roundEl.appendChild(card);
        });

        roundsListEl.appendChild(roundEl);
    });
}

function openScoreModal(match) {
    currentMatchId = match.id;
    modalTeam1.textContent = `${match.p1} / ${match.p2}`;
    modalTeam2.textContent = `${match.p3} / ${match.p4}`;

    score1Input.value = match.scoreA !== null ? match.scoreA : '';
    score2Input.value = match.scoreB !== null ? match.scoreB : '';

    scoreModal.classList.remove('hidden');
    score1Input.focus();
}

function renderLeaderboard() {
    const stats = {};

    // Initialize players
    PLAYERS.forEach(player => {
        stats[player] = { name: player, played: 0, won: 0, lost: 0, draw: 0, gamesWon: 0, gamesLost: 0, points: 0 };
    });

    if (scheduleState.length === 0) return;

    scheduleState.forEach(round => {
        round.matches.forEach(m => {
            if (m.scoreA !== null && m.scoreB !== null) {
                const teamA = [m.p1, m.p2];
                const teamB = [m.p3, m.p4];

                // Update Games
                teamA.forEach(p => {
                    stats[p].played++;
                    stats[p].gamesWon += m.scoreA;
                    stats[p].gamesLost += m.scoreB;
                });
                teamB.forEach(p => {
                    stats[p].played++;
                    stats[p].gamesWon += m.scoreB;
                    stats[p].gamesLost += m.scoreA;
                });

                // Update Points (3 win, 1 draw, 0 loss)
                if (m.scoreA > m.scoreB) {
                    teamA.forEach(p => { stats[p].won++; stats[p].points += 3; });
                    teamB.forEach(p => { stats[p].lost++; });
                } else if (m.scoreB > m.scoreA) {
                    teamB.forEach(p => { stats[p].won++; stats[p].points += 3; });
                    teamA.forEach(p => { stats[p].lost++; });
                } else {
                    teamA.forEach(p => { stats[p].draw++; stats[p].points += 1; });
                    teamB.forEach(p => { stats[p].draw++; stats[p].points += 1; });
                }
            }
        });
    });

    // Sort: Points > Games Diff > Games Won
    const sortedPlayers = Object.values(stats).sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        const diffA = a.gamesWon - a.gamesLost;
        const diffB = b.gamesWon - b.gamesLost;
        if (diffB !== diffA) return diffB - diffA;
        return b.gamesWon - a.gamesWon;
    });

    leaderboardBodyEl.innerHTML = '';
    sortedPlayers.forEach((p, index) => {
        const tr = document.createElement('tr');
        const diff = p.gamesWon - p.gamesLost;
        const diffStr = diff > 0 ? `+${diff}` : diff;

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${p.name}</td>
            <td>${p.played}</td>
            <td>${diffStr}</td>
            <td>${p.points}</td>
        `;
        leaderboardBodyEl.appendChild(tr);
    });
}

// Start
init();
