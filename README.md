# room

A room that holds Michelle's shopping list. Each kind of shopping lives in a piece of furniture: makeup on the vanity, stationery on the desk, food in the fridge, clothes in the wardrobe and everything else in the trunk.

Plain HTML and JavaScript with no build step, made to be published with GitHub Pages. It needs a web server, so opening `index.html` by double-clicking will not work.

- `room.js`: the room, camera and list
- `cat.js`: the cat
- `city.js`: the building and the Paris rooftops around it
- `sky.js`: sky, time of day and weather where you are ([Open-Meteo](https://open-meteo.com), asks for your location once)
- `models.js`: the little 3D things and the words that call them
- `vendor/`: [three.js](https://threejs.org) (MIT License)
- `fonts/`: Cormorant Garamond (English) and Gowun Batang (Korean), SIL Open Font License

Open pages pick up a new version by themselves: change `version.txt` (any new text) with each update.

The list is saved only in the browser you use it in.

## Google sign-in (same list on every device)

The list can sync through your Google account using Firebase. Until `config.js` is filled in, the room saves only on the device you use.

1. Go to console.firebase.google.com, create a project, then add a **Web app** (the `</>` icon).
2. Copy the `firebaseConfig` values it shows into `config.js`.
3. Authentication > Sign-in method: turn on **Google**.
4. Authentication > Settings > Authorized domains: add `michellejnoh.github.io`.
5. Firestore Database: create a database, then paste `firestore.rules` into its Rules tab and publish.

Then open List and tap "Sign in with Google". The Firebase SDK is bundled in `vendor/firebase.js` (Apache 2.0, see `vendor/FIREBASE-LICENSE`).
