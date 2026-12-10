import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api.js";
import "./subjects.css";

export default function Subjects() {
  const [subjects, setSubjects] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/subjects")
      .then(setSubjects)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="sj-page"><p className="sj-error">{error}</p></div>;
  if (!subjects) return <div className="sj-page"><p className="sj-muted">Loading...</p></div>;

  return (
    <div className="sj-page">
      <Link to="/dashboard" className="sj-back">← Back to dashboard</Link>
      <h1>Subjects</h1>
      <p className="sj-muted">Choose a subject to see its topics and lessons.</p>

      <div className="sj-grid">
        {subjects.map((subject) => {
          const percent = subject.total_lessons
            ? Math.round((subject.completed_lessons / subject.total_lessons) * 100)
            : 0;
          return (
            <Link key={subject.id} to={`/subjects/${subject.id}`} className="sj-card">
              <h2>{subject.title}</h2>
              <p className="sj-muted">{subject.description}</p>
              <div className="sj-bar"><div style={{ width: `${percent}%` }} /></div>
              <p className="sj-meta">
                {subject.topic_count} topics, {subject.total_lessons} lessons, {percent}% done
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}