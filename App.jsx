import { useState } from "react";

function App() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");

  const sendMessage = async () => {
    const res = await fetch("http://127.0.0.1:5000/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
      }),
    });

    const data = await res.json();

    setResponse(data.answer);
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>CyberPrep AI</h1>

      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Ask a cybersecurity question..."
      />

      <button onClick={sendMessage}>
        Send
      </button>

      <h3>Response:</h3>
      <p>{response}</p>
    </div>
  );
}

export default App;