# DEAD ZONE Online — co-op room prototype

This project wraps the supplied DEAD ZONE Part I HTML game in a Node.js + Socket.IO room server.

## Included

- Create a private 6-character room code (letters/numbers).
- Join a room from another browser/device using that code.
- Maximum of five human players.
- XARK, DART, KART, MASK and JAX are unique per room; the server rejects duplicate character picks.
- Unpicked characters are listed as AI squadmates and remain AI-controlled in each game client.
- Room roster, host status, game start and player position/aim/weapon/name are relayed live.
- The original solo mode remains available from the start screen.

## Important current limitation

This is the first online networking pass, **not yet a fully shared authoritative co-op simulation**. The room, roster, character locks and player avatar movement are networked, but each browser still runs its own copy of the zombie/combat simulation. Enemy positions, enemy health, bullets, player damage, pickups, score, floor progression and cutscene/dialogue state are therefore not yet shared or authoritative across the whole room. Treat it as a multiplayer lobby + player-presence prototype; do not assume every player's kills or damage are synchronized.

The next engineering stage is to move the gameplay simulation to a server-authoritative model and replicate the complete world state. That is a larger change than adding a lobby and is necessary for proper co-op combat.

## Run locally

Requires Node.js 18 or newer.

```bash
npm install
npm start
```

Open <http://localhost:3000> in your browser. For testing with friends on the same Wi-Fi, they can open `http://YOUR-LAN-IP:3000` (allow the port through your firewall).

## Host it online

Deploy this folder as a Node.js web service on a host that supports persistent WebSocket connections.

- Build/install command: `npm install`
- Start command: `npm start`
- Port: read from the `PORT` environment variable (the server defaults to 3000 locally)
- Publish the public HTTPS URL from your host; friends open the same URL and use the room code.

Do not deploy the `public/index.html` file as a static-only website: the Socket.IO server must run too. A host that sleeps or blocks WebSockets may disconnect rooms.

## Files

- `server.js` — room codes, player slots, unique character validation, live roster and avatar relay.
- `public/index.html` — original DEAD ZONE game with the online room panel added.
- `package.json` — server dependencies and start command.
