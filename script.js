const colorCache = {};

function getMp3Art(src) {
    return `mp3-art-pending:${src}`;
}

// Stores temporary image URLs so they can be reused and cleaned up.
const mp3ArtCache = new Map();
const mp3ArtUrls = new Set();

// Extracts the embedded image from an MP3 and returns a temporary URL.
function extractMp3Art(src) {
    const absoluteSrc = new URL(src, document.baseURI).href;

    // Reuse an existing extraction if this song was already processed.
    if (mp3ArtCache.has(absoluteSrc)) {
        return mp3ArtCache.get(absoluteSrc);
    }

    const extraction = new Promise((resolve, reject) => {
        window.jsmediatags.read(absoluteSrc, {
            onSuccess: function (result) {
                const picture = result.tags.picture;

                if (!picture || !picture.data?.length) {
                    reject(new Error(`No embedded artwork found: ${src}`));
                    return;
                }

                const imageBytes = new Uint8Array(picture.data);

                const imageBlob = new Blob([imageBytes], {
                    type: picture.format || "image/jpeg"
                });

                const imageUrl = URL.createObjectURL(imageBlob);

                mp3ArtUrls.add(imageUrl);
                resolve(imageUrl);
            },

            onError: function (error) {
                reject(new Error(
                    `Failed to extract artwork from "${src}": ${
                        error.info || error.type || "Unknown error"
                    }`
                ));
            }
        });
    });

    mp3ArtCache.set(absoluteSrc, extraction);

    // Allow a failed extraction to be retried later.
    extraction.catch(() => {
        mp3ArtCache.delete(absoluteSrc);
    });

    return extraction;
}


// Ensures artwork is extracted only when a song needs it.
async function ensureMp3Art(song) {
    // Artwork has already been extracted.
    if (
        typeof song.cover === "string" &&
        song.cover.startsWith("blob:")
    ) {
        return song.cover;
    }

    // This song uses our embedded-art extraction system.
    if (
        typeof song.cover !== "string" ||
        !song.cover.startsWith("mp3-art-pending:")
    ) {
        return song.cover;
    }

    const src = song.cover.slice("mp3-art-pending:".length);

    try {
        const imageUrl = await extractMp3Art(src);

        // Save the result directly on the song.
        song.cover = imageUrl;

        return imageUrl;
    } catch (error) {
        console.error(
            `Could not load artwork for "${song.title}":`,
            error
        );

        return null;
    }
}


// Loads a song's artwork into an image element on demand.
async function setSongCover(img, song) {
    if (!img || !song) return;

    // Track which song this image element currently represents.
    const requestedSrc = song.src;
    img.dataset.mp3ArtSource = requestedSrc;

    const imageUrl = await ensureMp3Art(song);

    if (!imageUrl) return;

    // Prevent an older request from overwriting a newer song's cover.
    if (img.dataset.mp3ArtSource !== requestedSrc) return;

    img.src = imageUrl;
}


function updateMediaSessionMetadata(song) {
    if (!('mediaSession' in navigator)) return;

    ensureMp3Art(song).then(imageUrl => {
        // Ignore failed extraction or an outdated song request.
        if (!imageUrl || playlist[currentSong] !== song) return;

        navigator.mediaSession.metadata = new MediaMetadata({
            title: song.title,
            artist: song.artist,
            artwork: [
                { src: imageUrl, sizes: '96x96' },
                { src: imageUrl, sizes: '128x128' },
                { src: imageUrl, sizes: '192x192' },
                { src: imageUrl, sizes: '256x256' },
                { src: imageUrl, sizes: '384x384' },
                { src: imageUrl, sizes: '512x512' }
            ]
        });
    }).catch(error => {
        console.error(
            `Could not update media metadata for "${song.title}":`,
            error
        );
    });
}



// Release temporary image resources when the page is being unloaded.
window.addEventListener("pagehide", () => {
    for (const url of mp3ArtUrls) {
        URL.revokeObjectURL(url);
    }

    mp3ArtUrls.clear();
    mp3ArtCache.clear();
});

let DARKMODE = true;

const playlist = [
  {
    title: "Cordero", //0
    artist: "Manuel Bonilla",
    src: "songs/Cordero.mp3",
    cover: getMp3Art("songs/Cordero.mp3"),
  },
  {
    title: "Escucharte Hablar / Dios Ha Sido Bueno",
    artist: "Marcos Witt/Indiomar/Dariana",
    src: "songs/SpotiDownloader.com - Escucharte Hablar _ Dios Ha Sido Bueno - Marcos Witt.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Escucharte Hablar _ Dios Ha Sido Bueno - Marcos Witt.mp3"),
  },
  {
    title: "Como Una Flor Ft. Los Hermanos Reyes",
    artist: "Hermanos Osorio, Los Hermanos Reyes",
    src: "songs/Como Una Flor (Versión Los Hermanos Reyes).mp3",
    cover: getMp3Art("songs/Como Una Flor (Versión Los Hermanos Reyes).mp3"),
  },
  {
    title: "Que lindo es mi Cristo",
    artist: "Wilson Camey, Los Hermanos Reyes",
    src: "songs/Que lindo es mi Cristo.mp3",
    cover: getMp3Art("songs/Que lindo es mi Cristo.mp3"),
  },
  {
    title: "Confía En El Señor Ft Francisco Orantes",
    artist: "Hermanos Osorio, Francisco Orantes",
    src: "songs/Confía en el Señor - Hermanos Osorio.mp3",
    cover: getMp3Art("songs/Confía en el Señor - Hermanos Osorio.mp3"),
  },
  {
    title: "Cuando Muera Yo Ft. Los Hermanos Reyes",//5
    artist: "Los Voceros de Cristo, Los Hermanos Reyes",
    src: "songs/Cuando Muera Yo.mp3",
    cover: getMp3Art("songs/Cuando Muera Yo.mp3"),
    video: "videos/Voceros2.mp4",
  },
  {
    title: "A Tu Lado en el Cielo",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - A Tu Lado en el Cielo - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - A Tu Lado en el Cielo - Los Voceros de Cristo.mp3"),
    video: "videos/Voceros1.mp4"
  },
  {
    title: "Es El Amor",
    artist: "Duo Hermanos Devia",
    src: "songs/SpotiDownloader.com - Es El Amor - Duo Hermanos Devia.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Es El Amor - Duo Hermanos Devia.mp3"),
  },
  {
    title: "Apocalipsis 15:3",//8
    artist: "Los Voceros de Cristo/Armando Trujillo",
    src : "songs/SpotiDownloader.com - Apocalipsis 15_3 - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Apocalipsis 15_3 - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Exitos de Recuerdos Ft. Los Hermanos Reyes",
    artist: "Los Milagros de Cristo/Los Hermanos Reyes",
    src: "songs/Exitos.mp3",
    cover: getMp3Art("songs/Exitos.mp3"),
  },
  {
    title: "Oh Alma Mía (2024)",//10
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Oh Alma Mía - En Vivo Desde El Salvador - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Oh Alma Mía - En Vivo Desde El Salvador - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Oh Alma Mía Ft Julio Melgar (2016)",
    artist: "Los Voceros de Cristo, Julio Melgar",
    src: "songs/Oh Alma Mia 2018.mp3",
    cover: getMp3Art("songs/Oh Alma Mia 2018.mp3"),
  },
  {
    title: "Oh Alma Mía (2002)",
    artist: "Los Voceros de Cristo",
    src: "songs/a5.mp3",
    cover: getMp3Art("songs/a5.mp3"),
  },
  {
    title: "Oh Alma Mía (2000)",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Oh alma mía - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Oh alma mía - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Escogido Fui de Dios (2025)",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Escogido fui de Dios (Nuevos Horizontes) - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Escogido fui de Dios (Nuevos Horizontes) - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Yo Te Esperare",//15
    artist: "Los Hermanos Reyes",
    src: "songs/Reyes.mp3",
    cover: getMp3Art("songs/Reyes.mp3"),
  },
  {
    title: "Soy Feliz",
    artist: "Los Hermanos Reyes",
    src: "songs/Soy feliz.mp3",
    cover: getMp3Art("songs/Soy feliz.mp3"),
  },
  {
    title: "La Biblia",
    artist: "Manuel Bonilla",
    src: "songs/song2.mp3",
    cover: getMp3Art("songs/song2.mp3"),
  },
  {
    title: "En Mi Casa Vive Jesús",
    artist: "Francisco Orantes/Marilú Orantes",
    src: "songs/SpotiDownloader.com - En Mi Casa Vive Jesús - Francisco Orantes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - En Mi Casa Vive Jesús - Francisco Orantes.mp3"),
  },
  {
    title: "Loor a ti mi Dios v2",
    artist: "Los Voceros de Cristo",
    src: "songs/Loor2.mp3",
    cover: getMp3Art("songs/Loor2.mp3"),
  },
  {
    title: "Mi cántaro vacío",//20
    artist: "Los Voceros de Cristo",
    src: "songs/cántaro.mp3",
    cover: getMp3Art("songs/cántaro.mp3"),
  },
  {
    title: "Loor A Ti Mi Dios (2024)",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Loor A Ti Mi Dios - En Vivo Desde El Salvador - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Loor A Ti Mi Dios - En Vivo Desde El Salvador - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Escogido Fui de Dios (2024)",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Escogido Fui de Dios - En Vivo Desde El Salvador - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Escogido Fui de Dios - En Vivo Desde El Salvador - Los Voceros de Cristo.mp3"),
  },
  {
    title: "El volverá", //23
    artist: "Los Voceros de Cristo/Aníbal Marroquín",
    src: "songs/volverá.mp3",
    cover: getMp3Art("songs/volverá.mp3"),
  },
  {
    title: "Que Feliz Estoy",//24
    artist: "Francisco Orantes",
    src: "songs/SpotiDownloader.com - Que Feliz Estoy - Francisco Orantes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Que Feliz Estoy - Francisco Orantes.mp3"),
  },
  {
    title: "Por Herencia",//25
    artist: "Francisco Orantes/Marilú Orantes",
    src: "songs/Por Herencia.mp3",
    cover: getMp3Art("songs/Por Herencia.mp3"),
  },
  {
    title: "Jesús",//26
    artist: "Francisco Orantes",
    src: "songs/Jesús.mp3",
    cover: getMp3Art("songs/Jesús.mp3"),
  },
  {
    title: "Necesito De Ti",//27
    artist: "Francisco Orantes",
    src: "songs/Necesito De Ti.mp3",
    cover: getMp3Art("songs/Necesito De Ti.mp3"),
  },
  {
    title: "Te Necesito",//28
    artist: "Los Hermanos Reyes",
    src: "songs/Te necesito.mp3",
    cover: getMp3Art("songs/Te necesito.mp3"),
  },
  {
    title: "Su amor siempre es su amor",//29
    artist: "Los Voceros de Cristo/Ruth E. Gomez",
    src: "songs/su amor.mp3",
    cover: getMp3Art("songs/su amor.mp3"),
  },
  {
    title: "La Perdida Oveja",//30
    artist: "Los Voceros de Cristo/Leonel Tuchez",
    src: "songs/La perdida oveja.mp3",
    cover: getMp3Art("songs/La perdida oveja.mp3"),
  },
  {
    title: "La Biblia dice que el hombre",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - La Biblia dice que el hombre - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La Biblia dice que el hombre - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Te Doy Gracias",
    artist: "Los Hermanos Reyes/Leonel Tuchez",
    src: "songs/song27.mp3",
    cover: getMp3Art("songs/song27.mp3"),
  },
  {
    title: "Nicodemo",
    artist: "Leonel Tuchez",
    src: "songs/Nicodemo.mp3",
    cover: getMp3Art("songs/Nicodemo.mp3"),
  },
  {
    title: "Amartesolo a ti Señor",
    artist: "Los Hermanos Reyes",
    src: "songs/Amarte.mp3",
    cover: getMp3Art("songs/Amarte.mp3"),
  },
  {
    title: "Que Bueno es El Señor",//35
    artist: "Los Hermanos Reyes",
    src: "songs/Que Bueno es El Señor.mp3",
    cover: getMp3Art("songs/Que Bueno es El Señor.mp3"),
  },
  {
    title: "He peleado la batalla",
    artist: "Los Hermanos Reyes",
    src: "songs/He peleado la batalla.mp3",
    cover: getMp3Art("songs/He peleado la batalla.mp3"),
  },
  {
    title: "Si Mi Pueblo Se Humillare",
    artist: "Los Hermanos Reyes",
    src: "songs/pueblo.mp3",
    cover: getMp3Art("songs/pueblo.mp3"),
  },
  {
    title: "Tengo un Dios",
    artist: "Los Hermanos Reyes",
    src: "songs/Tengo un Dios.mp3",
    cover: getMp3Art("songs/Tengo un Dios.mp3"),
  },
  {
    title: "Hay un Dios",
    artist: "Los Hermanos Reyes",
    src: "songs/Hay un Dios.mp3",
    cover: getMp3Art("songs/Hay un Dios.mp3"),
  },
  {
    title: "Hay una Ciudad",//40
    artist: "Los Hermanos Reyes",
    src: "songs/Hay una ciudad.mp3",
    cover: getMp3Art("songs/Hay una ciudad.mp3"),
  },
  {
    title: "Alla en los Olivos",
    artist: "Los Hermanos Reyes",
    src: "songs/Alla en los olivos.mp3",
    cover: getMp3Art("songs/Alla en los olivos.mp3"),
  },
  {
    title: "Como una Flor",
    artist: "Los Hermanos Reyes",
    src: "songs/song19.mp3",
    cover: getMp3Art("songs/song19.mp3"),
  },
  {
    title: "Como Una Flor - (EN VIVO)",
    artist: "Wilson Camey/Los Hermanos Reyes",
    src: "songs/Como Una Flor - En vivo - Wilson Camey.mp3",
    cover: getMp3Art("songs/Como Una Flor - En vivo - Wilson Camey.mp3"),
  },
  {
    title: "Alto Precio - (EN VIVO)",
    artist: "Wilson Camey/Los Hermanos Reyes",
    src: "songs/Alto Precio - En vivo - Wilson Camey.mp3",
    cover: getMp3Art("songs/Alto Precio - En vivo - Wilson Camey.mp3"),
  },
  {
    title: "Alto Precio",//45
    artist: "Los Hermanos Reyes",
    src: "songs/Alto Precio.mp3",
    cover: getMp3Art("songs/Alto Precio.mp3"),
  },
  {
    title: "Que Contento Estoy - (EN VIVO)",
    artist: "Wilson Camey/Los Hermanos Reyes",
    src: "songs/Que Contento Estoy - En vivo - Wilson Camey.mp3",
    cover: getMp3Art("songs/Que Contento Estoy - En vivo - Wilson Camey.mp3"),
  },
  {
    title: "Contento Estoy",
    artist: "Los Hermanos Reyes",
    src: "songs/Contento Estoy.mp3",
    cover: getMp3Art("songs/Contento Estoy.mp3"),
  },
  {
    title: "Jesús es mi Refugio",
    artist: "Los Voceros de Cristo",
    src: "songs/Refugio.mp3",
    cover: getMp3Art("songs/Refugio.mp3"),
  },
  {
    title: "Vivir Cantado",
    artist: "Julio Elias",
    src: "songs/Julio Elias.mp3",
    cover: getMp3Art("songs/Julio Elias.mp3"),
  },
  {
    title: "Buscale",//50
    artist: "Óscar Medina",
    src: "songs/Buscale.mp3",
    cover: getMp3Art("songs/Buscale.mp3"),
  },
  {
    title: "Te Estoy Esperando",
    artist: "Leonel Tuchez",
    src: "songs/Esperando.mp3",
    cover: getMp3Art("songs/Esperando.mp3"),
  },
  {
    title: "Tengo Un Dios - Julio Elías",
    artist: "Julio Elias",
    src: "songs/Tengo Un Dios - Julio Elías.mp3",
    cover: getMp3Art("songs/Tengo Un Dios - Julio Elías.mp3"),
  },
  {
    title: "Agradecimiento",
    artist: "Manuel Bonilla",
    src: "songs/Agradecimiento - Manuel Bonilla.mp3",
    cover: getMp3Art("songs/Agradecimiento - Manuel Bonilla.mp3"),
  },
  {
    title: "Todo el Mundo Busca",
    artist: "Wilson Camey",
    src: "songs/Todo el Mundo Busca - Wilson Camey.mp3",
    cover: getMp3Art("songs/Todo el Mundo Busca - Wilson Camey.mp3"),
  },
  {
    title: "Tu Fidelidad",//55
    artist: "Marcos Witt/Alex Campos",
    src: "songs/a6.mp3",
    cover: getMp3Art("songs/a6.mp3"),
  },
  {
    title: "Me Dicen Que Me Aman",
    artist: "Jesús Adrián Romero",
    src: "songs/a4.mp3",
    cover: getMp3Art("songs/a4.mp3"),
  },
  {
    title: "Renuévame",
    artist: "Marcos Witt",
    src: "songs/a2.mp3",
    cover: getMp3Art("songs/a2.mp3"),
  },
  {
    title: "Quien me podrá separar",
    artist: "Los Hermanos Reyes",
    src: "songs/a3.mp3",
    cover: getMp3Art("songs/a3.mp3"),
  },
  {
    title: "En Paz",
    artist: "Daniel Calveti",
    src: "songs/a1.mp3",
    cover: getMp3Art("songs/a1.mp3"),
  },
