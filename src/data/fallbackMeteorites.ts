import { MeteoriteEntity, ZoneKey } from '../types/lod';
import { buildMeteoritePopupHtml } from '../utils/sparql';

const RAW_FALLBACK_METEORITES: Array<Omit<MeteoriteEntity, 'popupHtml'>> = [
  {
    id: 'Q174066',
    itemUri: 'http://www.wikidata.org/entity/Q174066',
    itemLabel: 'Chassigny',
    countryLabel: 'France',
    lat: 47.7167,
    long: 5.36667,
    year: 1815,
    massGrams: 4000,
    massDisplay: '4 kg',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Chas3.jpg',
    dbpLink: 'https://dbpedia.org/resource/Chassigny_(meteorite)',
    abstractFr:
      'Météorite martienne tombée le 3 octobre 1815 à Chassigny (Haute-Marne), chef de file du groupe des chassignites.',
    abstractSource: 'dbpedia',
  },
  {
    id: 'Q1880589',
    itemUri: 'http://www.wikidata.org/entity/Q1880589',
    itemLabel: "Météorite de L'Aigle",
    countryLabel: 'France',
    lat: 48.8,
    long: 0.6,
    year: 1803,
    massGrams: 37000,
    massDisplay: '37 kg',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Meteorite%20L%27Aigle%20MNHN%20Min%C3%A9ralogie.jpg',
    dbpLink: "https://dbpedia.org/resource/L'Aigle_(meteorite)",
    abstractFr:
      "Pluie de météorites tombée le 26 avril 1803 près de L'Aigle (Orne), dont l'enquête par Jean-Baptiste Biot prouva l'origine extraterrestre des météorites.",
    abstractSource: 'dbpedia',
  },
  {
    id: 'Q3131804',
    itemUri: 'http://www.wikidata.org/entity/Q3131804',
    itemLabel: "Météorite d'Orgueil",
    countryLabel: 'France',
    lat: 43.8833,
    long: 1.3833,
    year: 1864,
    massGrams: 14000,
    massDisplay: '14 kg',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Orgueil%20meteorite%20old.jpg',
    dbpLink: 'https://dbpedia.org/resource/Orgueil_(meteorite)',
    abstractFr:
      'Chondrite carbonée de type CI tombée le 14 mai 1864 à Orgueil (Tarn-et-Garonne), l’une des météorites les plus primitives connues.',
    abstractSource: 'dbpedia',
  },
  {
    id: 'Q482707',
    itemUri: 'http://www.wikidata.org/entity/Q482707',
    itemLabel: "Météorite d'Ensisheim",
    countryLabel: 'France',
    lat: 47.8667,
    long: 7.35,
    year: 1492,
    massGrams: 127000,
    massDisplay: '127 kg',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ensisheim_meteorite.jpg',
    dbpLink: 'https://dbpedia.org/resource/Ensisheim_(meteorite)',
    abstractFr:
      'Plus ancienne chute de météorite européenne conservée dont la date est attestée (7 novembre 1492 à Ensisheim, Alsace).',
    abstractSource: 'dbpedia',
  },
  {
    id: 'Q875469',
    itemUri: 'http://www.wikidata.org/entity/Q875469',
    itemLabel: 'Météorite de Treysa',
    countryLabel: 'Allemagne',
    lat: 50.9443,
    long: 9.1597,
    year: 1916,
    massGrams: 63280,
    massDisplay: '63,28 kg',
    img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Meteorit%20von%20Treysa%201.JPG',
    dbpLink: 'https://dbpedia.org/resource/Treysa_(meteorite)',
    abstractFr:
      'Météorite ferreuse tombée le 3 avril 1916 près de Treysa (Hesse), retrouvée grâce aux calculs de trajectoire d’Alfred Wegener.',
    abstractSource: 'dbpedia',
  },
];

export function getFallbackMeteorites(zone: ZoneKey, limit: number): MeteoriteEntity[] {
  return RAW_FALLBACK_METEORITES.filter((m) =>
    zone === 'france' ? m.countryLabel === 'France' : true
  )
    .slice(0, limit)
    .map((m) => {
      const entity: MeteoriteEntity = { ...m, popupHtml: '' };
      entity.popupHtml = buildMeteoritePopupHtml(entity);
      return entity;
    });
}
