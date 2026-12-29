// The motors. To add one, add an entry. All motor names live here, so a sponsor's names can be swapped in later.
// climb: climb rate at full power (m/s). torque: how hard it leans you to one side under power (degrees).
// heft: how heavy it is. 0 is the Leafblower; each +1 flies the wing 6% faster and makes it 7% slower to respond, and -1 the reverse.
// opensAt: career points that open it (leave out for open from the start).
// look: cage radius (m), hoop, tank and engine colors, blades, and their tip color.
Object.assign(GEAR.motors, {
  espresso: { name: 'The Espresso', level: 'Light', blurb: 'Tiny, smooth and barely there. So is the climb.', climb: 2.7, torque: 2, heft: -1, look: { cage: 0.76, hoop: '#ee7fa4', tank: '#fbf0d9', engine: '#7a5b4c', blades: 2, tip: '#fbf0d9' } },
  leafblower: { name: 'The Leafblower', level: 'All-rounder', blurb: 'Does everything fine. Sounds like Saturday morning.', climb: 3.6, torque: 5, heft: 0, look: { cage: 0.86, hoop: '#fbf0d9', tank: '#fbf0d9', engine: '#d9573f', blades: 2, tip: '#d9573f' } },
  complaint: { name: 'The Noise Complaint', level: 'Big power', blurb: 'Climbs like a rumor. Pulls to one side the whole way.', opensAt: 12000, climb: 5.4, torque: 8.5, heft: 1, look: { cage: 0.95, hoop: '#f2b632', tank: '#d9573f', engine: '#2b3350', blades: 3, tip: '#f2b632' } }
});
