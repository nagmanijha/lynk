const http = require('http');
const ClientIO = require('socket.io-client');
const express = require('express');
const jwt = require('jsonwebtoken');
const config = require('../src/config');
const initSocket = require('../src/socket');
const store = require('../src/store');
const { generateId } = require('../src/utils/helpers');

let httpServer, io, port;

function makeToken(user) {
  return jwt.sign({ id: user.id, username: user.username }, config.jwtSecret, { expiresIn: '1h' });
}

function connectClient(token) {
  return new Promise((resolve, reject) => {
    const client = ClientIO(`http://localhost:${port}`, {
      auth: { token },
      transports: ['websocket'],
    });
    client.on('connect', () => resolve(client));
    client.on('connect_error', (err) => reject(err));
  });
}

beforeAll((done) => {
  const app = express();
  httpServer = http.createServer(app);
  io = initSocket(httpServer);
  httpServer.listen(0, () => {
    port = httpServer.address().port;
    done();
  });
});

afterAll((done) => {
  io.close();
  httpServer.close(done);
});

beforeEach(() => {
  store.resetAll();
});

describe('Socket.io authentication', () => {
  it('rejects connections without a token', async () => {
    await expect(connectClient(undefined)).rejects.toThrow(/Authentication error/);
  });

  it('rejects connections with an invalid token', async () => {
    await expect(connectClient('bad.token.here')).rejects.toThrow(/Authentication error/);
  });

  it('accepts connections with a valid token', async () => {
    const user = { id: generateId(), username: 'alice' };
    store.addUser({ ...user, passwordHash: 'x', createdAt: new Date().toISOString() });
    const token = makeToken(user);
    const client = await connectClient(token);
    expect(client.connected).toBe(true);
    client.disconnect();
  });
});

describe('Room events', () => {
  let client, user;

  beforeEach(async () => {
    user = { id: generateId(), username: 'alice' };
    store.addUser({ ...user, passwordHash: 'x', createdAt: new Date().toISOString() });
    client = await connectClient(makeToken(user));
  });

  afterEach(() => {
    client.disconnect();
  });

  it('creates a room', (done) => {
    client.emit('create_room', { name: 'General' }, (res) => {
      expect(res.success).toBe(true);
      expect(res.data.name).toBe('General');
      expect(res.data.members).toContain(user.id);
      done();
    });
  });

  it('joins an existing room', (done) => {
    // Create room first
    const room = {
      id: generateId(),
      name: 'Lobby',
      members: new Set(),
      createdAt: new Date().toISOString(),
      createdBy: 'someone',
    };
    store.addRoom(room);

    client.emit('join_room', { roomId: room.id }, (res) => {
      expect(res.success).toBe(true);
      expect(res.data.members).toContain(user.id);
      done();
    });
  });
});

describe('Messaging', () => {
  let client, user, roomId;

  beforeEach(async () => {
    user = { id: generateId(), username: 'alice' };
    store.addUser({ ...user, passwordHash: 'x', createdAt: new Date().toISOString() });
    client = await connectClient(makeToken(user));

    // Create and join a room
    const room = {
      id: generateId(),
      name: 'Chat',
      members: new Set([user.id]),
      createdAt: new Date().toISOString(),
      createdBy: user.id,
    };
    store.addRoom(room);
    roomId = room.id;

    // Manually join socket.io room
    await new Promise((resolve) => {
      client.emit('join_room', { roomId }, () => resolve());
    });
  });

  afterEach(() => {
    client.disconnect();
  });

  it('sends and receives a message', (done) => {
    client.on('new_message', (msg) => {
      expect(msg.content).toBe('Hello!');
      expect(msg.senderName).toBe('alice');
      done();
    });

    client.emit('send_message', { roomId, content: 'Hello!' }, (res) => {
      expect(res.success).toBe(true);
    });
  });

  it('searches messages', (done) => {
    client.emit('send_message', { roomId, content: 'Find this needle' }, () => {
      client.emit('send_message', { roomId, content: 'Not here' }, () => {
        client.emit('search_messages', { roomId, keyword: 'needle' }, (res) => {
          expect(res.success).toBe(true);
          expect(res.data).toHaveLength(1);
          expect(res.data[0].content).toContain('needle');
          done();
        });
      });
    });
  });
});

describe('Offline queue', () => {
  it('delivers queued messages on reconnect', (done) => {
    const alice = { id: generateId(), username: 'alice' };
    const bob = { id: generateId(), username: 'bob' };
    store.addUser({ ...alice, passwordHash: 'x', createdAt: new Date().toISOString() });
    store.addUser({ ...bob, passwordHash: 'x', createdAt: new Date().toISOString() });

    const room = {
      id: generateId(),
      name: 'DM',
      members: new Set([alice.id, bob.id]),
      createdAt: new Date().toISOString(),
      createdBy: alice.id,
    };
    store.addRoom(room);

    // Queue a message for bob while he is offline
    store.enqueue(bob.id, {
      id: generateId(),
      roomId: room.id,
      senderId: alice.id,
      senderName: 'alice',
      content: 'You missed this',
      createdAt: new Date().toISOString(),
      deliveredTo: [],
      readBy: [],
    });

    // Bob connects
    const token = makeToken(bob);
    const bobClient = ClientIO(`http://localhost:${port}`, {
      auth: { token },
      transports: ['websocket'],
    });

    bobClient.on('offline_messages', (msgs) => {
      expect(msgs).toHaveLength(1);
      expect(msgs[0].content).toBe('You missed this');
      bobClient.disconnect();
      done();
    });
  });
});
