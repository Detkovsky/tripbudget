import type { ExcludeReason, Interest, Locale, VisaLevel } from '@tripbudget/core';

export const LOCALES: Locale[] = ['ru', 'en'];
export const isLocale = (v: string): v is Locale => (LOCALES as string[]).includes(v);

type Dict = {
  title: string;
  lead: string;
  budget: string;
  days: string;
  from: string;
  month: string;
  adults: string;
  children: string;
  infants: string;
  interestsLabel: string;
  interests: Record<Interest, string>;
  stopsLabel: string;
  stops: [string, string, string];
  passportsLabel: string;
  passports: { IL: string; RU: string };
  visaLabel: string;
  visaTol: [string, string, string];
  visitedLabel: string;
  onlyNew: string;
  visitedSummary: (n: number) => string;
  months: string[];
  found: (n: number, budget: string) => string;
  nothing: string;
  nothingHint: string;
  over: string;
  total: string;
  cheaper: string;
  flights: string;
  onSite: string;
  direct: string;
  stopsN: (n: number) => string;
  visa: Record<VisaLevel, string>;
  passportShort: { IL: string; RU: string };
  bestSeason: string;
  offSeason: string;
  newCountry: string;
  beenThere: string;
  match: string;
  book: string;
  dates: string;
  loading: string;
  excluded: Record<ExcludeReason, string>;
  excludedPrefix: string;
  noteEstimate: string;
  noteLive: string;
  party: (a: number, c: number, i: number, d: number, m: string) => string;
  error: string;
  tabs: { trip: string; flights: string; dated: string };
  dirLabel: string;
  dirFrom: string;
  dirTo: string;
  dirBoth: string;
  budgetFlights: string;
  daysFlights: string;
  flightsLead: string;
  perAdult: string;
  retTo: string;
  retDate: string;
  retDirect: string;
  retTitle: (city: string, date: string) => string;
  retNone: string;
  retFrom: string;
  retDepart: string;
  retAirline: string;
  retTotal: string;
  retUnavailable: string;
  stopsUnknown: string;
  retLive: string;
  retLead: string;
  retPassengers: string;
  retShift: (d: string) => string;
  retChecked: (n: number) => string;
  retShiftShort: string;
  rtTitle: (city: string, out: string, back: string) => string;
  rtLead: string;
  rtOut: string;
  rtBack: string;
  rtThere: string;
  rtReturn: string;
  rtBookOut: string;
  rtBookBack: string;
  rtChecked: (n: number) => string;
  rtNote: string;
  fromTitle: (city: string, date: string) => string;
  fromLead: string;
  fromChecked: (n: number) => string;
};

