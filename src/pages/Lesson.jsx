import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api.js";

export default function Lesson() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest(`/lessons/${id}`)
      .then(setLesson)
      .catch((err) => setError(err.message));
  }, [id]);

  async function handleComplete() {
    try {
      await apiRequest(`/lessons/${id}/complete`, { method: "POST" });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <p className="loading error">{error}</p>;
  if (!lesson) return <p className="loading">Loading...</p>;

  return (
    <div className="dashboard">
      <Link to="/dashboard">← Back to dashboard</Link>
      <div className="card lesson-card">
        <h1>{lesson.title}</h1>
        <p>{lesson.content}</p>
        {lesson.completed ? (
          <p className="done">✓ You have completed this lesson</p>
        ) : (
          <button onClick={handleComplete}>Mark as complete</button>
        )}
        <p>
          <Link to={`/lessons/${id}/quiz`}>Take the quiz →</Link>
        </p>
      </div>
    </div>
  );
}