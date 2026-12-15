const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");

const defaultUrl = "http://3.135.191.80:3000/api/notes";
const portName = process.argv[2];
const apiUrl = process.argv[3] || defaultUrl;

if (!portName) {
    console.log("Usage: npm run gateway -- COM5 [API_URL]");
    process.exit(1);
}

function getScenario(hour) {
    if (hour >= 6 && hour < 11) return "morning";
    if (hour >= 11 && hour < 17) return "afternoon";
    if (hour >= 17 && hour < 22) return "evening";
    return "night";
}

function localDateTime(date) {
    const pad = value => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

const port = new SerialPort({ path: portName, baudRate: 9600 });
const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

port.on("open", () => console.log(`Reading Arduino on ${portName}.`));
port.on("error", error => console.error("Serial error:", error.message));

parser.on("data", async line => {
    try {
        const reading = JSON.parse(line.trim());
        const now = new Date();
        const response = await fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ...reading,
                played_at: localDateTime(now),
                scenario: getScenario(now.getHours())
            })
        });

        if (!response.ok) {
            console.error("Server rejected note:", await response.text());
            return;
        }

        console.log(`Saved ${reading.note_name}`);
    } catch (error) {
        console.error("Could not send note:", error.message);
    }
});
