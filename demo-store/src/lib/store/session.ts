import { currentUser, publicUser } from './auth';
import { loadCart, readCartId } from './cart';
import { db } from './db';

export async function sessionSnapshot() {
  const user = await currentUser();
  const cart = loadCart(await readCartId());
  const favorites = user
    ? (db().prepare('SELECT code FROM favorites WHERE user_id = ? ORDER BY created_at DESC').all(user.id) as Array<{ code: string }>).map((r) => r.code)
    : [];
  return { user: publicUser(user), cart, favorites };
}
