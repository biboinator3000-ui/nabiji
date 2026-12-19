export const dateKey = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const today = dateKey();
export const subjects = [
  "მათემატიკა",
  "ინგლისური",
  "პროგრამირება",
  "ისტორია",
  "ქართული",
  "ფიზიკა",
  "სხვა",
];
export const samples = [
  "კვადრატული განტოლებები",
  "ახალი სიტყვების გამეორება",
  "React კომპონენტების შექმნა",
  "საქართველოს პირველი რესპუბლიკა",
  "ესეს დაწერა",
].map((title, i) => ({
  _id: String(i),
  title,
  subject: subjects[i],
  date: today,
  time: ["10:00", "12:30", "15:00", "17:00", "18:30"][i],
  done: i < 2,
  steps: [],
}));
export async function api(path, method = "GET", body) {
  const token = JSON.parse(sessionStorage.getItem("session") || "null")?.token;
  let res, data;
  try {
    res = await fetch(
      (import.meta.env.VITE_API_URL || "http://localhost:4000/api") + path,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45000),
      },
    );
    data = await res.json();
  } catch {
    throw Error("სერვერს ვერ დავუკავშირდით. შეამოწმე კავშირი.");
  }
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("expired"));
    throw Error(data.error || "მოთხოვნა ვერ შესრულდა.");
  }
  return data;
}
