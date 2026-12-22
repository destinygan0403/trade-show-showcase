import { useEffect, useState } from "react";
import { LANG_INDEX, type Lang } from "./i18n-dict";

export type MarketNews = {
  id: string;
  idx: number;
  created_at: string;
};

type L3 = readonly [string, string, string];
// Texts are [English, Français, Español]
const POOL: { title: L3; body: L3; tag: string; source: string }[] = [
  { tag: "XAU/USD", source: "Reuters",
    title: ["Gold hits a new record", "L'or franchit un nouveau record", "El oro marca un nuevo récord"],
    body: ["XAU/USD climbs as the Fed strikes a more dovish tone.", "Le XAU/USD progresse alors que la Fed adopte un ton plus accommodant.", "El XAU/USD sube mientras la Fed adopta un tono más moderado."] },
  { tag: "DXY", source: "Bloomberg",
    title: ["Dollar slips ahead of NFP", "Le dollar recule avant les NFP", "El dólar retrocede antes de las NFP"],
    body: ["The DXY loses ground ahead of the US jobs report.", "Le DXY perd du terrain à l'approche du rapport sur l'emploi américain.", "El DXY pierde terreno antes del informe de empleo de EE. UU."] },
  { tag: "Macro", source: "FT",
    title: ["Central banks step up gold buying", "Les banques centrales accélèrent leurs achats d'or", "Los bancos centrales aceleran sus compras de oro"],
    body: ["Official demand lends lasting support to gold prices.", "La demande officielle soutient durablement les cours du métal jaune.", "La demanda oficial sostiene de forma duradera el precio del oro."] },
  { tag: "EUR", source: "CNBC",
    title: ["ECB holds rates", "La BCE maintient ses taux", "El BCE mantiene los tipos"],
    body: ["Markets now expect a first cut in the fourth quarter.", "Le marché anticipe désormais une première baisse au quatrième trimestre.", "El mercado prevé ahora un primer recorte en el cuarto trimestre."] },
  { tag: "AUD/JPY", source: "Investing",
    title: ["Volatility rises on AUD/JPY", "Volatilité accrue sur l'AUD/JPY", "Mayor volatilidad en el AUD/JPY"],
    body: ["Carry trades unwind after the BoJ's remarks.", "Les flux de portage se dénouent après les déclarations de la BoJ.", "Las operaciones de carry se deshacen tras las declaraciones del BoJ."] },
  { tag: "Rates", source: "Reuters",
    title: ["US yields ease", "Les rendements américains se détendent", "Los rendimientos de EE. UU. ceden"],
    body: ["The 10-year falls, a supportive backdrop for non-yielding assets.", "Le 10 ans recule, un environnement favorable aux actifs sans rendement.", "El bono a 10 años baja, un entorno favorable para los activos sin rendimiento."] },
  { tag: "Risk", source: "AFP",
    title: ["Geopolitical tensions: rush to safe havens", "Tensions géopolitiques : ruée vers les valeurs refuges", "Tensiones geopolíticas: carrera hacia los refugios"],
    body: ["Buying flows strengthen on gold and the Swiss franc.", "Les flux acheteurs se renforcent sur l'or et le franc suisse.", "Los flujos compradores se refuerzan en el oro y el franco suizo."] },
  { tag: "USD", source: "Bloomberg",
    title: ["US inflation in line with expectations", "Inflation US en ligne avec les attentes", "Inflación de EE. UU. en línea con lo esperado"],
    body: ["Core PCE comes in at 2.6%, matching the consensus.", "Le Core PCE ressort à 2,6 %, conforme au consensus des économistes.", "El Core PCE se sitúa en el 2,6 %, conforme al consenso."] },
  { tag: "XAU/USD", source: "TradingView",
    title: ["Gold tests a key resistance", "L'once teste une résistance clé", "El oro pone a prueba una resistencia clave"],
    body: ["Traders watch for a technical breakout on the H4 chart.", "Les traders surveillent une cassure technique sur le graphique H4.", "Los traders vigilan una ruptura técnica en el gráfico H4."] },
  { tag: "Commodities", source: "Reuters",
    title: ["Oil weighs on commodity currencies", "Le pétrole pèse sur les devises liées aux matières premières", "El petróleo lastra las divisas ligadas a materias primas"],
    body: ["CAD and NOK under pressure after crude falls.", "CAD et NOK sous pression après la baisse du brut.", "CAD y NOK bajo presión tras la caída del crudo."] },
];

export function newsText(idx: number, lang: Lang) {
  const n = POOL[idx] ?? POOL[0]!;
  const i = LANG_INDEX[lang];
  return { title: n.title[i], body: n.body[i], tag: n.tag, source: n.source };
}

const STORAGE = "otc_market_news_v2";
const INTERVAL_MS = 90_000;

let feed: MarketNews[] = [];
let listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function emit() {
  listeners.forEach((l) => l());
}

function push() {
  const idx = Math.floor(Math.random() * POOL.length);
  feed = [
    { id: `news-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, created_at: new Date().toISOString(), idx },
    ...feed,
  ].slice(0, 25);
  try {
    localStorage.setItem(STORAGE, JSON.stringify(feed));
  } catch {
    /* ignore */
  }
  emit();
}

function boot() {
  if (typeof window === "undefined") return;
  if (feed.length === 0) {
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw) feed = JSON.parse(raw) as MarketNews[];
    } catch {
      /* ignore */
    }
  }
  if (feed.length === 0) {
    const now = Date.now();
    feed = [0, 1, 2, 3].map((i) => ({
      id: `news-seed-${i}`,
      idx: i,
      created_at: new Date(now - (i + 1) * 42 * 60_000).toISOString(),
    }));
  }
  if (!timer) timer = setInterval(push, INTERVAL_MS);
}

export function useMarketNews() {
  const [items, setItems] = useState<MarketNews[]>(feed);
  useEffect(() => {
    boot();
    const l = () => setItems([...feed]);
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return items;
}

const READ_KEY = "otc_news_read_at";

export function getNewsReadAt(): number {
  if (typeof window === "undefined") return 0;
  return Number(localStorage.getItem(READ_KEY) ?? 0);
}

export function markNewsRead() {
  if (typeof window === "undefined") return;
  localStorage.setItem(READ_KEY, String(Date.now()));
  emit();
}
