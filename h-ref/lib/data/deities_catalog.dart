import 'package:material_ui/material_ui.dart';

import '../models/deity.dart';
import '../models/sacred_item.dart';

/// Master catalog of selectable outer-logo sacred items and known deities
/// spanning human history.
class DeitiesCatalog {
  const DeitiesCatalog._();

  static const List<SacredItem> sacredItems = [
    SacredItem(
      id: 'ankh_ra',
      name: 'Ankh of Ra',
      subtitle: 'Solar Key of Eternal Breath',
      deityName: 'Ra',
      deityId: 'ra',
      tradition: 'Ancient Egyptian',
      eraLabel: 'c. 2700 BCE',
      material: 'Hammered electrum & lapis lazuli',
      lore:
          'Carried across the solar barque as it traversed the Duat each night, the looped cross signified life renewed at every dawn.',
      primaryColor: Color(0xFFF59E0B),
      secondaryColor: Color(0xFFFDE047),
      surfaceColor: Color(0xFF0F172A),
      isDefault: true,
    ),
    SacredItem(
      id: 'bolt_zeus',
      name: 'Keraunos of Zeus',
      subtitle: 'Forged Storm Bolt of Olympus',
      deityName: 'Zeus',
      deityId: 'zeus',
      tradition: 'Classical Greek',
      eraLabel: 'c. 800 BCE',
      material: 'Celestial bronze & storm-fire',
      lore:
          'Wrought by the Cyclopes during the Titanomachy, the winged thunderbolt symbolized sovereign sky law and inescapable oaths.',
      primaryColor: Color(0xFF38BDF8),
      secondaryColor: Color(0xFFE0F2FE),
      surfaceColor: Color(0xFF0C1E3E),
    ),
    SacredItem(
      id: 'mjolnir_thor',
      name: 'Mjölnir of Thor',
      subtitle: 'Short-Hafted Hammer of the Eddas',
      deityName: 'Thor',
      deityId: 'thor',
      tradition: 'Norse',
      eraLabel: 'c. 900 CE',
      material: 'Dwarven-forged star iron',
      lore:
          'Forged by Brokkr and Eitri, Mjölnir served both as protector of Midgard against giants and as a sacred amulet worn at sea and hearth.',
      primaryColor: Color(0xFFCBD5E1),
      secondaryColor: Color(0xFF60A5FA),
      surfaceColor: Color(0xFF18181B),
    ),
    SacredItem(
      id: 'trishula_shiva',
      name: 'Trishula of Shiva',
      subtitle: 'Three-Pronged Trident of Time',
      deityName: 'Shiva',
      deityId: 'shiva',
      tradition: 'Hindu / Shaivite',
      eraLabel: 'c. 1000 BCE',
      material: 'Tempered sacred brass',
      lore:
          'Its three tines represent creation, preservation, and transformation—and the transcendence of past, present, and future.',
      primaryColor: Color(0xFFFB923C),
      secondaryColor: Color(0xFFFED7AA),
      surfaceColor: Color(0xFF1E1B4B),
    ),
    SacredItem(
      id: 'feather_maat',
      name: "Feather of Ma'at",
      subtitle: 'Ostrich Plume of Cosmic Balance',
      deityName: "Ma'at",
      deityId: 'maat',
      tradition: 'Ancient Egyptian',
      eraLabel: 'c. 2500 BCE',
      material: 'Gilded alabaster & white plume',
      lore:
          'In the Hall of Two Truths, the heart of the deceased was weighed on golden scales against this single feather of truth and order.',
      primaryColor: Color(0xFFFDE68A),
      secondaryColor: Color(0xFF6EE7B7),
      surfaceColor: Color(0xFF064E3B),
    ),
    SacredItem(
      id: 'caduceus_hermes',
      name: 'Caduceus of Hermes',
      subtitle: 'Winged Herald Staff of Crossroads',
      deityName: 'Hermes',
      deityId: 'hermes',
      tradition: 'Classical Greek',
      eraLabel: 'c. 600 BCE',
      material: 'Olive wood, gold & twin serpents',
      lore:
          'Marking safe passage for travelers, diplomats, and souls crossing boundaries, the herald staff united speech, trade, and exchange.',
      primaryColor: Color(0xFFFBBF24),
      secondaryColor: Color(0xFFFDE68A),
      surfaceColor: Color(0xFF3B0A18),
    ),
    SacredItem(
      id: 'mirror_amaterasu',
      name: 'Yata Mirror of Amaterasu',
      subtitle: 'Eight-Handed Solar Regalia',
      deityName: 'Amaterasu',
      deityId: 'amaterasu',
      tradition: 'Shinto (Japan)',
      eraLabel: 'c. 712 CE',
      material: 'Polished white bronze',
      lore:
          'Held before the heavenly rock cave Ama-no-Iwato, the mirror reflected Amaterasu’s own radiance and restored daylight to the world.',
      primaryColor: Color(0xFFFDE047),
      secondaryColor: Color(0xFFFEF9C3),
      surfaceColor: Color(0xFF450A0A),
    ),
    SacredItem(
      id: 'crest_quetzal',
      name: 'Plumed Crest of Quetzalcoatl',
      subtitle: 'Jade & Quetzal Crown of Wind',
      deityName: 'Quetzalcoatl',
      deityId: 'quetzalcoatl',
      tradition: 'Mesoamerican',
      eraLabel: 'c. 950 CE',
      material: 'Carved greenstone & iridescent feathers',
      lore:
          'Combining emerald quetzal plumes with spiral wind-shell motifs, the crest honors the bringer of maize, calendars, and arts.',
      primaryColor: Color(0xFF34D399),
      secondaryColor: Color(0xFFFACC15),
      surfaceColor: Color(0xFF052E16),
    ),
    SacredItem(
      id: 'rub_el_hizb_allah',
      name: 'Rub el Hizb Emblem',
      subtitle: 'Sacred Octagram of Light & Tawḥīd',
      deityName: 'Allah (الله)',
      deityId: 'allah',
      tradition: 'Islamic Calligraphy & Geometry',
      eraLabel: 'c. 610 CE',
      material: 'Emerald enamel & gold leaf geometry',
      lore:
          'An eight-pointed geometric octagram of two interlocking squares, traditionally marking divisions in Qur’anic manuscripts and symbolizing non-figural cosmic harmony and light.',
      primaryColor: Color(0xFF10B981),
      secondaryColor: Color(0xFFFDE68A),
      surfaceColor: Color(0xFF022C22),
    ),
  ];

