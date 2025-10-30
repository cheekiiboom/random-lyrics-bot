
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const searchSongPlus = require('./lib/searchSongPlus');
const searchSong = require('./lib/searchSong');
const getLyrics = require('./lib/getLyrics');
const { default: axios } = require('axios');

const app2 = express();

app2.use(bodyParser.urlencoded({ extended: true }));
app2.use(bodyParser.json());
app2.use(cors());

app2.get('/', (req, res) => {
    res.json({ "message": "Welcome to Cheekii's Random Lyric Generator" });
});

// migrate to new api
app2.get('/generate2/:artistName', (req, res) => {
    let showSong = req.query.show_song;
    if (showSong !== '0' && showSong !== '1' && showSong !== 'false' && showSong !== 'true') {
        showSong = 0; // set default value
    }
    if (req.params.artistName.includes('null')) {
        res.status(400).send('Artist parameter is empty');
        return;
    }
    getSongByArtistName2(req.params.artistName)
        .then(song => {
            getLyricsByGeniusUrl(song.url)
                .then(lyrics => {
                    const shortLyrics = shortenLyrics2(lyrics);
                    // send html
                    res.send(`
                    <style>
                        body {
                            background-color: #000;
                            color: #fff;
                            font-family: sans-serif;
                            text-align: center;
                        }
                        h1 {
                            font-size: 2rem;
                            margin-bottom: 0;
                        }
                        h2 {
                            font-size: 1.5rem;
                            margin-top: 0;
                        }
                        p {
                            font-size: 3rem;
                            font-weight: 600;
                            margin-left: 1rem;
                            background-color: rgba(0, 0, 0, 0.6);
                            color: #fff;
                            border-radius: 5px;
                            text-shadow: 2px 2px 2px #000;
                        }
                        .container {
                            margin: 0 auto;
                            max-width: 800px;
                            padding: 1rem;
                            text-align: left;
                            background-size: 800px 800px;
                            background-repeat: no-repeat;
                            background-position: center;
                            position: relative;
                            width: 800px;
                            height: 800px;
                        }
                        .misc {
                            margin: 0 auto;
                            max-width: 800px;
                            padding: 1rem;
                        }
                        .image-layer {
                            position: absolute;
                            width: 800px;
                            height: 800px;
                            background-size: 800px 800px;
                            background-repeat: no-repeat;
                            background-position: center;
                            z-index: 0;
                        }
                        .text-layer {
                            position: absolute;
                            width: 800px;
                            height: 800px;
                            overflow: hidden;
                            z-index: 1;
                        }
                        
                        ${showSong === 'true' || showSong === '1' ? `
                        .text-layer h1 {
                            position: absolute;
                            bottom: 0;
                            left: 0;
                            margin: 0;
                            padding: 0;
                            font-size: 2rem;
                            font-weight: 600;
                            background-color: rgba(0, 0, 0, 0.6);
                            color: #fff;
                            border-radius: 5px;
                            text-shadow: 2px 2px 2px #000;
                            padding: 0.5rem;
                        }
                        ` : ''}

                    </style>
                        
                    <div class="misc">
                    </div>
                    
                    <div class="container">
                    <div class="image-layer"></div>
                    <div class="text-layer"></div>
                    </div>
                        
                    <script>
                        const container = document.querySelector('.container');
                        const textLayer = document.querySelector('.text-layer');
                        const imageLayer = document.querySelector('.image-layer');
                        const misc = document.querySelector('.misc');
                        // split the lyrics by ~
                        const lyrics = \`${shortLyrics}\`.split('~');
                        // create a p element for each line
                        lyrics.forEach(line => {
                            const p = document.createElement('p');
                            p.textContent = line;
                            textLayer.appendChild(p);
                        });
                        const h1 = document.createElement('h1');
                        h1.textContent = \`${showSong === 'true' || showSong === '1' ? song.title : ''}\`;
                        textLayer.appendChild(h1);
                        // add the song.albumArt as the background image to the container
                        imageLayer.style.backgroundImage = \`url(${song.albumArt})\`;
                        // Create an audio element
                        const audio = document.createElement('audio');
                        audio.setAttribute('controls', '');
                        audio.setAttribute('autoplay', '');
                        audio.setAttribute('loop', '');
                        audio.setAttribute('src', '${song.preview}');
                        console.log('${song.preview}');

                        // Trigger playback
                        audio.play();
                        </script>
                        `);
                })
                .catch(error => {
                    console.log(error);
                    res.status(404).send('Not found');
                });
        })
        .catch(error => {
            console.log(error);
            res.status(404).send('Not found');
        });
});
// // add the song name

async function getSpotifyToken() {
    try {
        const headers = {
            'Content-Type': 'application/x-www-form-urlencoded',
        };

        const data = new URLSearchParams();
        data.append('grant_type', 'client_credentials');
        data.append('client_id', process.env.SPOTIFY_CLIENT_ID);
        data.append('client_secret', process.env.SPOTIFY_CLIENT_SECRET);

        const response = await axios.post('https://accounts.spotify.com/api/token', data.toString(), { headers: headers });
        return response.data.access_token;
    } catch (error) {
        console.log(error);
    }
}

async function getSongByArtistName2(artistName) {
    try {
        // Search for songs by artist using Genius API
        const geniusOptions = {
            apiKey: process.env.GENIUS_CLIENT_ACCESS_TOKEN,
            artist: artistName,
            authHeader: true
        };
        
        const geniusSong = await searchSong(geniusOptions);
        
        if (!geniusSong) {
            throw new Error('No songs found on Genius');
        }

        // Extract artist and title from the Genius result
        // full_title format is typically "Artist - Song Title"
        const titleParts = geniusSong.title.split(' by ');
        let trackName = geniusSong.title;
        let artistName2 = artistName;
        
        if (titleParts.length >= 2) {
            trackName = titleParts[0];
            artistName2 = titleParts[1];
        }

        // Get Spotify data for album art and preview
        const token = await getSpotifyToken();
        const spotifyOptions = {
            apiKey: token,
            title: trackName,
            artist: artistName2,
            authHeader: true
        };
        
        const spotifySong = await searchSongPlus(spotifyOptions);
        
        // Use Genius album art as fallback, or default image
        const albumArt = spotifySong?.albumArt || geniusSong.albumArt || 'https://imageio.forbes.com/specials-images/imageserve/5ed6636cdd5d320006caf841/0x0.jpg?format=jpg&width=800';
        const preview = spotifySong?.preview || '';

        // Return in a format compatible with the rest of the code
        return {
            id: geniusSong.id,
            title: trackName,
            artist: artistName2,
            url: geniusSong.url,
            albumArt: albumArt,
            preview: preview
        };

    } catch (e) {
        throw e;
    }
}

async function getLyricsByGeniusUrl(url) {
    try {
        // Use the Genius lyrics extractor
        const lyrics = await getLyrics(url);
        
        if (!lyrics) {
            throw new Error('No lyrics found');
        }
        
        return lyrics;
    } catch (e) {
        throw e;
    }
}

function shortenLyrics2(lyrics) {
    // choose from the first 8 lines
    const lines = lyrics.split('\n');
    // if no lines found, return no lyrics found
    if (lines.length < 8) {
        return 'No lyrics found';
    }
    const randomLine = lines[Math.floor(Math.random() * 8)];
    // then get the next 2 lines after the random line
    const randomLineIndex = lines.indexOf(randomLine);
    const nextLine = lines[randomLineIndex + 1];
    const nextNextLine = lines[randomLineIndex + 2];
    // return the 3 lines
    return `${randomLine}~${nextLine}~${nextNextLine}`;
}

module.exports = app2;