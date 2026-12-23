'use strict';
/* Reference data: live parameters, trouble codes, service catalogue. */

// key: [label, unit, min, max, decimals, warnAbove, critAbove]
const PID = {
  '0D': ['Speed', 'km/h', 0, 180, 0], '0C': ['Engine speed', 'rpm', 0, 7000, 0, 5500, 6300], 'GPS': ['GPS speed', 'km/h', 0, 180, 0],
  '05': ['Coolant', '°C', 0, 130, 0, 105, 112], 'VBAT': ['Battery', 'V', 10, 16, 1], 'ECON': ['Economy now', 'km/L', 0, 40, 1],
  'FUEL': ['Fuel flow', 'L/h', 0, 20, 1], '04': ['Engine load', '%', 0, 100, 0, 90], '11': ['Throttle', '%', 0, 100, 0],
  '2F': ['Fuel level', '%', 0, 100, 0], 'BOOST': ['Boost', 'bar', -1, 2, 2, 1.6], '0F': ['Intake air', '°C', -10, 90, 0, 65, 80],
  '5C': ['Engine oil', '°C', 0, 150, 0, 120, 135], '46': ['Outside air', '°C', -10, 60, 0], '0B': ['Manifold pressure', 'kPa', 0, 255, 0],
  '10': ['Air flow', 'g/s', 0, 200, 1], '0E': ['Ignition timing', '°', -20, 60, 1], '06': ['Short trim B1', '%', -30, 30, 1],
  '07': ['Long trim B1', '%', -30, 30, 1], '08': ['Short trim B2', '%', -30, 30, 1], '09': ['Long trim B2', '%', -30, 30, 1],
  '42': ['ECU voltage', 'V', 10, 16, 1], '44': ['Target lambda', 'λ', 0, 2, 2], '43': ['Absolute load', '%', 0, 200, 0],
  '33': ['Air pressure', 'kPa', 50, 110, 0], '0A': ['Fuel pressure', 'kPa', 0, 765, 0], '23': ['Rail pressure', 'kPa', 0, 200000, 0],
  '59': ['Rail pressure', 'kPa', 0, 200000, 0], '22': ['Rail vs manifold', 'kPa', 0, 5000, 0], '2C': ['EGR command', '%', 0, 100, 0],
  '2E': ['EVAP purge', '%', 0, 100, 0], '3C': ['Catalyst B1', '°C', 0, 1000, 0, 850, 930], '3D': ['Catalyst B2', '°C', 0, 1000, 0, 850, 930],
  '3E': ['Catalyst B1 rear', '°C', 0, 1000, 0], '3F': ['Catalyst B2 rear', '°C', 0, 1000, 0], '45': ['Relative throttle', '%', 0, 100, 0],
  '47': ['Throttle B', '%', 0, 100, 0], '49': ['Accelerator pedal', '%', 0, 100, 0], '4A': ['Accelerator pedal E', '%', 0, 100, 0],
  '4C': ['Throttle command', '%', 0, 100, 0], '5A': ['Relative pedal', '%', 0, 100, 0], '5B': ['Hybrid battery', '%', 0, 100, 0],
  '5E': ['Fuel rate (ECU)', 'L/h', 0, 50, 1], '61': ['Torque demand', '%', -125, 125, 0], '62': ['Actual torque', '%', -125, 125, 0],
  '63': ['Reference torque', 'Nm', 0, 800, 0], '1F': ['Run time', 's', 0, 7200, 0], '21': ['Distance with lamp on', 'km', 0, 2000, 0],
  '31': ['Distance since clear', 'km', 0, 20000, 0], '30': ['Warm-ups since clear', '', 0, 255, 0], '4D': ['Time with lamp on', 'min', 0, 5000, 0],
  '4E': ['Time since clear', 'min', 0, 50000, 0], '52': ['Ethanol', '%', 0, 100, 0], 'A6': ['Odometer (ECU)', 'km', 0, 500000, 0]
};
const DERIVED = { VBAT: [], ECON: ['0D'], FUEL: ['0C'], BOOST: ['0B'], GPS: [] };

