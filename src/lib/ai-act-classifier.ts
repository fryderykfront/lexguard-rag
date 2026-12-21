import type { Locale } from "./i18n";
import type {
  AiActGpaiFlag,
  AiActOperatorRole,
  AiActRiskTier,
  RiskClassificationResult,
  RiskClassifierAnswers,
  RiskObligationItem,
  RiskTriggeredProvision,
} from "./types";

export interface ScreeningOption {
  id: string;
  articleRef: string;
  label: { en: string; pl: string };
  description: { en: string; pl: string };
}

export const PROHIBITED_PRACTICES: ScreeningOption[] = [
  {
    id: "art5_1a_subliminal",
    articleRef: "EU AI Act Art. 5(1)(a)",
    label: {
      en: "Subliminal, purposefully manipulative or deceptive techniques",
      pl: "Techniki podprogowe, celowo manipulacyjne lub wprowadzające w błąd",
    },
    description: {
      en: "Materially distorts behavior in a manner likely to cause significant harm.",
      pl: "Istotnie zniekształca zachowanie w sposób mogący wyrządzić poważną szkodę.",
    },
  },
  {
    id: "art5_1b_vulnerability",
    articleRef: "EU AI Act Art. 5(1)(b)",
    label: {
      en: "Exploitation of age, disability or socio-economic vulnerabilities",
      pl: "Wykorzystywanie słabości wynikających z wieku, niepełnosprawności lub sytuacji społeczno-ekonomicznej",
    },
    description: {
      en: "Targets vulnerable individuals or groups to materially distort their behavior.",
      pl: "Ukierunkowane na osoby lub grupy wrażliwe w celu istotnego zniekształcenia ich zachowania.",
    },
  },
  {
    id: "art5_1c_social_scoring",
    articleRef: "EU AI Act Art. 5(1)(c)",
    label: {
      en: "Social scoring leading to detrimental or unfavorable treatment",
      pl: "Scoring społeczny prowadzący do niekorzystnego lub krzywdzącego traktowania",
    },
    description: {
      en: "Evaluates or classifies natural persons based on social behavior or personal traits across unrelated contexts.",
      pl: "Ocenia lub klasyfikuje osoby fizyczne na podstawie zachowań społecznych lub cech osobistych w niepowiązanych kontekstach.",
    },
  },
  {
    id: "art5_1d_predictive_policing",
    articleRef: "EU AI Act Art. 5(1)(d)",
    label: {
      en: "Criminal risk assessment based solely on profiling or personality traits",
      pl: "Ocena ryzyka popełnienia przestępstwa wyłącznie na podstawie profilowania lub cech osobowości",
    },
    description: {
      en: "Predicts criminal offending solely on profiling without objective, verifiable criminal facts.",
      pl: "Przewiduje popełnienie przestępstwa wyłącznie na podstawie profilowania, bez obiektywnych faktów.",
    },
  },
  {
    id: "art5_1e_facial_scraping",
    articleRef: "EU AI Act Art. 5(1)(e)",
    label: {
      en: "Untargeted scraping of facial images from the internet or CCTV",
      pl: "Nieukierunkowane pozyskiwanie wizerunków twarzy z internetu lub monitoringu CCTV",
    },
    description: {
      en: "Creates or expands facial recognition databases via untargeted scraping.",
      pl: "Tworzy lub rozbudowuje bazy danych rozpoznawania twarzy poprzez masowy scraping.",
    },
  },
  {
    id: "art5_1f_emotion_workplace_edu",
    articleRef: "EU AI Act Art. 5(1)(f)",
    label: {
      en: "Emotion recognition in the workplace or educational institutions",
      pl: "Rozpoznawanie emocji w miejscu pracy lub w instytucjach edukacyjnych",
    },
    description: {
      en: "Infers emotions of employees, job candidates, or students (except strictly medical or safety reasons).",
      pl: "Wnioskuje o emocjach pracowników, kandydatów lub uczniów (z wyjątkiem celów medycznych lub bezpieczeństwa).",
    },
  },
  {
    id: "art5_1g_biometric_categorisation",
    articleRef: "EU AI Act Art. 5(1)(g)",
    label: {
      en: "Biometric categorization inferring race, political opinions, religion or sexual orientation",
      pl: "Kategoryzacja biometryczna wnioskująca o rasie, poglądach politycznych, religii lub orientacji seksualnej",
    },
    description: {
      en: "Categorizes individuals from biometric data to deduce sensitive protected traits.",
      pl: "Kategoryzuje osoby na podstawie danych biometrycznych w celu wywnioskowania wrażliwych cech chronionych.",
    },
  },
  {
    id: "art5_1h_realtime_rbi",
    articleRef: "EU AI Act Art. 5(1)(h)",
    label: {
      en: "Real-time remote biometric identification in publicly accessible spaces",
      pl: "Zdalna identyfikacja biometryczna w czasie rzeczywistym w przestrzeni publicznej",
    },
    description: {
      en: "Used for law enforcement purposes outside narrow, judicially authorized exceptions.",
      pl: "Stosowana przez organy ścigania poza wąskimi, zatwierdzonymi przez sąd wyjątkami.",
    },
  },
];

