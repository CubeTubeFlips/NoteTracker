require("dotenv").config();

const { query, closeConnection } = require("../Model/connection");
const { ensureTable } = require("../Model/noteEvent");

const notes = [
    ["C3", 130.81, 3],
    ["D3", 146.83, 3],
    ["E3", 164.81, 3],
    ["F3", 174.61, 3],
    ["G3", 196.00, 3],
    ["A3", 220.00, 3],
    ["B3", 246.94, 3],
    ["C4", 261.63, 4]
];

const scenarios = [
    { name: "morning", hours: [6, 7, 8, 9, 10] },
    { name: "afternoon", hours: [11, 12, 13, 14, 15, 16] },
    { name: "evening", hours: [17, 18, 19, 20, 21] },
    { name: "night", hours: [22, 23, 0, 1, 2, 3, 4, 5] }
];

function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function weightedHour(scenario) {
    const weights = {
        morning: [6, 7, 7, 8, 8, 8, 8, 9, 9, 9, 10, 10],
        afternoon: [11, 11, 12, 12, 12, 13, 13, 14, 14, 14, 15, 15, 16],
        evening: [17, 18, 18, 19, 19, 19, 20, 20, 21],
        night: [22, 22, 22, 22, 22, 22, 22, 22, 22, 23, 23, 23, 23, 23, 23, 23, 23, 0, 0, 0, 1, 1]
    };
    return randomItem(weights[scenario.name]);
}

function makeDate(scenario, index) {
    const date = new Date();
    date.setDate(date.getDate() - (index % 7));
    date.setHours(weightedHour(scenario));
    date.setMinutes(Math.floor(Math.random() * 60));
    date.setSeconds(Math.floor(Math.random() * 60));
    date.setMilliseconds(0);

    const pad = value => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

let previousNote = 0;

function makeNote() {
    if (Math.random() < 0.18) {
        return notes[previousNote];
    }

    previousNote = Math.floor(Math.random() * notes.length);
    return notes[previousNote];
}

async function main() {
    try {
        await ensureTable();
        await query("DELETE FROM note_events WHERE is_simulated = 1");

        let inserted = 0;

        for (const scenario of scenarios) {
            for (let start = 0; start < 1250; start += 200) {
                const count = Math.min(200, 1250 - start);
                const placeholders = Array(count).fill("(?, ?, ?, 512, NULL, ?, ?, 1)").join(",");
                const values = [];

                for (let i = start; i < start + count; i++) {
                    const note = makeNote();
                    values.push(note[0], note[1], note[2], makeDate(scenario, i), scenario.name);
                }

                await query(
                    `INSERT INTO note_events
                    (note_name, frequency_hz, octave, pot_value, device_elapsed_ms, played_at, scenario, is_simulated)
                    VALUES ${placeholders}`,
                    values
                );
                inserted += count;
            }
            console.log(`${scenario.name}: 1,250 sample notes`);
        }
        console.log(`Added ${inserted} simulated note events.`);
    } finally {
        await closeConnection();
    }
}

main().catch(error => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
});