const DTC = {
  P0010: 'Intake cam timing actuator circuit, bank 1', P0011: 'Intake cam timing over-advanced, bank 1', P0012: 'Intake cam timing over-retarded, bank 1',
  P0014: 'Exhaust cam timing over-advanced, bank 1', P0016: 'Crankshaft and camshaft out of step, bank 1', P0030: 'Oxygen sensor heater circuit, bank 1 sensor 1',
  P0036: 'Oxygen sensor heater circuit, bank 1 sensor 2', P0087: 'Fuel rail pressure too low', P0088: 'Fuel rail pressure too high', P0089: 'Fuel pressure regulator performance',
  P0093: 'Large fuel system leak', P0100: 'Air flow sensor circuit', P0101: 'Air flow sensor reading out of range', P0102: 'Air flow sensor signal low', P0103: 'Air flow sensor signal high',
  P0105: 'Manifold pressure sensor circuit', P0106: 'Manifold pressure sensor out of range', P0107: 'Manifold pressure sensor signal low', P0108: 'Manifold pressure sensor signal high',
  P0110: 'Intake air temperature sensor circuit', P0111: 'Intake air temperature out of range', P0112: 'Intake air temperature signal low', P0113: 'Intake air temperature signal high',
  P0115: 'Coolant temperature sensor circuit', P0116: 'Coolant temperature out of range', P0117: 'Coolant temperature signal low', P0118: 'Coolant temperature signal high',
  P0120: 'Throttle position sensor circuit', P0121: 'Throttle position out of range', P0122: 'Throttle position signal low', P0123: 'Throttle position signal high',
  P0125: 'Coolant too cold for closed-loop fuel control', P0128: 'Engine warms up too slowly (thermostat)', P0171: 'Fuel mixture too lean, bank 1', P0172: 'Fuel mixture too rich, bank 1',
  P0174: 'Fuel mixture too lean, bank 2', P0175: 'Fuel mixture too rich, bank 2', P0180: 'Fuel temperature sensor circuit', P0190: 'Fuel rail pressure sensor circuit',
  P0191: 'Fuel rail pressure sensor out of range', P0192: 'Fuel rail pressure signal low', P0193: 'Fuel rail pressure signal high', P0217: 'Engine overheating',
  P0218: 'Transmission overheating', P0219: 'Engine over-speed', P0221: 'Throttle position sensor B out of range', P0222: 'Throttle position sensor B signal low', P0223: 'Throttle position sensor B signal high',
  P0230: 'Fuel pump primary circuit', P0234: 'Turbo overboost', P0235: 'Boost pressure sensor circuit', P0236: 'Boost pressure sensor out of range', P0238: 'Boost pressure signal high',
  P0243: 'Turbo wastegate solenoid circuit', P0299: 'Turbo underboost', P0300: 'Random or multiple cylinder misfire', P0325: 'Knock sensor circuit, bank 1', P0327: 'Knock sensor signal low, bank 1',
  P0335: 'Crankshaft position sensor circuit', P0336: 'Crankshaft position signal out of range', P0340: 'Camshaft position sensor circuit, bank 1', P0341: 'Camshaft position signal out of range',
  P0380: 'Glow plug circuit', P0400: 'EGR flow fault', P0401: 'EGR flow too low', P0402: 'EGR flow too high', P0403: 'EGR control circuit', P0404: 'EGR control out of range',
  P0405: 'EGR position sensor signal low', P0406: 'EGR position sensor signal high', P0410: 'Secondary air injection fault', P0420: 'Catalyst efficiency low, bank 1', P0430: 'Catalyst efficiency low, bank 2',
  P0440: 'EVAP system fault', P0441: 'EVAP purge flow incorrect', P0442: 'Small EVAP leak', P0443: 'EVAP purge valve circuit', P0446: 'EVAP vent control circuit', P0451: 'EVAP pressure sensor out of range',
  P0455: 'Large EVAP leak (often the fuel cap)', P0456: 'Very small EVAP leak', P0460: 'Fuel level sensor circuit', P0461: 'Fuel level sensor out of range', P0480: 'Cooling fan 1 control circuit', P0481: 'Cooling fan 2 control circuit',
  P0500: 'Vehicle speed sensor', P0501: 'Vehicle speed sensor out of range', P0504: 'Brake switch signals disagree', P0505: 'Idle control system', P0506: 'Idle speed lower than expected', P0507: 'Idle speed higher than expected',
  P0520: 'Oil pressure sensor circuit', P0521: 'Oil pressure sensor out of range', P0522: 'Oil pressure signal low', P0524: 'Engine oil pressure too low', P0560: 'System voltage', P0562: 'System voltage low', P0563: 'System voltage high',
  P0571: 'Brake switch circuit', P0600: 'Control unit communication link', P0601: 'Engine control unit memory checksum', P0602: 'Engine control unit programming', P0604: 'Engine control unit RAM', P0605: 'Engine control unit ROM',
  P0606: 'Engine control unit processor', P0620: 'Alternator control circuit', P0627: 'Fuel pump control circuit', P0638: 'Throttle actuator out of range', P0641: 'Sensor reference voltage A', P0651: 'Sensor reference voltage B',
  P0700: 'Transmission control system fault', P0705: 'Gear selector position sensor', P0715: 'Transmission input speed sensor', P0720: 'Transmission output speed sensor', P0730: 'Incorrect gear ratio',
  P0740: 'Torque converter clutch circuit', P0741: 'Torque converter clutch stuck off', P0750: 'Shift solenoid A', P0755: 'Shift solenoid B', P0850: 'Park/neutral switch circuit',
  P1000: 'Manufacturer code: readiness checks not complete on some makes', P2002: 'Particulate filter efficiency low, bank 1', P2096: 'Mixture too lean after catalyst, bank 1', P2097: 'Mixture too rich after catalyst, bank 1',
  P2100: 'Throttle motor circuit open', P2101: 'Throttle motor out of range', P2111: 'Throttle stuck open', P2112: 'Throttle stuck closed', P2119: 'Throttle body out of range', P2122: 'Pedal position sensor D signal low',
  P2127: 'Pedal position sensor E signal low', P2135: 'Throttle sensors A and B disagree', P2138: 'Pedal sensors D and E disagree', P2177: 'Mixture too lean off idle, bank 1', P2187: 'Mixture too lean at idle, bank 1', P2188: 'Mixture too rich at idle, bank 1',
  P2195: 'Oxygen sensor stuck lean, bank 1 sensor 1', P2196: 'Oxygen sensor stuck rich, bank 1 sensor 1', P2263: 'Turbo boost system performance', P242F: 'Particulate filter ash full', P2452: 'Particulate filter pressure sensor',
  P2453: 'Particulate filter pressure out of range', P2463: 'Particulate filter soot build-up', P20EE: 'NOx catalyst (SCR) efficiency low', P204F: 'DEF / AdBlue system performance', P0AA6: 'Hybrid battery voltage isolation fault', P0A80: 'Hybrid battery pack needs replacing',
  C0035: 'Left front wheel speed sensor', C0040: 'Right front wheel speed sensor', C0045: 'Left rear wheel speed sensor', C0050: 'Right rear wheel speed sensor',
  U0001: 'High-speed CAN bus', U0073: 'CAN bus off', U0100: 'Lost contact with the engine control unit', U0101: 'Lost contact with the transmission control unit', U0121: 'Lost contact with the ABS control unit',
  U0140: 'Lost contact with the body control unit', U0151: 'Lost contact with the airbag control unit', U0155: 'Lost contact with the instrument cluster'
};
(function () {
  const p = n => String(n).padStart(2, '0');
  for (let c = 1; c <= 12; c++) {
    DTC['P02' + p(c)] = 'Injector circuit, cylinder ' + c;
    DTC['P03' + p(c)] = 'Misfire, cylinder ' + c;
    DTC['P035' + (c < 10 ? c : 'ABC'[c - 10])] = 'Ignition coil ' + 'ABCDEFGHIJKL'[c - 1] + ' circuit';
  }
  const o2 = ['circuit', 'signal low', 'signal high', 'slow response', 'no activity', 'heater circuit'];
  [[130, 1, 1], [136, 1, 2], [142, 1, 3], [150, 2, 1], [156, 2, 2], [162, 2, 3]].forEach(([b, bank, s]) =>
    o2.forEach((t, i) => { DTC['P0' + (b + i)] = `Oxygen sensor ${t}, bank ${bank} sensor ${s}`; }));
  for (let c = 1; c <= 8; c++) DTC['P067' + c] = 'Glow plug circuit, cylinder ' + c;
})();
function dtcText(c) {
  if (DTC[c]) return DTC[c];
  if (/^[PCBU][13]/.test(c) && !/^P3[4-9A-F]/.test(c)) return 'Manufacturer-specific code. Look it up for your make and model.';
  return { P: 'Engine or transmission code', C: 'Chassis code', B: 'Body code', U: 'Network communication code' }[c[0]] + '. Look it up for your make and model.';
}
/** [level, advice] where level is crit, warn or info. */
function dtcAdvice(c) {
  if (/^P0(217|218|524)$/.test(c)) return ['crit', 'Stop the engine as soon as it is safe. Driving on can destroy it.'];
  if (/^P03(0[0-9]|1[0-2])$/.test(c)) return ['crit', 'If the engine lamp is flashing, stop driving hard: a misfire can ruin the catalyst. Usual suspects: spark plug, coil, injector.'];
  if (/^P0(087|093)$|^P21(11|12)$|^U0100$|^P0AA6$/.test(c)) return ['crit', 'Have it checked before driving further.'];
  if (/^P017[14]$|^P2(177|187|096)$/.test(c)) return ['warn', 'Usual suspects: an air leak after the filter, a dirty air flow sensor, or weak fuel pressure.'];
  if (/^P017[25]$|^P2188$/.test(c)) return ['warn', 'Usual suspects: clogged air filter, leaking injector, or a bad oxygen sensor.'];
  if (/^P04[23]0$/.test(c)) return ['warn', 'Fix any misfire or mixture code first. The oxygen sensors are cheaper to rule out than the catalyst.'];
  if (/^P04(4|5)/.test(c)) return ['info', 'Tighten or replace the fuel cap first, then clear the code and see if it returns.'];
  if (/^P0128$|^P011|^P0125$/.test(c)) return ['warn', 'Check coolant level when cold, then the thermostat and the temperature sensor.'];
  if (/^P01(3|4|5|6)|^P003/.test(c)) return ['info', 'Check the sensor connector and for exhaust leaks before replacing the sensor.'];
  if (/^P010/.test(c)) return ['warn', 'Check the air filter, intake pipe and sensor connector. The sensor often only needs cleaning.'];
  if (/^P056|^P0620$/.test(c)) return ['warn', 'Test the battery and alternator, and check the terminals.'];
  if (/^P04(0)|^P20|^P24/.test(c)) return ['warn', 'Common after many short city trips. A steady 20-minute highway run can help a clogged filter.'];
  if (/^P07|^P08/.test(c)) return ['warn', 'Check the transmission fluid, and avoid hard driving until it is looked at.'];
  return ['warn', 'Note when it happens, and check the wiring and connector for that part first.'];
}
const ECU = { '7E8': 'Engine', '7E9': 'Transmission', '7EA': 'Module 3', '7EB': 'Module 4', '18DAF110': 'Engine', '18DAF118': 'Transmission', '10': 'Engine', '11': 'Engine', '18': 'Transmission' };

