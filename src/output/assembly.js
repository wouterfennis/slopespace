'use strict';
const { DENSITY, ASSUMED_CONTENTS_KG, SCREW_PITCH, GAP } = require('../constants');
const { fmt } = require('../util');

// Assembly steps and points of attention as lines of text. Part numbers come from the model (nr).
function makeAssembly({ cfg, model, weight }) {
  const { IN, FLAT_DEPTH } = cfg;
  const { ANG, BEVEL, maxSlideLength, cabinet, rowsAt, nr } = model;
  const { wLow, wUp } = weight;
  const n = (id) => nr(id);
  const diagCar = Math.hypot(cabinet.W, cabinet.H),
    diagLow = Math.hypot(cabinet.boxW, cabinet.low.D),
    diagUp = Math.hypot(cabinet.boxW, cabinet.up.D);
  const steps = [
    `Zagen: volg de plaatindeling. De zijwanden (${n('sideWall')}) en bovenste ladezijden (${n('drawerSideUpper')}) zijn trapezia/vijfhoeken die als paar uit één rechthoek komen: zaag eerst de rechte lijnen, dan de schuine lijn tussen de twee stukken. Schrijf het onderdeelnummer op elk stuk.`,
    `Afschuinen: zaag de achterkant van bodem (${n('base')}), tussenschot (${n('divider')}) en bovenblad (${n('top')}) met het zaagblad ${fmt(BEVEL)}° gekanteld, zodat de lange zijde onderaan zit (zie maten in de tekening). De schuine achterwand ligt hier straks vlak tegenaan.`,
    'Voorboren: boor alle gaten voor (zie onderdelentekeningen). Kopse gaten Ø3,5 / Ø3,0, doorgangsgaten Ø4,5 / Ø5,5 met verzinkboor.',
    `Kast: leg de bodem (${n('base')}) plat op een vlakke vloer, afschuining naar achteren. Zet de zijwanden (${n('sideWall')}) rechtop aan weerszijden: onderkanten gelijk, voorkanten gelijk, de schuine kant naar achteren. Schroef 5×60 (${rowsAt(9).length} per hoek). Laat een helper ondersteunen.`,
    `Zet het tussenschot (${n('divider')}) op een afstandsblok van ${cabinet.compLow} mm boven de bodem, voorkanten gelijk, en schroef vast (${rowsAt((cabinet.shelf0 + cabinet.shelf1) / 2).length} per hoek). Zet daarna het bovenblad (${n('top')}) op een blok van ${cabinet.compUp} mm boven het tussenschot en schroef vast (${rowsAt(cabinet.H - 9).length} per hoek).`,
    `Haaksheid: meet de diagonalen aan de voorzijde (${fmt(diagCar)} mm bij ${cabinet.W} × ${cabinet.H}), verschil maximaal 1 mm. Schroef daarna de twee achterwand-helften (${n('backPanel')}) vast op de schuine randen (4×30, ca. elke ${SCREW_PITCH} mm). Zaag de achterwand daarna onderaan gelijk met de onderkant van de bodem.`,
    `Ladebakken: leg de zijkanten, schroef voorpaneel en achterpaneel ertussen (4,5×50). Let op: het achterpaneel is laag, de zijkant loopt schuin naar beneden. Meet de diagonalen (${fmt(diagLow)} mm onder, ${fmt(diagUp)} mm boven).`,
    `Leg de ladebodem (${n('drawerBottomLower')} of ${n('drawerBottomUpper')}) onder de bak en schroef 4×25 rondom, ca. elke ${SCREW_PITCH} mm. Lijm en schroef de verstijvingslatten (${n('batten')}) van onderaf vast op ${cabinet.low.batt.join(' en ')} mm (onder) en ${cabinet.up.batt.join(' en ')} mm (boven) van de voorkant.`,
    `Geleiders: monteer de kastdelen op de zijwanden. Onderkant onderste geleider op ${cabinet.low.zs} mm, bovenste op ${cabinet.up.zs} mm boven de onderkant van de kast, voorkant gelijk met de voorkant van de kast. Gebruik een mal. Onderste geleider ${cabinet.low.D} mm, bovenste ${cabinet.up.D} mm.`,
    'Monteer de ladedelen op de buitenzijde van de ladebakken: onderkant gelijk aan onderkant ladezijde, voorkant gelijk met de voorkant. Schuif de bakken in en controleer: loopt licht, zonder zwaaien, de schuine zijde raakt het plafond of de achterwand niet.',
    `Voorpanelen: ${GAP} mm afstandsplaatjes tussen de twee panelen. Klem eerst het onderste voorpaneel (${n('frontPanelLower')}) op de ladebak: onderkant gelijk met onderkant kast, zijkanten gelijk. Schroef van binnenuit 8 schroeven 4×30. Doe dit ook voor het bovenste (${n('frontPanelUpper')}).`,
    'Greepstangen: boor met de tekening Ø4,5 door voorpaneel en ladevoorkant, monteer met M4-bouten.',
    'Plaats het ladeblok in de inbouwruimte en zet het vast aan wand of knieschot. Afwerking (schuren, lak of olie) bij voorkeur vóór het monteren van het beslag.',
  ];
  const notes = [
    `Profiel: dit ontwerp gaat uit van ${FLAT_DEPTH} mm vlak plafond vanaf het voorpaneel, daarna ${fmt(ANG)}° schuin naar de vloer op ${IN.D} mm. Meet dit na in de inbouwruimte en geef afwijkingen door; alle schuine maten volgen daaruit.`,
    `Gewicht: een lege onderste lade weegt ca. ${wLow.toFixed(0)} kg, de bovenste ca. ${wUp.toFixed(0)} kg (multiplex ca. ${DENSITY} kg/m³). Met ${ASSUMED_CONTENTS_KG[0]} tot ${ASSUMED_CONTENTS_KG[1]} kg kleding komt de onderste op ${Math.round(wLow + ASSUMED_CONTENTS_KG[0])} tot ${Math.round(wLow + ASSUMED_CONTENTS_KG[1])} kg. Gebruik geleiders met een draagvermogen van minimaal 60 kg per paar.`,
    `Geleiderlengte: ${cabinet.low.D} mm (onder) en ${cabinet.up.D} mm (boven) zijn niet bij elke leverancier leverbaar. Pas dan slides.lengthLower en slides.lengthUpper in dimensions.json aan en genereer opnieuw. Langer dan ${maxSlideLength(cabinet.up.zs)} mm past er boven niet in (onder maximaal ${maxSlideLength(cabinet.low.zs)} mm).`,
    `De bovenste lade is een wig: voorin ${cabinet.up.Hf} mm hoog, achterin ${cabinet.up.hb} mm. Dat past bij een schuine achterkant, maar is minder ruim dan een rechte lade.`,
    'Draagvermogen van de bodem: 9 mm met latten. Voor zware inhoud een extra lat toevoegen.',
  ];
  return { steps, notes };
}

module.exports = { makeAssembly };
