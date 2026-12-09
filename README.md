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
