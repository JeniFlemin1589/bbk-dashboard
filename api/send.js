const Pusher = require("pusher");

const pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER,
    useTLS: true,
});

module.exports = async function handler(req, res) {
    // Allow CORS for external API calls (n8n, Postman, etc.)
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }

    if (req.method !== "POST") {
        return res.status(405).json({ message: "Method Not Allowed. Use POST." });
    }

    const data = req.body;

    if (!data || Object.keys(data).length === 0) {
        return res.status(400).json({ status: "error", message: "Empty body. Send JSON data." });
    }

    try {
        await pusher.trigger("bbk-monitor", "data-received", data);
        return res.status(200).json({ status: "success", message: "Data pushed to dashboard" });
    } catch (error) {
        console.error("Pusher Error:", error);
        return res.status(500).json({ status: "error", message: "Failed to push data" });
    }
};