  static SacredItem itemById(String id) {
    return sacredItems.firstWhere(
      (item) => item.id == id,
      orElse: () => sacredItems.first,
    );
  }

  static const List<Deity> deities = [
    Deity(
      id: 'inanna',
      name: 'Inanna (Ishtar)',
      epithet: 'Queen of Heaven & Morning Star',
      pantheon: 'Mesopotamian',
      era: HistoricalEra.bronzeAge,
      dateRange: 'c. 3500 – 500 BCE',
      sortYear: -3500,
      region: 'Uruk, Sumer & Babylon',
      primarySource: 'Enheduanna Hymns & Descent of Inanna',
      domains: ['Love', 'War', 'Justice', 'Venus'],
      sacredSymbols: ['Eight-pointed star', 'Lion', 'Knot of reeds'],
      overview:
          'One of the earliest documented deities in human history, revered in Uruk from the fourth millennium BCE as patroness of both passionate vitality and strategic sovereignty.',
      historicalEvolution:
          'Sumerian Inanna merged with East Semitic Ishtar under Akkadian rule, inspiring the world’s first named author, the priestess Enheduanna, around 2300 BCE.',
      accentColor: Color(0xFFF472B6),
    ),
    Deity(
      id: 'enki',
      name: 'Enki (Ea)',
      epithet: 'Lord of the Sweet Waters & Craft',
      pantheon: 'Mesopotamian',
      era: HistoricalEra.bronzeAge,
      dateRange: 'c. 3000 – 600 BCE',
      sortYear: -3000,
      region: 'Eridu, Southern Mesopotamia',
      primarySource: 'Atrahasis Epic & Enki and the World Order',
      domains: ['Wisdom', 'Freshwater', 'Crafts', 'Magic'],
      sacredSymbols: ['Goat-fish', 'Flowing streams', 'Tablet'],
      overview:
          'Guardian of the subterranean Abzu waters and keeper of the "me"—the divine ordinances of civilization, music, metallurgy, and law.',
      historicalEvolution:
          'Worshipped continuously from early Eridu temple strata through Neo-Assyrian archives as the trickster-counselor who warned humanity before the great flood.',
      accentColor: Color(0xFF38BDF8),
    ),
    Deity(
      id: 'ra',
      name: 'Ra',
      epithet: 'Self-Created Solar Sovereign',
      pantheon: 'Egyptian',
      era: HistoricalEra.bronzeAge,
      dateRange: 'c. 2700 – 300 BCE',
      sortYear: -2700,
      region: 'Heliopolis (Iunu), Egypt',
      primarySource: 'Pyramid Texts & Litany of Ra',
      domains: ['Sun', 'Creation', 'Kingship', 'Time'],
      sacredSymbols: ['Solar disc', 'Ankh', 'Falcon', 'Obelisk'],
      overview:
          'Sailing across the sky by day in the Mandjet barque and battling chaos nightly in the Duat, Ra embodied the daily renewal of cosmic life.',
      historicalEvolution:
          'Rose to state prominence in the Fourth Dynasty, later syncretized with Amun as Amun-Ra during the New Kingdom imperial era.',
      accentColor: Color(0xFFF59E0B),
      linkedItemId: 'ankh_ra',
    ),
    Deity(
      id: 'maat',
      name: "Ma'at",
      epithet: 'Personification of Truth & Cosmic Order',
      pantheon: 'Egyptian',
      era: HistoricalEra.bronzeAge,
      dateRange: 'c. 2500 – 300 BCE',
      sortYear: -2500,
      region: 'Upper & Lower Egypt',
      primarySource: 'Book of the Dead (Spell 125)',
      domains: ['Truth', 'Balance', 'Law', 'Harmony'],
      sacredSymbols: ['Ostrich feather', 'Balance scales', 'Ankh'],
      overview:
          'More than a goddess, Ma’at named the foundational equilibrium of the cosmos—binding stars, Nile floods, royal justice, and honest speech.',
      historicalEvolution:
          'Appears in Old Kingdom royal titulary and becomes central to funerary ethics in the New Kingdom judgment scene before Osiris.',
      accentColor: Color(0xFF34D399),
      linkedItemId: 'feather_maat',
    ),
    Deity(
      id: 'indra',
      name: 'Indra',
      epithet: 'Wielder of the Vajra & Monsoon Lord',
      pantheon: 'Vedic',
      era: HistoricalEra.classicalAntiquity,
      dateRange: 'c. 1500 – 500 BCE',
      sortYear: -1500,
      region: 'Sapta Sindhu, South Asia',
      primarySource: 'Rigveda (over 250 hymns)',
      domains: ['Thunder', 'Rain', 'Courage', 'Sky'],
      sacredSymbols: ['Vajra thunderbolt', 'White elephant Airavata', 'Rainbow'],
      overview:
          'The foremost warrior-sky figure of the Rigveda, celebrated for slaying the drought dragon Vritra and releasing the pent-up waters of life.',
      historicalEvolution:
          'Dominated early Vedic liturgy before yielding supreme cosmic prominence in Puranic Hinduism to Vishnu, Shiva, and Devi.',
      accentColor: Color(0xFF60A5FA),
    ),
    Deity(
      id: 'shiva',
      name: 'Shiva',
      epithet: 'Auspicious Transformer & Cosmic Dancer',
      pantheon: 'Hindu',
      era: HistoricalEra.classicalAntiquity,
      dateRange: 'c. 1000 BCE – Present',
      sortYear: -1000,
      region: 'Indian Subcontinent & Southeast Asia',
      primarySource: 'Shvetashvatara Upanishad & Shiva Purana',
      domains: ['Transformation', 'Meditation', 'Arts', 'Time'],
      sacredSymbols: ['Trishula', 'Crescent moon', 'Damaru drum', 'Nandi'],
      overview:
          'Uniting ascetic stillness on Mount Kailash with the rhythmic Tandava dance, Shiva embodies dissolution that makes renewal possible.',
      historicalEvolution:
          'Evolved from the Vedic storm deity Rudra into one of the principal pillars of classical and living Hindu philosophy and devotion.',
      accentColor: Color(0xFFFB923C),
      linkedItemId: 'trishula_shiva',
    ),
    Deity(
      id: 'zeus',
      name: 'Zeus',
      epithet: 'Cloud-Gatherer & Father of Gods',
      pantheon: 'Greek',
      era: HistoricalEra.classicalAntiquity,
      dateRange: 'c. 1200 BCE – 400 CE',
      sortYear: -800,
      region: 'Mount Olympus & Dodona, Greece',
      primarySource: 'Homer’s Iliad & Hesiod’s Theogony',
      domains: ['Sky', 'Thunder', 'Hospitality', 'Oaths'],
      sacredSymbols: ['Thunderbolt', 'Eagle', 'Oak tree', 'Scepter'],
      overview:
          'Ruler of the Olympian order, protector of strangers and sworn treaties (Zeus Xenios), and arbiter of weather across the Aegean.',
      historicalEvolution:
          'Attested as "Di-we" in Mycenaean Linear B tablets before becoming the pan-Hellenic center of Olympia and Roman Jupiter.',
      accentColor: Color(0xFF38BDF8),
      linkedItemId: 'bolt_zeus',
    ),
    Deity(
      id: 'athena',
      name: 'Athena',
      epithet: 'Grey-Eyed Patron of Wisdom & Craft',
      pantheon: 'Greek',
      era: HistoricalEra.classicalAntiquity,
      dateRange: 'c. 1200 BCE – 400 CE',
      sortYear: -750,
      region: 'Athens & Peloponnese, Greece',
      primarySource: 'Homeric Hymns & Odyssey',
      domains: ['Wisdom', 'Strategy', 'Weaving', 'Civic Law'],
      sacredSymbols: ['Little owl', 'Olive tree', 'Aegis', 'Spear'],
      overview:
          'Goddess of disciplined intellect, disciplined defense, shipbuilding, and civic institutions—remembered for gifting the olive tree to Athens.',
      historicalEvolution:
          'Traceable to Mycenaean palace protectress "A-ta-na-po-ti-ni-ja", later fused with Roman Minerva across the Mediterranean.',
      accentColor: Color(0xFFA78BFA),
    ),
    Deity(
      id: 'hermes',
      name: 'Hermes',
      epithet: 'Swift Messenger of Thresholds',
      pantheon: 'Greek',
      era: HistoricalEra.classicalAntiquity,
      dateRange: 'c. 1200 BCE – 400 CE',
      sortYear: -600,
      region: 'Arcadia & Crossroads of Greece',
      primarySource: 'Homeric Hymn to Hermes',
      domains: ['Travel', 'Language', 'Commerce', 'Transitions'],
      sacredSymbols: ['Caduceus', 'Winged sandals', 'Tortoise-shell lyre'],
      overview:
          'Inventor of the lyre and patron of travelers, translators, and merchants, moving effortlessly between Olympus, earth, and the underworld.',
      historicalEvolution:
          'Early Arcadian stone boundary markers (herms) evolved into the winged herald, later syncretized with Egyptian Thoth as Hermes Trismegistus.',
      accentColor: Color(0xFFFBBF24),
      linkedItemId: 'caduceus_hermes',
    ),
    Deity(
      id: 'guanyin',
      name: 'Guanyin',
      epithet: 'Perceiver of the World’s Cries',
      pantheon: 'East Asian Buddhist',
      era: HistoricalEra.eastAsianDynastic,
      dateRange: 'c. 400 CE – Present',
      sortYear: 550,
      region: 'China, Korea, Vietnam & Japan',
      primarySource: 'Lotus Sutra (Chapter 25)',
      domains: ['Compassion', 'Mercy', 'Seafarers', 'Healing'],
      sacredSymbols: ['Willow branch', 'Pure water vase', 'White lotus'],
      overview:
          'Bodhisattva of boundless compassion who vows to answer any being in distress, revered across maritime and monastic communities alike.',
      historicalEvolution:
          'Adapted in China from the Sanskrit Avalokiteshvara during the Northern and Southern Dynasties, becoming a beloved maternal figure by the Song era.',
      accentColor: Color(0xFF2DD4BF),
    ),
    Deity(
      id: 'allah',
      name: 'Allah (الله)',
      epithet: 'The One, All-Merciful & Sovereign Creator',
      pantheon: 'Islamic / Monotheistic',
      era: HistoricalEra.lateAntiquityAndIslamic,
      dateRange: 'c. 610 CE – Present',
      sortYear: 610,
      region: 'Mecca & Medina, Arabian Peninsula (Global)',
      primarySource: 'The Qur’an (7th century CE) & Classical Tafsīr',
      domains: ['Creation', 'Mercy', 'Oneness (Tawḥīd)', 'Guidance'],
      sacredSymbols: [
        'Arabic calligraphy',
        'Rub el Hizb octagram',
        'Light (An-Nūr)',
        'Crescent',
      ],
      overview:
          'In Islamic theology, Allah is the singular, transcendent, and uncreated Creator and Sustainer of the universe—beyond physical form or likeness, known through ninety-nine Beautiful Names (Al-Asmāʾ al-Ḥusnā) emphasizing mercy, wisdom, and justice.',
      historicalEvolution:
          'Pre-Islamic Arabian inscriptions attest the form "al-Ilāh" ("The God") prior to the seventh century; with the revelation of the Qur’an beginning in 610 CE, strict monotheism (Tawḥīd) and non-figural calligraphic reverence spread across Afro-Eurasia.',
      accentColor: Color(0xFF10B981),
      linkedItemId: 'rub_el_hizb_allah',
    ),
    Deity(
      id: 'amaterasu',
      name: 'Amaterasu-ōmikami',
      epithet: 'Great Divinity Illuminating Heaven',
      pantheon: 'Shinto',
      era: HistoricalEra.eastAsianDynastic,
      dateRange: 'c. 712 CE – Present',
      sortYear: 712,
      region: 'Ise & Yamato, Japan',
      primarySource: 'Kojiki (712 CE) & Nihon Shoki (720 CE)',
      domains: ['Sunlight', 'Rice Harvest', 'Weaving', 'Order'],
      sacredSymbols: ['Yata no Kagami mirror', 'Rising sun', 'White heron'],
      overview:
          'Radiant kami of the sun and weaving halls, whose withdrawal into Ama-no-Iwato plunged the world into darkness until lured out by ritual music and mirror light.',
      historicalEvolution:
          'Codified in eighth-century imperial chronicles and enshrined continuously at the Ise Grand Shrine, rebuilt every twenty years.',
      accentColor: Color(0xFFFDE047),
      linkedItemId: 'mirror_amaterasu',
    ),
    Deity(
      id: 'odin',
      name: 'Odin',
      epithet: 'Allfather & Seeker of Runic Lore',
      pantheon: 'Norse',
      era: HistoricalEra.vikingAge,
      dateRange: 'c. 790 – 1100 CE',
      sortYear: 850,
      region: 'Scandinavia & Iceland',
      primarySource: 'Poetic Edda (Hávamál) & Prose Edda',
      domains: ['Poetry', 'Runes', 'Prophecy', 'Sacrifice'],
      sacredSymbols: ['Ravens Huginn & Muninn', 'Spear Gungnir', 'Valknut'],
      overview:
          'A relentless seeker who sacrificed an eye at Mímir’s well and hung upon Yggdrasil for nine nights to grasp the secret of the runes.',
      historicalEvolution:
          'Descended from Proto-Germanic Wōdanaz, Odin’s cult expanded among Viking-Age aristocrats and skalds across Northern Europe.',
      accentColor: Color(0xFF94A3B8),
    ),
    Deity(
      id: 'thor',
      name: 'Thor',
      epithet: 'Defender of Midgard & Hearth',
      pantheon: 'Norse',
      era: HistoricalEra.vikingAge,
      dateRange: 'c. 790 – 1100 CE',
      sortYear: 900,
      region: 'Norway, Sweden, Denmark & Iceland',
      primarySource: 'Prose Edda & Viking-Age Runestones',
      domains: ['Thunder', 'Protection', 'Hallowing', 'Strength'],
      sacredSymbols: ['Mjölnir hammer', 'Twin goats Tanngrisnir & Tanngnjóstr'],
      overview:
          'Ruler of storms and steadfast shield against chaos, invoked by farmers for fertile rain and by voyagers for courage at sea.',
      historicalEvolution:
          'Silver Mjölnir pendants became the most widespread Norse personal emblem during the ninth to eleventh centuries.',
      accentColor: Color(0xFFCBD5E1),
      linkedItemId: 'mjolnir_thor',
    ),
    Deity(
      id: 'quetzalcoatl',
      name: 'Quetzalcoatl',
      epithet: 'Feathered Serpent of Dawn & Wind',
      pantheon: 'Mesoamerican',
      era: HistoricalEra.mesoamericanAndAfrican,
      dateRange: 'c. 200 BCE – 1521 CE',
      sortYear: 950,
      region: 'Teotihuacan, Tula & Tenochtitlan',
      primarySource: 'Codex Borgia & Florentine Codex',
      domains: ['Wind', 'Learning', 'Maize', 'Venus'],
      sacredSymbols: ['Feathered serpent', 'Ehecatl conch', 'Quetzal crest'],
      overview:
          'Uniting earthbound serpent and sky-soaring quetzal, he gifted humanity the calendar, arts, and cultivated maize.',
      historicalEvolution:
          'Revered from classic Teotihuacan temple facades to Toltec and Mexica-Aztec traditions, and as Kukulkan among the Maya.',
      accentColor: Color(0xFF34D399),
      linkedItemId: 'crest_quetzal',
    ),
    Deity(
      id: 'oshun',
      name: 'Oshun (Ọ̀ṣun)',
      epithet: 'Orisha of Sweet Rivers & Diplomacy',
      pantheon: 'Yoruba',
      era: HistoricalEra.mesoamericanAndAfrican,
      dateRange: 'c. 1000 CE – Present',
      sortYear: 1100,
      region: 'Osogbo & Yorubaland, West Africa',
      primarySource: 'Ifá Oral Corpus (Odù Ifá)',
      domains: ['Freshwater', 'Diplomacy', 'Artistry', 'Prosperity'],
      sacredSymbols: ['Brass fan', 'Honey', 'Peacock', 'River mirror'],
      overview:
          'Guardian of the Osun River and subtle power of persuasion, showing that gentleness and beauty sustain society where brute force fails.',
      historicalEvolution:
          'Anchored in the sacred Osun-Osogbo grove and carried across the Atlantic into vibrant Afro-Atlantic traditions.',
      accentColor: Color(0xFFFBBF24),
    ),
    Deity(
      id: 'shango',
      name: 'Shango (Ṣàngó)',
      epithet: 'Thunder King of Old Oyo',
      pantheon: 'Yoruba',
      era: HistoricalEra.mesoamericanAndAfrican,
      dateRange: 'c. 1400 CE – Present',
      sortYear: 1400,
      region: 'Oyo Empire, West Africa',
      primarySource: 'Yoruba Royal Praise Poetry (Oríkì)',
      domains: ['Lightning', 'Justice', 'Drumming', 'Leadership'],
      sacredSymbols: ['Double-headed axe (Oṣé)', 'Bàtá drum', 'Ram'],
      overview:
          'Historical Alaafin (king) of Oyo deified as the master of thunderbolts and fierce defender of truth against tyranny.',
      historicalEvolution:
          'Bridges historical West African statecraft and enduring sacred traditions across Nigeria, Benin, Cuba, and Brazil.',
      accentColor: Color(0xFFEF4444),
    ),
  ];

  static Deity? deityById(String id) {
    for (final d in deities) {
      if (d.id == id) return d;
    }
    return null;
  }

  static String formatYear(int sortYear) {
    if (sortYear < 0) {
      return '${-sortYear} BCE';
    }
    return '$sortYear CE';
  }
}
