import React, { useState } from 'react';
const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;

function speakText(text) {
  if ('speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(text);
    speechSynthesis.speak(utterance);
  } else {
    console.warn('Text-to-Speech not supported in this browser.');
  }
}



function ChatBot() {
    const [message, setMessage] = useState('');
    const [response, setResponse] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!message.trim()) return;
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/chatbot`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message }),
            });
            const data = await res.json();
            if (data.reply) {
                setResponse(data.reply);

            } else {
                setResponse('No response received.');
            }
        } catch (err) {
            console.error(err);
            setResponse('Error getting response.');
        }
        setLoading(false);
    };

    return (
        <div className="chatbot">
            <h2>Chat with our Support Bot</h2>
            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message here..."
                />
                <button type="submit" disabled={loading}>
                    {loading ? 'Sending...' : 'Send'}
                </button>
            </form>
            {response && (
                <div className="chatbot-response">
                    <h3>Response:</h3>
                    <p>{response}</p>
                    <button onClick={() => speakText(response)}>🔊 Play Audio</button>
                </div>
            )}
        </div>
    );
}

export default ChatBot;