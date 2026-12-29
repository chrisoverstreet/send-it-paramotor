// Loads the game's rules (no drawing) into Node, in the order index.html lists them. Usage: require('./load.js')(gameFolder)
const fs = require('fs'), path = require('path'), vm = require('vm');
globalThis.document ??= undefined;
module.exports = (dir = path.join(__dirname, '../game')) => {
  const skip = /three|^notes|^ghosts|^polish|^clip|^share|^preview|^account|tumble\.js|keyboard|tiltonly|wording|sound\.js|look\.js|pilot\.js|wing\.js|world\.js|lean\.js|controls\.js|screens\.js|game\.js/;
  for (const [, f] of fs.readFileSync(dir + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"/g)) if (!skip.test(f) || /^(gear|levels|obstacles)\//.test(f)) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
};