/*  {
    title: "Prometí aceptar tu palabra",
    artist: "Julio Elias",
    src: "songs/Prometí aceptar tu palabra.mp3",
    cover: "images/cover2.jpg"
  },*/
  {
    title: "Primero Dios, Vol. 5",//60
    artist: "Agustin Amador",
    src: "songs/Primero Dios, Vol. 5.mp3",
    cover: getMp3Art("songs/Primero Dios, Vol. 5.mp3"),
  },
  {
    title: "Ahora Soy Feliz",
    artist: "Los Hermanos Reyes",
    src: "songs/song1.mp3",
    cover: getMp3Art("songs/song1.mp3"),
  },
  {
    title: "Un Grano de Arena",
    artist: "Manuel Bonilla",
    src: "songs/Un Grano De Arena.mp3",
    cover: getMp3Art("songs/Un Grano De Arena.mp3"),
  },
{ 
    title: "Oh Juventud",
    artist: "Zulmy Mejia",
    src: "songs/Zulmy.mp3",
    cover: getMp3Art("songs/Zulmy.mp3"),
},
{
    title: "Cristo por su Iglesia viene",
    artist: "Los Voceros de Cristo",
    src: "songs/Cristo.mp3",
    cover: getMp3Art("songs/Cristo.mp3"),
},
{
    title: "Loor a ti mi Dios",//65
    artist: "Los Voceros de Cristo",
    src: "songs/Loor.mp3",
    cover: getMp3Art("songs/Loor.mp3"),
},
{
    title: "Todos Deben de Saber/Conocer",
    artist: "Los Hermanos Reyes/Manuel Bonilla",
    src: "songs/song28.mp3",
    cover: getMp3Art("songs/song28.mp3"),
},
{
    title: "Esa Roca",//67
    artist: "Francisco Orantes",
    src: "songs/song3.mp3",
    cover: getMp3Art("songs/song3.mp3"),
},
{
    title: "El Amor de Dios",
    artist: "Manuel Bonilla",
    src: "songs/song4.mp3",
    cover: getMp3Art("songs/song4.mp3"),
},
{
    title: "En El Monte Cavalrio",
    artist: "Manuel Bonilla",
    src: "songs/song5.mp3",
    cover: getMp3Art("songs/song5.mp3"),
},
{
    title: "No Te Voy A Dejar",//70
    artist: "Leonel Tuchez",
    src: "songs/song6.mp3",
    cover: getMp3Art("songs/song6.mp3"),
},
{
    title: "Supe Que Me Amabas",
    artist: "Marcela Gandara",
    src: "songs/song7.mp3",
    cover: getMp3Art("songs/song7.mp3"),
},
{
    title: "A Quien Iremos",
    artist: "Los Hermanos Reyes",
    src: "songs/song8.mp3",
    cover: getMp3Art("songs/song8.mp3"),
},
{
    title: "Llegó el Amor",
    artist: "Aníbal Marroquin",
    src: "songs/song9.mp3",
    cover: getMp3Art("songs/song9.mp3"),
},
{
    title: "Confía En El Señor",
    artist: "Francisco Orantes",
    src: "songs/song10.mp3",
    cover: getMp3Art("songs/song10.mp3"),
},
{
    title: "Escogido fui de Dios",//75
    artist: "Los Voceros de Cristo",
    src: "songs/song11.mp3",
    cover: getMp3Art("songs/song11.mp3"),
},
{
    title: "Todo Va a Estar Bien",
    artist: "Redimi2/Evan Craft",
    src: "songs/Bienn.mp3",
    cover: getMp3Art("songs/Bienn.mp3"),
},
{
    title: "Más Rico Del Mundo",
    artist: "Evan Craft",
    src: "songs/Más_Rico_Del_Mundo.mp3",
    cover: getMp3Art("songs/Más_Rico_Del_Mundo.mp3"),
},
{
    title: "La Milla Extra",
    artist: "Evan Craft",
    src: "songs/La Milla Extra.mp3",
    cover: getMp3Art("songs/La Milla Extra.mp3"),
},
{
    title: "Desesperado",
    artist: "Evan Craft",
    src: "songs/Desesperado.mp3",
    cover: getMp3Art("songs/Desesperado.mp3"),
    libs: ["favorites", "spanish"]
},
{
    title: "Sueños",//80
    artist: "Un Corazón",
    src: "songs/song14.mp3",
    cover: getMp3Art("songs/song14.mp3"),
    libs: ["favorites", "spanish"]
},
{
    title: "¿Cómo Podré Pagarte?",
    artist: "Leonel Tuchez",
    src: "songs/song15.mp3",
    cover: getMp3Art("songs/song15.mp3"),
    libs: ["favorites", "spanish"]
},
{
    title: "Más Que Nunca Ft. Danilo Montero",
    artist: "Un Corazón",
    src: "songs/song16.mp3",
    cover: getMp3Art("songs/song16.mp3"),
    libs: ["favorites", "spanish"]
},
{
    title: "Cuando Te Encontré",
    artist: "Rojo/Strings & Heart",
    src: "songs/Cuando (1).mp3",
    cover: getMp3Art("songs/Cuando (1).mp3"),
    libs: ["favorites", "spanish"]
},
{
    title: "Eres Todopoderoso",
    artist: "Rojo",
    src: "songs/song12.mp3",
    cover: getMp3Art("songs/song12.mp3"),
    libs: ["favorites", "spanish"]
},
{
    title: "Tu Amor Hace Eco En Todo Mi Universo", //85
    artist: "Rojo",
    src: "songs/song17.mp3",
    cover: getMp3Art("songs/song17.mp3"),
    libs: ["favorites", "spanish"]
},
{
    title: "Es Lo Que Quiero",
    artist: "Emmanuel y Linda",
    src: "songs/Es Lo Que Quiero.mp3",
    cover: getMp3Art("songs/Es Lo Que Quiero.mp3"),
},
{
    title: "Si No Fuera Por Ti",
    artist: "Rojo",
    src: "songs/Si No Fuera Por Ti.mp3",
    cover: getMp3Art("songs/Si No Fuera Por Ti.mp3"),
},
{
    title: "Siguiéndote Los Pasos",
    artist: "Rojo",
    src: "songs/Pasos.mp3",
    cover: getMp3Art("songs/Pasos.mp3"),
},
{
    title: "Has Cambiado mi lamento",
    artist: "Los Hermanos Reyes",
    src: "songs/lamento.mp3",
    cover: getMp3Art("songs/lamento.mp3"),
},
{
    title: "Deja las Drogas",//90
    artist: "Aníbal Marroquín",
    src: "songs/song22.mp3",
    cover: getMp3Art("songs/song22.mp3"),
},
{
    title: "A Luchar Hermano",
    artist: "Aníbal Marroquín",
    src: "songs/song23.mp3",
    cover: getMp3Art("songs/song23.mp3"),
},
{
    title: "Josué 1: 8 Y 9",
    artist: "Leonel Tuchez",
    src: "songs/song24.mp3",
    cover: getMp3Art("songs/song24.mp3"),
},
{
    title: "Los Que Esperan En Jehová",
    artist: "Manuel Bonilla",
    src: "songs/Esperan.mp3",
    cover: getMp3Art("songs/Esperan.mp3"),
},
{
    title: "He Peleado la Batalla",
    artist: "Luismi Acosta y Gloria de Dios",
    src: "songs/Luismi.mp3",
    cover: getMp3Art("songs/Luismi.mp3"),
},
{
    title: "Que Bueno Es El Señor",//95
    artist: "Luismi Acosta y Gloria de Dios",
    src: "songs/SpotiDownloader.com - Que bueno es el Señor - Luismi Acosta y Gloria de Dios.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Que bueno es el Señor - Luismi Acosta y Gloria de Dios.mp3"),
},
{
    title: "Jesús Pt. 2",
    artist: "Lead/Musiko",
    src: "songs/Pt 2.mp3",
    cover: getMp3Art("songs/Pt 2.mp3"),
},
{
    title: "Lo Que Quieras Tú",
    artist: "La Feria Oficial/Redimi2",
    src: "songs/Quieras.mp3",
    cover: getMp3Art("songs/Quieras.mp3"),
    video: "videos/LaFeria1.mp4"
},
{
    title: "Una Locura",
    artist: "Musiko/La Feria Oficial",
    src: "songs/SpotiDownloader.com - Una Locura - Musiko.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Una Locura - Musiko.mp3"),
},
{
    title: "GOZO",
    artist: "Miel San Marcos/Redimi2",
    src: "songs/GOZO.mp3",
    cover: getMp3Art("songs/GOZO.mp3"),
},
{
    title: "El Nombre De Jesús",//100
    artist: "Redimi2, Christine D'Clario",
    src: "songs/Nombre.mp3",
    cover: getMp3Art("songs/Nombre.mp3"),
    video: "videos/Redimi2.mp4"
},
{
    title: "Espíritu Santo",
    artist: "Redimi2, Barak",
    src: "songs/Espíritu.mp3",
    cover: getMp3Art("songs/Espíritu.mp3"),
},
{
    title: "Viviré",
    artist: "Redimi2, Evan Craft",
    src: "songs/Viviré.mp3",
    cover: getMp3Art("songs/Viviré.mp3"),
},
{
    title: "NO HAY NADA IMPOSIBLE",
    artist: "Redimi2/Danny Gokey",
    src: "songs/Gokey.mp3",
    cover: getMp3Art("songs/Gokey.mp3"),
    video: "videos/Redimi8.mp4",
},
{
    title: "La Casa De Jehová",
    artist: "Redimi2/Barak",
    src: "songs/Barak.mp3",
    cover: getMp3Art("songs/Barak.mp3"),
},
{
    title: "Arde En Mi",//105
    artist: "Evan Craft, Redimi2",
    src: "songs/Arde.mp3",
    cover: getMp3Art("songs/Arde.mp3"),
},
{
    title: "Del Salmo 23",
    artist: "Redimi2/Distrito Royal",
    src: "songs/SpotiDownloader.com - Del Salmo 23 - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Del Salmo 23 - Redimi2.mp3"),
},
{
    title: "El Mood",
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - El mood - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - El mood - Redimi2.mp3"),
    video: "videos/Redimi1.mp4",
},
{
    title: "dIOS",
    artist: "Kim Richards/Indiomar/Redimi2",
    src: "songs/SpotiDownloader.com - dIOS - Kim Richards.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - dIOS - Kim Richards.mp3"),
    video: "videos/dIOS.mp4",
},
{
    title: "Flipando",
    artist: "Redimi2/Natan El Profeta",
    src: "songs/Flipando.mp3",
    cover: getMp3Art("songs/Flipando.mp3"),
},
{
    title: "Cumbia de Mi Libertad",//110
    artist: "Redimi2",
    src: "songs/Redimi2 - Cumbia de Mi Libertad (video oficial)_320p.mp3",
    cover: getMp3Art("songs/Redimi2 - Cumbia de Mi Libertad (video oficial)_320p.mp3"),
    video: "videos/Redimi4.mp4",
},
{
    title: "CMR4: El Museo",
    artist: "Alex Zurdo/Natan El Profeta",
    src: "songs/SpotiDownloader.com - CMR4_ El Museo - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - CMR4_ El Museo - Alex Zurdo.mp3"),
    video: "videos/AlexZurdo3.mp4",
},
{
    title: "Gracias Gracias Gracias",
    artist: "Redimi2/Madiel Lara",
    src: "songs/SpotiDownloader.com - Gracias Gracias Gracias - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Gracias Gracias Gracias - Redimi2.mp3"),
},
{
    title: "El Culpable ft Dariana",
    artist: "Alex Zurdo, Funky, Dariana",
    src: "songs/El Culpable - Alex Zurdo, Funky ft. Dariana (Video Oficial)_320p.mp3",
    cover: getMp3Art("songs/El Culpable - Alex Zurdo, Funky ft. Dariana (Video Oficial)_320p.mp3"),
},
{
    title: "INFINITO",
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - INFINITO - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - INFINITO - Madiel Lara.mp3"),
    video: "videos/MadielLara2.mp4",
},
{
    title: "A Pesar de Mí",//115
    artist: "Alex Zurdo/Funky/Redimi2/Un Corazón/Abby Valdez/Indiomar",
    src: "songs/SpotiDownloader.com - A Pesar de Mí (feat. Un Corazón, Abby Valdez, Indiomar) - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - A Pesar de Mí (feat. Un Corazón, Abby Valdez, Indiomar) - Alex Zurdo.mp3"),
},
{
    title: "365",
    artist: "Dariana",
    src: "songs/SpotiDownloader.com - 365 - Dariana.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - 365 - Dariana.mp3"),
},
{
    title: "Polaris",
    artist: "Dariana",
    src: "songs/SpotiDownloader.com - Polaris - Dariana.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Polaris - Dariana.mp3"),
},
{
    title: "Exaltación",
    artist: "Redimi2/Averly Morillo",
    src: "songs/SpotiDownloader.com - Exaltación - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Exaltación - Redimi2.mp3"),
},
{
    title: "Mi Padre",
    artist: "Redimi2, Samantha Kate, Distrito Royal",
    src: "songs/padre.mp3",
    cover: getMp3Art("songs/padre.mp3"),
},
{
    title: "Mi Dios Puede",//120
    artist: "Redimi2/Sarai Rivera",
    src: "songs/puede.mp3",
    cover: getMp3Art("songs/puede.mp3"),
},
{
    title: "VUELVO A TI",
    artist: "Redimi2/Betsy Jo",
    src: "songs/VUELVO.mp3",
    cover: getMp3Art("songs/VUELVO.mp3"),
},
{
    title: "Gracias",
    artist: "Redimi2, Marcos Brunet",
    src: "songs/GraciasR.mp3",
    cover: getMp3Art("songs/GraciasR.mp3"),
},
{
    title: "Be Alright",
    artist: "Evan Craft, Danny Gokey, Redimi2",
    src: "songs/Be Alright.mp3",
    cover: getMp3Art("songs/Be Alright.mp3"),
    video: "videos/Redimi3.mp4"
},
{
    title: "Eres Mi Bendicion",
    artist: "Funky, Alex Zurdo",
    src: "songs/SpotiDownloader.com - Eres Mi Bendicion (feat. Alex Zurdo) - Funky.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Eres Mi Bendicion (feat. Alex Zurdo) - Funky.mp3"),
},
{
    title: "Pentagrama",//125
    artist: "Alex Zurdo",
    src: "songs/Penta.mp3",
    cover: getMp3Art("songs/Penta.mp3"),
    lrc: "LRC files/Pentagrama - Alex Zurdo.lrc",
},
{
    title: "Empezar de Nuevo",
    artist: "Kike Pavón/Funky",
    src: "songs/Empezar.mp3",
    cover: getMp3Art("songs/Empezar.mp3"),
    lrc: "LRC files/Empezar de Nuevo - Kike Pavón, Funky.lrc",
},
{
    title: "Soy Soldado",
    artist: "Alex Campos/Redimi2",
    src: "songs/soldado.mp3",
    cover: getMp3Art("songs/soldado.mp3"),
},
{
    title: "Todo Lo Has Cambiado",
    artist: "Danilo Montero/Su Presencia/Thalles Roberto/Victoria Montero",
    src: "songs/Cambiado.mp3",
    cover: getMp3Art("songs/Cambiado.mp3"),
},
{
    title: "Cuando Yo Te Conocí",
    artist: "Alex Zurdo",
    src: "songs/Cuando.mp3",
    cover: getMp3Art("songs/Cuando.mp3"),
},
{
    title: "Tú Me Llamas (feat. Musiko)",//130
    artist: "Deluz/Musiko",
    src: "songs/llamas.mp3",
    cover: getMp3Art("songs/llamas.mp3"),
},
{
    title: "Soñe",
    artist: "Musiko/Josh Gamez",
    src: "songs/SpotiDownloader.com - Soñe - Musiko.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Soñe - Musiko.mp3"),
},
{
    title: "Solo tú",
    artist: "Un Corazón, Lead, Kim Richards, Louie Abrego",
    src: "songs/Solo tú.mp3",
    cover: getMp3Art("songs/Solo tú.mp3"),
},
{
    title: "Fiesta",
    artist: "Un Corazón/Louie Abrego/Kim Richards/Alex Zurdo",
    src: "songs/Fiesta.mp3",
    cover: getMp3Art("songs/Fiesta.mp3"),
},
{
    title: "Que lo sepa la calle",
    artist: "Un Corazón, Lead, Kim Richards",
    src: "songs/la calle.mp3",
    cover: getMp3Art("songs/la calle.mp3"),
    video: "videos/UnCorazon3.mp4"
},
{
    title: "está bien no estar bien :):",//135
    artist: "PRISMA Más Vida/Un Corazón",
    src: "songs/bien.mp3",
    cover: getMp3Art("songs/bien.mp3"),
},
{
    title: "REAL",
    artist: "PRISMA Más Vida/Samu Robles",
    src: "songs/REAL.mp3",
    cover: getMp3Art("songs/REAL.mp3"),
},
{
    title: "Gracias (Remix)",
    artist: "Majo y Dan/Musiko",
    src: "songs/G_Remix.mp3",
    cover: getMp3Art("songs/G_Remix.mp3"),
},
{
    title: "Que Pase El Mundo",
    artist: "Majo y Dan",
    src: "songs/song6 (1).mp3",
    cover: getMp3Art("songs/song6 (1).mp3"),
    video: "videos/majoYDan1.mp4",
    lrc: "LRC files/Que Pase El Mundo - Majo y Dan.lrc",
},
{
    title: "Gracias",
    artist: "Majo y Dan, Musiko",
    src: "songs/song7 (1).mp3",
    cover: getMp3Art("songs/song7 (1).mp3"),
    video: "videos/gracias.mp4",
    lrc: "LRC files/Gracias - Majo y Dan, Musiko.lrc",
},
{
    title: "Es por Fe",//140
    artist: "Generación 12/Musiko/Stefy Espinosa",
    src: "songs/SpotiDownloader.com - Es por Fe - Generación 12.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Es por Fe - Generación 12.mp3"),
},
{
    title: "Si Puedes Creer",
    artist: "Musiko/Majo y Dan",
    src: "songs/Si Puedes Creer.mp3",
    cover: getMp3Art("songs/Si Puedes Creer.mp3"),
},
{
    title: "Lo Que Pasó Pasó",
    artist: "Musiko/Pedro Pablo Quintero",
    src: "songs/SpotiDownloader.com - Lo Que Pasó Pasó - Musiko.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Lo Que Pasó Pasó - Musiko.mp3"),
    lrc: "LRC files/Lo Que Paso Paso.lrc",
},
{
    title: "Laberintos",
    artist: "La Feria Oficial/Majo y Dan",
    src: "songs/song25.mp3",
    cover: getMp3Art("songs/song25.mp3"),
},
{
    title: "El Secreto",
    artist: "Majo y Dan",
    src: "songs/song26.mp3",
    cover: getMp3Art("songs/song26.mp3"),
},
{
    title: "Vida Encontré",//145
    artist: "Majo y Dan",
    src: "songs/song13.mp3",
    cover: getMp3Art("songs/song13.mp3"),
    video: "videos/majoYDan2.mp4",
    lrc: "LRC files/Vida Encontré - Majo y Dan.lrc",
},
{
    title: "Volverás",
    artist: "Majo y Dan",
    src: "songs/Volverás.mp3",
    cover: getMp3Art("songs/Volverás.mp3"),
},
{
    title: "Juró Volver",
    artist: "Majo y Dan",
    src: "songs/song10 (1).mp3",
    cover: getMp3Art("songs/song10 (1).mp3"),
},
{
    title: "no te vas",
    artist: "PRISMA Más Vida/Majo y Dan",
    src: "songs/song9 (1).mp3",
    cover: getMp3Art("songs/song9 (1).mp3"),
},
  /*CHRISTMAS SONGS
  {
    title: "Ha Nacido (Venid y Adoremos)",
    artist: "Un Corazón",
    src: "songs/nacido.mp3",
    cover: "images/nacido.jpg",
  },
  {
    title: "Gloria en las Alturas",
    artist: "Jonathan & Sarah Jerez",
    src: "songs/gloria.mp3",
    cover: "images/gloria.jpg",
  },
  {
    title: "Medley Navideño",
    artist: "Los Hermanos Osorio, Evelyn Edith GT",
    src: "songs/medley.mp3",
    cover: "images/medley.png",
  },*/
{
    title: "En Las Penas de Mi Alma Ft. Los Voceros de Cristo",//149
    artist: "Los Milagros de Cristo/Los Voceros de Cristo",
    src: "songs/Los Milagros de Cristo ft. Los Voceros de Cristo - En Las Penas de Mi Alma - 35 Años (En Vivo)_320p.mp3",
    cover: getMp3Art("songs/Los Milagros de Cristo ft. Los Voceros de Cristo - En Las Penas de Mi Alma - 35 Años (En Vivo)_320p.mp3"),
    video: "videos/Voceros3.mp4",
},
{
    title: "Salmo 23",// 150
    artist: "Leonel Tuchez",
    src: "songs/SpotiDownloader.com - Salmo 23 - Leonel Tuchez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Salmo 23 - Leonel Tuchez.mp3"),
},
{
    title: "Esta Cayendo",
    artist: "Jose Luis Reyes",
    src: "songs/SpotiDownloader.com - Esta Cayendo - Jose Luis Reyes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Esta Cayendo - Jose Luis Reyes.mp3"),
},
{
    title: "BUENA ONDA",//152
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - BUENA ONDA - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - BUENA ONDA - Redimi2.mp3"),
    video: "videos/Redimi6.mp4",
},
{
    title: "TENGO EL DON",
    artist: "Redimi2/Ander Brock",
    src: "songs/SpotiDownloader.com - TENGO EL DON - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - TENGO EL DON - Redimi2.mp3"),
    video: "videos/Redimi5.mp4",
},
{
    title: "Abba",
    artist: "Redimi2/Distrito Royal/Samantha Kate",
    src: "songs/SpotiDownloader.com - Abba - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Abba - Redimi2.mp3"),
},
{
    title: "Bacha Drill",//155
    artist: "Redimi2/Madiel Lara",
    src: "songs/SpotiDownloader.com - Bacha Drill - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Bacha Drill - Redimi2.mp3"),
},
{
    title: "Colores",
    artist: "Redimi2/Funky/Alex Zurdo",
    src: "songs/SpotiDownloader.com - Colores - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Colores - Redimi2.mp3"),
    video: "videos/Redimi7.mp4",
},
{
    title: "A Pesar de Mí - Live",
    artist: "Redimi2/Funky/Alex Zurdo/Indiomar",
    src: "songs/SpotiDownloader.com - A Pesar de Mí - Live - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - A Pesar de Mí - Live - Redimi2.mp3"),
},
{
    title: "Esto Suena Bien",
    artist: "Redimi2/Alex Zurdo/Oveja Cosmica",
    src: "songs/SpotiDownloader.com - Esto Suena Bien - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Esto Suena Bien - Redimi2.mp3"),
},
{
    title: "Quita y Pon",//159
    artist: "Alex Zurdo/Funky/Redimi2/Peter Metivier",
    src: "songs/SpotiDownloader.com - Quita y Pon (feat. Peter Metivier) - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Quita y Pon (feat. Peter Metivier) - Alex Zurdo.mp3"),
    video: "videos/AlexZurdo1.mp4",
},
  {
    title: "Replay",//160
    artist: "Redimi2, Samantha Kate",
    src: "songs/SpotiDownloader.com - Replay - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Replay - Redimi2.mp3"),
  },
  {
    title: "Exagerado amor",
    artist: "Redimi2, Evan Craft, Distrito Royal, Camila Sofía",
    src: "songs/SpotiDownloader.com - Exagerado amor - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Exagerado amor - Redimi2.mp3"),
  },
  {
    title: "¿A quién iré?",
    artist: "Redimi2/Kim Richards/Distrito Royal/Melody Jaine",
    src: "songs/SpotiDownloader.com - ¿A quién iré_ - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - ¿A quién iré_ - Redimi2.mp3"),
  },
  {
    title: "Por Siempre",
    artist: "Redimi2, Ander Bock, Samantha Kate",
    src: "songs/SpotiDownloader.com - Por Siempre - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Por Siempre - Redimi2.mp3"),
    video: "videos/Redimi13.mp4",
  },
  {
    title: "Jesús viral",
    artist: "Redimi2/Distrito Royal",
    src: "songs/SpotiDownloader.com - Jesús viral - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Jesús viral - Redimi2.mp3"),
  },
  {
    title: "Como David", //165
    artist: "Redimi2/Betsy Jo/Melody Jaine",
    src: "songs/SpotiDownloader.com - Como David - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Como David - Redimi2.mp3"),
    video: "videos/Redimi14.mp4",
  },
  {
    title: "Alabaré",
    artist: "Nacho/Redimi2/Alex Zurdo",
    src: "songs/SpotiDownloader.com - Alabaré - Nacho.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Alabaré - Nacho.mp3"),
  },
  {
    title: "Lo Que Se Va",
    artist: "Alex Zurdo/Gabriel EMC",
    src: "songs/SpotiDownloader.com - Lo Que Se Va - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Lo Que Se Va - Alex Zurdo.mp3"),
    video: "videos/AlexZurdo2.mp4"
  },
  {
    title: "¿Pa' Qué Preguntan? - Remix",
    artist: "Alex Zurdo/Funky/Almighty/Redimi2",
    src: "songs/SpotiDownloader.com - ¿Pa' Qué Preguntan_ - Remix - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - ¿Pa' Qué Preguntan_ - Remix - Alex Zurdo.mp3"),
  },
  {
    title: "De Aquí No Me Voy",
    artist: "Rescate/Redimi2",
    src: "songs/SpotiDownloader.com - De Aquí No Me Voy - Rescate.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - De Aquí No Me Voy - Rescate.mp3"),
  },
  {
    title: "SIMPLICIDAD", //170
    artist: "Funky/Vaes",
    src: "songs/SpotiDownloader.com - SIMPLICIDAD - Funky.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - SIMPLICIDAD - Funky.mp3"),
    video: "videos/Funky1.mp4"
  },
  {
    title: "Correré a Ti",
    artist: "Funky/Marcela Gandara",
    src: "songs/SpotiDownloader.com - Correré a Ti - Funky.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Correré a Ti - Funky.mp3"),
  },
  {
    title: "Cristo Es Necesario",
    artist: "Danny Gokey/Christine D'Clario",
    src: "songs/SpotiDownloader.com - Cristo Es Necesario - Danny Gokey.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Cristo Es Necesario - Danny Gokey.mp3"),
  },
  {
    title: "Cada mañana",
    artist: "Sarai Rivera",
    src: "songs/SpotiDownloader.com - Cada mañana - Sarai Rivera.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Cada mañana - Sarai Rivera.mp3"),
  },
  {
    title: "Espiritu Santo",
    artist: "Zulmy Mejia",
    src: "songs/SpotiDownloader.com - Espiritu Santo - Zulmy Mejia.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Espiritu Santo - Zulmy Mejia.mp3"),
  },
  {
    title: "Sumérgeme", //175
    artist: "Jesús Adrián Romero",
    src: "songs/SpotiDownloader.com - Sumérgeme - Jesús Adrián Romero.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Sumérgeme - Jesús Adrián Romero.mp3"),
  },
  {
    title: "Tu Palabra",
    artist: "Marcela Gandara",
    src: "songs/SpotiDownloader.com - Tu Palabra - Marcela Gandara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Tu Palabra - Marcela Gandara.mp3"),
  },
  {
    title: "Creo En Ti",
    artist: "Julio Melgar",
    src: "songs/SpotiDownloader.com - Creo En Ti - Julio Melgar.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Creo En Ti - Julio Melgar.mp3"),
  },
  {
    title: "Levanto Mis Manos",
    artist: "Samuel Hernández",
    src: "songs/SpotiDownloader.com - Levanto Mis Manos - Samuel Hernández.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Levanto Mis Manos - Samuel Hernández.mp3"),
  },
  {
    title: "No Hay Nadie Como Cristo", //179
    artist: "Marilú Orantes",
    src: "songs/SpotiDownloader.com - No Hay Nadie Como Cristo - Marilú Orantes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - No Hay Nadie Como Cristo - Marilú Orantes.mp3"),
  }, // #773830 && #8A8185
  {
    title: "Mi triunfo con Jesús", //180
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Mi triunfo con Jesús - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Mi triunfo con Jesús - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Hay una Ciudad",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Hay una ciudad - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Hay una ciudad - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Cuando hablas tú",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Cuando hablas tú - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Cuando hablas tú - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Sinónimo de Amar",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Sinónimo de Amar - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Sinónimo de Amar - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Triunfante hasta el final",//185
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Triunfante hasta el final - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Triunfante hasta el final - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Sodoma y Gomora",
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - La Destrucción de Sodoma - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La Destrucción de Sodoma - Los Voceros de Cristo.mp3"),
  },
  {
    title: "La niña de los ojos de Dios",
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - La niña de los ojos de Dios - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La niña de los ojos de Dios - Redimi2.mp3"),
  }, 
  {
    title: "Ama A Dios Y A Tu Vecino",//187
    artist: "Danny Gokey, Evan Craft, Redimi2",
    src: "songs/SpotiDownloader.com - Ama A Dios Y A Tu Vecino - Danny Gokey.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Ama A Dios Y A Tu Vecino - Danny Gokey.mp3"),
  }, 
  {
    title: "Lara la la la la",
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Lara la la la la - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Lara la la la la - Redimi2.mp3"),
    lrc: "LRC files/Lara la la la la - Redimi2.lrc"
  }, 
  {
    title: "Me Corre",
    artist: "Redimi2, Pauneto, Vianca \"The Grace\", Borrero",
    src: "songs/SpotiDownloader.com - Me Corre - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Me Corre - Redimi2.mp3"),
    video: "videos/Redimi14.mp4",
  }, 
  {
    title: "Frontin",//190
    artist: "Redimi2, Niko Eme, Temperamento, Wolandia",
    src: "songs/SpotiDownloader.com - Frontin - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Frontin - Redimi2.mp3"),
    video: "videos/Redimi14.mp4",
  }, 
  {
    title: "De Buenas (Remix)",
    artist: "Josh Gamez, Musiko, Jay Kalyl, Lizzy Parra, Pauneto",
    src: "songs/SpotiDownloader.com - De Buenas (Remix) - Josh Gamez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - De Buenas (Remix) - Josh Gamez.mp3"),
    video: "videos/JoshGamez1.mp4",
  }, 
  {
    title: "Lo Tengo",
    artist: "MR. Yeison, Lizzy Parra, Oveja Cosmica",
    src: "songs/SpotiDownloader.com - Lo Tengo - MR. Yeison.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Lo Tengo - MR. Yeison.mp3"),
  }, 
  {
    title: "Kings And Queens",
    artist: "Redimi2, Tomi Perfetti, Lexico Ht, Gedeones, Eva Nova, Fanny Plaza, MR. Yeison, Ada Betsabe, H-Sufia, Indy For, DesXa",
    src: "songs/SpotiDownloader.com - Kings And Queens - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Kings And Queens - Redimi2.mp3"),
    video: "videos/Redimi14.mp4",
  }, 
  {
    title: "Empírico",
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Empírico - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Empírico - Redimi2.mp3"),
  }, 
  {
    title: "Banco Del Cielo",//195
    artist: "Ander Bock, MR. Yeison, Odanis BSK",
    src: "songs/SpotiDownloader.com - Banco Del Cielo - Ander Bock.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Banco Del Cielo - Ander Bock.mp3"),
  }, 
  {
    title: "Por Un Like",
    artist: "Redimi2, Lizzy Parra, Angel Brown",
    src: "songs/SpotiDownloader.com - Por Un Like - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Por Un Like - Redimi2.mp3"),
  }, 
  {
    title: "Los Jordan",
    artist: "Redimi2, Mireyli Rosa",
    src: "songs/SpotiDownloader.com - Los Jordan - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Los Jordan - Redimi2.mp3"),
    video: "videos/Redimi14.mp4",
  }, 
  {
    title: "Alegría",
    artist: "Redimi2, Ivan",
    src: "songs/SpotiDownloader.com - Alegría - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Alegría - Redimi2.mp3"),
  }, 
  {
    title: "Luz y Sal (ft. Edward Sanchez)",
    artist: "Funky, Edward Sanchez",
    src: "songs/SpotiDownloader.com - Luz y Sal (feat. Edward Sanchez) - Funky.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Luz y Sal (feat. Edward Sanchez) - Funky.mp3"),
  }, 
  {
    title: "El Sanfuanzon",//200
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - El Sanfuanzon - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - El Sanfuanzon - Redimi2.mp3"),
  }, 
  {
    title: "días buenos",
    artist: "Mireyli Rosa, Musiko",
    src: "songs/días buenos_spotdown.org.mp3",
    cover: getMp3Art("songs/días buenos_spotdown.org.mp3"),
  }, 
  {
    title: "¿Quien te dijo?",
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - ¿Quien te dijo_ - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - ¿Quien te dijo_ - Madiel Lara.mp3"),
    video: "videos/MadielLara1.mp4",
  }, 
  {
    title: "Dios Nunca Falla",
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - Dios Nunca Falla - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Dios Nunca Falla - Madiel Lara.mp3"),
    video: "videos/MadielLara6.mp4"
  }, 
  {
    title: "DIOS HA SIDO BUENO",
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - DIOS HA SIDO BUENO - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - DIOS HA SIDO BUENO - Madiel Lara.mp3"),
    video: "videos/MadielLara3.mp4",
    lrc: "LRC files/DIOS HA SIDO BUENO - Madiel Lara.lrc",
  }, 
  {
    title: "ABBA PADRE",//205
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - ABBA PADRE - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - ABBA PADRE - Madiel Lara.mp3"),
    video: "videos/MadielLara7.mp4",
  }, 
  {
    title: "Día D",
    artist: "Kike Pavón, La Feria Oficial",
    src: "songs/SpotiDownloader.com - Día D - Kike Pavón.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Día D - Kike Pavón.mp3"),
    video: "videos/KikePavon1.mp4",
  }, 
  {
    title: "Torpe Corazón (ft. Ander Bock)",
    artist: "Kike Pavón, Ander Bock",
    src: "songs/SpotiDownloader.com - Torpe Corazón (feat. Ander Bock) - Kike Pavón.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Torpe Corazón (feat. Ander Bock) - Kike Pavón.mp3"),
  }, 
  {
    title: "Una Nueva Cancion",
    artist: "Alex Zurdo, Kike Pavón",
    src: "songs/SpotiDownloader.com - Una Nueva Cancion - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Una Nueva Cancion - Alex Zurdo.mp3"),
  }, 
  {
    title: "Ganas De Vivir (Remix)",
    artist: "Kike Pavón, Alex Zurdo, Manny Montes",
    src: "songs/SpotiDownloader.com - Ganas De Vivir (Remix) - Kike Pavón.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Ganas De Vivir (Remix) - Kike Pavón.mp3"),
  }, 
  {
    title: "Abre los Cielos",//210
    artist: "Redimi2, Miel San Marcos",
    src: "songs/SpotiDownloader.com - Abre los Cielos - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Abre los Cielos - Redimi2.mp3"),
  }, 
  {
    title: "Suficiente (Remix)",
    artist: "Musiko, Jay Kalyl, Lizzy Parra, Omy Alka",
    src: "songs/SpotiDownloader.com - Suficiente (Remix) - Musiko.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Suficiente (Remix) - Musiko.mp3"),
  }, 
  {
    title: "Tu Me Llamas (Remix)",
    artist: "Deluz, Alex Campos, Oveja Cosmica, La Reforma, Gilberto Daza",
    src: "songs/SpotiDownloader.com - Tu Me Llamas (Remix) - Deluz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Tu Me Llamas (Remix) - Deluz.mp3"),
  }, 
  {
    title: "De Buenas",
    artist: "Josh Gamez, Musiko",
    src: "songs/SpotiDownloader.com - De Buenas - Josh Gamez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - De Buenas - Josh Gamez.mp3"),
  }, 
  {
    title: "Acá Entre Nos",//214
    artist: "Alex Zurdo, Funky, Redimi2",
    src: "songs/SpotiDownloader.com - Acá Entre Nos - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Acá Entre Nos - Alex Zurdo.mp3"),
  }, 
  {
    title: "Armonía",//215
    artist: "Un Corazón, Lead",
    src: "songs/SpotiDownloader.com - Armonía - Un Corazón.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Armonía - Un Corazón.mp3"),
  }, 
  {
    title: "Dame Dame Dame",
    artist: "Marilú Orantes",
    src: "songs/Dame Dame Dame_320p.mp3",
    cover: getMp3Art("songs/Dame Dame Dame_320p.mp3"),
  }, 
  {
    title: "Los Frutos del Espíritu",
    artist: "Marilú Orantes",
    src: "songs/💖Los Frutos del Espíritu 🕊️ Música Cristiana Para Niños 🪴 Marilú Y Los Niños_320p.mp3",
    cover: getMp3Art("songs/💖Los Frutos del Espíritu 🕊️ Música Cristiana Para Niños 🪴 Marilú Y Los Niños_320p.mp3"),
  }, 
  {
    title: "El Agua Cristalina",//218
    artist: "Julio Elias",
    src: "songs/El Agua Cristalina_320p.mp3",
    cover: getMp3Art("songs/El Agua Cristalina_320p.mp3"),
  }, 
  {
    title: "Como El Águila Real",
    artist: "Manuel Bonilla",
    src: "songs/SpotiDownloader.com - Como El Águila Real - Manuel Bonilla.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Como El Águila Real - Manuel Bonilla.mp3"),
  }, 
  {
    title: "Be Alright (Remix)", //220
    artist: "Evan Craft, KB, Sam Rivera",
    src: "songs/SpotiDownloader.com - Be Alright - Remix - Evan Craft.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Be Alright - Remix - Evan Craft.mp3"),
    video: "videos/EvanCraft1.mp4",
  }, 
  {
    title: "Ríos de Luz",
    artist: "Un Corazón, Louie Abrego, Kim Richards, Andy Mineo",
    src: "songs/SpotiDownloader.com - Ríos de Luz - Un Corazón.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Ríos de Luz - Un Corazón.mp3"),
    video: "videos/UnCorazon1.mp4",
  }, 
  {
    title: "La Praxis Freestyle",
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - La Praxis Freestyle - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La Praxis Freestyle - Redimi2.mp3"),
  }, 
  {
    title: "Quién Contra Mí",
    artist: "Redimi2, El Leo Pa",
    src: "songs/SpotiDownloader.com - Quién Contra Mí - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Quién Contra Mí - Redimi2.mp3"),
  }, 
  {
    title: "Bailando",
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Bailando - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Bailando - Redimi2.mp3"),
  }, 
  {
    title: "Santo", //225
    artist: "Redimi2, Montesanto",
    src: "songs/SpotiDownloader.com - Santo - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Santo - Redimi2.mp3"),
  }, 
  {
    title: "Aunque No Lo Crean",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Aunque No Lo Crean - Agustín Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Aunque No Lo Crean - Agustín Amador.mp3"),
  }, 
  {
    title: "Con Cristo Me Basta",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Con Cristo Me Basta - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Con Cristo Me Basta - Agustin Amador.mp3"),
  }, 
  {
    title: "Incontable Maravilla",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Incontable Maravilla - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Incontable Maravilla - Agustin Amador.mp3"),
  }, 
  {
    title: "La Bonanza", //229
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - La Bonanza - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La Bonanza - Agustin Amador.mp3"),
  },  
  {
    title: "Primero Dios, Vol. 5", //230
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Primero Dios, Vol. 5 - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Primero Dios, Vol. 5 - Agustin Amador.mp3"),
  },  
  {
    title: "Herencia en el Cielo",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Herencia en el Cielo - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Herencia en el Cielo - Agustin Amador.mp3"),
  },  
  {
    title: "No Vayas a Olvidar",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - No Vayas a Olvidar - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - No Vayas a Olvidar - Agustin Amador.mp3"),
  },  
  {
    title: "Mi Pensamiento",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Mi Pensamiento - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Mi Pensamiento - Agustin Amador.mp3"),
  },  
  {
    title: "Gravy",
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Gravy - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Gravy - Redimi2.mp3"),
  },  
  {
    title: "Filipenses 1:6 - Extended Version", //235
    artist: "Redimi2, Almighty",
    src: "songs/SpotiDownloader.com - Filipenses 1_6 - Extended Version - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Filipenses 1_6 - Extended Version - Redimi2.mp3"),
  },  
  {
    title: "Pa'lo",
    artist: "Alex Zurdo, Funky",
    src: "songs/SpotiDownloader.com - Pa'lo - Alex Zurdo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Pa'lo - Alex Zurdo.mp3"),
    video: "videos/AlexZurdo4.mp4",
  }, 
  {
    title: "Todo Pasa",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Toda Pasa - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Toda Pasa - Agustin Amador.mp3"),
  }, 
  {
    title: "Pródigo",
    artist: "Un Corazón, Louie Abrego",
    src: "songs/Pródigo.mp3",
    cover: getMp3Art("songs/Pródigo.mp3"),
    video: "videos/UnCorazon2.mp4",
  }, 
  {
    title: "HAY UN DIOS - REMIX",
    artist: "Seeiji, Vaes",
    src: "songs/SpotiDownloader.com - HAY UN DIOS - REMIX - Seeiji.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - HAY UN DIOS - REMIX - Seeiji.mp3"),
    video: "videos/Seeji1.mp4",
  }, 
  {
    title: "Serendipia", //240
    artist: "Vaes, Kike Pavón",
    src: "songs/SpotiDownloader.com - serendipia - Vaes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - serendipia - Vaes.mp3"),
    video: "videos/Vaes1.mp4",
  }, 
  {
    title: "Serendipia - Remix",
    artist: "Vaes, Kike Pavón, Madiel Lara, Rubinsky Rbk, Dariana",
    src: "songs/SpotiDownloader.com - Serendipia - Remix - Vaes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Serendipia - Remix - Vaes.mp3"),
    video: "videos/Vaes2.mp4",
    lrc: "LRC files/Serendipia - Remix - Vaes.lrc"
  }, 
  {
    title: "Sé que me amas",
    artist: "David Hernandez",
    src: "songs/SpotiDownloader.com - Sé que me amas - David Hernandez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Sé que me amas - David Hernandez.mp3"),
    video: "videos/DavidHernandez1.mp4",
  }, 
  {
    title: "Tardes Juntos",
    artist: "Dariana",
    src: "songs/SpotiDownloader.com - Tardes Juntos - Dariana.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Tardes Juntos - Dariana.mp3"),
  }, 
  {
    title: "Un día a la vez",
    artist: "Majo y Dan",
    src: "songs/SpotiDownloader.com - Un día a la vez - Majo y Dan.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Un día a la vez - Majo y Dan.mp3"),
  }, 
  {
    title: "Latido De Mi Pecho", //245
    artist: "Zomoz, Dariana, Samu Robles, LUISFER, Silvia Jimenez",
    src: "songs/SpotiDownloader.com - Latido De Mi Pecho - Zomoz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Latido De Mi Pecho - Zomoz.mp3"),
    video: "videos/Zomoz1.mp4",
  }, 
  {
    title: "Tranquilo",
    artist: "Zomoz, Silvia Jimenez, Samu Robles, LUISFER, Dariana",
    src: "songs/SpotiDownloader.com - Tranquilo - Zomoz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Tranquilo - Zomoz.mp3"),
    video: "videos/Zomoz2.mp4",
  }, 
  {
    title: "Como tu a mi",
    artist: "Josh Gamez",
    src: "songs/SpotiDownloader.com - Como tu a mi - Josh Gamez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Como tu a mi - Josh Gamez.mp3"),
    video: "videos/JoshGamez2.mp4",
  }, 
  {
    title: "El Señor es mi pastor",
    artist: "Danilo Montero",
    src: "songs/SpotiDownloader.com - El Señor es mi pastor - Danilo Montero.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - El Señor es mi pastor - Danilo Montero.mp3"),
  }, 
  {
    title: "Fuerzas Pa'",
    artist: "Vaes",
    src: "songs/SpotiDownloader.com - Fuerzas Pa' - Vaes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Fuerzas Pa' - Vaes.mp3"),
    video: "videos/Vaes3.mp4",
  }, 
  {
    title: "Cristo En La Casa", //250
    artist: "Madiel Lara, Redimi2",
    src: "songs/SpotiDownloader.com - Cristo En La Casa - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Cristo En La Casa - Madiel Lara.mp3"),
  }, 
  {
    title: "Asi Es Tu Amor",
    artist: "Vaes",
    src: "songs/SpotiDownloader.com - Asi Es Tu Amor - Vaes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Asi Es Tu Amor - Vaes.mp3"),
    video: "videos/Vaes4.mp4",
  }, 
  {
    title: "Solo a Dios",
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Solo a Dios - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Solo a Dios - Agustin Amador.mp3"),
  }, 
  {
    title: "Virtuosa",
    artist: "Samuel Adrián",
    src: "songs/SpotiDownloader.com - Virtuosa - Samuel Adrián.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Virtuosa - Samuel Adrián.mp3"),
  }, 
  {
    title: "La Fiesta", //(Cicada) 254
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - La Fiesta - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La Fiesta - Redimi2.mp3"),
  }, 
  {
    title: "Locos Como Yo", //(too fresh) 255
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Locos Como Yo - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Locos Como Yo - Redimi2.mp3"),
    video: "videos/Redimi12.mp4",
    lrc: "LRC files/Locos Como Yo - Redimi2.lrc",
  },
    {
    title: "Pa' Loco", //inabakumori 256
    artist: "Natan El Profeta",
    src: "songs/SpotiDownloader.com - Pa' Loco - Natan El Profeta.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Pa' Loco - Natan El Profeta.mp3"),
    video: "videos/NatanElProfeta1.mp4",
  },  
  {
    title: "DIOS me dio colores", //257
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - DIOS me dio colores - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - DIOS me dio colores - Madiel Lara.mp3"),
    video: "videos/MadielLara4.mp4",
  },  
  {
    title: "WORK trabajando y Joseando",
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - WORK trabajando y Joseando - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - WORK trabajando y Joseando - Madiel Lara.mp3"),
  },  
  {
    title: "Espera", //259
    artist: "Natan El Profeta, Azaeloh",
    src: "songs/Espera_spotdown.org.mp3",
    cover: getMp3Art("songs/Espera_spotdown.org.mp3"),
  },   
  {
    title: "Gozo feat. Redimi2 & Gaona", //260
    artist: "Christian Ponce, Redimi2, Gaona",
    src: "songs/SpotiDownloader.com - Gozo feat. Redimi2 & Gaona - Christian Ponce.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Gozo feat. Redimi2 & Gaona - Christian Ponce.mp3"),
  },   
  {
    title: "El Gozo De Dios", 
    artist: "Tercer Cielo, Redimi2",
    src: "songs/SpotiDownloader.com - El Gozo De Dios - Tercer Cielo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - El Gozo De Dios - Tercer Cielo.mp3"),
  },    
  {
    title: "Otra Vez", 
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - Otra Vez - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Otra Vez - Madiel Lara.mp3"),
    video: "videos/MadielLara5.mp4"
  },    
  {
    title: "Paso a Paso",
    artist: "Deluz",
    src: "songs/SpotiDownloader.com - Paso a Paso - Deluz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Paso a Paso - Deluz.mp3"),
    video: "videos/DeLuz1.mp4"
  },     
  {
    title: "Gracias a Ti", //264
    artist: "Soly",
    src: "songs/SpotiDownloader.com - Gracias a Ti - Soly.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Gracias a Ti - Soly.mp3"),
    video: "videos/Soly.mp4",
  },     
  {
    title: "Ofensivo y Escandaloso", //265
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Ofensivo y Escandaloso - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Ofensivo y Escandaloso - Redimi2.mp3"),
  },
  {
    title: "Precioso Regalo",//266
    artist: "Zulmy Mejia",
    src: "songs/SpotiDownloader.com - Precioso Regalo - Zulmy Mejia.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Precioso Regalo - Zulmy Mejia.mp3"),
  }, 
  {
    title: "Madre Solo Una",//267
    artist: "Agustin Amador",
    src: "songs/SpotiDownloader.com - Madre Solo Una - Agustin Amador.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Madre Solo Una - Agustin Amador.mp3"),
  }, 
  {
    title: "Precioso Regalo ft Voceros",//268
    artist: "Zulmy Mejia, Los Voceros de Cristo",
    src: "songs/Precioso Regalo_spotdown.org.mp3",
    cover: getMp3Art("songs/Precioso Regalo_spotdown.org.mp3"),
  }, 
  {
    title: "Un Ser Llamado Madre",//269
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Un Ser Llamado Madre - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Un Ser Llamado Madre - Los Voceros de Cristo.mp3"),
  }, 
  {
    title: "Madrecita",//270
    artist: "Óscar Medina",
    src: "songs/Madrecita_spotdown.org.mp3",
    cover: getMp3Art("songs/Madrecita_spotdown.org.mp3"),
  }, 
  {
    title: "Para Ti Mamá",//271
    artist: "Anita Morán",
    src: "songs/SpotiDownloader.com - Para Ti Mamá - Anita Morán.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Para Ti Mamá - Anita Morán.mp3"),
  }, 
  {
    title: "Encontrarte",//272
    artist: "Majo y Dan, Madiel Lara",
    src: "songs/SpotiDownloader.com - Encontrarte - Majo y Dan.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Encontrarte - Majo y Dan.mp3"),
    video: "videos/majoYDan3.mp4",
    lrc: "LRC files/Encontrarte - Majo y Dan, Madiel Lara.lrc",
  }, 
  {
    title: "Aleluya Amen",//273
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Aleluya Amen - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Aleluya Amen - Redimi2.mp3"),
  }, 
  {
    title: "Yo Seré Tu Solo",//274
    artist: "Redimi2, Tercer Cielo",
    src: "songs/SpotiDownloader.com - Yo Seré Tu Sol - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Yo Seré Tu Sol - Redimi2.mp3"),
  }, 
  {
    title: "FELIZ CUMPLEAÑOS",//275
    artist: "Anita Morán",
    src: "songs/ANITA MORÁN. FELIZ CUMPLEAÑOS_64p.mp3",
    cover: getMp3Art("songs/ANITA MORÁN. FELIZ CUMPLEAÑOS_64p.mp3"),
  }, 
  {
    title: "LAS MAÑANITAS",//276
    artist: "Mariachi Cristiano Adonai",
    src: "songs/LAS MAÑANITAS - MARIACHI CRISTIANO ADONAI (VIDEO OFICIAL)_64p (mp3cut.net).mp3",
    cover: getMp3Art("songs/LAS MAÑANITAS - MARIACHI CRISTIANO ADONAI (VIDEO OFICIAL)_64p (mp3cut.net).mp3"),
  }, 
  {
    title: "Las Mañanitas Cristianas (Ranchero)",//277
    artist: "Emmanuel Vaz",
    src: "songs/Las Mañanitas Cristianas (Ranchera)_64p.mp3",
    cover: getMp3Art("songs/Las Mañanitas Cristianas (Ranchera)_64p.mp3"),
  }, 
  {
    title: "NCB 20A",//278
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - NCB 20A - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - NCB 20A - Redimi2.mp3"),
    video: "videos/Redimi9.mp4"
  }, 
  {
    title: "Radikal 60",//279
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Radikal 60 - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Radikal 60 - Redimi2.mp3"),
    video: "videos/Redimi10.mp4"
  }, 
  {
    title: "Acostumbrándome",//280
    artist: "Vaes",
    src: "songs/SpotiDownloader.com - Acostumbrándome - Vaes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Acostumbrándome - Vaes.mp3"),
    video: "videos/Vaes5.mp4"
  }, 
  {
    title: "Sol en día nublado",//281
    artist: "Majo y Dan, Vaes",
    src: "songs/SpotiDownloader.com - Sol en día nublado - Majo y Dan.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Sol en día nublado - Majo y Dan.mp3"),
    video: "videos/majoYDan4.mp4",
    lrc: "LRC files/Sol en día nublado - Majo y Dan, Vaes.lrc",
  }, 
  {
    title: "La Cumbia del Perdón",//282
    artist: "Vaes, Musiko",
    src: "songs/SpotiDownloader.com - La Cumbia del Perdón - Vaes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La Cumbia del Perdón - Vaes.mp3"),
    video: "videos/Vaes6.mp4"
  }, 
  {
    title: "Dios Te Esta Mirando",//283
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Dios Te Esta Mirando - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Dios Te Esta Mirando - Redimi2.mp3"),
  },
  {
    title: "Fondo Del Mar", //284
    artist: "La Feria Oficial",
    src: "songs/SpotiDownloader.com - Fondo Del Mar - La Feria Oficial.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Fondo Del Mar - La Feria Oficial.mp3"),
    video: "videos/LaFeria2.mp4",
  },
  {
    title: "Ese Hombre - Si Tienes un Amor - Si el Mundo en Vez de Rosas - En Vivo", //285
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Ese Hombre - Si Tienes un Amor - Si el Mundo en Vez de Rosas - En Vivo - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Ese Hombre - Si Tienes un Amor - Si el Mundo en Vez de Rosas - En Vivo - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Si el Mundo en Vez de Rosas", //286
    artist: "Los Voceros de Cristo",
    src: "songs/Si el Mundo en Vez de Rosas_spotdown.org.mp3",
    cover: getMp3Art("songs/Si el Mundo en Vez de Rosas_spotdown.org.mp3"),
  },
  {
    title: "En Hora Buena", //287
    artist: "Alex Zurdo",
    src: "songs/En Hora Buena_spotdown.org.mp3",
    cover: getMp3Art("songs/En Hora Buena_spotdown.org.mp3"),
    video: "videos/AlexZurdo5.mp4",
  },
  {
    title: "Dios De Imposibles", 
    artist: "Un Corazón, Louie Abrego, Kim Richards",
    src: "songs/SpotiDownloader.com - Dios De Imposibles - Un Corazón.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Dios De Imposibles - Un Corazón.mp3"),
  },
  {
    title: "Esa Oveja Era Yo", 
    artist: "Leonel Tuchez",
    src: "songs/SpotiDownloader.com - Esa Oveja Era Yo - Leonel Tuchez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Esa Oveja Era Yo - Leonel Tuchez.mp3"),
  },
  {
    title: "Enciende Una Luz", //290
    artist: "Marcos Witt, Un Corazón, Sarai Rivera, Elena Witt-Guerra, Krystal Guerra Witt, TAYA, Montesanto, Miel San Marcos, Waleska Morales, ECCOS, Indiomar",
    src: "songs/SpotiDownloader.com - Enciende Una Luz - Marcos Witt.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Enciende Una Luz - Marcos Witt.mp3"),
    video: "videos/MarcosWitt2.mp4"
  },
  {
    title: "Gracias", 
    artist: "Marcos Witt",
    src: "songs/Gracias.mp3",
    cover: getMp3Art("songs/Gracias.mp3"),
  },
  {
    title: "Gracias/Tu Fidelidad", 
    artist: "Marcos Witt, Un Corazón",
    src: "songs/SpotiDownloader.com - Gracias - Marcos Witt, Un Corazon.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Gracias - Marcos Witt, Un Corazon.mp3"),
    video: "videos/MarcosWitt1.mp4",
  },
  {
    title: "Jesús Sé Mi Guía", 
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Jesús Sé Mi Guía - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Jesús Sé Mi Guía - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Los Trigales", 
    artist: "Los Voceros de Cristo",
    src: "songs/SpotiDownloader.com - Los Trigales - Los Voceros de Cristo.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Los Trigales - Los Voceros de Cristo.mp3"),
  },
  {
    title: "Yo Tengo Fe", //295
    artist: "Zulmy Mejia",
    src: "songs/SpotiDownloader.com - Yo Tengo Fe - Zulmy Mejia.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Yo Tengo Fe - Zulmy Mejia.mp3"),
  },
  {
    title: "Edifiquemos", 
    artist: "Zulmy Mejia",
    src: "songs/SpotiDownloader.com - Edifiquemos - Zulmy Mejia.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Edifiquemos - Zulmy Mejia.mp3"),
  },
  {
    title: "Debo Correr", 
    artist: "Óscar Medina",
    src: "songs/Debo Correr.mp3",
    cover: getMp3Art("songs/Debo Correr.mp3"),
  },
  {
    title: "Dulce Hogar", 
    artist: "Katty Mazariegos",
    src: "songs/SpotiDownloader.com - Dulce Hogar - Katty Mazariegos.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Dulce Hogar - Katty Mazariegos.mp3"),
  },
  {
    title: "Deuda", 
    artist: "Katty Mazariegos",
    src: "songs/SpotiDownloader.com - Deuda - Katty Mazariegos.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Deuda - Katty Mazariegos.mp3"),
  },
  {
    title: "Tren de la Vida", //300
    artist: "Katty Mazariegos",
    src: "songs/SpotiDownloader.com - Tren de la Vida - Katty Mazariegos.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Tren de la Vida - Katty Mazariegos.mp3"),
  },
  {
    title: "Jesús Es Mi Rey Soberano", 
    artist: "Leonel Tuchez",
    src: "songs/Jesús Es Mi Rey Soberano.mp3",
    cover: getMp3Art("songs/Jesús Es Mi Rey Soberano.mp3"),
  },
  {
    title: "Pensaba En Ti", 
    artist: "Leonel Tuchez",
    src: "songs/SpotiDownloader.com - Pensaba En Ti - Leonel Tuchez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Pensaba En Ti - Leonel Tuchez.mp3"),
  },
  {
    title: "Jesús Es Mi Rey Soberano", 
    artist: "Marcos Witt",
    src: "songs/SpotiDownloader.com - Jesús Es Mi Rey Soberano - Marcos Witt.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Jesús Es Mi Rey Soberano - Marcos Witt.mp3"),
  },
  {
    title: "Tu el Alfarero", 
    artist: "Ezequiel Williams",
    src: "songs/SpotiDownloader.com - Tu el Alfarero - Ezequiel Williams.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Tu el Alfarero - Ezequiel Williams.mp3"),
  },
  {
    title: "Ahora Cristiano Soy", //305
    artist: "Ezequiel Williams",
    src: "songs/SpotiDownloader.com - Ahora Cristiano Soy - Ezequiel Williams.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Ahora Cristiano Soy - Ezequiel Williams.mp3"),
  },
  {
    title: "Hoy Te Pido Señor", 
    artist: "Ezequiel Williams",
    src: "songs/SpotiDownloader.com - Hoy Te Pido Señor - Ezequiel Williams.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Hoy Te Pido Señor - Ezequiel Williams.mp3"),
  },
  {
    title: "Increíble", 
    artist: "Miel San Marcos, Evan Craft",
    src: "songs/SpotiDownloader.com - Increíble (feat. Evan Craft) - Miel San Marcos.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Increíble (feat. Evan Craft) - Miel San Marcos.mp3"),
  },
  {
    title: "No Hay Lugar Mas Alto (feat. Christine D Clario)", //308
    artist: "Miel San Marcos, Christine D'Clario",
    src: "songs/SpotiDownloader.com - No Hay Lugar Mas Alto (feat. Christine D Clario) - Miel San Marcos.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - No Hay Lugar Mas Alto (feat. Christine D Clario) - Miel San Marcos.mp3"),
  },
  {
    title: "Parabellum", //309
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Parabellum - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Parabellum - Redimi2.mp3"),
  },
  {
    title: "Cristales y Dictadores", //310
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - Cristales y Dictadores - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Cristales y Dictadores - Redimi2.mp3"),
  },
  {
    title: "Dame Tus Ojos", //
    artist: "Marcela Gandera, Jesús Adrián Romero",
    src: "songs/Dame Tus Ojos_spotdown.org.mp3",
    cover: getMp3Art("songs/Dame Tus Ojos_spotdown.org.mp3"),
  },
  {
    title: "Ven, Te Necesito", //
    artist: "Lilly Goodman, Jesús Adrián Romero",
    src: "songs/Ven, Te Necesito_spotdown.org.mp3",
    cover: getMp3Art("songs/Ven, Te Necesito_spotdown.org.mp3"),
    video: "videos/Romero1.mp4"
  },
  {
    title: "Tú Estás Aquí (Live)", //
    artist: "Marcela Gandara, Jesús Adrián Romero",
    src: "songs/Tú Estás Aquí (Live)_spotdown.org.mp3",
    cover: getMp3Art("songs/Tú Estás Aquí (Live)_spotdown.org.mp3"),
  },
  {
    title: "El Señor Es Mi Rey (feat. Tony Perez)", //
    artist: "Miel San Marcos, Tony Pérez",
    src: "songs/El Señor Es Mi Rey (feat. Tony Perez)_spotdown.org.mp3",
    cover: getMp3Art("songs/El Señor Es Mi Rey (feat. Tony Perez)_spotdown.org.mp3"),
  },
  {
    title: "Que Sería De Mi", //315
    artist: "Jesús Adrián Romero",
    src: "songs/Que Sería De Mi_spotdown.org.mp3",
    cover: getMp3Art("songs/Que Sería De Mi_spotdown.org.mp3"),
    video: "videos/Romero2.mp4",
  },
  {
    title: "Jesús Mi Fiel Amigo - Sesión Orgánica", //
    artist: "Abel Zavala",
    src: "songs/Jesús Mi Fiel Amigo - Sesión Orgánica_spotdown.org.mp3",
    cover: getMp3Art("songs/Jesús Mi Fiel Amigo - Sesión Orgánica_spotdown.org.mp3"),
  },
  {
    title: "Jesús Mi Fiel Amigo (En Vivo)", //
    artist: "Abel Zavala",
    src: "songs/SpotiDownloader.com - Jesús Mi Fiel Amigo (En Vivo) - Abel Zavala.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Jesús Mi Fiel Amigo (En Vivo) - Abel Zavala.mp3"),
  },
  {
    title: "Con Mis Manos Levantadas", //318
    artist: "Danilo Montero",
    src: "songs/SpotiDownloader.com - Con Mis Manos Levantadas - Danilo Montero.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Con Mis Manos Levantadas - Danilo Montero.mp3"),
  },
  {
    title: "Reborn", //
    artist: "Evan Craft, Redimi2",
    src: "songs/SpotiDownloader.com - Reborn - Evan Craft.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Reborn - Evan Craft.mp3"),
    lrc: "LRC files/Reborn - Evan Craft, Redimi2.lrc",
  },
  {
    title: "EL INCOREGIBLE", //320
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - EL INCORREGIBLE - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - EL INCORREGIBLE - Redimi2.mp3"),
    lrc: "LRC files/EL INCORREGIBLE - Redimi2.lrc",
  },
  {
    title: "Estoy TRANQUILO", //
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - Estoy TRANQUILO - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Estoy TRANQUILO - Madiel Lara.mp3"),
    video: "videos/MadielLara8.mp4"
  },
  {
    title: "Bendecío", //
    artist: "Redimi2",
    src: "songs/Bendecío_spotdown.org.mp3",
    cover: getMp3Art("songs/Bendecío_spotdown.org.mp3"),
    lrc: "LRC files/Bendecio - Redimi2.lrc"
  },
  {
    title: "Sin Metales", //323
    artist: "Madiel Lara, AJ Kallejero Ramos, AJ Ramos",
    src: "songs/SpotiDownloader.com - Sin Metales - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Sin Metales - Madiel Lara.mp3"),
    lrc: "LRC files/Sin Metales - Madiel Lara, AJ Kallejero Ramos, AJ Ramos.lrc",
  },
  {
    title: "La Bondad De Dios", //324
    artist: "Evan Craft, Elena Witt-Guerra",
    src: "songs/SpotiDownloader.com - La Bondad De Dios - Evan Craft.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - La Bondad De Dios - Evan Craft.mp3"),
  },
  {
    title: "Que Mi Fe No Falle", //325
    artist: "Evan Craft",
    src: "songs/SpotiDownloader.com - Que Mi Fe No Falle - Evan Craft.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Que Mi Fe No Falle - Evan Craft.mp3"),
    video: "videos/EvanCraft2.mp4",
  },
  {
    title: "Lo Que Traigo Es Flow", //326
    artist: "Funky",
    src: "songs/Lo Que Traigo Es Flow_spotdown.org.mp3",
    cover: getMp3Art("songs/Lo Que Traigo Es Flow_spotdown.org.mp3"),
    video: "videos/Funky2.mp4",
  },
  {
    title: "Ay Dio Mio", //327
    artist: "Natan El Profeta, Madiel lara",
    src: "songs/SpotiDownloader.com - Ay Dio Mio - Remix - Natan El Profeta.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Ay Dio Mio - Remix - Natan El Profeta.mp3"),
    video: "videos/NatanElProfeta2.mp4",
  },
  {
    title: "Nube", //328
    artist: "Dariana",
    src: "songs/SpotiDownloader.com - Nube - Dariana.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Nube - Dariana.mp3"),
    video: "videos/Dariana.mp4",
  },
  {
    title: "Grito", //329
    artist: "Lead, Dariana",
    src: "songs/SpotiDownloader.com - Grito - Lead.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Grito - Lead.mp3"),
    video: "videos/Lead1.mp4",
  },
  {
    title: "Lámpara Es, La Biblia", //330
    artist: "Manuel Bonilla",
    src: "songs/Manuel Bonilla - Lámpara Es, La Biblia (Álbum Un Cántico Nuevo).mp3",
    cover: getMp3Art("songs/Manuel Bonilla - Lámpara Es, La Biblia (Álbum Un Cántico Nuevo).mp3"),
  },
  {
    title: "La Biblia", //331
    artist: "Agustin Amador",
    src: "songs/La Biblia.mp3",
    cover: getMp3Art("songs/La Biblia.mp3"),
  },
  {
    title: "De Tal Manera", //332
    artist: "Jesús Adrián Romero",
    src: "songs/SpotiDownloader.com - De Tal Manera - Jesús Adrián Romero.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - De Tal Manera - Jesús Adrián Romero.mp3"),
  },
  {
    title: "Album of the Year #1 Funkateer", //333
    artist: "Bootsy Collins, Bootdullivan, Myra Washington",
    src: "songs/Album of the year.mp3",
    cover: getMp3Art("songs/Album of the year.mp3"),
    video: "videos/Bootsy1.mp4",
  },
  {
    title: "Hundo P", //334
    artist: "Bootsy Collins, Fantaazma, Snoop Dogg",
    src: "songs/SpotiDownloader.com - Hundo P - Bootsy Collins.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Hundo P - Bootsy Collins.mp3"),
    video: "videos/Bootsy2.mp4",
  },
  {
    title: "Bubble Pop", //335
    artist: "Bootsy Collins, Ice Cube, Fantaazma, Brother Nature",
    src: "songs/SpotiDownloader.com - Bubble Pop - Bootsy Collins.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Bubble Pop - Bootsy Collins.mp3"),
    video: "videos/Bootsy2.mp4",
    lrc: "LRC files/Bubble Pop - Bootsy Collins, Ice Cube, Fantaazma, Brother Nature.lrc",
  },
  {
    title: "Jam On", //336
    artist: "Bootsy Collins, Snoop Dogg, Brandon TAZ Niederaur",
    src: "songs/Jam On_spotdown.org.mp3",
    cover: getMp3Art("songs/Jam On_spotdown.org.mp3"),
  },
  {
    title: "Clamaré", //337
    artist: "Francisco Orantes, Veronica Leal",
    src: "songs/SpotiDownloader.com - Clamaré - Francisco Orantes.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Clamaré - Francisco Orantes.mp3"),
  },
  {
    title: "Hoy Soy Feliz", //338
    artist: "Francisco Orantes, Veronica Leal",
    src: "songs/Hoy Soy Feliz  Francisco Orantes.mp3",
    cover: getMp3Art("songs/Hoy Soy Feliz  Francisco Orantes.mp3"),
  },
  {
    title: "Eran 100 Ovejas (Visión Pastoral)", //339
    artist: "Francisco Orantes, Paulino Bernal",
    src: "songs/Eran 100 Ovejas (Visión Pastoral) Francisco Orantes ft Paulino Bernal.mp3",
    cover: getMp3Art("songs/Eran 100 Ovejas (Visión Pastoral) Francisco Orantes ft Paulino Bernal.mp3"),
  },
  {
    title: "Alaba", //340
    artist: "Evan Craft, Intimidad Worship",
    src: "songs/Alaba_spotdown.mp3",
    cover: getMp3Art("songs/Alaba_spotdown.mp3"),
  },
  {
    title: "The Devil Is A Liar", //341
    artist: "Evan Craft",
    src: "songs/SpotiDownloader.com - The Devil Is A Liar - Evan Craft.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - The Devil Is A Liar - Evan Craft.mp3"),
    lrc: "LRC files/The Devil Is A Liar - Evan Craft.lrc"
  },
  {
    title: "Siempre Me Encuentras (You Find Me)", //342
    artist: "Evan Craft",
    src: "songs/SpotiDownloader.com - Siempre Me Encuentras (You Find Me) - Evan Craft.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Siempre Me Encuentras (You Find Me) - Evan Craft.mp3"),
    lrc: "LRC files/Siempre Me Encuentras (You Find Me) - Evan Craft.lrc"
  },
  {
    title: "Vale La Pena", //343
    artist: "Mike Muñoz, Evan Craft",
    src: "songs/SpotiDownloader.com - Vale La Pena - Mike Muñoz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Vale La Pena - Mike Muñoz.mp3"),
    video: "videos/EvanCraft3.mp4",
  },
  {
    title: "Mi Fe", //344
    artist: "Natan El Profeta",
    src: "songs/SpotiDownloader.com - Mi Fe - Natan El Profeta.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Mi Fe - Natan El Profeta.mp3"),
  },
  {
    title: "Raro", //345
    artist: "Natan El Profeta, Ander Bock",
    src: "songs/SpotiDownloader.com - Raro - Natan El Profeta.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Raro - Natan El Profeta.mp3"),
    //video: "videos/NatanElProfeta3.jpeg"
  },
  {
    title: "Imparable", //346
    artist: "Redimi2",
    src: "songs/Imparable_spotdown.org.mp3",
    cover: getMp3Art("songs/Imparable_spotdown.org.mp3"),
  },
  {
    title: "Tengo que danzar", //347
    artist: "Redimi2, Miel San Marcos",
    src: "songs/Tengo que danzar_spotdown.org.mp3",
    cover: getMp3Art("songs/Tengo que danzar_spotdown.org.mp3"),
  },
  {
    title: "Revolú", //348
    artist: "Redimi2",
    src: "songs/Revolú_spotdown.org.mp3",
    cover: getMp3Art("songs/Revolú_spotdown.org.mp3"),
    lrc: "LRC files/Revolú - Redimi2.lrc",
  },
  {
    title: "Qué Maldición", //349
    artist: "Banda MS de Sergio Lizárraga, Snoop Dogg",
    src: "songs/SpotiDownloader.com - Qué Maldición - Banda MS de Sergio Lizárraga.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Qué Maldición - Banda MS de Sergio Lizárraga.mp3"),
    video: "videos/SnoopDogg1.mp4",
    lrc: "LRC files/Qué Maldición - Banda MS de Sergio Lizárraga, Snoop Dogg.lrc",
  },
  {
    title: "Yo Soy Así", //350
    artist: "Funky, Redimi2",
    src: "songs/SpotiDownloader.com - Yo Soy Así - Funky.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Yo Soy Así - Funky.mp3"),
    lrc: "LRC files/Yo Soy Así - Funky, Redimi2.lrc",
  }, 
  {
    title: "After The Storm (feat. Tyler, The Creator & Bootsy Collins)", //351
    artist: "Kali Uchis, Tyler, The Creator, Bootsy Collins",
    src: "songs/After The Storm (feat. Tyler, The Creator & Bootsy Collins)_spotdown.org.mp3",
    cover: getMp3Art("songs/After The Storm (feat. Tyler, The Creator & Bootsy Collins)_spotdown.org.mp3"),
    video: "videos/KaliUchis1.mp4",
    lrc: "LRC files/After The Storm (feat. Tyler, The Creator & Bootsy Collins) - Kali Uchis, Tyler, The Creator, Bootsy Collins.lrc",
  }, 
  {
    title: "Hit Da Pavement", //352
    artist: "7 Days Of Funk, DāM-FunK, Snoop Dogg",
    src: "songs/SpotiDownloader.com - Hit Da Pavement - 7 Days Of Funk.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Hit Da Pavement - 7 Days Of Funk.mp3"),
    lrc: "LRC files/Hit Da Pavement - 7 Days Of Funk, DāM-FunK, Snoop Dogg.lrc",
  }, 
  {
    title: "Still D.R.E", //353
    artist: "Dr. Dre, Snoop Dogg",
    src: "songs/SpotiDownloader.com - Still D.R.E. - Dr. Dre.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Still D.R.E. - Dr. Dre.mp3"),
    lrc: "LRC files/Still D.R.E. - Dr. Dre, Snoop Dogg.lrc",
  }, 
  {
    title: "The Next Episode", //354
    artist: "Dr. Dre, Snoop Dogg",
    src: "songs/SpotiDownloader.com - The Next Episode - Dr. Dre.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - The Next Episode - Dr. Dre.mp3"),
    lrc: "LRC files/The Next Episode - Dr. Dre, Snoop Dogg.lrc",
  }, 
  {
    title: "Gin and Juice", //355
    artist: "Snoop Dogg, Tha Dogg Pound, The Dramatics",
    src: "songs/SpotiDownloader.com - Gin and Juice - Snoop Dogg.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Gin and Juice - Snoop Dogg.mp3"),
    lrc: "LRC files/Gin and Juice - Snoop Dogg.lrc",
  }, 
  {
    title: "Doggy Dogg World", //356
    artist: "Snoop Dogg, Tha Dogg Pound, The Dramatics",
    src: "songs/SpotiDownloader.com - Doggy Dogg World - Snoop Dogg.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Doggy Dogg World - Snoop Dogg.mp3"),
    lrc: "LRC files/Doggy Dogg World - Snoop Dogg, Tha Dogg Pound, The Dramatics.lrc",
  }, 
  {
    title: "Hollywood (feat. Snoop Dogg & Jamie Principle)", //357
    artist: "Gorillaz, Snoop Dogg, Jamie Principle",
    src: "songs/Hollywood (feat. Snoop Dogg & Jamie Principle)_spotdown.org.mp3",
    cover: getMp3Art("songs/Hollywood (feat. Snoop Dogg & Jamie Principle)_spotdown.org.mp3"),
    video: "videos/Gorillaz1.mp4",
    lrc: "LRC files/Hollywood (feat. Snoop Dogg & Jamie Principle) - Gorillaz, Snoop Dogg, Jamie Principle.lrc",
  }, 
  {
    title: "Sumthin Like This Night", //358
    artist: "Snoop Dogg, Gorillaz",
    src: "songs/SpotiDownloader.com - Sumthin Like This Night - Snoop Dogg.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Sumthin Like This Night - Snoop Dogg.mp3"),
    lrc: "LRC files/Sumthin Like This Night - Snoop Dogg, Gorillaz.lrc",
  }, 
  {
    title: "Clint Eastwood", //359
    artist: "Gorillaz, Del The Funky Homosapien",
    src: "songs/SpotiDownloader.com - Clint Eastwood - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Clint Eastwood - Gorillaz.mp3"),
    video: "videos/Gorillaz4.mp4",
    lrc: "LRC files/Clint Eastwood - Gorillaz, Del The Funky Homosapien.lrc",
  }, 
  {
    title: "Rock the House", //360
    artist: "Gorillaz, Del The Funky Homosapien",
    src: "songs/SpotiDownloader.com - Rock the House - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Rock the House - Gorillaz.mp3"),
    video: "videos/Gorillaz4.mp4",
    lrc: "LRC files/Rock the House - Gorillaz, Del The Funky Homosapien.lrc",
  }, 
  {
    title: "Captain Chicken (feat. Del The Funky Homosapien)", //361
    artist: "Gorillaz, Del The Funky Homosapien",
    src: "songs/SpotiDownloader.com - Captain Chicken (feat. Del The Funky Homosapien) - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Captain Chicken (feat. Del The Funky Homosapien) - Gorillaz.mp3"),
    video: "videos/Gorillaz2.mp4",
    lrc: "LRC files/Captain Chicken (feat. Del The Funky Homosapien) - Gorillaz, Del The Funky Homosapien.lrc",
  }, 
  {
    title: "Rico", //362
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - Rico - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Rico - Madiel Lara.mp3"),
    video: "videos/MadielLara10.mp4",
    lrc: "LRC files/Rico - Madiel Lara.lrc",
  }, 
  {
    title: "Agradecido", //363
    artist: "Oasis Ministry, Madiel Lara",
    src: "songs/SpotiDownloader.com - Agradecido - Oasis Ministry.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Agradecido - Oasis Ministry.mp3"),
    video: "videos/Oasis1.mp4",
    lrc: "LRC files/Agradecido - Oasis Ministry, Madiel Lara.lrc",
  },
  {
    title: "Mi Tío Snoop (feat. Snoop Dogg)", //364
    artist: "Alemán, Snoop Dogg",
    src: "songs/SpotiDownloader.com - Mi Tío Snoop (feat. Snoop Dogg) - Alemán.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Mi Tío Snoop (feat. Snoop Dogg) - Alemán.mp3"),
    lrc: "LRC files/Mi Tío Snoop (feat. Snoop Dogg) - Alemán, Snoop Dogg.lrc",
  },
  {
    title: "Bye Bye", //365
    artist: "Musiko, Pedro Pablo Quintero, FLEIVA MUSIC",
    src: "songs/SpotiDownloader.com - Bye Bye - Musiko.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Bye Bye - Musiko.mp3"),
    lrc: "LRC files/Bye Bye - Musiko, Pablo.lrc",
  }, 
  {
    title: "demons", //366
    artist: "Josiah Queen",
    src: "songs/SpotiDownloader.com - demons - Josiah Queen.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - demons - Josiah Queen.mp3"),
    video: "videos/JosiahQueen1.mp4",
    lrc: "LRC files/demons - Josiah Queen.lrc",
  }, 
  {
    title: "Dusty Bibles", //367
    artist: "Josiah Queen",
    src: "songs/SpotiDownloader.com - Dusty Bibles - Josiah Queen.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Dusty Bibles - Josiah Queen.mp3"),
    video: "videos/JosiahQueen2.mp4",
    lrc: "LRC files/Dusty Bibles - Josiah Queen.lrc",
  }, 
  {
    title: "Can't Steal My Joy (feat. Brandon Lake)", //368
    artist: "Josiah Queen, Brandon Lake",
    src: "songs/Can't Steal My Joy (feat. Brandon Lake)_spotdown.org.mp3",
    cover: getMp3Art("songs/Can't Steal My Joy (feat. Brandon Lake)_spotdown.org.mp3"),
    video: "videos/JosiahQueen3.mp4",
    lrc: "LRC files/Can't Steal My Joy (feat. Brandon Lake) - Josiah Queen, Brandon Lake.lrc",
  },  
  {
    title: "Watch Your Mouth", //369
    artist: "Josiah Queen",
    src: "songs/SpotiDownloader.com - Watch Your Mouth - Josiah Queen.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Watch Your Mouth - Josiah Queen.mp3"),
    video: "videos/JosiahQueen4.mp4",
    lrc: "LRC files/Watch Your Mouth - Josiah Queen.lrc",
  },  
  {
    title: "Pastor Sigue Luchando (Pista Karaoke)", //370
    artist: "Salmista Wilmer Medina Flores",
    src: "songs/Wilmer Medina Flores - Pastor Sigue Luchando (Pista Karaoke).mp3",
    cover: getMp3Art("songs/Wilmer Medina Flores - Pastor Sigue Luchando (Pista Karaoke).mp3"),
    lrc: "LRC files/Pastor Sigue Luchando.lrc",
  }, 
  {
    title: "mi DIOS", //371
    artist: "Madiel Lara",
    src: "songs/SpotiDownloader.com - mi DIOS - Madiel Lara.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - mi DIOS - Madiel Lara.mp3"),
    video: "videos/MadielLara11.mp4",
    lrc : "LRC files/mi DIOS - Madiel Lara.lrc",
  }, 
  {
    title: "MOMENTUM", //372
    artist: "Redimi2",
    src: "songs/SpotiDownloader.com - MOMENTUM - Redimi2.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - MOMENTUM - Redimi2.mp3"),
    video: "videos/Redimi15.mp4",
    lrc: "LRC files/MOMENTUM - Redimi2.lrc",
  },
  {
    title: "Soy Peregrino", //373
    artist: "Anita Morán",
    src: "songs/Soy Peregrino - Anita Morán (Video Oficial) - Anita Morán.mp3",
    cover: getMp3Art("songs/Soy Peregrino - Anita Morán (Video Oficial) - Anita Morán.mp3"),
  }, 
  {
    title: "Esa Roca", //374
    artist: "Anita Morán",
    src: "songs/Anita Morán Esa Roca - Briseida López.mp3",
    cover: getMp3Art("songs/Anita Morán Esa Roca - Briseida López.mp3"),
  }, 
  {
    title: "Nos Veremos en la Gloria", //375
    artist: "Anita Morán",
    src: "songs/NOS VEREMOS EN LA GLORIA - Anita Morán (VIDEO OFICIAL) - Anita Morán.mp3",
    cover: getMp3Art("songs/NOS VEREMOS EN LA GLORIA - Anita Morán (VIDEO OFICIAL) - Anita Morán.mp3"),
  },
  {
    title: "Cracker Island (feat. Thundercat)", //376
    artist: "Gorillaz, Thundercat",
    src: "songs/Gorillaz, Thundercat - Cracker Island (feat. Thundercat) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Thundercat - Cracker Island (feat. Thundercat) (SPOTISAVER).mp3"),
    video: "videos/Gorillaz2.mp4",
  },
  {
    title: "DARE (feat. Shaun Ryder & Roses Gabor)", //377
    artist: "Gorillaz, Shaun Ryder, Roses Gabor",
    src: "songs/Gorillaz, Shaun Ryder, Roses Gabor - DARE (feat. Shaun Ryder & Roses Gabor) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Shaun Ryder, Roses Gabor - DARE (feat. Shaun Ryder & Roses Gabor) (SPOTISAVER).mp3"),
  },
  {
    title: "Nuthin' But A G Thang", //378
    artist: "Dr. Dre, Snoop Dogg",
    src: "songs/Dr. Dre, Snoop Dogg - Nuthin' But A G Thang (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Dr. Dre, Snoop Dogg - Nuthin' But A G Thang (SPOTISAVER).mp3"),
  },
  {
    title: "Feel Good Inc.", //379
    artist: "Gorillaz, De La Soul",
    src: "songs/Gorillaz, De La Soul - Feel Good Inc. (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, De La Soul - Feel Good Inc. (SPOTISAVER).mp3"),
    video: "videos/Gorillaz3.mp4",
  },
  {
    title: "Love It or Hate It", //380
    artist: "The Game, Snoop Dogg, Sela V",
    src: "songs/The Game, Snoop Dogg, Sela V - Love It or Hate It (SPOTISAVER).mp3",
    cover: getMp3Art("songs/The Game, Snoop Dogg, Sela V - Love It or Hate It (SPOTISAVER).mp3"),
  },
  {
    title: "Get out Your Ear's Way", //381
    artist: "Lachy Doley, Bootsy Collins",
    src: "songs/Lachy Doley, Bootsy Collins - Get out Your Ear's Way (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Lachy Doley, Bootsy Collins - Get out Your Ear's Way (SPOTISAVER).mp3"),
  },
  {
    title: "Toyz N Da Hood", //382
    artist: "Snoop Dogg, Bootsy Collins",
    src: "songs/Snoop Dogg, Bootsy Collins - Toyz N Da Hood (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Bootsy Collins - Toyz N Da Hood (SPOTISAVER).mp3"),
  },
  {
    title: "Can I Get A Flicc Witchu", //383
    artist: "Snoop Dogg, Bootsy Collins",
    src: "songs/Snoop Dogg, Bootsy Collins - Can I Get A Flicc Witchu (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Bootsy Collins - Can I Get A Flicc Witchu (SPOTISAVER).mp3"),
  },
  {
    title: "Love Gangsta", //384
    artist: "Bootsy Collins, Colin Rich, Dazz",
    src: "songs/Bootsy Collins, Colin Rich, Dazz - Love Gangsta (feat. Snoop Dogg, Dazz & Colin Rich) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins, Colin Rich, Dazz - Love Gangsta (feat. Snoop Dogg, Dazz & Colin Rich) (SPOTISAVER).mp3"),
  },
  {
    title: "Drop It Like It's Hot", //385
    artist: "Snoop Dogg, Pharrell Williams",
    src: "songs/Snoop Dogg, Pharrell Williams - Drop It Like It's Hot (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Pharrell Williams - Drop It Like It's Hot (SPOTISAVER).mp3"),
  },
  {
    title: "On Melancholy Hill", //386
    artist: "Gorillaz",
    src: "songs/Gorillaz - On Melancholy Hill (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz - On Melancholy Hill (SPOTISAVER).mp3"),
  },
  {
    title: "She's My Collar (feat. Kali Uchis)", //387
    artist: "Gorillaz, Kali Uchis",
    src: "songs/Gorillaz, Kali Uchis - She's My Collar (feat. Kali Uchis) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Kali Uchis - She's My Collar (feat. Kali Uchis) (SPOTISAVER).mp3"),
  },
  {
    title: "19-2000", //388
    artist: "Gorillaz, Miho Hatori, Tina Weymouth",
    src: "songs/Gorillaz, Miho Hatori, Tina Weymouth - 19-2000 (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Miho Hatori, Tina Weymouth - 19-2000 (SPOTISAVER).mp3"),
    video: "videos/Gorillaz4.mp4",
  },
  {
    title: "Tranz", //389
    artist: "Gorillaz",
    src: "songs/Gorillaz - Tranz (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz - Tranz (SPOTISAVER).mp3"),
    video: "videos/Gorillaz6.mp4",
    lrc: "LRC files/Tranz - Gorillaz.lrc",
  },
  {
    title: "Snoop Will Make You Dance", //390
    artist: "Snoop Dogg",
    src: "songs/Snoop Dogg - Snoop Will Make You Dance (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg - Snoop Will Make You Dance (SPOTISAVER).mp3"),
  },
  {
    title: "Snoop D.O. Double G", //391
    artist: "Snoop Dogg",
    src: "songs/Snoop Dogg - Snoop D.O. Double G (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg - Snoop D.O. Double G (SPOTISAVER).mp3"),
  },
  {
    title: "Me N The Boyz", //392
    artist: "Kurupt, DJ Battlecat, Snoop Dogg",
    src: "songs/Kurupt, DJ Battlecat, Snoop Dogg - Me N The Boyz (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Kurupt, DJ Battlecat, Snoop Dogg - Me N The Boyz (SPOTISAVER).mp3"),
  },
  {
    title: "Pac-Man (feat. ScHoolboy Q)", //393
    artist: "Gorillaz, ScHoolboy Q",
    src: "songs/Gorillaz, ScHoolboy Q - Pac-Man (feat. ScHoolboy Q) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, ScHoolboy Q - Pac-Man (feat. ScHoolboy Q) (SPOTISAVER).mp3"),
  },
  {
    title: "Strange Timez (feat. Robert Smith)", //394
    artist: "Gorillaz, Robert Smith",
    src: "songs/Gorillaz, Robert Smith - Strange Timez (feat. Robert Smith) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Robert Smith - Strange Timez (feat. Robert Smith) (SPOTISAVER).mp3"),
  },
  {
    title: "Just A Baby Boy", //395
    artist: "Snoop Dogg, Tyrese, Mr. Tan",
    src: "songs/Snoop Dogg - Just A Baby Boy (Official Music Video) ft. Tyrese, Mr. Tan - SnoopDoggVEVO.mp3",
    cover: getMp3Art("songs/Snoop Dogg - Just A Baby Boy (Official Music Video) ft. Tyrese, Mr. Tan - SnoopDoggVEVO.mp3"),
  },
  {
    title: "DARE", //396
    artist: "Gorillaz",
    src: "songs/Gorillaz - DARE (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz - DARE (SPOTISAVER).mp3"),
  },
  {
    title: "El Mañana", //397
    artist: "Gorillaz",
    src: "songs/Gorillaz - El Mañana (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz - El Mañana (SPOTISAVER).mp3"),
  },
  {
    title: "California Love - Original Version", //398
    artist: "2Pac, Roger, Dr. Dre",
    src: "songs/2Pac, Roger, Dr. Dre - California Love - Original Version (SPOTISAVER).mp3",
    cover: getMp3Art("songs/2Pac, Roger, Dr. Dre - California Love - Original Version (SPOTISAVER).mp3"),
  },
  {
    title: "Mi Tío Snoop (feat. Snoop Dogg)", //399
    artist: "Alemán, Snoop Dogg",
    src: "songs/Alemán, Snoop Dogg - Mi Tío Snoop (feat. Snoop Dogg) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Alemán, Snoop Dogg - Mi Tío Snoop (feat. Snoop Dogg) (SPOTISAVER).mp3"),
  },
  {
    title: "Bootzilla", //400
    artist: "Bootsy Collins",
    src: "songs/Bootsy Collins - Bootzilla (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins - Bootzilla (SPOTISAVER).mp3"),
  },
  {
    title: "The Pinocchio Theory", //401
    artist: "Bootsy Collins",
    src: "songs/Bootsy Collins - The Pinocchio Theory (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins - The Pinocchio Theory (SPOTISAVER).mp3"),
  },
  {
    title: "Fuck You", //402
    artist: "Dr. Dre, Devin The Dude, Snoop Dogg",
    src: "songs/Dr. Dre, Devin The Dude, Snoop Dogg - Fuck You (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Dr. Dre, Devin The Dude, Snoop Dogg - Fuck You (SPOTISAVER).mp3"),
  },
  {
    title: "Forgot About Dre", //403
    artist: "Dr. Dre, Eminem",
    src: "songs/Dr. Dre, Eminem - Forgot About Dre (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Dr. Dre, Eminem - Forgot About Dre (SPOTISAVER).mp3"),
  },
  {
    title: "Bitch Niggaz", //404
    artist: "Dr. Dre, Hittman, Six-Two",
    src: "songs/Dr. Dre, Hittman, Six-Two - Bitch Niggaz (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Dr. Dre, Hittman, Six-Two - Bitch Niggaz (SPOTISAVER).mp3"),
  },
  {
    title: "Fuck Wit Dre Day (And Everybody's Celebratin')", //405
    artist: "Dr. Dre, Snoop Dogg, RBX",
    src: "songs/Dr. Dre, Snoop Dogg, RBX - Fuck Wit Dre Day (And Everybody's Celebratin') (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Dr. Dre, Snoop Dogg, RBX - Fuck Wit Dre Day (And Everybody's Celebratin') (SPOTISAVER).mp3"),
  },
  {
    title: "A Man Without Love", //406
    artist: "Engelbert Humperdinck",
    src: "songs/Engelbert Humperdinck - A Man Without Love (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Engelbert Humperdinck - A Man Without Love (SPOTISAVER).mp3"),
  },
  {
    title: "U Say (feat. Tyler, The Creator & Jay Prince)", //407
    artist: "GoldLink, Tyler, The Creator, Jay Prince",
    src: "songs/GoldLink, Tyler, The Creator, Jay Prince - U Say (feat. Tyler, The Creator & Jay Prince) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/GoldLink, Tyler, The Creator, Jay Prince - U Say (feat. Tyler, The Creator & Jay Prince) (SPOTISAVER).mp3"),
  },
  {
    title: "Left Hand Suzuki Method", //408
    artist: "Gorillaz",
    src: "songs/Gorillaz - Left Hand Suzuki Method (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz - Left Hand Suzuki Method (SPOTISAVER).mp3"),
  },
  {
    title: "The Tired Influencer", //409
    artist: "Gorillaz",
    src: "songs/Gorillaz - The Tired Influencer (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz - The Tired Influencer (SPOTISAVER).mp3"),
    video: "videos/Gorillaz2.mp4",
  },
  {
    title: "Orange County (feat. Bizarrap, Kara Jackson and Anoushka Shankar)", //410
    artist: "Gorillaz, Bizarrap, Kara Jackson",
    src: "songs/Gorillaz, Bizarrap, Kara Jackson - Orange County (feat. Bizarrap, Kara Jackson and Anoushka Shankar) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Bizarrap, Kara Jackson - Orange County (feat. Bizarrap, Kara Jackson and Anoushka Shankar) (SPOTISAVER).mp3"),
  },
  {
    title: "Stylo (feat. Mos Def and Bobby Womack)", //411
    artist: "Gorillaz, Bobby Womack, Mos Def",
    src: "songs/Gorillaz, Bobby Womack, Mos Def - Stylo (feat. Mos Def and Bobby Womack) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Bobby Womack, Mos Def - Stylo (feat. Mos Def and Bobby Womack) (SPOTISAVER).mp3"),
  },
  {
    title: "The Pink Phantom (feat. Elton John and 6LACK)", //412
    artist: "Gorillaz, Elton John, 6LACK",
    src: "songs/Gorillaz, Elton John, 6LACK - The Pink Phantom (feat. Elton John and 6LACK) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Elton John, 6LACK - The Pink Phantom (feat. Elton John and 6LACK) (SPOTISAVER).mp3"),
  },
  {
    title: "Welcome to the World of the Plastic Beach (feat. Snoop Dogg and Hypnotic Brass Ensemble)", //413
    artist: "Gorillaz, Hypnotic Brass Ensemble, Snoop Dogg",
    src: "songs/Gorillaz, Hypnotic Brass Ensemble, Snoop Dogg - Welcome to the World of the Plastic Beach (feat. Snoop Dogg and Hypnotic Brass Ensemble) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Hypnotic Brass Ensemble, Snoop Dogg - Welcome to the World of the Plastic Beach (feat. Snoop Dogg and Hypnotic Brass Ensemble) (SPOTISAVER).mp3"),
  },
  {
    title: "Plastic Beach (feat. Mick Jones and Paul Simonon)", //414
    artist: "Gorillaz, Mick Jones, Paul Simonon",
    src: "songs/Gorillaz, Mick Jones, Paul Simonon - Plastic Beach (feat. Mick Jones and Paul Simonon) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Mick Jones, Paul Simonon - Plastic Beach (feat. Mick Jones and Paul Simonon) (SPOTISAVER).mp3"),
  },
  {
    title: "Aries (feat. Peter Hook and Georgia)", //415
    artist: "Gorillaz, Peter Hook, Georgia",
    src: "songs/Gorillaz, Peter Hook, Georgia - Aries (feat. Peter Hook and Georgia) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Peter Hook, Georgia - Aries (feat. Peter Hook and Georgia) (SPOTISAVER).mp3"),
  },
  {
    title: "Hollywood (feat. Snoop Dogg & Jamie Principle)", //416
    artist: "Gorillaz, Snoop Dogg, Jamie Principle",
    src: "songs/Gorillaz, Snoop Dogg, Jamie Principle - Hollywood (feat. Snoop Dogg & Jamie Principle) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Snoop Dogg, Jamie Principle - Hollywood (feat. Snoop Dogg & Jamie Principle) (SPOTISAVER).mp3"),
    video: "videos/Gorillaz1.mp4",
    lrc: "LRC files/Hollywood (feat. Snoop Dogg & Jamie Principle) - Gorillaz, Snoop Dogg, Jamie Principle.lrc",
  },
  {
    title: "Oil (feat. Stevie Nicks)", //417
    artist: "Gorillaz, Stevie Nicks",
    src: "songs/Gorillaz, Stevie Nicks - Oil (feat. Stevie Nicks) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Stevie Nicks - Oil (feat. Stevie Nicks) (SPOTISAVER).mp3"),
    video: "videos/Gorillaz2.mp4",
  },
  {
    title: "Momentary Bliss (feat. slowthai and Slaves)", //418
    artist: "Gorillaz, slowthai, SOFT PLAY",
    src: "songs/Gorillaz, slowthai, SOFT PLAY - Momentary Bliss (feat. slowthai and Slaves) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, slowthai, SOFT PLAY - Momentary Bliss (feat. slowthai and Slaves) (SPOTISAVER).mp3"),
  },
  {
    title: "Rapp Snitch Knishes", //419
    artist: "MF DOOM, Mr. Fantastik",
    src: "songs/MF DOOM, Mr. Fantastik - Rapp Snitch Knishes (SPOTISAVER).mp3",
    cover: getMp3Art("songs/MF DOOM, Mr. Fantastik - Rapp Snitch Knishes (SPOTISAVER).mp3"),
  },
  {
    title: "Ms. Jackson", //420
    artist: "Outkast",
    src: "songs/Outkast - Ms. Jackson (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Outkast - Ms. Jackson (SPOTISAVER).mp3"),
  },
  {
    title: "Cash In Cash Out", //421
    artist: "Pharrell Williams, 21 Savage, Tyler, The Creator",
    src: "songs/Pharrell Williams, 21 Savage, Tyler, The Creator - Cash In Cash Out (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Pharrell Williams, 21 Savage, Tyler, The Creator - Cash In Cash Out (SPOTISAVER).mp3"),
  },
  {
    title: "Murder Was The Case", //422
    artist: "Snoop Dogg",
    src: "songs/Snoop Dogg - Murder Was The Case (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg - Murder Was The Case (SPOTISAVER).mp3"),
  },
  {
    title: "Signs", //423
    artist: "Snoop Dogg, Charlie Wilson, Justin Timberlake",
    src: "songs/Snoop Dogg, Charlie Wilson, Justin Timberlake - Signs (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Charlie Wilson, Justin Timberlake - Signs (SPOTISAVER).mp3"),
  },
  {
    title: "Sweat - Snoop Dogg vs David Guetta Remix", //424
    artist: "Snoop Dogg, David Guetta",
    src: "songs/Snoop Dogg, David Guetta - Sweat - Snoop Dogg vs David Guetta Remix (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, David Guetta - Sweat - Snoop Dogg vs David Guetta Remix (SPOTISAVER).mp3"),
  },
  {
    title: "Just Dippin'", //425
    artist: "Snoop Dogg, Dr. Dre, Jewell",
    src: "songs/Snoop Dogg, Dr. Dre, Jewell - Just Dippin' (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Dr. Dre, Jewell - Just Dippin' (SPOTISAVER).mp3"),
  },
  {
    title: "Last Dance With Mary Jane (feat. Tom Petty & Jelly Roll)", //426
    artist: "Snoop Dogg, Dr. Dre, Tom Petty",
    src: "songs/Snoop Dogg, Dr. Dre, Tom Petty - Last Dance With Mary Jane (feat. Tom Petty & Jelly Roll) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Dr. Dre, Tom Petty - Last Dance With Mary Jane (feat. Tom Petty & Jelly Roll) (SPOTISAVER).mp3"),
  },
  {
    title: "No Ticcet Needed", //427
    artist: "Snoop Dogg, Kanobby",
    src: "songs/Snoop Dogg, Kanobby - No Ticcet Needed (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Kanobby - No Ticcet Needed (SPOTISAVER).mp3"),
    video: "videos/SnoopDogg2.mp4",
  },
  {
    title: "Ain’t No Fun (If The Homies Can’t Have None)", //428
    artist: "Snoop Dogg, Nate Dogg, Warren G",
    src: "songs/Snoop Dogg, Nate Dogg, Warren G - Ain’t No Fun (If The Homies Can’t Have None) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Nate Dogg, Warren G - Ain’t No Fun (If The Homies Can’t Have None) (SPOTISAVER).mp3"),
  },
  {
    title: "Beautiful", //429
    artist: "Snoop Dogg, Pharrell Williams, Charlie Wilson",
    src: "songs/Snoop Dogg, Pharrell Williams, Charlie Wilson - Beautiful (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Pharrell Williams, Charlie Wilson - Beautiful (SPOTISAVER).mp3"),
  },
  {
    title: "That's That Shit", //430
    artist: "Snoop Dogg, R. Kelly",
    src: "songs/Snoop Dogg, R. Kelly - That's That Shit (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, R. Kelly - That's That Shit (SPOTISAVER).mp3"),
  },
  {
    title: "Bitch Please", //431
    artist: "Snoop Dogg, Xzibit",
    src: "songs/Snoop Dogg, Xzibit - Bitch Please (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Xzibit - Bitch Please (SPOTISAVER).mp3"),
  },
  {
    title: "Black and Yellow (feat. Juicy J, Snoop Dogg & T-Pain) - G-Mix", //432
    artist: "Wiz Khalifa, Juicy J, Snoop Dogg",
    src: "songs/Wiz Khalifa, Juicy J, Snoop Dogg - Black and Yellow (feat. Juicy J, Snoop Dogg & T-Pain) - G-Mix (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Wiz Khalifa, Juicy J, Snoop Dogg - Black and Yellow (feat. Juicy J, Snoop Dogg & T-Pain) - G-Mix (SPOTISAVER).mp3"),
  },
  {
    title: "All About U (ft. Nate Dogg, Snoop Dogg, Fatal, Yani Hadati)", //433
    artist: "2Pac, Yaki Kadafi, Snoop Dogg",
    src: "songs/2Pac, Yaki Kadafi, Snoop Dogg - All About U (ft. Nate Dogg, Snoop Dogg, Fatal, Yani Hadati) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/2Pac, Yaki Kadafi, Snoop Dogg - All About U (ft. Nate Dogg, Snoop Dogg, Fatal, Yani Hadati) (SPOTISAVER).mp3"),
  },
  {
    title: "Doomsday", //434
    artist: "MF DOOM, Pebbles The Invisible Girl",
    src: "songs/MF DOOM, Pebbles The Invisible Girl - Doomsday (SPOTISAVER).mp3",
    cover: getMp3Art("songs/MF DOOM, Pebbles The Invisible Girl - Doomsday (SPOTISAVER).mp3"),
  },
  {
    title: "Wat U Do To Me", //435
    artist: "Kurupt, DJ Battlecat, Snoop Dogg",
    src: "songs/Kurupt, DJ Battlecat, Snoop Dogg - Wat U Do To Me (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Kurupt, DJ Battlecat, Snoop Dogg - Wat U Do To Me (SPOTISAVER).mp3"),
  },
  {
    title: "Fantastic Voyage", //436
    artist: "Coolio",
    src: "songs/Coolio - Fantastic Voyage (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Coolio - Fantastic Voyage (SPOTISAVER).mp3"),
  },
  {
    title: "Espíritu De Dios", //437
    artist: "Leonel Tuchez",
    src: "songs/SpotiDownloader.com - Espíritu De Dios - Leonel Tuchez.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Espíritu De Dios - Leonel Tuchez.mp3"),
  },
  {
    title: "La Historia Del Violín", //438
    artist: "Leonel Tuchez",
    src: "songs/Leonel Tuchez - La Historia Del Violín (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Leonel Tuchez - La Historia Del Violín (SPOTISAVER).mp3"),
  },
  {
    title: "Casa Nueva", //439
    artist: "Leonel Tuchez",
    src: "songs/Leonel Tuchez - Casa Nueva (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Leonel Tuchez - Casa Nueva (SPOTISAVER).mp3"),
  },
  {
    title: "Bendeciré a Jehová", //440
    artist: "Anita Morán",
    src: "songs/Bendeciré a Jehová_spotdown.mp3",
    cover: getMp3Art("songs/Bendeciré a Jehová_spotdown.mp3")
  },
  {
    title: "Más Que Vencedor", //441
    artist: "Danilo Montero",
    src: "songs/SpotiDownloader.com - Más Que Vencedor - Danilo Montero.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Más Que Vencedor - Danilo Montero.mp3")
  },
  {
    title: "Vencedor", //442
    artist: "Anita Morán",
    src: "songs/Vencedor - Anita Moran.mp3",
    cover: getMp3Art("songs/Vencedor - Anita Moran.mp3")
  },
  {
    title: "El Amor Que Me Das", //443
    artist: "Anita Morán",
    src: "songs/El Amor Que Me Das - Anita Moran.mp3",
    cover: getMp3Art("songs/El Amor Que Me Das - Anita Moran.mp3")
  },
  {
    title: "No Tardes", //444
    artist: "Anita Morán",
    src: "songs/No Tardes - Anita Moran.mp3",
    cover: getMp3Art("songs/No Tardes - Anita Moran.mp3")
  },
  {
    title: "Can't C Me", //445
    artist: "2Pac",
    src: "songs/2Pac - Can't C Me (SPOTISAVER).mp3",
    cover: getMp3Art("songs/2Pac - Can't C Me (SPOTISAVER).mp3")
  },
  {
    title: "Heaven Ain't Hard 2 Find", //446
    artist: "2Pac",
    src: "songs/2Pac - Heaven Ain't Hard 2 Find (SPOTISAVER).mp3",
    cover: getMp3Art("songs/2Pac - Heaven Ain't Hard 2 Find (SPOTISAVER).mp3")
  },
  {
    title: "To Live & Die In L.A.", //447
    artist: "2Pac",
    src: "songs/2Pac - To Live & Die In L.A. (SPOTISAVER).mp3",
    cover: getMp3Art("songs/2Pac - To Live & Die In L.A. (SPOTISAVER).mp3")
  },
  {
    title: "I Get Around", //448
    artist: "2Pac, Digital Underground",
    src: "songs/2Pac, Digital Underground - I Get Around (SPOTISAVER).mp3",
    cover: getMp3Art("songs/2Pac, Digital Underground - I Get Around (SPOTISAVER).mp3")
  },
  {
    title: "Thug Passion (ft. Jewell, Outlawz, The Storm)", //449
    artist: "2Pac, Jewell, Storm",
    src: "songs/2Pac, Jewell, Storm - Thug Passion (ft. Jewell, Outlawz, The Storm) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/2Pac, Jewell, Storm - Thug Passion (ft. Jewell, Outlawz, The Storm) (SPOTISAVER).mp3")
  },
  {
    title: "Enjoy N Life", //450
    artist: "Big Syke",
    src: "songs/Big Syke - Enjoy N Life (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Big Syke - Enjoy N Life (SPOTISAVER).mp3")
  },
  {
    title: "No Diggity", //451
    artist: "Blackstreet, Dr. Dre, Queen Pen",
    src: "songs/Blackstreet, Dr. Dre, Queen Pen - No Diggity (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Blackstreet, Dr. Dre, Queen Pen - No Diggity (SPOTISAVER).mp3")
  },
  {
    title: "Slide Eazy", //452
    artist: "Bootsy Collins, Ellis Hall",
    src: "songs/Bootsy Collins, Ellis Hall - Slide Eazy (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins, Ellis Hall - Slide Eazy (SPOTISAVER).mp3")
  },
  {
    title: "Chocolate Caramel Angel", //453
    artist: "Bootsy Collins, Faith Daniels, Ronni Racket",
    src: "songs/Bootsy Collins, Faith Daniels, Ronni Racket - Chocolate Caramel Angel (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins, Faith Daniels, Ronni Racket - Chocolate Caramel Angel (SPOTISAVER).mp3")
  },
  {
    title: "The Jazz Greats (A Tribute To Jazz)", //454
    artist: "Bootsy Collins, George Duke, Ron Carter",
    src: "songs/Bootsy Collins, George Duke, Ron Carter - The Jazz Greats (A Tribute To Jazz) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins, George Duke, Ron Carter - The Jazz Greats (A Tribute To Jazz) (SPOTISAVER).mp3")
  },
  {
    title: "Hip Hop @ Funk U", //455
    artist: "Bootsy Collins, Ice Cube, Snoop Dogg",
    src: "songs/Bootsy Collins, Ice Cube, Snoop Dogg - Hip Hop @ Funk U (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins, Ice Cube, Snoop Dogg - Hip Hop @ Funk U (SPOTISAVER).mp3")
  },
  {
    title: "Ladies Nite", //456
    artist: "Bootsy Collins, MC Eiht, BlvckSeeds",
    src: "songs/Bootsy Collins, MC Eiht, BlvckSeeds - Ladies Nite (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Bootsy Collins, MC Eiht, BlvckSeeds - Ladies Nite (SPOTISAVER).mp3")
  },
  {
    title: "Ooh La La", //457
    artist: "Coolio",
    src: "songs/Coolio - Ooh La La (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Coolio - Ooh La La (SPOTISAVER).mp3")
  },
  {
    title: "The Real Slim Shady", //458
    artist: "Eminem",
    src: "songs/Eminem - The Real Slim Shady (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Eminem - The Real Slim Shady (SPOTISAVER).mp3")
  },
  {
    title: "Without Me", //459
    artist: "Eminem",
    src: "songs/Eminem - Without Me (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Eminem - Without Me (SPOTISAVER).mp3")
  },
  {
    title: "Tomorrow Comes Today", //460
    artist: "Gorillaz",
    src: "songs/Gorillaz - Tomorrow Comes Today (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz - Tomorrow Comes Today (SPOTISAVER).mp3"),
    video: "videos/Gorillaz4.mp4"
  },
  {
    title: "The Happy Dictator (feat. Sparks)", //461
    artist: "Gorillaz, Sparks",
    src: "songs/Gorillaz, Sparks - The Happy Dictator (feat. Sparks) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Gorillaz, Sparks - The Happy Dictator (feat. Sparks) (SPOTISAVER).mp3")
  },
  {
    title: "Friday", //462
    artist: "Ice Cube",
    src: "songs/Ice Cube - Friday (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Ice Cube - Friday (SPOTISAVER).mp3")
  },
  {
    title: "You Know How We Do It", //463
    artist: "Ice Cube",
    src: "songs/Ice Cube - You Know How We Do It (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Ice Cube - You Know How We Do It (SPOTISAVER).mp3")
  },
  {
    title: "Until We Rich", //464
    artist: "Ice Cube, Krayzie Bone",
    src: "songs/Ice Cube, Krayzie Bone - Until We Rich (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Ice Cube, Krayzie Bone - Until We Rich (SPOTISAVER).mp3")
  },
  {
    title: "Fantastic Voyage", //465
    artist: "Lakeside",
    src: "songs/Lakeside - Fantastic Voyage (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Lakeside - Fantastic Voyage (SPOTISAVER).mp3")
  },
  {
    title: "So Fresh, So Clean", //466
    artist: "Outkast",
    src: "songs/Outkast - So Fresh, So Clean (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Outkast - So Fresh, So Clean (SPOTISAVER).mp3")
  },
  {
    title: "2001", //467
    artist: "Snoop Dogg",
    src: "songs/Snoop Dogg - 2001 (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg - 2001 (SPOTISAVER).mp3")
  },
  {
    title: "Stoplight", //468
    artist: "Snoop Dogg",
    src: "songs/Snoop Dogg - Stoplight (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg - Stoplight (SPOTISAVER).mp3")
  },
  {
    title: "Suited N Booted", //469
    artist: "Snoop Dogg",
    src: "songs/Snoop Dogg - Suited N Booted (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg - Suited N Booted (SPOTISAVER).mp3")
  },
  {
    title: "Boss' Life", //470
    artist: "Snoop Dogg, Akon",
    src: "songs/Snoop Dogg, Akon - Boss' Life (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Akon - Boss' Life (SPOTISAVER).mp3")
  },
  {
    title: "Ups & Downs - Album Version (Explicit) w o interlude", //471
    artist: "Snoop Dogg, Bee Gees",
    src: "songs/Snoop Dogg, Bee Gees - Ups & Downs - Album Version (Explicit) w o interlude (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Bee Gees - Ups & Downs - Album Version (Explicit) w o interlude (SPOTISAVER).mp3")
  },
  {
    title: "Gorgeous (feat. Jhené Aiko)", //472
    artist: "Snoop Dogg, Dr. Dre, Jhené Aiko",
    src: "songs/Snoop Dogg, Dr. Dre, Jhené Aiko - Gorgeous (feat. Jhené Aiko) (SPOTISAVER).mp3",
    cover: getMp3Art("songs/Snoop Dogg, Dr. Dre, Jhené Aiko - Gorgeous (feat. Jhené Aiko) (SPOTISAVER).mp3")
  },
  {
    title: "After Last Night", //473
    artist: "Bruno Mars, Anderson .Paak, Silk Sonic, Thundercat, Bootsy Collins",
    src: "songs/SpotiDownloader.com - After Last Night (with Thundercat & Bootsy Collins) - Bruno Mars.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - After Last Night (with Thundercat & Bootsy Collins) - Bruno Mars.mp3")
  },
  {
    title: "Silk Sonic X After The Storm", //474
    artist: "Silk Sonic, Tyler, The Creator, Bootsy Collins",
    src: "songs/Silk Sonic X After The Storm.mp3",
    cover: getMp3Art("songs/Silk Sonic X After The Storm.mp3")
  },
  {
    title: "Young, Wild & Free (feat. Bruno Mars)", //475
    artist: "Snoop Dogg, Wiz Khalifa, Bruno Mars",
    src: "songs/SpotiDownloader.com - Young, Wild & Free (feat. Bruno Mars) - Snoop Dogg.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Young, Wild & Free (feat. Bruno Mars) - Snoop Dogg.mp3")
  }, 
  {
    title: "19-2000 (Souldchild Remix)", //476
    artist: "Gorillaz",
    src: "songs/SpotiDownloader.com - 19-2000 - Soulchild Remix - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - 19-2000 - Soulchild Remix - Gorillaz.mp3"),
    video: "videos/Gorillaz4.mp4",
  }, 
  {
    title: "New Gold (feat. Tame Impala and Bootie Brown)", //477
    artist: "Gorillaz, Tame Impala, Bootie Brown",
    src: "songs/SpotiDownloader.com - New Gold (feat. Tame Impala and Bootie Brown) - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - New Gold (feat. Tame Impala and Bootie Brown) - Gorillaz.mp3"),
    video: "videos/Gorillaz2.mp4",
  }, 
  {
    title: "Silent Running (feat. Adeleye Omotayo)", //478
    artist: "Gorillaz, Adeleye Omotayo",
    src: "songs/SpotiDownloader.com - Silent Running (feat. Adeleye Omotayo) - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Silent Running (feat. Adeleye Omotayo) - Gorillaz.mp3"),
    video: "videos/Gorillaz2.mp4",
  },
  {
    title: "Humility (feat. George Benson)", //479
    artist: "Gorillaz, George Benson",
    src: "songs/SpotiDownloader.com - Humility (feat. George Benson) - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Humility (feat. George Benson) - Gorillaz.mp3"),
    video: "videos/Gorillaz5.mp4",
    lrc: "LRC files/Humility (feat. George Benson) - Gorillaz, George Benson.lrc",
  },
  {
    title: "Re-Hash", //480
    artist: "Gorillaz, Miho Hatori",
    src: "songs/SpotiDownloader.com - Re-Hash - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Re-Hash - Gorillaz.mp3"),
    video: "videos/Gorillaz4.mp4",
    lrc: "LRC files/Re-Hash - Gorillaz, Miho Hatori.lrc",
  },
  {
    title: "Tarantula", //481
    artist: "Gorillaz",
    src: "songs/SpotiDownloader.com - Tarantula - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Tarantula - Gorillaz.mp3"),
    video: "videos/Gorillaz2.mp4",
    lrc: "LRC files/Tarantula - Gorillaz.lrc",
  },
  {
    title: "Rhinestone Eyes", //482
    artist: "Gorillaz",
    src: "songs/SpotiDownloader.com - Rhinestone Eyes - Gorillaz.mp3",
    cover: getMp3Art("songs/SpotiDownloader.com - Rhinestone Eyes - Gorillaz.mp3"),
    video: "videos/Gorillaz7.mp4",
    lrc: "LRC files/Rhinestone Eyes - Gorillaz.lrc",
  },/* 
  {
    title: "", //3##
    artist: "",
    src: "songs/",
    cover: getMp3Art("songs/"),
    video: "videos/",
    lrc: "LRC files/",
  },*/
];