/* Service catalogue: [name, group, every km, every months, who]. who: letters of
   c car, b bike, p petrol-type engine, d diesel, g CNG/LPG, e electric or hybrid; blank = everyone. */
const CATALOG = [
  ['Engine oil', 'Engine', 10000, 12, 'cpdg'], ['Oil filter', 'Engine', 10000, 12, 'cpdg'], ['Engine oil', 'Engine', 3000, 6, 'bpg'], ['Air filter', 'Engine', 20000, 24, 'cpdg'], ['Air filter', 'Engine', 12000, 12, 'bpg'],
  ['Spark plugs', 'Engine', 40000, 48, 'cpg'], ['Spark plug', 'Engine', 12000, 24, 'bpg'], ['Fuel filter', 'Engine', 40000, 48, 'pg'], ['Fuel filter', 'Engine', 20000, 24, 'd'], ['Coolant', 'Engine', 40000, 36, 'cpdg'],
  ['Timing belt', 'Engine', 100000, 72, 'cpdg'], ['Drive belt', 'Engine', 60000, 48, 'cpdg'], ['Valve clearance', 'Engine', 12000, 24, 'bpg'], ['Throttle body cleaning', 'Engine', 30000, 36, 'cpg'], ['DEF / AdBlue top-up', 'Engine', 8000, 0, 'd'],
  ['Brake pads check', 'Brakes', 10000, 12, 'c'], ['Brake pads check', 'Brakes', 5000, 6, 'b'], ['Brake fluid', 'Brakes', 40000, 24, ''], ['Rear brake shoes', 'Brakes', 40000, 0, 'c'], ['Brake disc check', 'Brakes', 40000, 0, ''],
  ['Tyre rotation', 'Tyres', 10000, 0, 'c'], ['Wheel alignment and balancing', 'Tyres', 10000, 12, 'c'], ['Tyre pressure', 'Tyres', 0, 1, ''], ['New tyres', 'Tyres', 50000, 60, 'c'], ['New tyres', 'Tyres', 20000, 48, 'b'],
  ['Clutch check', 'Drivetrain', 40000, 0, 'cpdg'], ['Manual gearbox oil', 'Drivetrain', 60000, 48, 'cpdg'], ['Automatic transmission fluid', 'Drivetrain', 60000, 48, 'cpdg'], ['Chain clean and lube', 'Drivetrain', 500, 1, 'b'], ['Chain and sprockets', 'Drivetrain', 25000, 0, 'b'],
  ['12 V battery', 'Electrical', 0, 48, ''], ['Battery terminals check', 'Electrical', 0, 6, ''], ['Lights check', 'Electrical', 0, 3, ''], ['High-voltage battery health check', 'Electrical', 20000, 12, 'e'], ['Charging cable and port check', 'Electrical', 0, 6, 'e'],
  ['Cabin air filter', 'Comfort', 15000, 12, 'c'], ['AC service', 'Comfort', 0, 12, 'c'], ['Wiper blades', 'Comfort', 0, 12, 'c'], ['Suspension check', 'Chassis', 20000, 24, ''], ['Fork oil', 'Chassis', 20000, 24, 'b'], ['Underbody and rust check', 'Chassis', 0, 12, 'c'],
  ['CNG cylinder pressure test', 'CNG / LPG', 0, 36, 'g'], ['CNG filter', 'CNG / LPG', 20000, 24, 'g'], ['CNG leak check', 'CNG / LPG', 10000, 12, 'g'],
  ['Insurance renewal', 'Papers', 0, 12, ''], ['PUC certificate', 'Papers', 0, 12, 'pdg'], ['Road tax', 'Papers', 0, 0, ''], ['Registration (RC) renewal', 'Papers', 0, 180, ''], ['FASTag KYC and balance', 'Papers', 0, 3, 'c'], ['Annual free service', 'Papers', 0, 12, '']
];
const KITS = [
  ['Regular service', ['Engine oil', 'Oil filter', 'Air filter', 'Cabin air filter', 'Brake pads check']],
  ['Papers', ['Insurance renewal', 'PUC certificate', 'FASTag KYC and balance']],
  ['Brakes and tyres', ['Brake pads check', 'Brake fluid', 'Tyre rotation', 'Wheel alignment and balancing', 'Tyre pressure']],
  ['Monsoon ready', ['Wiper blades', 'Battery terminals check', 'Lights check', 'Underbody and rust check', 'Tyre pressure']],
  ['Bike care', ['Chain clean and lube', 'Spark plug', 'Valve clearance', 'Fork oil']],
  ['CNG safety', ['CNG cylinder pressure test', 'CNG filter', 'CNG leak check']],
  ['Electric', ['High-voltage battery health check', 'Charging cable and port check', 'Coolant']]
];
