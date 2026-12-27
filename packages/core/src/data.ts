import type { Destination, Interest, Origin, Passport, Region, VisaLevel } from './types';

export const ORIGINS: Origin[] = [
  { id: 'tlv', iata: 'TLV', name: { ru: 'Тель-Авив', en: 'Tel Aviv' }, lat: 32.0, lon: 34.9 },
  { id: 'mow', iata: 'MOW', name: { ru: 'Москва', en: 'Moscow' }, lat: 55.75, lon: 37.6, restricted: true },
  { id: 'led', iata: 'LED', name: { ru: 'Санкт-Петербург', en: 'Saint Petersburg' }, lat: 59.9, lon: 30.3, restricted: true },
  { id: 'lon', iata: 'LON', name: { ru: 'Лондон', en: 'London' }, lat: 51.5, lon: -0.1 },
  { id: 'ber', iata: 'BER', name: { ru: 'Берлин', en: 'Berlin' }, lat: 52.5, lon: 13.4 },
];

const V: Record<string, VisaLevel> = { f: 'free', e: 'eta', v: 'visa', x: 'banned' };
const ORDER: Interest[] = ['architecture', 'nature', 'animals', 'exotic', 'beach', 'food'];

// iso2, iata, country ru, country en, place ru, place en, lat, lon, $/adult/day,
// interest scores (architecture nature animals exotic beach food), visa IL, visa RU,
// season Jan..Dec, kid-friendly 0..3, region, remote
// VISA DATA IS A STARTING POINT ONLY — verify against official sources before launch.
type Row = [string, string, string, string, string, string, number, number, number, string, string, string, string, number, Region, number];
const ROWS: Row[] = [
  ['GE', 'TBS', 'Грузия', 'Georgia', 'Тбилиси и Казбеги', 'Tbilisi & Kazbegi', 41.7, 44.8, 65, '232032', 'f', 'f', '011122222210', 3, 'me', 0],
  ['AM', 'EVN', 'Армения', 'Armenia', 'Ереван и Севан', 'Yerevan & Sevan', 40.2, 44.5, 60, '221022', 'f', 'f', '011122222210', 2, 'me', 0],
  ['TR', 'IST', 'Турция', 'Türkiye', 'Стамбул и Каппадокия', 'Istanbul & Cappadocia', 41.0, 29.0, 80, '321123', 'f', 'f', '112222222211', 3, 'me', 0],
  ['CY', 'PFO', 'Кипр', 'Cyprus', 'Пафос и Троодос', 'Paphos & Troodos', 34.8, 32.4, 95, '121033', 'f', 'v', '112222222221', 3, 'eu', 0],
  ['GR', 'HER', 'Греция', 'Greece', 'Крит', 'Crete', 35.3, 25.1, 105, '221033', 'f', 'v', '012222222210', 3, 'eu', 0],
  ['IT', 'ROM', 'Италия', 'Italy', 'Рим и Тоскана', 'Rome & Tuscany', 41.9, 12.5, 135, '321013', 'f', 'v', '112222222211', 2, 'eu', 0],
  ['ES', 'BCN', 'Испания', 'Spain', 'Барселона и Андалусия', 'Barcelona & Andalusia', 41.4, 2.2, 125, '321023', 'f', 'v', '112222222211', 3, 'eu', 0],
  ['PT', 'LIS', 'Португалия', 'Portugal', 'Лиссабон и Алгарве', 'Lisbon & Algarve', 38.7, -9.1, 110, '321023', 'f', 'v', '112222222211', 3, 'eu', 0],
  ['FR', 'PAR', 'Франция', 'France', 'Париж и Луара', 'Paris & the Loire', 48.9, 2.35, 155, '321013', 'f', 'v', '112222222211', 3, 'eu', 0],
  ['NL', 'AMS', 'Нидерланды', 'Netherlands', 'Амстердам и парки', 'Amsterdam & parks', 52.4, 4.9, 150, '321002', 'f', 'v', '011222222110', 3, 'eu', 0],
  ['DE', 'MUC', 'Германия', 'Germany', 'Бавария и Альпы', 'Bavaria & the Alps', 48.1, 11.6, 130, '331002', 'f', 'v', '112222222212', 3, 'eu', 0],
  ['CZ', 'PRG', 'Чехия', 'Czechia', 'Прага и Чешский рай', 'Prague & Bohemian Paradise', 50.1, 14.4, 95, '321002', 'f', 'v', '112222222212', 3, 'eu', 0],
  ['HU', 'BUD', 'Венгрия', 'Hungary', 'Будапешт и Балатон', 'Budapest & Balaton', 47.5, 19.0, 85, '321012', 'f', 'v', '112222222212', 2, 'eu', 0],
  ['AT', 'VIE', 'Австрия', 'Austria', 'Вена и Зальцбург', 'Vienna & Salzburg', 48.2, 16.4, 140, '331002', 'f', 'v', '222222222212', 3, 'eu', 0],
  ['CH', 'ZRH', 'Швейцария', 'Switzerland', 'Альпы и Люцерн', 'Alps & Lucerne', 47.0, 8.3, 230, '231001', 'f', 'v', '222222222212', 3, 'eu', 0],
  ['HR', 'SPU', 'Хорватия', 'Croatia', 'Сплит и Плитвице', 'Split & Plitvice', 43.5, 16.4, 110, '231022', 'f', 'v', '001222222100', 3, 'eu', 0],
  ['ME', 'TIV', 'Черногория', 'Montenegro', 'Котор и Дурмитор', 'Kotor & Durmitor', 42.4, 18.8, 75, '231022', 'f', 'f', '001222222100', 2, 'eu', 0],
  ['RS', 'BEG', 'Сербия', 'Serbia', 'Белград и Златибор', 'Belgrade & Zlatibor', 44.8, 20.5, 65, '221013', 'f', 'f', '011222222110', 2, 'eu', 0],
  ['GB', 'EDI', 'Великобритания', 'United Kingdom', 'Шотландия', 'Scotland', 55.95, -3.2, 150, '331001', 'e', 'v', '001122222100', 3, 'eu', 0],
  ['IE', 'DUB', 'Ирландия', 'Ireland', 'Дублин и западное побережье', 'Dublin & the west coast', 53.3, -6.3, 140, '231001', 'f', 'v', '001122222100', 2, 'eu', 0],
  ['NO', 'BGO', 'Норвегия', 'Norway', 'Фьорды', 'The fjords', 60.4, 5.3, 210, '032100', 'f', 'v', '100122221001', 2, 'eu', 0],
  ['IS', 'REK', 'Исландия', 'Iceland', 'Кольцевая дорога', 'Ring Road', 64.1, -21.9, 220, '033200', 'f', 'v', '100122222100', 2, 'eu', 1],
  ['EG', 'CAI', 'Египет', 'Egypt', 'Каир, Луксор и Красное море', 'Cairo, Luxor & the Red Sea', 30.0, 31.2, 60, '313232', 'e', 'e', '222221112222', 2, 'me', 0],
  ['JO', 'AMM', 'Иордания', 'Jordan', 'Петра и Вади-Рам', 'Petra & Wadi Rum', 30.3, 35.4, 85, '323221', 'e', 'e', '222211112222', 2, 'me', 0],
  ['AE', 'DXB', 'ОАЭ', 'UAE', 'Дубай и Абу-Даби', 'Dubai & Abu Dhabi', 25.2, 55.3, 160, '212132', 'f', 'f', '222210000122', 3, 'me', 0],
  ['MA', 'RAK', 'Марокко', 'Morocco', 'Марракеш и Сахара', 'Marrakesh & the Sahara', 31.6, -8.0, 70, '323323', 'e', 'f', '122221112222', 2, 'af', 0],
  ['UZ', 'TAS', 'Узбекистан', 'Uzbekistan', 'Самарканд и Бухара', 'Samarkand & Bukhara', 39.65, 66.97, 55, '311303', 'f', 'f', '012221122210', 2, 'asia', 0],
  ['IN', 'DEL', 'Индия', 'India', 'Раджастхан', 'Rajasthan', 26.9, 75.8, 55, '323313', 'e', 'e', '222100001222', 1, 'asia', 0],
  ['LK', 'CMB', 'Шри-Ланка', 'Sri Lanka', 'Канди и южное побережье', 'Kandy & the south coast', 6.9, 79.9, 70, '133333', 'e', 'e', '222211112222', 2, 'asia', 1],
  ['TH', 'BKK', 'Таиланд', 'Thailand', 'Бангкок, Чиангмай и острова', 'Bangkok, Chiang Mai & islands', 13.75, 100.5, 75, '223333', 'f', 'f', '222210000122', 3, 'asia', 0],
  ['VN', 'HAN', 'Вьетнам', 'Vietnam', 'Ханой, Халонг и Хойан', 'Hanoi, Ha Long & Hoi An', 21.0, 105.8, 60, '232333', 'e', 'f', '222221111122', 2, 'asia', 0],
  ['JP', 'TYO', 'Япония', 'Japan', 'Токио и Киото', 'Tokyo & Kyoto', 35.7, 139.7, 160, '331313', 'f', 'v', '112221122211', 3, 'asia', 0],
  ['KR', 'SEL', 'Южная Корея', 'South Korea', 'Сеул и Пусан', 'Seoul & Busan', 37.6, 127.0, 120, '321213', 'e', 'f', '112221112211', 3, 'asia', 0],
  ['ID', 'DPS', 'Индонезия', 'Indonesia', 'Бали', 'Bali', -8.65, 115.2, 75, '133333', 'x', 'e', '111122222211', 3, 'asia', 1],
  ['MV', 'MLE', 'Мальдивы', 'Maldives', 'Атоллы', 'The atolls', 4.2, 73.5, 260, '013332', 'x', 'f', '222211112222', 2, 'asia', 1],
  ['PH', 'MNL', 'Филиппины', 'Philippines', 'Палаван и Бохоль', 'Palawan & Bohol', 10.3, 123.9, 65, '033332', 'f', 'f', '222221111122', 2, 'asia', 1],
  ['TZ', 'JRO', 'Танзания', 'Tanzania', 'Сафари и Занзибар', 'Safari & Zanzibar', -6.2, 35.7, 190, '033333', 'e', 'e', '222001222212', 2, 'af', 1],
  ['KE', 'NBO', 'Кения', 'Kenya', 'Масаи-Мара', 'Maasai Mara', -1.3, 36.8, 200, '033321', 'e', 'e', '221122222211', 2, 'af', 1],
  ['ZA', 'CPT', 'ЮАР', 'South Africa', 'Кейптаун и Крюгер', 'Cape Town & Kruger', -33.9, 18.4, 100, '233323', 'f', 'f', '222211112222', 2, 'af', 1],
  ['US', 'LAX', 'США', 'United States', 'Калифорния и нацпарки', 'California & national parks', 34.0, -118.2, 190, '233122', 'e', 'v', '112222222211', 3, 'am', 0],
  ['CA', 'YYC', 'Канада', 'Canada', 'Скалистые горы', 'The Rockies', 51.0, -114.1, 170, '133101', 'e', 'v', '001122222100', 3, 'am', 1],
  ['MX', 'CUN', 'Мексика', 'Mexico', 'Юкатан', 'Yucatán', 21.2, -86.8, 95, '223333', 'f', 'v', '222221111122', 3, 'am', 1],
  ['CR', 'SJO', 'Коста-Рика', 'Costa Rica', 'Вулканы и джунгли', 'Volcanoes & rainforest', 9.9, -84.1, 110, '033322', 'f', 'f', '222221111122', 3, 'am', 1],
  ['PE', 'CUZ', 'Перу', 'Peru', 'Мачу-Пикчу и Анды', 'Machu Picchu & the Andes', -13.5, -72.0, 80, '233313', 'f', 'f', '111222222211', 1, 'am', 1],
  ['AR', 'BUE', 'Аргентина', 'Argentina', 'Буэнос-Айрес и Патагония', 'Buenos Aires & Patagonia', -34.6, -58.4, 85, '332213', 'f', 'f', '222111122222', 2, 'am', 1],
  ['BR', 'RIO', 'Бразилия', 'Brazil', 'Рио и Игуасу', 'Rio & Iguaçu', -22.9, -43.2, 90, '232333', 'f', 'f', '222111122222', 2, 'am', 1],
  ['AU', 'SYD', 'Австралия', 'Australia', 'Сидней и Большой барьерный риф', 'Sydney & the Great Barrier Reef', -33.9, 151.2, 180, '233322', 'v', 'v', '222211112222', 3, 'oc', 1],
  ['NZ', 'AKL', 'Новая Зеландия', 'New Zealand', 'Северный и Южный остров', 'North & South Island', -36.85, 174.8, 170, '133211', 'e', 'v', '222211112222', 3, 'oc', 2],
];

export const DESTINATIONS: Destination[] = ROWS.map((r) => ({
  id: r[0].toLowerCase(),
  iso2: r[0],
  iata: r[1],
  country: { ru: r[2], en: r[3] },
  place: { ru: r[4], en: r[5] },
  lat: r[6],
  lon: r[7],
  dailyUsd: r[8],
  interests: Object.fromEntries(ORDER.map((k, i) => [k, Number(r[9][i])])) as Destination['interests'],
  visa: { IL: V[r[10]], RU: V[r[11]] } as Record<Passport, VisaLevel>,
  season: r[12].split('').map(Number),
  kidFriendly: r[13],
  region: r[14],
  remote: r[15],
}));

export const findOrigin = (id: string) => ORIGINS.find((o) => o.id === id);
