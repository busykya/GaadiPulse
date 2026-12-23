'use strict';
/* Vehicles sold in India. Checked against launch lists of December 2026.
   Line:  Model | engines | variants        Prefix: "~" announced or expected, "-" no longer sold new.
   Engine: label:fuel+cc   p petrol, d diesel, g CNG + petrol, l LPG + petrol, h hybrid, v plug-in hybrid, e electric.
   Expected models carry an engine only when it is known. */
const VEHICLES_AS_OF = 'December 2026';
const CARS = `
#Maruti Suzuki
Alto K10|1.0 Petrol:p998;1.0 CNG:g998|Std,LXi,VXi,VXi+
S-Presso|1.0 Petrol:p998;1.0 CNG:g998|Std,LXi,VXi,VXi+
Celerio|1.0 Petrol:p998;1.0 CNG:g998|LXi,VXi,ZXi,ZXi+
Wagon R|1.0 Petrol:p998;1.0 CNG:g998;1.2 Petrol:p1197|LXi,VXi,ZXi,ZXi+
Swift|1.2 Petrol:p1197;1.2 CNG:g1197|LXi,VXi,VXi (O),ZXi,ZXi+
Dzire|1.2 Petrol:p1197;1.2 CNG:g1197|LXi,VXi,ZXi,ZXi+
Baleno|1.2 Petrol:p1197;1.2 CNG:g1197|Sigma,Delta,Zeta,Alpha
Ignis|1.2 Petrol:p1197|Sigma,Delta,Zeta,Alpha
Fronx|1.2 Petrol:p1197;1.0 Turbo:p998;1.2 CNG:g1197|Sigma,Delta,Delta+,Delta+ (O),Zeta,Alpha
Brezza|1.5 Petrol:p1462;1.0 Turbo:p998;1.5 CNG:g1462|LXi,VXi,ZXi,ZXi+
Ertiga|1.5 Petrol:p1462;1.5 CNG:g1462|LXi (O),VXi (O),ZXi (O),ZXi+
XL6|1.5 Petrol:p1462;1.5 CNG:g1462|Zeta,Alpha,Alpha+
Grand Vitara|1.5 Petrol:p1462;1.5 Strong hybrid:h1490;1.5 CNG:g1462|Sigma,Delta,Zeta,Alpha,Zeta+,Alpha+
Victoris|1.5 Petrol:p1462;1.5 Strong hybrid:h1490;1.5 CNG:g1462|LXi,VXi,ZXi,ZXi (O),ZXi+,ZXi+ (O)
Jimny|1.5 Petrol:p1462|Zeta,Alpha
Invicto|2.0 Strong hybrid:h1987|Zeta+,Alpha+
Eeco|1.2 Petrol:p1197;1.2 CNG:g1197|5 seater,6 seater,7 seater
e Vitara|Electric:e|Delta,Zeta,Alpha
~Fronx EV|Electric:e
~WagonR Electric|Electric:e
~Jimny EV|Electric:e
~Micro SUV (Y43)
~Grand Vitara 3-row
~New Ertiga
-Alto 800|0.8 Petrol:p796;0.8 CNG:g796|Std,LXi,VXi,VXi+
-Ciaz|1.5 Petrol:p1462;1.4 Petrol:p1373;1.3 Diesel:d1248|Sigma,Delta,Zeta,Alpha
-Swift (older)|1.2 Petrol:p1197;1.3 Diesel:d1248|LXi,VXi,ZXi,LDi,VDi,ZDi
-Swift Dzire (older)|1.2 Petrol:p1197;1.3 Diesel:d1248|LXi,VXi,ZXi,LDi,VDi,ZDi
-Vitara Brezza (older)|1.3 Diesel:d1248;1.5 Petrol:p1462|LDi,VDi,ZDi,LXi,VXi,ZXi
-S-Cross|1.3 Diesel:d1248;1.5 Petrol:p1462|Sigma,Delta,Zeta,Alpha
-Ritz|1.2 Petrol:p1197;1.3 Diesel:d1248
-Omni|0.8 Petrol:p796;0.8 LPG:l796
-800|0.8 Petrol:p796
-Zen Estilo|1.0 Petrol:p998
-A-Star|1.0 Petrol:p998
-SX4|1.6 Petrol:p1586;1.3 Diesel:d1248
-Gypsy|1.3 Petrol:p1298
#Hyundai
Grand i10 Nios|1.2 Petrol:p1197;1.2 CNG:g1197|Era,Magna,Corporate,Sportz,Asta
i20|1.2 Petrol:p1197|Era,Magna,Sportz,Asta,Asta (O)
i20 N Line|1.0 Turbo:p998|N6,N8
Aura|1.2 Petrol:p1197;1.2 CNG:g1197|E,S,SX,SX (O),SX+
Exter|1.2 Petrol:p1197;1.2 CNG:g1197|EX,S,SX,SX (O),SX (O) Connect
Venue|1.2 Petrol:p1197;1.0 Turbo:p998;1.5 Diesel:d1493|HX2,HX4,HX5,HX6,HX6T,HX7,HX8,HX10
Venue N Line|1.0 Turbo:p998|N6,N10
Bayon|1.5 Petrol:p1497
Creta|1.5 Petrol:p1497;1.5 Turbo:p1482;1.5 Diesel:d1493|E,EX,EX (O),S,S (O),SX,SX Tech,SX (O),King
Creta N Line|1.5 Turbo:p1482|N8,N10
Creta Electric|Electric:e|Executive,Smart,Premium,Excellence
Verna|1.5 Petrol:p1497;1.5 Turbo:p1482|EX,S,SX,SX (O)
Alcazar|1.5 Turbo:p1482;1.5 Diesel:d1493|Executive,Prestige,Platinum,Signature
Ioniq 5|Electric:e
~Ioniq P|Electric:e
~Next-gen Creta
~2027 i20
~Inster|Electric:e
~Ioniq 6|Electric:e
~Ioniq 9|Electric:e
~Palisade
~Staria
-Santro|1.1 Petrol:p1086;1.1 CNG:g1086|Era,Magna,Sportz,Asta
-Santro Xing|1.1 Petrol:p1086
-Eon|0.8 Petrol:p814;1.0 Petrol:p998|D-Lite,Era+,Magna+,Sportz
-i10|1.1 Petrol:p1086;1.2 Petrol:p1197
-Grand i10|1.2 Petrol:p1197;1.1 Diesel:d1120;1.2 Diesel:d1186|Era,Magna,Sportz,Asta
-Xcent|1.2 Petrol:p1197;1.1 Diesel:d1120;1.2 Diesel:d1186
-Elite i20|1.2 Petrol:p1197;1.4 Diesel:d1396|Era,Magna,Sportz,Asta
-Venue (older)|1.2 Petrol:p1197;1.0 Turbo:p998;1.4 Diesel:d1396;1.5 Diesel:d1493|E,S,SX,SX (O)
-Creta (older)|1.6 Petrol:p1591;1.4 Diesel:d1396;1.6 Diesel:d1582|E,EX,S,SX,SX (O)
-Verna (older)|1.4 Petrol:p1368;1.6 Petrol:p1591;1.6 Diesel:d1582;1.5 Diesel:d1493
-Tucson|2.0 Petrol:p1999;2.0 Diesel:d1997
-Elantra|2.0 Petrol:p1999;1.6 Diesel:d1582
-Kona Electric|Electric:e
#Tata
Tiago|1.2 Petrol:p1199;1.2 CNG:g1199|Smart,Pure,Adventure,Accomplished,Creative
Tiago EV|Electric:e
Aeris|1.2 Petrol:p1199;1.2 CNG:g1199
Altroz|1.2 Petrol:p1199;1.2 CNG:g1199;1.5 Diesel:d1497|Smart,Pure,Creative,Accomplished S,Accomplished+ S
Punch|1.2 Petrol:p1199;1.2 Turbo:p1199;1.2 CNG:g1199|Smart,Pure,Pure+,Adventure,Accomplished,Accomplished+
Punch EV|Electric:e|Smart,Smart+,Adventure,Empowered,Empowered+
Nexon|1.2 Turbo petrol:p1199;1.2 Turbo CNG:g1199;1.5 Diesel:d1497|Smart,Smart+,Pure+,Creative,Creative+,Fearless+
Nexon EV|Electric:e|Creative+,Fearless,Fearless+,Empowered,Empowered+
Curvv|1.2 Turbo petrol:p1199;1.2 GDi:p1199;1.5 Diesel:d1497|Smart,Pure+,Creative,Creative+,Accomplished,Accomplished+
Curvv EV|Electric:e|Creative,Accomplished,Accomplished+,Empowered+,Empowered+ A
Sierra|1.5 Petrol:p1498;1.5 Turbo:p1498;1.5 Diesel:d1497|Smart+,Pure,Pure+,Adventure,Adventure+,Accomplished,Accomplished+
Sierra EV|Electric:e
Harrier|2.0 Diesel:d1956;1.5 Turbo petrol:p1498|Smart,Pure X,Adventure X,Fearless X,Fearless Ultra
Harrier EV|Electric:e|Adventure,Fearless+,Empowered
Safari|2.0 Diesel:d1956;1.5 Turbo petrol:p1498|Smart,Pure X,Adventure X+,Accomplished X,Accomplished Ultra
Xpres-T|Electric:e;1.2 Petrol:p1199;1.2 CNG:g1199
Yodha|2.2 Diesel:d2179
~Safari EV|Electric:e
~Avinya|Electric:e
~Avinya X|Electric:e
~Nexon 2027
-Tigor|1.2 Petrol:p1199;1.2 CNG:g1199;1.05 Diesel:d1047|XE,XM,XT,XZ,XZ+
-Tigor EV|Electric:e
-Tiago (older)|1.2 Petrol:p1199;1.05 Diesel:d1047|XE,XM,XT,XZ,XZ+
-Nexon (older)|1.2 Turbo petrol:p1199;1.5 Diesel:d1497|XE,XM,XZ,XZ+
-Nano|0.6 Petrol:p624;0.6 CNG:g624
-Indica|1.2 Petrol:p1193;1.4 Diesel:d1405
-Indigo|1.2 Petrol:p1193;1.4 Diesel:d1396
-Zest|1.2 Petrol:p1193;1.3 Diesel:d1248
-Bolt|1.2 Petrol:p1193;1.3 Diesel:d1248
-Hexa|2.2 Diesel:d2179
-Sumo|3.0 Diesel:d2956
-Safari Storme|2.2 Diesel:d2179
#Mahindra
XUV 3XO|1.2 Turbo petrol:p1197;1.5 Diesel:d1497|MX1,MX2,MX2 Pro,MX3,MX3 Pro,REVX M,REVX A,AX5,AX5 L,AX7,AX7 L
XUV 3XO EV|Electric:e|AX5,AX7 L
Thar OG|1.5 Diesel:d1497;2.2 Diesel:d2184;2.0 Turbo petrol:p1997
Thar Roxx|2.0 Turbo petrol:p1997;2.2 Diesel:d2184|MX1,MX3,AX3 L,MX5,AX5 L,AX7 L
Scorpio N|2.0 Turbo petrol:p1997;2.2 Diesel:d2198|Z2,Z4,Z6,Z8 S,Z8,Z8 T,Z8 L
Scorpio Classic|2.2 Diesel:d2184|S,S11
XUV 7XO|2.0 Turbo petrol:p1997;2.2 Diesel:d2184|AX,AX3,AX5,AX7,AX7T,AX7L
Bolero|1.5 Diesel:d1493|B4,B6,B6 (O),B8
Bolero Neo|1.5 Diesel:d1493|N4,N8,N10,N10 (O),N11
Bolero Camper|2.5 Diesel:d2523
Bolero Pik-Up|2.5 Diesel:d2523
BE 6|Electric:e|Pack One,Pack One Above,Pack Two,Pack Three Select,Pack Three
XEV 9e|Electric:e|Pack One,Pack Two,Pack Three Select,Pack Three
XEV 9e Stiluxe|Electric:e
XEV 9S|Electric:e|Pack One Above,Pack Two Above,Pack Three,Pack Three Above
~Scorpio Lifestyler
~Vision S
~Vision T
~Vision SXT
~Vision X
~Beacon
~BE 07|Electric:e
~Thar E|Electric:e
~New Bolero
-XUV700|2.0 Turbo petrol:p1997;2.2 Diesel:d2184|MX,AX3,AX5,AX5 Select,AX7,AX7 L
-XUV300|1.2 Turbo petrol:p1197;1.5 Diesel:d1497|W2,W4,W6,W8,W8 (O)
-XUV500|2.2 Diesel:d2179|W5,W7,W9,W11
-XUV400 EV|Electric:e|EC,EL,EL Pro
-Thar (older)|2.0 Turbo petrol:p1997;2.2 Diesel:d2184;1.5 Diesel:d1497|AX (O),LX
-Scorpio (older)|2.2 Diesel:d2179;2.5 Diesel:d2523|S3,S5,S7,S9,S11
-Marazzo|1.5 Diesel:d1497|M2,M4+,M6+
-KUV100|1.2 Petrol:p1198;1.2 Diesel:d1198|K2+,K4+,K6+,K8
-TUV300|1.5 Diesel:d1493
-Xylo|2.2 Diesel:d2179;2.5 Diesel:d2489
-Verito|1.4 Petrol:p1390;1.5 Diesel:d1461
-Alturas G4|2.2 Diesel:d2157
#Toyota
Glanza|1.2 Petrol:p1197;1.2 CNG:g1197|E,S,G,V
Urban Cruiser Taisor|1.2 Petrol:p1197;1.0 Turbo:p998;1.2 CNG:g1197|E,S,S+,G,V
Rumion|1.5 Petrol:p1462;1.5 CNG:g1462|S,G,V
Urban Cruiser Hyryder|1.5 Petrol:p1462;1.5 Strong hybrid:h1490;1.5 CNG:g1462|E,S,G,V
Urban Cruiser Ebella|Electric:e
Innova Crysta|2.4 Diesel:d2393|GX,GX+,VX,ZX
Innova Hycross|2.0 Petrol:p1987;2.0 Strong hybrid:h1987|G,GX,GX (O),VX,VX (O),ZX,ZX (O)
Fortuner|2.7 Petrol:p2694;2.8 Diesel:d2755
Fortuner Legender|2.8 Diesel:d2755
Hilux|2.8 Diesel:d2755
Camry|2.5 Strong hybrid:h2487|Elegance,Sprint Edition
Vellfire|2.5 Strong hybrid:h2487|Hi,VIP
Land Cruiser 300|3.3 Diesel:d3346|ZX,GR-S
~Next-gen Fortuner
~Mini Fortuner
~3-row SUV
~Land Cruiser 250
-Urban Cruiser (older)|1.5 Petrol:p1462|Mid,High,Premium
-Innova|2.5 Diesel:d2494;2.0 Petrol:p1998
-Etios|1.5 Petrol:p1496;1.4 Diesel:d1364
-Etios Liva|1.2 Petrol:p1197;1.4 Diesel:d1364
-Yaris|1.5 Petrol:p1496|J,G,V,VX
-Corolla Altis|1.8 Petrol:p1798;1.4 Diesel:d1364
-Qualis|2.4 Diesel:d2446
#Kia
Sonet|1.2 Petrol:p1197;1.0 Turbo:p998;1.5 Diesel:d1493|HTE,HTE (O),HTK,HTK (O),HTK+,HTX,GTX+,X-Line
Syros|1.0 Turbo:p998;1.5 Diesel:d1493|HTK,HTK (O),HTK+,HTX,HTX+,HTX+ (O)
Syros EV|Electric:e
Seltos|1.5 Petrol:p1497;1.5 Turbo:p1482;1.5 Diesel:d1493|HTE,HTE (O),HTK,HTK (O),HTX,HTX (A),GTX,GTX (A),X-Line
Carens|1.5 Petrol:p1497;1.5 Turbo:p1482;1.5 Diesel:d1493|Premium,Premium (O)
Carens Clavis|1.5 Petrol:p1497;1.5 Turbo:p1482;1.5 Diesel:d1493|HTE,HTE (O),HTK,HTK+,HTK+ (O),HTX,HTX+
Carens Clavis EV|Electric:e|HTK+,HTX,HTX ER,HTX+ ER
Sorento|1.6 Strong hybrid:h1598;2.2 Diesel:d2151
Carnival|2.2 Diesel:d2151|Limousine Plus
EV6|Electric:e|GT Line AWD
EV9|Electric:e|GT Line AWD
~EV4|Electric:e
~EV5|Electric:e
~Seltos EV|Electric:e
-Seltos (older)|1.5 Petrol:p1497;1.4 Turbo:p1353;1.5 Turbo:p1482;1.5 Diesel:d1493|HTE,HTK,HTK+,HTX,HTX+,GTX,GTX+
#Honda
Amaze|1.2 Petrol:p1199|S,V,VX,ZX
City|1.5 Petrol:p1498|SV,V,VX,ZX
City e:HEV|1.5 Strong hybrid:h1498|ZX
Elevate|1.5 Petrol:p1498|SV,V,VX,ZX
Alpha|Electric:e
ZR-V|2.0 Strong hybrid:h1993
~Prelude|2.0 Strong hybrid:h1993
~Zero SUV|Electric:e
-Amaze (older)|1.2 Petrol:p1199;1.5 Diesel:d1498|E,S,V,VX
-City (older)|1.5 Petrol:p1497;1.5 Diesel:d1498|S,SV,V,VX,ZX
-Jazz|1.2 Petrol:p1199;1.5 Diesel:d1498|V,VX,ZX
-WR-V|1.2 Petrol:p1199;1.5 Diesel:d1498|S,SV,VX
-Brio|1.2 Petrol:p1198
-Mobilio|1.5 Petrol:p1497;1.5 Diesel:d1498
-BR-V|1.5 Petrol:p1497;1.5 Diesel:d1498
-Civic|1.8 Petrol:p1799;1.6 Diesel:d1597
-CR-V|2.0 Petrol:p1997;2.4 Petrol:p2354;1.6 Diesel:d1597
-Accord Hybrid|2.0 Strong hybrid:h1993
#MG
Comet EV|Electric:e|Executive,Excite,Exclusive
Windsor EV|Electric:e|Excite,Exclusive,Essence,Exclusive Pro,Essence Pro
ZS EV|Electric:e|Executive,Excite Pro,Exclusive Plus,Essence
Astor|1.5 Petrol:p1498|Sprint,Shine,Select,Sharp Pro,Savvy Pro
Hector|1.5 Turbo petrol:p1451|Style,Select Pro,Smart Pro,Sharp Pro,Savvy Pro
Hector Plus|1.5 Turbo petrol:p1451|Sharp Pro,Savvy Pro
Hector Tomahawk PHEV|1.5 Plug-in hybrid:v1498
Hector Tomahawk EV|Electric:e
Majestor|2.0 Diesel:d1996
Cyberster|Electric:e
M9|Electric:e
~MG 4 EV|Electric:e
~IM5|Electric:e
~IM6|Electric:e
-Gloster|2.0 Diesel:d1996|Sharp,Savvy
-Hector (older)|1.5 Turbo petrol:p1451;2.0 Diesel:d1956
#Skoda
Kylaq|1.0 Turbo:p999|Classic,Signature,Signature+,Prestige
Kushaq|1.0 Turbo:p999;1.5 Turbo:p1498|Classic,Signature,Monte Carlo,Prestige
Slavia|1.0 Turbo:p999;1.5 Turbo:p1498|Classic,Signature,Monte Carlo,Prestige
Kodiaq|2.0 Turbo:p1984|Lounge,Sportline,Selection L&K
Kodiaq RS|2.0 Turbo:p1984
~Epiq|Electric:e
~Elroq|Electric:e
~Enyaq|Electric:e
~Superb 2026
-Octavia|1.4 Turbo:p1395;1.8 Turbo:p1798;2.0 Turbo:p1984;2.0 Diesel:d1968
-Superb|1.8 Turbo:p1798;2.0 Turbo:p1984;2.0 Diesel:d1968
-Rapid|1.6 Petrol:p1598;1.0 Turbo:p999;1.5 Diesel:d1498
-Fabia|1.2 Petrol:p1198;1.2 Diesel:d1199
-Yeti|2.0 Diesel:d1968
#Volkswagen
Taigun|1.0 Turbo:p999;1.5 Turbo:p1498|Comfortline,Highline,Topline,GT Line,GT Plus Sport
Virtus|1.0 Turbo:p999;1.5 Turbo:p1498|Comfortline,Highline,Topline,GT Line,GT Plus Sport
Tiguan R-Line|2.0 Turbo:p1984
Tayron R-Line|2.0 Turbo:p1984
Golf GTI|2.0 Turbo:p1984
~Virtus facelift
~Sub-4 metre SUV
~Tera
~ID.7|Electric:e
-Polo|1.0 Petrol:p999;1.0 Turbo:p999;1.2 Petrol:p1198;1.5 Diesel:d1498|Trendline,Comfortline,Highline,GT
-Vento|1.6 Petrol:p1598;1.0 Turbo:p999;1.5 Diesel:d1498|Trendline,Comfortline,Highline
-Ameo|1.0 Petrol:p999;1.5 Diesel:d1498
-Tiguan|2.0 Turbo:p1984;2.0 Diesel:d1968
-T-Roc|1.5 Turbo:p1498
-Jetta|1.4 Turbo:p1390;2.0 Diesel:d1968
#Renault
Kwid|1.0 Petrol:p999|Authentic,Evolution,Techno,Climber
Triber|1.0 Petrol:p999|Authentic,Evolution,Techno,Emotion
Kiger|1.0 Petrol:p999;1.0 Turbo:p999|Authentic,Evolution,Techno,Emotion
Duster|1.0 Turbo:p999;1.3 Turbo:p1333;1.8 Strong hybrid:h1789
~Bigster
~Bridger
~Bridger EV|Electric:e
~Kwid EV|Electric:e
-Kwid 0.8|0.8 Petrol:p799
-Duster (older)|1.5 Petrol:p1498;1.3 Turbo:p1330;1.5 Diesel:d1461|RXE,RXL,RXS,RXZ
-Captur|1.5 Petrol:p1498;1.5 Diesel:d1461
-Lodgy|1.5 Diesel:d1461
#Nissan
Magnite|1.0 Petrol:p999;1.0 Turbo:p999|Visia,Visia+,Acenta,N-Connecta,Tekna,Tekna+
Gravite|1.0 Petrol:p999
Tekton|1.0 Turbo:p999;1.3 Turbo:p1333
~7-seater SUV
-X-Trail|1.5 Turbo:p1498
-Kicks|1.5 Petrol:p1498;1.3 Turbo:p1330;1.5 Diesel:d1461
-Micra|1.2 Petrol:p1198;1.5 Diesel:d1461
-Sunny|1.5 Petrol:p1498;1.5 Diesel:d1461
-Terrano|1.6 Petrol:p1598;1.5 Diesel:d1461
#Citroen
C3|1.2 Petrol:p1198;1.2 Turbo:p1199|Live,Feel,Feel (O),Shine
eC3|Electric:e|Feel,Shine
Aircross|1.2 Petrol:p1198;1.2 Turbo:p1199|You,Plus,Max
Basalt|1.2 Petrol:p1198;1.2 Turbo:p1199|You,Plus,Max
~C5 Aircross 2027
-C5 Aircross|2.0 Diesel:d1997|Feel,Shine
#Jeep
Compass|2.0 Diesel:d1956|Sport,Longitude,Longitude (O),Limited,Model S
Meridian|2.0 Diesel:d1956|Longitude,Longitude Plus,Limited (O),Overland
Wrangler|2.0 Turbo:p1995|Unlimited,Rubicon
Grand Cherokee|2.0 Turbo:p1995|Limited (O)
~Avenger
~Gladiator
-Compass petrol|1.4 Turbo:p1368
#JSW
Combat|1.5 Petrol:p1499
~iCaur V23|Electric:e
~Jaecoo J5
~Jaecoo J5 EV|Electric:e
~Jetour T2
#VinFast
VF 6|Electric:e|Earth,Wind,Wind Infinity
VF 7|Electric:e|Earth,Wind,Wind Infinity,Sky,Sky Infinity
VF MPV 7|Electric:e
~VF 3|Electric:e
~VF 5|Electric:e
~VF e34|Electric:e
~VF 8|Electric:e
~VF 9|Electric:e
#BYD
Atto 3|Electric:e|Dynamic,Premium,Superior
eMax 7|Electric:e|Premium,Superior
Seal|Electric:e|Dynamic,Premium,Performance
Sealion 7|Electric:e|Premium,Performance
~Atto 2|Electric:e
~Sealion 6|Plug-in hybrid:v1498
-e6|Electric:e
#Denza
D9|Electric:e
Z9 GT|Electric:e
#Tesla
Model Y|Electric:e|RWD,Long Range RWD
~Model 3|Electric:e
~Model S|Electric:e
~Model X|Electric:e
#Force
Gurkha|2.6 Diesel:d2596|3 door,5 door
Trax Cruiser|2.6 Diesel:d2596
Citiline|2.6 Diesel:d2596
Urbania|2.6 Diesel:d2596
#Isuzu
D-Max|2.5 Diesel:d2499
V-Cross|1.9 Diesel:d1898|Hi-Lander,Z,Z Prestige
MU-X|1.9 Diesel:d1898
~D-Max EV|Electric:e
#Vayve
Eva|Electric:e|Nova,Stella,Vega
#Chevrolet
-Beat|1.2 Petrol:p1199;1.0 Diesel:d936
-Spark|1.0 Petrol:p995
-Cruze|2.0 Diesel:d1998
-Tavera|2.5 Diesel:d2499
-Enjoy|1.4 Petrol:p1399;1.3 Diesel:d1248
-Sail|1.2 Petrol:p1199;1.3 Diesel:d1248
#Ford
-Figo|1.2 Petrol:p1194;1.5 Petrol:p1497;1.5 Diesel:d1498|Ambiente,Trend,Titanium,Titanium Blu
-Aspire|1.2 Petrol:p1194;1.5 Petrol:p1497;1.5 Diesel:d1498
-Freestyle|1.2 Petrol:p1194;1.5 Diesel:d1498
-EcoSport|1.5 Petrol:p1496;1.0 Turbo:p999;1.5 Diesel:d1498|Ambiente,Trend,Titanium,Titanium+,S
-Endeavour|2.2 Diesel:d2198;3.2 Diesel:d3198;2.0 Diesel:d1996
-Fiesta|1.5 Petrol:p1499;1.5 Diesel:d1498
#Fiat
-Punto|1.2 Petrol:p1172;1.4 Petrol:p1368;1.3 Diesel:d1248
-Linea|1.4 Petrol:p1368;1.3 Diesel:d1248
#Datsun
-GO|1.2 Petrol:p1198|D,A,T,T (O)
-GO+|1.2 Petrol:p1198|D,A,T,T (O)
-redi-GO|0.8 Petrol:p799;1.0 Petrol:p999|D,A,T,T (O)
#Mercedes-Benz
A-Class|1.3 Turbo:p1332;2.0 Diesel:d1950
CLA Electric|Electric:e
C-Class|1.5 Turbo:p1496;2.0 Turbo:p1999;2.0 Diesel:d1993
E-Class|2.0 Turbo:p1999;2.0 Diesel:d1993;3.0 Turbo:p2999
S-Class|3.0 Turbo:p2999;3.0 Diesel:d2989
Maybach S-Class|3.0 Turbo:p2999;6.0 V12:p5980
GLA|1.3 Turbo:p1332;2.0 Diesel:d1950
GLB|1.3 Turbo:p1332;2.0 Diesel:d1950
GLC|2.0 Turbo:p1999;2.0 Diesel:d1993
GLC Electric|Electric:e
GLE|3.0 Turbo:p2999;2.0 Diesel:d1993;3.0 Diesel:d2989
GLS|3.0 Turbo:p2999;3.0 Diesel:d2989
G-Class|3.0 Diesel:d2989;4.0 V8:p3982;Electric:e
EQA|Electric:e
EQB|Electric:e
EQE SUV|Electric:e
EQS|Electric:e
EQS SUV|Electric:e
AMG E 53|3.0 Plug-in hybrid:v2999
~C-Class Electric|Electric:e
~C-Class facelift
~AMG GT SUV
#BMW
2 Series Gran Coupe|1.5 Turbo:p1499
3 Series|2.0 Turbo:p1998;2.0 Diesel:d1995;3.0 Turbo:p2998
5 Series|2.0 Turbo:p1998;2.0 Diesel:d1995
7 Series|3.0 Turbo:p2998;3.0 Diesel:d2993
M440i|3.0 Turbo:p2998
X1|1.5 Turbo:p1499;2.0 Diesel:d1995
X3|2.0 Turbo:p1998;2.0 Diesel:d1995
X5|3.0 Turbo:p2998;3.0 Diesel:d2993
X6|4.4 V8:p4395
X7|3.0 Turbo:p2998;3.0 Diesel:d2993
iX1|Electric:e
i4|Electric:e
i5|Electric:e
i7|Electric:e
iX|Electric:e
~i3 2027|Electric:e
~3 Series 2027
~iX3|Electric:e
~iX4|Electric:e
#Audi
A4|2.0 Turbo:p1984
A6|2.0 Turbo:p1984
A8 L|3.0 Turbo:p2995
Q3|2.0 Turbo:p1984
Q5|2.0 Turbo:p1984
Q7|3.0 Turbo:p2995
Q8|3.0 Turbo:p2995
Q8 e-tron|Electric:e
e-tron GT|Electric:e
~A5
~A6 2027
~Q9
~SQ9
~Q6 e-tron|Electric:e
#Volvo
XC60|2.0 Mild hybrid petrol:p1969
XC90|2.0 Mild hybrid petrol:p1969
EX30|Electric:e
EX40|Electric:e
EC40|Electric:e
EX90|Electric:e
~ES90|Electric:e
#MINI
Cooper S|2.0 Turbo:p1998
Cooper Convertible|2.0 Turbo:p1998
Cooper SE|Electric:e
Countryman C|1.5 Turbo:p1499
Countryman Electric|Electric:e
#Land Rover
Defender|2.0 Turbo:p1997;3.0 Diesel:d2997;4.4 V8:p4395|90,110,130
Discovery Sport|2.0 Turbo:p1997;2.0 Diesel:d1997
Discovery|3.0 Turbo:p2996;3.0 Diesel:d2997
Range Rover Evoque|2.0 Turbo:p1997;2.0 Diesel:d1997
Range Rover Velar|2.0 Turbo:p1997;2.0 Diesel:d1997
Range Rover Sport|3.0 Turbo:p2996;3.0 Diesel:d2997;4.4 V8:p4395
Range Rover|3.0 Turbo:p2996;3.0 Diesel:d2997;4.4 V8:p4395
~Range Rover Electric|Electric:e
~Range Rover Sport Electric|Electric:e
#Jaguar
~Type 01|Electric:e
-XE|2.0 Turbo:p1997;2.0 Diesel:d1999
-XF|2.0 Turbo:p1997;2.0 Diesel:d1999
-F-Pace|2.0 Turbo:p1997;2.0 Diesel:d1999
-I-Pace|Electric:e
#Lexus
ES|2.5 Strong hybrid:h2487
NX|2.5 Strong hybrid:h2487
RX|2.5 Strong hybrid:h2487;2.4 Turbo hybrid:h2393
LM|2.5 Strong hybrid:h2487
LX|3.3 Diesel:d3346
#Porsche
911|3.0 Turbo:p2981;3.6 Hybrid:h3591;4.0 Petrol:p3996
Panamera|2.9 V6:p2894
Macan|2.0 Turbo:p1984;Electric:e
Cayenne|3.0 V6:p2995;Electric:e
Taycan|Electric:e
#Maserati
Grecale|2.0 Turbo:p1995;3.0 V6:p3000;Electric:e
GranTurismo|3.0 V6:p3000;Electric:e
GranCabrio|3.0 V6:p3000;Electric:e
#Other luxury
Rolls-Royce|6.75 V12:p6749;Electric:e
Bentley|4.0 V8:p3996
Lamborghini Urus|4.0 V8:p3996
Lamborghini Temerario|4.0 V8 hybrid:v3995
Lamborghini Revuelto|6.5 V12 hybrid:v6498
Ferrari|3.9 V8:p3855;3.0 V6 hybrid:v2992;6.5 V12:p6496
Aston Martin|4.0 V8:p3982
McLaren|4.0 V8:p3994;3.0 V6 hybrid:v2993
Lotus Eletre|Electric:e
`;
const BIKES = `
#Hero
HF Deluxe|97 cc:p97|Kick,Self,i3S
HF 100|97 cc:p97
Splendor+|97 cc:p97|Self,i3S,Black and Accent,Xtec
Super Splendor Xtec|125 cc:p124|Drum,Disc
Passion+|97 cc:p97
Glamour|125 cc:p124|Drum,Disc
Glamour X 125|125 cc:p124|Drum,Disc,ABS
Xtreme 125R|125 cc:p124|IBS,ABS
Xtreme 160R|163 cc:p163
Xtreme 160R 4V|163 cc:p163
Xtreme 250R|250 cc:p249
Xpulse 200 4V|200 cc:p199|Standard,Pro
Xpulse 210|210 cc:p210|Base,Top
Karizma XMR|210 cc:p210
Mavrick 440|440 cc:p440|Base,Mid,Top
Pleasure+|110 cc:p110|LX,VX,Xtec
Destini 110|110 cc:p110
Destini 125|125 cc:p124|VX,ZX,ZX+
Xoom 110|110 cc:p110|LX,VX,ZX,Combat
Xoom 125|125 cc:p124|VX,ZX
Xoom 160|156 cc:p156
Vida V2|Electric:e|Lite,Plus,Pro
Vida VX2|Electric:e|Go,Go FB,Plus
~Splendor Electric|Electric:e
~Karizma XMR 250|250 cc:p249
~Xpulse 450
~Vida electric motorcycle|Electric:e
-Splendor iSmart|113 cc:p113
-Passion Pro|113 cc:p113
-Maestro Edge|110 cc:p110;125 cc:p124
-Xtreme 200S|200 cc:p199
-Karizma ZMR|223 cc:p223
-CD Deluxe|97 cc:p97
-Optima (Hero Electric)|Electric:e
#Honda
Shine 100|99 cc:p99|Standard,DX
Livo|110 cc:p109|Drum,Disc
CD 110 Dream|110 cc:p109
Shine 125|124 cc:p124|Drum,Disc
SP 125|124 cc:p124|Drum,Disc
CB125 Hornet|124 cc:p124
Unicorn|163 cc:p163
SP 160|163 cc:p163|Single disc,Dual disc
Hornet 2.0|184 cc:p184
NX200|184 cc:p184
CB300F|293 cc:p293|DLX,DLX Pro
CB300R|286 cc:p286
XR300L|293 cc:p293
XR300 Rally|293 cc:p293
Rebel 300|286 cc:p286
H'ness CB350|348 cc:p348|DLX,DLX Pro,Chrome
CB350RS|348 cc:p348|DLX,DLX Pro
CB350|348 cc:p348|DLX,DLX Pro
CB500|502 cc:p502
CB500 Hornet|471 cc:p471
NX500|471 cc:p471
Rebel 500|471 cc:p471
CB650R|649 cc:p649|Standard,E-Clutch
CBR650R|649 cc:p649|Standard,E-Clutch
CB750 Hornet|755 cc:p755
XL750 Transalp|755 cc:p755
X-ADV|745 cc:p745
CB1000 Hornet SP|1000 cc:p1000
CRF1100L Africa Twin|1084 cc:p1084
CBR1000RR-R Fireblade|1000 cc:p1000
Gold Wing Tour|1833 cc:p1833
Activa 110|110 cc:p109|STD,DLX,H-Smart
Activa 125|124 cc:p124|DLX,H-Smart
Dio 110|110 cc:p109|STD,DLX
Dio 125|124 cc:p124|DLX,H-Smart
ADV 160|157 cc:p157
Activa e:|Electric:e|Standard,RoadSync Duo
QC1|Electric:e
QC3|Electric:e
~Shine Electric|Electric:e
~Activa 7G
~PCX160|157 cc:p157
~Forza 350|330 cc:p330
~CBR500R|471 cc:p471
~Rebel 1100|1084 cc:p1084
~CBR1000RR-R Fireblade 2027|1000 cc:p1000
~Africa Twin 2027
-Activa (older)|110 cc:p109;102 cc:p102
-CB Unicorn 150|149 cc:p149
-CB Hornet 160R|163 cc:p163
-X-Blade|163 cc:p163
-CB Twister|110 cc:p109
-CBR 250R|250 cc:p249
-CB200X|184 cc:p184
-Grazia|124 cc:p124
-Aviator|110 cc:p109
-Navi|110 cc:p109
#TVS
Sport|110 cc:p110|Kick,Self
Star City+|110 cc:p110
Radeon|110 cc:p110|Drum,Disc
Raider 125|125 cc:p124|Drum,Disc,iGo,SX
Apache RTR 160|160 cc:p160|Black Edition,Drum,Disc,Bluetooth
Apache RTR 160 4V|160 cc:p160
Apache RTR 180|177 cc:p177
Apache RTR 200 4V|198 cc:p198
Apache RTR 310|312 cc:p312
Apache RR 310|312 cc:p312
Apache RTX 300|299 cc:p299
Ronin|226 cc:p226|SS,DS,TD
XL100|100 cc:p99|Heavy Duty,Comfort
Scooty Pep+|88 cc:p88
Zest 110|110 cc:p110
Jupiter 110|113 cc:p113|Drum,Drum Alloy,Drum SXC,Disc SXC
Jupiter 125|124 cc:p124|Drum,Disc,SmartXonnect
NTorq 125|125 cc:p124|Drum,Disc,Race Edition,Super Squad,Race XP,XT
NTorq 150|150 cc:p150|Standard,TFT
iQube|Electric:e|2.2 kWh,3.1 kWh,3.5 kWh,S,ST
Orbiter|Electric:e
X|Electric:e
~Jupiter CNG|125 cc CNG:g124
~Electric motorcycle|Electric:e
~Maxi Scooter 160
~Apache RR 450
~M1-S|Electric:e
-Victor|110 cc:p110
-Phoenix 125|125 cc:p124
-Wego|110 cc:p110
-Apache RTR 150|148 cc:p148
#Bajaj
Platina 100|102 cc:p102
Platina 110|115 cc:p115|Drum,ABS
CT 110X|115 cc:p115
Freedom 125 CNG|125 cc CNG:g125|Drum,Drum LED,Disc LED
Pulsar 125|125 cc:p124|Neon,Carbon Fibre
Pulsar N125|125 cc:p124
Pulsar NS125|125 cc:p124
Pulsar 150|150 cc:p149|Single disc,Twin disc
Pulsar N150|150 cc:p149
Pulsar N160|165 cc:p164|Single seat,Split seat,USD fork
Pulsar NS160|160 cc:p160
Pulsar NS200|200 cc:p199
Pulsar RS200|200 cc:p199
Pulsar 220F|220 cc:p220
Pulsar N250|249 cc:p249
Pulsar N250 SS|249 cc:p249
Pulsar F250|249 cc:p249
Pulsar NS400Z|373 cc:p373
Avenger Street 160|160 cc:p160
Avenger Cruise 220|220 cc:p220
Dominar 250|249 cc:p249
Dominar 400|373 cc:p373
Chetak|Electric:e|C25,3001,3501,3502,3503
~Electric motorcycle|Electric:e
~Adventure motorcycle
-Discover 100|94 cc:p94
-Discover 125|125 cc:p124
-Pulsar 135 LS|135 cc:p135
-Pulsar 180|179 cc:p179
-Pulsar 200 NS|200 cc:p199
-Pulsar P150|150 cc:p149
-CT 100|102 cc:p102
-V15|150 cc:p149
-V12|125 cc:p124
#Royal Enfield
Hunter 350|349 cc:p349|Base Retro,Mid Metro,Top Metro
Classic 350|349 cc:p349|Heritage,Heritage Premium,Signals,Dark,Chrome
Bullet 350|349 cc:p349|Battalion Black,Military,Standard,Black Gold
Meteor 350|349 cc:p349|Fireball,Stellar,Aurora,Supernova
Goan Classic 350|349 cc:p349
Himalayan 440|443 cc:p443
Himalayan 450|452 cc:p452|Base,Pass,Summit,Mana Black
Guerrilla 450|452 cc:p452|Analogue,Dash,Flash
Scram 440|443 cc:p443|Trail,Force
Interceptor 650|648 cc:p648
Continental GT 650|648 cc:p648
Super Meteor 650|648 cc:p648|Astral,Interstellar,Celestial
Shotgun 650|648 cc:p648
Bear 650|648 cc:p648
Classic 650|648 cc:p648
Bullet 650|648 cc:p648
Himalayan 750|743 cc:p743
Flying Flea C6|Electric:e
~Flying Flea S6|Electric:e
~Continental GT 750
~Interceptor 750
~Classic 350 Flex Fuel|349 cc:p349
~250 cc model
~Scram 450
~Himalayan Electric|Electric:e
-Classic 350 UCE|346 cc:p346
-Classic 500|499 cc:p499
-Bullet 350 UCE|346 cc:p346
-Bullet 500|499 cc:p499
-Thunderbird 350|346 cc:p346
-Thunderbird 500|499 cc:p499
-Himalayan 411|411 cc:p411
-Scram 411|411 cc:p411
#Yamaha
FZ-FI|149 cc:p149
FZ-S FI V3|149 cc:p149
FZ-S FI V4|149 cc:p149
FZ-S Hybrid|149 cc:p149
FZ-X|149 cc:p149|Standard,Hybrid
FZ-Rave|149 cc:p149
XSR155|155 cc:p155
MT-15 V2|155 cc:p155|Standard,DLX
R15S|155 cc:p155
R15 V4|155 cc:p155|Standard,M
R2|204 cc:p204
R3|321 cc:p321
MT-03|321 cc:p321
Fascino 125 Hybrid|125 cc:p125|Drum,Disc,S
RayZR 125 Hybrid|125 cc:p125|Drum,Disc,Street Rally
Aerox 155|155 cc:p155|Standard,S
Aerox-E|Electric:e
EC-06|Electric:e
~NMAX 155|155 cc:p155
~R7|689 cc:p689
~MT-07|689 cc:p689
~MT-09|890 cc:p890
~YZF-R9|890 cc:p890
~Tenere 700|689 cc:p689
-FZ25|249 cc:p249
-FZS 25|249 cc:p249
-Fazer 25|249 cc:p249
-FZ16|153 cc:p153
-R15 V3|155 cc:p155
-SZ-RR|149 cc:p149
-RX 100|98 cc:p98
-Ray Z|113 cc:p113
#Suzuki
Access 125|124 cc:p124|Standard,Special,Ride Connect
e-Access|Electric:e
Avenis|124 cc:p124|Standard,Race Edition
Burgman Street|124 cc:p124|Standard,EX
Gixxer|155 cc:p155
Gixxer SF|155 cc:p155
Gixxer 250|249 cc:p249
Gixxer SF 250|249 cc:p249
V-Strom SX|249 cc:p249
V-Strom 800DE|776 cc:p776
GSX-8R|776 cc:p776
Katana|999 cc:p999
Hayabusa|1340 cc:p1340
~Burgman Street Electric|Electric:e
~GSX-8S|776 cc:p776
~GSX-8T|776 cc:p776
-Intruder 150|155 cc:p155
-Access 125 (older)|124 cc:p124
-Lets|113 cc:p113
#KTM
160 Duke|164 cc:p164
200 Duke|200 cc:p199
250 Duke|249 cc:p249
390 Duke|399 cc:p399
RC 160|164 cc:p164
RC 200|200 cc:p199
RC 390|373 cc:p373
250 Adventure|249 cc:p249
390 Adventure|399 cc:p399|Standard,X
390 Enduro R|399 cc:p399
890 Duke R|889 cc:p889
1390 Super Duke R|1350 cc:p1350
1290 Super Adventure S|1301 cc:p1301
~390 SMC R|399 cc:p399
~490 Duke
~790 Duke 2027|799 cc:p799
~890 Adventure|889 cc:p889
~E-Duke|Electric:e
-125 Duke|125 cc:p124
-RC 125|125 cc:p124
-390 Duke (older)|373 cc:p373
-390 Adventure (older)|373 cc:p373
#Husqvarna
Vitpilen 250|249 cc:p249
Svartpilen 401|399 cc:p399
~Vitpilen 401|399 cc:p399
~Svartpilen 125
-Svartpilen 250|249 cc:p249
#Jawa
42|295 cc:p295
42 All Stars|295 cc:p295
42 Bobber|334 cc:p334
42 Bobber All Stars|334 cc:p334
42 FJ|334 cc:p334
42 FJ All Stars|334 cc:p334
350|334 cc:p334
Perak|334 cc:p334
-Jawa (293)|293 cc:p293
#Yezdi
Adventure|334 cc:p334
Scrambler|334 cc:p334
Roadster|334 cc:p334
~Roadking
#BSA
Gold Star 650|652 cc:p652
~Bantam 350|334 cc:p334
~Scrambler 650|652 cc:p652
~Thunderbolt
#Triumph
Speed 400|398 cc:p398
Speed T4|398 cc:p398
Scrambler 400 X|398 cc:p398
Scrambler 400 XC|398 cc:p398
Thruxton 400|398 cc:p398
Bonneville T40|349 cc:p349
Trident 660|660 cc:p660
Trident 800|798 cc:p798
Daytona 660|660 cc:p660
Tiger Sport 660|660 cc:p660
Tiger Sport 800|798 cc:p798
Street Triple 765|765 cc:p765|R,RS
Street Triple 798 RS|798 cc:p798
Tiger 900|888 cc:p888|GT,GT Pro,Rally Pro
Bonneville T100|900 cc:p900
Bonneville T120|1200 cc:p1200
Speed Twin 900|900 cc:p900
Speed Twin 1200|1200 cc:p1200
Bonneville Bobber|1200 cc:p1200
Bonneville Speedmaster|1200 cc:p1200
Scrambler 900|900 cc:p900
Scrambler 1200 X|1200 cc:p1200
Tiger 1200|1160 cc:p1160
Speed Triple 1200 RS|1160 cc:p1160
Rocket 3|2458 cc:p2458|R,GT,Storm R,Storm GT
~Bobber 400
~Speedmaster 400
~TE-1|Electric:e
#Kawasaki
W175|177 cc:p177
KLX 230|233 cc:p233
Z300|296 cc:p296
Ninja 300|296 cc:p296
Ninja 500|451 cc:p451
Eliminator|451 cc:p451
KLE500|451 cc:p451|S,SE
Ninja 650|649 cc:p649
Z650|649 cc:p649
Z650RS|649 cc:p649
Z650S|649 cc:p649
Versys 650|649 cc:p649
Vulcan S|649 cc:p649
Z900|948 cc:p948
Z900RS|948 cc:p948
Ninja ZX-4R|399 cc:p399
Ninja ZX-6R|636 cc:p636
Ninja ZX-10R|998 cc:p998
Ninja 1100SX|1099 cc:p1099
Versys 1100|1099 cc:p1099
Z H2|998 cc:p998
Ninja H2 SX|998 cc:p998
~Versys 900
~Ninja H2 2027|998 cc:p998
~Z500|451 cc:p451
#Aprilia
SR 125|125 cc:p124
SR 160|160 cc:p160
SR 175|174 cc:p174
SXR 160|160 cc:p160
SXR GT 125|125 cc:p124
SXR GT 175|175 cc:p174
RS 457|457 cc:p457
Tuono 457|457 cc:p457
RS 660|659 cc:p659
Tuareg 660|659 cc:p659
RSV4|1099 cc:p1099
~Tuareg 457|457 cc:p457
~SR GT 400
#Vespa
VXL|125 cc:p124;150 cc:p149
SXL|125 cc:p124;150 cc:p149
ZX|125 cc:p124
~GTS
~Primavera
~Electric scooter|Electric:e
#Harley-Davidson
X440|440 cc:p440|Denim,Vivid,S
X440 T|440 cc:p440
Nightster|975 cc:p975
Sportster S|1252 cc:p1252
Fat Bob|1923 cc:p1923
Fat Boy|1923 cc:p1923
Heritage Classic|1868 cc:p1868
Breakout|1923 cc:p1923
Street Glide|1923 cc:p1923
Road Glide|1923 cc:p1923
Pan America 1250|1252 cc:p1252
~Sprint 440|440 cc:p440
~X350T
-Street 750|749 cc:p749
-Iron 883|883 cc:p883
#BMW Motorrad
F 450 GS|420 cc:p420
F 900 GS|895 cc:p895
F 900 GS Adventure|895 cc:p895
M 1000 RR|999 cc:p999
M 1000 XR|999 cc:p999
R 1300 GS|1300 cc:p1300
R 1300 GS Adventure|1300 cc:p1300
R 12 GS|1170 cc:p1170
R 12 nineT|1170 cc:p1170
S 1000 RR|999 cc:p999
C 400 GT|350 cc:p350
CE 02|Electric:e
CE 04|Electric:e
~F 450 R|420 cc:p420
~F 450 RR|420 cc:p420
-G 310 R|313 cc:p313
-G 310 GS|313 cc:p313
-G 310 RR|312 cc:p312
#Ducati
Scrambler|803 cc:p803
Formula 73|803 cc:p803
Monster|890 cc:p890;937 cc:p937
Panigale V2|890 cc:p890
Panigale V4|1103 cc:p1103
Streetfighter V2|890 cc:p890
Streetfighter V4|1103 cc:p1103
Multistrada V2|890 cc:p890
Multistrada V4|1158 cc:p1158
Hypermotard V2|890 cc:p890
Hypermotard 698 Mono|659 cc:p659
DesertX|937 cc:p937
DesertX V2|890 cc:p890
Diavel V4|1158 cc:p1158
XDiavel V4|1158 cc:p1158
Desmo450 EDX|450 cc:p449
Desmo450 MX|450 cc:p449
#Benelli
Leoncino 500|500 cc:p500
TRK 502|500 cc:p500
TRK 552|554 cc:p554
TRK 552X|554 cc:p554
502C|500 cc:p500
~302R
~752 S|754 cc:p754
-Imperiale 400|374 cc:p374
-TNT 300|300 cc:p300
#Keeway
SR125|125 cc:p125
SR250|223 cc:p223
K-Light 250V|249 cc:p249
V302C|298 cc:p298
Vieste 300|278 cc:p278
Sixties 300i|278 cc:p278
#Zontes
350R|348 cc:p348
350X|348 cc:p348
350T|348 cc:p348
GK350|348 cc:p348
~350E|348 cc:p348
#CFMoto
~450 MT|450 cc:p449
-300NK|292 cc:p292
-650NK|649 cc:p649
#Moto Morini
Seiemmezzo|649 cc:p649|Retro Street,Scrambler
X-Cape 650|649 cc:p649
#Brixton
Crossfire 500X|486 cc:p486
Crossfire 500XC|486 cc:p486
Cromwell 1200|1222 cc:p1222
~Crossfire 500 Storr|486 cc:p486
#Italjet
Dragster 300|278 cc:p278
Dragster 459|449 cc:p449
Dragster 700|698 cc:p698
#VLF
Tennis|Electric:e
Mobster 135|125 cc:p125
~Mobster 180
#Norton
~Atlas
~Atlas GT
~Manx
~Manx R
~450 cc model
#Indian
Scout|1250 cc:p1250
Chief|1890 cc:p1890
Chieftain|1890 cc:p1890
~Roadmaster Classic|1890 cc:p1890
#Ather
450S|Electric:e
450X|Electric:e|2.9 kWh,3.7 kWh
450 Apex|Electric:e
Rizta|Electric:e|S,Z
Konarc|Electric:e
~Electric motorcycle|Electric:e
#Ola Electric
S1 X|Electric:e|2 kWh,3 kWh,4 kWh
S1 X+|Electric:e
S1 Z|Electric:e
S1 Pro|Electric:e|3 kWh,4 kWh
S1 Pro+|Electric:e
Roadster X|Electric:e|2.5 kWh,3.5 kWh,4.5 kWh
Roadster X+|Electric:e
~Diamondhead|Electric:e
~Cruiser|Electric:e
~Adventure|Electric:e
#Ultraviolette
F77 Mach 2|Electric:e|Standard,Recon
F77 SuperStreet|Electric:e
X-47|Electric:e
X-47 Venom|Electric:e
~Tesseract|Electric:e
~Shockwave|Electric:e
~F99|Electric:e
#Revolt
RV1|Electric:e|RV1,RV1+
RV BlazeX|Electric:e
RV400|Electric:e|BRZ,Premium
#Simple Energy
One|Electric:e
OneS|Electric:e
Wave|Electric:e
#Ampere
Magnus Neo|Electric:e
Magnus G Max|Electric:e
Reo 80|Electric:e
Nexus|Electric:e|EX,ST
-Magnus EX|Electric:e
-Primus|Electric:e
#River
Indie|Electric:e
#VinFast
~Evo|Electric:e
~Kyo|Electric:e
~Kinet|Electric:e
~Feliz|Electric:e
~Viper|Electric:e
#Other electric
BGauss C12|Electric:e
BGauss RUV 350|Electric:e
BGauss C12 MaxR|Electric:e
Okinawa Praise Pro|Electric:e
Okinawa Ridge+|Electric:e
Okaya Faast|Electric:e
Tork Kratos R|Electric:e
Oben Rorr|Electric:e
Oben Rorr EZ|Electric:e
Matter Aera|Electric:e
Kinetic DX|Electric:e
Joy e-bike|Electric:e
Komaki|Electric:e
Pure EV|Electric:e
Lectrix|Electric:e
Zelio|Electric:e
Bounce Infinity E1|Electric:e
Quantum|Electric:e
iVOOMi|Electric:e
#LML
-Freedom|110 cc:p110
-NV / Star|150 cc:p150
~Star|Electric:e
#Mahindra Two Wheelers
-Centuro|107 cc:p107
-Gusto|110 cc:p110;125 cc:p124
-Mojo|295 cc:p295
-Duro|125 cc:p125
-Rodeo|125 cc:p125
`;
const FUEL_CODE = { p: 'petrol', d: 'diesel', g: 'cng', l: 'lpg', h: 'hybrid', v: 'phev', e: 'ev' };
/** {brand: {model: {state: now|soon|old, engines: [{name, fuel, cc}], trims: []}}} */
function parseVehicles(text) {
  const out = {}; let b = null;
  for (const l of text.trim().split('\n')) {
    if (l[0] === '#') { b = out[l.slice(1)] = {}; continue; }
    const [m, eng, tr] = l.split('|'), state = m[0] === '~' ? 'soon' : m[0] === '-' ? 'old' : 'now';
    b[state === 'now' ? m : m.slice(1)] = {
      state, trims: tr ? tr.split(',') : [],
      engines: eng ? eng.split(';').map(e => { const [name, c] = e.split(':'); return { name, fuel: FUEL_CODE[c[0]], cc: +c.slice(1) || 0 }; }) : []
    };
  }
  return out;
}
const VEHICLES = { car: parseVehicles(CARS), bike: parseVehicles(BIKES) };
