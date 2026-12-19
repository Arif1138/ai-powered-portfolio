import type { LabDemoDefinition, LabDemoId } from "./types";

export const LAB_DEMOS: LabDemoDefinition[] = [
  {
    id: "snake",
    projectSlug: "snake-game-c",
    owner: "Arif1138",
    repo: "SnakeGameOnC",
    sourceFile: "c_snake_game.c",
    sourceUrl: "https://github.com/Arif1138/SnakeGameOnC/blob/main/c_snake_game.c",
    language: "C",
    title: {
      en: "Snake Game — Circular Queue",
      tr: "Yılan Oyunu — Dairesel Kuyruk",
    },
    tagline: {
      en: "FIFO SnakeQueue + O(1) occupied[10][10] collision detection.",
      tr: "FIFO SnakeQueue + O(1) occupied[10][10] çarpışma kontrolü.",
    },
    explanation: {
      en: "Instead of shifting array elements or scanning body segments every tick, movement enqueues the new head and dequeues the tail in O(1) time. Tail removal runs before self-collision lookup so moving into the vacating tail cell works cleanly.",
      tr: "Her adımda dizi kaydırmak veya gövdeyi taramak yerine, hareket yeni başı kuyruğa ekleyip (enqueue) eski kuyruğu çıkarır (dequeue) ve O(1) zamanda çalışır. Kuyruk silme işlemi çarpışma kontrolünden önce yapıldığından boşalan hücreye giriş hatasız işlenir.",
    },
    originalFeatures: {
      en: [
        "10×10 board (BOARD_SIZE = 10, MAX_SNAKE_LEN = 100)",
        "Circular buffer SnakeQueue with front, rear, and head_index = (rear - 1 + 100) % 100",
        "Synchronized occupied[10][10] boolean matrix for O(1) self-collision check",
        "Departing-tail removal before occupied[newHead] verification",
      ],
      tr: [
        "10×10 tahta (BOARD_SIZE = 10, MAX_SNAKE_LEN = 100)",
        "front, rear ve head_index = (rear - 1 + 100) % 100 ile dairesel SnakeQueue",
        "O(1) kendi kendine çarpışma kontrolü için senkronize occupied[10][10] matrisi",
        "occupied[newHead] kontrolünden önce kuyruk hücresini temizleme",
      ],
    },
    browserExtensions: {
      en: [
        "Live Circular Queue ring Inspector showing front/head/rear slots",
        "Mobile touch D-pad & browser keyboard (Arrow / WASD) controls",
        "Pause/step playback controls and reverse-direction guard",
      ],
      tr: [
        "front/head/rear yuvalarını gösteren canlı Dairesel Kuyruk inceleyici",
        "Mobil yön tuşları (D-pad) ve klavye (Ok / WASD) kontrolleri",
        "Duraklat/adım kontrolleri ve ters yön koruması",
      ],
    },
  },
  {
    id: "bst",
    projectSlug: "binary-search-tree-c",
    owner: "Arif1138",
    repo: "Binary-Search-Tree-C",
    sourceFile: "BinarySearchTree.c",
    sourceUrl: "https://github.com/Arif1138/Binary-Search-Tree-C/blob/main/BinarySearchTree.c",
    language: "C",
    title: {
      en: "Binary Search Tree Visualizer",
      tr: "İkili Arama Ağacı (BST) Görselleştirici",
    },
    tagline: {
      en: "Recursive insert, 0/1/2-child deletion, and traversal playback.",
      tr: "Özyinelemeli ekleme, 0/1/2 çocuklu silme ve dolaşma animasyonu.",
    },
    explanation: {
      en: "Maintains the invariant left < node < right. When deleting a node with two children, the implementation promotes findMin(root->right) (the inorder successor) and recursively removes that duplicate from the right subtree.",
      tr: "Sol < düğüm < sağ değişmezini korur. İki çocuklu düğüm silinirken sağ alt ağacın en küçük düğümü (findMin / inorder ardıl) yukarı taşınır ve sağ alt ağaçtan özyinelemeli olarak silinir.",
    },
    originalFeatures: {
      en: [
        "insert(), findMin(), findMax(), and inorder() traversal",
        "3-case deleteNode(): 0-child leaf, 1-child bypass, 2-child inorder successor",
        "main() sample insertion sequence: 50, 30, 20, 40, 70, 60, 80",
      ],
      tr: [
        "insert(), findMin(), findMax() ve inorder() dolaşma",
        "3 durumlu deleteNode(): 0 çocuk, 1 çocuk atlama, 2 çocuk inorder ardıl",
        "main() örnek ekleme dizisi: 50, 30, 20, 40, 70, 60, 80",
      ],
    },
    browserExtensions: {
      en: [
        "Search operation with step-by-step comparison path highlighting",
        "Preorder and Postorder traversal animations",
        "Live tree height, node count, and adjustable playback speed",
      ],
      tr: [
        "Adım adım karşılaştırma yolu vurgulayan arama (Search) işlemi",
        "Preorder ve Postorder dolaşma animasyonları",
        "Canlı ağaç yüksekliği, düğüm sayısı ve hız ayarı",
      ],
    },
  },
  {
    id: "game-of-life",
    projectSlug: "conway-s-game-of-life",
    owner: "Arif1138",
    repo: "Conway-s-Game-of-Life",
    sourceFile: "src/ConwaysGameofLife/GameOfLife.java",
    sourceUrl: "https://github.com/Arif1138/Conway-s-Game-of-Life/blob/main/src/ConwaysGameofLife/GameOfLife.java",
    language: "Java",
    title: {
      en: "Conway's Game of Life",
      tr: "Conway'in Yaşam Oyunu",
    },
    tagline: {
      en: "20×40 double-buffered B3/S23 cellular automaton with equilibrium detection.",
      tr: "20×40 çift tamponlu B3/S23 hücresel otomat ve denge tespiti.",
    },
    explanation: {
      en: "Evaluates all 8 bounded neighbors synchronously into nextGrid before swapping buffers: live cells survive with 2 or 3 neighbors, and dead cells are born with exactly 3 neighbors. Stops automatically when currentGrid equals nextGrid (isSame = false).",
      tr: "Sınırlı ızgaradaki 8 komşu eş zamanlı hesaplanıp nextGrid tamponuna yazılır: canlı hücreler 2–3 komşuyla yaşar, ölü hücreler tam 3 komşuyla doğar. currentGrid ve nextGrid eşitlendiğinde (isSame = false) durur.",
    },
    originalFeatures: {
      en: [
        "ROWS = 20, COLS = 40 double-buffered currentGrid / nextGrid",
        "Non-toroidal bounded 8-neighbor countAliveNeighbors()",
        "B3/S23 survival/birth rules & fixed-point equilibrium halt (isSame)",
        "Random initialization matching initializeGrid()",
      ],
      tr: [
        "ROWS = 20, COLS = 40 çift tamponlu currentGrid / nextGrid",
        "Sarmalamayan sınırlı 8 komşulu countAliveNeighbors()",
        "B3/S23 yaşam/doğum kuralları ve sabit nokta denge durdurması (isSame)",
        "initializeGrid() ile uyumlu rastgele başlangıç",
      ],
    },
    browserExtensions: {
      en: [
        "Interactive click-to-toggle cell grid editor",
        "Educational presets: Glider, Blinker + Block, Pulsar, Gosper Glider Gun",
        "Single-step, speed slider, and live generation / alive cell counters",
      ],
      tr: [
        "Tıklayarak hücre açıp kapatabilen etkileşimli ızgara düzenleyici",
        "Eğitici ön ayarlar: Glider, Blinker + Blok, Pulsar, Gosper Glider Gun",
        "Tek adım, hız ayarı ve canlı nesil / canlı hücre sayaçları",
      ],
    },
  },
  {
    id: "n-queens",
    projectSlug: "n-queens",
    owner: "Arif1138",
    repo: "N-Queens",
    sourceFile: "n_queens.c",
    sourceUrl: "https://github.com/Arif1138/N-Queens/blob/main/n_queens.c",
    language: "C",
    title: {
      en: "N-Queens Backtracking",
      tr: "N-Vezir Geri İzleme (Backtracking)",
    },
    tagline: {
      en: "Row-by-row constraint pruning with conflict rays & solution gallery.",
      tr: "Çakışma ışınları ve çözüm galerisiyle satır satır geri izleme.",
    },
    explanation: {
      en: "Places one queen per row using queens[row] = col. Before recursing, isSafe() rejects any column sharing a column index or diagonal (|prevCol - col| == |prevRow - row|), backtracking with queens[row] = -1 when dead ends occur.",
      tr: "Her satıra queens[row] = col ile bir vezir yerleştirir. isSafe() aynı sütun veya çaprazda (|prevCol - col| == |prevRow - row|) çakışma varsa dalı eler; çıkmaz sokakta queens[row] = -1 ile geri döner.",
    },
    originalFeatures: {
      en: [
        "1D queens[row] representation (default N = 5 → 10 solutions)",
        "isSafe() column & diagonal distance check",
        "Recursive solve() with explicit queens[row] = -1 backtrack",
      ],
      tr: [
        "1B queens[row] temsili (varsayılan N = 5 → 10 çözüm)",
        "isSafe() sütun ve çapraz mesafe kontrolü",
        "queens[row] = -1 geri izlemeli özyinelemeli solve()",
      ],
    },
    browserExtensions: {
      en: [
        "Selectable board sizes N = 4 through 8",
        "Conflict ray highlighting, step-by-step playback, and attempt/backtrack counters",
        "Interactive solution gallery browser",
      ],
      tr: [
        "Seçilebilir tahta boyutları (N = 4..8)",
        "Çakışma ışını vurgulama, adım adım oynatma ve deneme/geri izleme sayaçları",
        "Etkileşimli çözüm galerisi gezgini",
      ],
    },
  },
  {
    id: "lotka-volterra",
    projectSlug: "lotka-volterra-ode",
    owner: "Arif1138",
    repo: "Differential_Equations_Homework_1",
    sourceFile: "RK4.py",
    sourceUrl: "https://github.com/Arif1138/Differential_Equations_Homework_1/blob/master/RK4.py",
    language: "Python",
    title: {
      en: "Lotka-Volterra ODE (RK4 vs Euler)",
      tr: "Lotka-Volterra ODE (RK4 ve Euler)",
    },
    tagline: {
      en: "Predator-prey phase portrait, time series & equilibrium analysis.",
      tr: "Av-avcı faz portresi, zaman serisi ve denge noktası analizi.",
    },
    explanation: {
      en: "Solves dx/dt = αx - βxy and dy/dt = δxy - γy. With original homework constants (α=β=δ=γ=1, x₀=4.0, y₀=0.2, h=0.01), RK4 preserves closed periodic orbits around the equilibrium (γ/δ, α/β), whereas first-order Forward Euler spirals outward.",
      tr: "dx/dt = αx - βxy ve dy/dt = δxy - γy sistemini çözer. Orijinal ödev sabitlerinde (α=β=δ=γ=1, x₀=4.0, y₀=0.2, h=0.01) RK4, (γ/δ, α/β) denge noktası etrafında kapalı yörüngeleri korurken İleri Euler dışa doğru sapar.",
    },
    originalFeatures: {
      en: [
        "Equations dx/dt = x - xy and dy/dt = xy - y (α=β=δ=γ=1)",
        "4th-order Runge-Kutta (RK4.py) & Forward Euler (main.py) comparison",
        "Default initial state (x₀=4.0, y₀=0.2), h=0.01, t ∈ [0, 40] + README presets",
      ],
      tr: [
        "dx/dt = x - xy ve dy/dt = xy - y denklemleri (α=β=δ=γ=1)",
        "4. derece Runge-Kutta (RK4.py) ve İleri Euler (main.py) karşılaştırması",
        "Varsayılan başlangıç (x₀=4.0, y₀=0.2), h=0.01, t ∈ [0, 40] + README ön ayarları",
      ],
    },
    browserExtensions: {
      en: [
        "Real-time adjustable model parameters (α, β, δ, γ) and initial populations",
        "Side-by-side interactive Population-vs-Time and Phase Portrait plots",
        "Dynamic equilibrium point (γ/δ, α/β) overlay & Euler toggle",
      ],
      tr: [
        "Gerçek zamanlı ayarlanabilir model parametreleri (α, β, δ, γ) ve başlangıç popülasyonları",
        "Yan yana canlı Popülasyon–Zaman ve Faz Portresi grafikleri",
        "Dinamik denge noktası (γ/δ, α/β) işareti ve Euler aç/kapa anahtarı",
      ],
    },
  },
  {
    id: "hanoi",
    projectSlug: "hanoitower",
    owner: "Arif1138",
    repo: "HanoiTower",
    sourceFile: "hanoi.c",
    sourceUrl: "https://github.com/Arif1138/HanoiTower/blob/main/hanoi.c",
    language: "C",
    title: {
      en: "Tower of Hanoi — Recursion",
      tr: "Hanoi Kuleleri — Özyineleme",
    },
    tagline: {
      en: "Minimal 2ⁿ - 1 moves via auxiliary peg trick aux = 6 - i - j.",
      tr: "aux = 6 - i - j formülüyle en az 2ⁿ - 1 hamlede çözüm.",
    },
    explanation: {
      en: "Because pegs are numbered 1, 2, and 3 (sum = 6), the spare peg is always computed directly as 6 - i - j. Each call decomposes moving k disks into two recursive calls of size k-1 plus one legal disk transfer, taking exactly 2ⁿ - 1 moves.",
      tr: "Çubuklar 1, 2 ve 3 olarak numaralandırıldığı için (toplam = 6) yardımcı çubuk her zaman 6 - i - j ile bulunur. Her çağrı problemi iki adet k-1 alt problemine ve tek bir hamleye bölerek tam 2ⁿ - 1 hamlede tamamlar.",
    },
    originalFeatures: {
      en: [
        "hanoi(n, i, j) recursive procedure with aux = 6 - i - j",
        "Default number_of_disc = 3, source = 1, target = 3 (7 moves)",
        "Move stream output formatted as i -> j",
      ],
      tr: [
        "aux = 6 - i - j kullanan hanoi(n, i, j) özyinelemeli yordamı",
        "Varsayılan number_of_disc = 3, source = 1, target = 3 (7 hamle)",
        "i -> j biçiminde hamle çıktısı",
      ],
    },
    browserExtensions: {
      en: [
        "Selectable disk counts n = 2 through 7 with animated 3-peg towers",
        "Live recursion call stack visualization & speed controls",
        "Step-by-step forward/reset playback and complexity readout",
      ],
      tr: [
        "Animasyonlu 3 çubuklu görünümde seçilebilir disk sayısı (n = 2..7)",
        "Canlı özyineleme çağrı yığını görselleştirmesi ve hız kontrolü",
        "Adım adım ilerletme/sıfırlama ve karmaşıklık göstergesi",
      ],
    },
  },
];

export function getLabDemoById(id: string | null | undefined): LabDemoDefinition | undefined {
  if (!id) return undefined;
  return LAB_DEMOS.find((demo) => demo.id === id);
}

export function getLabDemoByProjectSlug(
  slug: string
): LabDemoDefinition | undefined {
  return LAB_DEMOS.find((demo) => demo.projectSlug === slug);
}

export function isValidLabDemoId(id: string): id is LabDemoId {
  return LAB_DEMOS.some((demo) => demo.id === id);
}
