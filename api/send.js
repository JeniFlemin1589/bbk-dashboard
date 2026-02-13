const Pusher = require("pusher");

const pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER,
    useTLS: true,
});

// Pusher has a 10KB limit per message.
// This function trims large string values to fit within the limit.
function trimPayload(data, maxSize = 9000) {
    const str = JSON.stringify(data);
    if (str.length <= maxSize) return data; // Already fits

    // Deep clone & trim large strings
    function trimObj(obj) {
        if (obj === null || obj === undefined) return obj;
        if (typeof obj === "string") {
            return obj.length > 200 ? obj.substring(0, 200) + "... [trimmed]" : obj;
        }
        if (Array.isArray(obj)) {
            // Keep max 5 array items
            return obj.slice(0, 5).map(trimObj);
        }
        if (typeof obj === "object") {
            const trimmed = {};
            for (const [key, val] of Object.entries(obj)) {
                trimmed[key] = trimObj(val);
            }
            return trimmed;
        }
        return obj; // numbers, booleans, etc.
    }

    return trimObj(data);
}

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
        const safeData = trimPayload(data);
        await pusher.trigger("bbk-monitor", "data-received", safeData);
        return res.status(200).json({ status: "success", message: "Data pushed to dashboard" });
    } catch (error) {
        console.error("Pusher Error:", error.message || error);
        return res.status(500).json({
            status: "error",
            message: "Failed to push data",
            detail: error.message || "Unknown error"
        });
    }
};
