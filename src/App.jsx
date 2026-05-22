import { useEffect, useMemo, useRef, useState } from "react";
import GaugeComponent from "react-gauge-component";
import { Link, Route, Routes } from "react-router-dom";

const DEFAULT_FORM = { name: "", progress: 0 };
const EXAM_DATE = new Date("2026-07-08T08:00:00+02:00");
const SUBJECT_COLORS = [
  { start: "#ff8d6b", end: "#ff5f92", soft: "rgba(255, 214, 220, 0.82)" },
  { start: "#ff9f68", end: "#c66aff", soft: "rgba(235, 217, 247, 0.82)" },
  { start: "#ff6f91", end: "#8f7bff", soft: "rgba(227, 217, 248, 0.82)" },
  { start: "#ffa861", end: "#ff6f7d", soft: "rgba(248, 224, 214, 0.82)" },
  { start: "#ff7cb4", end: "#a765ff", soft: "rgba(240, 219, 246, 0.82)" },
  { start: "#69d2ff", end: "#7b8cff", soft: "rgba(216, 235, 250, 0.82)" },
  { start: "#7fe38b", end: "#35c6a7", soft: "rgba(219, 245, 227, 0.82)" },
  { start: "#ffd36e", end: "#ff8b5e", soft: "rgba(251, 235, 209, 0.82)" },
  { start: "#9d8cff", end: "#ff7ac8", soft: "rgba(233, 224, 248, 0.82)" },
  { start: "#5ed8c7", end: "#4f9cff", soft: "rgba(214, 241, 240, 0.82)" }
];

function clampProgress(value) {
  const number = Number(value);

  if (Number.isNaN(number)) {
    return 0;
  }

  return Math.min(100, Math.max(0, number));
}

function getMood(progress) {
  if (progress < 20) {
    return "😬";
  }

  if (progress < 40) {
    return "🫡";
  }

  if (progress < 60) {
    return "💅🏻";
  }

  if (progress < 80) {
    return "😮‍💨";
  }

  if (progress < 100) {
    return "✨";
  }

  return "👮🏼‍♀️";
}

function getStatusLine(progress) {
  if (progress < 20) {
    return "Noch am Einrollen.";
  }

  if (progress < 40) {
    return "Kommt langsam in Fahrt.";
  }

  if (progress < 60) {
    return "Stabil unterwegs.";
  }

  if (progress < 80) {
    return "Richtig stark.";
  }

  if (progress < 100) {
    return "Fast durchgezogen.";
  }

  return "Komplett abgeliefert.";
}

function getCountdownParts(targetDate, now) {
  const diff = Math.max(0, targetDate.getTime() - now.getTime());
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { diff, days, hours, minutes, seconds };
}

function getExamStatus(progress, timeLeft) {
  const totalDaysLeft = timeLeft.diff / (1000 * 60 * 60 * 24);

  if (timeLeft.diff <= 0) {
    return { emoji: "🚓", text: "Dienstprüfung läuft gerade oder ist gestartet." };
  }

  if (totalDaysLeft < 7 && progress < 70) {
    return { emoji: "😬", text: "Jetzt wird's knapp, aber Sabsi zieht das noch." };
  }

  if (totalDaysLeft < 14 && progress < 80) {
    return { emoji: "😮‍💨", text: "Endspurt-Modus. Fokus rein und weiterziehen." };
  }

  if (progress >= 90) {
    return { emoji: "👮🏼‍♀️", text: "Sieht sehr stark aus für den 8. Juli." };
  }

  if (progress >= 75) {
    return { emoji: "🫡", text: "Richtig solide. Der Stand passt schon gut." };
  }

  if (progress >= 55) {
    return { emoji: "💅🏻", text: "Stabiler Zwischenstand mit guter Richtung." };
  }

  return { emoji: "✨", text: "Noch gut Zeit, Schritt für Schritt weiter." };
}

function getStressScore(progress, timeLeft) {
  if (timeLeft.diff <= 0) {
    return 100;
  }

  const totalDaysLeft = timeLeft.diff / (1000 * 60 * 60 * 24);
  const timePressure = Math.max(0, Math.min(100, 100 - totalDaysLeft * 1.5));
  const prepGap = Math.max(0, 100 - progress);
  const score = Math.round(timePressure * 0.58 + prepGap * 0.42);

  return Math.max(0, Math.min(100, score));
}

