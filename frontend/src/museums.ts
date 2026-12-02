type Activity = {
  title: string;
  venue: string;
  access: 'free' | 'pushkin';
  terms: string;
  source: string;
  programSource?: string;
  until?: string;
};

export const checkedOn = '2026-12-02';

export const museumActivities = {
  wall: {
    title: 'Стена Белого города',
    venue: 'Хохловская площадь',
    access: 'free',
    terms: 'Археологическая экспозиция под открытым небом доступна всем желающим.',
    source: 'https://mosmuseum.ru/association/belij-gorod/',
  },
  vdnh: {
    title: 'Постоянная экспозиция Музея ВДНХ',
    venue: 'Проспект Мира, 119, стр. 228',
    access: 'free',
    terms: 'Для входа нужен бесплатный билет.',
    source: 'https://vdnh.ru/events/muzey-vdnkh/',
  },
  stage: {
    title: 'Искусство сцены. Академическая живопись',
    venue: 'ВДНХ, павильон № 1',
    access: 'free',
    terms: '20 декабря 2026 года можно получить бесплатный входной билет в кассе.',
    source: 'https://vdnh.ru/news/5235/',
    until: '2026-12-20',
  },
  glazunov: {
    title: 'Основная экспозиция Галереи Ильи Глазунова',
    venue: 'Волхонка, 13',
    access: 'pushkin',
    terms: 'Билет на основную экспозицию до 30 декабря 2026 года. Проверьте сеанс и способ оплаты при оформлении.',
    source: 'https://glazunov-gallery.ru/pushkinskaya-karta/',
    programSource: 'https://www.culture.ru/events/6287445/osnovnaya-ekspoziciya-galerei-ili-glazunova',
    until: '2026-12-30',
  },
  bees: {
    title: 'Жужжащий мир',
    venue: 'ВДНХ, павильон № 28 «Пчеловодство»',
    access: 'pushkin',
    terms: 'Выставка указана в афише программы до 31 декабря 2026 года. Проверьте сеанс и способ оплаты при оформлении.',
    source: 'https://www.gbmt.ru/ru/exposition/bioclaster.php',
    programSource: 'https://www.culture.ru/events/6406508/vystavka-zhuzhzhashii-mir',
    until: '2026-12-31',
  },
  oil: {
    title: 'Мультимедийная экспозиция «Нефть»',
    venue: 'ВДНХ, павильон № 25',
    access: 'free',
    terms: 'Вход бесплатный по сеансам. Расписание опубликовано на странице экспозиции.',
    source: 'https://vdnh.ru/places/pavilion-25-neft/',
  },
} satisfies Record<string, Activity>;

export type MuseumActivityId = keyof typeof museumActivities;

export const museumChallenges: { title: string; description: string; activities: MuseumActivityId[] }[] = [
  { title: 'История Москвы', description: 'От городской стены XVI века до истории ВДНХ.', activities: ['wall', 'vdnh'] },
  { title: 'Живопись и театр', description: 'Как художники рассказывают истории через композицию и жест.', activities: ['stage', 'glazunov'] },
  { title: 'Наука на ВДНХ', description: 'Энтомология и технологии в двух тематических павильонах.', activities: ['bees', 'oil'] },
  { title: 'По павильонам ВДНХ', description: 'История выставки и два взгляда на её музейные экспозиции.', activities: ['vdnh', 'oil', 'stage'] },
];

export function getMuseumActivity(id: MuseumActivityId): Activity {
  return museumActivities[id];
}