const playlistOrder = {
  LikedSongs: [322, 323, 321, 320, 328, 327, 326, 307, 301, 297, 294, 293, 286, 287, 286, 285, 284, 259, 281, 282, 283, 279, 278, 310, 224, /*777, */152, 273, 309, 196, 109, 272, 284, /*a ciegas, estoy TRANQUILO, */262, 264, 261, 260, 258, 257, 250, 263, 254, 256, /*en DIOS tengo mas, DIOS nunca abandona, */255, /*promesas*/240, 239, 153, 236, 235, 234, 222, 111, 191, 219, /*rompiendo, */274, 194, 199, /*bye bye, */112, 190, 225, 101, 203, 110, 214, 210, 100, 209, 206, 205, 204, 202, 201, 197, 198, 165, 193, 200, 188, 119, 167, 113, 187, 163, 108, 120, 186, 107, 153, 152, 124, /*la fiesta, */157, 154, 156, 7, 6, 9, 142, 30, 5, 12, 29, /*eterno amor deluz, */2, /*escogido fui de dios 2002, */96, 97, 16, 76, 23, 20, 180, 181, 139, 12, 102, 97, 171, /*que mi fe no falle evan craft*/119, 103, 172, 208, 203, /*solo kim richards*/99, 96, 130, 215, 86, 125 /*<---pentagrama remix*/, 88, 114, 19, 123, 101, 129, 141, 136, 126, 125, 76, 139, 123, 220, /*montana*/115, 221, 134, 132, 138],
  Worship: [442, 443, 444, 441, 440, 437, 438, 439, 373, 374, 375, 126, 125, 340, 339, 337, 338, 330, 331, 332, 307, 324, 318, 317, 316, 315, 314, 313, 312, 311, 308, 62, 53, 238, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305, 306, /*266, 253, 267, 268, 269, 270, 271, */248, 59, 56, 14, 51, 66, 95, 15, 150, 149, 226, 237, 227, 228, 229, 252, 219, 151, 218, 16, 180, 83, 84, 85, 233, 232, 231, 230, 88, 90, 2, 7, 3, 4, 8, 9, 72, 173, 174, 175, 176, 177, 178, 10, 17, 18, 19, 20, 1, 0, 12, 23, 24, 26, 27, 28, 29, 30, 32, 33, 34, 35, 37, 38, 40, 41, 44, 46, 49, 50, 54, 55, 57, 61, 63, 70, 71, 73, 74, 81, 91, 92],
  Voceros: [149, 180, 5, 286, 293, 294, 285, 219, 6, 7, 181, 226, 233, 237, 232, 231, 230, 227, 228, 229, 252, 182, 183, 184, 185, 8, 10, 14, 19, 20, 21, 11, 22, 23, 29, 12, 30, 31, 48, 64, 13, 65, 75],
  LockIn: [362, 350, 348, 347, 346, 326, 327, 255, 256, 254, 320, 321, 322, 323, 319, 272, 273, 274, 102, 283, 309, 310, 278, 279, 265, 262, 260, 259, 257, 258, 250, 236, 222, 111, 109, 152, 153, 166, 156, 224, 234, 220, 223, 198, 225, 200, 188, 197, 190, 189, 199, 196, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 191, 214, 235, 192, 193, 194, 195, 107, 187, 186, 110, 165, 119, 120, 155, 169, 167, 115, 108, 168, 113, 154, 157, 158, 159, 112, 114, 116, 100, 101, 103, 102, 96, 131, 97, 99, 118, 163, 106, 164, 123, 135, 162, 132, 215, 134, 133, 130, 136, 142, 125, 127, 124, 160, 83, 84, 85, 86, 87, 88, 161, 264, 239,  251, 249, 284, 328],
  MUSIKO: [366, 367, 368, 369, 371, 365, 142, 363, 343, 105, 342, 341, 340, 331, 328, 319, 102, 78, 325, 307, 281, 282, 239, 240, 251, 249, 170, 139, 272, 120, 188, 112, 284, 114, 321, 205, 204, 262, 203, 226, 233, 232, 227, 228, 229, 213, 206, 238, 288, 133, 140, 141, 145, 146, 130, 131, 126, 124, 125, 127, 187, 171, 172, 128, 129, 98, 99, 103, 123, 83, 84, 85, 86, 87, 88, 77, 79, 132, 215, 134, 133, 135, 136, 5, 6, 179, 216, 217, 274, 287, 241, 143, 298, 299, 300],
  SerendipiaRemix: [241, 242, 204, 245, 246, 247, 251, 249, 243, 244, 116, 328, 329],
  majoYDan: [145, 281, 139, 272, 141, 138, 137, 131, 146, 147, 148, 143, 144, 244],
  cumpleaños: [275, 276, 277],
  ROADTRIP: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ,11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 112, 114, 116, 119, 120, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 154, 161, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 187, 188, 199, 201, 202, 203, 204, 205, 206, 208, 210, 212, 213, 215, 216, 217, 218, 219, 225, 226, 227, 228, 229, 230, 231, 232, 233, 237, 238, 239, 240, 241, 242, 245, 246, 247, 248, 249, 251, 252, 257, 263, 264, 268, 272, 274, 281, 282, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305, 306, 307, 308, 311, 312, 313, 314, 315, 316, 317, 318, 319, 321, 324, 325, 328, 329, 330, 331, 332, 337, 338, 339, 340, 341, 342, 343, 366, 367, 368, 369, 371, 437, 438, 439, 440, 441, 442, 443, 444],
  LocosComoYo :[255, 256, 265, 309, 109, 198, 310, 283, 279, 278, 155, 224, 152, 153, 254, 120, 260, 320, 344, 345, 210, 322, 323, 234, 348, 362, 163, 197, 326, 327, 350, 372, 351, 349, 333, 334, 335, 336, 352, 353, 354, 355, 356, 364, 357, 358, 359, 360, 361],
  Gorillaz: [379, 359, 386, 377, 482, 387, 477, 388, 479, 411, 376, 389, 397, 414, 460, 476, 360, 418, 478, 393, 415, 417, 357, 416, 410, 412, 413, 461, 396, 480, 394, 358, 361, 408, 409, 481],
  SnoopDogg: [475, 385, 355, 354, 353, 378, 429, 428, 423, 422, 425, 432, 431, 430, 426, 433, 424, 356, 352, 390, 391, 392, 395, 467, 468, 469, 470, 471, 472, 357, 358, 364, 349, 413, 416, 455, 334, 336, 380, 382, 383, 399, 402, 405, 427, 435],
  absolutePlaylist : [352, 353, 376, 377, 378, 379, 354, 351, 336, 395, 380, 334, 335, 381, 355, 359, 360, 361, 358, 382, 383, 384, 385, 386, 387, 388, 389, 397, 396, 390, 391, 392, 393, 394, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 435, 436, 445, 446, 447, 448, 449, 450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471, 472, 473, 474, 475, 476, 477, 478, 479, 480, 481, 482],
};

