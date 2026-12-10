import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api.js";
import "./subjects.css";

export default function SubjectDetail() {
  const { id } = useParams();
  const [subject, setSubject] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest(`/subjects/${id}`)
      .then(setSubject)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="sj-page"><p className="sj-error">{error}</p></div>;
  if (!subject) return <div className="sj-page"><p className="sj-muted">Loading...</p></div>;

  return (
    <div className="sj-page">
      <Link to="/subjects" className="sj-back">← All subjects</Link>
      <h1>{subject.title}</h1>
      <p className="sj-muted">{subject.description}</p>

      {subject.topics.map((topic) => {
        const done = topic.lessons.filter((lesson) => lesson.completed).length;
        return (
          <section key={topic.id} className="sj-topic">
            <div className="sj-topic-head">
              <h2>{topic.title}</h2>
              <span className="sj-topic-count">{done} of {topic.lessons.length} done</span>
            </div>

            {topic.lessons.length === 0 && (
              <p className="sj-empty">No lessons in this topic yet.</p>
            )}

            {topic.lessons.map((lesson) => (
              <Link key={lesson.id} to={`/lessons/${lesson.id}`} className="sj-lesson">
                <div>
                  <strong>{lesson.title}</strong>
                  <p>{lesson.description}</p>
                </div>
                <span className={lesson.completed ? "sj-status done" : "sj-status"}>
                  {lesson.completed ? "Completed" : "Not started"}
                </span>
              </Link>
            ))}
          </section>
        );
      })}
    </div>
  );
}