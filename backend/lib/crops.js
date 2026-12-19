// How each FarmLink crop is named in government mandi data (Agmarknet).
// "match" is used on CSV files, "apiName" on the data.gov.in live API.
const CROPS = [
  { name: 'Wheat', match: /^wheat/i, apiName: 'Wheat' },
  { name: 'Rice', match: /^rice/i, apiName: 'Rice' },
  { name: 'Soybean', match: /^soya?bean/i, apiName: 'Soyabean' },
  { name: 'Chickpea', match: /bengal gram|chick ?pea/i, apiName: 'Bengal Gram(Gram)(Whole)' },
  { name: 'Tomato', match: /^tomato/i, apiName: 'Tomato' },
  { name: 'Onion', match: /^onion/i, apiName: 'Onion' },
];

function cropFor(commodity) {
  const hit = CROPS.find((c) => c.match.test(String(commodity || '').trim()));
  return hit ? hit.name : null;
}

module.exports = { CROPS, cropFor };
