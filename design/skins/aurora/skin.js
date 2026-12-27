skins.aurora={
 label:'Aurora',
 swatch:['#0c1416','#94f9c3'],
 html:`
<header><button class="theme"><i></i>Aurora ▾</button><button class="find-music">Buscar</button><button class="gear" data-icon="house"></button><button id="device"></button><time class="clock"></time></header>
<main>
<div class="art" aria-hidden="true"></div>
<section>
<div class="meta"><span class="brand" role="img" aria-label="Spotify"></span><span id="status"></span><button id="add" data-icon="add"></button><button id="shuffle" data-icon="shuffle"><span></span></button><button id="like" data-icon="like"></button></div>
<h1 id="title"></h1><p id="artist"></p>
<div class="progress"><span id="pos"></span><input id="seek" type="range"><span id="end"></span></div>
<nav><button id="repeat" data-icon="repeat"><span></span></button><button id="back" data-icon="back"></button><button id="play"></button><button id="forward" data-icon="forward"></button><button id="queue" data-icon="queue"></button></nav>
</section>
</main>
<footer><button id="lists" data-icon="lists">Playlists</button><button id="mute"></button><input id="vol" type="range"><output></output></footer>`,
 paint({connected,output}){q('#status').textContent=connected&&!output?'Cuenta vinculada':''}
}
