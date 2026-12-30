// Keep the same real session/replay tests on 0.2 and the split 0.4 packages.
import * as api from '@deepseek-ai/dsh-session';
export const SessionId = api.SessionId;
export const splitSession = !api.Session;
export const Session = api.Session ?? await (async () => {
  const { Session: StoreSession } = await import('@deepseek-ai/dsh-session-store');
  const { ArraySessionData } = await import('@deepseek-ai/dsh-session-data');
  function make(id, events, header, inherited, mode) {
    const log = api.checkSessionLog(id, header, events, inherited, 'snapshot');
    return StoreSession.fromData(new ArraySessionData(log, {}), { mode });
  }
  return {
    create: (id, events, header, inherited) => make(id, events, header, inherited, 'create'),
    fromRestore: (id, events, header, inherited) => make(id, events, header, inherited, 'restore'),
  };
})();
