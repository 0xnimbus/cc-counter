import crypto from "node:crypto";
import { createClient } from "redis";

let clientPromise = null;

function getClient() {
  if (!clientPromise) {
    const client = createClient({ url: process.env.REDIS_URL });
    client.on("error", (err) => console.error("Redis client error:", err.message));
    clientPromise = client.connect().then(() => client);
  }
  return clientPromise;
}

function userKey(username) {
  return `user:${username}`;
}

export async function findByUsername(username) {
  const client = await getClient();
  const normalized = username.trim().toLowerCase();
  const raw = await client.get(userKey(normalized));
  return raw ? JSON.parse(raw) : null;
}

export async function createUser({ name, username, passwordHash }) {
  const client = await getClient();
  const normalized = username.trim().toLowerCase();

  const user = {
    id: crypto.randomUUID(),
    name: name.trim(),
    username: normalized,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  // NX makes this an atomic "create only if the username isn't taken",
  // avoiding a race between two simultaneous registrations for the same
  // username.
  const wasSet = await client.set(userKey(normalized), JSON.stringify(user), { NX: true });
  if (!wasSet) {
    throw new Error("That username is already taken.");
  }

  return user;
}
