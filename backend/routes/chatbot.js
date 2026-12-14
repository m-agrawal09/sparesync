require('dotenv').config();

const express = require('express');
const axios = require('axios');
const router = express.Router();

// Ensure .env variables are loaded


const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY is missing in environment variables.');
}
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// POST endpoint for chatbot conversation
router.post('/', async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required.' });
    
    // Custom prompt for our parking service chatbot
    const prompt = `You are a helpful client support chatbot for our parking slot booking application.
Given the following customer's message, provide a concise reply that:
    -> Recognizes and addresses any parking-related queries.
    -> Offers clear steps for booking or further assistance.
    -> Uses a warm and professional tone.
    -> Suggests helpful additional options if available.
    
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