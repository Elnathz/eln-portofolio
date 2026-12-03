"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, Github, X, Maximize2 } from "lucide-react";
import ImageLightbox from "./ImageLightbox";

interface Project {
  id: string;
  title: string;
  description: string;
  tags: string[];
  image_url: string | string[];
  live_url: string;
  github_url: string;
  category: string;
}

function getProjectImages(imageUrl?: string | string[]): string[] {
  if (!imageUrl) return [];
  if (Array.isArray(imageUrl)) {
    return imageUrl.filter((url) => typeof url === "string" && url.trim().length > 0);
  }
  return typeof imageUrl === "string" && imageUrl.trim().length > 0 ? [imageUrl] : [];
}

const gradients = [
  "from-dark-card to-dark",
  "from-dark to-dark-card",
  "from-dark-card to-dark-border",
  "from-dark-border to-dark-card",
];

// Hardcoded projects data
const projectsData: Project[] = [
  {
    id: "15",
    title: "SisaRasa",
    description:
      "Sistem pencarian resep masakan Indonesia berbasis bahan yang tersedia di dapur pada korpus 68.745 resep. Mencakup parser normalisasi bahan sehari-hari (seperti bamer, baput, cabe rawit), pemisahan bahan inti vs bumbu dasar, saran ejaan typo otomatis (30/30 kasus tepat tanpa saran keliru), serta evaluasi perbandingan empat model retrieval (Set-Overlap, TF-IDF Cosine, BM25, dan SisaRasa Hybrid) dengan nDCG@10 tertinggi 0.9379 pada Set-Overlap dan 0.9219 pada Hybrid. Dilengkapi aplikasi web FastAPI dan Next.js di branch deployment.",
    tags: ["Python", "Information Retrieval", "BM25", "TF-IDF", "FastAPI", "Next.js", "scikit-learn"],
    image_url: ["/projects/sisarasa-metrics.png", "/projects/sisarasa-eda.png"],
    live_url: "",
    github_url: "https://github.com/Elnathz/sisarasa",
    category: "Machine Learning",
  },
  {
    id: "14",
    title: "Face Detection Benchmark: MTCNN vs MediaPipe",
    description:
      "Studi komparatif performa MTCNN (facenet-pytorch) dan MediaPipe Face Detection pada 150 kondisi citra wajah (15 foto sumber x 10 skenario normal dan degradasi visual terkontrol) untuk naskah Jurnal Buana Informatika. Pada ambang IoU 0.50, MTCNN mencapai Recall 1.0000 dan F1 0.9772, sementara MediaPipe mencapai Precision 0.9930 dan F1 0.9693 dengan inferensi CPU rata-rata 5.39 ms/citra (14.4x lebih cepat dari MTCNN 77.58 ms). Dilengkapi analisis paired bootstrap 95% CI dan koreksi konvensi bounding box leave-one-photo-out pada IoU 0.75.",
    tags: ["Python", "PyTorch", "MediaPipe", "MTCNN", "OpenCV", "Computer Vision", "Jupyter Notebook"],
    image_url: [
      "/projects/facedetection-metrics.png",
      "/projects/facedetection-heatmap.png",
      "/projects/facedetection-latency.png",
    ],
    live_url: "",
    github_url: "https://github.com/Elnathz/FaceDetection_FastMtCNN_MediaPipe",
    category: "Machine Learning",
  },
  {
    id: "12",
    title: "Kolaborasa Muda Indonesia",
    description:
      "Website organisasi yang mencakup profil perusahaan, publikasi program dan kegiatan, pendaftaran peserta, pengelolaan artikel, serta formulir komunikasi dengan antarmuka responsif.",
    tags: ["HTML", "CSS", "Node.js", "Firebase", "MongoDB"],
    image_url: "/projects/kolaborasamuda.png",
    live_url: "https://kolaborasamuda.id",
    github_url: "",
    category: "Web Development",
  },
  {
    id: "1",
    title: "Rangkul",
    description:
      'Rangkul adalah platform pendampingan lansia (aging in place) berbasis komunitas yang menghubungkan lansia dengan Helper lokal terverifikasi oleh Koordinator RT/RW setempat. Fitur utama mencakup verifikasi hiperlokal berlapis, state machine kunjungan dengan conditional update, sistem escrow terintegrasi Midtrans dengan skema bagi hasil, dan pemantauan kondisi harian lansia (Health Snapshot) yang transparan.',
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL", "Zod", "Shadcn UI"],
    image_url: "/projects/merangkul.png",
    live_url: "https://merangkul.vercel.app",
    github_url: "https://github.com/Elnathz/rangkul",
    category: "Web Development",
  },
  {
    id: "2",
    title: "Seapedia",
    description:
      'Seapedia adalah platform marketplace kampus multi-role yang mengintegrasikan Pembeli, Penjual, Driver Pengirim, dan Admin dalam satu ekosistem terpadu. Fitur utama mencakup single-store checkout, e-wallet terintegrasi dengan transaksi aman, sistem diskon ganda (Promo + Voucher), penentuan ongkir dinamis berbasis jarak koordinat peta (Leaflet Maps) & berat barang, serta fitur "Time Machine" untuk simulasi otomatisasi pembatalan & pengembalian dana (auto-refund) instan jika pengiriman melewati batas waktu SLA.',
    tags: ["Laravel", "TypeScript", "Vue.js", "Inertia.js", "Tailwind CSS", "MySQL", "Docker", "Leaflet Maps"],
    image_url: "/projects/seapedia.png",
    live_url: "https://seapedia.web.id",
    github_url: "https://github.com/Elnathz/seapedia",
    category: "Web Development",
  },
  {
    id: "3",
    title: "MegaMart E-Commerce",
    description:
      "Platform marketplace e-commerce berbasis VILT Stack (Vue 3, Inertia.js, Laravel 12, Tailwind CSS) dengan fitur checkout lengkap, flash sale, sistem retur, manajemen pesanan, dan dashboard admin berbasis data.",
    tags: ["Vue.js", "Laravel", "Web Development", "MySQL", "Docker"],
    image_url: "/projects/megamart.png",
    live_url: "",
    github_url: "https://github.com/Elnathz/e-commerce",
    category: "Web Development",
  },
  {
    id: "4",
    title: "Bangkit Usaha UMKM Marketplace",
    description:
      "Aplikasi mobile marketplace untuk UMKM dengan fitur lengkap berbasis Flutter.",
    tags: ["Flutter", "Dart", "Mobile Development", "Firebase"],
    image_url: "/projects/bangkitusaha.jpeg",
    live_url: "",
    github_url: "https://github.com/Elnathz/BangkitUsahaFlutter",
    category: "Mobile Development",
  },
  {
    id: "7",
    title: "Case Closed Web",
    description:
    "Website Blog interaktif yang dibangun menggunakan framework Laravel dan MySQL.",
    tags: ["Laravel", "MySQL", "PHP"],
    image_url: "/projects/webblog.png",
    live_url: "",
    github_url: "https://github.com/Elnathz/CaseClosedWeb",
    category: "Web Development",
  },
  {
    id: "6",
    title: "Speech Emotion Recognition",
    description:
      "Aplikasi web berbasis Streamlit untuk mendeteksi emosi ucapan (Speech Emotion Recognition) menggunakan arsitektur WavLM v7 yang diintegrasikan dengan transkrip teks otomatis Whisper STT.",
    tags: ["Python", "Streamlit", "WavLM", "Whisper STT", "PyTorch"],
    image_url: "/projects/speechemotion.png",
    live_url: "https://emotionrecognitionspeech.streamlit.app",
    github_url: "https://github.com/Elnathz/speech-emotion-recognition",
    category: "Machine Learning",
  },
  {
    id: "8",
    title: "Clustering Gempa Indonesia",
    description:
      "Clustering gempa di indonesia berdasarkan metode K-Means dengan visualisasi interaktif.",
    tags: ["Jupyter Notebook", "K-Means", "Streamlit", "Python"],
    image_url: "/projects/clustering.png",
    live_url: "https://clusteringgempaindonesia.streamlit.app",
    github_url: "https://github.com/Elnathz/ClusteringGempa",
    category: "Machine Learning",
  },
  {
    id: "9",
    title: "ElnPremium Bot",
    description:
      "Aplikasi desktop Java Swing untuk mengelola bisnis reseller layanan premium melalui bot Telegram. Sistem ini mencakup katalog, stok akun, pesanan, pembayaran, member, broadcast, serta scheduler untuk memantau masa aktif dan status garansi.",
    tags: ["Java", "Java Swing", "Telegram Bots API", "MySQL", "Maven"],
    image_url: ["/projects/ElnPremium1.png", "/projects/ElnPremium2.png", "/projects/ElnPremium3.png"],
    live_url: "",
    github_url: "https://github.com/Elnathz/TelegramResellerBot",
    category: "Desktop Development",
  },
  {
    id: "10",
    title: "Kas-Kita",
    description:
      "Aplikasi manajemen kas RT berbasis web untuk mencatat iuran, memantau tunggakan, memverifikasi pembayaran, mengelola pengeluaran, dan menyusun laporan keuangan dengan role Pengurus dan Warga.",
    tags: ["CodeIgniter 4", "PHP", "MySQL", "Bootstrap 5", "PHPUnit"],
    image_url: ["/projects/kaskita1.png", "/projects/kaskita2.png"],
    live_url: "",
    github_url: "https://github.com/Elnathz/kas-kita",
    category: "Web Development",
  },
  {
    id: "13",
    title: "Pulih",
    description:
      "Sedang dikembangkan: aplikasi web pendamping pemulihan dari judi online untuk orang dewasa di Indonesia dengan arsitektur monorepo (Next.js dan NestJS). Mencakup edukasi dan kalkulator pengeluaran (Kenali Judol), check-in harian dengan catatan terenkripsi dan milestone (Nyala), panduan penanganan dorongan non-klinis (Jeda), refleksi anonim (Kenali Diri), dashboard pemulihan, serta Ruang Cerita dengan kontrol moderasi dan kill switch.",
    tags: ["Next.js", "NestJS", "TypeScript", "Tailwind CSS", "Prisma", "PostgreSQL", "Supabase", "Docker"],
    image_url: "",
    live_url: "",
    github_url: "",
    category: "Web Development",
  },
  {
    id: "11",
    title: "CryptoForge",
    description:
      "Sedang dikembangkan: platform edukasi kripto berbasis membership dengan rancangan enam kategori akses, integrasi pembayaran Midtrans dan NOWPayments, dashboard pasar, jurnal trading, kurikulum premium, serta otomasi berita berbasis AI dan Telegram.",
    tags: ["Laravel 13", "Vue 3", "Tailwind CSS", "Inertia.js", "MySQL", "Redis", "Docker"],
    image_url: "",
    live_url: "",
    github_url: "",
    category: "Web Development",
  },
];

