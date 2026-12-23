import bcrypt from 'bcryptjs';
import { AppError } from '../../shared/app-error.js';
import { User } from './auth.model.js';

const HASH_ROUNDS = 12;
const DUPLICATE_KEY = 11000;

// Compared against when the email is unknown, so both failures take the same time
// and response speed does not reveal which emails have accounts.
const dummyHash = bcrypt.hash('no-such-user', HASH_ROUNDS);

const toPublicUser = (user) => ({ id: user.id, name: user.name, email: user.email });

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
  try {
    return toPublicUser(await User.create({ name, email, passwordHash }));
  } catch (err) {
    // The unique index decides, not a lookup first: two sign-ups at once would both pass a lookup.
    if (err.code === DUPLICATE_KEY) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', {
        email: 'This email is already registered.',
      });
    }
    throw err;
  }
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
  return toPublicUser(user);
}

export async function getUser(userId) {
  const user = await User.findById(userId);
  // A valid cookie can outlive a deleted account.
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in to continue.');
  return toPublicUser(user);
}
