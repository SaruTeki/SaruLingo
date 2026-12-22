/* SaruLingo website copy — Français, English, Deutsch, Español, Português (Brasil). */
(function () {
  "use strict";

  var LANGUAGES = ["fr", "en", "de", "es", "pt-BR"];

  /* Theme names follow src/userplugins/saruTranslate/themes.ts (order of the theme picker). */
  var THEMES = [
    { id: "cyberpunk", names: ["Cyberpunk", "Cyberpunk", "Cyberpunk", "Cyberpunk", "Cyberpunk"], colors: ["#ae5bff", "#7357fa", "#ff49c5"] },
    { id: "synthwave", names: ["Synthwave", "Synthwave", "Synthwave", "Synthwave", "Synthwave"], colors: ["#f769ec", "#6223b5", "#ff9d59"] },
    { id: "nebula", names: ["Nébuleuse", "Nebula", "Nebel", "Nebulosa", "Nebulosa"], colors: ["#b890fa", "#623e9d", "#e08db9"] },
    { id: "midnight", names: ["Minuit", "Midnight", "Mitternacht", "Medianoche", "Meia-noite"], colors: ["#99a9ff", "#47598d", "#b5a3df"] },
    { id: "hollowknight", names: ["Hollow Knight", "Hollow Knight", "Hollow Knight", "Hollow Knight", "Hollow Knight"], colors: ["#f2efe4", "#071320", "#8fe9ff"] },
    { id: "silksong", names: ["Silksong", "Silksong", "Silksong", "Silksong", "Silksong"], colors: ["#e8493e", "#6b1a22", "#e6b45c"] },
    { id: "ocean", names: ["Océan", "Ocean", "Ozean", "Océano", "Oceano"], colors: ["#49baff", "#126ca7", "#37dacd"] },
    { id: "ice", names: ["Glacier", "Glacier", "Gletscher", "Glaciar", "Geleira"], colors: ["#c7e3f6", "#6d99b6", "#cdd7ed"] },
    { id: "glass", names: ["Verre", "Glass", "Glas", "Cristal", "Vidro"], colors: ["#9dd8f2", "#527a9d", "#ccb5f4"] },
    { id: "lagoon", names: ["Lagon", "Lagoon", "Lagune", "Laguna", "Lagoa"], colors: ["#6de6ce", "#197e7b", "#a3d8ef"] },
    { id: "aurora", names: ["Aurore boréale", "Aurora", "Polarlicht", "Aurora boreal", "Aurora boreal"], colors: ["#59e6c5", "#317e92", "#a78bfa"] },
    { id: "mint", names: ["Menthe", "Mint", "Minze", "Menta", "Menta"], colors: ["#b3e0bc", "#5c977d", "#bcd6b0"] },
    { id: "forest", names: ["Forêt", "Forest", "Wald", "Bosque", "Floresta"], colors: ["#91c478", "#3e7545", "#d0ba7a"] },
    { id: "desert", names: ["Désert", "Desert", "Wüste", "Desierto", "Deserto"], colors: ["#e5bd83", "#9d7041", "#e0a28e"] },
    { id: "retro", names: ["Rétro", "Retro", "Retro", "Retro", "Retrô"], colors: ["#f1b85b", "#866123", "#d7a46b"] },
    { id: "sunset", names: ["Coucher de soleil", "Sunset", "Sonnenuntergang", "Atardecer", "Pôr do sol"], colors: ["#ffa66b", "#bc584e", "#ef7baf"] },
    { id: "volcano", names: ["Volcan", "Volcano", "Vulkan", "Volcán", "Vulcão"], colors: ["#ff735c", "#9c302a", "#ffbd59"] },
    { id: "cherry", names: ["Cerise", "Cherry", "Kirsche", "Cereza", "Cereja"], colors: ["#f486a4", "#973a5a", "#ec7797"] },
    { id: "sakura", names: ["Sakura", "Sakura", "Sakura", "Sakura", "Sakura"], colors: ["#f3a3ca", "#a4537f", "#daacf1"] },
    { id: "pastel", names: ["Pastel", "Pastel", "Pastell", "Pastel", "Pastel"], colors: ["#b6a9ea", "#80749e", "#e8b6c8"] },
    { id: "mono", names: ["Monochrome", "Monochrome", "Monochrom", "Monocromo", "Monocromático"], colors: ["#c0c4ce", "#626874", "#a4aab4"] },
    { id: "carbon", names: ["Carbone", "Carbon", "Carbon", "Carbono", "Carbono"], colors: ["#a4acb9", "#454c5b", "#838e9f"] }
  ];

  var COPY = {
    fr: {
      meta: {
        title: "SaruLingo — Plugin de traduction pour Discord (Equicord & Vencord)",
        description: "SaruLingo traduit tes conversations Discord : messages reçus, brouillons et traduction automatique. Glossaire partagé, 22 thèmes, installation Windows et Linux."
      },
      ui: {
        skip: "Aller au contenu",
        copy: "Copier",
        copied: "Copié !",
        close: "Fermer",
        language: "Langue de la page",
        nav: "Navigation principale",
        swatches: "Les 22 thèmes de SaruLingo"
      },
      nav: { features: "Fonctionnalités", themes: "Thèmes", screenshots: "Aperçus", install: "Installation", faq: "FAQ", github: "Voir sur GitHub" },
      hero: {
        eyebrow: "Plugin Discord · Equicord & Vencord",
        tagline: "Traduis ton monde. Garde tes mots.",
        lead: "SaruLingo apporte la traduction dans tes conversations Discord, avec le contrôle de ce qui est traduit, de la langue utilisée et des mots qui restent les tiens.",
        download: "Télécharger",
        github: "Voir sur GitHub",
        chipThemes: "22 thèmes",
        chipMasks: "Silksong & Hollow Knight"
      },
      features: {
        eyebrow: "Fonctionnalités",
        title: "Tout pour traduire sans quitter Discord",
        lead: "Un plugin complet, pensé pour les conversations réelles : ce que tu lis, ce que tu écris et les mots que tu veux garder.",
        incoming: {
          title: "Messages reçus et brouillons",
          body: "Lis la traduction sous les messages, y compris les messages modifiés et les embeds. Traduis un brouillon avant de l’envoyer ou active la traduction automatique, avec aperçu avant envoi et annulation."
        },
        glossary: {
          title: "Glossaire partagé et mots protégés",
          body: "Ajoute une traduction préférée une seule fois et retrouve-la partout. Limite une exception à un ou plusieurs serveurs, protège des mots et ignore des passages entiers."
        },
        rules: {
          title: "Règles par serveur, salon et personne",
          body: "Profils, salons, forums, discussions et messages privés. Une publication hérite de son parent tant qu’elle n’a pas sa propre règle. Modifie plusieurs salons à la fois."
        },
        themes: {
          title: "22 thèmes et fonds personnalisés",
          body: "De Cyberpunk à Silksong et Hollow Knight, choisis l’ambiance de SaruLingo. Mode compact optionnel et image, GIF ou vidéo en fond local."
        },
        providers: {
          title: "Trois services de traduction",
          body: "Google Translate, DeepL ou Kagi. Le contenu protégé est masqué localement avant l’envoi, et le texte part seulement vers le service que tu choisis."
        },
        installer: {
          title: "Installation et mises à jour",
          body: "Installateur Windows graphique en cinq langues, paquet Linux, sauvegarde et restauration, réparation du démarrage et notification des nouvelles versions."
        }
      },
      themes: {
        eyebrow: "Thèmes",
        title: "22 thèmes, un seul plugin",
        lead: "Change l’apparence de SaruLingo dans Apparence : couleurs, bordures, contours et effets. Les boutons de langue peuvent rester neutres ou suivre le thème.",
        silksong: {
          title: "Silksong",
          body: "Soie cramoisie, or des cloches et ivoire sur un fond de laque sombre, avec un masque de Hornet dans la carte de profil et sur la pastille du thème."
        },
        hollowknight: {
          title: "Hollow Knight",
          body: "Noir caverne, blanc os et bleu âme pâle, avec un masque lumineux dans la carte de profil et sur la pastille du thème."
        },
        all: "Les 22 thèmes, dans l’ordre du sélecteur",
        credit: "Les masques Hollow Knight et Silksong sont © Team Cherry."
      },
      shots: {
        eyebrow: "Aperçus",
        title: "L’interface en vrai",
        lead: "Captures de l’interface de démonstration du plugin, avec des noms fictifs. Le thème et les dimensions peuvent varier dans Discord. Clique sur une image pour l’agrandir.",
        translation: { title: "Traduction", caption: "Choisir séparément la langue des messages reçus et celle de tes messages." },
        buttons: { title: "Boutons de langue", caption: "Configurer de zéro à quatre boutons de langue." },
        channels: { title: "Salons et forums", caption: "Forums et discussions regroupés sous leur parent." },
        glossary: { title: "Glossaire", caption: "Une seule liste pour tous tes serveurs et MP." },
        review: { title: "Aperçu avant envoi", caption: "Comparer, corriger, puis confirmer la traduction." },
        compact: { title: "Mode compact", caption: "Le mode compact utilise un panneau étroit." },
        installer: { title: "Installateur Windows", caption: "L’installateur graphique avec les cinq langues et un récapitulatif avant exécution." }
      },
      install: {
        eyebrow: "Installation",
        title: "Installer SaruLingo",
        lead: "SaruLingo s’installe dans Equicord ou Vencord sur Windows et Linux. Choisis ta plateforme.",
        latest: "Dernière version publiée",
        windows: {
          title: "Windows",
          button: "Télécharger pour Windows",
          steps: [
            "Télécharge SaruLingo-Installation.zip depuis la dernière version publiée.",
            "Extrais le ZIP et lance Installer-SaruLingo.exe normalement, sans mode administrateur.",
            "Choisis ta langue, Equicord ou Vencord, puis ton client : Discord Stable, Canary ou PTB.",
            "Choisis l’action et vérifie le récapitulatif avant de continuer."
          ],
          note: "L’installateur sait aussi ajouter ou mettre à jour SaruLingo seul, désinstaller le plugin, restaurer la dernière sauvegarde et réparer le démarrage de Discord. Tes réglages, profils et glossaire sont conservés."
        },
        linux: {
          title: "Linux",
          button: "Télécharger pour Linux",
          note: "Discord, Git, Node.js 22 ou plus récent et pnpm sont nécessaires. Le paquet officiel .deb, .rpm ou .tar.gz est recommandé ; Snap n’est pas pris en charge."
        },
        guide: {
          title: "Guide illustré hors ligne",
          body: "Le guide complet SaruLingo tient dans un seul fichier HTML : recherche, zoom sur les images et impression. Il se consulte sans connexion, en français, anglais, allemand, espagnol et portugais (Brésil).",
          button: "Ouvrir le guide",
          note: "Le guide est aussi inclus dans le ZIP Windows et joint à chaque version sur la page Releases."
        },
        disclaimer: "SaruLingo est un plugin personnalisé pour Equicord et Vencord. Ce n’est pas une extension Discord autonome ni une version officielle d’Equicord ou de Vencord."
      },
      faq: {
        eyebrow: "Questions fréquentes",
        title: "Bon à savoir",
        q1: "SaruLingo est-il un plugin officiel ?",
        a1: "Non. C’est un plugin personnalisé pour Equicord et Vencord, basé sur leur plugin Translate. Ce n’est ni une extension Discord autonome, ni une version officielle de Discord, d’Equicord ou de Vencord.",
        q2: "Où vont les messages traduits ?",
        a2: "Vers le service que tu choisis : Google Translate, DeepL ou Kagi. Le contenu protégé est masqué localement avant l’envoi. SaruLingo n’inclut pas de télémétrie et ne reconnaît pas le texte des images.",
        q3: "Quelles langues sont prises en charge ?",
        a3: "L’interface, l’installateur et le guide existent en français, anglais, allemand, espagnol et portugais (Brésil). Les langues de traduction disponibles dépendent du service choisi.",
        q4: "Mes réglages sont-ils conservés pendant une mise à jour ?",
        a4: "Oui. Une mise à jour de SaruLingo garde tes réglages, profils, mots protégés et glossaire. Tu peux aussi restaurer la dernière sauvegarde depuis l’installateur Windows.",
        q5: "Comment signaler un problème ?",
        a5: "Ouvre un ticket sur GitHub avec ton mod (Equicord ou Vencord), ta version de Discord, les étapes et le comportement attendu. Retire les identifiants et les contenus privés.",
        issueLink: "Ouvrir un ticket sur GitHub"
      },
      footer: {
        tagline: "Traduis ton monde. Garde tes mots.",
        credit: "Créé par SaruTeki_ · Discord 282203638540009482",
        based: "Basé sur le plugin Translate de Vencord et Equicord. Licence GPL-3.0-or-later.",
        links: { github: "GitHub", releases: "Versions", guide: "Guide", issues: "Tickets", license: "Licence", notice: "Attribution" },
        disclaimer: "Non affilié à Discord, Team Cherry, Equicord ou Vencord. Les masques Hollow Knight et Silksong sont © Team Cherry."
      }
    },

    en: {
      meta: {
        title: "SaruLingo — Translation plugin for Discord (Equicord & Vencord)",
        description: "SaruLingo translates your Discord conversations: incoming messages, drafts and automatic translations. Shared glossary, 22 themes, Windows and Linux installers."
      },
      ui: {
        skip: "Skip to content",
        copy: "Copy",
        copied: "Copied!",
        close: "Close",
        language: "Page language",
        nav: "Main navigation",
        swatches: "The 22 SaruLingo themes"
      },
      nav: { features: "Features", themes: "Themes", screenshots: "Screenshots", install: "Install", faq: "FAQ", github: "View on GitHub" },
      hero: {
        eyebrow: "Discord plugin · Equicord & Vencord",
        tagline: "Translate your world. Keep your words.",
        lead: "SaruLingo brings translation into your Discord conversations, with control over what gets translated, which language is used, and which words stay yours.",
        download: "Download",
        github: "View on GitHub",
        chipThemes: "22 themes",
        chipMasks: "Silksong & Hollow Knight"
      },
      features: {
        eyebrow: "Features",
        title: "Everything you need to translate inside Discord",
        lead: "A complete plugin built for real conversations: what you read, what you write and the words you want to keep.",
        incoming: {
          title: "Incoming messages and drafts",
          body: "Read translations under messages, including edited messages and embeds. Translate a draft before sending it, or turn on automatic translation with pre-send review and undo."
        },
        glossary: {
          title: "Shared glossary and protected words",
          body: "Add a preferred translation once and get it everywhere. Limit an exception to one or several servers, protect words and skip whole passages."
        },
        rules: {
          title: "Rules per server, channel and person",
          body: "Profiles, channels, forums, threads and direct messages. A publication inherits from its parent until it has its own rule. Edit several channels at once."
        },
        themes: {
          title: "22 themes and custom backgrounds",
          body: "From Cyberpunk to Silksong and Hollow Knight, pick the mood of SaruLingo. Optional compact mode, plus a local image, GIF or video background."
        },
        providers: {
          title: "Three translation providers",
          body: "Google Translate, DeepL or Kagi. Protected content is masked locally before sending, and text goes only to the provider you choose."
        },
        installer: {
          title: "Installer and updates",
          body: "Graphical Windows installer in five languages, Linux package, backup and restore, startup repair and new-version notifications."
        }
      },
      themes: {
        eyebrow: "Themes",
        title: "22 themes, one plugin",
        lead: "Change the look of SaruLingo in Appearance: colors, borders, outlines and effects. Language buttons can stay neutral or follow the theme.",
        silksong: {
          title: "Silksong",
          body: "Crimson silk, bell gold and ivory on a dark lacquer background, with a Hornet mask in the profile card and on the theme swatch."
        },
        hollowknight: {
          title: "Hollow Knight",
          body: "Cavern black, bone white and pale soul blue, with a glowing mask in the profile card and on the theme swatch."
        },
        all: "All 22 themes, in picker order",
        credit: "Hollow Knight and Silksong masks are © Team Cherry."
      },
      shots: {
        eyebrow: "Screenshots",
        title: "A look at the interface",
        lead: "Screenshots show a demonstration interface with fictional names. Themes and dimensions may differ in Discord. Click an image to enlarge it.",
        translation: { title: "Translation", caption: "Set incoming and outgoing languages separately." },
        buttons: { title: "Language buttons", caption: "Configure zero to four language buttons." },
        channels: { title: "Channels and forums", caption: "Forums and discussions grouped under their parent." },
        glossary: { title: "Glossary", caption: "A single list for all servers and DMs." },
        review: { title: "Pre-send review", caption: "Compare, edit and confirm the translation." },
        compact: { title: "Compact mode", caption: "Compact mode uses a narrow panel." },
        installer: { title: "Windows installer", caption: "The graphical installer with five languages and a review before execution." }
      },
      install: {
        eyebrow: "Installation",
        title: "Install SaruLingo",
        lead: "SaruLingo installs into Equicord or Vencord on Windows and Linux. Choose your platform.",
        latest: "Latest published version",
        windows: {
          title: "Windows",
          button: "Download for Windows",
          steps: [
            "Download SaruLingo-Installation.zip from the latest published release.",
            "Extract the ZIP and run Installer-SaruLingo.exe normally, without administrator mode.",
            "Choose your language, Equicord or Vencord, and your installed client: Discord Stable, Canary or PTB.",
            "Choose the action and review the summary before continuing."
          ],
          note: "The installer can also add or update SaruLingo only, uninstall the plugin, restore the last backup and repair Discord startup. Your settings, profiles and glossary are kept."
        },
        linux: {
          title: "Linux",
          button: "Download for Linux",
          note: "Discord, Git, Node.js 22 or newer and pnpm are required. The official .deb, .rpm or .tar.gz package is recommended; Snap is not supported."
        },
        guide: {
          title: "Offline illustrated guide",
          body: "The full SaruLingo guide is a single HTML file: search, image zoom and printing. Read it without a connection, in English, French, German, Spanish and Brazilian Portuguese.",
          button: "Open the guide",
          note: "The guide is also included in the Windows ZIP and attached to every release on the Releases page."
        },
        disclaimer: "SaruLingo is a custom plugin for Equicord and Vencord. It is not a standalone Discord extension or an official Equicord or Vencord release."
      },
      faq: {
        eyebrow: "Frequently asked questions",
        title: "Good to know",
        q1: "Is SaruLingo an official plugin?",
        a1: "No. It is a custom plugin for Equicord and Vencord, based on their Translate plugin. It is not a standalone Discord extension or an official Discord, Equicord or Vencord release.",
        q2: "Where do translated messages go?",
        a2: "To the provider you select: Google Translate, DeepL or Kagi. Protected content is masked locally before sending. SaruLingo has no telemetry and does not read text from images.",
        q3: "Which languages are supported?",
        a3: "The interface, installer and guide are available in English, French, German, Spanish and Brazilian Portuguese. Available translation languages depend on the selected provider.",
        q4: "Are my settings kept during an update?",
        a4: "Yes. Updating SaruLingo keeps your settings, profiles, protected words and glossary. You can also restore the last backup from the Windows installer.",
        q5: "How do I report a problem?",
        a5: "Open an issue on GitHub with your mod (Equicord or Vencord), Discord version, steps and expected behavior. Remove credentials and private content.",
        issueLink: "Open an issue on GitHub"
      },
      footer: {
        tagline: "Translate your world. Keep your words.",
        credit: "Created by SaruTeki_ · Discord 282203638540009482",
        based: "Based on the Translate plugin from Vencord and Equicord. GPL-3.0-or-later license.",
        links: { github: "GitHub", releases: "Releases", guide: "Guide", issues: "Issues", license: "License", notice: "Attribution" },
        disclaimer: "Not affiliated with Discord, Team Cherry, Equicord or Vencord. Hollow Knight and Silksong masks are © Team Cherry."
      }
    },

    de: {
      meta: {
        title: "SaruLingo — Übersetzungs-Plugin für Discord (Equicord & Vencord)",
        description: "SaruLingo übersetzt deine Discord-Unterhaltungen: empfangene Nachrichten, Entwürfe und automatische Übersetzungen. Gemeinsames Glossar, 22 Themes, Installer für Windows und Linux."
      },
      ui: {
        skip: "Zum Inhalt springen",
        copy: "Kopieren",
        copied: "Kopiert!",
        close: "Schließen",
        language: "Sprache der Seite",
        nav: "Hauptnavigation",
        swatches: "Die 22 Themes von SaruLingo"
      },
      nav: { features: "Funktionen", themes: "Themes", screenshots: "Einblicke", install: "Installation", faq: "FAQ", github: "Auf GitHub ansehen" },
      hero: {
        eyebrow: "Discord-Plugin · Equicord & Vencord",
        tagline: "Übersetze deine Welt. Behalte deine Worte.",
        lead: "SaruLingo bringt Übersetzungen in deine Discord-Unterhaltungen – mit Kontrolle darüber, was übersetzt wird, welche Sprache verwendet wird und welche Worte deine bleiben.",
        download: "Herunterladen",
        github: "Auf GitHub ansehen",
        chipThemes: "22 Themes",
        chipMasks: "Silksong & Hollow Knight"
      },
      features: {
        eyebrow: "Funktionen",
        title: "Alles zum Übersetzen direkt in Discord",
        lead: "Ein vollständiges Plugin für echte Unterhaltungen: was du liest, was du schreibst und welche Worte du behalten willst.",
        incoming: {
          title: "Empfangene Nachrichten und Entwürfe",
          body: "Lies Übersetzungen unter Nachrichten, auch bei bearbeiteten Nachrichten und Embeds. Übersetze einen Entwurf vor dem Senden oder aktiviere die automatische Übersetzung mit Prüfung vor dem Senden und Rückgängig-Funktion."
        },
        glossary: {
          title: "Gemeinsames Glossar und geschützte Wörter",
          body: "Lege eine bevorzugte Übersetzung einmal fest und nutze sie überall. Beschränke eine Ausnahme auf einen oder mehrere Server, schütze Wörter und überspringe ganze Textstellen."
        },
        rules: {
          title: "Regeln pro Server, Kanal und Person",
          body: "Profile, Kanäle, Foren, Diskussionen und Direktnachrichten. Ein Beitrag übernimmt die Einstellungen seines übergeordneten Kanals, bis er eine eigene Regel hat. Ändere mehrere Kanäle gleichzeitig."
        },
        themes: {
          title: "22 Themes und eigene Hintergründe",
          body: "Von Cyberpunk bis Silksong und Hollow Knight wählst du die Stimmung von SaruLingo. Optionaler Kompaktmodus sowie ein lokales Bild, GIF oder Video als Hintergrund."
        },
        providers: {
          title: "Drei Übersetzungsdienste",
          body: "Google Translate, DeepL oder Kagi. Geschützte Inhalte werden vor dem Senden lokal maskiert, und der Text geht nur an den Dienst, den du auswählst."
        },
        installer: {
          title: "Installer und Updates",
          body: "Grafischer Windows-Installer in fünf Sprachen, Linux-Paket, Sicherung und Wiederherstellung, Startreparatur und Hinweis auf neue Versionen."
        }
      },
      themes: {
        eyebrow: "Themes",
        title: "22 Themes, ein Plugin",
        lead: "Ändere das Aussehen von SaruLingo unter Darstellung: Farben, Rahmen, Konturen und Effekte. Sprachschaltflächen bleiben neutral oder folgen dem Theme.",
        silksong: {
          title: "Silksong",
          body: "Karmesinrote Seide, Glocken-Gold und Elfenbein auf dunklem Lack, mit einer Hornet-Maske in der Profilkarte und auf dem Theme-Feld."
        },
        hollowknight: {
          title: "Hollow Knight",
          body: "Höhlen-Schwarz, Knochenweiß und blasses Seelenblau, mit einer leuchtenden Maske in der Profilkarte und auf dem Theme-Feld."
        },
        all: "Alle 22 Themes in der Reihenfolge der Auswahl",
        credit: "Die Masken von Hollow Knight und Silksong sind © Team Cherry."
      },
      shots: {
        eyebrow: "Einblicke",
        title: "Die Oberfläche im Einsatz",
        lead: "Aufnahmen der Demonstrationsoberfläche des Plugins mit fiktiven Namen. Theme und Größen können in Discord abweichen. Klicke auf ein Bild, um es zu vergrößern.",
        translation: { title: "Übersetzung", caption: "Empfangene und eigene Nachrichten getrennt einstellen." },
        buttons: { title: "Sprachschaltflächen", caption: "Null bis vier Sprachschaltflächen konfigurieren." },
        channels: { title: "Kanäle und Foren", caption: "Foren und Diskussionen unter ihrem übergeordneten Kanal." },
        glossary: { title: "Glossar", caption: "Eine Liste für alle Server und Direktnachrichten." },
        review: { title: "Prüfung vor dem Senden", caption: "Übersetzung vergleichen, bearbeiten und bestätigen." },
        compact: { title: "Kompaktmodus", caption: "Der Kompaktmodus verwendet ein schmales Fenster." },
        installer: { title: "Windows-Installer", caption: "Grafischer Installer mit fünf Sprachen und Prüfung vor der Ausführung." }
      },
      install: {
        eyebrow: "Installation",
        title: "SaruLingo installieren",
        lead: "SaruLingo wird unter Windows und Linux in Equicord oder Vencord installiert. Wähle deine Plattform.",
        latest: "Neueste veröffentlichte Version",
        windows: {
          title: "Windows",
          button: "Für Windows herunterladen",
          steps: [
            "Lade SaruLingo-Installation.zip von der neuesten veröffentlichten Version herunter.",
            "Entpacke die ZIP-Datei und starte Installer-SaruLingo.exe normal, ohne Administratorrechte.",
            "Wähle deine Sprache, Equicord oder Vencord und deinen installierten Client: Discord Stable, Canary oder PTB.",
            "Wähle die Aktion und prüfe die Zusammenfassung, bevor du fortfährst."
          ],
          note: "Der Installer kann außerdem nur SaruLingo hinzufügen oder aktualisieren, das Plugin deinstallieren, die letzte Sicherung wiederherstellen und den Discord-Start reparieren. Einstellungen, Profile und Glossar bleiben erhalten."
        },
        linux: {
          title: "Linux",
          button: "Für Linux herunterladen",
          note: "Discord, Git, Node.js 22 oder neuer und pnpm werden benötigt. Empfohlen wird das offizielle Paket .deb, .rpm oder .tar.gz; Snap wird nicht unterstützt."
        },
        guide: {
          title: "Illustrierter Offline-Guide",
          body: "Der vollständige SaruLingo-Guide ist eine einzelne HTML-Datei: Suche, Bildzoom und Drucken. Er funktioniert ohne Verbindung – auf Deutsch, Englisch, Französisch, Spanisch und brasilianischem Portugiesisch.",
          button: "Guide öffnen",
          note: "Der Guide ist auch in der Windows-ZIP enthalten und liegt jeder Version auf der Releases-Seite bei."
        },
        disclaimer: "SaruLingo ist ein eigenes Plugin für Equicord und Vencord. Es ist keine eigenständige Discord-Erweiterung und keine offizielle Version von Equicord oder Vencord."
      },
      faq: {
        eyebrow: "Häufige Fragen",
        title: "Gut zu wissen",
        q1: "Ist SaruLingo ein offizielles Plugin?",
        a1: "Nein. Es ist ein eigenes Plugin für Equicord und Vencord, basiert auf deren Translate-Plugin. Es ist keine eigenständige Discord-Erweiterung und keine offizielle Version von Discord, Equicord oder Vencord.",
        q2: "Wohin gehen übersetzte Nachrichten?",
        a2: "An den Dienst, den du auswählst: Google Translate, DeepL oder Kagi. Geschützte Inhalte werden vor dem Senden lokal maskiert. SaruLingo enthält keine Telemetrie und liest keinen Text aus Bildern.",
        q3: "Welche Sprachen werden unterstützt?",
        a3: "Oberfläche, Installer und Guide gibt es auf Deutsch, Englisch, Französisch, Spanisch und brasilianischem Portugiesisch. Die verfügbaren Übersetzungssprachen hängen vom gewählten Dienst ab.",
        q4: "Bleiben meine Einstellungen bei einem Update erhalten?",
        a4: "Ja. Ein Update von SaruLingo behält Einstellungen, Profile, geschützte Wörter und das Glossar. Du kannst die letzte Sicherung auch über den Windows-Installer wiederherstellen.",
        q5: "Wie melde ich ein Problem?",
        a5: "Öffne ein Issue auf GitHub mit deinem Mod (Equicord oder Vencord), deiner Discord-Version, den Schritten und dem erwarteten Verhalten. Entferne Zugangsdaten und private Inhalte.",
        issueLink: "Issue auf GitHub öffnen"
      },
      footer: {
        tagline: "Übersetze deine Welt. Behalte deine Worte.",
        credit: "Erstellt von SaruTeki_ · Discord 282203638540009482",
        based: "Basiert auf dem Translate-Plugin von Vencord und Equicord. Lizenz GPL-3.0-or-later.",
        links: { github: "GitHub", releases: "Releases", guide: "Guide", issues: "Issues", license: "Lizenz", notice: "Attribution" },
        disclaimer: "Nicht mit Discord, Team Cherry, Equicord oder Vencord verbunden. Die Masken von Hollow Knight und Silksong sind © Team Cherry."
      }
    },

    es: {
      meta: {
        title: "SaruLingo — Plugin de traducción para Discord (Equicord y Vencord)",
        description: "SaruLingo traduce tus conversaciones de Discord: mensajes recibidos, borradores y traducción automática. Glosario compartido, 22 temas e instalación para Windows y Linux."
      },
      ui: {
        skip: "Ir al contenido",
        copy: "Copiar",
        copied: "¡Copiado!",
        close: "Cerrar",
        language: "Idioma de la página",
        nav: "Navegación principal",
        swatches: "Los 22 temas de SaruLingo"
      },
      nav: { features: "Funciones", themes: "Temas", screenshots: "Capturas", install: "Instalación", faq: "FAQ", github: "Ver en GitHub" },
      hero: {
        eyebrow: "Plugin de Discord · Equicord y Vencord",
        tagline: "Traduce tu mundo. Conserva tus palabras.",
        lead: "SaruLingo lleva la traducción a tus conversaciones de Discord, con control sobre lo que se traduce, el idioma que se usa y las palabras que siguen siendo tuyas.",
        download: "Descargar",
        github: "Ver en GitHub",
        chipThemes: "22 temas",
        chipMasks: "Silksong y Hollow Knight"
      },
      features: {
        eyebrow: "Funciones",
        title: "Todo para traducir sin salir de Discord",
        lead: "Un plugin completo, pensado para conversaciones reales: lo que lees, lo que escribes y las palabras que quieres conservar.",
        incoming: {
          title: "Mensajes recibidos y borradores",
          body: "Lee la traducción bajo los mensajes, incluidos los editados y los embeds. Traduce un borrador antes de enviarlo o activa la traducción automática, con revisión antes de enviar y deshacer."
        },
        glossary: {
          title: "Glosario compartido y palabras protegidas",
          body: "Añade una traducción preferida una sola vez y tenla en todas partes. Limita una excepción a uno o varios servidores, protege palabras e ignora pasajes completos."
        },
        rules: {
          title: "Reglas por servidor, canal y persona",
          body: "Perfiles, canales, foros, hilos y mensajes directos. Una publicación hereda de su canal principal hasta que tiene su propia regla. Edita varios canales a la vez."
        },
        themes: {
          title: "22 temas y fondos personalizados",
          body: "De Cyberpunk a Silksong y Hollow Knight, elige el ambiente de SaruLingo. Modo compacto opcional y una imagen, GIF o vídeo local como fondo."
        },
        providers: {
          title: "Tres servicios de traducción",
          body: "Google Translate, DeepL o Kagi. El contenido protegido se oculta localmente antes de enviarlo y el texto solo va al servicio que elijas."
        },
        installer: {
          title: "Instalador y actualizaciones",
          body: "Instalador gráfico de Windows en cinco idiomas, paquete para Linux, copia de seguridad y restauración, reparación del inicio y aviso de nuevas versiones."
        }
      },
      themes: {
        eyebrow: "Temas",
        title: "22 temas, un solo plugin",
        lead: "Cambia el aspecto de SaruLingo en Apariencia: colores, bordes, contornos y efectos. Los botones de idioma pueden quedar neutros o seguir el tema.",
        silksong: {
          title: "Silksong",
          body: "Seda carmesí, oro de campana y marfil sobre laca oscura, con una máscara de Hornet en la tarjeta de perfil y en la muestra del tema."
        },
        hollowknight: {
          title: "Hollow Knight",
          body: "Negro de caverna, blanco hueso y azul alma pálido, con una máscara luminosa en la tarjeta de perfil y en la muestra del tema."
        },
        all: "Los 22 temas, en el orden del selector",
        credit: "Las máscaras de Hollow Knight y Silksong son © Team Cherry."
      },
      shots: {
        eyebrow: "Capturas",
        title: "La interfaz en acción",
        lead: "Capturas de la interfaz de demostración del plugin, con nombres ficticios. El tema y las dimensiones pueden variar en Discord. Haz clic en una imagen para ampliarla.",
        translation: { title: "Traducción", caption: "Configura por separado los idiomas recibidos y enviados." },
        buttons: { title: "Botones de idioma", caption: "Configura entre cero y cuatro botones de idioma." },
        channels: { title: "Canales y foros", caption: "Foros y conversaciones agrupados bajo su canal principal." },
        glossary: { title: "Glosario", caption: "Una lista para servidores y mensajes directos." },
        review: { title: "Revisión antes de enviar", caption: "Compara, corrige y confirma la traducción." },
        compact: { title: "Modo compacto", caption: "El modo compacto usa un panel estrecho." },
        installer: { title: "Instalador de Windows", caption: "Instalador gráfico con cinco idiomas y revisión antes de ejecutar." }
      },
      install: {
        eyebrow: "Instalación",
        title: "Instalar SaruLingo",
        lead: "SaruLingo se instala en Equicord o Vencord en Windows y Linux. Elige tu plataforma.",
        latest: "Última versión publicada",
        windows: {
          title: "Windows",
          button: "Descargar para Windows",
          steps: [
            "Descarga SaruLingo-Installation.zip de la última versión publicada.",
            "Extrae el ZIP y ejecuta Installer-SaruLingo.exe con normalidad, sin modo administrador.",
            "Elige tu idioma, Equicord o Vencord y tu cliente instalado: Discord Stable, Canary o PTB.",
            "Elige la acción y revisa el resumen antes de continuar."
          ],
          note: "El instalador también puede añadir o actualizar solo SaruLingo, desinstalar el plugin, restaurar la última copia de seguridad y reparar el inicio de Discord. Tus ajustes, perfiles y glosario se conservan."
        },
        linux: {
          title: "Linux",
          button: "Descargar para Linux",
          note: "Se necesitan Discord, Git, Node.js 22 o posterior y pnpm. Se recomienda el paquete oficial .deb, .rpm o .tar.gz; Snap no es compatible."
        },
        guide: {
          title: "Guía ilustrada sin conexión",
          body: "La guía completa de SaruLingo es un solo archivo HTML: búsqueda, zoom de imágenes e impresión. Se consulta sin conexión, en español, inglés, francés, alemán y portugués (Brasil).",
          button: "Abrir la guía",
          note: "La guía también está incluida en el ZIP de Windows y adjunta a cada versión en la página de Releases."
        },
        disclaimer: "SaruLingo es un plugin personalizado para Equicord y Vencord. No es una extensión independiente de Discord ni una versión oficial de Equicord o Vencord."
      },
      faq: {
        eyebrow: "Preguntas frecuentes",
        title: "Conviene saber",
        q1: "¿SaruLingo es un plugin oficial?",
        a1: "No. Es un plugin personalizado para Equicord y Vencord, basado en su plugin Translate. No es una extensión independiente de Discord ni una versión oficial de Discord, Equicord o Vencord.",
        q2: "¿A dónde van los mensajes traducidos?",
        a2: "Al servicio que elijas: Google Translate, DeepL o Kagi. El contenido protegido se oculta localmente antes de enviarlo. SaruLingo no incluye telemetría ni reconoce el texto de las imágenes.",
        q3: "¿Qué idiomas son compatibles?",
        a3: "La interfaz, el instalador y la guía están disponibles en español, inglés, francés, alemán y portugués (Brasil). Los idiomas de traducción disponibles dependen del servicio elegido.",
        q4: "¿Se conservan mis ajustes al actualizar?",
        a4: "Sí. Actualizar SaruLingo conserva tus ajustes, perfiles, palabras protegidas y glosario. También puedes restaurar la última copia desde el instalador de Windows.",
        q5: "¿Cómo informo de un problema?",
        a5: "Abre un issue en GitHub con tu mod (Equicord o Vencord), versión de Discord, pasos y comportamiento esperado. Quita credenciales y contenido privado.",
        issueLink: "Abrir un issue en GitHub"
      },
      footer: {
        tagline: "Traduce tu mundo. Conserva tus palabras.",
        credit: "Creado por SaruTeki_ · Discord 282203638540009482",
        based: "Basado en el plugin Translate de Vencord y Equicord. Licencia GPL-3.0-or-later.",
        links: { github: "GitHub", releases: "Versiones", guide: "Guía", issues: "Issues", license: "Licencia", notice: "Atribución" },
        disclaimer: "No está afiliado a Discord, Team Cherry, Equicord ni Vencord. Las máscaras de Hollow Knight y Silksong son © Team Cherry."
      }
    },

    "pt-BR": {
      meta: {
        title: "SaruLingo — Plugin de tradução para Discord (Equicord e Vencord)",
        description: "O SaruLingo traduz suas conversas no Discord: mensagens recebidas, rascunhos e tradução automática. Glossário compartilhado, 22 temas e instalação para Windows e Linux."
      },
      ui: {
        skip: "Ir para o conteúdo",
        copy: "Copiar",
        copied: "Copiado!",
        close: "Fechar",
        language: "Idioma da página",
        nav: "Navegação principal",
        swatches: "Os 22 temas do SaruLingo"
      },
      nav: { features: "Recursos", themes: "Temas", screenshots: "Capturas", install: "Instalação", faq: "FAQ", github: "Ver no GitHub" },
      hero: {
        eyebrow: "Plugin para Discord · Equicord e Vencord",
        tagline: "Traduza seu mundo. Mantenha suas palavras.",
        lead: "O SaruLingo leva a tradução para suas conversas no Discord, com controle sobre o que é traduzido, qual idioma é usado e quais palavras continuam sendo suas.",
        download: "Baixar",
        github: "Ver no GitHub",
        chipThemes: "22 temas",
        chipMasks: "Silksong e Hollow Knight"
      },
      features: {
        eyebrow: "Recursos",
        title: "Tudo para traduzir sem sair do Discord",
        lead: "Um plugin completo, feito para conversas reais: o que você lê, o que escreve e as palavras que quer manter.",
        incoming: {
          title: "Mensagens recebidas e rascunhos",
          body: "Leia a tradução abaixo das mensagens, incluindo mensagens editadas e embeds. Traduza um rascunho antes de enviar ou ative a tradução automática, com revisão antes de enviar e desfazer."
        },
        glossary: {
          title: "Glossário compartilhado e palavras protegidas",
          body: "Adicione uma tradução preferida uma vez e use em qualquer lugar. Limite uma exceção a um ou vários servidores, proteja palavras e ignore trechos inteiros."
        },
        rules: {
          title: "Regras por servidor, canal e pessoa",
          body: "Perfis, canais, fóruns, tópicos e mensagens diretas. Uma publicação herda do canal principal até ter a própria regra. Edite vários canais de uma vez."
        },
        themes: {
          title: "22 temas e fundos personalizados",
          body: "De Cyberpunk a Silksong e Hollow Knight, escolha o clima do SaruLingo. Modo compacto opcional e imagem, GIF ou vídeo local como fundo."
        },
        providers: {
          title: "Três serviços de tradução",
          body: "Google Translate, DeepL ou Kagi. O conteúdo protegido é mascarado localmente antes do envio, e o texto vai apenas para o serviço que você escolher."
        },
        installer: {
          title: "Instalador e atualizações",
          body: "Instalador gráfico para Windows em cinco idiomas, pacote para Linux, backup e restauração, reparo da inicialização e aviso de novas versões."
        }
      },
      themes: {
        eyebrow: "Temas",
        title: "22 temas, um só plugin",
        lead: "Mude o visual do SaruLingo em Aparência: cores, bordas, contornos e efeitos. Os botões de idioma podem ficar neutros ou seguir o tema.",
        silksong: {
          title: "Silksong",
          body: "Seda carmesim, ouro de sino e marfim sobre laca escura, com uma máscara da Hornet no cartão de perfil e na amostra do tema."
        },
        hollowknight: {
          title: "Hollow Knight",
          body: "Preto de caverna, branco osso e azul alma pálido, com uma máscara brilhante no cartão de perfil e na amostra do tema."
        },
        all: "Os 22 temas, na ordem do seletor",
        credit: "As máscaras de Hollow Knight e Silksong são © Team Cherry."
      },
      shots: {
        eyebrow: "Capturas",
        title: "A interface na prática",
        lead: "Capturas da interface de demonstração do plugin, com nomes fictícios. O tema e as dimensões podem variar no Discord. Clique em uma imagem para ampliar.",
        translation: { title: "Tradução", caption: "Idiomas separados para mensagens recebidas e enviadas." },
        buttons: { title: "Botões de idioma", caption: "De zero a quatro botões de idioma." },
        channels: { title: "Canais e fóruns", caption: "Fóruns e tópicos agrupados sob o canal principal." },
        glossary: { title: "Glossário", caption: "Uma lista para servidores e mensagens diretas." },
        review: { title: "Revisão antes de enviar", caption: "Comparar, corrigir o glossário e confirmar." },
        compact: { title: "Modo compacto", caption: "Painel estreito no modo compacto." },
        installer: { title: "Instalador para Windows", caption: "Instalador gráfico com cinco idiomas e confirmação." }
      },
      install: {
        eyebrow: "Instalação",
        title: "Instalar o SaruLingo",
        lead: "O SaruLingo é instalado no Equicord ou Vencord no Windows e no Linux. Escolha sua plataforma.",
        latest: "Última versão publicada",
        windows: {
          title: "Windows",
          button: "Baixar para Windows",
          steps: [
            "Baixe SaruLingo-Installation.zip da versão publicada mais recente.",
            "Extraia o ZIP e execute Installer-SaruLingo.exe normalmente, sem modo de administrador.",
            "Escolha seu idioma, Equicord ou Vencord e seu cliente instalado: Discord Stable, Canary ou PTB.",
            "Escolha a ação e revise o resumo antes de continuar."
          ],
          note: "O instalador também pode adicionar ou atualizar apenas o SaruLingo, desinstalar o plugin, restaurar o último backup e reparar a inicialização do Discord. Suas configurações, perfis e glossário são mantidos."
        },
        linux: {
          title: "Linux",
          button: "Baixar para Linux",
          note: "São necessários Discord, Git, Node.js 22 ou mais recente e pnpm. Recomenda-se o pacote oficial .deb, .rpm ou .tar.gz; o Snap não é compatível."
        },
        guide: {
          title: "Guia ilustrado offline",
          body: "O guia completo do SaruLingo é um único arquivo HTML: pesquisa, zoom nas imagens e impressão. Pode ser lido sem conexão, em português (Brasil), inglês, francês, alemão e espanhol.",
          button: "Abrir o guia",
          note: "O guia também está incluído no ZIP do Windows e anexado a cada versão na página de Releases."
        },
        disclaimer: "O SaruLingo é um plugin personalizado para Equicord e Vencord. Não é uma extensão independente do Discord nem uma versão oficial do Equicord ou Vencord."
      },
      faq: {
        eyebrow: "Perguntas frequentes",
        title: "Vale saber",
        q1: "O SaruLingo é um plugin oficial?",
        a1: "Não. É um plugin personalizado para Equicord e Vencord, baseado no plugin Translate deles. Não é uma extensão independente do Discord nem uma versão oficial do Discord, Equicord ou Vencord.",
        q2: "Para onde vão as mensagens traduzidas?",
        a2: "Para o serviço que você escolher: Google Translate, DeepL ou Kagi. O conteúdo protegido é mascarado localmente antes do envio. O SaruLingo não tem telemetria e não reconhece texto em imagens.",
        q3: "Quais idiomas são compatíveis?",
        a3: "A interface, o instalador e o guia estão disponíveis em português (Brasil), inglês, francês, alemão e espanhol. Os idiomas de tradução disponíveis dependem do serviço escolhido.",
        q4: "Minhas configurações são mantidas na atualização?",
        a4: "Sim. Atualizar o SaruLingo mantém configurações, perfis, palavras protegidas e glossário. Você também pode restaurar o último backup pelo instalador do Windows.",
        q5: "Como reportar um problema?",
        a5: "Abra uma issue no GitHub com seu mod (Equicord ou Vencord), versão do Discord, passos e comportamento esperado. Remova credenciais e conteúdo privado.",
        issueLink: "Abrir uma issue no GitHub"
      },
      footer: {
        tagline: "Traduza seu mundo. Mantenha suas palavras.",
        credit: "Criado por SaruTeki_ · Discord 282203638540009482",
        based: "Baseado no plugin Translate do Vencord e do Equicord. Licença GPL-3.0-or-later.",
        links: { github: "GitHub", releases: "Versões", guide: "Guia", issues: "Issues", license: "Licença", notice: "Atribuição" },
        disclaimer: "Não afiliado ao Discord, Team Cherry, Equicord ou Vencord. As máscaras de Hollow Knight e Silksong são © Team Cherry."
      }
    }
  };

  window.SARU_SITE = { languages: LANGUAGES, themes: THEMES, copy: COPY };
})();