export const ANNEX_III_DOMAINS: ScreeningOption[] = [
  {
    id: "annex3_1_biometrics",
    articleRef: "EU AI Act Annex III(1)",
    label: {
      en: "Biometrics (remote ID, biometric categorization, emotion recognition)",
      pl: "Biometria (zdalna identyfikacja, kategoryzacja biometryczna, rozpoznawanie emocji)",
    },
    description: {
      en: "Non-prohibited remote biometric identification, biometric categorization by sensitive attributes, or emotion recognition outside workplace/education.",
      pl: "Niezakazana zdalna identyfikacja biometryczna, kategoryzacja biometryczna lub rozpoznawanie emocji poza pracą i edukacją.",
    },
  },
  {
    id: "annex3_2_critical_infra",
    articleRef: "EU AI Act Annex III(2)",
    label: {
      en: "Critical infrastructure (energy, water, gas, heating, road traffic, digital infra)",
      pl: "Infrastruktura krytyczna (energia, woda, gaz, ciepło, ruch drogowy, infrastruktura cyfrowa)",
    },
    description: {
      en: "Safety components in the management and operation of critical digital or physical infrastructure.",
      pl: "Elementy bezpieczeństwa w zarządzaniu i eksploatacji krytycznej infrastruktury cyfrowej lub fizycznej.",
    },
  },
  {
    id: "annex3_3_education",
    articleRef: "EU AI Act Annex III(3)",
    label: {
      en: "Education & vocational training (admissions, grading, proctoring)",
      pl: "Edukacja i szkolenia zawodowe (rekrutacja, ocenianie, nadzór egzaminów)",
    },
    description: {
      en: "Determining access/admission, evaluating learning outcomes, or monitoring prohibited behavior during tests.",
      pl: "Decydowanie o przyjęciu, ocena wyników nauki lub monitorowanie zachowania podczas egzaminów.",
    },
  },
  {
    id: "annex3_4_employment",
    articleRef: "EU AI Act Annex III(4)",
    label: {
      en: "Employment, HR & worker management (recruitment, CV screening, performance, termination)",
      pl: "Zatrudnienie, HR i zarządzanie pracownikami (rekrutacja, selekcja CV, ocena, zwolnienia)",
    },
    description: {
      en: "Targeted job ads, filtering applications, evaluating candidates, promotion/termination decisions, or monitoring worker performance.",
      pl: "Targetowanie ogłoszeń, filtrowanie aplikacji, ocena kandydatów, decyzje o awansie/zwolnieniu lub monitorowanie wyników pracy.",
    },
  },
  {
    id: "annex3_5_essential_services",
    articleRef: "EU AI Act Annex III(5)",
    label: {
      en: "Essential private & public services (credit scoring, health/life insurance, public benefits, emergency triage)",
      pl: "Niezbędne usługi prywatne i publiczne (scoring kredytowy, ubezpieczenia na życie/zdrowie, świadczenia, triage)",
    },
    description: {
      en: "Evaluating creditworthiness, life/health insurance risk pricing, public assistance eligibility, or emergency dispatch prioritization.",
      pl: "Ocena zdolności kredytowej, wycena ryzyka ubezpieczeń zdrowotnych/na życie, świadczenia publiczne lub priorytetyzacja służb ratunkowych.",
    },
  },
  {
    id: "annex3_6_law_enforcement",
    articleRef: "EU AI Act Annex III(6)",
    label: {
      en: "Law enforcement (polygraphs, evidence reliability, profiling in investigations)",
      pl: "Organy ścigania (wariografy, wiarygodność dowodów, profilowanie w dochodzeniach)",
    },
    description: {
      en: "Risk assessment of victimization, polygraphs, evaluating reliability of evidence, or profiling during criminal investigations.",
      pl: "Ocena ryzyka wiktymizacji, wariografy, ocena wiarygodności dowodów lub profilowanie w sprawach karnych.",
    },
  },
  {
    id: "annex3_7_migration",
    articleRef: "EU AI Act Annex III(7)",
    label: {
      en: "Migration, asylum & border control management",
      pl: "Migracja, azyl i kontrola granic",
    },
    description: {
      en: "Assessing irregular migration/security risks, verifying travel documents, or examining asylum and visa applications.",
      pl: "Ocena ryzyka migracyjnego/bezpieczeństwa, weryfikacja dokumentów podróży lub rozpatrywanie wniosków wizowych i azylowych.",
    },
  },
  {
    id: "annex3_8_justice",
    articleRef: "EU AI Act Annex III(8)",
    label: {
      en: "Administration of justice & democratic processes (judicial research, ADR, elections)",
      pl: "Wymiar sprawiedliwości i procesy demokratyczne (wsparcie sądów, ADR, wybory)",
    },
    description: {
      en: "Assisting judicial authorities in researching/interpreting facts and law, or influencing election/referendum outcomes.",
      pl: "Wsparcie organów sądowych w analizie faktów i prawa lub wpływanie na wyniki wyborów i referendów.",
    },
  },
];

