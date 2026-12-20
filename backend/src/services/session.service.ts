import * as sessionRepository from "../repositories/session.repository.ts";

export async function getSession(userId: string, sessionId?: string) {
  await sessionRepository.deleteExpiredSessions();

  if (sessionId) {
    return sessionRepository.findSession(userId, sessionId);
  }

  return sessionRepository.createSession(userId);
}

export async function saveSessionContext(userId: string, sessionId: string, messages: string[]) {
  await sessionRepository.updateSession(userId, sessionId, {
    messages: messages.slice(-6)
  });
}

export async function removeSession(userId: string, sessionId: string) {
  return sessionRepository.deleteSession(userId, sessionId);
}