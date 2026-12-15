const twilio = require("twilio");

let client;

async function sendSMS(to, body) {
    if (!client) {
        client = twilio(
            process.env.TWILIO_ACCOUNT_SID,
            process.env.TWILIO_AUTH_TOKEN
        );
    }

    const message = await client.messages.create({
        body,
        from: process.env.TWILIO_PHONE_NUMBER,
        to
    });

    console.log("SMS submitted:", message.sid);
    return message.sid;
}

module.exports = { sendSMS };