function getStressLabel(score) {
  if (score < 25) {
    return {
      emoji: "😌",
      title: "Chill",
      text: "Sabsi ist entspannt, gut im Rhythmus und darf Reel Pause machen: Radln gehen oder Cookie und Lucy streicheln sind perfekter Ausgleich."
    };
  }

  if (score < 45) {
    return {
      emoji: "🙂",
      title: "Entspannt",
      text: "Sabsi ist noch gut unterwegs. Ein eiskaltes Monster, ein klarer Plan und eine Reel Pause als Ausgleich halten das stabil."
    };
  }

  if (score < 65) {
    return {
      emoji: "🫡",
      title: "Fokus",
      text: "Sabsi ist jetzt im Fokus-Modus. Dranbleiben, sauber durchziehen und zwischendurch Reel Pause machen, etwa mit Radln oder Cookie und Lucy als Ausgleich."
    };
  }

  if (score < 82) {
    return {
      emoji: "😮‍💨",
      title: "Spicy",
      text: "Bei Sabsi tickt die Uhr schon lauter. Eiskaltes Monster und Fokus helfen, aber Sabsi braucht trotzdem eine Reel Pause und etwas Ausgleich."
    };
  }

  return {
    emoji: "😬",
    title: "Alarm",
    text: "Bei Sabsi zählt jetzt wirklich jeder gute Lerntag doppelt. Voller Fokus, aber trotzdem eine kurze Reel Pause als Ausgleich, dann wieder weiter."
  };
}

function getSubjectPalette(index) {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
}

