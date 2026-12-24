import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function App() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [practiceSubmitted, setPracticeSubmitted] = useState(false);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  // Knowledge check state
  const [generatedQuiz, setGeneratedQuiz] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);

  // Score tracking
  const [score, setScore] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);

  const loadQuiz = async () => {
  try {
    const res = await fetch("https://cyberprep-ai-backend.onrender.com/quiz");
    const data = await res.json();

    setQuiz(data);
    setPracticeAnswer("");
    setPracticeSubmitted(false);
  } catch (error) {
    console.error("Quiz error:", error);
  }
};

const submitPracticeAnswer = () => {
  setPracticeSubmitted(true);
};

  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const currentMessage = message.trim();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("https://cyberprep-ai-backend.onrender.com/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: currentMessage,
          history: chatHistory,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setResponse(data.answer);

      setChatHistory((previous) => [
        ...previous,
        { role: "user", content: currentMessage },
        { role: "assistant", content: data.answer },
      ]);
    } catch (error) {
      console.error("Error:", error);
      setResponse(error.message);
    } finally {
      setLoading(false);
    }
  };

  const generateKnowledgeCheck = async () => {
    if (chatHistory.length === 0) {
      setResponse("Ask CyberPrep AI about a topic first, then generate a knowledge check.");
      return;
    }

    setQuizLoading(true);
    setGeneratedQuiz(null);
    setSelectedAnswer("");
    setSubmitted(false);

    try {
      const res = await fetch("https://cyberprep-ai-backend.onrender.com/generate-quiz", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          history: chatHistory,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to generate quiz.");
      }

      setGeneratedQuiz(data);
    } catch (error) {
      console.error("Quiz generation error:", error);
      setResponse(error.message);
    } finally {
      setQuizLoading(false);
    }
  };

  const submitAnswer = () => {
    if (!selectedAnswer || submitted) return;

    setSubmitted(true);
    setTotalAnswered((previous) => previous + 1);

    if (selectedAnswer === generatedQuiz.correct_answer) {
      setScore((previous) => previous + 1);
    }
  };

  const nextQuestion = () => {
    generateKnowledgeCheck();
  };

  const newConversation = () => {
    setChatHistory([]);
    setResponse("");
    setMessage("");
    setGeneratedQuiz(null);
    setSelectedAnswer("");
    setSubmitted(false);
    setScore(0);
    setTotalAnswered(0);
  };

  return (
    <div style={{ padding: "20px", maxWidth: "800px", margin: "auto" }}>
      <h1>CyberPrep AI</h1>

      <h2>Cybersecurity Tutor</h2>

      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") sendMessage();
        }}
        placeholder="Ask a cybersecurity question..."
      />

      <button onClick={sendMessage} disabled={loading}>
        {loading ? "Thinking..." : "Send"}
      </button>

      <button onClick={newConversation}>
        New Conversation
      </button>

      <h3>Conversation:</h3>

      {chatHistory.map((item, index) => (
        <div key={index}>
          <strong>
            {item.role === "user" ? "You:" : "CyberPrep AI:"}
          </strong>
          <div className="markdown-content">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {item.content}
            </ReactMarkdown>
          </div>
        </div>
      ))}

      {loading && <p>CyberPrep AI is thinking...</p>}

      {response && chatHistory.length === 0 && (
        <p>{response}</p>
      )}

      <hr />

      <h2>Knowledge Check</h2>

      <p>
        Test your understanding of the topics you've been learning.
      </p>

      <p>
        Score: {score} / {totalAnswered}
      </p>

      <button
        onClick={generateKnowledgeCheck}
        disabled={quizLoading || loading || chatHistory.length === 0}
      >
        {quizLoading ? "Generating Question..." : "Generate Knowledge Check"}
      </button>

      {generatedQuiz && (
        <div style={{ marginTop: "20px" }}>
          <h3>{generatedQuiz.topic} Question</h3>

          <p>{generatedQuiz.question}</p>

          {generatedQuiz.choices.map((choice, index) => (
            <div key={index} style={{ margin: "10px 0" }}>
              <label>
                <input
                  type="radio"
                  name="knowledge-check"
                  value={choice}
                  checked={selectedAnswer === choice}
                  onChange={() => setSelectedAnswer(choice)}
                  disabled={submitted}
                />
                {" "}{choice}
              </label>
            </div>
          ))}

          {!submitted && (
            <button
              onClick={submitAnswer}
              disabled={!selectedAnswer}
            >
              Submit Answer
            </button>
          )}

          {submitted && (
            <div style={{ marginTop: "20px" }}>
              <h3>
                {selectedAnswer === generatedQuiz.correct_answer
                  ? "Correct! Great job!"
                  : "Not quite. Keep learning!"}
              </h3>

              <p>
                <strong>Correct Answer:</strong>{" "}
                {generatedQuiz.correct_answer}
              </p>

              <p>
                <strong>Explanation:</strong>{" "}
                {generatedQuiz.explanation}
              </p>

              <button onClick={nextQuestion} disabled={quizLoading}>
                {quizLoading ? "Generating..." : "Next Question"}
              </button>
            </div>
          )}
        </div>
      )}

      <hr />

      <h2>Practice Security+ Quiz</h2>

      <button onClick={loadQuiz}>
        Load Practice Question
      </button>

      {quiz && (
  <div>
    <h3>Quiz Question</h3>
    <p>{quiz.question}</p>

    {quiz.choices.map((choice, index) => (
      <div key={index}>
        <label>
          <input
            type="radio"
            name="practice-quiz"
            value={choice}
            checked={practiceAnswer === choice}
            onChange={() => setPracticeAnswer(choice)}
            disabled={practiceSubmitted}
          />
          {" "}{choice}
        </label>
      </div>
    ))}

    {!practiceSubmitted && (
      <button
        onClick={submitPracticeAnswer}
        disabled={!practiceAnswer}
      >
        Submit Answer
      </button>
    )}

    {practiceSubmitted && (
      <div>
        <h3>
          {practiceAnswer === quiz.answer
            ? "Correct! Great job!"
            : "Not quite. Keep learning!"}
        </h3>

        <p><strong>Correct Answer:</strong> {quiz.answer}</p>
        <p><strong>Explanation:</strong> {quiz.explanation}</p>

        <button onClick={loadQuiz}>
          Next Question
        </button>
      </div>
    )}
  </div>
)}
    </div>
  );
}

export default App;