const ru: Dict = {
  title: 'Куда поехать за ваш бюджет',
  lead: 'Укажите деньги, интересы, состав семьи и паспорта. Мы посчитаем полную стоимость поездки, учтём визы и пересадки и предложим страны, где вы ещё не были.',
  budget: 'Бюджет на всех, $',
  days: 'Дней',
  from: 'Откуда',
  month: 'Месяц',
  adults: 'Взрослые',
  children: 'Дети 2–11',
  infants: 'До 2 лет',
  interestsLabel: 'Что хочется увидеть',
  interests: { architecture: 'Архитектура и города', nature: 'Природа', animals: 'Животные', exotic: 'Экзотика', beach: 'Пляж', food: 'Еда' },
  stopsLabel: 'Пересадки',
  stops: ['Только прямые', 'До 1 пересадки', 'Хоть сколько, лишь бы дешевле'],
  passportsLabel: 'Паспорта',
  passports: { IL: 'Израиль', RU: 'Россия' },
  visaLabel: 'Визы',
  visaTol: ['Только без визы', 'Онлайн-разрешение ок', 'Готовы оформлять'],
  visitedLabel: 'Где уже были',
  onlyNew: 'Показывать только новые страны',
  visitedSummary: (n) => `Отмечено стран: ${n}. Изменить`,
  months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  found: (n, b) => `${n} ${n % 10 === 1 && n !== 11 ? 'вариант' : n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? 'варианта' : 'вариантов'} до ${b}`,
  nothing: 'В бюджет ничего не влезло',
  nothingHint: 'Попробуйте увеличить бюджет, сократить дни или разрешить пересадки.',
  over: 'Чуть дороже бюджета',
  total: 'на всех',
  cheaper: 'с пересадкой дешевле',
  flights: 'Перелёт',
  onSite: 'На месте',
  direct: 'прямой рейс',
  stopsN: (n) => `${n} ${n === 1 ? 'пересадка' : 'пересадки'}`,
  visa: { free: 'без визы', eta: 'онлайн-разрешение', visa: 'нужна виза', banned: 'въезд закрыт' },
  passportShort: { IL: 'паспорт Израиля', RU: 'паспорт РФ' },
  bestSeason: 'лучший сезон',
  offSeason: 'не сезон',
  newCountry: 'новая страна',
  beenThere: 'уже были',
  match: 'Совпадение',
  book: 'Смотреть билеты',
  dates: 'Даты',
  loading: 'Считаем…',
  excluded: { visited: 'уже посещены', visa: 'не подходят по визам', banned: 'закрыты для выбранных паспортов', stops: 'слишком много пересадок', budget: 'намного дороже бюджета' },
  excludedPrefix: 'Отсеяно',
  noteEstimate: 'Цены ориентировочные: перелёт оценивается по расстоянию, расходы на месте — по средним ценам направления. Наличие прямых рейсов и пересадки не проверены.',
  noteLive: 'Цены на перелёты взяты из кэша Aviasales и могут измениться; расходы на месте — средние по направлению.',
  party: (a, c, i, d, m) => `${a} взр.${c ? ` · ${c} дет.` : ''}${i ? ` · ${i} млад.` : ''} · ${d} дн. · ${m.toLowerCase()}`,
  error: 'Не удалось посчитать. Попробуйте ещё раз.',
  tabs: { trip: 'Поездка целиком', flights: 'Только билеты', dated: 'Рейсы на дату' },
  dirLabel: 'Направление',
  dirFrom: 'Туда',
  dirTo: 'Обратно',
  dirBoth: 'Туда и обратно',
  budgetFlights: 'Бюджет на билеты, $',
  daysFlights: 'Дней между рейсами',
  flightsLead: 'Считаем только перелёт туда и обратно на всех, без расходов на месте.',
  perAdult: 'за взрослого',
  retTo: 'Куда возвращаемся',
  retDate: 'Дата вылета',
  retDirect: 'Только прямые рейсы',
  retTitle: (c, d) => `Рейсы в ${c} на ${d}`,
  retNone: 'На эту дату ничего не нашлось. Попробуйте соседний день или разрешите пересадки.',
  retFrom: 'Откуда',
  retDepart: 'Вылет',
  retAirline: 'Рейс',
  retTotal: 'На всех',
  retUnavailable: 'Здесь показываем только реальные рейсы, а подключение к ценам Aviasales ещё не включено. Оценки по расстоянию тут не годятся: они «находят» рейсы, которых нет, например Амман или Каир → Тель-Авив.',
  stopsUnknown: 'маршрут не проверен',
  retLive: 'Самые дешёвые билеты из кэша Aviasales за последние дни; если на эту дату цены нет, показываем ближайшую в пределах ±3 дней. Цена может измениться.',
  retLead: 'Выберите город, куда возвращаетесь, и дату. Покажем самые дешёвые рейсы туда из всех направлений, отсортированные по цене.',
  retPassengers: 'Пассажиры',
  retShift: (d) => `· ${d}, ближайшая дата`,
  retChecked: (n) => `Проверено городов с рейсами сюда: ${n}.`,
  retShiftShort: 'ближайшая дата',
  rtTitle: (c, o, b) => `Туда и обратно из города ${c}: ${o} – ${b}`,
  rtLead: 'Все направления, куда есть прямые рейсы туда и обратно. По каждому — самый дешёвый рейс туда и самый дешёвый обратно, сумма на всех.',
  rtOut: 'Туда',
  rtBack: 'Обратно',
  rtThere: 'Туда',
  rtReturn: 'Обратно',
  rtBookOut: 'Билет туда',
  rtBookBack: 'Билет обратно',
  rtChecked: (n) => `Проверено направлений с прямыми рейсами в обе стороны: ${n}.`,
  rtNote: 'Рейсы туда и обратно — два отдельных билета в одну сторону, часто у разных авиакомпаний.',
  fromTitle: (c, d) => `Рейсы из города ${c} на ${d}`,
  fromLead: 'Все направления, куда из этого города есть прямые рейсы, с самой дешёвой ценой на выбранную дату.',
  fromChecked: (n) => `Проверено направлений с прямыми рейсами: ${n}.`,
};

