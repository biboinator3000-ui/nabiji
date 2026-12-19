import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import mongoose from "mongoose";
import { User, Task } from "./models.js";
import { plan } from "./ai.js";
export const app = express();
if (process.env.RENDER) app.set("trust proxy", 1);
app.use(
  helmet(),
  cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }),
  express.json({ limit: "16kb" }),
);
const fail = (res, status, error) => res.status(status).json({ error });
const limit = (max) =>
  rateLimit({
    windowMs: 60000,
    max,
    message: { error: "ძალიან ბევრი მოთხოვნაა. სცადე ერთ წუთში." },
  });
const credentials = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z
    .string()
    .min(8)
    .refine((s) => Buffer.byteLength(s) <= 72),
});
const fields = {
  title: z.string().trim().min(2).max(100),
  subject: z.string().trim().min(1).max(30),
};
const task = z.strictObject({
  ...fields,
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  done: z.boolean(),
  steps: z
    .array(
      z.object({ text: z.string().trim().min(1).max(180), done: z.boolean() }),
    )
    .max(5),
});
app.get("/api/health", (req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({ ok });
});
app.use("/api/auth", limit(15));
for (const action of ["register", "login"])
  app.post("/api/auth/" + action, async (req, res) => {
    const register = action === "register";
    const { name, email, password } = (
      register
        ? credentials.extend({ name: z.string().trim().min(2).max(30) })
        : credentials
    ).parse(req.body);
    const user = register
      ? await User.create({
          name,
          email,
          hash: await bcrypt.hash(password, 12),
        })
      : await User.findOne({ email });
    if (!user || (!register && !(await bcrypt.compare(password, user.hash))))
      return fail(res, 401, "ელფოსტა ან პაროლი არასწორია.");
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
      expiresIn: "8h",
    });
    res.status(register ? 201 : 200).json({ name: user.name, token });
  });
app.use("/api", (req, res, next) => {
  try {
    req.owner = jwt.verify(
      req.headers.authorization?.split("Bearer ")[1],
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] },
    ).sub;
    next();
  } catch {
    fail(res, 401, "სესია დასრულდა. ახლიდან შედი.");
  }
});
app.post("/api/plan", limit(6), async (req, res) => {
  const { title, subject } = z.object(fields).parse(req.body);
  try {
    const steps = await plan(title, subject);
    if (!steps)
      return fail(
        res,
        503,
        "Gemini ჯერ არ არის კონფიგურირებული. შეგიძლია დავალება ნაბიჯების გარეშეც შეინახო.",
      );
    res.json({ steps });
  } catch {
    fail(res, 502, "Gemini ვერ პასუხობს. სცადე მოგვიანებით.");
  }
});
app
  .route("/api/tasks")
  .get(async (req, res) =>
    res.json(await Task.find({ owner: req.owner }).sort({ date: 1, time: 1 })),
  )
  .post(async (req, res) =>
    res
      .status(201)
      .json(
        await Task.create({
          ...task.parse({ done: false, steps: [], ...req.body }),
          owner: req.owner,
        }),
      ),
  );
app.all("/api/tasks/:id", async (req, res, next) => {
  const query = {
    owner: req.owner,
    _id: z
      .string()
      .regex(/^[a-f0-9]{24}$/)
      .parse(req.params.id),
  };
  let item;
  switch (req.method) {
    case "GET":
      item = await Task.findOne(query);
      break;
    case "PATCH":
      item = await Task.findOneAndUpdate(
        query,
        task
          .partial()
          .refine((v) => Object.keys(v).length > 0)
          .parse(req.body),
        { returnDocument: "after" },
      );
      break;
    case "DELETE":
      item = await Task.findOneAndDelete(query);
      break;
    default:
      return next();
  }
  if (!item) return fail(res, 404, "დავალება ვერ მოიძებნა.");
  res.json(item);
});
app.use((req, res) => fail(res, 404, "მისამართი ვერ მოიძებნა."));
app.use((err, req, res, next) => {
  if (err.code === 11000)
    return fail(res, 409, "ეს ელფოსტა უკვე რეგისტრირებულია.");
  if (err instanceof z.ZodError || err.status === 400 || err.status === 413)
    return fail(res, 400, "შეამოწმე შევსებული ველები.");
  fail(res, 500, "სერვერის შეცდომა. სცადე თავიდან.");
});
