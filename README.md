# GaadiPulse: Free ELM327 OBD2 Car Scanner App for Android, Made for India

**[Website](https://busykya.github.io/GaadiPulse/)** · [Install](#get-started) · [FAQ](#faq)


**Your car's dashboard, mechanic's scanner and service diary in one Android app.** Plug an ELM327 OBD-II adapter into your car, connect your phone, and see what the engine is doing, why the warning lamp is on, what each trip cost and which service is due next.

Built with Indian drivers in mind: ₹, km/L, CNG + petrol cars, PUC, insurance and FASTag reminders. No account, no ads, and your data stays on your phone.

<p>
<img src="docs/home.png" width="19%" alt="Home screen with number plate and what needs attention">
<img src="docs/live.png" width="19%" alt="Live speed and engine dial with gauges">
<img src="docs/drive.png" width="19%" alt="Drive mode with speed, music and shortcuts">
<img src="docs/scan.png" width="19%" alt="Trouble codes with explanations">
<img src="docs/trip.png" width="19%" alt="Trip route and statistics">
<img src="docs/care.png" width="19%" alt="Service schedule with overdue items">
<img src="docs/fuel.png" width="19%" alt="Fuel economy and spending charts">
</p>

*Screens show the built-in demo car and sample data.*

> **Status: version 1.4.1, early release.** The adapter engine is tested against a demo car and an independent ELM327 emulator. It has not yet been proven on real phones, adapters and cars. Reports are welcome in [Issues](../../issues).

## What it offers

### Home at a glance
- Your number plate up front: white for petrol, diesel and CNG, green for electric.
- Three lamps show whether the engine, service or papers need attention: green is fine, amber means look at it, red means act.
- One tap to add fuel, service, an expense or a trip.

### Drive mode
One uncluttered screen with large buttons for a phone mount, tablet or Android head unit, upright or sideways.
- Big speed from the car, or from the phone's GPS when no adapter is connected, with direction and clock.
- Tap to set a speed limit. The screen turns red and warns you above it, aloud if you like.
- Music keys and volume for whichever player you use, and music that gets louder with speed: off, low, medium or high.
- Assistant button for the voice assistant your phone uses, such as Gemini.
- Live traffic and turn-by-turn directions in Google Maps, with your speed floating on top if you allow it.
- YouTube and other video apps open only when the vehicle is standing still.
- Sound button for your phone's own equaliser, including Dolby Atmos on phones that have it.
- Spoken warnings that dip the music and can be made +3, +6 or +9 dB louder.
- A lock that stops accidental taps. Hold to unlock. SOS always works.
- One-tap navigation in your maps app, calls to favourite people, and shortcuts to up to 8 apps.
- SOS: call 112, or prepare a message with your location for your emergency contact. You press call or send yourself.
- Can open at start, or replace the home screen on a tablet that stays in the car.

![Drive mode sideways](docs/drive-landscape.png)

### Live dashboard
- Large speed and rpm dial, plus gauges you choose from about 45 standard readings: coolant, battery, fuel flow, engine load, boost and more. Your car decides which are available.
- Colour warnings, and a sound alert for overheating, a battery that is not charging, or your own speed limit.
- Windscreen (HUD) view, and a 0–60 / 0–100 km/h timer for closed roads.
- Custom sensors for values specific to your car maker.

### Trouble code scan
- Reads confirmed, pending and permanent codes, and explains common ones in plain words with likely causes.
- Shows engine conditions when the fault was stored, emission self-tests, the VIN and adapter details.
- Ask an AI app: hands the codes and your model to Gemini or any app you choose, without the VIN or number plate.
- Clears codes after you confirm. It refuses while the engine is running.
- Code lookup works without an adapter. The command terminal only allows reading.

### Trips
- Records by itself while the adapter is connected and the engine runs, including with the screen off. GPS-only trips can be started by hand.
- Route coloured by speed, idling, hard braking, and estimated fuel and cost.
- Find my car, business trip tag, and CSV export.

### Pick your vehicle from a list
- 77 brand entries and about 950 models sold in India: cars, bikes and scooters in petrol, diesel, CNG, hybrid and electric.
- Choose brand, then model, engine and variant. Each list follows from the one before, and the fuel and engine size fill in for you.
- Models are grouped as on sale, expected soon, and older ones still on the road. Anything missing can be typed in.

<img src="docs/vehicle.png" width="24%" alt="Choosing brand, model, engine and variant"> <img src="docs/costs.png" width="24%" alt="Running cost by type"> <img src="docs/papers.png" width="24%" alt="Papers with expiry dates">

### Running cost
- Add tolls, parking, fines, cleaning, EMI and other expenses beside fuel and service.
- See where the last 12 months of money went, and the full cost per km.

### Papers
- Keep photos of the RC, insurance, PUC, licence and more, with reminders 30 days, 7 days and on the day they expire.
- Photos stay in the app's private storage and are left out of cloud backup.

### Service
- Reminders by distance, date, or whichever comes first.
- Ready-made items for cars, bikes, CNG and electric vehicles, plus PUC, insurance and road tax.
- Service history with costs, and a printable PDF report.

### Fuel and charging
- True full-tank mileage, cost per km and monthly spending.
- Petrol, diesel, CNG, LPG, hybrid and electric, with separate figures for dual-fuel cars.
- CSV import with column matching, for logs from other apps.

### Made to be easy to read
Highway-signboard colours with strong contrast, dark and light themes, and two larger text sizes. Works upright or sideways. Main screens are available in Hindi and Marathi. Festive lights appear around Christmas, New Year and Diwali, and can be switched off.

<img src="docs/light.png" width="24%" alt="Light theme"> <img src="docs/hindi.png" width="24%" alt="Hindi">

## Get started

You need Android 8.0 or newer. For car data you also need an ELM327-compatible adapter (Bluetooth, Bluetooth LE or Wi-Fi).

1. Download [`download/GaadiPulse.apk`](download/GaadiPulse.apk), open it on the phone and allow the install.
2. Add your vehicle. Tap **Try demo car** to explore without an adapter.
3. Plug the adapter into the OBD port and switch the ignition on.
4. Tap **Connect**, then **Search**, and choose the adapter. If asked for a PIN, try 1234 or 0000.

For a Wi-Fi adapter, join its Wi-Fi network first, then use **Connect over Wi-Fi**. The usual address is 192.168.0.10, port 35000.

## Good to know
- Most cars sold in India from about 2010 speak OBD-II; earlier ones vary. Bikes need a 6-pin to OBD-II cable.
- Fuel use from the adapter is an estimate. Correct it against a full-tank fill in the vehicle's settings.
- Clearing a code does not repair the fault. The scan covers what the car reports through standard OBD-II, so airbag and ABS faults may not appear.
- The vehicle list was compiled in December 2026 from public launch lists and general knowledge. Variant names change often, so check them against your papers. [Tell us](../../issues) about mistakes; the list is in `app/src/main/assets/vehicles.js`.
- Service intervals are typical values. Your owner's manual is the authority.
- SOS is not automatic crash detection and does not replace calling 112.
- Set the phone up before you drive, and do not operate it while driving.

## Privacy
There is no account, tracking or server. The network permission is used only to reach a Wi-Fi adapter. Location is used for trips, GPS speed and the SOS message. The list of installed apps is read only to let you choose shortcuts, and never leaves the phone. The app never asks for access to your messages, notifications or screen content. The floating speed needs permission to display over other apps, also off unless you turn it on. Maps, the assistant, video and AI apps are separate apps with their own privacy terms. Backups are files you save yourself, and Android's own backup may include app data if you have it switched on.

## What to expect in future
These are plans, not promises, and the order may change with feedback.

**Next: make it dependable**
- Testing on real phones, cars and adapters, with a list of those confirmed to work
- Connection fixes for low-cost clone adapters
- More trouble code explanations

**Later: more useful every day**
- Automatic crash alert, only once it is proven reliable
- Weather on the way
- Street map behind trip routes
- Photos of bills in the service history
- Home screen widgets
- Complete Hindi and Marathi, then more Indian languages
- Ready-made sensor sets for popular Indian cars

**Exploring**
- Reading pump and bill amounts from a photo
- Android Auto
- Sharing a vehicle with family
- Google Play release

Have a request? Open an [issue](../../issues) with your car, phone and adapter names.

## For developers

| Folder | What is inside |
|---|---|
| `app/src/main/java/app/gaadipulse/obd` | ELM327 protocol, polling, diagnostics, demo car |
| `app/src/main/java/app/gaadipulse/trip` | Trip recorder |
| `app/src/main/java/app/gaadipulse/android` | Bluetooth, BLE and Wi-Fi links, background service, reminders |
| `app/src/main/assets` | Interface in plain HTML, CSS and JavaScript |
| `tests` | Engine tests and interface tests |

**Build on Ubuntu:** install the packages listed in `build.sh`, then run `KEYSTORE_PASS=your-password ./build.sh`. It creates a signing key in `signing/` if there is none. That folder is ignored by Git; keep it private and backed up, because updates must use the same key.

**Android Studio:** open the folder. The Gradle files are included but have not been run yet.

## Credits
Barlow typeface, under the [SIL Open Font License](app/src/main/assets/fonts/OFL.txt). ELM327 is a trademark of its owner. This project is independent and not affiliated with any adapter or vehicle maker.

## FAQ

**Which adapter do I need?**
An ELM327-compatible OBD-II adapter with Bluetooth, Bluetooth LE or Wi-Fi. Many features also work without one.

**Will it work with my car?**
Most cars sold in India from about 2010 support OBD-II; earlier ones vary. Bikes need a 6-pin to OBD-II cable. The app is an early release and has not been proven on real cars yet.

**Is GaadiPulse on Google Play?**
Not yet. Download the APK from GitHub. It needs Android 8.0 or newer.

**Does it send my data anywhere?**
There is no account, tracking or server. Your data stays on your phone, apart from any Android backup you have switched on.
