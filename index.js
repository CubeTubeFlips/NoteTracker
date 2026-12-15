require("dotenv").config();

const express = require("express");
const path = require("path");
const { ensureTable, addNote, getSummary, getTimeline, getStaffData } = require("./Model/noteEvent");
const { sendSMS } = require("./Model/twilio");

const app = express();
const port = Number(process.env.PORT) || 3000;
const scenarios = ["morning", "afternoon", "evening", "night"];
const NOTE_LIMIT = 10;
const ALERT_COOLDOWN = 5 * 60 * 1000;

let notesSinceAlert = 0;
let lastAlertTime = 0;
let alertInProgress = false;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post("/api/notes", async (req, res) => {
    const body = req.body || {};
    const { note_name, frequency_hz, octave, pot_value, device_elapsed_ms, played_at, scenario } = body;

    const validNote = typeof note_name === "string" &&
        ["C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4"].includes(note_name);
    const validFrequency = Number.isFinite(Number(frequency_hz)) && Number(frequency_hz) > 0;
    const validOctave = validNote && [3, 4, 5].includes(Number(octave)) && Number(note_name.slice(-1)) === Number(octave);
    const validPot = pot_value !== null && pot_value !== undefined && Number.isInteger(Number(pot_value)) && Number(pot_value) >= 0 && Number(pot_value) <= 1023;
    const validTime = typeof played_at === "string" && !Number.isNaN(Date.parse(played_at.replace(" ", "T")));
    const validScenario = scenarios.includes(scenario);

    if (!validNote || !validFrequency || !validOctave || !validPot || !validTime || !validScenario) {
        return res.status(400).json({ message: "Invalid note data." });
    }

    try {
        await addNote({
            note_name,
            frequency_hz: Number(frequency_hz),
            octave: Number(octave),
            pot_value: Number(pot_value),
            device_elapsed_ms: Number.isInteger(Number(device_elapsed_ms)) ? Number(device_elapsed_ms) : null,
            played_at: played_at.replace("T", " ").replace(/Z$/, "").slice(0, 19),
            scenario
        });

        notesSinceAlert++;

        if (notesSinceAlert >= NOTE_LIMIT && !alertInProgress && Date.now() - lastAlertTime >= ALERT_COOLDOWN) {
            alertInProgress = true;
            notesSinceAlert = 0;

            sendSMS(process.env.MY_PHONE_NUMBER, "NoteTrack has recorded 10 new notes.")
                .then(() => lastAlertTime = Date.now())
                .catch(error => console.error("SMS error:", error.message))
                .finally(() => alertInProgress = false);
        }

        res.status(201).json({ message: "Note saved." });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Could not save the note." });
    }
});

app.get("/api/notes/summary", async (req, res) => {
    try {
        res.json(await getSummary());
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Could not load note data." });
    }
});

app.get("/api/notes/timeline", async (req, res) => {
    const scenario = req.query.scenario || "all";

    if (scenario !== "all" && !scenarios.includes(scenario)) {
        return res.status(400).json({ message: "Unknown scenario." });
    }

    try {
        res.json(await getTimeline(scenario));
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Could not load the timeline." });
    }
});

app.get("/api/notes/staff", async (req, res) => {
    try {
        res.json(await getStaffData());
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Could not load the pitch map." });
    }
});

ensureTable()
    .then(() => {
        app.listen(port, "0.0.0.0", () => {
            console.log(`NoteTrack is running on port ${port}.`);
        });
    })
    .catch(error => {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    });