const artistPages = {
  Gorillaz: {
    name: "Gorillaz",
    banner: "images/Gorillaz-Banner.jpg",
    label: "ARTIST"
  },
  SnoopDogg: {
    name: "Snoop Dogg",
    banner: "images/Snoop Dogg-Banner.jpg",
    label: "ARTIST"
  },
};

const playlistHex = {
  LikedSongs: getSongColors("images/Liked.png").then(colors => colors.dark),
  Worship: getSongColors("images/worship.png").then(colors => colors.dark),
  Voceros: getSongColors("images/voceros.png").then(colors => colors.dark),
  LockIn: getSongColors("images/lockIN.png").then(colors => colors.dark),
  MUSIKO: getSongColors("images/MUSIKO.png").then(colors => colors.dark),
  SerendipiaRemix: getSongColors("images/Cover of Serendipia - Remix by Orane GOAT.jpg").then(colors => colors.dark),
  majoYDan: getSongColors("images/majoyDan.png").then(colors => colors.dark),
  cumpleaños: getSongColors("images/Screenshot 2026-05-16 1.13.00 PM.png").then(colors => colors.dark),
  ROADTRIP: getSongColors("images/ROADTRIP.png").then(colors => colors.dark),
  LocosComoYo: getSongColors("images/LocosComoYo.png").then(colors => colors.dark),
  absolutePlaylist: getSongColors("images/Cover of absolute playlist 🙌 by Orane GOAT.jpg").then(colors => colors.dark),
  Gorillaz: getPlaylistEndHex("images/Gorillaz-Banner.jpg"),
  SnoopDogg: getPlaylistEndHex("images/Snoop Dogg-Banner.jpg"),
};

