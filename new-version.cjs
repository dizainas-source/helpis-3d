// Run before editing the model, e.g. node new-version.cjs "Žalias ekranas"
const fs = require('node:fs');
const path = require('node:path');
process.chdir(__dirname);

const name = process.argv.slice(2).join(' ').trim();
if (!name) throw Error('Nurodyk naujos versijos pavadinimą.');
const html = fs.readFileSync('Helpis.html', 'utf8');
const entries = [...html.matchAll(/<script src="versions\/(v\d+)\.js"><\/script>/g)];
const previous = entries.at(-1)?.[1];
const marker = '<!-- versions:end -->';
if (!previous || !html.includes(marker)) throw Error('Nerastas versijų sąrašas.');
const id = 'v' + (Number(previous.slice(1)) + 1);
// Demo views reuse an earlier model. Clone the latest standalone model.
const model = entries.reverse().map(match => match[1])
  .find(key => fs.existsSync(path.join('versions', key + '.mp4')));
if (!model) throw Error('Nerastas ankstesnis 3D modelis.');
const base = path.join('versions', model);
const next = path.join('versions', id);
const source = fs.readFileSync(base + '.js', 'utf8');
const newSource = source
  .replace("id:'" + model + "'", "id:'" + id + "'")
  .replace(/^ name:.*,$/m, () => ' name:' + JSON.stringify(name) + ',')
  .replace("video:'versions/" + model + ".mp4'", "video:'versions/" + id + ".mp4'");
if (!newSource.includes("id:'" + id + "'") || !newSource.includes("video:'versions/" + id + ".mp4'"))
  throw Error('Patikrink ankstesnės versijos formatą.');
if (fs.existsSync(next + '.js') || fs.existsSync(next + '.mp4'))
  throw Error('Versija jau egzistuoja. Failai nepakeisti.');
fs.copyFileSync(base + '.mp4', next + '.mp4', fs.constants.COPYFILE_EXCL);
fs.writeFileSync(next + '.js', newSource, { flag: 'wx' });
fs.writeFileSync('Helpis.html', html.replace(marker, '<script src="versions/' + id + '.js"></script>\n' + marker));
console.log('Sukurta Helpis.html#' + id + '. Redaguok ' + next + '.js ir atnaujink ' + next + '.mp4.');
