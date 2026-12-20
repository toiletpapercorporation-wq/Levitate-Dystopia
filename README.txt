ENDLESS HALLS — ONLINE MULTIPLAYER RELEASE

Use the SERVER version for online co-op. Its gameplay packets go through a real
WebSocket room server, so players do not have to form direct peer-to-peer data
connections. One player hosts a game; the server routes the room's data.
A maximum of 12 players can join a room. The host remains the game authority.

QUICK ONLINE LAUNCH (Render, no Netlify)
1. Extract every file in this ZIP.
2. Create a GitHub repository and upload all extracted files/folders,
   including assets/, the game.html.gz.part files, requirements.txt, server.py
   and render.yaml. Do not upload an extra enclosing folder. Each game part is
   smaller than 20 MB so GitHub web uploads can be used.
3. At https://dashboard.render.com choose New > Web Service and connect the
   repository. Select Python and the Free instance type.
4. Build command: pip install -r requirements.txt
   Start command: python server.py
   Health check path: /api/health
5. Deploy; share the single https://...onrender.com URL with everyone.
   Wait for the deployed service to finish starting before hosting a room.

HOW TO PLAY
Choose an avatar and enter a name. One player clicks Host new room, then
shares the displayed room code. Everyone else opens the SAME URL, enters
the code and clicks Join. Wait until the lobby shows everyone. The host
clicks Escape Mode (or Endless Mode); all admitted players start together.
Players joining during an ongoing run wait for the next round.

LOCAL TESTING
Install Python 3.10 or newer, open a Terminal in the extracted directory:
  python3 -m pip install -r requirements.txt
  python3 server.py
Open http://localhost:8080 in separate browser windows. On a shared Wi-Fi
network, use the host computer's local IP address and port 8080 on each
device, if permitted by its firewall. Public internet play requires
deployment or a reachable server.

REQUIREMENTS AND LIMITATIONS
The server rebuilds index.html automatically from the included compressed
parts. The assets folder contains local Three.js 0.160 modules, so the
city does not depend on fetching those libraries from a CDN.
Gameplay rooms are held in memory and end if the host or server disconnects.
Free hosting plans have bandwidth/compute limits and may sleep or restart;
public uptime is not guaranteed. Voice chat still uses PeerJS/WebRTC and
requires microphone permission and a compatible network; it is separate
from the WebSocket gameplay transport (some networks require a TURN relay).
City/metro shared avatar, fuse and transit state use the established game
systems. Independent local environmental effects are not authoritative.
The separate HTML can be used for solo or direct PeerJS co-op, but the
server package is recommended for actual internet multiplayer.

CITY / METRO BALANCE UPDATE
Multiplayer Endless Halls: one shared monster-spawn attempt every 14–30
seconds, capped at three active monsters; solo spawn behavior is unchanged.
City: five shared fuses unlock all dedicated metro elevators. Only about
one fifth of eligible copper ladder/platform assemblies are generated,
while the lift-side ground fuse caches and lift placement are retained.
Metro access: every city metro elevator connects to the Civic Exchange
boarding platform, with the Line A train aligned next to the lift.
The train waits open until boarding begins; the host synchronizes the
28-second departure timer. An elevator arriving during a departure waits
in the shaft for the returning train before opening. Line D remains unchanged.
The original compressed release remains intact. On startup game_update.py
applies the versioned patch to the validated original HTML, then generates
the updated HTML and gzip response. Reverting this commit restores the
previous release.

HORIZON RIFT / RAINWOOD UPDATE
The rocket, its airlock and space flight are removed. A swirling portal
stands 36.5 km from the hayfield arrival point. The existing meter scale
is retained: the capture radius is precisely 20 miles (32,186.88 m).
The player can follow the distance and direction display. The bike can
reach the capture boundary in about 53 seconds at maximum speed. A
continuous 11.5-second pull, ascent and fade leads into Rainwood. Wheat
bends in the portal's direction and animated chaff spirals into the
portal. Bikes are consumed during the passage; forest exploration is on
foot. Rainwood features a deterministic winding trail, wet ground,
procedural 3D conifers, collision, heavy rain, fog and thunder. Nearby
sections are generated on demand and distant geometry is disposed.
All arriving players share the same forest regardless of train journey;
their inventory and avatar are preserved. Rain and chaff are local visual
effects, not synchronized rigid-body simulations. No new dependencies.

ASCENT / RAINWOOD MISSION (supersedes the surface vortex)
The original supplied Sector_07_Elevator GLB is served at assets/sector07.glb
and its actual animated doors and PBR meshes are used in the halls raycast
renderer and the corresponding city cabin. The existing narrow hall
collision volume remains; the asset is scaled to fit.
The ASCENT-09 launch complex is exactly 16,093.44 meters (10 miles) from
the metro arrival origin. The direction/distance HUD and far-away proxy
beacon provide guidance; the complete 3D launch structure is rendered
nearby. Shift-boost travel takes approximately 197 seconds. The party
host starts one synchronized launch only when every living player is in
the same rocket control room; the crew may walk within the control room.
The 65-second sequence includes launch, atmosphere, space, a procedural
lensed accretion disk, blackout, whiteout, dark blue planet approach
and an emergency landing. The original vehicle remains walkable at the
landing site. The crew lift and airlock open a route into the dark,
rainy procedural forest; all survivors share Rainwood. A rendered
fade represents the impact rather than a full rigid-body crash simulation.
The metro transition now decelerates over a longer exterior-only fade.
Multiplayer CRT surveillance uses actual rendered canvas JPEG frames
(384px wide, up to ~3.3 frames/second) on demand when a party member
has died. The room host relays frames only to deceased players; the
overlay matches the cinematic fades. Game HUD/DOM overlays are not
fully included, and video is compressed rather than pixel-identical.