const playlistEndHex = {
  LikedSongs: getPlaylistEndHex("images/Liked.png"),
  Worship: getPlaylistEndHex("images/worship.png"),
  Voceros: getPlaylistEndHex("images/voceros.png"),
  LockIn: getPlaylistEndHex("images/lockIN.png"),
  MUSIKO: getPlaylistEndHex("images/MUSIKO.png"),
  SerendipiaRemix: getPlaylistEndHex("images/Cover of Serendipia - Remix by Orane GOAT.jpg"),
  majoYDan: getPlaylistEndHex("images/majoyDan.png"),
  cumpleaños: getPlaylistEndHex("images/Screenshot 2026-05-16 1.13.00 PM.png"),
  ROADTRIP: getPlaylistEndHex("images/ROADTRIP.png"),
  LocosComoYo: getPlaylistEndHex("images/LocosComoYo.png"),
  absolutePlaylist: getPlaylistEndHex("images/Cover of absolute playlist 🙌 by Orane GOAT.jpg"),
  Gorillaz: getPlaylistEndHex("images/Gorillaz-Banner.jpg"),
  SnoopDogg: getPlaylistEndHex("images/Snoop Dogg-Banner.jpg"),
};

async function getPlaylistEndHex(imageUrl) {
  const colors = await getSongColors(imageUrl);
  const darkVibrant = colors.dark || colors.main || "#121212";
  const channels = [1, 3, 5].map(index =>
    parseInt(darkVibrant.slice(index, index + 2), 16)
  );
  const darkerChannels = channels.map(channel => Math.round(channel * 0.65));

  return "#" + darkerChannels
    .map(channel => channel.toString(16).padStart(2, "0"))
    .join("");
}