export const TRANSPARENCY_TRIGGERS: ScreeningOption[] = [
  {
    id: "art50_1_human_interaction",
    articleRef: "EU AI Act Art. 50(1)",
    label: {
      en: "Direct interaction with natural persons (chatbots, voice assistants, virtual agents)",
      pl: "Bezpośrednia interakcja z osobami fizycznymi (chatboty, asystenci głosowi, agenci)",
    },
    description: {
      en: "Users must be informed they are interacting with an AI system unless obvious from context.",
      pl: "Użytkownicy muszą być poinformowani o interakcji z systemem AI, chyba że wynika to wprost z kontekstu.",
    },
  },
  {
    id: "art50_2_synthetic_content",
    articleRef: "EU AI Act Art. 50(2)",
    label: {
      en: "Generates synthetic audio, image, video or text content",
      pl: "Generowanie syntetycznych treści audio, obrazu, wideo lub tekstu",
    },
    description: {
      en: "Outputs must be marked in a machine-readable format and detectable as artificially generated or manipulated.",
      pl: "Wyniki muszą być oznaczone w formacie maszynowym i możliwe do wykrycia jako wygenerowane przez AI.",
    },
  },
  {
    id: "art50_3_emotion_biometric_notice",
    articleRef: "EU AI Act Art. 50(3)",
    label: {
      en: "Non-prohibited emotion recognition or biometric categorization",
      pl: "Niezakazane rozpoznawanie emocji lub kategoryzacja biometryczna",
    },
    description: {
      en: "Deployers must inform exposed natural persons of the operation of the system and process data in line with GDPR.",
      pl: "Podmiot stosujący musi poinformować osoby narażone na działanie systemu i przetwarzać dane zgodnie z RODO.",
    },
  },
  {
    id: "art50_4_deepfakes_public_text",
    articleRef: "EU AI Act Art. 50(4)",
    label: {
      en: "Deepfakes or AI-generated text published on matters of public interest",
      pl: "Deepfake lub teksty generowane przez AI publikowane w sprawach interesu publicznego",
    },
    description: {
      en: "Deployers must clearly disclose that the content has been artificially generated or manipulated.",
      pl: "Podmiot stosujący musi wyraźnie ujawnić, że treść została sztucznie wygenerowana lub zmanipulowana.",
    },
  },
];

export const DEFAULT_CLASSIFIER_ANSWERS: RiskClassifierAnswers = {
  systemName: "",
  systemDescription: "",
  operatorRole: "Deployer",
  prohibitedPractices: [],
  annexISafetyComponent: false,
  annexIIIDomains: [],
  art6DerogationClaimed: false,
  profilesNaturalPersons: false,
  transparencyTriggers: [],
  gpaiFlag: "none",
};

