"use client";
import { useState } from "react";

export default function ChatParser() {
  const [messages, setMessages] = useState<any[]>([]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split("\n");

      // WhatsApp Regex: matches [Date, Time] Sender: Message
      const regex =
        /^\[?(\d{1,2}\/\d{1,2}\/\d{2,4}, \d{1,2}:\d{2}:\d{2})\]? (.*?): (.*)$/;

      const parsedData = lines
        .map((line) => line.match(regex))
        .filter((match) => match !== null)
        .map((match) => ({
          timestamp: match![1],
          sender: match![2],
          text: match![3],
        }));

      setMessages(parsedData);
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4">
      <input type="file" onChange={handleFileUpload} className="mb-4" />
      <div className="space-y-2">
        {messages.map((msg, i) => (
          <div key={i} className="border-b pb-1">
            <span className="text-xs text-gray-500">{msg.timestamp}</span>
            <p>
              <strong>{msg.sender}:</strong> {msg.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
