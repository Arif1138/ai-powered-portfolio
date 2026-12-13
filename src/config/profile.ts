export type SkillEvidenceTier =
  | "verified-project"
  | "academic-foundation"
  | "exploring";

export interface TechnicalDnaNode {
  id: string;
  label: {
    en: string;
    tr: string;
  };
  tier: SkillEvidenceTier;
  summary: {
    en: string;
    tr: string;
  };
  evidenceProjectSlugs: string[];
  verifiedArtifacts: string[];
}

export interface ContentReviewItem {
  id: string;
  field: string;
  status: "pending-owner-input" | "pending-live-verification";
  note: string;
}

export const PUBLIC_PROFILE = {
  brandName: "BEYOND THE CODE",
  assistantName: "Ask Arif AI",
  fullName: "Arif Erdem Taşgın",
  monogram: "AET",
  location: {
    en: "Istanbul, Türkiye",
    tr: "İstanbul, Türkiye",
  },
  university: {
    en: "Marmara University",
    tr: "Marmara Üniversitesi",
  },
  department: {
    en: "Computer Engineering",
    tr: "Bilgisayar Mühendisliği",
  },
  academicYear: {
    en: "Second-Year Undergraduate",
    tr: "2. Sınıf Lisans Öğrencisi",
  },
  educationPeriod: "2025 – Present",
  educationPeriodTr: "2025 – Günümüz",
  gpa: {
    en: "73.3/100",
    tr: "73,3/100",
  },
  nativeLanguage: {
    en: "Turkish (Native)",
    tr: "Türkçe (Ana dil)",
  },
  englishProficiency: {
    level: "B1",
    note: {
      en: "B1",
      tr: "B1",
    },
  },
  knownLanguages: ["C", "Java", "Python"] as const,
  technicalFoundations: [
    "Algorithms",
    "Data Structures",
    "Object-Oriented Programming",
  ] as const,
  careerInterests: [
    "Software Engineering",
    "Backend Development",
    "Artificial Intelligence",
    "Machine Learning",
    "Data Science",
  ] as const,
  additionalTraining: [
    {
      title: {
        en: "Data Science and Machine Learning 2026: 100-Day Bootcamp — Atıl Samancıoğlu",
        tr: "Veri Bilimi ve Makine Öğrenmesi 2026: 100 Günlük Kamp – Atıl Samancıoğlu",
      },
      status: {
        en: "In progress",
        tr: "Devam ediyor",
      },
    },
  ] as const,
  openToInternship: true,
  githubUsername: "Arif1138",
  githubUrl: "https://github.com/Arif1138",
  linkedin: {
    url: "https://www.linkedin.com/in/ariferdemtasgin",
    verified: true,
    verificationNote:
      "Verified by portfolio owner (https://www.linkedin.com/in/ariferdemtasgin).",
  },
  publicEmail: "ariferdemtasgin@gmail.com" as string | null,
  resumePdfUrl: "/resume/arif-erdem-tasgin-cv-en.pdf" as string | null,
  resumePdfUrls: {
    en: "/resume/arif-erdem-tasgin-cv-en.pdf",
    tr: "/resume/arif-erdem-tasgin-cv-tr.pdf",
  } as const,
  turkishSupportingStatement:
    "Merakla öğreniyor, mühendislikle geliştiriyor ve teknolojiyle geleceği şekillendirmeyi hedefliyorum.",
  englishSupportingStatement:
    "Learning with curiosity, engineering with precision, and aiming to shape the future through technology.",
} as const;

export function getResumePdfUrl(locale: "en" | "tr"): string {
  return locale === "tr"
    ? PUBLIC_PROFILE.resumePdfUrls.tr
    : PUBLIC_PROFILE.resumePdfUrls.en;
}

