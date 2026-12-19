import type { SkillEvidenceTier } from "./profile";

export interface SkillClusterNode {
  id: string;
  label: {
    en: string;
    tr: string;
  };
  shortLabel: {
    en: string;
    tr: string;
  };
  tier: SkillEvidenceTier;
  summary: {
    en: string;
    tr: string;
  };
  projectSlugs: string[];
  verifiedArtifacts: string[];
  schematicKey:
    | "c-systems"
    | "java-oop"
    | "python-ml"
    | "algorithms"
    | "data-structures"
    | "rag-engineering"
    | "math-modeling"
    | "backend";
}

/**
 * 10 verified skill clusters centered on Arif Erdem Taşgın.
 * Every connection points strictly to verified public GitHub repositories
 * or this portfolio's own verified architecture. Zero invented proficiency
 * percentages, years of experience, or certifications.
 */
export const TECHNICAL_DNA_CLUSTERS: SkillClusterNode[] = [
  {
    id: "c-programming",
    label: { en: "C Programming", tr: "C Programlama" },
    shortLabel: { en: "C", tr: "C" },
    tier: "verified-project",
    summary: {
      en: "Manual heap memory management, pointer arithmetic, circular queues, O(1) occupancy grids, recursion, and Windows Console API rendering.",
      tr: "Manuel dinamik bellek yönetimi, işaretçi (pointer) aritmetiği, dairesel kuyruklar, O(1) doluluk matrisleri, özyineleme ve Windows Konsol API çizimi.",
    },
    projectSlugs: [
      "snake-game-c",
      "binary-search-tree-c",
      "n-queens",
      "hanoitower",
      "c-stacks",
      "c-linkedlists",
      "queues",
      "stacksusingqueues",
      "datastructures-asymptoticnotations",
    ],
    verifiedArtifacts: [
      "c_snake_game.c",
      "BinarySearchTree.c",
      "n_queens.c",
      "hanoi.c",
    ],
    schematicKey: "c-systems",
  },
  {
    id: "java",
    label: { en: "Java", tr: "Java" },
    shortLabel: { en: "Java", tr: "Java" },
    tier: "verified-project",
    summary: {
      en: "JavaFX desktop game loops, polymorphic class hierarchies, interfaces, cellular automata, and console simulations across 6 public repositories.",
      tr: "JavaFX masaüstü oyun döngüleri, çok biçimli sınıf hiyerarşileri, arayüzler, hücresel otomatlar ve 6 açık depoda doğrulanmış konsol simülasyonları.",
    },
    projectSlugs: [
      "ghost-hunter",
      "warrior-battle-arena-java",
      "smart-shopping-system",
      "java-rent-a-car-simulation",
      "course-registration-system",
      "conway-s-game-of-life",
    ],
    verifiedArtifacts: [
      "GameLoop.java",
      "BaseToken.java",
      "ShoppingMall.java",
      "GameOfLife.java",
    ],
    schematicKey: "java-oop",
  },
  {
    id: "python",
    label: { en: "Python", tr: "Python" },
    shortLabel: { en: "Python", tr: "Python" },
    tier: "verified-project",
    summary: {
      en: "Numerical ODE solvers (Euler & RK4), tabular preprocessing, scikit-learn regression/classification models, and SQLite/Python scripting.",
      tr: "Sayısal ODE çözücüler (Euler & RK4), tablosal veri ön işleme, scikit-learn regresyon/sınıflandırma modelleri ve Python/SQL örnekleri.",
    },
    projectSlugs: [
      "weather-conditions-ww2",
      "lotka-volterra-ode",
      "titanic-survival-model",
      "pythonsqlexamples",
    ],
    verifiedArtifacts: [
      "WeatherConditionsInWorldWarTwo.ipynb",
      "RK4.py",
      "project1.py",
    ],
    schematicKey: "python-ml",
  },
  {
    id: "data-structures",
    label: { en: "Data Structures", tr: "Veri Yapıları" },
    shortLabel: { en: "Structures", tr: "Veri Yap." },
    tier: "academic-foundation",
    summary: {
      en: "Binary Search Trees with 0/1/2-child deletion, FIFO circular queues, stacks, linked lists, and stack-via-queue abstractions implemented from scratch in C.",
      tr: "0/1/2 çocuklu silme destekli BST, FIFO dairesel kuyruklar, yığınlar, bağlı listeler ve kuyruk tabanlı yığın yapıları.",
    },
    projectSlugs: [
      "snake-game-c",
      "binary-search-tree-c",
      "c-stacks",
      "c-linkedlists",
      "queues",
      "stacksusingqueues",
      "datastructures-asymptoticnotations",
    ],
    verifiedArtifacts: [
      "BinarySearchTree.c",
      "c_snake_game.c",
      "stacks_using_queues.c",
    ],
    schematicKey: "data-structures",
  },
  {
    id: "algorithms",
    label: { en: "Algorithms", tr: "Algoritmalar" },
    shortLabel: { en: "Algorithms", tr: "Algoritma" },
    tier: "academic-foundation",
    summary: {
      en: "Recursive backtracking (N-Queens), divide-and-conquer recursion (Tower of Hanoi), cellular automata rules, O(1) collision checks, and asymptotic analysis.",
      tr: "Özyinelemeli geri izleme (N-Queens), böl ve yönet (Hanoi Kuleleri), hücresel otomat kuralları, O(1) çarpışma araması ve asimptotik analiz.",
    },
    projectSlugs: [
      "n-queens",
      "hanoitower",
      "conway-s-game-of-life",
      "snake-game-c",
      "binary-search-tree-c",
      "lotka-volterra-ode",
      "datastructures-asymptoticnotations",
    ],
    verifiedArtifacts: ["n_queens.c", "hanoi.c", "GameOfLife.java", "RK4.py"],
    schematicKey: "algorithms",
  },
  {
    id: "oop",
    label: { en: "Object-Oriented Programming", tr: "Nesne Tabanlı Programlama" },
    shortLabel: { en: "OOP", tr: "OOP" },
    tier: "verified-project",
    summary: {
      en: "Abstract base classes, interfaces (Vegan, Washable), inheritance hierarchies, polymorphic dispatch (BaseToken), and encapsulation across Java projects.",
      tr: "Soyut sınıflar, arayüzler (Vegan, Washable), kalıtım hiyerarşileri, çok biçimli dağıtım (BaseToken) ve kapsülleme.",
    },
    projectSlugs: [
      "ghost-hunter",
      "smart-shopping-system",
      "java-rent-a-car-simulation",
      "course-registration-system",
      "warrior-battle-arena-java",
    ],
    verifiedArtifacts: [
      "BaseToken.java",
      "Item.java",
      "RentalSystem.java",
      "GelismisArena.java",
    ],
    schematicKey: "java-oop",
  },
  {
    id: "artificial-intelligence",
    label: { en: "Artificial Intelligence", tr: "Yapay Zekâ" },
    shortLabel: { en: "AI & RAG", tr: "YZ & RAG" },
    tier: "exploring",
    summary: {
      en: "Source-grounded Retrieval-Augmented Generation, prompt-injection boundaries, hybrid vector + FTS search, and Gemini streaming verified inside this portfolio.",
      tr: "Kaynak temelli RAG, prompt-injection sınırları, hibrit vektör + FTS araması ve Gemini canlı akışı.",
    },
    projectSlugs: ["ai-powered-portfolio"],
    verifiedArtifacts: ["src/lib/rag/retrieval.ts", "src/lib/ai/providers.ts"],
    schematicKey: "rag-engineering",
  },
  {
    id: "machine-learning",
    label: { en: "Machine Learning", tr: "Makine Öğrenmesi" },
    shortLabel: { en: "ML", tr: "ML" },
    tier: "verified-project",
    summary: {
      en: "End-to-end scikit-learn preprocessing, leakage prevention, Random Forest regression, Logistic Regression classification, and confusion matrix evaluation.",
      tr: "Uçtan uca scikit-learn ön işleme, veri sızıntısı önleme, Random Forest regresyon, Lojistik Regresyon sınıflandırma ve hata matrisi.",
    },
    projectSlugs: ["weather-conditions-ww2", "titanic-survival-model"],
    verifiedArtifacts: ["WeatherConditionsInWorldWarTwo.ipynb", "project1.py"],
    schematicKey: "python-ml",
  },
  {
    id: "mathematical-modeling",
    label: { en: "Mathematical Modeling", tr: "Matematiksel Modelleme" },
    shortLabel: { en: "Modeling", tr: "Modelleme" },
    tier: "verified-project",
    summary: {
      en: "Coupled non-linear differential equations (Lotka-Volterra predator-prey phase portraits) comparing Forward Euler vs. RK4 stability, and 2D cellular automata.",
      tr: "İleri Euler ve RK4 kararlılığını karşılaştıran Lotka-Volterra av-avcı diferansiyel denklemleri ve 2B hücresel otomatlar.",
    },
    projectSlugs: ["lotka-volterra-ode", "conway-s-game-of-life"],
    verifiedArtifacts: ["RK4.py", "main.py", "GameOfLife.java"],
    schematicKey: "math-modeling",
  },
  {
    id: "backend-development",
    label: { en: "Backend Development", tr: "Backend Geliştirme" },
    shortLabel: { en: "Backend", tr: "Backend" },
    tier: "exploring",
    summary: {
      en: "Server-side Next.js API routes, PostgreSQL/Supabase least-privilege RPCs, atomic rate limiting, Resend email delivery, and Python/SQL query fundamentals.",
      tr: "Sunucu tarafı Next.js API rotaları, PostgreSQL/Supabase en az ayrıcalıklı RPC'ler, atomik hız sınırlama, Resend e-posta ve Python/SQL temelleri.",
    },
    projectSlugs: ["ai-powered-portfolio", "pythonsqlexamples"],
    verifiedArtifacts: [
      "src/app/api/chat/route.ts",
      "src/app/api/contact/route.ts",
      "002_rate_limit_quota.sql",
    ],
    schematicKey: "backend",
  },
];

export const PROJECT_SLUG_TO_LAB_DEMO: Record<string, string> = {
  "snake-game-c": "snake",
  "binary-search-tree-c": "bst",
  "conway-s-game-of-life": "game-of-life",
  "n-queens": "n-queens",
  "lotka-volterra-ode": "lotka-volterra",
  hanoitower: "hanoi",
};
