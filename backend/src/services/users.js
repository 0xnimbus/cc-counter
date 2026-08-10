import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "..", "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]", "utf8");
}

function readUsers() {
  ensureStore();
  return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
}

function writeUsers(users) {
  ensureStore();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

export function findByUsername(username) {
  const normalized = username.trim().toLowerCase();
  return readUsers().find((u) => u.username === normalized) || null;
}

export function createUser({ name, username, passwordHash }) {
  const users = readUsers();
  const normalized = username.trim().toLowerCase();

  if (users.some((u) => u.username === normalized)) {
    throw new Error("That username is already taken.");
  }

  const user = {
    id: crypto.randomUUID(),
    name: name.trim(),
    username: normalized,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  writeUsers(users);
  return user;
}
