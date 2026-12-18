/* ============================================================
   All the words on the site, in English, Spanish and Catalan.
   {name}, {host}, {n}… are filled in by the app.
   A missing Spanish/Catalan string falls back to English.
   ============================================================ */
(function () {
  'use strict';

  var STRINGS = {
    en: {
      'kicker': 'PhD defense',
      'title': 'Fill the room!',
      'when': '{date} · {start}–{end} (Barcelona time)',
      'lang.label': 'Language',
      'cd.day': 'day', 'cd.days': 'days', 'cd.hour': 'hour', 'cd.hours': 'hours', 'cd.mins': 'min', 'cd.secs': 'sec',
      'cd.until': 'until the big day',
      'cd.live': "It's happening right now! 🎓",
      'cd.done': 'Doctor! 🎓 Thank you all 💖',

      'scene.label': "The room: see who's coming",
      'box.inperson': 'In person', 'box.inperson.sub': 'pica-pica after! 🥂',
      'box.online': 'Online', 'box.online.sub': 'front row from anywhere',
      'box.vibes': 'Good vibes jar', 'box.vibes.sub': "can't make it, sending courage 💪",
      'count.aria': '{n} people',
      'beFirst': 'Be the first!',
      'live': 'LIVE',
      'hostLabel': '{name} 🎓',
      'me': 'You!',
      'boardError': "Couldn't load the room. Trying again…",
      'mystery': ['Mystery guest 🎭', 'Secret agent 🕶️', 'Anonymous fan 🌟', 'Undercover friend 🕵️', 'Incognito legend 🦄', 'Silent cheerleader 📣'],

      'who': 'Who are you?',
      'whoText': 'Make your avatar and drop it where you will be.',
      'namePh': 'Your name',
      'nameHint': 'Your first name is enough.',
      'go': "Let's go!",
      'tooShort': 'Type at least 2 letters 🙂',
      'remembered': 'On this device:',
      'continueAs': "I'm {name} →",
      'whichOne': 'Which one are you?',
      'someoneElse': "None of these, I'm new here",
      'walkInTag': 'joined via the link',
      'rsvpdTag': 'already in',
      'notFoundTitle': 'Hmm, I can’t find “{name}”',
      'didYouMean': 'Did you mean…',
      'noSuggestions': 'No worries: the more the merrier!',
      'joinAs': 'Join as “{name}” 🎉',
      'tryAgain': 'Try another name',

      'hello': 'Hi {name}! 🎉',
      'helloNew': "So happy you're here! First, let's make your avatar.",
      'helloWalkIn': "Welcome, the more the merrier! Let's make your avatar.",
      'helloHost': 'Hello, Doctor-to-be! 🎓 Pick your look for the stage.',
      'notYou': 'Not {name}? Start over',
      'welcomeBack': 'Welcome back, {name}! 👋',
      'youAreIn': "You're in: {box}",
      'youAreHost': "You're on the stage 🎤",
      'menu.restyle': 'Restyle my avatar 🎨',
      'menu.move': 'Move me somewhere else 🚚',
      'menu.options': 'Name & food options ⚙️',
      'menu.bye': 'All good, thanks! 👋',
      'startOver': 'Not you? Start over',

      'unlockTitle': 'Is it really you? 🔐',
      'unlockText': 'Tap your 2 secret emojis, in order.',
      'badCode': 'Not quite! Try again ({n} tries left).',
      'tooMany': 'Too many tries 😅 Take a break and try again in 15 minutes.',
      'forgot': 'Forgot your emojis? Ask {host} to reset them.',

      'editorTitle': 'Make it you ✨',
      'shuffle': 'Shuffle',
      'tab.hair': 'Hair', 'tab.face': 'Face', 'tab.skin': 'Skin', 'tab.extras': 'Extras', 'tab.colors': 'Colours',
      'field.skin': 'Skin tone', 'field.hair': 'Hair style', 'field.hairColor': 'Hair colour', 'field.eyes': 'Eyes',
      'field.mouth': 'Mouth', 'field.acc': 'Accessory', 'field.top': 'Top', 'field.bg': 'Background',
      'hair.none': 'Bald', 'hair.short': 'Short', 'hair.spiky': 'Spiky', 'hair.bob': 'Bob', 'hair.long': 'Long',
      'hair.longcurly': 'Long curly', 'hair.afro': 'Afro', 'hair.bun': 'Bun', 'hair.ponytail': 'Ponytail',
      'hair.curly': 'Short curly', 'hair.braids': 'Braids',
      'field.beard': 'Facial hair', 'beard.none': 'None', 'beard.stubble': 'Stubble', 'beard.beard': 'Beard',
      'beard.moustache': 'Moustache', 'beard.goatee': 'Goatee',
      'eyes.dots': 'Classic', 'eyes.happy': 'Happy', 'eyes.wink': 'Wink', 'eyes.sparkle': 'Sparkly', 'eyes.sleepy': 'Chill',
      'mouth.smile': 'Smile', 'mouth.grin': 'Big grin', 'mouth.oh': 'Oh!', 'mouth.smirk': 'Smirk', 'mouth.tongue': 'Cheeky',
      'acc.none': 'None', 'acc.glasses': 'Glasses', 'acc.sunglasses': 'Sunglasses', 'acc.partyhat': 'Party hat',
      'acc.beanie': 'Beanie', 'acc.flower': 'Flower', 'acc.headphones': 'Headphones',
      'colorN': 'Colour {n}',
      'next': 'Next →',
      'back': '← Back',

      'placeTitle': 'Where will you be?',
      'placeText': 'Drag your avatar into a box…',
      'dragMe': 'Drag me!',
      'orTap': '…or tap one:',

      'optionsTitle': 'Almost done!',
      'showName': 'Show my name on the board',
      'showNameOn': 'Everyone will see your name next to your avatar.',
      'showNameOff': 'You’ll appear as “{label}”. Your name stays secret (but if your avatar looks a lot like you, people may guess!).',
      'foodLabel': 'Food notes for the pica-pica',
      'foodPh': 'Allergies, vegetarian, no gluten…',
      'foodHint': 'Optional. Only {host} will see this.',

      'lockTitle': 'Pick your secret code 🔐',
      'lockNewTitle': 'Pick a new secret code 🔐',
      'lockText': 'Tap 2 emojis, in order, so nobody else can move your avatar. This device will remember you.',
      'lockHint': "Remember them! You'll need them on another phone or computer.",
      'clear': 'Clear',
      'slot': 'Emoji {n}',
      'emptySlot': 'empty',

      'save': 'Save my spot! 🎉',
      'saveHost': 'Save my look 🎓',
      'saveChanges': 'Save changes ✨',
      'saving': 'Saving…',
      'loading': 'Looking…',

      'done.inperson': 'See you there! 🥂',
      'done.online': 'See you on screen! 💻',
      'done.vibes': 'Vibes received! 💖',
      'done.host': 'Looking sharp, Doctor! 🎓',
      'doneText.inperson': "You're in the room, and there's pica-pica with your name on it.",
      'doneText.online': "You've got a front-row seat on the big screen. The link is in the calendar invite.",
      'doneText.vibes': "Thank you! Your good vibes are in the jar and they'll be felt on the day.",
      'doneText.host': 'Your avatar is on the stage. Now go share the link!',
      'change': 'Change something',

      'err.network': "Oops, I couldn't reach the server. Check your connection and try again.",
      'err.generic': 'Something went wrong. Please try again.',
      'err.notFound': "I couldn't find that RSVP any more. Try your name again.",
      'err.busy': 'Lots of people answering at once! Try again in a moment.',
      'err.full': 'The list is full. Please contact {host}.',
      'err.locked': 'This device was forgotten. Enter your emojis to continue.',

      'footer': 'Made with 💖 (and a lot of coffee) for my PhD defense',

      'mock.title': '🧪 Mock mode',
      'mock.text': 'Nothing leaves this browser. Try {names}. Sample guests who already answered use the code 🎉🦄. Type "{host}" to set the host look.',
      'mock.textCsv': 'Nothing leaves this browser. Guest list loaded from guests.csv ({n} people): type any first name. Type "{host}" to set the host look.',
      'mock.newDevice': 'Pretend I’m a new device',
      'mock.reset': 'Reset mock data',
      'mock.resetConfirm': 'Delete all mock RSVPs saved in this browser?'
    },

    es: {
      'kicker': 'Defensa de tesis',
      'title': '¡Llena la sala!',
      'when': '{date} · {start}–{end} (hora de Barcelona)',
      'lang.label': 'Idioma',
      'cd.day': 'día', 'cd.days': 'días', 'cd.hour': 'hora', 'cd.hours': 'horas', 'cd.mins': 'min', 'cd.secs': 'seg',
      'cd.until': 'para el gran día',
      'cd.live': '¡Está pasando ahora mismo! 🎓',
      'cd.done': '¡Doctora! 🎓 Gracias a todo el mundo 💖',

      'scene.label': 'La sala: mira quién viene',
      'box.inperson': 'En persona', 'box.inperson.sub': '¡con pica-pica después! 🥂',
      'box.online': 'En línea', 'box.online.sub': 'primera fila desde cualquier sitio',
      'box.vibes': 'Bote de buenas vibras', 'box.vibes.sub': 'no puedo ir, pero mando ánimos 💪',
      'count.aria': '{n} personas',
      'beFirst': '¡Estrena la caja!',
      'live': 'EN DIRECTO',
      'me': '¡Tú!',
      'boardError': 'No he podido cargar la sala. Lo vuelvo a intentar…',
      'mystery': ['Persona misteriosa 🎭', 'Agente secreto 🕶️', 'Fan anónimo 🌟', 'Amistad de incógnito 🕵️', 'Leyenda de incógnito 🦄', 'Ánimo silencioso 📣'],

      'who': '¿Quién eres?',
      'whoText': 'Crea tu avatar y déjalo donde vayas a estar.',
      'namePh': 'Tu nombre',
      'nameHint': 'Con tu nombre basta.',
      'go': '¡Vamos!',
      'tooShort': 'Escribe al menos 2 letras 🙂',
      'remembered': 'En este dispositivo:',
      'continueAs': 'Soy {name} →',
      'whichOne': '¿Cuál eres tú?',
      'someoneElse': 'Ninguno, es mi primera vez aquí',
      'walkInTag': 'se apuntó por el enlace',
      'rsvpdTag': 'ya está dentro',
      'notFoundTitle': 'Mmm, no encuentro a «{name}»',
      'didYouMean': '¿Quizás eres…',
      'noSuggestions': 'No pasa nada: ¡cuantos más, mejor!',
      'joinAs': 'Entrar como «{name}» 🎉',
      'tryAgain': 'Probar otro nombre',

      'hello': '¡Hola, {name}! 🎉',
      'helloNew': '¡Qué alegría que estés aquí! Primero, vamos a crear tu avatar.',
      'helloWalkIn': '¡Te damos la bienvenida, cuantos más mejor! Vamos a crear tu avatar.',
      'helloHost': '¡Hola, futura doctora! 🎓 Elige tu look para el escenario.',
      'notYou': '¿No eres {name}? Empezar de nuevo',
      'welcomeBack': '¡Hola de nuevo, {name}! 👋',
      'youAreIn': 'Estás en: {box}',
      'youAreHost': 'Estás en el escenario 🎤',
      'menu.restyle': 'Cambiar mi avatar 🎨',
      'menu.move': 'Cambiarme de sitio 🚚',
      'menu.options': 'Opciones de nombre y comida ⚙️',
      'menu.bye': '¡Todo bien, gracias! 👋',
      'startOver': '¿No eres tú? Empezar de nuevo',

      'unlockTitle': '¿Eres tú de verdad? 🔐',
      'unlockText': 'Toca tus 2 emojis secretos, en orden.',
      'badCode': '¡Casi! Prueba otra vez (te quedan {n} intentos).',
      'tooMany': 'Demasiados intentos 😅 Descansa y vuelve a probar en 15 minutos.',
      'forgot': '¿Olvidaste tus emojis? Pídele a {host} que los reinicie.',

      'editorTitle': 'Hazlo a tu estilo ✨',
      'shuffle': 'Al azar',
      'tab.hair': 'Pelo', 'tab.face': 'Cara', 'tab.skin': 'Piel', 'tab.extras': 'Extras', 'tab.colors': 'Colores',
      'field.skin': 'Tono de piel', 'field.hair': 'Peinado', 'field.hairColor': 'Color de pelo', 'field.eyes': 'Ojos',
      'field.mouth': 'Boca', 'field.acc': 'Accesorio', 'field.top': 'Camiseta', 'field.bg': 'Fondo',
      'hair.none': 'Sin pelo', 'hair.short': 'Corto', 'hair.spiky': 'De punta', 'hair.bob': 'Media melena', 'hair.long': 'Largo',
      'hair.longcurly': 'Largo rizado', 'hair.afro': 'Afro', 'hair.bun': 'Moño', 'hair.ponytail': 'Coleta',
      'hair.curly': 'Rizado corto', 'hair.braids': 'Trenzas',
      'field.beard': 'Vello facial', 'beard.none': 'Nada', 'beard.stubble': 'Barba de tres días', 'beard.beard': 'Barba',
      'beard.moustache': 'Bigote', 'beard.goatee': 'Perilla',
      'eyes.dots': 'Clásicos', 'eyes.happy': 'Felices', 'eyes.wink': 'Guiño', 'eyes.sparkle': 'Brillantes', 'eyes.sleepy': 'Relajados',
      'mouth.smile': 'Sonrisa', 'mouth.grin': 'Sonrisa grande', 'mouth.oh': '¡Oh!', 'mouth.smirk': 'Media sonrisa', 'mouth.tongue': 'Lengua fuera',
      'acc.none': 'Nada', 'acc.glasses': 'Gafas', 'acc.sunglasses': 'Gafas de sol', 'acc.partyhat': 'Gorro de fiesta',
      'acc.beanie': 'Gorro de lana', 'acc.flower': 'Flor', 'acc.headphones': 'Auriculares',
      'colorN': 'Color {n}',
      'next': 'Siguiente →',
      'back': '← Atrás',

      'placeTitle': '¿Dónde estarás?',
      'placeText': 'Arrastra tu avatar a una caja…',
      'dragMe': '¡Arrástrame!',
      'orTap': '…o toca una:',

      'optionsTitle': '¡Ya casi está!',
      'showName': 'Mostrar mi nombre en el tablero',
      'showNameOn': 'Todo el mundo verá tu nombre junto a tu avatar.',
      'showNameOff': 'Aparecerás como «{label}». Tu nombre queda en secreto (aunque, si tu avatar se te parece mucho, quizá te reconozcan).',
      'foodLabel': 'Notas de comida para el pica-pica',
      'foodPh': 'Alergias, vegetariano, sin gluten…',
      'foodHint': 'Opcional. Solo lo verá {host}.',

      'lockTitle': 'Elige tu código secreto 🔐',
      'lockNewTitle': 'Elige un nuevo código secreto 🔐',
      'lockText': 'Toca 2 emojis, en orden, para que nadie más pueda mover tu avatar. Este dispositivo te recordará.',
      'lockHint': '¡Recuérdalos! Los necesitarás en otro móvil u ordenador.',
      'clear': 'Borrar',
      'slot': 'Emoji {n}',
      'emptySlot': 'vacío',

      'save': '¡Guardar mi sitio! 🎉',
      'saveHost': 'Guardar mi look 🎓',
      'saveChanges': 'Guardar cambios ✨',
      'saving': 'Guardando…',
      'loading': 'Buscando…',

      'done.inperson': '¡Nos vemos allí! 🥂',
      'done.online': '¡Nos vemos en pantalla! 💻',
      'done.vibes': '¡Vibras recibidas! 💖',
      'done.host': '¡Qué estilazo, doctora! 🎓',
      'doneText.inperson': 'Ya estás en la sala, y hay pica-pica esperándote.',
      'doneText.online': 'Tienes asiento en primera fila en la pantalla. El enlace está en la invitación del calendario.',
      'doneText.vibes': '¡Gracias! Tus buenas vibras ya están en el bote y se notarán el gran día.',
      'doneText.host': 'Tu avatar ya está en el escenario. ¡A compartir el enlace!',
      'change': 'Cambiar algo',

      'err.network': 'Vaya, no he podido conectar con el servidor. Revisa tu conexión y vuelve a intentarlo.',
      'err.generic': 'Algo ha fallado. Inténtalo de nuevo.',
      'err.notFound': 'Ya no encuentro esa respuesta. Vuelve a escribir tu nombre.',
      'err.busy': '¡Mucha gente respondiendo a la vez! Prueba en un momento.',
      'err.full': 'La lista está llena. Contacta con {host}.',
      'err.locked': 'Este dispositivo se ha olvidado. Toca tus emojis para continuar.',

      'footer': 'Hecho con 💖 (y mucho café) para mi defensa de tesis'
    },

    ca: {
      'kicker': 'Defensa de tesi',
      'title': 'Omple la sala!',
      'when': '{date} · {start}–{end} (hora de Barcelona)',
      'lang.label': 'Idioma',
      'cd.day': 'dia', 'cd.days': 'dies', 'cd.hour': 'hora', 'cd.hours': 'hores', 'cd.mins': 'min', 'cd.secs': 'seg',
      'cd.until': 'per al gran dia',
      'cd.live': 'Està passant ara mateix! 🎓',
      'cd.done': 'Doctora! 🎓 Gràcies a tothom 💖',

      'scene.label': 'La sala: mira qui ve',
      'box.inperson': 'En persona', 'box.inperson.sub': 'amb pica-pica després! 🥂',
      'box.online': 'En línia', 'box.online.sub': 'primera fila des de qualsevol lloc',
      'box.vibes': 'Pot de bones vibracions', 'box.vibes.sub': 'no puc venir, però envio ànims 💪',
      'count.aria': '{n} persones',
      'beFirst': 'Estrena la caixa!',
      'live': 'EN DIRECTE',
      'me': 'Tu!',
      'boardError': "No he pogut carregar la sala. Ho torno a provar…",
      'mystery': ['Persona misteriosa 🎭', 'Agent secret 🕶️', 'Fan anònim 🌟', "Amistat d'incògnit 🕵️", "Llegenda d'incògnit 🦄", 'Ànims silenciosos 📣'],

      'who': 'Qui ets?',
      'whoText': "Crea el teu avatar i deixa'l on seràs.",
      'namePh': 'El teu nom',
      'nameHint': "Amb el teu nom n'hi ha prou.",
      'go': 'Som-hi!',
      'tooShort': 'Escriu almenys 2 lletres 🙂',
      'remembered': 'En aquest dispositiu:',
      'continueAs': 'Sóc {name} →',
      'whichOne': 'Quin ets tu?',
      'someoneElse': 'Cap, és la meva primera vegada aquí',
      'walkInTag': "s'hi va apuntar per l'enllaç",
      'rsvpdTag': 'ja hi és',
      'notFoundTitle': 'Mmm, no trobo «{name}»',
      'didYouMean': 'Potser ets…',
      'noSuggestions': 'Cap problema: com més serem, més riurem!',
      'joinAs': 'Entrar com a «{name}» 🎉',
      'tryAgain': 'Provar un altre nom',

      'hello': 'Hola, {name}! 🎉',
      'helloNew': 'Quina alegria que siguis aquí! Primer, fem el teu avatar.',
      'helloWalkIn': 'Et donem la benvinguda, com més serem, més riurem! Fem el teu avatar.',
      'helloHost': "Hola, futura doctora! 🎓 Tria el teu look per a l'escenari.",
      'notYou': 'No ets {name}? Torna a començar',
      'welcomeBack': 'Hola de nou, {name}! 👋',
      'youAreIn': 'Ets a: {box}',
      'youAreHost': "Ets a l'escenari 🎤",
      'menu.restyle': 'Canviar el meu avatar 🎨',
      'menu.move': "Canviar-me de lloc 🚚",
      'menu.options': 'Opcions de nom i menjar ⚙️',
      'menu.bye': 'Tot bé, gràcies! 👋',
      'startOver': 'No ets tu? Torna a començar',

      'unlockTitle': 'Ets tu de veritat? 🔐',
      'unlockText': 'Toca els teus 2 emojis secrets, en ordre.',
      'badCode': 'Gairebé! Torna-ho a provar (et queden {n} intents).',
      'tooMany': "Massa intents 😅 Descansa i torna-ho a provar d'aquí a 15 minuts.",
      'forgot': 'Has oblidat els teus emojis? Demana a {host} que els reiniciï.',

      'editorTitle': 'Fes-lo al teu estil ✨',
      'shuffle': "A l'atzar",
      'tab.hair': 'Cabell', 'tab.face': 'Cara', 'tab.skin': 'Pell', 'tab.extras': 'Extres', 'tab.colors': 'Colors',
      'field.skin': 'To de pell', 'field.hair': 'Pentinat', 'field.hairColor': 'Color del cabell', 'field.eyes': 'Ulls',
      'field.mouth': 'Boca', 'field.acc': 'Accessori', 'field.top': 'Samarreta', 'field.bg': 'Fons',
      'hair.none': 'Sense cabell', 'hair.short': 'Curt', 'hair.spiky': 'De punta', 'hair.bob': 'Mitja melena', 'hair.long': 'Llarg',
      'hair.longcurly': 'Llarg arrissat', 'hair.afro': 'Afro', 'hair.bun': 'Monyo', 'hair.ponytail': 'Cua',
      'hair.curly': 'Arrissat curt', 'hair.braids': 'Trenes',
      'field.beard': 'Pèl facial', 'beard.none': 'Res', 'beard.stubble': 'Barba de tres dies', 'beard.beard': 'Barba',
      'beard.moustache': 'Bigoti', 'beard.goatee': 'Barba de boc',
      'eyes.dots': 'Clàssics', 'eyes.happy': 'Feliços', 'eyes.wink': "Picada d'ull", 'eyes.sparkle': 'Brillants', 'eyes.sleepy': 'Relaxats',
      'mouth.smile': 'Somriure', 'mouth.grin': 'Gran somriure', 'mouth.oh': 'Oh!', 'mouth.smirk': 'Mig somriure', 'mouth.tongue': 'Llengua fora',
      'acc.none': 'Res', 'acc.glasses': 'Ulleres', 'acc.sunglasses': 'Ulleres de sol', 'acc.partyhat': 'Barret de festa',
      'acc.beanie': 'Gorra de llana', 'acc.flower': 'Flor', 'acc.headphones': 'Auriculars',
      'colorN': 'Color {n}',
      'next': 'Següent →',
      'back': '← Enrere',

      'placeTitle': 'On seràs?',
      'placeText': 'Arrossega el teu avatar a una caixa…',
      'dragMe': "Arrossega'm!",
      'orTap': '…o toca’n una:',

      'optionsTitle': 'Ja gairebé està!',
      'showName': 'Mostrar el meu nom al tauler',
      'showNameOn': 'Tothom veurà el teu nom al costat del teu avatar.',
      'showNameOff': 'Apareixeràs com a «{label}». El teu nom queda en secret (però, si el teu avatar s’assembla molt a tu, potser et reconeixeran).',
      'foodLabel': 'Notes de menjar per al pica-pica',
      'foodPh': 'Al·lèrgies, vegetarià, sense gluten…',
      'foodHint': 'Opcional. Només ho veurà {host}.',

      'lockTitle': 'Tria el teu codi secret 🔐',
      'lockNewTitle': 'Tria un codi secret nou 🔐',
      'lockText': 'Toca 2 emojis, en ordre, perquè ningú més pugui moure el teu avatar. Aquest dispositiu et recordarà.',
      'lockHint': "Recorda'ls! Els necessitaràs en un altre mòbil o ordinador.",
      'clear': 'Esborrar',
      'slot': 'Emoji {n}',
      'emptySlot': 'buit',

      'save': 'Desa el meu lloc! 🎉',
      'saveHost': 'Desa el meu look 🎓',
      'saveChanges': 'Desa els canvis ✨',
      'saving': 'Desant…',
      'loading': 'Buscant…',

      'done.inperson': 'Ens veiem allà! 🥂',
      'done.online': 'Ens veiem a la pantalla! 💻',
      'done.vibes': 'Vibracions rebudes! 💖',
      'done.host': 'Quin estil, doctora! 🎓',
      'doneText.inperson': 'Ja ets a la sala, i hi ha pica-pica esperant-te.',
      'doneText.online': "Tens seient de primera fila a la pantalla. L'enllaç és a la invitació del calendari.",
      'doneText.vibes': 'Gràcies! Les teves bones vibracions ja són al pot i es notaran el gran dia.',
      'doneText.host': "El teu avatar ja és a l'escenari. Ara a compartir l'enllaç!",
      'change': 'Canviar alguna cosa',

      'err.network': 'Vaja, no he pogut connectar amb el servidor. Revisa la connexió i torna-ho a provar.',
      'err.generic': 'Alguna cosa ha fallat. Torna-ho a provar.',
      'err.notFound': 'Ja no trobo aquesta resposta. Torna a escriure el teu nom.',
      'err.busy': "Molta gent responent alhora! Prova-ho d'aquí a un moment.",
      'err.full': 'La llista és plena. Contacta amb {host}.',
      'err.locked': "Aquest dispositiu s'ha oblidat. Toca els teus emojis per continuar.",

      'footer': 'Fet amb 💖 (i molt de cafè) per a la meva defensa de tesi'
    }
  };

  var SUPPORTED = ['en', 'es', 'ca'];
  var LOCALES = { en: 'en-GB', es: 'es-ES', ca: 'ca-ES' };
  var STORAGE_KEY = 'rsvp.lang';
  var defaults = {};

  function detect() {
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* private mode */ }
    if (SUPPORTED.indexOf(saved) !== -1) return saved;
    var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < prefs.length; i++) {
      var code = String(prefs[i]).toLowerCase().split('-')[0];
      if (SUPPORTED.indexOf(code) !== -1) return code;
    }
    var fallback = (window.RSVP_CONFIG && window.RSVP_CONFIG.fallbackLang) || 'en';
    return SUPPORTED.indexOf(fallback) !== -1 ? fallback : 'en';
  }

  var lang = detect();

  /** Text for a key, with {placeholders} filled in. Always insert the result with textContent. */
  function t(key, vars) {
    var s = STRINGS[lang][key];
    if (s === undefined) s = STRINGS.en[key];
    if (s === undefined) return key;
    if (Array.isArray(s)) return s.join(', ');
    var all = {};
    var k;
    for (k in defaults) all[k] = defaults[k];
    if (vars) for (k in vars) all[k] = vars[k];
    return s.replace(/\{(\w+)\}/g, function (m, name) { return name in all ? String(all[name]) : m; });
  }

  function list(key) {
    var v = STRINGS[lang][key] || STRINGS.en[key];
    return Array.isArray(v) ? v : [];
  }

  /** Fills every element marked with data-i18n (text), data-i18n-placeholder, data-i18n-aria or data-i18n-title. */
  function apply(root) {
    root = root || document;
    var nodes = root.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = t(nodes[i].getAttribute('data-i18n'));
    nodes = root.querySelectorAll('[data-i18n-placeholder]');
    for (i = 0; i < nodes.length; i++) nodes[i].setAttribute('placeholder', t(nodes[i].getAttribute('data-i18n-placeholder')));
    nodes = root.querySelectorAll('[data-i18n-aria]');
    for (i = 0; i < nodes.length; i++) nodes[i].setAttribute('aria-label', t(nodes[i].getAttribute('data-i18n-aria')));
    nodes = root.querySelectorAll('[data-i18n-title]');
    for (i = 0; i < nodes.length; i++) nodes[i].setAttribute('title', t(nodes[i].getAttribute('data-i18n-title')));
    document.documentElement.lang = lang;
  }

  function setLang(next) {
    if (SUPPORTED.indexOf(next) === -1 || next === lang) return;
    lang = next;
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* ignore */ }
    apply();
    window.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
  }

  window.I18N = {
    t: t,
    list: list,
    apply: apply,
    setLang: setLang,
    setDefaults: function (vars) { defaults = vars || {}; },
    get lang() { return lang; },
    get locale() { return LOCALES[lang]; },
    SUPPORTED: SUPPORTED
  };
})();
