// Words that the speech model reads wrong, with their correct sound in the phonetic alphabet of espeak. ˈ comes before the vowel with the main stress.
// The words are complete: Each form of a word (Pirat, Piraten) needs its own entry. tools/voices.py reads this list too.

export const SOUNDS: Readonly<Record<string, string>> = {
  // Names
  'Margarete': 'maɾɡarˈeːtə', 'Margaretes': 'maɾɡarˈeːtəs', 'Krakeel': 'krakˈeːl', 'Krakeels': 'krakˈeːls', 'Kunigunde': 'kuːnɪɡˈʊndə', 'Ottilie': 'ɔtˈiːlɪʲə',
  'Hannibal': 'hˈanɪbal', 'Kolumbus': 'koːlˈʊmbʊs', 'Blackbeard': 'blˈɛkbiːɾt', 'Calico': 'kˈalɪkoː', 'Celeste': 'sɛlˈɛst', 'Britney': 'brˈɪtniː', 'Spears': 'spˈiːɾs',
  'Mary': 'mˈɛːriː', 'Morgan': 'mˈɔɾɡən', 'Cook': 'kˈʊk', 'Stede': 'stˈiːd', 'Vasa': 'vˈɑːzɑː', 'Titanic': 'tiːtˈɑːnɪk',
  // The stress is on the wrong part
  'Ahoi': 'ahˈɔø', 'Applaus': 'aplˈaʊs', 'Halunken': 'halˈʊŋkən', 'Jawohl': 'javˈoːl', 'Kapitän': 'kapiːtˈɛːn', 'Kapitäne': 'kapiːtˈɛːnə', 'Kapitänin': 'kapiːtˈɛːnɪn', 'kaputt': 'kapˈʊt', 'Latein': 'latˈaɪn',
  'Laterne': 'latˈɛɾnə', 'Legende': 'leːɡˈɛndə', 'Matrose': 'matrˈoːzə', 'Matrosen': 'matrˈoːzən', 'Orakel': 'oːrˈɑːkəl', 'Papagei': 'papaɡˈaɪ', 'Papageienfreund': 'papaɡˈaɪənfrˌɔønt',
  'Papageienfutter': 'papaɡˈaɪənfˌʊtɜ', 'Parfüm': 'paɾfˈyːm', 'Pinguine': 'pˈɪŋɡuːiːnə', 'Taverne': 'tavˈɛɾnə', 'Tavernen': 'tavˈɛɾnən', 'Telefonnummern': 'teːleːfˈoːnnˌʊmɜn', 'Toilette': 'toalˈɛtə',
  'dazwischen': 'datsvˈɪʃən', 'miteinander': 'mɪtaɪnˈandɜ', 'umsonst': 'ʊmzˈɔnst', 'vergesse': 'fɛɾɡˈɛsə', 'voran': 'foːrˈan', 'Wofür': 'voːfˈyːɾ', 'Wovon': 'voːfˈɔn', 'Untergang': 'ˈʊntɜɡˌaŋ',
  // Two words in one
  'Badeenten': 'bˈɑːdəˌɛntən', 'Badewanne': 'bˈɑːdəvˌanə', 'Hängematte': 'hˈɛŋəmˌatə', 'Kanonenfutter': 'kanˈoːnənfˌʊtɜ', 'Kanonenkugeln': 'kanˈoːnənkˌuːɡəln', 'Laderaum': 'lˈɑːdərˌaʊm',
  'Langeweile': 'lˈaŋəvˌaɪlə', 'Liegestütze': 'lˈiːɡəʃtˌʏtsə', 'Lösegeld': 'lˈøːzəɡˌɛlt', 'Menschenkenner': 'mˈɛnʃənkˌɛnɜ', 'Piratencrew': 'piːrˈɑːtənkrˌuː', 'Piratenflagge': 'piːrˈɑːtənflˌaɡə',
  'Piratenpack': 'piːrˈɑːtənpˌak', 'Piratenschiffen': 'piːrˈɑːtənʃˌɪfən', 'Pokergesicht': 'pˈoːkɜɡəzˌɪçt', 'Schiffskater': 'ʃˈɪfskˌɑːtɜ', 'Schmuggelware': 'ʃmˈʊɡəlvˌɑːrə',
  'Lügengeschichten': 'lˈyːɡənɡəʃˌɪçtən', 'Nirgendwohin': 'nˈɪɾɡəntvoːhˌɪn', 'Postgeheimnis': 'pˈɔstɡəhˌaɪmnɪs', 'Riesenwelle': 'rˈiːzənvˌɛlə', 'losgefahren': 'lˈoːsɡəfˌɑːrən', 'losgesegelt': 'lˈoːsɡəzˌeːɡəlt', 'weggeflogen': 'vˈɛkɡəflˌoːɡən',
  // A long vowel is too short, or a short one too long
  'Durst': 'dˈʊɾst', 'Elster': 'ˈɛlstɜ', 'Fernglas': 'fˈɛɾnɡlɑːs', 'Fluch': 'flˈuːx', 'Fluchmagnet': 'flˈuːxmaɡnˌeːt', 'Flüche': 'flˈyːçə', 'verfluchen': 'fɛɾflˈuːxən', 'Geizhals': 'ɡˈaɪtshals', 'Gnade': 'ɡnˈɑːdə',
  'Hals': 'hˈals', 'Handys': 'hˈɛndiːs', 'Container': 'kɔntˈeːnɜ', 'Ladung': 'lˈɑːdʊŋ', 'Nagel': 'nˈɑːɡəl', 'nageln': 'nˈɑːɡəln', 'Piratin': 'piːrˈɑːtɪn', 'Pssst': 'pst', 'Schnabel': 'ʃnˈɑːbəl', 'Schreihals': 'ʃrˈaɪhals', 'Seebär': 'zˈeːbɛːɾ',
  'Ölmantel': 'ˈøːlmantəl', 'Südsee': 'zˈyːtzeː', 'Tafel': 'tˈɑːfəl', 'Wegweiser': 'vˈeːkvaɪzɜ', 'bläst': 'blˈɛːst', 'gehörte': 'ɡəhˈøːɾtə', 'größte': 'ɡrˈøːstə', 'Größter': 'ɡrˈøːstɜ', 'grüßt': 'ɡrˈyːst', 'höchste': 'hˈøːçstə', 'regnet': 'rˈeːɡnət',
  'ruft': 'rˈuːft', 'schläft': 'ʃlˈɛːft',
  // Too near to another word: "Ruhm" sounds like "Rum"
  'Ruhm': 'rˈuːuːm',
  // A wrong sound: "Cäsar" with k, "Kriegsschiffe" with ch, "Holt" with a short o
  'Appetit': 'ˌapeːtˈiːt', 'Arche': 'ˈaɾçə', 'aufgemalt': 'ˈaʊfɡəmˌɑːlt', 'Bart': 'bˈɑːɾt', 'belagerte': 'bəlˈɑːɡɜtə', 'beschlagnahmt': 'bəʃlˈɑːknˌɑːmt', 'bezaubernd': 'bətsˈaʊbɜnt',
  'Brotfruchtbäume': 'brˈoːtfrʊxtbˌɔømə', 'Caligula': 'kalˈiːɡuːlɑː', 'Crew': 'krˈuː', 'Cäsar': 'tsˈɛːzɑːɾ', 'danach': 'danˈɑːx', 'dran': 'drˈan', 'drin': 'drˈɪn', 'garantiert': 'ɡarantˈiːɾt', 'geflucht': 'ɡəflˈuːxt',
  'gegenseitig': 'ɡˈeːɡənzˌaɪtɪç', 'gehört': 'ɡəhˈøːɾt', 'gemalt': 'ɡəmˈɑːlt', 'geradeaus': 'ɡərˌɑːdəˈaʊs', 'gewachsen': 'ɡəvˈaksən', 'Grog': 'ɡrˈɔk', 'Gutgläubiger': 'ɡˈuːtɡlˌɔøbɪɡɜ',
  'hergetraut': 'hˈeːɾɡətrˌaʊt', 'hinterher': 'hɪntɜhˈeːɾ', 'Holt': 'hˈoːlt', 'holt': 'hˈoːlt', 'Höhlenfuchs': 'hˈøːlənfˌʊks', 'Hört': 'hˈøːɾt', 'hört': 'hˈøːɾt', 'Island': 'ˈiːslant',
  'Kriegsschiffe': 'krˈiːksʃˌɪfə', 'losfahren': 'lˈoːsfˌɑːrən', 'Lügner': 'lˈyːɡnɜ', 'Malt': 'mˈɑːlt', 'malt': 'mˈɑːlt', 'Meeresgrund': 'mˈeːrəsɡrˌʊnt', 'Mondfinsternis': 'mˈoːntfˌɪnstɜnɪs',
  'Nachrichten': 'nˈɑːxrˌɪçtən', 'nachsehen': 'nˈɑːxzˌeːən', 'nachzähle': 'nˈɑːxtsˌɛːlə', 'nervte': 'nˈɛɾftə', 'nächste': 'nˈɛːçstə', 'Nächste': 'nˈɛːçstə', 'nächsten': 'nˈɛːçstən', 'Nächstes': 'nˈɛːçstəs',
  'Prost': 'prˈoːst', 'rausgeworfen': 'rˈaʊsɡəvˌɔɾfən', 'Reingefallen': 'rˈaɪnɡəfˌalən', 'reingefallen': 'rˈaɪnɡəfˌalən', 'Roswitha': 'rɔsvˈiːtɑː', 'Rätselknacker': 'rˈɛːtsəlknˌakɜ', 'scannt': 'skˈɛnt',
  'Schiffsarzt': 'ʃˈɪfsˌɑːɾtst', 'Schlaflied': 'ʃlˈɑːfliːt', 'schwört': 'ʃvˈøːɾt', 'sechsten': 'zˈɛkstən', 'Seepferdchen': 'zˈeːpfˌeːɾtçən', 'Spätzünder': 'ʃpˈɛːttsˌʏndɜ', 'spülte': 'ʃpˈyːltə',
  'Spürnase': 'ʃpˈyːɾnˌɑːzə', 'Strafzettel': 'ʃtrˈɑːftsˌɛtəl', 'Störtebeker': 'ʃtˈœɾtəbˌeːkɜ', 'Tagelang': 'tˈɑːɡəlˌaŋ', 'unterwegs': 'ʊntɜvˈeːks', 'verflucht': 'fɛɾflˈuːxt', 'vor': 'foːɾ', 'Vor': 'foːɾ',
  'wegwerfen': 'vˈɛkvˌɛɾfən', 'Weltumseglung': 'vˈɛltʊmzˌeːɡlʊŋ', 'werde': 'vˌeːɾdə', 'werden': 'vˌeːɾdən', 'werdet': 'vˌeːɾdət', 'wert': 'vˈeːɾt', 'Wert': 'vˈeːɾt', 'wertlos': 'vˈeːɾtloːs',
  'zerstörte': 'tsɛɾʃtˈøːɾtə', 'zufällig': 'tsˈuːfˌɛlɪç', 'zugebissen': 'tsˈuːɡəbˌɪsən', 'zugesehen': 'tsˈuːɡəzˌeːən', 'zuhast': 'tsˈuːhˌast', 'zumachst': 'tsˈuːmˌaxst',
};
