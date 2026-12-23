'use strict';
/* Main-screen translations. Anything missing stays in English. Corrections are welcome on GitHub.
   Format: English | Hindi | Marathi */
const LANG_ROWS = `
Home|होम|होम
Scan|जाँच|तपासणी
Trips|यात्राएँ|प्रवास
Care|देखभाल|देखभाल
Fuel|ईंधन|इंधन
Settings|सेटिंग|सेटिंग्ज
Connect|कनेक्ट|कनेक्ट
Connected|कनेक्टेड|कनेक्टेड
Connecting|कनेक्ट हो रहा है|कनेक्ट होत आहे
Retrying|फिर कोशिश|पुन्हा प्रयत्न
Ignition off|इग्निशन बंद|इग्निशन बंद
Demo car|डेमो कार|डेमो कार
Connect to car|कार से कनेक्ट करें|कारशी कनेक्ट करा
Choose OBD adapter|OBD अडैप्टर चुनें|OBD अडॅप्टर निवडा
Drive mode|ड्राइव मोड|ड्राइव्ह मोड
Service|सर्विस|सर्व्हिस
Expense|खर्च|खर्च
Trip|यात्रा|प्रवास
Charge|चार्ज|चार्ज
Engine|इंजन|इंजिन
Papers|कागज़ात|कागदपत्रे
Not scanned yet|अभी जाँच नहीं हुई|अजून तपासणी झाली नाही
Nothing scheduled yet|अभी कुछ तय नहीं|अजून काही ठरलेले नाही
Add RC, insurance and PUC|RC, बीमा और PUC जोड़ें|RC, विमा आणि PUC जोडा
This month|इस महीने|या महिन्यात
Spent|खर्च हुआ|खर्च झाला
Average mileage|औसत माइलेज|सरासरी मायलेज
Average|औसत|सरासरी
All time|अब तक|आतापर्यंत
Try the demo car|डेमो कार आज़माएँ|डेमो कार वापरून पाहा
Start trip|यात्रा शुरू करें|प्रवास सुरू करा
End trip|यात्रा समाप्त करें|प्रवास संपवा
Choose gauges|मीटर चुनें|मीटर निवडा
Timer|टाइमर|टायमर
Trips record by themselves when the engine runs|इंजन चलने पर यात्रा अपने आप दर्ज होती है|इंजिन सुरू असताना प्रवास आपोआप नोंदवला जातो
Coolant|कूलेंट|कूलंट
Battery|बैटरी|बॅटरी
Economy now|अभी माइलेज|सध्याचे मायलेज
Fuel flow|ईंधन खपत|इंधन वापर
Engine load|इंजन लोड|इंजिन लोड
Throttle|थ्रॉटल|थ्रॉटल
Fuel level|ईंधन स्तर|इंधन पातळी
Speed|गति|वेग
Scan for trouble codes|खराबी कोड जाँचें|बिघाड कोड तपासा
Scan again|फिर जाँचें|पुन्हा तपासा
Scanning|जाँच हो रही है|तपासणी सुरू आहे
Engine lamp is on|इंजन लैंप जल रहा है|इंजिन लॅम्प सुरू आहे
No trouble codes|कोई खराबी कोड नहीं|कोणताही बिघाड कोड नाही
Clear trouble codes|खराबी कोड मिटाएँ|बिघाड कोड पुसा
Clear codes|कोड मिटाएँ|कोड पुसा
Emission self-tests|प्रदूषण स्व-परीक्षण|प्रदूषण स्व-चाचण्या
Ready|तैयार|तयार
Not finished|अधूरा|अपूर्ण
More|और|अधिक
Past scans|पिछली जाँचें|मागील तपासण्या
Vehicle and adapter details|वाहन और अडैप्टर की जानकारी|वाहन आणि अडॅप्टरची माहिती
Look up a code|कोड खोजें|कोड शोधा
Find my car|मेरी कार ढूँढें|माझी कार शोधा
Distance|दूरी|अंतर
Total time|कुल समय|एकूण वेळ
Top speed|अधिकतम गति|कमाल वेग
Moving average|चलते समय औसत|चालताना सरासरी
Idling|खड़े इंजन चालू|उभे असताना इंजिन सुरू
Hard braking|तेज़ ब्रेक|जोरात ब्रेक
Hard acceleration|तेज़ रफ़्तार पकड़ना|जोरात वेग वाढवणे
Business trip|कामकाजी यात्रा|कामाचा प्रवास
Delete trip|यात्रा हटाएँ|प्रवास हटवा
Schedule|समय-सारणी|वेळापत्रक
Costs|खर्चे|खर्च
Overdue|समय निकल गया|मुदत संपली
Coming up|जल्द आने वाला|लवकरच
Later|बाद में|नंतर
Done|हो गया|झाले
Add item|आइटम जोड़ें|आयटम जोडा
Add a set|सेट जोड़ें|संच जोडा
Add service|सर्विस जोड़ें|सर्व्हिस जोडा
Add expense|खर्च जोड़ें|खर्च जोडा
Add a paper|कागज़ जोड़ें|कागदपत्र जोडा
Add photo|फ़ोटो जोड़ें|फोटो जोडा
Service report / PDF|सर्विस रिपोर्ट / PDF|सर्व्हिस अहवाल / PDF
Last 12 months|पिछले 12 महीने|मागील 12 महिने
Per km, all costs|प्रति किमी, सभी खर्च|प्रति किमी, सर्व खर्च
Insurance and tax|बीमा और कर|विमा आणि कर
Insurance|बीमा|विमा
Repair|मरम्मत|दुरुस्ती
Cleaning|सफ़ाई|स्वच्छता
Parking|पार्किंग|पार्किंग
Fine|जुर्माना|दंड
Engine oil|इंजन ऑयल|इंजिन ऑइल
Oil filter|ऑयल फ़िल्टर|ऑइल फिल्टर
Air filter|एयर फ़िल्टर|एअर फिल्टर
Brake pads check|ब्रेक पैड जाँच|ब्रेक पॅड तपासणी
Insurance renewal|बीमा नवीनीकरण|विमा नूतनीकरण
PUC certificate|PUC प्रमाणपत्र|PUC प्रमाणपत्र
Tyre pressure|टायर का दबाव|टायरचा दाब
Add fill-up|ईंधन भरना जोड़ें|इंधन भरणे जोडा
Add charging|चार्जिंग जोड़ें|चार्जिंग जोडा
Fuel cost per km|प्रति किमी ईंधन खर्च|प्रति किमी इंधन खर्च
Fill-ups|भरा गया ईंधन|भरलेले इंधन
Export CSV|CSV निकालें|CSV काढा
Date|तारीख|तारीख
Filled to the top|टंकी पूरी भरी|टाकी पूर्ण भरली
Save|सेव करें|सेव्ह करा
Saved|सेव हो गया|सेव्ह झाले
Cancel|रद्द करें|रद्द करा
Close|बंद करें|बंद करा
Edit|बदलें|बदला
Lock|लॉक|लॉक
Hold to unlock|खोलने के लिए दबाए रखें|उघडण्यासाठी दाबून ठेवा
Assistant|असिस्टेंट|असिस्टंट
Sound|ध्वनि|ध्वनी
Traffic|ट्रैफ़िक|वाहतूक
Set speed limit|गति सीमा तय करें|वेगमर्यादा ठरवा
Waiting for GPS|GPS का इंतज़ार|GPS ची वाट पाहत आहे
Demo, not your car|डेमो, आपकी कार नहीं|डेमो, तुमची कार नाही
Garage|गैराज|गॅरेज
Add vehicle|वाहन जोड़ें|वाहन जोडा
Edit vehicle|वाहन बदलें|वाहन बदला
Add your car or bike|अपनी कार या बाइक जोड़ें|तुमची कार किंवा बाइक जोडा
Restore a backup|बैकअप वापस लाएँ|बॅकअप परत आणा
Car|कार|कार
Bike or scooter|बाइक या स्कूटर|बाइक किंवा स्कूटर
Brand|ब्रांड|ब्रँड
Model|मॉडल|मॉडेल
Variant|वेरिएंट|व्हेरिएंट
Name|नाम|नाव
Year|वर्ष|वर्ष
Number plate|नंबर प्लेट|नंबर प्लेट
Petrol|पेट्रोल|पेट्रोल
Diesel|डीज़ल|डिझेल
Electric|इलेक्ट्रिक|इलेक्ट्रिक
Display|डिस्प्ले|डिस्प्ले
Driving|ड्राइविंग|ड्रायव्हिंग
Your data|आपका डेटा|तुमचा डेटा
Theme|थीम|थीम
Text size|अक्षर का आकार|अक्षराचा आकार
Language|भाषा|भाषा
Dark|गहरा|गडद
Light|हल्का|उजळ
Emergency|आपातकाल|आणीबाणी
Call 112|112 पर कॉल करें|112 ला कॉल करा
OBD adapter|OBD अडैप्टर|OBD अडॅप्टर
Search|खोजें|शोधा
Searching|खोज जारी|शोध सुरू
Disconnect|डिस्कनेक्ट|डिस्कनेक्ट`;
const WORDS = { hi: new Map(), mr: new Map() };
LANG_ROWS.trim().split('\n').forEach(l => { const [e, h, m] = l.split('|'); WORDS.hi.set(e, h); WORDS.mr.set(e, m); });
let words = null;
/** Swaps whole labels only, so numbers and anything the user typed are left alone. */
function translate(root) {
  if (!words) return;
  const one = n => { const t = n.nodeValue, k = t.trim(), w = k && words.get(k); if (w && w !== k) n.nodeValue = t.replace(k, w); };
  if (root.nodeType === 3) return one(root);
  if (root.nodeType !== 1 || root.closest('#print,pre,.plate,[data-raw]')) return;
  const w = document.createTreeWalker(root, 4); let n; while ((n = w.nextNode())) if (!n.parentElement.closest('pre,.plate,[data-raw]')) one(n);
}
new MutationObserver(l => { if (words) for (const m of l) { if (m.type === 'characterData') translate(m.target); else m.addedNodes.forEach(translate); } })
  .observe(document.body, { childList: true, subtree: true, characterData: true });