const en: Dict = {
  title: 'Where can your budget take you',
  lead: 'Enter your budget, interests, travellers and passports. We work out the full trip cost, account for visas and connections, and suggest countries you haven’t been to yet.',
  budget: 'Total budget, $',
  days: 'Days',
  from: 'From',
  month: 'Month',
  adults: 'Adults',
  children: 'Kids 2–11',
  infants: 'Under 2',
  interestsLabel: 'What you want to see',
  interests: { architecture: 'Architecture & cities', nature: 'Nature', animals: 'Wildlife', exotic: 'Exotic', beach: 'Beach', food: 'Food' },
  stopsLabel: 'Connections',
  stops: ['Direct only', 'Up to 1 stop', 'Any, if it’s cheaper'],
  passportsLabel: 'Passports',
  passports: { IL: 'Israel', RU: 'Russia' },
  visaLabel: 'Visas',
  visaTol: ['Visa-free only', 'Online authorisation ok', 'Happy to apply'],
  visitedLabel: 'Where you’ve been',
  onlyNew: 'Show new countries only',
  visitedSummary: (n) => `${n} countries marked. Edit`,
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  found: (n, b) => `${n} option${n === 1 ? '' : 's'} under ${b}`,
  nothing: 'Nothing fits the budget',
  nothingHint: 'Try a bigger budget, fewer days or allowing connections.',
  over: 'Slightly over budget',
  total: 'for everyone',
  cheaper: 'cheaper with a stop',
  flights: 'Flights',
  onSite: 'On the ground',
  direct: 'direct flight',
  stopsN: (n) => `${n} stop${n === 1 ? '' : 's'}`,
  visa: { free: 'visa-free', eta: 'online authorisation', visa: 'visa required', banned: 'entry closed' },
  passportShort: { IL: 'Israeli passport', RU: 'Russian passport' },
  bestSeason: 'best season',
  offSeason: 'off season',
  newCountry: 'new country',
  beenThere: 'been there',
  match: 'Match',
  book: 'See flights',
  dates: 'Dates',
  loading: 'Calculating…',
  excluded: { visited: 'already visited', visa: 'visa not acceptable', banned: 'closed to your passports', stops: 'too many connections', budget: 'far over budget' },
  excludedPrefix: 'Filtered out',
  noteEstimate: 'Prices are estimates: flights from distance, ground costs from destination averages. Direct routes and connections are not verified.',
  noteLive: 'Flight prices come from Aviasales’ cache and may change; ground costs are destination averages.',
  party: (a, c, i, d, m) => `${a} adult${a === 1 ? '' : 's'}${c ? ` · ${c} kid${c === 1 ? '' : 's'}` : ''}${i ? ` · ${i} infant${i === 1 ? '' : 's'}` : ''} · ${d} days · ${m}`,
  error: 'Couldn’t calculate. Please try again.',
  tabs: { trip: 'Whole trip', flights: 'Flights only', dated: 'Flights by date' },
  dirLabel: 'Direction',
  dirFrom: 'Out',
  dirTo: 'Back',
  dirBoth: 'Out and back',
  budgetFlights: 'Flight budget, $',
  daysFlights: 'Days between flights',
  flightsLead: 'Round-trip airfare for everyone, nothing on the ground.',
  perAdult: 'per adult',
  retTo: 'Flying back to',
  retDate: 'Departure date',
  retDirect: 'Direct flights only',
  retTitle: (c, d) => `Flights to ${c} on ${d}`,
  retNone: 'Nothing found for this date. Try a nearby day or allow connections.',
  retFrom: 'From',
  retDepart: 'Departs',
  retAirline: 'Flight',
  retTotal: 'Everyone',
  retUnavailable: 'This tab lists real flights only, and the Aviasales price feed isn’t connected yet. Distance estimates don’t work here: they “find” routes that don’t exist, such as Amman or Cairo → Tel Aviv.',
  stopsUnknown: 'route not verified',
  retLive: 'Cheapest fares from Aviasales’ recent cache; when this date has none, we show the nearest within ±3 days. Prices may change.',
  retLead: 'Pick the city you’re flying back to and a date. We list the cheapest flights there from every destination, cheapest first.',
  retPassengers: 'Passengers',
  retShift: (d) => `· ${d}, nearest date`,
  retChecked: (n) => `Checked ${n} cities with flights here.`,
  retShiftShort: 'nearest date',
  rtTitle: (c, o, b) => `Round trips from ${c}: ${o} – ${b}`,
  rtLead: 'Every destination with non-stop flights both ways. For each, the cheapest flight out and the cheapest back, totalled for everyone.',
  rtOut: 'Out',
  rtBack: 'Back',
  rtThere: 'Out',
  rtReturn: 'Back',
  rtBookOut: 'Flight out',
  rtBookBack: 'Flight back',
  rtChecked: (n) => `Checked ${n} destinations with non-stop flights both ways.`,
  rtNote: 'Out and back are two separate one-way tickets, often on different airlines.',
  fromTitle: (c, d) => `Flights from ${c} on ${d}`,
  fromLead: 'Every destination with non-stop flights from this city, with the cheapest fare on your date.',
  fromChecked: (n) => `Checked ${n} non-stop destinations.`,
};

export const DICTS: Record<Locale, Dict> = { ru, en };
export type { Dict };
