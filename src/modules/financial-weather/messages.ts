import type { Catalog } from "../../i18n";

export const messages = {
  fr: {
    title: "Météo financière", storm: "Orage", break: "Éclaircies", mist: "Brume", clear: "Ciel clair", sun: "Grand soleil",
    low: "Point bas", end: "Solde final", spent: "Sorties", stop: "Suspendre les animations", play: "Animer la scène",
    moved: "Simulation en orange · trajet initial en blanc", before: "Point bas initial", risk: "Vérifie les sorties avant le {date}.", calm: "Le solde prévu reste au moins à zéro sur cette période.",
    incomplete: "Données à vérifier. Actualise les soldes et les montants manquants.", stale: "Données de plus de sept jours. Actualise les soldes.",
    delta: "Écart à la cible", ok: "Dans les clous", watch: "À surveiller", off: "Hors plan",
    reason: "Lire la météo", rules: "Orage si la période finit sous zéro. Éclaircies si le solde se rétablit après un creux négatif. Sinon, le minimum couvre moins d’une fois, une fois ou au moins deux fois les sorties de la période. Sans sortie, un minimum positif donne un ciel clair et un minimum nul donne de la brume. Le relief est illustratif.",
    partial: "Période partielle",
  },
  de: {
    title: "Finanzwetter", storm: "Gewitter", break: "Aufhellung", mist: "Nebel", clear: "Klar", sun: "Sonnig",
    low: "Tiefpunkt", end: "Endsaldo", spent: "Ausgaben", stop: "Animation anhalten", play: "Animation starten",
    moved: "Simulation in Orange · bisheriger Weg in Weiss", before: "Bisheriger Tiefpunkt", risk: "Prüfe die Ausgaben vor dem {date}.", calm: "Der erwartete Saldo bleibt in diesem Zeitraum mindestens bei null.",
    incomplete: "Prüfe deine Daten. Aktualisiere Salden und fehlende Beträge.", stale: "Daten älter als sieben Tage. Aktualisiere deine Salden.",
    delta: "Abweichung vom Ziel", ok: "Im Plan", watch: "Im Blick behalten", off: "Ausser Plan",
    reason: "Wetter lesen", rules: "Gewitter bei negativem Endsaldo. Aufhellung bei Erholung nach einem negativen Tief. Sonst deckt der Tiefststand die Ausgaben weniger als einmal, einmal oder mindestens zweimal. Ohne Ausgaben bedeutet ein positives Minimum klaren Himmel und null Nebel. Der Weg ist illustrativ.",
    partial: "Teilzeitraum",
  },
  it: {
    title: "Meteo finanziario", storm: "Temporale", break: "Schiarite", mist: "Nebbia", clear: "Sereno", sun: "Sole pieno",
    low: "Punto minimo", end: "Saldo finale", spent: "Uscite", stop: "Pausa animazione", play: "Avvia animazione",
    moved: "Simulazione in arancione · percorso iniziale in bianco", before: "Minimo iniziale", risk: "Controlla le uscite prima del {date}.", calm: "Il saldo previsto rimane almeno a zero nel periodo.",
    incomplete: "Dati da verificare. Aggiorna i saldi e gli importi mancanti.", stale: "Dati di oltre sette giorni fa. Aggiorna i saldi.",
    delta: "Scarto dall’obiettivo", ok: "In linea", watch: "Da monitorare", off: "Fuori piano",
    reason: "Leggi il meteo", rules: "Temporale se il saldo finale è negativo. Schiarite dopo un minimo negativo. Altrimenti il minimo copre le uscite meno di una volta, una volta o almeno due volte. Senza uscite, con un minimo positivo è sereno, con zero c’è nebbia. Il percorso è illustrativo.",
    partial: "Periodo parziale",
  },
  rm: {
    title: "Aura finanziala", storm: "Uraziun", break: "Scleridas", mist: "Tschajera", clear: "Tschiel cler", sun: "Sulegliv",
    low: "Punct bass", end: "Saldo final", spent: "Sortidas", stop: "Fermar l’animaziun", play: "Animar la scena",
    moved: "Simulaziun en oransch · via oriunda en alv", before: "Punct bass oriund", risk: "Controllescha las sortidas avant ils {date}.", calm: "Il saldo previs resta almain a nulla durant questa perioda.",
    incomplete: "Controllescha las datas. Actualisescha ils saldos e las summas mancantas.", stale: "Datas pli veglias che set dis. Actualisescha ils saldos.",
    delta: "Differenza da la finamira", ok: "En il plan", watch: "Observar", off: "Ordaifer il plan",
    reason: "Leger l’aura", rules: "Uraziun cun in saldo final negativ. Scleridas suenter in punct bass negativ. Uschiglio cuvra il minimum las sortidas main che ina giada, ina giada u almain duas giadas. Senza sortidas datti in tschiel cler cun in minimum positiv e tschajera cun nulla. La via è illustrativa.",
    partial: "Perioda parziala",
  },
  en: {
    title: "Financial weather", storm: "Storm", break: "Clearing", mist: "Fog", clear: "Clear skies", sun: "Sunshine",
    low: "Low point", end: "Closing balance", spent: "Outflows", stop: "Pause animation", play: "Play animation",
    moved: "Simulation in orange · original path in white", before: "Original low point", risk: "Check payments before {date}.", calm: "The projected balance stays at or above zero throughout this period.",
    incomplete: "Check the data. Update balances and missing amounts.", stale: "Data over seven days old. Update your balances.",
    delta: "Gap to target", ok: "On track", watch: "Watch closely", off: "Off track",
    reason: "Read the weather", rules: "Storm means a negative close. Clearing means a recovery after a negative low. Otherwise, the low covers less than one, one or at least two times the period’s outflows. With no outflows, a positive low means clear skies and zero means fog. Altitude is illustrative.",
    partial: "Partial period",
  },
} satisfies Catalog;
