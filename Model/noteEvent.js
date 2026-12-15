const { query } = require("./connection");

async function ensureTable() {
    await query(`
        CREATE TABLE IF NOT EXISTS note_events (
            note_event_id INT AUTO_INCREMENT PRIMARY KEY,
            note_name VARCHAR(3) NOT NULL,
            frequency_hz DECIMAL(7,2) NOT NULL,
            octave TINYINT NOT NULL,
            pot_value SMALLINT NOT NULL,
            device_elapsed_ms INT,
            played_at DATETIME NOT NULL,
            scenario VARCHAR(20) NOT NULL,
            is_simulated TINYINT(1) NOT NULL DEFAULT 0
        )
    `);
}

async function addNote(note) {
    return query(
        `INSERT INTO note_events
        (note_name, frequency_hz, octave, pot_value, device_elapsed_ms, played_at, scenario, is_simulated)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
        [note.note_name, note.frequency_hz, note.octave, note.pot_value,
            note.device_elapsed_ms, note.played_at, note.scenario]
    );
}

async function getSummary() {
    const notes = await query(
        "SELECT note_name, COUNT(*) AS total FROM note_events GROUP BY note_name ORDER BY note_name"
    );
    const scenarios = await query(
        "SELECT scenario, COUNT(*) AS total FROM note_events GROUP BY scenario ORDER BY scenario"
    );
    return { notes, scenarios };
}

async function getTimeline(scenario) {
    if (scenario === "all") {
        return query(
            "SELECT HOUR(played_at) AS hour, COUNT(*) AS total FROM note_events GROUP BY HOUR(played_at) ORDER BY hour"
        );
    }

    return query(
        "SELECT HOUR(played_at) AS hour, COUNT(*) AS total FROM note_events WHERE scenario = ? GROUP BY HOUR(played_at) ORDER BY hour",
        [scenario]
    );
}

async function getStaffData() {
    return query(
        "SELECT note_name, HOUR(played_at) AS hour, MINUTE(played_at) AS minute FROM note_events"
    );
}

module.exports = { ensureTable, addNote, getSummary, getTimeline, getStaffData };
