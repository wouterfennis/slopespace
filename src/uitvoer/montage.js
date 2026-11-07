'use strict';
const { DICHTHEID, AANGENOMEN_INHOUD_KG, SCHROEF_STEEK, VOEG } = require('../constanten');
const { fmt } = require('../util');

// Montagestappen en aandachtspunten als tekstregels. Onderdeelnummers komen uit het model (nr).
function maakMontage({ cfg, model, gewicht }) {
  const { IN, VLAK } = cfg;
  const { ANG, BEVEL, maxGeleiderLengte, kast, rowsAt, nr } = model;
  const { wLow, wUp } = gewicht;
  const n = (id) => nr(id);
  const diagCar = Math.hypot(kast.W, kast.H),
    diagLow = Math.hypot(kast.boxW, kast.low.D),
    diagUp = Math.hypot(kast.boxW, kast.up.D);
  const steps = [
    `Zagen: volg de plaatindeling. De zijwanden (${n('zijwand')}) en bovenste ladezijden (${n('ladezijdeBoven')}) zijn trapezia/vijfhoeken die als paar uit één rechthoek komen: zaag eerst de rechte lijnen, dan de schuine lijn tussen de twee stukken. Schrijf het onderdeelnummer op elk stuk.`,
    `Afschuinen: zaag de achterkant van bodem (${n('bodem')}), tussenschot (${n('tussenschot')}) en bovenblad (${n('bovenblad')}) met het zaagblad ${fmt(BEVEL)}° gekanteld, zodat de lange zijde onderaan zit (zie maten in de tekening). De schuine achterwand ligt hier straks vlak tegenaan.`,
    'Voorboren: boor alle gaten voor (zie onderdelentekeningen). Kopse gaten Ø3,5 / Ø3,0, doorgangsgaten Ø4,5 / Ø5,5 met verzinkboor.',
    `Kast: leg de bodem (${n('bodem')}) plat op een vlakke vloer, afschuining naar achteren. Zet de zijwanden (${n('zijwand')}) rechtop aan weerszijden: onderkanten gelijk, voorkanten gelijk, de schuine kant naar achteren. Schroef 5×60 (${rowsAt(9).length} per hoek). Laat een helper ondersteunen.`,
    `Zet het tussenschot (${n('tussenschot')}) op een afstandsblok van ${kast.compLow} mm boven de bodem, voorkanten gelijk, en schroef vast (${rowsAt((kast.shelf0 + kast.shelf1) / 2).length} per hoek). Zet daarna het bovenblad (${n('bovenblad')}) op een blok van ${kast.compUp} mm boven het tussenschot en schroef vast (${rowsAt(kast.H - 9).length} per hoek).`,
    `Haaksheid: meet de diagonalen aan de voorzijde (${fmt(diagCar)} mm bij ${kast.W} × ${kast.H}), verschil maximaal 1 mm. Schroef daarna de twee achterwand-helften (${n('achterwand')}) vast op de schuine randen (4×30, ca. elke ${SCHROEF_STEEK} mm). Zaag de achterwand daarna onderaan gelijk met de onderkant van de bodem.`,
    `Ladebakken: leg de zijkanten, schroef voorpaneel en achterpaneel ertussen (4,5×50). Let op: het achterpaneel is laag, de zijkant loopt schuin naar beneden. Meet de diagonalen (${fmt(diagLow)} mm onder, ${fmt(diagUp)} mm boven).`,
    `Leg de ladebodem (${n('ladebodemOnder')} of ${n('ladebodemBoven')}) onder de bak en schroef 4×25 rondom, ca. elke ${SCHROEF_STEEK} mm. Lijm en schroef de verstijvingslatten (${n('lat')}) van onderaf vast op ${kast.low.batt.join(' en ')} mm (onder) en ${kast.up.batt.join(' en ')} mm (boven) van de voorkant.`,
    `Geleiders: monteer de kastdelen op de zijwanden. Onderkant onderste geleider op ${kast.low.zs} mm, bovenste op ${kast.up.zs} mm boven de onderkant van de kast, voorkant gelijk met de voorkant van de kast. Gebruik een mal. Onderste geleider ${kast.low.D} mm, bovenste ${kast.up.D} mm.`,
    'Monteer de ladedelen op de buitenzijde van de ladebakken: onderkant gelijk aan onderkant ladezijde, voorkant gelijk met de voorkant. Schuif de bakken in en controleer: loopt licht, zonder zwaaien, de schuine zijde raakt het plafond of de achterwand niet.',
    `Voorpanelen: ${VOEG} mm afstandsplaatjes tussen de twee panelen. Klem eerst het onderste voorpaneel (${n('voorpaneelOnder')}) op de ladebak: onderkant gelijk met onderkant kast, zijkanten gelijk. Schroef van binnenuit 8 schroeven 4×30. Doe dit ook voor het bovenste (${n('voorpaneelBoven')}).`,
    'Greepstangen: boor met de tekening Ø4,5 door voorpaneel en ladevoorkant, monteer met M4-bouten.',
    'Plaats het ladeblok in de inbouwruimte en zet het vast aan wand of knieschot. Afwerking (schuren, lak of olie) bij voorkeur vóór het monteren van het beslag.',
  ];
  const notes = [
    `Profiel: dit ontwerp gaat uit van ${VLAK} mm vlak plafond vanaf het voorpaneel, daarna ${fmt(ANG)}° schuin naar de vloer op ${IN.D} mm. Meet dit na in de inbouwruimte en geef afwijkingen door; alle schuine maten volgen daaruit.`,
    `Gewicht: een lege onderste lade weegt ca. ${wLow.toFixed(0)} kg, de bovenste ca. ${wUp.toFixed(0)} kg (multiplex ca. ${DICHTHEID} kg/m³). Met ${AANGENOMEN_INHOUD_KG[0]} tot ${AANGENOMEN_INHOUD_KG[1]} kg kleding komt de onderste op ${Math.round(wLow + AANGENOMEN_INHOUD_KG[0])} tot ${Math.round(wLow + AANGENOMEN_INHOUD_KG[1])} kg. Gebruik geleiders met een draagvermogen van minimaal 60 kg per paar.`,
    `Geleiderlengte: ${kast.low.D} mm (onder) en ${kast.up.D} mm (boven) zijn niet bij elke leverancier leverbaar. Pas dan geleiders.lengteOnder en geleiders.lengteBoven in maten.json aan en genereer opnieuw. Langer dan ${maxGeleiderLengte(kast.up.zs)} mm past er boven niet in (onder maximaal ${maxGeleiderLengte(kast.low.zs)} mm).`,
    `De bovenste lade is een wig: voorin ${kast.up.Hf} mm hoog, achterin ${kast.up.hb} mm. Dat past bij een schuine achterkant, maar is minder ruim dan een rechte lade.`,
    'Draagvermogen van de bodem: 9 mm met latten. Voor zware inhoud een extra lat toevoegen.',
  ];
  return { steps, notes };
}

module.exports = { maakMontage };
