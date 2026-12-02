import categories from '../../place-categories.json';
import type { Place } from './types';

const other = { id: 'other', label: 'Другое', icon: '•' };
const groups = new Map(categories.map(category => [category.id, category]));
// Older curated records arrive with a generic landmarks group.
const legacyGroups: Record<string, string> = {
  'Музей': 'museums', 'Парк': 'nature', 'Дом культуры': 'culture',
  'Культурный центр': 'culture', 'Религиозный памятник': 'religious',
  'Развлечения': 'recreation', 'Исторический памятник': 'landmarks',
  'Торговля': 'other', 'Образовательное учреждение': 'other',
};

export function placeCategory(place: Place) {
  let id = place.category_group || place.category;
  if (!place.category_group || place.category_group === 'landmarks') {
    id = Object.prototype.hasOwnProperty.call(legacyGroups, place.category) ? legacyGroups[place.category] : id;
  }
  return groups.get(id) || other;
}
