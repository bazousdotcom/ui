import type { Catalog } from "../../i18n";

export const messages = {
  fr: {
    title: "Météo financière", storm: "Orage", passing: "Orage, puis éclaircie", listen: "Activer la musique et les bruitages", mute: "Couper le son", mist: "Brume", clear: "Ciel clair", sun: "Grand soleil",
    low: "Point bas", end: "Solde final", spent: "Sorties", stop: "Suspendre les animations", play: "Animer la scène",
    moved: "Simulation en orange · trajet initial en blanc", before: "Point bas initial", risk: "Vérifie les sorties avant le {date}.", calm: "Le solde prévu reste au moins à zéro sur cette période.",
    incomplete: "Données à vérifier. Actualise les soldes et les montants manquants.", stale: "Données de plus de sept jours. Actualise les soldes.",
    delta: "Écart à la cible", ok: "Dans les clous", watch: "À surveiller", off: "Hors plan",
    reason: "Lire la météo", rules: "Orage dès que le solde passe sous zéro. Sinon, le minimum couvre moins d’une fois, une fois ou au moins deux fois les sorties du mois : brume, ciel clair ou grand soleil. Sans sortie, un minimum positif donne un ciel clair et un minimum nul donne de la brume. Mois partiel ou données à vérifier : pas de météo, sauf sous zéro. Le paysage suit la saison. Le chemin relie les mois : sa hauteur n’est pas un montant.",
    partial: "Période partielle",
  },
  de: {
    title: "Finanzwetter", storm: "Gewitter", passing: "Gewitter, dann Aufhellung", listen: "Musik und Geräusche einschalten", mute: "Ton ausschalten", mist: "Nebel", clear: "Klar", sun: "Sonnig",
    low: "Tiefpunkt", end: "Endsaldo", spent: "Ausgaben", stop: "Animation anhalten", play: "Animation starten",
    moved: "Simulation in Orange · bisheriger Weg in Weiss", before: "Bisheriger Tiefpunkt", risk: "Prüfe die Ausgaben vor dem {date}.", calm: "Der erwartete Saldo bleibt in diesem Zeitraum mindestens bei null.",
    incomplete: "Prüfe deine Daten. Aktualisiere Salden und fehlende Beträge.", stale: "Daten älter als sieben Tage. Aktualisiere deine Salden.",
    delta: "Abweichung vom Ziel", ok: "Im Plan", watch: "Im Blick behalten", off: "Ausser Plan",
    reason: "Wetter lesen", rules: "Gewitter, sobald der Saldo unter null fällt. Sonst deckt der Tiefststand die Ausgaben des Monats weniger als einmal, einmal oder mindestens zweimal: Nebel, klar oder sonnig. Ohne Ausgaben bedeutet ein positives Minimum klaren Himmel und null Nebel. Teilmonat oder zu prüfende Daten: kein Wetter, ausser unter null. Die Landschaft folgt der Jahreszeit. Der Weg verbindet die Monate: Seine Höhe ist kein Betrag.",
    partial: "Teilzeitraum",
  },
  it: {
    title: "Meteo finanziario", storm: "Temporale", passing: "Temporale, poi schiarita", listen: "Attiva musica ed effetti sonori", mute: "Disattiva l’audio", mist: "Nebbia", clear: "Sereno", sun: "Sole pieno",
    low: "Punto minimo", end: "Saldo finale", spent: "Uscite", stop: "Pausa animazione", play: "Avvia animazione",
    moved: "Simulazione in arancione · percorso iniziale in bianco", before: "Minimo iniziale", risk: "Controlla le uscite prima del {date}.", calm: "Il saldo previsto rimane almeno a zero nel periodo.",
    incomplete: "Dati da verificare. Aggiorna i saldi e gli importi mancanti.", stale: "Dati di oltre sette giorni fa. Aggiorna i saldi.",
    delta: "Scarto dall’obiettivo", ok: "In linea", watch: "Da monitorare", off: "Fuori piano",
    reason: "Leggi il meteo", rules: "Temporale appena il saldo scende sotto zero. Altrimenti il minimo copre le uscite del mese meno di una volta, una volta o almeno due volte: nebbia, sereno o sole pieno. Senza uscite, con un minimo positivo è sereno, con zero c’è nebbia. Mese parziale o dati da verificare: nessun meteo, salvo sotto zero. Il paesaggio segue la stagione. Il percorso collega i mesi: la sua altezza non è un importo.",
    partial: "Periodo parziale",
  },
  rm: {
    title: "Aura finanziala", storm: "Uraziun", passing: "Uraziun, lura sclerida", listen: "Activar musica e ramurs", mute: "Deactivar il tun", mist: "Tschajera", clear: "Tschiel cler", sun: "Sulegliv",
    low: "Punct bass", end: "Saldo final", spent: "Sortidas", stop: "Fermar l’animaziun", play: "Animar la scena",
    moved: "Simulaziun en oransch · via oriunda en alv", before: "Punct bass oriund", risk: "Controllescha las sortidas avant ils {date}.", calm: "Il saldo previs resta almain a nulla durant questa perioda.",
    incomplete: "Controllescha las datas. Actualisescha ils saldos e las summas mancantas.", stale: "Datas pli veglias che set dis. Actualisescha ils saldos.",
    delta: "Differenza da la finamira", ok: "En il plan", watch: "Observar", off: "Ordaifer il plan",
    reason: "Leger l’aura", rules: "Uraziun uschespert ch’il saldo croda sut nulla. Uschiglio cuvra il minimum las sortidas dal mais main che ina giada, ina giada u almain duas giadas: tschajera, tschiel cler u sulegliv. Senza sortidas datti in tschiel cler cun in minimum positiv e tschajera cun nulla. Mais parzial u datas da controllar: nagin’aura, auter che sut nulla. La cuntrada suonda la stagiun. La via collia ils mais: si’autezza n’è betg in import.",
    partial: "Perioda parziala",
  },
  en: {
    title: "Financial weather", storm: "Storm", passing: "Storm, then clearing", listen: "Turn on music and sounds", mute: "Turn off the sound", mist: "Fog", clear: "Clear skies", sun: "Sunshine",
    low: "Low point", end: "Closing balance", spent: "Outflows", stop: "Pause animation", play: "Play animation",
    moved: "Simulation in orange · original path in white", before: "Original low point", risk: "Check payments before {date}.", calm: "The projected balance stays at or above zero throughout this period.",
    incomplete: "Check the data. Update balances and missing amounts.", stale: "Data over seven days old. Update your balances.",
    delta: "Gap to target", ok: "On track", watch: "Watch closely", off: "Off track",
    reason: "Read the weather", rules: "Storm means the balance drops below zero. Otherwise, the low covers less than one, one or at least two times the month’s outflows: fog, clear skies or sunshine. With no outflows, a positive low means clear skies and zero means fog. Partial month or data to check: no weather, unless below zero. The landscape follows the season. The path links the months: its height is not an amount.",
    partial: "Partial period",
  },
} satisfies Catalog;