// ─── Card with auto-sliding images ───────────────────────────────────
function ProjectCard({
  project,
  index,
  onOpen,
}: {
  project: Project;
  index: number;
  onOpen: (project: Project) => void;
}) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const images = getProjectImages(project.image_url);

  const next = useCallback(() => {
    if (images.length <= 1) return;
    setSlide((s) => (s + 1) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (paused || images.length <= 1) return;
    const id = setInterval(next, 3500);
    return () => clearInterval(id);
  }, [paused, next, images.length]);

  return (
    <motion.div
      onClick={() => onOpen(project)}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="group cursor-pointer"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-dark-border bg-dark-card transition-all duration-300 hover:-translate-y-2 hover:border-sage/40 hover:shadow-xl hover:shadow-sage/5">
        {/* Project Image */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-dark">
          {images.length > 0 ? (
            <>
              {images.map((img, i) => (
                <div
                  key={img}
                  className={`absolute inset-0 transition-all duration-700 ease-in-out ${
                    i === slide
                      ? "scale-100 opacity-100"
                      : "scale-105 opacity-0 pointer-events-none"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${project.title} - ${i + 1}`}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
              ))}

              {/* Slide dots */}
              {images.length > 1 && (
                <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 pointer-events-none">
                  {images.map((_, i) => (
                    <span
                      key={i}
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        i === slide
                          ? "w-5 bg-sage"
                          : "w-1.5 bg-cream/30"
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div
              className={`absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br ${gradients[index % gradients.length]}`}
            >
              <span className="text-[10px] font-bold uppercase tracking-widest text-sage/80">Pratinjau belum tersedia</span>
            </div>
          )}
          {/* Overlay Gradient */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark-card via-transparent to-transparent opacity-80" />
        </div>

        {/* Project Info */}
        <div className="flex flex-1 flex-col p-6">
          <h3 className="mb-2 text-xl font-bold text-cream transition-colors group-hover:text-sage">
            {project.title}
          </h3>

          {project.description && (
            <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-muted">
              {project.description}
            </p>
          )}

          {/* Tags */}
          <div className="mt-auto flex flex-wrap gap-2">
            {project.tags?.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-sage/10 bg-sage/5 px-2.5 py-1 text-xs font-medium text-sage/80"
              >
                {tag}
              </span>
            ))}
            {project.tags && project.tags.length > 3 && (
              <span className="flex items-center rounded-full border border-dark-border bg-dark px-2.5 py-1 text-xs font-medium text-muted">
                +{project.tags.length - 3}
              </span>
            )}
          </div>

          {/* Links Availability Indicators */}
          {(project.live_url || project.github_url) && (
            <div className="mt-4 flex flex-wrap items-center gap-3 pt-3 border-t border-dark-border/40 text-[11px] font-medium text-muted">
              {project.live_url && (
                <span className="flex items-center gap-1 transition-colors group-hover:text-sage/80">
                  <ExternalLink size={12} className="text-sage" />
                  <span>Live Preview</span>
                </span>
              )}
              {project.github_url && (
                <span className="flex items-center gap-1 transition-colors group-hover:text-sage/80">
                  <Github size={12} className="text-muted group-hover:text-sage/60" />
                  <span>Source Code</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function ProjectsSection() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeTab, setActiveTab] = useState<string>("All");
  const [modalSlide, setModalSlide] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const categories = [
    "All",
    "Web Development",
    "Desktop Development",
    "Machine Learning",
    "Mobile Development",
  ];
  
  const filteredProjects = activeTab === "All" 
    ? projectsData 
    : projectsData.filter((p) => p.category === activeTab);

  const modalImages = selectedProject ? getProjectImages(selectedProject.image_url) : [];

  const prevModalImage = useCallback(() => {
    if (modalImages.length <= 1) return;
    setModalSlide((c) => (c - 1 + modalImages.length) % modalImages.length);
  }, [modalImages.length]);

  const nextModalImage = useCallback(() => {
    if (modalImages.length <= 1) return;
    setModalSlide((c) => (c + 1) % modalImages.length);
  }, [modalImages.length]);

  const openProject = useCallback((project: Project) => {
    setSelectedProject(project);
    setModalSlide(0);
    setIsLightboxOpen(false);
  }, []);

  const closeProject = useCallback(() => {
    setSelectedProject(null);
    setIsLightboxOpen(false);
  }, []);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (selectedProject) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [selectedProject]);

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!selectedProject || isLightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeProject();
      if (e.key === "ArrowLeft") prevModalImage();
      if (e.key === "ArrowRight") nextModalImage();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedProject, isLightboxOpen, closeProject, prevModalImage, nextModalImage]);

  // Touch swipe handlers for modal
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 50) {
      if (diff < 0) nextModalImage();
      else prevModalImage();
    }
    touchStartX.current = null;
  };

  return (
    <section id="projects" className="bg-dark relative">
      <div className="mx-auto max-w-7xl px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-4 text-center"
        >
          <span className="mb-3 inline-block text-sm font-medium uppercase tracking-widest text-sage">
            Portfolio
          </span>
          <h2 className="text-3xl font-bold text-cream md:text-4xl">
            My <span className="gradient-text">Projects</span>
          </h2>
        </motion.div>

        {/* "Have any project in mind?" banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-dark-border bg-dark-card p-6 sm:flex-row"
        >
          <div>
            <h3 className="mb-1 text-lg font-semibold text-cream">
              Have any project in mind?
            </h3>
            <p className="text-sm text-muted">
              Let&apos;s work together and build something amazing
            </p>
          </div>
          <a
            href="#contact"
            className="whitespace-nowrap rounded-full bg-sage px-6 py-2.5 text-sm font-semibold text-dark transition-all duration-300 hover:bg-sage-light hover:shadow-lg hover:shadow-sage/20"
          >
            Contact Me
          </a>
        </motion.div>

        {/* Tabs */}
        <div className="mb-12 flex w-full justify-start overflow-x-auto px-6 pb-4 sm:justify-center sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-sage/10 bg-dark-card/60 p-1.5 backdrop-blur-xl shadow-inner">
            {categories.map((category) => {
              const isActive = activeTab === category;
              return (
                <button
                  key={category}
                  onClick={() => setActiveTab(category)}
                  className={`relative whitespace-nowrap rounded-full px-6 py-2.5 text-sm font-medium transition-colors duration-300 sm:text-base ${
                    isActive ? "text-dark" : "text-muted hover:text-cream"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-pill"
                      className="absolute inset-0 rounded-full bg-sage shadow-md shadow-sage/30"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{category}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Project Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredProjects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={index}
                onOpen={openProject}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Project Modal */}
      <AnimatePresence>
        {selectedProject && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeProject}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />

            {/* Modal Content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 z-50 w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 p-4 outline-none"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div className="relative flex max-h-[90vh] flex-col overflow-hidden rounded-3xl border border-sage/20 bg-dark-card shadow-2xl shadow-sage/5">
                {/* Maximize Button */}
                {modalImages.length > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsLightboxOpen(true);
                    }}
                    className="absolute right-16 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-dark/60 text-cream/70 backdrop-blur-md transition-all hover:bg-sage/20 hover:text-sage"
                    aria-label="Lihat layar penuh"
                    title="Lihat layar penuh"
                  >
                    <Maximize2 size={18} />
                  </button>
                )}

                {/* Close Button */}
                <button
                  onClick={closeProject}
                  className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-dark/60 text-cream/70 backdrop-blur-md transition-all hover:bg-sage/20 hover:text-sage"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>

                {/* Modal Scrollable Content */}
                <div className="overflow-y-auto">
                  {/* Image Viewer */}
                  {modalImages.length > 0 ? (
                    <div 
                      className="group/img relative aspect-[16/10] sm:aspect-[21/9] w-full overflow-hidden bg-dark cursor-zoom-in"
                      onClick={() => setIsLightboxOpen(true)}
                    >
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={modalSlide}
                          initial={{ opacity: 0, x: 40 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -40 }}
                          transition={{ duration: 0.3 }}
                          className="relative h-full w-full"
                        >
                          <img
                            src={modalImages[modalSlide]}
                            alt={`${selectedProject.title} ${modalSlide + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-[1.02]"
                          />
                        </motion.div>
                      </AnimatePresence>

                      {/* Gradient overlay */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark-card to-transparent" />

                      {/* Nav arrows */}
                      {modalImages.length > 1 && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              prevModalImage();
                            }}
                            className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-dark/70 text-cream/80 backdrop-blur-sm transition-all hover:bg-dark hover:text-sage"
                            aria-label="Previous photo"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              nextModalImage();
                            }}
                            className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-dark/70 text-cream/80 backdrop-blur-sm transition-all hover:bg-dark hover:text-sage"
                            aria-label="Next photo"
                          >
                            <ChevronRight size={20} />
                          </button>

                          {/* Slide Counter (no caption, as requested) */}
                          <div className="absolute bottom-4 right-4 z-10 flex shrink-0 items-center justify-center rounded-full bg-dark/80 px-3 py-1 ring-1 ring-sage/30 backdrop-blur-sm">
                            <span className="text-xs font-semibold tracking-wider text-sage">
                              {modalSlide + 1} / {modalImages.length}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="relative flex aspect-[21/9] w-full flex-col items-center justify-center bg-gradient-to-br from-dark-card to-dark">
                      <span className="text-xs font-bold uppercase tracking-widest text-sage/80">Pratinjau belum tersedia</span>
                      <div className="absolute inset-0 bg-gradient-to-t from-dark-card to-transparent" />
                    </div>
                  )}

                  <div className="p-8 pt-6">
                    <h2 className="mb-4 text-2xl font-bold text-cream md:text-3xl">
                      {selectedProject.title}
                    </h2>

                    <div className="mb-6 flex flex-wrap gap-2">
                      {selectedProject.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-sage/20 bg-sage/5 px-3 py-1 text-xs font-medium text-sage/90"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mb-8 space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
                        About The Project
                      </h3>
                      <p className="text-sm leading-relaxed text-cream/70 md:text-base">
                        {selectedProject.description ||
                          "No description provided."}
                      </p>
                    </div>

                    {/* Action Links */}
                    <div className="flex flex-wrap gap-4 pt-4 border-t border-dark-border">
                      {selectedProject.live_url && (
                        <a
                          href={selectedProject.live_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-xl bg-sage px-6 py-3 text-sm font-semibold text-dark transition-all hover:bg-sage-light hover:shadow-lg hover:shadow-sage/20"
                        >
                          <ExternalLink size={16} />
                          Live Preview
                        </a>
                      )}
                      {selectedProject.github_url && (
                        <a
                          href={selectedProject.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-xl border border-dark-border bg-dark px-6 py-3 text-sm font-medium text-cream transition-all hover:border-sage/30 hover:text-sage"
                        >
                          <Github size={16} />
                          Source Code
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Fullscreen Image Lightbox */}
      <ImageLightbox
        isOpen={isLightboxOpen}
        images={modalImages.map((src) => ({
          src,
          alt: selectedProject?.title,
        }))}
        currentIndex={modalSlide}
        onClose={() => setIsLightboxOpen(false)}
        onIndexChange={(idx) => setModalSlide(idx)}
      />
    </section>
  );
}