async function getSongColors(imageUrl) {
   if (colorCache[imageUrl]) return colorCache[imageUrl];

   try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imageUrl;

      await new Promise((resolve, reject) => {
         img.onload = resolve;
         img.onerror = reject;
      });

      const vibrant = new Vibrant(img);
      const palette = await vibrant.getPalette();

      // Helper function to check if a color is too dark (close to black)
      function isBlackOrBrown(hexColor) {
         const r = parseInt(hexColor.slice(1, 3), 16);
         const g = parseInt(hexColor.slice(3, 5), 16);
         const b = parseInt(hexColor.slice(5, 7), 16);

         const max = Math.max(r, g, b);
         const min = Math.min(r, g, b);
         const brightness = (r * 0.299 + g * 0.587 + b * 0.114);

         // Black, near-black, or almost neutral dark colors
         const isBlack = brightness < 30;

         // Brown: dark, warm hue, with red generally exceeding blue
         const isBrown =
               brightness < 110 &&
               r > g &&
               g >= b &&
               (r - b) > 25 &&
               (max - min) > 20;

         return isBlack || isBrown;
      }

      function hexToHsl(hexColor) {
         const r = parseInt(hexColor.slice(1, 3), 16) / 255;
         const g = parseInt(hexColor.slice(3, 5), 16) / 255;
         const b = parseInt(hexColor.slice(5, 7), 16) / 255;

         const max = Math.max(r, g, b);
         const min = Math.min(r, g, b);
         const delta = max - min;

         let h = 0;
         let s = 0;
         let l = (max + min) / 2;

         if (delta !== 0) {
               s = delta / (1 - Math.abs(2 * l - 1));

               switch (max) {
                     case r:
                           h = ((g - b) / delta) % 6;
                           break;
                     case g:
                           h = (b - r) / delta + 2;
                           break;
                     case b:
                           h = (r - g) / delta + 4;
                           break;
               }

               h *= 60;
               if (h < 0) h += 360;
         }

         return [h, s, l];
      }

      function hslToHex(h, s, l) {
         const k = n => (n + h / 30) % 12;
         const a = s * Math.min(l, 1 - l);

         const f = n =>
               Math.round(
                     255 * (
                           l - a * Math.max(
                                 -1,
                                 Math.min(k(n) - 3, 9 - k(n), 1)
                           )
                     )
               );

         return "#" + [f(0), f(8), f(4)]
               .map(v => v.toString(16).padStart(2, "0"))
               .join("");
      }

      function adjustLightness(hexColor, amount) {
         const [h, s, l] = hexToHsl(hexColor);

         const newLightness = Math.max(
               0,
               Math.min(1, l + amount)
         );

         return hslToHex(h, s, newLightness);
      }

      function isTooDark(hexColor) {
         const r = parseInt(hexColor.slice(1, 3), 16);
         const g = parseInt(hexColor.slice(3, 5), 16);
         const b = parseInt(hexColor.slice(5, 7), 16);

         if (window.innerWidth > 1400) {
            return (r * 0.299 + g * 0.587 + b * 0.114) < 30;
         }

         return (r * 0.299 + g * 0.587 + b * 0.114) < 50;

      }

      function isTooBright(hexColor) {
         const r = parseInt(hexColor.slice(1, 3), 16);
         const g = parseInt(hexColor.slice(3, 5), 16);
         const b = parseInt(hexColor.slice(5, 7), 16);

         if(window.innerWidth > 1400) {
            return (r * 0.299 + g * 0.587 + b * 0.114) > 170;
         }

         return (r * 0.299 + g * 0.587 + b * 0.114) > 170;
      }

      function harmonizeVibrantColor(vibrantColor, darkColor) {
         const [vH, vS, vL] = hexToHsl(vibrantColor);
         const [dH, dS, dL] = hexToHsl(darkColor);

         // Calculate the shortest distance between two hues (0–180 degrees)
         const hueDifference = Math.abs(vH - dH);
         const hueDistance = Math.min(hueDifference, 360 - hueDifference);

         // Allow different shades of related colors
         // Only correct colors from distinctly different hue families
         if (hueDistance > 5) {
               // Keep the dark color's hue, but make it subtly brighter
               const newLightness = Math.min(0.72, Math.max(dL + 0.12, 0.30));

               // Slightly increase saturation without making it overpowering
               const newSaturation = Math.min(
                     0.75,
                     Math.max(dS * 0.85, 0.35)
               );

               return hslToHex(dH, newSaturation, newLightness);
         }

         // The colors are already harmonious
         return vibrantColor;
      }

      // Get the colors from palette
      const trueVibrantColor = palette.Vibrant?.getHex() || "#121212";

      const originalDarkColor = palette.DarkVibrant?.getHex() || "#121212";

      const useVibrantInstead = isBlackOrBrown(originalDarkColor);

      let darkColor = useVibrantInstead
         ? trueVibrantColor
         : originalDarkColor;

      let vibrantColor = trueVibrantColor;

      const lightColor = palette.LightVibrant?.getHex() || "#121212";

      const muted = palette.Muted?.getHex() || "#121212";

      const lightMuted = palette.LightMuted?.getHex() || "#121212";

      const darkMuted = palette.DarkMuted?.getHex() || "#121212";


   // Adjust Vibrant color
      if (isTooBright(vibrantColor)) {
         const [h, s, l] = hexToHsl(vibrantColor);

         // Yellow and gold hues: preserve more of their brightness
         const isYellow = h >= 30 && h <= 70;

         const adjustment = isYellow
               ? -0.05
               : useVibrantInstead ? -0.30 : -0.20;

         vibrantColor = adjustLightness(vibrantColor, adjustment);
      }

      if (isTooDark(vibrantColor)) {
         vibrantColor = adjustLightness(vibrantColor, 0.20);
      }

      // Adjust the dark background color
      if (isTooDark(darkColor)) {
         darkColor = adjustLightness(darkColor, 0.20);
      }

      if (isTooBright(darkColor)) {
         const [h, s, l] = hexToHsl(darkColor);

         // Preserve brightness for yellow and gold hues
         const isYellow = h >= 40 && h <= 70;

         const adjustment = isYellow
               ? -0.12
               : useVibrantInstead ? -0.30 : -0.20;

         darkColor = adjustLightness(darkColor, adjustment);
      }

      // Ensure vibrantColor harmonizes with darkColor
      vibrantColor = harmonizeVibrantColor(
         vibrantColor,
         darkColor
      );

      const colors = {
         main: darkColor,
         dark: darkColor,
         light: lightColor,
         vibrant: vibrantColor
      };

      colorCache[imageUrl] = colors;
      return colors;

   } catch (err) {
      console.error('Error extracting colors:', err);
      return {
         main: "#121212",
         dark: "#121212",
         light: "#ffffff"
      };
   }
}

function updatePlaylistGradient(main, dark) {
  const darkColor = dark || "#121212";
  playlistSheet.style.background = `${main}`;
  openPlaylistBtn.style.backgroundColor = main;
}

// --- element refs ---
const libraryPlaylistCover = document.getElementById('libraryPlaylistCover');
const player = document.querySelector('.player-content');

const audio = document.getElementById('audio');
const seekBar = document.getElementById('seek-bar');
const bottomBar = document.getElementById('bottom-seek-bar');
const realBottomBar = document.querySelector('.bottom-bar');
const titleWrapper = document.querySelector('.title-wrapper');
const title = document.getElementById('title');
const artist = document.getElementById('artist');
const cover = document.getElementById('cover');
const videoCover = document.getElementById('video-cover');
const playlistEl = document.getElementById('playlist');
const video = document.getElementById('bg-video');

const playBtn = document.getElementById('play');
const playIcon = document.getElementById('play-icon');
const nextBtn = document.getElementById('next');
const prevBtn = document.getElementById('prev');

const shuffleBtn = document.getElementById('shuffle');
const repeatBtn = document.getElementById('repeat');

const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('total-duration');
const searchBar = document.getElementById('search-bar');

const playlistWrapper = document.querySelector('.playlist-wrapper');
const coverWrapper = document.querySelector('.cover-wrapper');
const openPlaylistBtn = document.getElementById("open-playlist");
const togglePlaylistBtn = document.getElementById('toggle-playlist');

const miniPlayer = document.getElementById('mini-player');
const miniCover = document.getElementById('mini-cover');
const miniTitle = document.getElementById('mini-title');
const miniArtist = document.getElementById('mini-artist');
const miniPlay = document.getElementById('mini-play');
const miniPause = document.getElementById('mini-pause');

const playlistSheet = document.getElementById("playlist-sheet");

const visualizer = document.querySelector('.visualizer');
const bar = document.querySelector('.bar');

const libraryPlaylistEl = document.getElementById('libraryPlaylist');
const libraryTitle = document.getElementById('libraryTitle');
const libraryPlaylistHeader = document.getElementById('libraryPlaylistHeader');

const artistBanner = document.getElementById('artistBanner');
const artistBannerImage = document.getElementById('artistBannerImage');
const artistProfilePicture = document.getElementById('artistProfilePicture');
const artistPageName = document.getElementById('artistPageName');
const artistPageLabel = document.getElementById('artistPageLabel');

const songRequest = document.getElementById("songRequest");
const closeRequest = document.getElementById("closeRequest");

const lyricsSection = document.querySelector('.lyrics-section');
const lyricsContent = document.getElementById('lyrics-content');
const openLyricsBtn = document.getElementById('open-lyrics');

const lyricsScreen = document.getElementById('lyrics-screen');
const closeLyricsBtn = document.getElementById('close-lyrics');
const fullLyrics = document.getElementById('full-lyrics');
const lyricsSongTitle = document.getElementById('lyrics-song-title');
const favicon = document.getElementById('favicon');

let lyricsRequestId = 0;

let currentLyrics = [];
let activeLyricIndex = -1;

let miniPlayerActivated = false;
let currentPlaylist = "all songs";
let playbackSource = "All Songs";  // what actually triggered playback


const playlistLabel = document.getElementById("currentPlaylistLabel");

function updateTitleScroll() {
  // Stop any existing animation first
  title.classList.remove('title-scrolling');
  title.classList.remove('title-scrolling-video');
  title.style.setProperty('--scroll-distance', '0px');

  // Wait for the browser to measure the newly updated title
  requestAnimationFrame(() => {
    const overflowAmount = title.scrollWidth - title.parentElement.clientWidth;

    // Only animate if the title actually overflows
    if (overflowAmount > 1) {
      title.style.setProperty(
        '--scroll-distance',
        `${overflowAmount}px`
      );

      // Force animation to restart cleanly
      void title.offsetWidth;

      title.classList.add('title-scrolling');
    }
  });
}

function updateTitleScrollVideo() {
  // Stop any existing animation first
  title.classList.remove('title-scrolling');
  title.classList.remove('title-scrolling-video');
  title.style.setProperty('--scroll-distance', '0px');

  // Wait for the browser to measure the newly updated title
  requestAnimationFrame(() => {
    const overflowAmount = title.scrollWidth - title.parentElement.clientWidth + 85;

    // Only animate if the title actually overflows
    if (overflowAmount > 1) {
      title.style.setProperty(
        '--scroll-distance',
        `${overflowAmount}px`
      );

      // Force animation to restart cleanly
      void title.offsetWidth;

      title.classList.add('title-scrolling-video');
    }
  });
}

/* =========================================================
   LRC LYRICS PREVIEW
   ========================================================= */

function resetLyricsPreview() {
  lyricsContent.textContent = "This song has no lyrics...";
  lyricsSection.classList.remove("lyrics-overflow", "has-lyrics");

  if (openLyricsBtn) {
    openLyricsBtn.disabled = true;
    openLyricsBtn.style.opacity = "0.45";
  }

  currentLyrics = [];
  activeLyricIndex = -1;

  fullLyrics.innerHTML = "";
}


function parseLRC(lrcText) {
  const entries = [];
  const lines = lrcText.split(/\r?\n/);

  for (const line of lines) {

    const timestamps = [
      ...line.matchAll(
        /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g
      )
    ];

    if (!timestamps.length) continue;

    const lyricText = line
      .replace(
        /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g,
        ""
      )
      .trim();

    if (!lyricText) continue;

    for (const match of timestamps) {

      const minutes = Number(match[1]);
      const seconds = Number(match[2]);

      const fraction = match[3] || "";

      const milliseconds = fraction
        ? Number(fraction.padEnd(3, "0"))
        : 0;

      entries.push({
        time:
          minutes * 60 +
          seconds +
          milliseconds / 1000,

        text: lyricText
      });
    }
  }

  return entries.sort((a, b) => a.time - b.time);
}


