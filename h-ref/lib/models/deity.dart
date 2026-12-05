import 'package:material_ui/material_ui.dart';

/// Broad chronological groupings used to explore deities throughout time.
enum HistoricalEra {
  bronzeAge(
    label: 'Bronze Age Origins',
    span: 'c. 3500 – 1200 BCE',
    description:
        'River-valley civilizations of Sumer, Akkad, and Old–New Kingdom Egypt.',
  ),
  classicalAntiquity(
    label: 'Vedic & Classical',
    span: 'c. 1500 BCE – 400 CE',
    description:
        'Vedic hymns of South Asia and the Mediterranean poleis of Greece and Rome.',
  ),
  lateAntiquityAndIslamic(
    label: 'Late Antiquity & Islamic',
    span: 'c. 400 – 1200 CE',
    description:
        'Monotheistic revelation in the Arabian Peninsula and classical Islamic scholarship.',
  ),
  eastAsianDynastic(
    label: 'East Asian Dynasties',
    span: 'c. 500 – 1600 CE',
    description:
        'Imperial chronicles of Yamato Japan and Tang–Ming Buddhist-Daoist traditions.',
  ),
  vikingAge(
    label: 'Norse & Northern Seas',
    span: 'c. 790 – 1100 CE',
    description:
        'Skaldic and Eddic traditions preserved across Scandinavia and Iceland.',
  ),
  mesoamericanAndAfrican(
    label: 'Kingdoms of Americas & West Africa',
    span: 'c. 900 – 1600 CE',
    description:
        'Postclassic Mesoamerican city-states and Yoruba sacred kingship.',
  );

  const HistoricalEra({
    required this.label,
    required this.span,
    required this.description,
  });

  final String label;
  final String span;
  final String description;
}

/// Curated entry for a historically attested deity in the h-ref archive.
class Deity {
  const Deity({
    required this.id,
    required this.name,
    required this.epithet,
    required this.pantheon,
    required this.era,
    required this.dateRange,
    required this.sortYear,
    required this.region,
    required this.primarySource,
    required this.domains,
    required this.sacredSymbols,
    required this.overview,
    required this.historicalEvolution,
    required this.accentColor,
    this.linkedItemId,
  });

  final String id;
  final String name;
  final String epithet;
  final String pantheon;
  final HistoricalEra era;
  final String dateRange;

  /// Negative for BCE, positive for CE, used for chronological sorting.
  final int sortYear;
  final String region;
  final String primarySource;
  final List<String> domains;
  final List<String> sacredSymbols;
  final String overview;
  final String historicalEvolution;
  final Color accentColor;
  final String? linkedItemId;
}
