const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false }, pingInterval: 20000, pingTimeout: 30000 });
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true, game: 'DEAD ZONE Online' }));

const CHARACTERS = ['XARK', 'DART', 'KART', 'MASK', 'JAX'];
const rooms = new Map();
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const cleanName = value => String(value || 'PLAYER').replace(/[^a-z0-9 _-]/gi, '').trim().slice(0, 16) || 'PLAYER';
function roomView(room) {
  return { code: room.code, hostId: room.hostId, started: room.started,
    players: [...room.players.values()].map(p => ({ id:p.id, name:p.name, character:p.character, host:p.id===room.hostId, ready:p.ready, avatar:p.avatar || null })),
    bots: CHARACTERS.filter(c => ![...room.players.values()].some(p => p.character===c)) };
}
function emitRoom(room) { io.to(room.code).emit('room:update', roomView(room)); }
function leaveRoom(socket) {
  const code = socket.data.roomCode; if (!code) return;
  const room = rooms.get(code); socket.data.roomCode = null;
  if (!room) return;
  room.players.delete(socket.id); socket.leave(code);
  if (!room.players.size) rooms.delete(code);
  else { if (room.hostId === socket.id) room.hostId = room.players.keys().next().value; emitRoom(room); }
}
io.on('connection', socket => {
  socket.on('room:create', ({name, character} = {}, ack = () => {}) => {
    leaveRoom(socket);
    let code; do { code = makeCode(); } while (rooms.has(code));
    const chosen = CHARACTERS.includes(character) ? character : 'XARK';
    const room = { code, hostId: socket.id, started: false, players: new Map() };
    room.players.set(socket.id, { id:socket.id, name:cleanName(name), character:chosen, ready:true, avatar:null });
    rooms.set(code, room); socket.join(code); socket.data.roomCode = code;
    ack({ ok:true, room:roomView(room), playerId:socket.id }); emitRoom(room);
  });
  socket.on('room:join', ({code, name, character} = {}, ack = () => {}) => {
    leaveRoom(socket);
    const room = rooms.get(String(code||'').toUpperCase());
    if (!room) return ack({ok:false, error:'Room code not found.'});
    if (room.started) return ack({ok:false, error:'That game has already started.'});
    if (room.players.size >= 5) return ack({ok:false, error:'The squad is full (5 players maximum).'});
    const taken = [...room.players.values()].map(p=>p.character);
    const preferred = CHARACTERS.includes(character) ? character : null;
    const chosen = preferred && !taken.includes(preferred) ? preferred : CHARACTERS.find(c=>!taken.includes(c));
    if (!chosen) return ack({ok:false, error:'No character slots remain.'});
    room.players.set(socket.id, { id:socket.id, name:cleanName(name), character:chosen, ready:true, avatar:null });
    socket.join(room.code); socket.data.roomCode = room.code;
    ack({ok:true, room:roomView(room), playerId:socket.id}); emitRoom(room);
  });
  socket.on('room:character', (character, ack=()=>{}) => {
    const room=rooms.get(socket.data.roomCode); if(!room || room.started) return ack({ok:false,error:'Character selection is locked.'});
    if(!CHARACTERS.includes(character)) return ack({ok:false,error:'Unknown character.'});
    if([...room.players.values()].some(p=>p.id!==socket.id && p.character===character)) return ack({ok:false,error:'That character is already taken.'});
    room.players.get(socket.id).character=character; emitRoom(room); ack({ok:true});
  });
  socket.on('room:start', ack => {
    const room=rooms.get(socket.data.roomCode); if(!room) return ack?.({ok:false,error:'Room not found.'});
    if(room.hostId!==socket.id) return ack?.({ok:false,error:'Only the host can start.'});
    room.started=true; emitRoom(room); io.to(room.code).emit('game:start', roomView(room)); ack?.({ok:true});
  });
  socket.on('game:avatar', avatar => {
    const room=rooms.get(socket.data.roomCode); if(!room || !room.started || !avatar) return;
    const p=room.players.get(socket.id); if(!p) return;
    p.avatar={x:Number(avatar.x)||0,y:Number(avatar.y)||0,angle:Number(avatar.angle)||0,hp:Number(avatar.hp)||0,weapon:String(avatar.weapon||'PISTOL')};
    socket.to(room.code).emit('game:avatar', {id:socket.id, avatar:p.avatar});
  });
  socket.on('game:action', action => {
    const room=rooms.get(socket.data.roomCode); if(!room || !room.started || !action || typeof action!=='object') return;
    socket.to(room.code).emit('game:action', {id:socket.id, action});
  });
  socket.on('disconnect', () => leaveRoom(socket));
});
const port=process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => console.log(`DEAD ZONE Online listening on ${port}`));