export const TECHNICAL_DNA: TechnicalDnaNode[] = [
  {
    id: "c-systems",
    label: { en: "C Programming", tr: "C Programlama" },
    tier: "verified-project",
    summary: {
      en: "Manual dynamic memory management, pointer arithmetic, circular queues, O(1) occupancy matrices, and Windows Console API rendering.",
      tr: "Manuel dinamik bellek yönetimi, işaretçi (pointer) aritmetiği, dairesel kuyruklar, O(1) doluluk matrisleri ve Windows Konsol API çizimi.",
    },
    evidenceProjectSlugs: ["snake-game-c", "binary-search-tree-c"],
    verifiedArtifacts: ["c_snake_game.c", "BinarySearchTree.c", "n_queens.c"],
  },
  {
    id: "java-oop",
    label: { en: "Java & JavaFX", tr: "Java ve JavaFX" },
    tier: "verified-project",
    summary: {
      en: "Object-oriented design, polymorphic token hierarchies, AnimationTimer delta-time game loops, coordinate-space collision geometry, and CLI simulations.",
      tr: "Nesne yönelimli tasarım, çok biçimli (polymorphic) jeton hiyerarşileri, AnimationTimer delta-zamanlı oyun döngüleri, koordinat uzayı çarpışma geometrisi ve CLI simülasyonları.",
    },
    evidenceProjectSlugs: ["ghost-hunter", "warrior-battle-arena-java"],
    verifiedArtifacts: ["GameLoop.java", "BaseToken.java", "GelismisArena.java"],
  },
  {
    id: "python-ml",
    label: { en: "Python & ML Pipelines", tr: "Python ve Makine Öğrenmesi" },
    tier: "verified-project",
    summary: {
      en: "End-to-end scikit-learn preprocessing, leakage prevention, Random Forest & Logistic Regression modeling, and ODE numerical integration (Euler & RK4).",
      tr: "Uçtan uca scikit-learn ön işleme, veri sızıntısı önleme, Random Forest & Lojistik Regresyon modelleme ve sayısal diferansiyel denklem çözümü (Euler & RK4).",
    },
    evidenceProjectSlugs: [
      "weather-conditions-ww2",
      "lotka-volterra-ode",
      "titanic-survival-model",
    ],
    verifiedArtifacts: [
      "WeatherConditionsInWorldWarTwo.ipynb",
      "RK4.py",
      "project1.py",
    ],
  },
  {
    id: "algorithms",
    label: { en: "Algorithms", tr: "Algoritmalar" },
    tier: "academic-foundation",
    summary: {
      en: "Asymptotic complexity analysis, recursive backtracking, numerical ODE integrators, and O(1) spatial collision lookups backed by verified code.",
      tr: "Asimptotik karmaşıklık analizi, özyinelemeli geri izleme (backtracking), sayısal ODE integratörleri ve doğrulanmış kodla desteklenen O(1) çarpışma aramaları.",
    },
    evidenceProjectSlugs: [
      "snake-game-c",
      "lotka-volterra-ode",
      "binary-search-tree-c",
    ],
    verifiedArtifacts: [
      "DataStructures_AsymptoticNotations",
      "N-Queens",
      "RK4.py",
    ],
  },
  {
    id: "data-structures",
    label: { en: "Data Structures", tr: "Veri Yapıları" },
    tier: "academic-foundation",
    summary: {
      en: "Binary Search Trees with 0/1/2-child deletion, FIFO circular queues, linked lists, and stack-via-queue abstractions implemented from scratch.",
      tr: "0/1/2 çocuklu silme destekli İkili Arama Ağaçları, FIFO dairesel kuyruklar, bağlı listeler ve sıfırdan geliştirilen kuyruk-tabanlı yığın yapıları.",
    },
    evidenceProjectSlugs: ["binary-search-tree-c", "snake-game-c"],
    verifiedArtifacts: [
      "BinarySearchTree.c",
      "stacks_using_queues.c",
      "C_LinkedLists",
    ],
  },
  {
    id: "rag-engineering",
    label: { en: "AI Systems & RAG", tr: "Yapay Zekâ Sistemleri ve RAG" },
    tier: "exploring",
    summary: {
      en: "Co-architecting and testing source-grounded Retrieval-Augmented Generation, hybrid pgvector/FTS indexing, atomic quota enforcement, and Gemini streaming inside this portfolio.",
      tr: "Bu portföy projesi kapsamında kaynak temelli RAG, hibrit pgvector/FTS indeksleme, atomik kota kontrolü ve Gemini akış mimarisi üzerine geliştirme ve doğrulama.",
    },
    evidenceProjectSlugs: ["ai-powered-portfolio"],
    verifiedArtifacts: [
      "src/lib/rag/retrieval.ts",
      "001_rag_schema.sql",
      "002_rate_limit_quota.sql",
    ],
  },
];

export const CONTENT_REVIEW_CHECKLIST: ContentReviewItem[] = [
  {
    id: "java-class-repos",
    field: "EXCLUDED_REPOS",
    status: "pending-owner-input",
    note: "Four Java repos currently contain compiled .class files without .java source; excluded per owner instruction.",
  },
];
