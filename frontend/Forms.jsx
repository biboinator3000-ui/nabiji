import React, { useState } from "react";
import { Sparkles, X, Trash2 } from "lucide-react";
import { api, subjects, today } from "./lib";
export function Modal({ close, children }) {
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={close}
    >
      <button className="icon corner" aria-label="დახურვა" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
export function Auth({ success }) {
  const [register, set] = useState(false),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    if (new TextEncoder().encode(values.password).length > 72)
      return err("პაროლი 72 ბაიტს არ უნდა აღემატებოდეს.");
    wait(true);
    try {
      success(
        await api("/auth/" + (register ? "register" : "login"), "POST", values),
      );
    } catch (e) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>{register ? "რეგისტრაცია" : "შესვლა"}</h2>
      {register && (
        <label>
          სახელი
          <input
            name="name"
            required
            minLength="2"
            maxLength="30"
            pattern=".*[^ ].*[^ ].*"
          />
        </label>
      )}
      <label>
        ელფოსტა
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        პაროლი (მინიმუმ 8 სიმბოლო)
        <input
          type="password"
          name="password"
          autoComplete={register ? "new-password" : "current-password"}
          minLength="8"
          required
        />
      </label>
      <small>საცდელი დავალებები პირად ანგარიშზე არ გადავა.</small>
      {error && <small role="alert">{error}</small>}
      <button disabled={busy}>
        {busy ? "დაელოდე…" : register ? "ანგარიშის შექმნა" : "შესვლა"}
      </button>
      <button
        type="button"
        className="plain"
        onClick={() => {
          set(!register);
          err("");
        }}
      >
        {register
          ? "უკვე გაქვს ანგარიში? შედი"
          : "არ გაქვს ანგარიში? დარეგისტრირდი"}
      </button>
    </form>
  );
}
export function Editor({ initial, save, remove, user }) {
  const [item, set] = useState(
      initial || {
        title: "",
        subject: subjects[0],
        date: today,
        time: "12:00",
        done: false,
        steps: [],
      },
    ),
    [error, err] = useState(""),
    [busy, wait] = useState(false),
    [confirm, ask] = useState(false);
  function field(key) {
    return {
      value: item[key],
      onChange: (e) => set({ ...item, [key]: e.target.value }),
    };
  }
  async function run(action) {
    wait(true);
    err("");
    try {
      await action();
    } catch (e) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  async function generate() {
    if (!user) return err("Gemini-ს გამოსაყენებლად შედი ანგარიშზე.");
    if (item.title.trim().length < 2)
      return err("ჯერ მიუთითე დავალების სათაური.");
    set({
      ...item,
      ...(await api("/plan", "POST", {
        title: item.title,
        subject: item.subject,
      })),
    });
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (item.title.trim().length < 2) return err("შეიყვანე სათაური.");
        run(() => save(item));
      }}
    >
      <h2>{initial ? "დავალების შეცვლა" : "ახალი დავალება"}</h2>
      <fieldset disabled={busy}>
        <label>
          სათაური
          <input
            required
            minLength="2"
            maxLength="100"
            {...field("title")}
            placeholder="რა გაქვს სასწავლი?"
          />
        </label>
        <label>
          საგანი
          <select {...field("subject")}>
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="pair">
          <label>
            თარიღი
            <input type="date" required {...field("date")} />
          </label>
          <label>
            დრო
            <input type="time" required {...field("time")} />
          </label>
        </div>
        <button type="button" className="light" onClick={() => run(generate)}>
          <Sparkles />
          {item.steps.length
            ? "ნაბიჯების ხელახლა შექმნა"
            : "ნაბიჯებად დაყოფა Gemini-ით"}
        </button>
        {item.steps.map((s, i) => (
          <label className="step" key={i}>
            <input
              type="checkbox"
              checked={s.done}
              onChange={() =>
                set({
                  ...item,
                  steps: item.steps.map((v, j) =>
                    i === j ? { ...v, done: !v.done } : v,
                  ),
                })
              }
            />
            {s.text}
          </label>
        ))}
        {error && <small role="alert">{error}</small>}
        <button>{busy ? "დაელოდე…" : "შენახვა"}</button>
        {initial && (
          <button
            className="plain danger"
            type="button"
            onClick={() => (confirm ? run(() => remove(initial)) : ask(true))}
          >
            <Trash2 />
            {confirm ? "დაადასტურე წაშლა" : "წაშლა"}
          </button>
        )}
      </fieldset>
    </form>
  );
}
