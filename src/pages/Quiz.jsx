import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api.js";

export default function Quiz() {
  const { id } = useParams();
  const [questions, setQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest(`/lessons/${id}/quiz`)
      .then(setQuestions)
      .catch((err) => setError(err.message));
  }, [id]);

  function choose(questionId, option) {
    if (result) return;
    setAnswers({ ...answers, [questionId]: option });
  }

  async function handleSubmit() {
    setError("");
    setSubmitting(true);
    try {
      const data = await apiRequest(`/lessons/${id}/quiz`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleRetry() {
    setAnswers({});
    setResult(null);
  }

  if (error && !questions) return <p className="loading error">{error}</p>;
  if (!questions) return <p className="loading">Loading...</p>;

  if (questions.length === 0) {
    return (
      <div className="dashboard">
        <Link to="/dashboard">← Back to dashboard</Link>
        <p className="loading">No quiz for this lesson yet.</p>
      </div>
    );
  }

  const allAnswered = Object.keys(answers).length === questions.length;

  function optionClass(question, letter) {
    if (!result) return answers[question.id] === letter ? "option selected" : "option";
    if (result.correct[question.id] === letter) return "option correct";
    if (answers[question.id] === letter) return "option wrong";
    return "option";
  }

  return (
    <div className="dashboard">
      <Link to="/dashboard">← Back to dashboard</Link>
      <h1>Quiz</h1>

      {result && (
        <div className="card result-card">
          <h2>You scored {result.score} / {result.total}</h2>
          <button onClick={handleRetry}>Try again</button>
        </div>
      )}

      {questions.map((q, index) => (
        <div key={q.id} className="card question-card">
          <h3>{index + 1}. {q.question}</h3>
          {[["A", q.option_a], ["B", q.option_b], ["C", q.option_c], ["D", q.option_d]].map(
            ([letter, text]) => (
              <button
                key={letter}
                className={optionClass(q, letter)}
                onClick={() => choose(q.id, letter)}
              >
                {letter}. {text}
              </button>
            )
          )}
        </div>
      ))}

      {error && <p className="error">{error}</p>}

      {!result && (
        <button onClick={handleSubmit} disabled={!allAnswered || submitting}>
          {submitting ? "Submitting..." : "Submit answers"}
        </button>
      )}
    </div>
  );
}