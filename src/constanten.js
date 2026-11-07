'use strict';
// Vaste ontwerpkeuzes (mm tenzij anders vermeld). Maten die de gebruiker kiest staan in maten.json.

const DIKTE = 18; // dikte "dikke" multiplex
const DIKTE_9 = 9; // dikte "dunne" multiplex (achterwand, ladebodems)

const ZIJ_SPELING = 2; // speling per zijkant tussen kast en inbouwruimte
const HOOGTE_SPELING = 2; // totale speling in de hoogte (1 mm onder, 1 mm boven)
const ACHTERWAND_SPELING = 3; // achterwand ligt zoveel onder het plafond
const VOEG = 3; // voeg tussen de twee voorpanelen

const GELEIDER_HOOGTE = 45; // hoogte van een kogelgeleider
const LADE_SPELING_ONDER = 10; // lade-onderkant boven de kastbodem / het schot
const LADE_SPELING_BOVEN = 21; // aanname uit het oorspronkelijke ontwerp
const LADE_HOOGTEVERLIES = LADE_SPELING_ONDER + LADE_SPELING_BOVEN; // ladebak is zoveel lager dan het vak
const LADE_ZIJ_SPELING = 10; // speling tussen ladezijde en de schuine achterwand

const GREEP_HART = 160; // hartafstand greepstang
const SCHROEF_STEEK = 150; // ca. afstand tussen schroeven langs een rand

const DICHTHEID = 680; // kg/m³ multiplex
const AANGENOMEN_INHOUD_KG = [10, 20]; // aangenomen gewicht kleding in een lade (laag, hoog)

module.exports = {
  DIKTE,
  DIKTE_9,
  ZIJ_SPELING,
  HOOGTE_SPELING,
  ACHTERWAND_SPELING,
  VOEG,
  GELEIDER_HOOGTE,
  LADE_SPELING_ONDER,
  LADE_SPELING_BOVEN,
  LADE_HOOGTEVERLIES,
  LADE_ZIJ_SPELING,
  GREEP_HART,
  SCHROEF_STEEK,
  DICHTHEID,
  AANGENOMEN_INHOUD_KG,
};
