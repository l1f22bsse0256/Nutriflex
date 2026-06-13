import { v4 as uuidv4 } from 'uuid';
import { getDb } from './mongo.js';

function usersCol() {
  return getDb().collection('users');
}

export async function findUserByEmail(email) {
  return usersCol().findOne({ email: email.toLowerCase().trim() });
}

export async function findUserById(id) {
  return usersCol().findOne({ id });
}

export async function createUser({ name, email, passwordHash }) {
  const user = {
    id: uuidv4(),
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash,
    emailVerified: true,
    profile: null,
    plan: null,
    createdAt: new Date().toISOString(),
  };
  await usersCol().insertOne(user);
  return user;
}

export async function updateUser(id, patch) {
  const result = await usersCol().findOneAndUpdate(
    { id },
    { $set: { ...patch, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' },
  );
  return result;
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    profile: user.profile ?? null,
    plan: user.plan ?? null,
    aiDiet: user.aiDiet ?? null,
    aiDietMeta: user.aiDietMeta ?? null,
  };
}
