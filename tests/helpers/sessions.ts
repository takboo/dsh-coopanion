import type { Context } from '@deepseek-ai/cordis';
import PersistedSessionDataService from '@deepseek-ai/dsh-session-data-persisted';
import SessionStore from '@deepseek-ai/dsh-session-store';
import { SessionId, type Session, type SessionEvent, type SessionHeaderMeta, type SessionLogOffset } from '@deepseek-ai/dsh-session';

/** DSH 0.3 session runtime: persistent data service (in-memory without a backend) plus the Store. */
export function installSessionRuntime(ctx: Context): void {
  new PersistedSessionDataService(ctx);
  new SessionStore(ctx);
}

/** Publish one live Session through the DSH 0.3 create-data → prepare → enter → announce path. */
export async function createLiveSession(ctx: Context, id: string, options: { meta?: SessionHeaderMeta; seed?: readonly SessionEvent[]; inheritedEventCount?: SessionLogOffset } = {}): Promise<Session> {
  const data = await ctx.sessionData.create(SessionId(id), options.meta ?? {}, {
    ...options.seed === undefined ? {} : { seed: options.seed },
    ...options.inheritedEventCount === undefined ? {} : { inheritedEventCount: options.inheritedEventCount },
  });
  const session = ctx.sessions.prepare(data, { mode: 'create' });
  await data.flush();
  const detach = ctx.sessions.enter(session);
  ctx.effect(() => () => detach());
  ctx.sessions.announce(session);
  return session;
}
