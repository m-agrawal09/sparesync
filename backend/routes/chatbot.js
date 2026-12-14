require('dotenv').config();

const express = require('express');
const axios = require('axios');
const router = express.Router();

// Ensure .env variables are loaded


const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY is missing in environment variables.');
}
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://vsumlsdanklsnmwmdiek.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_GqsiZ5wNpXlGCKmcyHvTKg_zTiB5jzy';

async function fetchLiveInventoryContext() {
    try {
        const res = await axios.get(
            `${SUPABASE_URL}/rest/v1/public_available_parts?select=*`,
            {
                headers: {
                    apikey: SUPABASE_ANON_KEY,
                    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                },
                timeout: 4000,
            }
        );
        if (Array.isArray(res.data) && res.data.length > 0) {
            return res.data
                .map(
                    (p) =>
                        `- ${p.part_name} (Part #: ${p.part_number}, Category: ${p.category}, Price: ₹${p.unit_price}, In Stock: ${(p.is_available ?? p.in_stock ?? p.is_in_stock) ? 'Yes' : 'No'}, Seller: ${p.org_name}, Zone: ${p.industrial_zone}, Phone: ${p.phone || p.org_phone || 'N/A'})`
                )
                .join('\n');
        }
    } catch (err) {
        console.warn('Could not fetch live inventory for chatbot:', err.message);
    }
    return 'Inventory data currently unavailable.';
}

// POST endpoint for chatbot conversation
router.post('/', async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required.' });

    const inventoryContext = await fetchLiveInventoryContext();

    const prompt = `You are the helpful support & parts discovery assistant for SpareSync, an industrial spare parts discovery and inventory platform.
Use ONLY the live platform inventory below to answer questions about part availability, part numbers, prices, and sellers.
If a part is in stock, mention the exact part name, part number, price (₹), seller name, industrial zone, and phone number.
If a part is not found or out of stock, let the user know and suggest posting an Urgent Request on SpareSync.
Keep replies concise, accurate, and helpful.

Live SpareSync Inventory:
${inventoryContext}

Customer message:
${message}`;

    const payload = {
        contents: [
            {
                role: "user",
                parts: [{ text: prompt }]
            }
        ]
    };

    try {
        const apiResponse = await axios.post(API_URL, payload, {
            headers: { "Content-Type": "application/json" }
        });
        const reply = apiResponse.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!reply) {
            return res.status(500).json({ error: "Invalid response from chatbot API." });
        }
        return res.json({ reply });
    } catch (error) {
        console.error("Chatbot API error:", error.response ? error.response.data : error.message);
        return res.status(500).json({ error: "Chatbot API call failed." });
    }
});

module.exports = router;