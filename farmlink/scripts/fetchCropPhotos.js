// Downloads a free-to-use photo of each crop from Wikimedia Commons
// into public/crops/<crop>.jpg and writes public/crops/CREDITS.txt.
//
// Run from the farmlink (website) folder:
//   node scripts/fetchCropPhotos.js                 all crops (skips crops that already have a photo)
//   node scripts/fetchCropPhotos.js --force         replace existing photos too
//   node scripts/fetchCropPhotos.js tomato "red tomatoes on the vine"
//                                                   one crop, with your own search words
//
// Needs Node 18 or newer and an internet connection.
const fs = require('fs');
const path = require('path');

const API = process.env.COMMONS_API || 'https://commons.wikimedia.org/w/api.php';
const OUT = path.join(__dirname, '..', 'public', 'crops');
const UA = { 'User-Agent': 'FarmLinkStudentProject/1.0 (college minor project; Node fetch)' };

const crops = {
  wheat: ['wheat field ripe golden', 'wheat ears close up', 'wheat harvest field'],
  rice: ['rice paddy field green', 'rice plants paddy', 'rice grains harvest'],
  soybean: ['soybean field', 'soybean plants pods', 'soybeans harvest'],
  chickpea: ['chickpeas', 'chickpea plant pods', 'garbanzo beans'],
  tomato: ['tomatoes red fresh', 'tomatoes on the vine', 'tomato plant ripe'],
  onion: ['red onions', 'onions bulbs harvest', 'onion field'],
};

const args = process.argv.slice(2);
const force = args.includes('--force');
const rest = args.filter((a) => a !== '--force');
const only = rest[0];
const custom = rest[1];

const goodLicense = (name = '') =>
  /^(CC0|CC BY|CC BY-SA|Public domain|PD)/i.test(name) && !/\b(NC|ND)\b/i.test(name);
const clean = (html = '') => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

async function search(query) {
  const url =
    `${API}?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrnamespace=6&gsrlimit=40&prop=imageinfo&iiprop=url|size|mime|extmetadata` +
    `&iiurlwidth=1000&format=json`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error('Search failed with status ' + res.status);
  const data = await res.json();
  const pages = Object.values((data.query && data.query.pages) || {});
  pages.sort((a, b) => (a.index || 0) - (b.index || 0));

  return pages
    .map((p) => ({ title: p.title, info: p.imageinfo && p.imageinfo[0] }))
    .filter(({ info }) => info && info.mime === 'image/jpeg' && info.width >= 1400)
    .filter(({ info }) => {
      const ratio = info.width / info.height;
      return ratio >= 1.25 && ratio <= 2.0; // landscape photos only
    })
    .filter(({ info }) => goodLicense(info.extmetadata && info.extmetadata.LicenseShortName && info.extmetadata.LicenseShortName.value));
}

async function getPhoto(slug, queries) {
  for (const q of queries) {
    const found = await search(q);
    if (found.length) return found[0];
  }
  return null;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const slugs = only ? [only] : Object.keys(crops);
  if (only && !crops[only]) {
    console.log('Unknown crop. Use one of: ' + Object.keys(crops).join(', '));
    process.exit(1);
  }

  const creditsFile = path.join(OUT, 'CREDITS.txt');
  const credits = {};
  if (fs.existsSync(creditsFile)) {
    fs.readFileSync(creditsFile, 'utf8').split('\n').forEach((line) => {
      const m = line.match(/^(\w+):/);
      if (m) credits[m[1]] = line;
    });
  }

  let done = 0;
  for (const slug of slugs) {
    const target = path.join(OUT, slug + '.jpg');
    if (fs.existsSync(target) && !force && !custom) {
      console.log(`${slug}: already has a photo, skipped (use --force to replace)`);
      continue;
    }
    try {
      const best = await getPhoto(slug, custom ? [custom] : crops[slug]);
      if (!best) {
        console.log(`${slug}: no suitable free photo found. Try: node scripts/fetchCropPhotos.js ${slug} "other search words"`);
        continue;
      }
      const { title, info } = best;
      const img = await fetch(info.thumburl || info.url, { headers: UA });
      if (!img.ok) throw new Error('Download failed with status ' + img.status);
      fs.writeFileSync(target, Buffer.from(await img.arrayBuffer()));

      const meta = info.extmetadata || {};
      const who = clean(meta.Artist && meta.Artist.value) || 'Unknown author';
      const lic = (meta.LicenseShortName && meta.LicenseShortName.value) || 'free license';
      credits[slug] = `${slug}: "${title.replace('File:', '')}" by ${who}, ${lic}. Source: ${info.descriptionurl}`;
      console.log(`${slug}: saved  <-  ${title}`);
      done++;
    } catch (err) {
      console.log(`${slug}: FAILED - ${err.message}`);
    }
  }

  fs.writeFileSync(
    creditsFile,
    'Photo credits (Wikimedia Commons). Keep this list in your project report.\n\n' +
      Object.values(credits).join('\n') + '\n'
  );
  console.log(`\nFinished. ${done} new photo(s). Credits are in public/crops/CREDITS.txt`);
  console.log('Look at each photo in public/crops. If one is wrong, delete it and run again with your own search words.');
})();
