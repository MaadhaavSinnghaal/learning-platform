import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api.js";

function getInitials(fullName) {
  if (!fullName || typeof fullName !== "string") return "ST";
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatTipDate(dateString) {
  if (!dateString) return "";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function padIndex(num) {
  return String(num).padStart(2, "0");
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [tip, setTip] = useState(null);
  const [tipMessage, setTipMessage] = useState("");
  const [tipLoading, setTipLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([apiRequest("/me"), apiRequest("/lessons"), apiRequest("/recommendation")])
      .then(([me, lessonList, latestTip]) => {
        setUser(me);
        setLessons(lessonList);
        setTip(latestTip);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function handleNewTip() {
    setTipMessage("");
    setTipLoading(true);
    try {
      const data = await apiRequest("/recommendation/refresh", { method: "POST" });
      setTip({ content: data.content, created_at: new Date().toISOString() });
    } catch (err) {
      setTipMessage(err.message);
    } finally {
      setTipLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  if (error) {
    return (
      <div className="dashboard">
        <div className="card lf-error-box">
          <p className="error">Could not load dashboard: {error}</p>
          <button type="button" onClick={handleLogout}>
            Back to login
          </button>
        </div>
      </div>
    );
  }

  if (!user) return <p className="loading">Loading...</p>;

  const initials = getInitials(user.full_name);
  const progress = Math.min(100, Math.max(0, Number(user.learning_progress) || 0));
  const completedLessons = Number(user.completed_lessons) || 0;
  const totalLessons = Number(user.total_lessons) || 0;
  const lessonsLeft = Math.max(0, totalLessons - completedLessons);
  const quizAverage = Number(user.quiz_average || 0).toFixed(0);

  const nextLessonIndex = lessons.findIndex((lesson) => !lesson.completed);
  const nextLesson = nextLessonIndex >= 0 ? lessons[nextLessonIndex] : null;
  const allCompleted = lessons.length > 0 && !nextLesson;
  const formattedTipDate = tip ? formatTipDate(tip.created_at) : "";

  return (
    <div className="lf-page">
      <header className="lf-topbar">
        <div className="lf-topbar-inner">
          <span className="lf-brand">LearnFlow</span>

          <div className="lf-topbar-right">
            <div className="lf-user" title={user.full_name}>
              <span className="lf-monogram" aria-hidden="true">
                {initials}
              </span>
              <span className="lf-user-name">{user.full_name}</span>
            </div>
            <button type="button" className="lf-btn-ghost" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="lf-container">
        <div className="lf-header">
          <p className="lf-eyebrow">Course overview</p>
          <h1 className="lf-title">{user.course || "Independent Study"}</h1>
        </div>

        <div className="lf-grid">
          <div className="lf-main">
            <section className="lf-panel" aria-label="Course progress and metrics">
              <div className="lf-progress-block">
                <div className="lf-progress-head">
                  <span className="lf-label">Progress</span>
                  <span className="lf-progress-pct">{Math.round(progress)}%</span>
                </div>

                <div
                  className="lf-progress-track"
                  role="progressbar"
                  aria-valuenow={Math.round(progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Course completion progress"
                >
                  <div className="lf-progress-fill" style={{ width: `${progress}%` }} />
                </div>

                <p className="lf-progress-meta">
                  {completedLessons} of {totalLessons} lessons complete
                </p>

                {allCompleted && (
                  <p className="lf-complete-note" role="status">
                    All lessons in this course are complete. You can revisit any topic below at any time.
                  </p>
                )}
              </div>

              <div className="lf-metrics">
                <div className="lf-metric">
                  <span className="lf-label">Completed</span>
                  <p className="lf-metric-value">
                    {completedLessons}
                    <span className="lf-metric-sub"> / {totalLessons}</span>
                  </p>
                </div>

                <div className="lf-metric">
                  <span className="lf-label">Quiz average</span>
                  <p className="lf-metric-value">{quizAverage}%</p>
                </div>

                <div className="lf-metric">
                  <span className="lf-label">Remaining</span>
                  <p className="lf-metric-value">{lessonsLeft}</p>
                </div>
              </div>
            </section>

            <section className="lf-panel" aria-labelledby="curriculum-heading">
              <div className="lf-section-head">
                <h2 id="curriculum-heading" className="lf-label">
                  Curriculum
                </h2>
                <span className="lf-lesson-count">
                  {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}
                </span>
              </div>

              {lessons.length === 0 ? (
                <div className="lf-empty">
                  <p className="lf-empty-title">No lessons available yet</p>
                  <p className="muted">
                    Assigned lessons for this course will appear here once published.
                  </p>
                </div>
              ) : (
                <div className="lf-lesson-table">
                  {lessons.map((lesson, index) => (
                    <Link
                      key={lesson.id}
                      to={`/lessons/${lesson.id}`}
                      className="lf-lesson-row"
                    >
                      <span className="lf-lesson-num">{padIndex(index + 1)}</span>

                      <div className="lf-lesson-body">
                        <span className="lf-lesson-title">{lesson.title}</span>
                        <p className="lf-lesson-desc">{lesson.description}</p>
                      </div>

                      <span
                        className={`lf-lesson-status ${
                          lesson.completed ? "lf-status-done" : "lf-status-start"
                        }`}
                      >
                        {lesson.completed ? "Complete" : "Start →"}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="lf-sidebar" aria-label="Next lesson and study plan">
            <section className="lf-panel">
              <div className="lf-panel-head">
                <h2 className="lf-label lf-label-clay">Next up</h2>
                {nextLesson && (
                  <span className="lf-next-kicker">Lesson {padIndex(nextLessonIndex + 1)}</span>
                )}
              </div>

              {nextLesson ? (
                <>
                  <h3 className="lf-next-title">{nextLesson.title}</h3>
                  <p className="lf-next-desc">{nextLesson.description}</p>
                  <Link to={`/lessons/${nextLesson.id}`} className="lf-btn-primary">
                    Continue lesson
                  </Link>
                </>
              ) : allCompleted ? (
                <>
                  <h3 className="lf-next-title">Course finished</h3>
                  <p className="lf-next-desc">
                    Every lesson has been completed. Select any lesson from the curriculum to review your notes.
                  </p>
                </>
              ) : (
                <p className="lf-next-desc">
                  Your next lesson will appear here once the syllabus is available.
                </p>
              )}
            </section>

            <section className="lf-panel">
              <div className="lf-panel-head">
                <h2 className="lf-label">AI learning plan</h2>
                {formattedTipDate && (
                  <span className="lf-tip-date">Updated {formattedTipDate}</span>
                )}
              </div>

              {tip && tip.content ? (
                <p className="lf-tip-body">{tip.content}</p>
              ) : (
                <div className="lf-empty">
                  <p className="lf-empty-title">No study note yet</p>
                  <p className="muted">
                    Complete a quiz or refresh below to generate guidance tailored to your progress.
                  </p>
                </div>
              )}

              {tipMessage && <p className="error lf-tip-error">{tipMessage}</p>}

              <button
                type="button"
                className="lf-btn-outline"
                onClick={handleNewTip}
                disabled={tipLoading}
              >
                {tipLoading ? "Thinking..." : "Update my tip"}
              </button>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}