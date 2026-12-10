import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api.js";
import "./subjects.css";
import "./admin.css";

export default function Admin() {
  const [topics, setTopics] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({ topicId: "", count: 1, focus: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [ready, setReady] = useState(false);

  async function load() {
    try {
      const [topicList, draftList, logList] = await Promise.all([
        apiRequest("/admin/topics"),
        apiRequest("/admin/drafts"),
        apiRequest("/admin/logs"),
      ]);
      setTopics(topicList);
      setDrafts(draftList);
      setLogs(logList);
      setForm((current) => (current.topicId || !topicList.length ? current : { ...current, topicId: topicList[0].id }));
    } catch (err) {
      if (err.message === "Admins only") setForbidden(true);
      else setError(err.message);
    } finally {
      setReady(true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleGenerate(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const result = await apiRequest("/admin/generate", {
        method: "POST",
        body: JSON.stringify(form),
      });
      let text = `Created ${result.created} draft(s).`;
      if (result.problems.length) text += ` Skipped: ${result.problems.join("; ")}`;
      setMessage(text);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function review(id, action) {
    setError("");
    setMessage("");
    try {
      await apiRequest(`/admin/drafts/${id}/${action}`, { method: "POST" });
      setMessage(action === "approve" ? "Approved. The lesson is now live." : "Draft rejected.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!ready) return <div className="sj-page"><p className="sj-muted">Loading...</p></div>;

  if (forbidden) {
    return (
      <div className="sj-page">
        <Link to="/dashboard" className="sj-back">← Back to dashboard</Link>
        <h1>Admins only</h1>
        <p className="sj-muted">This account does not have admin access.</p>
      </div>
    );
  }

  const subjects = [...new Set(topics.map((t) => t.subject))];

  return (
    <div className="sj-page">
      <Link to="/dashboard" className="sj-back">← Back to dashboard</Link>
      <h1>Content generator</h1>
      <p className="sj-muted">
        Pick a topic and the AI drafts new lessons with quiz questions. Nothing goes live until you approve it.
      </p>

      <form className="ad-form" onSubmit={handleGenerate}>
        <label>
          Topic
          <select value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value })}>
            {subjects.map((subject) => (
              <optgroup key={subject} label={subject}>
                {topics.filter((t) => t.subject === subject).map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label>
          Lessons to draft
          <select value={form.count} onChange={(e) => setForm({ ...form, count: Number(e.target.value) })}>
            <option value={1}>1</option>
            <option value={2}>2</option>
          </select>
        </label>

        <label className="ad-wide">
          Focus (optional)
          <input
            value={form.focus}
            maxLength={200}
            placeholder="for example: dictionaries, or common beginner mistakes"
            onChange={(e) => setForm({ ...form, focus: e.target.value })}
          />
        </label>

        <button type="submit" disabled={busy || !form.topicId}>
          {busy ? "Generating..." : "Generate drafts"}
        </button>
      </form>

      {message && <p className="ad-message">{message}</p>}
      {error && <p className="sj-error">{error}</p>}

      <section className="sj-topic">
        <div className="sj-topic-head">
          <h2>Drafts waiting for review</h2>
          <span className="sj-topic-count">{drafts.length} pending</span>
        </div>

        {drafts.length === 0 && <p className="sj-empty">No drafts waiting. Generate some above.</p>}

        {drafts.map((draft) => (
          <article key={draft.id} className="ad-draft">
            <div className="ad-draft-head">
              <div>
                <strong>{draft.title}</strong>
                <p className="sj-muted">{draft.subject}, {draft.topic}</p>
              </div>
              <div className="ad-actions">
                <button type="button" onClick={() => review(draft.id, "approve")}>Approve</button>
                <button type="button" className="ad-secondary" onClick={() => review(draft.id, "reject")}>Reject</button>
              </div>
            </div>

            <details>
              <summary>Preview lesson and {draft.payload.questions.length} questions</summary>
              <p className="ad-content">{draft.payload.content}</p>
              <ol className="ad-questions">
                {draft.payload.questions.map((q, i) => (
                  <li key={i}>
                    <span>{q.question}</span>
                    <ul>
                      {q.options.map((option, j) => {
                        const letter = "ABCD"[j];
                        return (
                          <li key={letter} className={letter === q.correct ? "ad-correct" : ""}>
                            {letter}. {option}{letter === q.correct ? " (correct)" : ""}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ol>
            </details>
          </article>
        ))}
      </section>

      <section className="sj-topic">
        <div className="sj-topic-head">
          <h2>Automation log</h2>
          <span className="sj-topic-count">latest 15 runs</span>
        </div>
        {logs.length === 0 && <p className="sj-empty">Nothing has run yet.</p>}
        {logs.map((log) => (
          <div key={log.id} className="ad-log">
            <span className={log.status === "success" ? "ad-ok" : "ad-fail"}>{log.status}</span>
            <span className="ad-log-job">{log.job}</span>
            <span className="ad-log-msg">{log.message}</span>
            <span className="ad-log-time">{new Date(log.created_at).toLocaleString()}</span>
          </div>
        ))}
      </section>
    </div>
  );
}