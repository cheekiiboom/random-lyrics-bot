const axios = require('axios');
const { checkOptions, getTitle } = require('./utils');

const searchUrl = 'https://api.genius.com/search?q=';
const altSearchUrl = 'https://api.spotify.com/v1/search?q=';
// remaster%2520track%3ADoxy%2520artist%3AMiles%2520Davis&type=album&limit=1&offset=0' // replace track and artist with the song and artist you want to search for
// tracks.items[0].album.images[0].url // album art

/**
 * @param {{apiKey: string, title: string, artist: string, authHeader: boolean}} options
 */
module.exports = async function (options) {
	try {
		// try the alt search first
		let { apiKey, title, artist, authHeader = false } = options;
		const reqUrl = `${altSearchUrl}${encodeURIComponent(
			`${title} artist:${artist}`
		)}&type=track&limit=1&offset=0`;
		const headers = {
			Authorization: 'Bearer ' + apiKey
		};
		let { data } = await axios.get(
			authHeader ? reqUrl : `${reqUrl}&access_token=${apiKey}`,
			authHeader && { headers }
		);
		if (data.tracks.items.length === 0) return null;
		const results = data.tracks.items.map((val) => {
			const { name, album, id, preview_url, external_urls } = val;
			return {
				id,
				title: name,
				albumArt: album.images[0].url,
				preview: preview_url,
				url: external_urls.spotify
			};
		}
		);
		// return first song
		return results[0];
	} catch (e) {
		console.log(e);
	}
};
