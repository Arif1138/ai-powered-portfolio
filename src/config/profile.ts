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
  englishProficiency: {
    level: "B2",
    note: {
      en: "B2 (self-reported)",
      tr: "B2 (öz beyan)",
    },
  },
  knownLanguages: ["C", "Java", "Python"] as const,
  technicalFoundations: ["Algorithms", "Data Structures"] as const,
  careerInterests: [
    "Software Engineering",
    "Artificial Intelligence",
    "Machine Learning",
    "Data Science",
  ] as const,
  openToInternship: true,
  githubUsername: "Arif1138",
  githubUrl: "https://github.com/Arif1138",
  linkedin: {
    url: "https://www.linkedin.com/in/ariferd",
    verified: false,
    verificationNote:
      "Automated HTTP verification returned status 999 (anti-bot gate); awaiting live owner verification.",
  },
  // Kept null until explicitly supplied by the portfolio owner
  publicEmail: null as string | null,
  resumePdfUrl: null as string | null,
  turkishSupportingStatement:
    "Merakla öğreniyor, mühendislikle geliştiriyor ve teknolojiyle geleceği şekillendirmeyi hedefliyorum.",
  englishSupportingStatement:
    "Learning with curiosity, engineering with precision, and aiming to shape the future through technology.",
} as const;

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
      en: "Actively building source-grounded Retrieval-Augmented Generation, hybrid vector/FTS indexing, and safe LLM orchestration through this portfolio.",
      tr: "Bu portföy projesi kapsamında kaynak temelli RAG (Retrieval-Augmented Generation), hibrit vektör/FTS indeksleme ve güvenli LLM orkestrasyonu üzerine aktif geliştirme.",
    },
    evidenceProjectSlugs: [],
    verifiedArtifacts: ["Ask Arif AI (BEYOND THE CODE)"],
  },
];

export const CONTENT_REVIEW_CHECKLIST: ContentReviewItem[] = [
  {
    id: "public-email",
    field: "PUBLIC_PROFILE.publicEmail",
    status: "pending-owner-input",
    note: "Owner stated contact email will be added later; keep null and avoid exposing private git email.",
  },
  {
    id: "resume-pdf",
    field: "PUBLIC_PROFILE.resumePdfUrl",
    status: "pending-owner-input",
    note: "Owner stated PDF CV will be supplied later; /resume renders structured verified profile until uploaded.",
  },
  {
    id: "linkedin-url",
    field: "PUBLIC_PROFILE.linkedin.url",
    status: "pending-live-verification",
    note: "https://www.linkedin.com/in/ariferd returned HTTP 999 to automated requests; needs owner confirmation in browser.",
  },
  {
    id: "java-class-repos",
    field: "EXCLUDED_REPOS",
    status: "pending-owner-input",
    note: "Four Java repos currently contain compiled .class files without .java source; excluded per owner instruction.",
  },
];
