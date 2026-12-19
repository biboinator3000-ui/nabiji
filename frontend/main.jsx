import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";
import {
  Layers,
  LayoutDashboard,
  ListChecks,
  ChartPie,
  CalendarDays,
  Plus,
  Check,
  Ellipsis,
  Timer,
  Play,
  Pause,
  RotateCcw,
  LogIn,
  LogOut,
  Clock3,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { api, samples, today, subjects } from "./lib";
import { Auth, Editor, Modal } from "./Forms";
import "@fontsource-variable/noto-sans-georgian";
import "./style.css";
function Focus() {
  const [min, set] = useState(25),
    [end, start] = useState(null),
    [sec, tick] = useState(1500);
  function reset(m) {
    set(m);
    start(null);
    tick(m * 60);
  }
  useEffect(() => {
    if (end) {
      const id = setInterval(() => {
        const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        tick(n);
        if (!n) start(null);
      }, 250);
      return () => clearInterval(id);
    }
  }, [end]);
  return (
    <aside>
      <h2>
        <Timer />
        ფოკუსის ტაიმერი
      </h2>
      <div className="switch">
        {[25, 5].map((m) => (
          <button
            key={m}
            className={min === m ? "on" : ""}
            onClick={() => reset(m)}
          >
            {m === 25 ? "ფოკუსი" : "შესვენება"}
          </button>
        ))}
      </div>
      <div
        className="ring"
        style={{ "--angle": (sec / (60 * min)) * 360 + "deg" }}
      >
        <div>
          <strong>
            {[Math.floor(sec / 60), sec % 60]
              .map((n) => String(n).padStart(2, "0"))
              .join(":")}
          </strong>
          <small>
            {!sec ? "დრო ამოიწურა" : min === 25 ? "ფოკუსის დრო" : "შესვენება"}
          </small>
        </div>
      </div>
      <div className="controls">
        <button
          onClick={() => {
            if (!sec) tick(min * 60);
            start(end ? null : Date.now() + (sec || min * 60) * 1000);
          }}
        >
          {end ? <Pause /> : <Play fill="currentColor" />}
          {end ? "პაუზა" : sec && sec < min * 60 ? "გაგრძელება" : "დაწყება"}
        </button>
        <button
          className="light"
          aria-label="განულება"
          onClick={() => reset(min)}
        >
          <RotateCcw />
        </button>
      </div>
    </aside>
  );
}
function Row({ item, edit, toggle, all, busy }) {
  const { title, date, time, subject, done, steps } = item;
  return (
    <article className={done ? "done" : ""}>
      <button
        aria-label={done ? "გააუქმე შესრულება" : "მონიშნე შესრულებულად"}
        disabled={busy}
        className="check"
        onClick={toggle}
      >
        {done && <Check />}
      </button>
      <button className="details" onClick={edit}>
        <b>{title}</b>
        <span>
          <em className={"s" + subjects.indexOf(subject)}>{subject}</em>
          <Clock3 />
          {all && date + " "}
          {time}
          {steps.length > 0 &&
            " · " + steps.filter((s) => s.done).length + "/" + steps.length}
        </span>
      </button>
      <button className="icon" aria-label="რედაქტირება" onClick={edit}>
        <Ellipsis />
      </button>
    </article>
  );
}
function Stats({ items }) {
  return (
    <section>
      <h2>პროგრესი საგნების მიხედვით</h2>
      {!items.length && <p>ჯერ დავალებები არ გაქვს.</p>}
      {subjects.map((s) => {
        const list = items.filter((t) => t.subject === s);
        const count = list.filter((t) => t.done).length;
        return list.length ? (
          <div className="stat" key={s}>
            {s} · {count}/{list.length}
            <progress value={count} max={list.length} />
          </div>
        ) : null;
      })}
    </section>
  );
}
function App() {
  const [user, login] = useState(() =>
    JSON.parse(sessionStorage.getItem("session") || "null"),
  );
  const [items, set] = useState([]),
    [loading, load] = useState(true),
    [error, err] = useState(""),
    [modal, show] = useState(null),
    [notice, say] = useState(""),
    [filter, select] = useState("ყველა"),
    [busy, wait] = useState(false),
    [retry, refresh] = useState(0);
  const { pathname } = useLocation(),
    all = pathname === "/tasks";
  const list = items
    .filter((t) => all || t.date === today)
    .sort(
      (a, b) =>
        a.done - b.done || (a.date + a.time).localeCompare(b.date + b.time),
    );
  const done = list.filter((t) => t.done).length,
    percent = list.length ? Math.round((done / list.length) * 100) : 0;
  const visible = list.filter(
    (t) => filter === "ყველა" || t.done === (filter === "შესრულებული"),
  );
  function session(u) {
    sessionStorage.setItem("session", JSON.stringify(u));
    login(u);
    show(null);
    set([]);
    select("ყველა");
    say(u ? "წარმატებით შეხვედი" : "ანგარიშიდან გამოხვედი");
  }
  useEffect(() => {
    const out = () => {
      session(null);
      show("auth");
      say("სესია დასრულდა");
    };
    window.addEventListener("expired", out);
    return () => window.removeEventListener("expired", out);
  }, []);
  useEffect(() => {
    let active = true;
    load(true);
    err("");
    const request = user
      ? api("/tasks")
      : Promise.resolve(
          JSON.parse(localStorage.getItem("demo") || "null") || samples,
        );
    request
      .then((data) => {
        if (active) set(data);
      })
      .catch((e) => {
        if (active) err(e.message);
      })
      .finally(() => {
        if (active) load(false);
      });
    return () => {
      active = false;
    };
  }, [user, retry]);
  useEffect(() => {
    const id = setTimeout(() => say(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => select("ყველა"), [pathname]);
  async function change(item, remove = false) {
    const { _id, title, subject, date, time, steps, done } = item;
    const body = { title: title.trim(), subject, date, time, steps, done };
    wait(true);
    try {
      const updated = user
        ? await api(
            "/tasks" + (_id ? "/" + _id : ""),
            remove ? "DELETE" : _id ? "PATCH" : "POST",
            remove ? undefined : body,
          )
        : { ...body, _id: _id || crypto.randomUUID() };
      const next = remove
        ? items.filter((t) => t._id !== _id)
        : _id
          ? items.map((t) => (t._id === _id ? updated : t))
          : [...items, updated];
      if (!user) localStorage.setItem("demo", JSON.stringify(next));
      set(next);
      show(null);
      say(
        remove
          ? "დავალება წაიშალა"
          : _id
            ? "ცვლილება შენახულია"
            : "დავალება დაემატა",
      );
    } finally {
      wait(false);
    }
  }
  const dashboard = (
    <section>
      <div className="heading">
        <h2>{all ? "ყველა დავალება" : "დღის დავალებები"}</h2>
        <div className="filter">
          <select
            aria-label="გაფილტვრა"
            value={filter}
            onChange={(e) => select(e.target.value)}
          >
            {["ყველა", "მიმდინარე", "შესრულებული"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <ChevronDown />
        </div>
      </div>
      {visible.length ? (
        visible.map((item) => (
          <Row
            key={item._id}
            {...{ item, all, busy }}
            edit={() => show(item)}
            toggle={() =>
              change({ ...item, done: !item.done }).catch((e) => say(e.message))
            }
          />
        ))
      ) : (
        <div className="empty">
          <BookOpen />
          <p>ამ სიაში დავალებები არ არის</p>
          <button className="plain" onClick={() => show("new")}>
            დაამატე დავალება
          </button>
        </div>
      )}
    </section>
  );
  return (
    <>
      <header>
        <nav>
          <NavLink to="/" className="logo">
            <i>
              <Layers />
            </i>
            ნაბიჯი
          </NavLink>
          <div className="links">
            <NavLink to="/">
              <LayoutDashboard />
              მთავარი
            </NavLink>
            <NavLink to="/tasks">
              <ListChecks />
              დავალებები
            </NavLink>
            <NavLink to="/progress">
              <ChartPie />
              პროგრესი
            </NavLink>
          </div>
          <button
            className="login"
            disabled={busy}
            onClick={() => (user ? session(null) : show("auth"))}
          >
            {user ? <LogOut /> : <LogIn />}
            {user ? "გასვლა" : "შესვლა"}
          </button>
        </nav>
      </header>
      <main>
        <div className="hero">
          <div className="date">
            <CalendarDays />
            {[
              "კვირა",
              "ორშაბათი",
              "სამშაბათი",
              "ოთხშაბათი",
              "ხუთშაბათი",
              "პარასკევი",
              "შაბათი",
            ][new Date().getDay()] +
              ", " +
              new Date().getDate() +
              " " +
              "იანვარი თებერვალი მარტი აპრილი მაისი ივნისი ივლისი აგვისტო სექტემბერი ოქტომბერი ნოემბერი დეკემბერი".split(
                " ",
              )[new Date().getMonth()]}
          </div>
          <h1>
            {all
              ? "ჩემი დავალებები"
              : pathname === "/progress"
                ? "ჩემი პროგრესი"
                : "გამარჯობა" + (user ? ", " + user.name : "") + "! 👋"}
          </h1>
          <div className="caption">
            <span>
              {all ? "სულ" : "დღეს"} შესრულებულია {done} / {list.length}{" "}
              დავალება
            </span>
            <b>{percent}%</b>
          </div>
          <progress value={percent} max="100" />
        </div>
        <div className="toolbar">
          <button
            disabled={loading || busy || !!error}
            onClick={() => show("new")}
          >
            <Plus />
            ახალი დავალება
          </button>
          {!user && <small>საცდელი რეჟიმი</small>}
        </div>
        <div className="grid">
          {loading ? (
            <section>იტვირთება…</section>
          ) : error ? (
            <section role="alert">
              {error}
              <button onClick={() => refresh(retry + 1)}>თავიდან ცდა</button>
            </section>
          ) : (
            <Routes>
              <Route path="/" element={dashboard} />
              <Route path="/tasks" element={dashboard} />
              <Route
                path="/progress"
                element={
                  user ? (
                    <Stats items={items} />
                  ) : (
                    <section className="empty">
                      <ChartPie />
                      <p>პირადი პროგრესის სანახავად შედი ანგარიშზე</p>
                      <button onClick={() => show("auth")}>შესვლა</button>
                    </section>
                  )
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
          <Focus />
        </div>
        <footer>
          <a
            href="https://www.tbceducation.ge/"
            target="_blank"
            rel="noreferrer"
          >
            <img src="/tbc.png" alt="თიბისი განათლება" />
          </a>
          <span>ნაბიჯი © 2026</span>
        </footer>
      </main>
      {modal && (
        <Modal close={() => show(null)}>
          {modal === "auth" ? (
            <Auth success={session} />
          ) : (
            <Editor
              initial={modal === "new" ? null : modal}
              user={user}
              save={change}
              remove={(item) => change(item, true)}
            />
          )}
        </Modal>
      )}
      {notice && <div role="status">{notice}</div>}
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
