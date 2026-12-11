import { WebSocketServer, WebSocket } from 'ws';
import type { Server as HttpServer } from 'http';
import { db } from './db.ts';

interface ClientConnection {
  ws: WebSocket;
  userId: string;
  isAlive: boolean;
}

const userSockets = new Map<string, Set<WebSocket>>();
let wssInstance: WebSocketServer | null = null;

export function setupWebSocketServer(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  wssInstance = wss;

  wss.on('connection', (ws: WebSocket, req) => {
    let currentUserId: string | null = null;

    try {
      const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
      const queryUserId = url.searchParams.get('userId');
      if (queryUserId) {
        currentUserId = queryUserId;
        registerUserSocket(currentUserId, ws);
      }
    } catch (e) {
      // url parse fallback
    }

    ws.on('message', (data) => {
      try {
        const payload = JSON.parse(data.toString());
        if (payload.type === 'auth' && payload.userId) {
          if (currentUserId && currentUserId !== payload.userId) {
            unregisterUserSocket(currentUserId, ws);
          }
          const newUserId = String(payload.userId);
          currentUserId = newUserId;
          registerUserSocket(newUserId, ws);
          ws.send(JSON.stringify({ type: 'AUTH_SUCCESS', userId: newUserId }));
        } else if (payload.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        }
      } catch (err) {
        // ignore malformed message
      }
    });

    ws.on('close', () => {
      if (currentUserId) {
        unregisterUserSocket(currentUserId, ws);
      }
    });

    ws.on('error', (err) => {
      console.warn('WebSocket client error:', err.message);
      if (currentUserId) {
        unregisterUserSocket(currentUserId, ws);
      }
    });
  });

  return wss;
}

function registerUserSocket(userId: string, ws: WebSocket) {
  if (!userSockets.has(userId)) {
    userSockets.set(userId, new Set());
  }
  userSockets.get(userId)!.add(ws);
}

function unregisterUserSocket(userId: string, ws: WebSocket) {
  const sockets = userSockets.get(userId);
  if (sockets) {
    sockets.delete(ws);
    if (sockets.size === 0) {
      userSockets.delete(userId);
    }
  }
}

export interface RealtimeNotificationPayload {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  targetId?: string;
  read: boolean;
  createdAt: string;
}

/**
 * Persists a notification to the database and pushes it immediately to all connected sockets for that user.
 */
export function sendRealtimeNotification(options: {
  userId: string;
  type: 'EVIDENCE_SUBMITTED' | 'EVIDENCE_APPROVED' | 'EVIDENCE_REJECTED' | 'EVIDENCE_CHANGES_REQUESTED' | 'INTERVIEW_READY' | 'INTERVIEW_COMPLETED' | 'BADGE_UNLOCKED' | 'SYSTEM' | string;
  title: string;
  message: string;
  targetId?: string;
}): RealtimeNotificationPayload {
  const now = new Date().toISOString();
  const id = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  try {
    db.prepare(`
      INSERT INTO notifications (id, user_id, type, title, message, target_id, read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      id,
      options.userId,
      options.type,
      options.title,
      options.message,
      options.targetId || null,
      now
    );
  } catch (err) {
    console.error('Failed to persist notification:', err);
  }

  const notification: RealtimeNotificationPayload = {
    id,
    userId: options.userId,
    type: options.type,
    title: options.title,
    message: options.message,
    targetId: options.targetId,
    read: false,
    createdAt: now
  };

  // Push to connected WebSocket clients for this user
  const sockets = userSockets.get(options.userId);
  if (sockets && sockets.size > 0) {
    const rawMsg = JSON.stringify({
      type: 'NOTIFICATION',
      notification
    });

    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(rawMsg);
        } catch (e) {
          console.warn('Failed to send WS frame:', e);
        }
      }
    }
  }

  return notification;
}

/**
 * Sends notifications to mentors (all or specific assigned mentor).
 */
export function notifyMentors(options: {
  mentorId?: string;
  type: string;
  title: string;
  message: string;
  targetId?: string;
}) {
  try {
    let mentorUsers: Array<{ user_id: string }>;
    if (options.mentorId) {
      mentorUsers = db.prepare(`SELECT user_id FROM mentors WHERE id = ?`).all(options.mentorId) as any[];
    } else {
      mentorUsers = db.prepare(`SELECT user_id FROM mentors`).all() as any[];
    }

    for (const m of mentorUsers) {
      if (m.user_id) {
        sendRealtimeNotification({
          userId: m.user_id,
          type: options.type,
          title: options.title,
          message: options.message,
          targetId: options.targetId
        });
      }
    }
  } catch (err) {
    console.error('Failed to notify mentors:', err);
  }
}