function buildObligations(
  tier: AiActRiskTier,
  role: AiActOperatorRole,
  gpaiFlag: AiActGpaiFlag,
  art6DerogationApplied: boolean,
  annexISafetyComponent: boolean,
  locale: Locale
): RiskObligationItem[] {
  const isPl = locale === "pl";
  const items: RiskObligationItem[] = [];

  if (tier === "Prohibited") {
    items.push({
      articleRef: "EU AI Act Art. 5",
      title: isPl
        ? "Natychmiastowe wstrzymanie lub przeprojektowanie zakazanych funkcji"
        : "Immediate Cessation or Redesign of Prohibited Functionality",
      description: isPl
        ? "Wprowadzanie do obrotu, oddawanie do użytku lub stosowanie zakazanych praktyk AI jest bezwzględnie zabronione w UE. Usuń wskazane mechanizmy przed wdrożeniem."
        : "Placing on the market, putting into service, or using prohibited AI practices is strictly banned in the EU. Remove the triggered capabilities immediately.",
      deadline: isPl ? "Obowiązuje od 2 lutego 2025 r." : "In force since 2 Feb 2025",
      appliesTo: isPl ? "Wszyscy operatorzy" : "All Operators",
    });
    items.push({
      articleRef: "EU AI Act Art. 99(3)",
      title: isPl
        ? "Ekspozycja na najwyższe sankcje administracyjne"
        : "Top-Tier Administrative Fine Exposure",
      description: isPl
        ? "Naruszenie art. 5 podlega karze do 35 000 000 EUR lub do 7% całkowitego rocznego światowego obrotu (zależnie od tego, która kwota jest wyższa)."
        : "Non-compliance with Art. 5 triggers fines up to €35,000,000 or 7% of total worldwide annual turnover, whichever is higher.",
      deadline: isPl ? "Natychmiast" : "Immediate",
      appliesTo: isPl ? "Wszyscy operatorzy" : "All Operators",
    });
  }

  if (tier === "High-Risk") {
    const hrDeadline = annexISafetyComponent
      ? isPl
        ? "2 sierpnia 2027 r. (Załącznik I)"
        : "2 Aug 2027 (Annex I)"
      : isPl
        ? "2 sierpnia 2026 r. (Załącznik III)"
        : "2 Aug 2026 (Annex III)";

    if (role === "Provider") {
      items.push(
        {
          articleRef: "EU AI Act Art. 9–11",
          title: isPl
            ? "Zarządzanie ryzykiem, ład danych i dokumentacja techniczna"
            : "Risk Management, Data Governance & Technical Documentation",
          description: isPl
            ? "Wdróż ciągły system zarządzania ryzykiem (art. 9), zapewnij reprezentatywne i wolne od uprzedzeń zbiory danych (art. 10) oraz przygotuj dokumentację techniczną wg Załącznika IV (art. 11)."
            : "Maintain a lifecycle risk management system (Art. 9), bias-mitigated data governance (Art. 10), and Annex IV technical documentation (Art. 11).",
          deadline: hrDeadline,
          appliesTo: isPl ? "Dostawca" : "Provider",
        },
        {
          articleRef: "EU AI Act Art. 12–15",
          title: isPl
            ? "Rejestrowanie zdarzeń, przejrzystość, nadzór człowieka i odporność"
            : "Logging, Transparency, Human Oversight & Robustness",
          description: isPl
            ? "Zapewnij automatyczne logowanie (art. 12), instrukcję użytkowania dla podmiotów stosujących (art. 13), skuteczne narzędzia nadzoru ludzkiego (art. 14) oraz dokładność i cyberbezpieczeństwo (art. 15)."
            : "Enable automatic logging (Art. 12), instructions for use (Art. 13), effective human oversight interfaces (Art. 14), and accuracy/cybersecurity controls (Art. 15).",
          deadline: hrDeadline,
          appliesTo: isPl ? "Dostawca" : "Provider",
        },
        {
          articleRef: "EU AI Act Art. 17, 43, 47–49",
          title: isPl
            ? "System zarządzania jakością, ocena zgodności, oznakowanie CE i rejestracja UE"
            : "QMS, Conformity Assessment, CE Marking & EU Database Registration",
          description: isPl
            ? "Wdróż QMS (art. 17), przeprowadź ocenę zgodności (art. 43), wystaw deklarację zgodności UE (art. 47), nanieś znak CE (art. 48) i zarejestruj system w unijnej bazie (art. 49)."
            : "Establish a QMS (Art. 17), complete conformity assessment (Art. 43), issue EU Declaration of Conformity (Art. 47), affix CE marking (Art. 48), and register in the EU database (Art. 49).",
          deadline: hrDeadline,
          appliesTo: isPl ? "Dostawca" : "Provider",
        }
      );
    } else if (role === "Deployer") {
      items.push(
        {
          articleRef: "EU AI Act Art. 26",
          title: isPl
            ? "Obowiązki podmiotu stosującego system wysokiego ryzyka"
            : "High-Risk Deployer Obligations (Oversight, Logs & Worker Notice)",
          description: isPl
            ? "Stosuj system zgodnie z instrukcją dostawcy, wyznacz kompetentny nadzór ludzki, monitoruj działanie, przechowuj logi przez min. 6 miesięcy oraz poinformuj pracowników/przedstawicieli przed wdrożeniem w miejscu pracy."
            : "Follow provider instructions, assign competent human oversight, monitor operation, retain logs for at least 6 months, and notify workers/representatives prior to workplace deployment.",
          deadline: hrDeadline,
          appliesTo: isPl ? "Podmiot stosujący" : "Deployer",
        },
        {
          articleRef: "EU AI Act Art. 27 & GDPR Art. 35",
          title: isPl
            ? "Ocena wpływu na prawa podstawowe (FRIA) oraz DPIA"
            : "Fundamental Rights Impact Assessment (FRIA) & GDPR DPIA",
          description: isPl
            ? "Dla podmiotów publicznych oraz usług prywatnych (np. kredyt, ubezpieczenia) przeprowadź FRIA przed wdrożeniem (art. 27) i zintegruj ją z oceną skutków dla ochrony danych (art. 35 RODO)."
            : "Conduct a Fundamental Rights Impact Assessment (Art. 27) where required (public bodies, credit/insurance) and align it with your GDPR Art. 35 DPIA.",
          deadline: hrDeadline,
          appliesTo: isPl ? "Podmiot stosujący" : "Deployer",
        },
        {
          articleRef: "EU AI Act Art. 86",
          title: isPl
            ? "Prawo do wyjaśnienia indywidualnych decyzji"
            : "Right to Explanation of Individual Decision-Making",
          description: isPl
            ? "Osoby dotknięte decyzją opartą na wyniku systemu wysokiego ryzyka mają prawo do jasnego i zrozumiałego wyjaśnienia roli systemu AI oraz głównych czynników decyzji."
            : "Affected persons have the right to clear and meaningful explanations of the AI system's role and the main elements of the decision taken.",
          deadline: hrDeadline,
          appliesTo: isPl ? "Podmiot stosujący" : "Deployer",
        }
      );
    } else if (role === "Importer") {
      items.push({
        articleRef: "EU AI Act Art. 23",
        title: isPl
          ? "Weryfikacja zgodności przez importera"
          : "Importer Verification & Traceability Obligations",
        description: isPl
          ? "Przed wprowadzeniem na rynek UE zweryfikuj ocenę zgodności, dokumentację techniczną, znak CE, deklarację zgodności oraz wyznaczenie upoważnionego przedstawiciela; zamieść własne dane identyfikacyjne."
          : "Verify conformity assessment, technical documentation, CE marking, EU declaration, and authorized representative before placing on the EU market; affix importer contact details.",
        deadline: hrDeadline,
        appliesTo: isPl ? "Importer" : "Importer",
      });
    } else {
      items.push({
        articleRef: "EU AI Act Art. 24",
        title: isPl
          ? "Weryfikacja zgodności przez dystrybutora"
          : "Distributor Verification Obligations",
        description: isPl
          ? "Zweryfikuj obecność znaku CE, instrukcji użytkowania oraz spełnienie wymogów przez dostawcę/importera; wstrzymaj udostępnianie w przypadku podejrzenia niezgodności."
          : "Verify CE marking, instructions for use, and provider/importer compliance before making the system available; withhold distribution if non-conformity is suspected.",
        deadline: hrDeadline,
        appliesTo: isPl ? "Dystrybutor" : "Distributor",
      });
    }
  }

  if (art6DerogationApplied) {
    items.push({
      articleRef: "EU AI Act Art. 6(4) & Art. 49(2)",
      title: isPl
        ? "Udokumentowanie wyjątku z art. 6(3) i rejestracja w bazie UE"
        : "Document Art. 6(3) Derogation & Register in EU Database",
      description: isPl
        ? "Dostawca powołujący się na wyjątek z art. 6(3) (brak istotnego ryzyka) musi udokumentować swoją ocenę przed wprowadzeniem systemu na rynek i zarejestrować go w bazie UE zgodnie z art. 49(2)."
        : "Providers claiming the Art. 6(3) non-high-risk exception must document their assessment prior to market placement and register the system under Art. 49(2).",
      deadline: isPl ? "2 sierpnia 2026 r." : "2 Aug 2026",
      appliesTo: isPl ? "Dostawca" : "Provider",
    });
  }

  if (tier === "Limited-Risk" || tier === "High-Risk") {
    items.push({
      articleRef: "EU AI Act Art. 50",
      title: isPl
        ? "Obowiązki przejrzystości i oznaczania treści AI"
        : "Transparency Disclosures & Synthetic Content Marking",
      description: isPl
        ? "Poinformuj użytkowników o interakcji z AI (art. 50 ust. 1), oznaczaj syntetyczne treści maszynowo (ust. 2) i ujawniaj deepfake'i lub rozpoznawanie emocji (ust. 3–4)."
        : "Disclose AI interaction to natural persons (Art. 50(1)), apply machine-readable watermarking to synthetic outputs (Art. 50(2)), and label deepfakes or emotion recognition (Art. 50(3)-(4)).",
      deadline: isPl ? "2 sierpnia 2026 r." : "2 Aug 2026",
      appliesTo: isPl ? "Dostawca / Podmiot stosujący" : "Provider / Deployer",
    });
  }

  if (gpaiFlag === "gpai" || gpaiFlag === "gpai_systemic") {
    items.push({
      articleRef: "EU AI Act Art. 53",
      title: isPl
        ? "Obowiązki dostawców modeli AI ogólnego przeznaczenia (GPAI)"
        : "GPAI Model Documentation, Copyright Policy & Training Summary",
      description: isPl
        ? "Utrzymuj dokumentację techniczną (Załącznik XI), udostępniaj informacje dostawcom downstream (Załącznik XII), wdróż politykę poszanowania prawa autorskiego i opublikuj podsumowanie danych treningowych."
        : "Maintain Annex XI technical documentation, share Annex XII downstream documentation, enforce an EU copyright opt-out policy, and publish a training data summary.",
      deadline: isPl ? "Obowiązuje od 2 sierpnia 2025 r." : "In force since 2 Aug 2025",
      appliesTo: isPl ? "Dostawca GPAI" : "GPAI Provider",
    });
  }

  if (gpaiFlag === "gpai_systemic") {
    items.push({
      articleRef: "EU AI Act Art. 51 & Art. 55",
      title: isPl
        ? "Obowiązki dla modeli GPAI z ryzykiem systemowym (>10²⁵ FLOPs)"
        : "Systemic-Risk GPAI Obligations (Red-Teaming, Incident Reporting & Security)",
      description: isPl
        ? "Zgłoś model do Urzędu ds. AI, przeprowadzaj testy adwersarialne (red-teaming), oceniaj i mityguj ryzyko systemowe, zgłaszaj poważne incydenty i zapewnij cyberbezpieczeństwo wag modelu."
        : "Notify the EU AI Office, perform adversarial model evaluations (red-teaming), assess/mitigate systemic risks, report serious incidents, and secure model weights.",
      deadline: isPl ? "Obowiązuje od 2 sierpnia 2025 r." : "In force since 2 Aug 2025",
      appliesTo: isPl ? "Dostawca GPAI (ryzyko systemowe)" : "Systemic-Risk GPAI Provider",
    });
  }

  // Always include Art. 4 AI Literacy (universal obligation for providers & deployers)
  items.push({
    articleRef: "EU AI Act Art. 4",
    title: isPl
      ? "Kompetencje w zakresie AI (AI Literacy)"
      : "AI Literacy Program for Staff & Operators",
    description: isPl
      ? "Dostawcy i podmioty stosujące muszą podjąć środki zapewniające wystarczający poziom kompetencji AI wśród personelu obsługującego i nadzorującego systemy AI."
      : "Providers and deployers must ensure a sufficient level of AI literacy among staff and persons dealing with the operation and use of AI systems.",
    deadline: isPl ? "Obowiązuje od 2 lutego 2025 r." : "In force since 2 Feb 2025",
    appliesTo: isPl ? "Dostawca / Podmiot stosujący" : "Provider / Deployer",
  });

  if (tier === "Minimal-Risk") {
    items.push({
      articleRef: "EU AI Act Art. 95",
      title: isPl
        ? "Dobrowolne kodeksy postępowania"
        : "Voluntary Codes of Conduct & Best Practices",
      description: isPl
        ? "System nie podlega reżimowi wysokiego ryzyka ani zakazom z art. 5. Zalecane jest dobrowolne stosowanie kodeksów postępowania z art. 95 oraz zapewnienie zgodności z RODO."
        : "No mandatory High-Risk or Art. 5 regime applies. Consider adopting voluntary Art. 95 codes of conduct and maintaining standard GDPR hygiene.",
      deadline: isPl ? "Dobrowolnie" : "Voluntary",
      appliesTo: isPl ? "Wszyscy operatorzy" : "All Operators",
    });
  }

  return items;
}