async function loadLyricsPreview(song) {

  // Every new request gets a unique ID.
  // This prevents an old song's LRC from replacing
  // the lyrics of the new song if the user switches quickly.
  const requestId = ++lyricsRequestId;

  resetLyricsPreview();

  // Song doesn't have an LRC property
  if (!song || !song.lrc) {
    return;
  }

  try {

    const response = await fetch(song.lrc, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(
        `Could not load LRC file: ${response.status}`
      );
    }

    const lrcText = await response.text();

    const lyrics = parseLRC(lrcText);

    // Only use the first few actual lyric lines
    const previewLines = lyrics.slice(0, 10);

    // Make sure this is still the current song
    if (requestId !== lyricsRequestId) {
      return;
    }

    if (!previewLines.length) {
      return;
    }

    // Put the lyrics into the preview
    lyricsContent.textContent =
  previewLines.map(line => line.text).join("\n");

renderFullLyrics(lyrics);

    lyricsSection.classList.add("has-lyrics");

    if (openLyricsBtn) {
      openLyricsBtn.disabled = false;
      openLyricsBtn.style.opacity = "1";
    }

    // Wait until the browser has rendered the text
    // before checking whether it actually overflows.
    requestAnimationFrame(() => {

      if (requestId !== lyricsRequestId) {
        return;
      }

      const isOverflowing =
        lyricsContent.scrollHeight >
        lyricsContent.clientHeight + 1;

      lyricsSection.classList.toggle(
        "lyrics-overflow",
        isOverflowing
      );
    });

  } catch (error) {

    if (requestId !== lyricsRequestId) {
      return;
    }

    console.warn(
      `Lyrics unavailable for "${song.title}":`,
      error
    );

    resetLyricsPreview();
  }
}

function renderFullLyrics(lyrics) {
  //fullLyrics.classlist.add("full-lyrics-overflow");

  currentLyrics = lyrics;
  activeLyricIndex = -1;

  fullLyrics.innerHTML = "";

  lyrics.forEach((line, index) => {

    const lyricLine = document.createElement("div");

    lyricLine.className = "lyrics-line";
    lyricLine.dataset.index = index;

    lyricLine.textContent = line.text;

    fullLyrics.appendChild(lyricLine);
  });
}

/* =========================================================
   FULL LYRICS SCREEN
   ========================================================= */

function openLyricsScreen() {

  if (!currentLyrics.length) return;

  const song = playlist[currentSong];

  lyricsSongTitle.textContent = song
    ? `${song.title} • ${song.artist}`
    : "Lyrics";

  lyricsScreen.classList.add("lyrics-screen-open");

  // Start at the currently active lyric if possible
  requestAnimationFrame(() => {

    if (activeLyricIndex >= 0) {
      scrollToActiveLyric(false);
    }

  });
}


function closeLyricsScreen() {
  lyricsScreen.classList.remove("lyrics-screen-open");
}


openLyricsBtn.addEventListener("click", openLyricsScreen);

closeLyricsBtn.addEventListener("click", closeLyricsScreen);

function updateActiveLyric() {

  if (!currentLyrics.length) return;

  const currentTime = audio.currentTime;

  let newIndex = -1;

  for (let i = 0; i < currentLyrics.length; i++) {

    if (currentTime >= currentLyrics[i].time) {
      newIndex = i;
    } else {
      break;
    }
  }

  if (newIndex === activeLyricIndex) {
    return;
  }

  activeLyricIndex = newIndex;

  document
    .querySelectorAll(".lyrics-line.active")
    .forEach(line => {
      line.classList.remove("active");
    });

  if (activeLyricIndex >= 0) {

    const activeLine = fullLyrics.querySelector(
      `.lyrics-line[data-index="${activeLyricIndex}"]`
    );

    if (activeLine) {

      activeLine.classList.add("active");

      // Only automatically scroll when the active lyric changes.
      // This means the user can still manually scroll around.
      if (lyricsScreen.classList.contains("lyrics-screen-open")) {
        scrollToActiveLyric(true);
      }
    }
  }
}


function scrollToActiveLyric(smooth = true) {

  if (activeLyricIndex < 0) return;

  const activeLine = fullLyrics.querySelector(
    `.lyrics-line[data-index="${activeLyricIndex}"]`
  );

  if (!activeLine) return;

  const containerHeight = fullLyrics.clientHeight;

  const lineTop = activeLine.offsetTop;

  const lineHeight = activeLine.offsetHeight;

  const targetScroll =
    lineTop -
    containerHeight / 2 +
    lineHeight / 2;

  fullLyrics.scrollTo({
    top: Math.max(0, targetScroll),
    behavior: smooth ? "smooth" : "auto"
  });
}

audio.addEventListener("timeupdate", updateActiveLyric);

function updatePlaylistLabel() {
  playlistLabel.textContent = currentPlaylist;
}

function openSongRequest() {
  songRequest.classList.add("active");
}

function closeSongRequest() {
  songRequest.classList.remove("active");
}

closeRequest.addEventListener("click", closeSongRequest);

requestSongOption.addEventListener("click", () => {
  openSongRequest();
});

const optionsBtnMain = document.getElementById("optionsbtn");

optionsBtnMain.addEventListener("click", (e) => {
  e.stopPropagation();
  openMainOptionsPopup(optionsBtnMain);
});

let currentMainOptionsPopup = null;

function openMainOptionsPopup(button) {

  if (currentMainOptionsPopup) {
    currentMainOptionsPopup.remove();
    currentMainOptionsPopup = null;
  }

  const popup = document.createElement("div");
  popup.className = "song-options-popup";

  popup.innerHTML = `
    <div class="option-item" id="requestSongBtn">Request New Song</div>
  `;

  document.body.appendChild(popup);

  const rect = button.getBoundingClientRect();
  popup.style.top = rect.bottom + window.scrollY + "px";
  popup.style.left = rect.left - 140 + "px";

  currentMainOptionsPopup = popup;

  // attach request action
  popup.querySelector("#requestSongBtn").addEventListener("click", () => {
    closeMainOptionsPopup();
    openSongRequest();
  });

  setTimeout(() => {
    document.addEventListener("click", closeMainOptionsPopup, { once: true });
  }, 0);
}

function closeMainOptionsPopup() {
  if (currentMainOptionsPopup) {
    currentMainOptionsPopup.remove();
    currentMainOptionsPopup = null;
  }
}

let currentLibraryQueue = [];
let libraryQueueIndex = 0;
let usingLibraryQueue = false;

const libraryPlaylistScreen = document.getElementById("libraryPlaylistScreen");
const libraryButtons = document.querySelectorAll(".library-btn");


document.querySelectorAll('.library-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const key = btn.dataset.library;
    const hex = await playlistHex[key];
    const endHex = await playlistEndHex[key];

    if (hex) {
      libraryPlaylistScreen.style.background =
        `linear-gradient(to bottom, ${hex}, ${endHex}, #121212 57%)`;
      
      libraryPlaylistScreen.style.backgroundAttachment = 'local';
    }

    // Cover animation
    const img = btn.querySelector('img').src;
    libraryPlaylistCover.classList.add('pop');
    libraryPlaylistCover.src = img;

    setTimeout(() => {
      libraryPlaylistCover.classList.remove('pop');
    }, 300);

    //Open playlist
    openLibraryPlaylist(key);
  });
});



// music timer 
const timerBtn = document.getElementById('timer');
const timerScreen = document.getElementById('timerScreen');
const timerMinutesInput = document.getElementById('timerMinutes');
const startTimerBtn = document.getElementById('startTimer');
const cancelTimerBtn = document.getElementById('cancelTimer');


// Queue refs 
const queueBtn = document.getElementById('queue'); 
const queueScreen = document.getElementById('queueScreen');
const queueList = document.getElementById('queueList');
const closeQueueBtn = document.querySelector('.close-queue');

document.addEventListener('DOMContentLoaded', () => {

  const track = document.querySelector('.screen-track');

  const navAll = document.getElementById('nav-all');
  const navLibrary = document.getElementById('nav-library');
  const navPlaylists = document.getElementById('nav-playlist');

  // ================= NAVIGATION =================

  function goToScreen(index) {

    track.style.transform = `translateX(-${index * 100}vw)`;

    document.querySelectorAll('.nav-btn').forEach(b =>
      b.classList.remove('active')
    );

    if (index === 0) navAll.classList.add('active');
    if (index === 1) navLibrary.classList.add('active');
    if (index === 2) navPlaylists.classList.add('active');
  }

  navAll.addEventListener('click', () => goToScreen(0));
  navLibrary.addEventListener('click', () => goToScreen(1));
  navPlaylists.addEventListener('click', () => goToScreen(2));

  goToScreen(1);

  const libraryBackBtn = document.getElementById('libraryBackBtn');

  if (libraryBackBtn) {
    libraryBackBtn.addEventListener('click', () => goToScreen(1));
  }


  // ================= BUILD LIBRARY SONG LIST =================

  async function buildLibraryPlaylist(libKey) {

    libraryPlaylistEl.innerHTML = '';

    const order = playlistOrder[libKey];

    if (!order || !Array.isArray(order)) {
      console.error('Invalid playlist order for key:', libKey);
      return;
    }

    // Only retain valid song indices.
    currentLibraryQueue = order.filter(songIndex =>
      Number.isInteger(songIndex) &&
      songIndex >= 0 &&
      songIndex < playlist.length
    );

    order.forEach((songIndex, queuePosition) => {

      if (
        !Number.isInteger(songIndex) ||
        songIndex < 0 ||
        songIndex >= playlist.length
      ) {
        console.warn(`Invalid song index ${songIndex} in ${libKey}`);
        return;
      }

      const song = playlist[songIndex];

      const li = document.createElement('li');
      li.className = 'library-playlist-item';

      li.innerHTML = `
        <img class="libraryPlaylist-cover" loading="lazy">

        <div class="libraryPlaylist-text">
          <div class="libraryPlaylist-title"></div>
          <div class="libraryPlaylist-artist"></div>
        </div>

        <button class="options-btn" type="button">
          <svg viewBox="0 0 16 16" fill="#ffffff">
            <path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
          </svg>
        </button>
      `;

      // Populate song information safely.
      li.querySelector('.libraryPlaylist-title').textContent = song.title;
      li.querySelector('.libraryPlaylist-artist').textContent = song.artist;

      // Load embedded album artwork.
      const songCoverImg = li.querySelector('.libraryPlaylist-cover');
      setSongCover(songCoverImg, song);

      // Song options.
      const optionsBtn = li.querySelector('.options-btn');

      optionsBtn.addEventListener('click', (e) => {

        e.stopPropagation();

        openSongOptionsPopup(optionsBtn, songIndex);

      });


      // Play selected song.
      li.addEventListener('click', () => {

        openPlaylistBtn.style.opacity = 1;
        bottomBar.style.opacity = 1;

        usingLibraryQueue = true;

        playbackSource = libKey;
        currentPlaylist = libKey;

        updatePlaylistLabel();

        // Use the actual queue position.
        // This also handles duplicate song indices correctly.
        libraryQueueIndex = currentLibraryQueue.indexOf(songIndex);

        // Rebuild shuffle queue if shuffle is enabled.
        if (shuffle) {
          createLibraryShuffleQueue(libraryQueueIndex);
        }

        changeSong(songIndex);

      });

      libraryPlaylistEl.appendChild(li);

    });

  }


  // ================= OPEN LIBRARY PAGE =================

  async function openLibraryPlaylist(key, button) {

    const order = playlistOrder[key];

    if (!order || !Array.isArray(order)) {
      console.error('Cannot open library page:', key);
      return;
    }

    const artistConfig = artistPages[key];

    const isArtist =
      button?.dataset.type === 'artist' ||
      Boolean(artistConfig);

    const image = button?.querySelector('img');
    const name = button?.querySelector('span')?.textContent.trim() || key;

    // Establish playback source immediately.
    // This is important when Play is pressed before selecting a song.
    playbackSource = key;
    currentPlaylist = key;

    // Reset big shuffle selection whenever a new page opens.
    bigShuffle = false;
    libraryBigShuffle.style.color = "#b3b3b3";


    // ================= ARTIST PAGE =================

    if (isArtist) {

      if (!artistConfig) {
        console.error(`Missing artist configuration for: ${key}`);
        return;
      }

      // Show artist presentation.
      artistBanner.style.display = 'block';
      libraryPlaylistHeader.style.display = 'none';

      // Banner artwork.
      artistBannerImage.src = artistConfig.banner;

      // Profile picture comes from the library tile.
      if (image) {
        artistProfilePicture.src = image.src;
      }

      // Artist information.
      artistPageName.textContent = artistConfig.name || name;
      artistPageLabel.textContent = artistConfig.label || 'ARTIST';

    }


    // ================= REGULAR PLAYLIST =================

    else {

      artistBanner.style.display = 'none';
      libraryPlaylistHeader.style.display = 'flex';

      // Playlist artwork.
      if (image) {

        libraryPlaylistCover.classList.add('pop');
        libraryPlaylistCover.src = image.src;

        setTimeout(() => {
          libraryPlaylistCover.classList.remove('pop');
        }, 300);

      }

      // Playlist name beside its cover.
      libraryTitle.textContent = name;

    }


    // ================= BACKGROUND COLOR =================

    const hex = playlistHex[key]
      ? await playlistHex[key]
      : null;

    const endHex = playlistEndHex[key]
      ? await playlistEndHex[key]
      : null;

    if (hex) {

      libraryPlaylistScreen.style.setProperty(
        '--library-gradient',
        `linear-gradient(to bottom, ${hex}, ${endHex || '#121212'}, #121212 100%)`
      );

    }


    // Reset the page's scroll position.
    libraryPlaylistScreen.scrollTop = 0;

    // Reset the song list's scroll position.
    libraryPlaylistEl.scrollTop = 0;

    // Build the corresponding song list.
    await buildLibraryPlaylist(key);

    // Open the library page.
    goToScreen(2);

  }


  // ================= LIBRARY BUTTON LISTENER =================

  document.querySelectorAll('.library-btn').forEach(btn => {

    btn.addEventListener('click', () => {

      const key = btn.dataset.library;

      openLibraryPlaylist(key, btn);

    });

  });

});;




// Check if device is desktop
let IS_DESKTOP = window.innerWidth >= window.innerHeight; 
let screenWidth = window.innerWidth;
const ASPECT_RATIO = window.innerWidth / window.innerHeight;
//old version of checking window.innerWidth >= 550 && window.innerWidth <= 1450 && window.innerHeight <= 800;


//change the app depending on wide screen or not
function updateCoverSize() {
  IS_DESKTOP = window.innerWidth > (window.innerHeight + 100); 
  screenWidth = window.innerWidth;
  const nowPlayingImg = document.getElementById('cover');
  const playerContainer = document.querySelector('.player');
  const libraryPlaylist = document.querySelector('#libraryPlaylist');
  
  if (IS_DESKTOP) {
    if(screenWidth < 1100) {
      nowPlayingImg.style.maxWidth = '45vh';
    } else {
      nowPlayingImg.style.maxWidth = '52vh';
    }
    nowPlayingImg.style.marginBottom = '0rem';
    playerContainer.style.marginTop = '0px';
    libraryPlaylist.style.maxHeight = 'calc(100% - 58.5vh)';
    coverWrapper.style.marginBottom = '4vh';
    realBottomBar.style.width = '99.3%';
    player.style.transform = 'translateX(28%)';
    player.style.width = '70%';
  } else {
    nowPlayingImg.style.maxWidth = '400px';
    nowPlayingImg.style.marginBottom = '1.5rem';
    playerContainer.style.marginTop = '20px';
    libraryPlaylist.style.maxHeight = 'calc(100% - 51.5%)';
    coverWrapper.style.marginBottom = '4vh';
    player.style.transform = 'translateX(0%)';
    player.style.width = '100%';
  }

  // Artist profile picture
  if (artistProfilePicture) {
    artistProfilePicture.style.display =
      IS_DESKTOP ? 'none' : 'block';
  }

  libraryPlaylistScreen.style.setProperty(
    '--library-gradient-height',
    IS_DESKTOP ? '60vh' : '40vh'
  );
}

// Initial call
updateCoverSize();

// Update on window resize
window.addEventListener('resize', () => {
  updateCoverSize();
});

// Open queue screen
queueBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  queueScreen.classList.add('open');
  renderQueueUI();
});

// Close queue screen
closeQueueBtn.addEventListener('click', () => {
  queueScreen.classList.remove('open');
});

// Close queue screen when clicking outside
document.addEventListener('click', (e) => {
  if (queueScreen.classList.contains('open') && 
      !queueScreen.contains(e.target) && 
      !queueBtn.contains(e.target)) {
    queueScreen.classList.remove('open');
  }
});

// Render queue UI function
function renderQueueUI() {
  queueList.innerHTML = '';
  
  // Show current song first
  const currentItem = document.createElement('div');
  currentItem.className = 'queue-item active-queue-song';
  currentItem.innerHTML = `
    <img class="queue-cover">
    <div class="queue-text">
      <div>${playlist[currentSong].title} (Now Playing)</div>
      <div>${playlist[currentSong].artist}</div>
    </div>
  `;
  setSongCover(
    currentItem.querySelector('.queue-cover'),
    playlist[currentSong]
  );
  queueList.appendChild(currentItem);
  
  // Show queue items
  queue.forEach((songIndex, i) => {
    const song = playlist[songIndex];
    
    const item = document.createElement('div');
    item.className = 'queue-item';
    item.innerHTML = `
      <img class="queue-cover">
      <div class="queue-text">
        <div>${song.title}</div>
        <div>${song.artist}</div>
      </div>
    `;

    setSongCover(item.querySelector('.queue-cover'), song);
    
    item.addEventListener('click', () => {
      // Play this song from queue
      queueIndex = i;
      changeSong(songIndex);
      renderQueueUI(); // Refresh to update active state
    });
    
    queueList.appendChild(item);
  });
  
  // If queue is empty, show message
  if (queue.length === 0) {
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'queue-empty';
    emptyMsg.textContent = 'Queue is empty. Add songs from the playlist.';
    emptyMsg.style.textAlign = 'center';
    emptyMsg.style.opacity = '0.6';
    emptyMsg.style.padding = '40px 20px';
    queueList.appendChild(emptyMsg);
  }
}

// Update the queue when songs change
audio.addEventListener('play', renderQueueUI);




// queue
let queue = [];
let queueIndex = 0; // position inside queue

// music popup
let currentOptionsPopup = null;

function openSongOptionsPopup(button, songIndex) {
  // Remove old popup if it exists
  if (currentOptionsPopup) {
    currentOptionsPopup.remove();
    currentOptionsPopup = null;
  }

  const popup = document.createElement('div');
  popup.className = 'song-options-popup';
  popup.innerHTML = `
    <div class="option-item" onclick="addToQueue(${songIndex})">Add to Queue</div>
  `;

  document.body.appendChild(popup);

  // Position next to the button
  const rect = button.getBoundingClientRect();
  popup.style.top = rect.top + window.scrollY + "px";
  popup.style.left = rect.left - 150 + "px";

  currentOptionsPopup = popup;

  // Close when clicking elsewhere
  setTimeout(() => {
    document.addEventListener('click', closeOptionsPopup, { once: true });
  }, 0);
}

function closeOptionsPopup() {
  if (currentOptionsPopup) {
    currentOptionsPopup.remove();
    currentOptionsPopup = null;
  }
}


// ================= VISUALIZER (NO AUDIOCONTEXT) =================

let visualizerBars = [];
let visualizerRunning = false;
let currentBarColor = "#ffffff";
let visualizerRAF = null;

// cache bars once
function initVisualizer() {
  if (visualizerBars.length) return;

  visualizerBars = Array.from(document.querySelectorAll(".visualizer .bar"));
}

// fake “energy” generator (smooth + musical)
function getEnergy(time, index) {
  const base =
    Math.sin(time * 2 + index) * 0.5 +
    Math.sin(time * 0.9 + index * 2) * 0.3 +
    Math.random() * 0.1;

  return Math.max(0, base);
}

function animateVisualizer() {
  if (!visualizerRunning) return;

  const time = audio.currentTime;

  visualizerBars.forEach((bar, i) => {
    const energy = getEnergy(time, i);
    const height = 5 + energy * 40;

    bar.style.height = `${height}%`;

    const boost = energy * 55;
    const dark  = shadeHex(currentBarColor, -30 + boost * 0.2);
    const mid   = shadeHex(currentBarColor,   0 + boost * 0.3);
    const light = shadeHex(currentBarColor,  40 + boost * 0.4);

    bar.style.background =
      `linear-gradient(to top, ${dark}, ${mid}, ${light})`;
  });

  visualizerRAF = requestAnimationFrame(animateVisualizer);
}

function startVisualizer() {

  initVisualizer();
  if (visualizerRunning) return;

  visualizerRunning = true;
  visualizer.classList.add("active");

  visualizerBars.forEach(bar => {
    bar.style.height = "5%";
  });

  animateVisualizer();
}

function stopVisualizer() {

  visualizerRunning = false;
  visualizer.classList.remove("active");

  if (visualizerRAF) {
    cancelAnimationFrame(visualizerRAF);
    visualizerRAF = null;
  }

  visualizerBars.forEach(bar => {
    bar.style.height = "5%";
    bar.style.background = "";
  });
}





audio.addEventListener('play', () => {
  miniPlayer.classList.add('visible');
  openPlaylistBtn.style.opacity = 1;
  bottomBar.style.opacity = 1;
});

miniPlay.addEventListener('click', e => {
  e.stopPropagation();
  audio.play();
});

miniPause.addEventListener('click', e => {
  e.stopPropagation();
  audio.pause();
});

audio.addEventListener('playing', () => {
  document.title = `${playlist[currentSong].title} • ${playlist[currentSong].artist}`;
});

audio.addEventListener('play', () => {
  miniPlayer.classList.add('visible');
  miniPlay.style.display = 'none';
  miniPause.style.display = 'block';
  openPlaylistBtn.style.opacity = 1;
  bottomBar.style.opacity = 1;
});

audio.addEventListener('pause', () => {
  miniPlay.style.display = 'block';
  miniPause.style.display = 'none';
  document.title = `Spotify - ${playlist[currentSong].title} • ${playlist[currentSong].artist}`;
});

queue.forEach((songIndex, i) => {
  const song = playlist[songIndex];

  const item = document.createElement('div');
  item.className = 'queue-item';

  if (i === queueIndex) {
    item.classList.add('active-queue-song');
  }

  item.innerHTML = `
    <img class="queue-cover">
    <div class="queue-text">
      <div>${song.title}</div>
      <div>${song.artist}</div>
    </div>
  `;

  setSongCover(item.querySelector('.queue-cover'), song);

  item.addEventListener('click', () => {
    queueIndex = i;
    changeSong(songIndex);
    renderQueueUI();
  });

  queueContent.appendChild(item); //not sure if this is even used at all
});




// --- state ---
let currentSong = 0;
let isPlaying = false;
let repeat = false;
let shuffle = false;
let playlistVisible = true;
let autoScrollEnabled = true;


// shuffle queue + position
let shuffleQueue = [];
let shuffleIndex = -1;
let libraryShuffleQueue = [];
let libraryShuffleIndex = -1;


// --- shuffle helpers ---
function createShuffleQueue(startIndex = currentSong) {
  shuffleQueue = Array.from({ length: playlist.length }, (_, i) => i);

  // Fisher–Yates shuffle
  for (let i = shuffleQueue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffleQueue[i], shuffleQueue[j]] = [shuffleQueue[j], shuffleQueue[i]];
  }

  // make sure currentSong is at the front, then start after it
  const pos = shuffleQueue.indexOf(startIndex);
  if (pos > -1) {
    [shuffleQueue[0], shuffleQueue[pos]] = [shuffleQueue[pos], shuffleQueue[0]];
  }
  shuffleIndex = 0;
}

function getNextShuffleSong() {
  if (shuffleIndex + 1 >= shuffleQueue.length) {
    createShuffleQueue(currentSong); // reshuffle when done
  }
  shuffleIndex++;
  return shuffleQueue[shuffleIndex];
}

function getPrevShuffleSong() {
  if (shuffleIndex > 0) {
    shuffleIndex--;
    return shuffleQueue[shuffleIndex];
  }
  return currentSong; // stay if no prev
}

function createLibraryShuffleQueue(startIndexInLibrary) {
  libraryShuffleQueue = [...currentLibraryQueue];

  // Fisher–Yates
  for (let i = libraryShuffleQueue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [libraryShuffleQueue[i], libraryShuffleQueue[j]] =
      [libraryShuffleQueue[j], libraryShuffleQueue[i]];
  }

  // Put current song first
  const currentSongIndex = currentLibraryQueue[startIndexInLibrary];
  const pos = libraryShuffleQueue.indexOf(currentSongIndex);

  if (pos > -1) {
    [libraryShuffleQueue[0], libraryShuffleQueue[pos]] =
      [libraryShuffleQueue[pos], libraryShuffleQueue[0]];
  }

  libraryShuffleIndex = 0;
}

function getNextLibraryShuffleSong() {
  if (libraryShuffleIndex + 1 >= libraryShuffleQueue.length) {
    createLibraryShuffleQueue(libraryQueueIndex);
  }
  libraryShuffleIndex++;
  return libraryShuffleQueue[libraryShuffleIndex];
}

function getPrevLibraryShuffleSong() {
  if (libraryShuffleIndex > 0) {
    libraryShuffleIndex--;
    return libraryShuffleQueue[libraryShuffleIndex];
  }
  return currentSong;
}

const libraryBigPlay = document.getElementById('libraryBigPlay');
const libraryBigShuffle = document.getElementById('libraryBigShuffle');
let bigShuffle = false;

libraryBigPlay.addEventListener('click', () => {
  if (bigShuffle) {
      if (!currentLibraryQueue.length) return;
  openPlaylistBtn.style.opacity = 1;
  bottomBar.style.opacity = 1;

  currentPlaylist = playbackSource;
  updatePlaylistLabel();

  usingLibraryQueue = true;
  shuffle = true;
  setToggleButtonState(shuffleBtn, true);

  // --- create a true random order of the library ---
  libraryShuffleQueue = [...currentLibraryQueue];

  for (let i = libraryShuffleQueue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [libraryShuffleQueue[i], libraryShuffleQueue[j]] =
      [libraryShuffleQueue[j], libraryShuffleQueue[i]];
  }

  // Start at the first random song
  libraryShuffleIndex = 0;

  const firstRandomSong = libraryShuffleQueue[0];

  // Sync libraryQueueIndex to the random song
  libraryQueueIndex = currentLibraryQueue.indexOf(firstRandomSong);

  changeSong(firstRandomSong);
  } else {
  if (!currentLibraryQueue.length) return;
  openPlaylistBtn.style.opacity = 1;
  bottomBar.style.opacity = 1;

  currentPlaylist = playbackSource;
  updatePlaylistLabel();

  usingLibraryQueue = true;
  shuffle = false;
  setToggleButtonState(shuffleBtn, false);

  libraryQueueIndex = 0;
  const firstSongIndex = currentLibraryQueue[0];

  changeSong(firstSongIndex);
  };
});


