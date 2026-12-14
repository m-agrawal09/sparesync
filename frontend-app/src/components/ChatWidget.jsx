import React, { useState } from 'react';
import ChatBot from './ChatBot';
import '../styles/ChatWidget.css';

function ChatWidget() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="chat-widget">
            {isOpen && (
                <div className="chat-widget-modal">
                    <div className="chat-widget-header">
                        <h4>Support Bot</h4>
                        <button onClick={() => setIsOpen(false)} className="close-btn">&times;</button>
                    </div>
                    <div className="chat-widget-body">
                        <ChatBot />
                    </div>
                </div>
            )}
            <button className="chat-widget-toggle" onClick={() => setIsOpen(!isOpen)}>
                {isOpen ? 'Close Chat' : 'Chat'}
            </button>
        </div>
    );
}

export default ChatWidget;