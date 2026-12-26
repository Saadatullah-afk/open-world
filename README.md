# Jhanku: Chronicles of the Realm — 3D Open-World Fantasy

A playable third-person 3D open-world fantasy game built with **Three.js** and **Vite**, featuring painterly procedural textures with normal maps, soft shadows, real-time planar river reflections, post-processing bloom, dynamic day/night and weather, and an interconnected world.

## Play Live

- **Vercel (Recommended):** https://open-world-ivory.vercel.app
- **GitHub Pages:** https://saadatullah-afk.github.io/open-world/

## World & Features

- **Playable Heroine — Kareema ("Jhanku"):** Articulated 3D character with smooth animation blending (`idle`, `walk`, `run`, `jump`, `crouch`, `lie down`, `sit`, `pet`) and natural physics-like motion on her ponytail, hair locks, tunic skirt panels, and cape.
- **Oakhaven Town:** 30 varied, enterable, furnished medieval cottages, central stone fountain, sittable benches, street lanterns that glow at night, rooftop pigeons, wandering townspeople who bow when greeted and return home at night, and **Bob the Cat** (who says *"Hello, darling!"* and leads Jhanku on lost-item quests).
- **Reflecting River & Arched Stone Bridge:** Real-time planar water reflections with scrolling wave normal maps and an arched stone bridge connecting town to the forest.
- **Silverleaf Elven Woods & The Whispering Leaf Café:** Dense sunlit forest with volumetric sunbeam shafts, enterable elven homes, a richly decorated pub/café, and 5 distinct elves (including Master Lirien the Bartender) who gesture and remove their hats when greeted.
- **Grand 300m Royal Citadel:** Monumental castle with gatehouse, courtyard gardens, friendly guards, workers and servants, long torch-lit banner corridors, a sittable Royal Throne, and a climbable spiral tower staircase overlooking the entire realm.
- **Frostspire Snowy Mountains & White Dragon:** Winding alpine trail leading to Dragon's Peak Sanctuary, where **Frostwing**, a large sleeping white dragon, rests and can be petted.
- **Compact HUD & World Map:** Top-left minimap, compass, time of day, weather indicator, and working **Sunny / Rainy** & **Day / Night** controls; top location banner; Quest Journal (`J`); and full World Map (`Tab`).

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` | Move Jhanku |
| `Mouse` / `Drag` | Orbit third-person camera |
| `Scroll` | Zoom camera in / out |
| `Shift` | Run |
| `Space` | Jump |
| `C` | Toggle Crouch |
| `X` | Toggle Lie Down |
| `E` | Interact / Talk / Sit / Pet / Pick up |
| `J` | Open / Close Quest Journal & Keepsakes |
| `Tab` | Open / Close Full World Map |

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