libraryBigShuffle.addEventListener('click', () => {
  if(!bigShuffle) {
    bigShuffle = true;
    libraryBigShuffle.style.color = "#49f566";
  } else {
    bigShuffle = false;
    libraryBigShuffle.style.color = "white";
  };
});








// --- load & play ---
function loadSong(index) {
  
  const song = playlist[index];

  loadLyricsPreview(song);

  audio.src = song.src;

  audio.load();

  
  title.textContent = song.title;
  artist.textContent = song.artist;
  openPlaylistBtn.style.opacity = 1;

  //load embedded artwork on demand
  setSongCover(cover, song);
  setSongCover(videoCover, song);
  setSongCover(miniCover, song);

  //update mini player
  miniTitle.textContent = song.title;
  miniArtist.textContent = song.artist;
  updateActiveSong();

  ensureMp3Art(song).then(imageUrl => {
    if (!imageUrl) return;

    return getSongColors(imageUrl).then(colors => {
      if(IS_DESKTOP){
        updatePlaylistGradient(colors.dark);
        currentBarColor = colors.light;
        lyricsSection.style.background = colors.vibrant;
        lyricsScreen.style.background = colors.vibrant
        openLyricsBtn.style.color = colors.vibrant;
      } else {
        updatePlaylistGradient(colors.dark);
        currentBarColor = colors.light;
        lyricsSection.style.background = colors.vibrant;
        lyricsScreen.style.background = colors.vibrant;
        openLyricsBtn.style.color = colors.vibrant;
      };
    });
  });

if ('mediaSession' in navigator) {
  updateMediaSessionMetadata(song);
  // Enable playback controls on lock screen
  navigator.mediaSession.setActionHandler('play', () => audio.play());
  navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  navigator.mediaSession.setActionHandler('previoustrack', () => prevBtn.click());
  navigator.mediaSession.setActionHandler('nexttrack', () => nextBtn.click());
}
}


function shadeHex(hex, amount) {
  hex = hex.replace("#", "");

  const hasAlpha = hex.length === 8;

  let r = parseInt(hex.slice(0, 2), 16);
  let g = parseInt(hex.slice(2, 4), 16);
  let b = parseInt(hex.slice(4, 6), 16);
  let a = hasAlpha ? parseInt(hex.slice(6, 8), 16) / 255 : 1;

  r = Math.min(255, Math.max(0, r + amount));
  g = Math.min(255, Math.max(0, g + amount));
  b = Math.min(255, Math.max(0, b + amount));

  return `rgba(${r}, ${g}, ${b}, ${a})`;
}


function changeSong(index, { animate = true, direction = "next", autoPlay = true } = {}) {
  // Rebuild queue from this song onward (INDEXES)
//queue = [];
//for (let i = index + 1; i < playlist.length; i++) {
  //queue.push(i);
//}
//queueIndex = -1;

currentPlaylist = playbackSource;
  updatePlaylistLabel();
if (usingLibraryQueue && currentLibraryQueue.length) {
    // keep currentPlaylist as-is (library name already set)
  } else {
    currentPlaylist = "All Songs";
    updatePlaylistLabel();
  }

// If we're in library mode but clicked a song not in the library queue, exit library mode
  if (usingLibraryQueue && currentLibraryQueue.length > 0) {
    if (!currentLibraryQueue.includes(index)) {
      usingLibraryQueue = false;
      libraryQueueIndex = 0;
    }
  }  


  currentSong = index;
  
  // --- keep library queue in sync with the real song ---
if (usingLibraryQueue && currentLibraryQueue.length) {
  const pos = currentLibraryQueue.indexOf(index);

  if (pos !== -1) {
    libraryQueueIndex = pos;
  } else {
    // user escaped library by picking a song not in it
    usingLibraryQueue = false;
  }
}


  const song = playlist[index];

  loadLyricsPreview(song);

  // IMMEDIATE UI UPDATE (NO DELAYS)
  title.textContent = song.title;
  artist.textContent = song.artist;
  miniTitle.textContent = song.title;
  miniArtist.textContent = song.artist;
  //updateTitleScroll();

  setSongCover(miniCover, song);
  setSongCover(videoCover, song);
  updateActiveSong();

  ensureMp3Art(song).then(imageUrl => {
    if (!imageUrl) return;

    return getSongColors(imageUrl).then(colors => {
      if(IS_DESKTOP){
        updatePlaylistGradient(colors.dark);
        currentBarColor = colors.light;
        lyricsSection.style.background = colors.vibrant;
        lyricsScreen.style.background = colors.vibrant
        openLyricsBtn.style.color = colors.vibrant;
      } else {
        updatePlaylistGradient(colors.dark);
        currentBarColor = colors.light;
        lyricsSection.style.background = colors.vibrant;
        lyricsScreen.style.background = colors.vibrant
        openLyricsBtn.style.color = colors.vibrant;
      };
    });
  });

// === AUDIO SETUP ===
audio.src = song.src;
audio.load();
  
const bgVideo = document.getElementById('bg-video');
const videoOverlay = document.getElementById('video-overlay');
const bgOverlay = document.getElementById('background-overlay');
const nowPlayingCover = document.getElementById('cover');

updateCoverSize();

if (song.video && !IS_DESKTOP) {
  // show video
  bgVideo.src = song.video;
  bgVideo.muted = true;   // allow autoplay
  bgVideo.loop = true;    // optional
  bgVideo.style.display = 'block';
  videoOverlay.style.background = 'linear-gradient(to bottom, #00000026, #000000a5 80%, #121212)'; 
  bgOverlay.style.background = 'linear-gradient(to bottom, #121212, #121212 20%)';

  bgVideo.onloadedmetadata = () => {
    const videoWidth = bgVideo.videoWidth;
    const videoHeight = bgVideo.videoHeight;

    if (videoWidth && videoHeight) {
        const ratio = videoWidth / videoHeight;

        if (videoWidth < window.innerWidth) {
            bgVideo.style.width = window.innerWidth + 'px';
            bgVideo.style.height = (window.innerWidth / ratio) + 'px';
        } else {
            bgVideo.style.width = "100%";
            bgVideo.style.height = "100%";
        }
    }
};

  bgVideo.load();
  bgVideo.play().catch(() => {});

  visualizer.style.opacity = visualizerVisible ? '0' : '0';

  requestAnimationFrame(() => bgVideo.classList.add('show'));

  seekBar.style.opacity = 1;

  // fade out cover
  //nowPlayingCover.style.transition = 'opacity 0.5s ease';
  nowPlayingCover.style.opacity = '0';

  videoCover.style.opacity = '1';
  titleWrapper.classList.add('move-left');
  artist.classList.add('move-left');
  updateTitleScrollVideo();

  // stop visualizer
  visualizer.classList.remove('active');
  stopVisualizer();
} else {
  updateTitleScroll();
  videoCover.style.opacity = '0';
  titleWrapper.classList.remove('move-left');
  artist.classList.remove('move-left');
  // hide video
  bgVideo.classList.remove('show');
  setTimeout(() => bgVideo.style.display = 'none', 500);
  videoOverlay.style.background = 'linear-gradient(to bottom,#0000003a 1%, #0000006a 78%, #000000ba)';
  bgOverlay.style.background = 'linear-gradient(to bottom, #000000ba, #121212 32%)';

  seekBar.style.opacity = 1;

  visualizer.style.opacity = visualizerVisible ? '0.15' : '0';

  // fade cover back in
  setTimeout(() => nowPlayingCover.style.opacity = '1', 600);

  // animate cover if needed
  if (animate) {
    ensureMp3Art(song).then(imageUrl => {
      if (!imageUrl) return;
      animateCoverChange(imageUrl, direction);
    });
  } else {
    setSongCover(cover, song);
  }

  // start visualizer
  startVisualizer();
}


  // Set up audio to play when ready (only if autoPlay is true)
    if (autoPlay) {
    audio.play().catch(() => {});
  }

  if (animate) {
    ensureMp3Art(song).then(imageUrl => {
      if (!imageUrl) return;
      animateCoverChange(imageUrl, direction);
    });
  } else {
    setSongCover(cover, song);
  }

  if ('mediaSession' in navigator) {
    updateMediaSessionMetadata(song);
    // Enable playback controls on lock screen
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => prevBtn.click());
    navigator.mediaSession.setActionHandler('nexttrack', () => nextBtn.click());
  }

  updateActiveSong();
}

function playSong(index) {
  currentSong = index;
  loadSong(index);
  
  const playPromise = audio.play();
}

function togglePlay() {
  if (isPlaying) {
    audio.pause();
  } else {
    audio.play();
  }
}

// --- build playlist UI/searchbar ---
function buildPlaylistUI(filterText = "") {
  playlistEl.innerHTML = "";
  const lowerFilter = filterText.toLowerCase();

  playlist.forEach((song, index) => {
    if (song.title.toLowerCase().includes(lowerFilter) || 
        song.artist.toLowerCase().includes(lowerFilter)) 
      {
      const li = document.createElement('li');
       li.classList.add('playlist-item');

      li.innerHTML = `
      <img class="playlist-cover" loading="lazy">
  
      <div class="playlist-text">
      <div class="playlist-title">${song.title}</div> 
      <div class="playlist-artist">${song.artist}</div>
      </div>

      <button class="options-btn">
      <svg viewBox="0 0 16 16" fill="#ffffff">
      <path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
      </svg>
      </button>
      `;

      const songCoverImg = li.querySelector('.playlist-cover');
      setSongCover(songCoverImg, song);

      const optionsBtn = li.querySelector('.options-btn');

      optionsBtn.addEventListener('click', (e) => {  
        e.stopPropagation();          // PREVENT song from playing
        openSongOptionsPopup(optionsBtn, index);
      });



      li.addEventListener('click', () => {
        openPlaylistBtn.style.opacity = 1;
        bottomBar.style.opacity = 1;
  usingLibraryQueue = false;

  playbackSource = "All Songs";

  changeSong(index);
  if (shuffle) createShuffleQueue(index);
});

      playlistEl.appendChild(li);
    }
  });

  updateActiveSong();
}

// build on load

// hook up search
searchBar.addEventListener('input', () => {
  buildPlaylistUI(searchBar.value);
});

timerBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  timerScreen.classList.add('open');
});

function hardPauseMusic() {
  audio.pause();           // stop playback
  isPlaying = false;      // sync your state
}

// ================= SLEEP TIMER (COMPLETELY ISOLATED) =================

let sleepTimerId = null;
let sleepTimerEnd = null;

function startSleepTimer(minutes) {
  const ms = minutes * 60 * 1000;

  sleepTimerEnd = Date.now() + ms;

  sleepTimerId = setTimeout(() => {
    hardPauseMusic();            // ONLY thing it does
    timerBtn.classList.remove('active');

    sleepTimerId = null;
    sleepTimerEnd = null;
  }, ms);

  timerBtn.classList.add('active');
}

function cancelSleepTimer() {
  if (!sleepTimerId) return;

  clearTimeout(sleepTimerId);
  sleepTimerId = null;
  sleepTimerEnd = null;

  timerBtn.classList.remove('active');
}

startTimerBtn.addEventListener('click', () => {
  const minutes = parseInt(timerMinutesInput.value, 10);
  if (isNaN(minutes) || minutes < 1) return;

  cancelSleepTimer();      // clear any old one
  startSleepTimer(minutes);

  timerScreen.classList.remove('open');
});

cancelTimerBtn.addEventListener('click', () => {
  cancelSleepTimer();
  timerScreen.classList.remove('open');
});



document.addEventListener('click', (e) => {
  if (!timerScreen.contains(e.target) && !timerBtn.contains(e.target)) {
    timerScreen.classList.remove('open');
  }
});


// --- update active playlist row ---
function updateActiveSong() {

  // -------- MAIN PLAYLIST --------
  const mainItems = document.querySelectorAll('#playlist li');
  mainItems.forEach((item, i) => {
    item.classList.toggle('active', i === currentSong);

    if (i === currentSong && autoScrollEnabled) {
      const offset = 320;
      playlistEl.scrollTo({
        top: item.offsetTop - offset,
        behavior: 'smooth'
      });
    }
  });


  // -------- LIBRARY PLAYLIST --------
  const libraryItems = document.querySelectorAll('#libraryPlaylist li');

  libraryItems.forEach((item, i) => {
    const songIndex = currentLibraryQueue[i];

    item.classList.toggle('active', songIndex === currentSong);

    if (songIndex === currentSong && autoScrollEnabled) {
      const offset = 420;
      libraryPlaylistEl.scrollTo({
        top: item.offsetTop - offset,
        behavior: 'smooth'
      });
    }
  });

}


// --- time formatting ---
function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${secs}`;
}

// --- audio events ---
togglePlaylistBtn.addEventListener('click', () => {
  playlistVisible = !playlistVisible;
  autoScrollEnabled = playlistVisible;

  playlistWrapper.classList.toggle('playlist-hidden', !playlistVisible);
  togglePlaylistBtn.classList.toggle('mode-active', !playlistVisible);
});


audio.addEventListener('timeupdate', () => {
  if (!audio.duration) return;
  
  const progress = (audio.currentTime / audio.duration) * 100 || 0;

  seekBar.value = progress;
  bottomBar.value = progress;

  seekBar.style.background = `linear-gradient(
    to right,
    white 0%,
    white ${progress}%,
    #8181818d ${progress}%,
    #8181818d 100%
  )`;

  bottomBar.style.background = `linear-gradient(to right,
    white 0%,
    white ${progress}%,
    #87878794 ${progress}%,
    #87878794 100%
  )`;

  seekBar.value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  bottomBar.value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  
  currentTimeEl.textContent = formatTime(audio.currentTime);
  durationEl.textContent = `- ${formatTime(audio.duration || 0)}`;
});

seekBar.addEventListener("input", () => {
  const seekTo = (seekBar.value / 100) * audio.duration;
  audio.currentTime = seekTo;
});

bottomBar.addEventListener("input", () => {
  const seekTo = (bottomBar.value / 100) * audio.duration;
  audio.currentTime = seekTo;
});

audio.addEventListener("play", () => {
  isPlaying = true;
  setPlayIcon(true);
  startVisualizer();
  video.play();
  miniPlayer.classList.add('visible');
});


seekBar.addEventListener("input", () => {
  if (audio.duration) {
    audio.currentTime = (seekBar.value / 100) * audio.duration;
  }
});

bottomBar.addEventListener("input", () => {
  if (audio.duration) {
    audio.currentTime = (seekBar.value / 100) * audio.duration; //SHOULD I MATCH TO SEEKBAR VALUE OR BOTTOMBAR VALUE
  }
})


audio.addEventListener("pause", () => {
  isPlaying = false;
  setPlayIcon(false);
  stopVisualizer();
  //video.pause(); so turns out spotify never pauses canvas video, so yeah :I
});


audio.addEventListener("ended", () => {
  stopVisualizer();

  if (repeat) {
    audio.currentTime = 0;
    audio.play();
    return;
  }

  // Simulate next button click to use the same logic
  nextBtn.click();
});
/*  stopVisualizer();

  if (repeat) {
    audio.currentTime = 0;
    audio.play();
    return;
  }

  const next = shuffle
    ? getNextShuffleSong()
    : (currentSong + 1) % playlist.length;

  changeSong(next);
});*/

// --- controls ---
playBtn.addEventListener('click', togglePlay);

nextBtn.addEventListener('click', () => {
  // 1) Queue always has highest priority
  if (queueIndex + 1 < queue.length) {
    queueIndex++;
    changeSong(queue[queueIndex]);
    return;
  }

  queue = [];
  queueIndex = -1;

  // 2) Library playlist has second priority
if (usingLibraryQueue && currentLibraryQueue.length > 0) {

  // LIBRARY SHUFFLE TAKES PRIORITY
  if (shuffle) {
    const nextIndex = getNextLibraryShuffleSong();
    changeSong(nextIndex);
    return;
  }

  // Normal library order
  libraryQueueIndex++;

  if (libraryQueueIndex >= currentLibraryQueue.length) {
    if (repeat) {
      libraryQueueIndex = 0;
    } else {
      usingLibraryQueue = false;
      const nextIndex = shuffle
        ? getNextShuffleSong()
        : (currentSong + 1) % playlist.length;
      changeSong(nextIndex);
      return;
    }
  }

  const nextIndex = currentLibraryQueue[libraryQueueIndex];
  changeSong(nextIndex);
  return;
}


  // 3) Normal behavior (all songs)
  const nextIndex = shuffle
    ? getNextShuffleSong()
    : (currentSong + 1) % playlist.length;

  changeSong(nextIndex);
});


prevBtn.addEventListener('click', () => {
  // 1) Check if we're in library queue mode
  // 1) Library queue
if (usingLibraryQueue && currentLibraryQueue.length > 0) {

  if (shuffle) {
    const prevIndex = getPrevLibraryShuffleSong();
    changeSong(prevIndex, { direction: "prev" });
    return;
  }

  if (libraryQueueIndex > 0) {
    libraryQueueIndex--;
    const prevIndex = currentLibraryQueue[libraryQueueIndex];
    changeSong(prevIndex, { direction: "prev" });
    return;
  } else if (repeat) {
    libraryQueueIndex = currentLibraryQueue.length - 1;
    const prevIndex = currentLibraryQueue[libraryQueueIndex];
    changeSong(prevIndex, { direction: "prev" });
    return;
  } else {
    usingLibraryQueue = false;
  }
}

  
  // 2) Normal behavior (all songs)
  let prevIndex;
  if (shuffle) {
    prevIndex = getPrevShuffleSong();
  } else {
    prevIndex = (currentSong - 1 + playlist.length) % playlist.length;
  }
  changeSong(prevIndex, { animate: true, direction: "prev" });
});

function addToQueue(songIndex) {
  queue.push(songIndex);
  renderQueueUI();
  if (!queue.includes(songIndex)) {
    queue.push(songIndex);
    renderQueueUI();
  }
}



// --- repeat & shuffle toggles ---
function setToggleButtonState(button, enabled) {
  if (enabled) {
    button.classList.add('mode-active');
    button.setAttribute('aria-pressed', 'true');
  } else {
    button.classList.remove('mode-active');
    button.setAttribute('aria-pressed', 'false');
  }
}

shuffleBtn.addEventListener('click', () => {
  shuffle = !shuffle;
  if (shuffle) {
    createShuffleQueue(currentSong);
  }
  setToggleButtonState(shuffleBtn, shuffle);
});

repeatBtn.addEventListener('click', () => {
  repeat = !repeat;
  setToggleButtonState(repeatBtn, repeat);
});

// --- play/pause icon ---
function setPlayIcon(isNowPlaying) {
  playBtn.innerHTML = isNowPlaying
    ? `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22ZM8.07612 8.61732C8 8.80109 8 9.03406 8 9.5V14.5C8 14.9659 8 15.1989 8.07612 15.3827C8.17761 15.6277 8.37229 15.8224 8.61732 15.9239C8.80109 16 9.03406 16 9.5 16C9.96594 16 10.1989 16 10.3827 15.9239C10.6277 15.8224 10.8224 15.6277 10.9239 15.3827C11 15.1989 11 14.9659 11 14.5V9.5C11 9.03406 11 8.80109 10.9239 8.61732C10.8224 8.37229 10.6277 8.17761 10.3827 8.07612C10.1989 8 9.96594 8 9.5 8C9.03406 8 8.80109 8 8.61732 8.07612C8.37229 8.17761 8.17761 8.37229 8.07612 8.61732ZM13.0761 8.61732C13 8.80109 13 9.03406 13 9.5V14.5C13 14.9659 13 15.1989 13.0761 15.3827C13.1776 15.6277 13.3723 15.8224 13.6173 15.9239C13.8011 16 14.0341 16 14.5 16C14.9659 16 15.1989 16 15.3827 15.9239C15.6277 15.8224 15.8224 15.6277 15.9239 15.3827C16 15.1989 16 14.9659 16 14.5V9.5C16 9.03406 16 8.80109 15.9239 8.61732C15.8224 8.37229 15.6277 8.17761 15.3827 8.07612C15.1989 8 14.9659 8 14.5 8C14.0341 8 13.8011 8 13.6173 8.07612C13.3723 8.17761 13.1776 8.37229 13.0761 8.61732Z" fill="#ffffff"></path> </g></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22ZM10.6935 15.8458L15.4137 13.059C16.1954 12.5974 16.1954 11.4026 15.4137 10.941L10.6935 8.15419C9.93371 7.70561 9 8.28947 9 9.21316V14.7868C9 15.7105 9.93371 16.2944 10.6935 15.8458Z" fill="#ffffff"></path> </g></svg>`;

      // Update mini-player icons
  if (isNowPlaying) {
    miniPlay.style.display = 'none';
    miniPause.style.display = 'block';
  } else {
    miniPlay.style.display = 'block';
    miniPause.style.display = 'none';
  }
}

openPlaylistBtn.addEventListener("click", () => {
  // force browser to register closed state before opening
  if (!playlistSheet.classList.contains("open")) {
    playlistSheet.getBoundingClientRect();
  }

  playlistSheet.classList.toggle("open");
});

/* close playlist when menu button is pressed */
togglePlaylistBtn.addEventListener("click", () => {
  playlistSheet.classList.remove("open");
});

// CHANGE SONG COVER ANIMATION THINGYMABOB
function animateCoverChange(newCoverSrc, direction = "next", callback) {
  const cover = document.getElementById("cover");
  const slideOutClass = direction === "next" ? "slide-out-left" : "slide-out-right";
  const slideInClass = direction === "next" ? "slide-in-right" : "slide-in-left";

  // 1. Slide OLD cover out
  cover.classList.add(slideOutClass);

  setTimeout(() => {
    // 2. Freeze transitions and move off-screen opposite side
    cover.classList.add("no-transition");
    cover.classList.remove(slideOutClass);

    // 3. Change the image while off-screen
    cover.src = newCoverSrc;
    videoCover.src = newCoverSrc;

    // 4. Position new image off-screen on the opposite side
    cover.classList.add(slideInClass);

    // Force browser to commit layout
    cover.getBoundingClientRect();

    // 5. Re-enable transition and slide in
    requestAnimationFrame(() => {
      cover.classList.remove("no-transition");
      cover.classList.remove(slideInClass);

      // 6. Call callback after slide-in finishes
      if (callback) callback();
    });

  }, 550); // match CSS slide-out duration
}

let visualizerVisible = true;

visualizer.addEventListener('click', () => {
  visualizerVisible = !visualizerVisible;

  if (visualizerVisible) {
    visualizer.classList.remove('hidden');
  } else {
    visualizer.classList.add('hidden');
  }
});


//HORIZONTAL SWIPING BUT KINDA ACTS WEIRD SO WE'LL IGNORE THIS FOR NOW
/*const viewport = document.querySelector('.screen-viewport');
const track = document.querySelector('.screen-track');

let currentIndex = 1; // start on All Songs Screen
let startX = 0;
let currentX = 0;
let isDragging = false;
let isHorizontalSwipe = false;

const totalScreens = document.querySelectorAll('.screen').length;

function setTranslate(x, animate = false) {
  track.style.transition = animate ? 'transform 0.45s cubic-bezier(.25,.8,.25,1)' : 'none';
  track.style.transform = `translateX(${x}px)`;
}

function goToScreen(index) {
  currentIndex = Math.max(0, Math.min(index, totalScreens - 1));
  const offset = -currentIndex * window.innerWidth;
  setTranslate(offset, true);

  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  if (currentIndex === 0) navPlaylists.classList.add('active');
  if (currentIndex === 1) navAll.classList.add('active');
}

/* ---------- TOUCH EVENTS ---------- */

/*viewport.addEventListener('touchstart', (e) => {
  startX = e.touches[0].clientX;
  currentX = startX;
  isDragging = true;
  isHorizontalSwipe = false;
  track.style.transition = 'none';
}, { passive: true });

viewport.addEventListener('touchmove', (e) => {
  if (!isDragging) return;

  const touchX = e.touches[0].clientX;
  const deltaX = touchX - startX;
  const deltaY = e.touches[0].clientY - (e.touches[0].clientY);

  // Detect horizontal intent
  if (!isHorizontalSwipe) {
    if (Math.abs(deltaX) > 10) {
      isHorizontalSwipe = true;
    } else {
      return;
    }
  }

  const baseOffset = -currentIndex * window.innerWidth;
  setTranslate(baseOffset + deltaX);
}, { passive: true });

viewport.addEventListener('touchend', (e) => {
  if (!isDragging) return;

  const deltaX = e.changedTouches[0].clientX - startX;
  const threshold = window.innerWidth * 0.2;

  if (deltaX > threshold) {
    goToScreen(currentIndex - 1);
  } else if (deltaX < -threshold) {
    goToScreen(currentIndex + 1);
  } else {
    goToScreen(currentIndex);
  }

  isDragging = false;
});*/



// --- init ---
async function init() {
  buildPlaylistUI(); 
  document.title = "Spotify - Web Player: Music for everyone (please don't sue me)"
  favicon.href = "images/spotify-logo-png-7057.png"; //i know, i can just set it in html, but this is more fun :)
  queueIndex = -1;
  currentSong = -1;
  loadSong(currentSong); // Just load, don't play
  updateActiveSong();
  setPlayIcon(false); // Show play icon (paused state)
  playbackSource = "All Songs";
  currentPlaylist = "All Songs";
  updatePlaylistLabel();
  window.addEventListener('resize', updateTitleScroll); 
};

init().catch(error => {
  console.error("Music player initialization failed:", error);
});
