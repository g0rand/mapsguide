const russianLetters = /[А-Яа-яЁё]/u;
const latinLetters = /\p{Script=Latin}/u;
const letters = {
  a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и',
  j: 'дж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к',
  r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'ы', z: 'з',
};
const syllables = {
  shch: 'щ', sch: 'щ', zh: 'ж', kh: 'х', ts: 'ц', ch: 'ч', sh: 'ш',
  yu: 'ю', ya: 'я', yo: 'ё', ye: 'е', iye: 'ие', yye: 'ые', oye: 'ое',
  iy: 'ий', yy: 'ый',
  č: 'ч', š: 'ш', ž: 'ж', ë: 'ё', è: 'э', ʹ: 'ь', ʺ: 'ъ', '�': 'ь',
};

function transliterate(name) {
  return name.replace(/[\p{Script=Latin}\p{M}ʹʺ�]+/gu, (word) => {
    if (!latinLetters.test(word) || /^[IVXLCDM]{2,}$/.test(word)) return word;
    const upper = word === word.toUpperCase() && word.length > 1;
    const normalized = word.toLowerCase().normalize('NFC')
      .replace(/[^a-zčšžëèʹʺ�]/gu, (character) => character.normalize('NFD').replace(/\p{M}/gu, ''));
    const result = normalized.replace(/shch|sch|iye\b|yye\b|oye\b|zh|kh|ts|ch|sh|yu|ya|yo|ye|iy|yy|oy\b|./gu,
      (part) => syllables[part] ?? letters[part] ?? part);
    if (upper) return result.toUpperCase();
    return /^\p{Lu}/u.test(word) ? result[0].toUpperCase() + result.slice(1) : result;
  });
}

export function localizeRussianPlace(place, {
  russianName, russianDescription, nameSource, descriptionSource, originalDescription = place.description,
  country,
}) {
  const originalName = place.name;
  const transliterated = country === 'RU' && latinLetters.test(originalName) && !russianLetters.test(originalName);
  const name = russianName || (transliterated ? transliterate(originalName) : originalName);
  const useOriginalDescription = country !== 'RU' ||
    (russianLetters.test(originalDescription ?? '') &&
      (originalDescription.match(/[А-Яа-яЁё]/gu)?.length ?? 0) >
      (originalDescription.match(/\p{Script=Latin}/gu)?.length ?? 0));
  const description = russianDescription || (useOriginalDescription ? place.description : `${place.category} · Россия`);
  return {
    ...place,
    name,
    description,
    localization: {
      original_name: originalName,
      original_description: originalDescription ?? null,
      name_method: russianName ? 'source' : name !== originalName ? 'transliteration' : 'original',
      name_source: russianName ? nameSource : place.source,
      description_method: russianDescription || (useOriginalDescription && originalDescription) ? 'source' : 'category_location',
      description_source: russianDescription ? descriptionSource : place.source,
    },
  };
}