/**
 * Pure deterministic EU AI Act (Regulation (EU) 2024/1689) risk classification engine.
 */
export function classifyAiSystemDeterministic(
  answers: RiskClassifierAnswers,
  workspaceId: string,
  locale: Locale = "en"
): Omit<RiskClassificationResult, "id" | "created_at"> {
  const isPl = locale === "pl";
  const triggered: RiskTriggeredProvision[] = [];

  for (const id of answers.prohibitedPractices) {
    const opt = PROHIBITED_PRACTICES.find((p) => p.id === id);
    if (opt) {
      triggered.push({
        articleRef: opt.articleRef,
        title: opt.label[locale],
        category: "Prohibited",
        reason: opt.description[locale],
      });
    }
  }

  if (answers.annexISafetyComponent) {
    triggered.push({
      articleRef: "EU AI Act Art. 6(1) & Annex I",
      title: isPl
        ? "Element bezpieczeństwa produktu objętego harmonizacją UE (Załącznik I)"
        : "Safety Component of EU-Harmonized Product (Annex I)",
      category: "High-Risk",
      reason: isPl
        ? "System AI pełni funkcję elementu bezpieczeństwa produktu podlegającego ocenie zgodności przez stronę trzecią (np. wyroby medyczne, maszyny, lotnictwo, pojazdy)."
        : "AI system serves as a safety component of a product subject to third-party conformity assessment under Annex I legislation (e.g., medical devices, machinery, vehicles).",
    });
  }

  for (const id of answers.annexIIIDomains) {
    const opt = ANNEX_III_DOMAINS.find((d) => d.id === id);
    if (opt) {
      triggered.push({
        articleRef: opt.articleRef,
        title: opt.label[locale],
        category: "High-Risk",
        reason: opt.description[locale],
      });
    }
  }

  const art6DerogationApplied =
    answers.prohibitedPractices.length === 0 &&
    !answers.annexISafetyComponent &&
    answers.annexIIIDomains.length > 0 &&
    answers.art6DerogationClaimed &&
    !answers.profilesNaturalPersons;

  if (art6DerogationApplied) {
    triggered.push({
      articleRef: "EU AI Act Art. 6(3)-(4)",
      title: isPl
        ? "Zastosowano wyjątek z art. 6(3) (brak istotnego ryzyka szkody)"
        : "Art. 6(3) Non-High-Risk Derogation Claimed",
      category: "Derogation",
      reason: isPl
        ? "System wykonuje wąskie zadanie proceduralne lub przygotowawcze bez profilowania osób fizycznych; wymaga udokumentowania oceny (art. 6 ust. 4) i rejestracji (art. 49 ust. 2)."
        : "System performs a narrow procedural/preparatory task without profiling natural persons; requires documented assessment (Art. 6(4)) and EU database registration (Art. 49(2)).",
    });
  } else if (
    answers.art6DerogationClaimed &&
    answers.profilesNaturalPersons &&
    answers.annexIIIDomains.length > 0
  ) {
    triggered.push({
      articleRef: "EU AI Act Art. 6(3) subpara. 3",
      title: isPl
        ? "Wyjątek z art. 6(3) niedostępny — profilowanie osób fizycznych"
        : "Art. 6(3) Derogation Barred — Profiling of Natural Persons",
      category: "High-Risk",
      reason: isPl
        ? "Zgodnie z art. 6 ust. 3 akapit trzeci system AI wymieniony w Załączniku III jest ZAWSZE systemem wysokiego ryzyka, jeżeli dokonuje profilowania osób fizycznych."
        : "Under Art. 6(3) subpara. 3, an Annex III AI system is ALWAYS considered High-Risk whenever it performs profiling of natural persons.",
    });
  }

  for (const id of answers.transparencyTriggers) {
    const opt = TRANSPARENCY_TRIGGERS.find((tr) => tr.id === id);
    if (opt) {
      triggered.push({
        articleRef: opt.articleRef,
        title: opt.label[locale],
        category: "Transparency",
        reason: opt.description[locale],
      });
    }
  }

  if (answers.gpaiFlag === "gpai") {
    triggered.push({
      articleRef: "EU AI Act Art. 53",
      title: isPl
        ? "Model AI ogólnego przeznaczenia (GPAI)"
        : "General-Purpose AI (GPAI) Model",
      category: "GPAI",
      reason: isPl
        ? "Podlega obowiązkom dokumentacji technicznej, polityki prawa autorskiego i publikacji podsumowania danych treningowych."
        : "Subject to Chapter V documentation, copyright compliance, and training data summary obligations.",
    });
  } else if (answers.gpaiFlag === "gpai_systemic") {
    triggered.push({
      articleRef: "EU AI Act Art. 51 & Art. 55",
      title: isPl
        ? "Model GPAI z ryzykiem systemowym (>10²⁵ FLOPs)"
        : "GPAI Model with Systemic Risk (>10²⁵ FLOPs)",
      category: "GPAI",
      reason: isPl
        ? "Podlega rozszerzonym obowiązkom z art. 55: red-teaming, mitygacja ryzyka systemowego, zgłaszanie incydentów i cyberbezpieczeństwo."
        : "Subject to heightened Art. 55 obligations: adversarial red-teaming, systemic risk mitigation, incident reporting, and weight security.",
    });
  }

  // Determine Risk Tier
  let riskTier: AiActRiskTier;
  if (answers.prohibitedPractices.length > 0) {
    riskTier = "Prohibited";
  } else if (
    answers.annexISafetyComponent ||
    (answers.annexIIIDomains.length > 0 && !art6DerogationApplied)
  ) {
    riskTier = "High-Risk";
  } else if (answers.transparencyTriggers.length > 0 || art6DerogationApplied) {
    riskTier = "Limited-Risk";
  } else {
    riskTier = "Minimal-Risk";
  }

  const penaltyTier =
    riskTier === "Prohibited"
      ? isPl
        ? "Do 35 mln EUR lub 7% światowego obrotu (Art. 99 ust. 3)"
        : "Up to €35M or 7% global annual turnover (Art. 99(3))"
      : riskTier === "High-Risk" ||
          riskTier === "Limited-Risk" ||
          answers.gpaiFlag !== "none"
        ? isPl
          ? "Do 15 mln EUR lub 3% światowego obrotu (Art. 99 ust. 4 / Art. 101)"
          : "Up to €15M or 3% global annual turnover (Art. 99(4) / Art. 101)"
        : isPl
          ? "Brak sankcji sektorowych (obowiązuje Art. 4 AI Literacy oraz RODO)"
          : "No tier-specific fine (Art. 4 AI Literacy & GDPR still apply)";

  const complianceDeadline =
    riskTier === "Prohibited"
      ? isPl
        ? "2 lutego 2025 r. (już obowiązuje)"
        : "2 Feb 2025 (already in force)"
      : riskTier === "High-Risk"
        ? answers.annexISafetyComponent
          ? isPl
            ? "2 sierpnia 2027 r. (Załącznik I)"
            : "2 Aug 2027 (Annex I)"
          : isPl
            ? "2 sierpnia 2026 r. (Załącznik III)"
            : "2 Aug 2026 (Annex III)"
        : answers.gpaiFlag !== "none"
          ? isPl
            ? "2 sierpnia 2025 r. (GPAI — już obowiązuje)"
            : "2 Aug 2025 (GPAI — already in force)"
          : riskTier === "Limited-Risk"
            ? isPl
              ? "2 sierpnia 2026 r. (Art. 50)"
              : "2 Aug 2026 (Art. 50)"
            : isPl
              ? "2 lutego 2025 r. (Art. 4 AI Literacy)"
              : "2 Feb 2025 (Art. 4 AI Literacy)";

  const sysLabel =
    answers.systemName.trim() ||
    (isPl ? "Oceniany system AI" : "Evaluated AI System");

  const summary =
    riskTier === "Prohibited"
      ? isPl
        ? `${sysLabel} został zaklasyfikowany jako ZAKAZANY (Art. 5 Aktu o AI) z powodu wykrycia niedozwolonych praktyk AI.`
        : `${sysLabel} is classified as PROHIBITED under EU AI Act Art. 5 due to unacceptable risk practices.`
      : riskTier === "High-Risk"
        ? isPl
          ? `${sysLabel} został zaklasyfikowany jako SYSTEM WYSOKIEGO RYZYKA (Art. 6 Aktu o AI) i podlega pełnemu reżimowi zgodności dla roli: ${answers.operatorRole}.`
          : `${sysLabel} is classified as HIGH-RISK under EU AI Act Art. 6, triggering mandatory compliance obligations for a ${answers.operatorRole}.`
        : riskTier === "Limited-Risk"
          ? isPl
            ? `${sysLabel} został zaklasyfikowany jako SYSTEM OGRANICZONEGO RYZYKA z obowiązkami przejrzystości (Art. 50) lub dokumentacji wyjątku (Art. 6 ust. 4).`
            : `${sysLabel} is classified as LIMITED-RISK, subject to Art. 50 transparency disclosures or Art. 6(4) derogation documentation.`
          : isPl
            ? `${sysLabel} został zaklasyfikowany jako SYSTEM MINIMALNEGO RYZYKA bez obowiązkowego reżimu z Rozdziału III.`
            : `${sysLabel} is classified as MINIMAL-RISK with no mandatory Chapter III high-risk obligations.`;

  const rationaleParts: string[] = [];
  if (riskTier === "Prohibited") {
    rationaleParts.push(
      isPl
        ? `Wykryto ${answers.prohibitedPractices.length} przesłankę(-i) zakazanych praktyk z art. 5 Aktu o AI. Zakazy te obowiązują w całej UE od 2 lutego 2025 r. i wyłączają możliwość legalnego wdrożenia bez usunięcia zakazanych funkcji.`
        : `Triggered ${answers.prohibitedPractices.length} prohibited practice ground(s) under Art. 5 of the EU AI Act. These bans have applied across the EU since 2 February 2025 and bar lawful deployment until the offending capabilities are removed.`
    );
  } else if (riskTier === "High-Risk") {
    rationaleParts.push(
      isPl
        ? `System spełnia kryteria wysokiego ryzyka z art. 6 Aktu o AI (${
            answers.annexISafetyComponent ? "Załącznik I" : "Załącznik III"
          }).${
            answers.art6DerogationClaimed && answers.profilesNaturalPersons
              ? " Zgłoszony wyjątek z art. 6 ust. 3 nie ma zastosowania, ponieważ system profiluje osoby fizyczne."
              : ""
          }`
        : `The system meets the High-Risk threshold under Art. 6 of the EU AI Act (${
            answers.annexISafetyComponent ? "Annex I safety component" : "Annex III domain"
          }).${
            answers.art6DerogationClaimed && answers.profilesNaturalPersons
              ? " The claimed Art. 6(3) derogation is legally barred because the system profiles natural persons."
              : ""
          }`
    );
  } else if (riskTier === "Limited-Risk") {
    rationaleParts.push(
      isPl
        ? `System nie spełnia przesłanek zakazu (art. 5) ani wysokiego ryzyka (art. 6), lecz aktywuje obowiązki przejrzystości z art. 50 lub obowiązek udokumentowania wyjątku z art. 6 ust. 3–4.`
        : `The system avoids Art. 5 prohibitions and Art. 6 High-Risk status, but triggers specific transparency obligations under Art. 50 or Art. 6(3)-(4) derogation documentation.`
    );
  } else {
    rationaleParts.push(
      isPl
        ? `Nie wskazano przesłanek z art. 5, Załącznika I/III ani art. 50. Obowiązują ogólne wymogi kompetencji AI (art. 4) oraz właściwe przepisy RODO.`
        : `No Art. 5 prohibitions, Annex I/III high-risk domains, or Art. 50 transparency triggers were identified. General Art. 4 AI literacy and GDPR rules still apply.`
    );
  }

  if (answers.gpaiFlag !== "none") {
    rationaleParts.push(
      isPl
        ? `Dodatkowo aktywowano reżim dla modeli GPAI (Rozdział V, art. 51–55), który nakłada odrębne obowiązki na dostawcę modelu niezależnie od kategorii ryzyka.`
        : `Additionally, Chapter V General-Purpose AI (GPAI) model obligations (Art. 51–55) apply concurrently alongside the system-level risk tier.`
    );
  }

  const obligations = buildObligations(
    riskTier,
    answers.operatorRole,
    answers.gpaiFlag,
    art6DerogationApplied,
    answers.annexISafetyComponent,
    locale
  );

  return {
    workspace_id: workspaceId,
    mode: "questionnaire",
    system_name: sysLabel,
    system_description: answers.systemDescription.trim(),
    operator_role: answers.operatorRole,
    risk_tier: riskTier,
    gpai_flag: answers.gpaiFlag,
    art6_derogation_claimed: art6DerogationApplied,
    confidence: "High",
    summary,
    rationale: rationaleParts.join(" "),
    penalty_tier: penaltyTier,
    compliance_deadline: complianceDeadline,
    triggered_provisions: triggered,
    obligations,
    citations: [],
    answers,
  };
}
