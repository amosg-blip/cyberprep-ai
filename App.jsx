import { useState } from "react";

function App() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [quiz, setQuiz] = useState(null);

  const loadQuiz = async () => {
  const res = await fetch("http://127.0.0.1:5000/quiz");
  const data = await res.json();
  setQuiz(data);
};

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

    <button onClick={loadQuiz}>
      Practice Security+ Quiz
    </button>

    <h3>Response:</h3>
    <p>{response}</p>

    {quiz && (
      <div>
        <h2>Quiz Question</h2>
        <p>{quiz.question}</p>

        {quiz.choices.map((choice, index) => (
          <div key={index}>
            {choice}
          </div>
        ))}
      </div>
    )}
  </div>
);
}

export default App;