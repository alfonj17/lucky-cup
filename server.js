const express = require('express');
const path = require('path');
const admin = require('firebase-admin');

// Initialize Firebase Admin (Uses Google Cloud Default Credentials automatically)
admin.initializeApp();
const db = admin.firestore();

const app = express();
const port = process.env.PORT || 8080;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Initial Data (Backup) ---
const INITIAL_SCHEDULE = [
    {
        roundName: "Ronda 1",
        time: "11:15 - 11:27",
        matches: [
            { id: "r1-m1", p1: "Lucas", p2: "Alfon", p3: "Miguel", p4: "Alvarito", court: "PISTA 1 (Central)", scoreA: null, scoreB: null },
            { id: "r1-m2", p1: "Yago", p2: "Chito", p3: "Nico", p4: "Alex", court: "PISTA 2 (Media)", scoreA: null, scoreB: null },
            { id: "r1-m3", p1: "Chano", p2: "Fon", p3: "Isa", p4: "Pablo", court: "PISTA 3 (Caldera)", scoreA: null, scoreB: null }
        ]
    },
    {
        roundName: "Ronda 2",
        time: "11:30 - 11:42",
        matches: [
            { id: "r2-m1", p1: "Lucas", p2: "Pablo", p3: "Yago", p4: "Nico", court: "PISTA 1 (Central)", scoreA: null, scoreB: null },
            { id: "r2-m2", p1: "Alfon", p2: "Isa", p3: "Chito", p4: "Alex", court: "PISTA 2 (Media)", scoreA: null, scoreB: null },
            { id: "r2-m3", p1: "Miguel", p2: "Fon", p3: "Alvarito", p4: "Chano", court: "PISTA 3 (Caldera)", scoreA: null, scoreB: null }
        ]
    },
    {
        roundName: "Ronda 3",
        time: "11:45 - 11:57",
        matches: [
            { id: "r3-m1", p1: "Lucas", p2: "Chito", p3: "Miguel", p4: "Chano", court: "PISTA 1 (Central)", scoreA: null, scoreB: null },
            { id: "r3-m2", p1: "Alvarito", p2: "Nico", p3: "Fon", p4: "Pablo", court: "PISTA 2 (Media)", scoreA: null, scoreB: null },
            { id: "r3-m3", p1: "Alfon", p2: "Yago", p3: "Alex", p4: "Isa", court: "PISTA 3 (Caldera)", scoreA: null, scoreB: null }
        ]
    },
    {
        roundName: "Ronda 4",
        time: "12:12 - 12:24",
        matches: [
            { id: "r4-m1", p1: "Lucas", p2: "Alex", p3: "Alvarito", p4: "Fon", court: "PISTA 1 (Central)", scoreA: null, scoreB: null },
            { id: "r4-m2", p1: "Miguel", p2: "Isa", p3: "Nico", p4: "Chito", court: "PISTA 2 (Media)", scoreA: null, scoreB: null },
            { id: "r4-m3", p1: "Alfon", p2: "Pablo", p3: "Yago", p4: "Chano", court: "PISTA 3 (Caldera)", scoreA: null, scoreB: null }
        ]
    },
    {
        roundName: "Ronda 5",
        time: "12:27 - 12:39",
        matches: [
            { id: "r5-m1", p1: "Lucas", p2: "Nico", p3: "Alfon", p4: "Miguel", court: "PISTA 1 (Central)", scoreA: null, scoreB: null },
            { id: "r5-m2", p1: "Alvarito", p2: "Isa", p3: "Yago", p4: "Fon", court: "PISTA 2 (Media)", scoreA: null, scoreB: null },
            { id: "r5-m3", p1: "Chito", p2: "Pablo", p3: "Alex", p4: "Chano", court: "PISTA 3 (Caldera)", scoreA: null, scoreB: null }
        ]
    },
    {
        roundName: "Ronda 6",
        time: "12:42 - 12:54",
        matches: [
            { id: "r6-m1", p1: "Lucas", p2: "Isa", p3: "Chano", p4: "Nico", court: "PISTA 1 (Central)", scoreA: null, scoreB: null },
            { id: "r6-m2", p1: "Alfon", p2: "Fon", p3: "Miguel", p4: "Alex", court: "PISTA 2 (Media)", scoreA: null, scoreB: null },
            { id: "r6-m3", p1: "Alvarito", p2: "Yago", p3: "Chito", p4: "Pablo", court: "PISTA 3 (Caldera)", scoreA: null, scoreB: null }
        ]
    }
];

// Logging Request
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Serve images publicly (before auth)
app.use('/images', express.static(path.join(__dirname, 'images')));

// GET /login - Serve the login page
app.get('/login', (req, res) => {
    const cookieHeader = req.headers.cookie || "";
    if (cookieHeader.includes("auth=true")) {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, 'login.html'));
});

// POST /login - Handle credentials
app.post('/login', (req, res) => {
    const { user, pass } = req.body;
    if (user === 'bolita' && pass === 'lucas30') {
        console.log(`[Auth] User ${user} logged in`);
        res.cookie('auth', 'true', { httpOnly: true, maxAge: 900000 }); // 15 min
        res.sendStatus(200);
    } else {
        console.log(`[Auth] Failed login attempt for ${user}`);
        res.sendStatus(401);
    }
});

// Middleware to check authentication for all other routes
app.use((req, res, next) => {
    const cookieHeader = req.headers.cookie || "";
    if (cookieHeader.includes("auth=true")) {
        next();
    } else {
        // If it's an API call, send 401 so the client can handle it
        if (req.path.startsWith('/api/')) {
            res.status(401).json({ error: 'Unauthorized' });
        } else {
            // Otherwise (browser visiting /), redirect to login
            res.redirect('/login');
        }
    }
});

// --- API ROUTES (Protected) ---

// Get Data
app.get('/api/data', async (req, res) => {
    try {
        const doc = await db.collection('tournament').doc('luckycup').get();
        if (!doc.exists) {
            // First time run: Initialize DB
            await db.collection('tournament').doc('luckycup').set({ schedule: INITIAL_SCHEDULE });
            return res.json(INITIAL_SCHEDULE);
        }
        res.json(doc.data().schedule);
    } catch (e) {
        console.error("Firestore Error:", e);
        res.status(500).json({ error: e.message });
    }
});

// Update Score
app.post('/api/score', async (req, res) => {
    const { matchId, scoreA, scoreB } = req.body;

    try {
        const ref = db.collection('tournament').doc('luckycup');

        // Transaction to ensure atomic updates
        await db.runTransaction(async (t) => {
            const doc = await t.get(ref);
            let schedule = [];

            if (!doc.exists) {
                schedule = INITIAL_SCHEDULE;
            } else {
                schedule = doc.data().schedule;
            }

            // Find match and update
            let found = false;
            schedule.forEach(round => {
                const match = round.matches.find(m => m.id === matchId);
                if (match) {
                    match.scoreA = scoreA;
                    match.scoreB = scoreB;
                    found = true;
                }
            });

            if (found) {
                t.set(ref, { schedule });
            }
        });

        res.sendStatus(200);
    } catch (e) {
        console.error("Firestore Update Error:", e);
        res.status(500).send(e.message);
    }
});

// Serve frontend
app.use(express.static(path.join(__dirname)));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
    console.log(`Lucky Cup server running on port ${port}`);
});