function App() {
  const [subjects, setSubjects] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());
  const saveTimers = useRef({});

  async function loadSubjects() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/progress");

      if (!response.ok) {
        throw new Error("Daten konnten nicht geladen werden.");
      }

      const data = await response.json();
      setSubjects(data.subjects);
      setDrafts(
        Object.fromEntries(
          data.subjects.map((subject) => [subject.id, subject.progress])
        )
      );
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubjects();

    return () => {
      Object.values(saveTimers.current).forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  const overallProgress = useMemo(() => {
    if (!subjects.length) {
      return 0;
    }

    const total = subjects.reduce((sum, subject) => sum + subject.progress, 0);
    return Math.round(total / subjects.length);
  }, [subjects]);

  const countdown = useMemo(() => getCountdownParts(EXAM_DATE, now), [now]);
  const examStatus = useMemo(
    () => getExamStatus(overallProgress, countdown),
    [overallProgress, countdown]
  );
  const stressScore = useMemo(
    () => getStressScore(overallProgress, countdown),
    [overallProgress, countdown]
  );
  const stressLabel = useMemo(() => getStressLabel(stressScore), [stressScore]);

  async function handleAddSubject(event) {
    event.preventDefault();

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/subjects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: trimmedName,
          progress: clampProgress(form.progress)
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Fach konnte nicht angelegt werden.");
      }

      const subject = await response.json();
      setSubjects((current) => [...current, subject]);
      setDrafts((current) => ({ ...current, [subject.id]: subject.progress }));
      setForm(DEFAULT_FORM);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function persistSubjectProgress(id, progress) {
    try {
      const response = await fetch(`/api/subjects/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ progress })
      });

      if (!response.ok) {
        throw new Error("Änderung konnte nicht gespeichert werden.");
      }
    } catch (updateError) {
      setError(updateError.message);
      loadSubjects();
    }
  }

  async function handleDeleteSubject(id) {
    setError("");

    if (saveTimers.current[id]) {
      clearTimeout(saveTimers.current[id]);
      delete saveTimers.current[id];
    }

    try {
      const response = await fetch(`/api/subjects/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Fach konnte nicht gelöscht werden.");
      }

      setSubjects((current) => current.filter((subject) => subject.id !== id));
      setDrafts((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  function queueSubjectUpdate(id, progress) {
    const nextProgress = clampProgress(progress);

    setDrafts((current) => ({ ...current, [id]: nextProgress }));
    setSubjects((current) =>
      current.map((subject) =>
        subject.id === id ? { ...subject, progress: nextProgress } : subject
      )
    );

    if (saveTimers.current[id]) {
      clearTimeout(saveTimers.current[id]);
    }

    saveTimers.current[id] = setTimeout(() => {
      persistSubjectProgress(id, nextProgress);
    }, 220);
  }

  function renderSubjects(mode) {
    if (loading) {
      return <p className="feedback">Lade Sabsi-Fortschritt...</p>;
    }

    return (
      <div className="subjects-list">
        {subjects.map((subject) => {
          const progress = drafts[subject.id] ?? subject.progress;
          const mood = getMood(progress);
          const palette = getSubjectPalette(subjects.indexOf(subject));
          const cardStyle = {
            "--subject-start": palette.start,
            "--subject-end": palette.end,
            "--subject-soft": palette.soft,
            "--subject-progress": `${progress}%`
          };

          return (
            <article key={subject.id} className="subject-card" style={cardStyle}>
              <div className="subject-topline">
                <div>
                  <h3>{subject.name}</h3>
                  <p>{getStatusLine(progress)}</p>
                </div>
                <strong className="subject-score">
                  <span>{mood}</span>
                  <span>{progress}%</span>
                </strong>
              </div>

              {mode === "status" ? (
                <div className="subject-controls">
                  <div className="slider-shell">
                    <div className="progress-track subject-slider-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <input
                      className="progress-slider"
                      type="range"
                      min="0"
                      max="100"
                      value={progress}
                      onInput={(event) =>
                        queueSubjectUpdate(subject.id, event.target.value)
                      }
                      onChange={(event) =>
                        queueSubjectUpdate(subject.id, event.target.value)
                      }
                    />
                  </div>
                </div>
              ) : null}

              {mode === "manage" ? (
                <div className="progress-track subject-static-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              ) : null}

              {mode === "manage" ? (
                <div className="subject-actions">
                  <button
                    type="button"
                    className="delete-button"
                    onClick={() => handleDeleteSubject(subject.id)}
                  >
                    Fach löschen
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="backdrop backdrop-left" />
      <div className="backdrop backdrop-right" />

      <main className="app-card">
        <nav className="top-nav">
          <Link className="brandmark" to="/">
            <img
              className="brand-logo"
              src="/sabsi_meter_logo.PNG"
              alt="Sabsi Meter Logo"
            />
            <span>Sabsi Meter</span>
          </Link>
          <div className="nav-links">
            <Link to="/">Status</Link>
            <Link to="/faecher">Fächer</Link>
          </div>
        </nav>

        <Routes>
          <Route
            path="/"
            element={
              <section className="home-layout">
                <div className="panel panel-overview">
                  <div className="panel-heading panel-heading-stack">
                    <div>
                      <h2>Hier siehst du den Gesamtstatus</h2>
                      <p>
                        Hier siehst du alle Fächer in einer Gesamtübersicht. Das
                        hilft dir, den Überblick zu behalten, dich zu motivieren
                        und zu sehen, was du schon alles geleistet hast.
                      </p>
                    </div>
                    <div className="overall-mood">
                      <span className="mood-emoji">{getMood(overallProgress)}</span>
                      <strong>{overallProgress}%</strong>
                    </div>
                  </div>

                  <div className="progress-track progress-track-hero overall-track-shell">
                    <div
                      className="overall-track-fill"
                      style={{
                        width: `${overallProgress}%`
                      }}
                    />
                  </div>

                  <p className="hero-note">{getStatusLine(overallProgress)}</p>
                  <div className="countdown-panel">
                    <div className="countdown-headline">
                      <strong>In der Zeit bis zur Dienstprüfung</strong>
                      <span>8. Juli 2026, 08:00</span>
                    </div>
                    <div className="countdown-grid">
                      <div className="countdown-box">
                        <strong>{countdown.days}</strong>
                        <span>Tage</span>
                      </div>
                      <div className="countdown-box">
                        <strong>{String(countdown.hours).padStart(2, "0")}</strong>
                        <span>Std</span>
                      </div>
                      <div className="countdown-box">
                        <strong>{String(countdown.minutes).padStart(2, "0")}</strong>
                        <span>Min</span>
                      </div>
                      <div className="countdown-box">
                        <strong>{String(countdown.seconds).padStart(2, "0")}</strong>
                        <span>Sek</span>
                      </div>
                    </div>
                    <div className="stress-card">
                      <div className="stress-copy">
                        <p className="stress-kicker">Sabsi Stress Score (SSS)</p>
                        <p className="stress-disclaimer">
                          Der Sabsi Stress Score kann von der Realität durch äußere
                          Einflüsse natürlich abweichen.
                        </p>
                        <div className="stress-header">
                          <h3>
                            <span>{stressLabel.emoji}</span>
                            <span>{stressLabel.title}</span>
                          </h3>
                          <div className="stress-score-pill">{stressScore}/100</div>
                        </div>
                        <p>{stressLabel.text}</p>
                        <p className="countdown-status">
                          <span>{examStatus.emoji}</span>
                          <span>{examStatus.text}</span>
                        </p>
                      </div>
                      <div className="stress-gauge">
                        <GaugeComponent
                          type="semicircle"
                          value={stressScore}
                          minValue={0}
                          maxValue={100}
                          labels={{
                            valueLabel: {
                              formatTextValue: () => `${stressLabel.emoji} ${stressScore}`,
                              style: {
                                fontSize: "1.45rem",
                                fill: "#d14d7d",
                                fontWeight: "700"
                              }
                            },
                            tickLabels: {
                              hideMinMax: true,
                              type: "outer",
                              ticks: [
                                {
                                  value: 20,
                                  valueConfig: {
                                    formatTextValue: () => "😌 Easy",
                                    style: {
                                      fontSize: "1.2rem",
                                      fill: "#7b6f93",
                                      fontWeight: "800"
                                    }
                                  }
                                },
                                {
                                  value: 50,
                                  valueConfig: {
                                    formatTextValue: () => "🫡 Okay",
                                    style: {
                                      fontSize: "1.2rem",
                                      fill: "#7b6f93",
                                      fontWeight: "800"
                                    }
                                  }
                                },
                                {
                                  value: 80,
                                  valueConfig: {
                                    formatTextValue: () => "😬 Aua",
                                    style: {
                                      fontSize: "1.2rem",
                                      fill: "#7b6f93",
                                      fontWeight: "800"
                                    }
                                  }
                                }
                              ]
                            }
                          }}
                          arc={{
                            colorArray: ["#7ee081", "#ffc83d", "#ff8f35", "#ff5e72"],
                            padding: 0.02,
                            subArcs: [
                              { limit: 25 },
                              { limit: 50 },
                              { limit: 75 },
                              { limit: 100 }
                            ]
                          }}
                          pointer={{
                            color: "#472b5a",
                            length: 0.72,
                            width: 12,
                            elastic: true
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="panel panel-subjects">
                  <div className="panel-heading">
                    <div>
                      <h2>Fächer im Überblick</h2>
                      <p>
                        Hier stellst du den Fortschritt mit dem Slider für jedes
                        Fach ein.
                      </p>
                    </div>
                    <Link className="text-link" to="/faecher">
                      Hier pflegst du einzelne Fächer
                    </Link>
                  </div>
                  {renderSubjects("status")}
                </div>
              </section>
            }
          />
          <Route
            path="/faecher"
            element={
              <section className="manage-layout">
                <div className="panel panel-form">
                  <div className="panel-heading">
                    <div>
                      <h2>Hier pflegst du einzelne Fächer</h2>
                      <p>Neues Fach anlegen und Startwert setzen.</p>
                    </div>
                  </div>

                  <form onSubmit={handleAddSubject} className="subject-form">
                    <label>
                      Fach
                      <input
                        type="text"
                        value={form.name}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            name: event.target.value
                          }))
                        }
                        placeholder="z. B. Strafrecht"
                      />
                    </label>

                    <label>
                      Lernstand
                      <div className="range-row">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={form.progress}
                          onInput={(event) =>
                            setForm((current) => ({
                              ...current,
                              progress: clampProgress(event.target.value)
                            }))
                          }
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              progress: clampProgress(event.target.value)
                            }))
                          }
                        />
                        <span className="range-badge">
                          {getMood(form.progress)} {form.progress}%
                        </span>
                      </div>
                    </label>

                    <button type="submit" disabled={saving}>
                      {saving ? "Speichert..." : "Fach hinzufügen"}
                    </button>
                  </form>

                  {error ? <p className="feedback error">{error}</p> : null}
                </div>

                <div className="panel panel-subjects panel-subpage">
                  <div className="panel-heading">
                    <div>
                      <h2>Fächer bearbeiten</h2>
                    </div>
                  </div>
                  {error ? <p className="feedback error">{error}</p> : null}
                  {renderSubjects("manage")}
                </div>
              </section>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
