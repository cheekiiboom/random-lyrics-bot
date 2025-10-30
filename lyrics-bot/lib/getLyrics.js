const extractLyrics = require('./utils/extractLyrics');

/**
 * @param {string} url - Genius URL
 */
module.exports = async function (url) {
	try {
		if (url && typeof url === 'string') {
			let lyrics = await extractLyrics(url);
			return lyrics;
		} else {
			throw 'Invalid argument';
		}
	} catch (e) {
		throw e;
	}
};
