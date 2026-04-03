import { useState, useRef, useEffect, useCallback } from "react";
import { auth, googleProvider } from "./firebase";
import { signInWithPopup, onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";

// ─── TYPES ───────────────────────────────────────────────────────────────────
type Page = "home" | "search" | "library" | "liked" | "playlist";
type Playlist = { id: string; name: string };
type User = { name: string; email: string; photo: string };

// ─── SONG ────────────────────────────────────────────────────────────────────
const SONG = { title: "Punka", artist: "DJ Punka", src: "/punka.mp3", cover: "/punka.jpg" };

// ─── SEARCH CATEGORIES ───────────────────────────────────────────────────────
const SEARCH_CATEGORIES = [
  { name: "Pop", color: "#E13300" }, { name: "Hip-Hop", color: "#8D67AB" },
  { name: "Electronic", color: "#1E3264" }, { name: "Dance", color: "#E8115B" },
  { name: "Rock", color: "#BA5D07" }, { name: "Indie", color: "#477D95" },
  { name: "R&B", color: "#DC148C" }, { name: "Podcasts", color: "#2D46B9" },
  { name: "Jazz", color: "#608108" }, { name: "Metal", color: "#503750" },
  { name: "Soul", color: "#D84000" }, { name: "Klasyczna", color: "#0D73EC" },
];

// ─── ICONS ───────────────────────────────────────────────────────────────────
const HomeIcon = ({ active }: { active?: boolean }) => (
  <svg className="w-6 h-6" fill={active ? "white" : "currentColor"} viewBox="0 0 24 24">
    <path d="M12 3L2 12h3v9h6v-6h2v6h6v-9h3L12 3z" />
  </svg>
);
const SearchIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
  </svg>
);
const LibraryIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
    <path d="M3 18v-2h2V4h14v12h2v2H3zm4-2h10V6H7v10zm2-2v-6l5 3-5 3z" />
  </svg>
);
const HeartIcon = ({ filled }: { filled?: boolean }) => (
  <svg className="w-5 h-5" fill={filled ? "#1db954" : "none"} stroke={filled ? "#1db954" : "currentColor"} strokeWidth={2} viewBox="0 0 24 24">
    <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
  </svg>
);
const ShuffleIcon = ({ active }: { active?: boolean }) => (
  <svg className="w-4 h-4" fill={active ? "#1db954" : "currentColor"} viewBox="0 0 24 24">
    <path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z" />
  </svg>
);
const RepeatIcon = ({ active, once }: { active?: boolean; once?: boolean }) => (
  <svg className="w-4 h-4" fill={active ? "#1db954" : "currentColor"} viewBox="0 0 24 24">
    {once
      ? <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2v-4h-1l-2 1v1h1.5v2H13z" />
      : <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
    }
  </svg>
);
const PrevIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
  </svg>
);
const NextIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
  </svg>
);
const PlayIcon = ({ size = 6 }: { size?: number }) => (
  <svg className={`w-${size} h-${size}`} fill="currentColor" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);
const PauseIcon = ({ size = 6 }: { size?: number }) => (
  <svg className={`w-${size} h-${size}`} fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
  </svg>
);
const VolumeIcon = ({ level }: { level: number }) => (
  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
    {level === 0
      ? <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
      : level < 0.5
      ? <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
      : <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
    }
  </svg>
);
const PlusIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
  </svg>
);
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);
const ChevronLeft = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" /></svg>
);
const ChevronRight = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
);
const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" viewBox="0 0 24 24">
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);
const SpotifyLogo = ({ size = 8 }: { size?: number }) => (
  <svg className={`w-${size} h-${size} fill-[#1db954]`} viewBox="0 0 24 24">
    <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 01-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 01-.277-1.215c3.809-.87 7.077-.496 9.712 1.115a.623.623 0 01.207.857zm1.223-2.722a.78.78 0 01-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 01-.973-.519.781.781 0 01.519-.972c3.632-1.102 8.147-.568 11.234 1.328a.78.78 0 01.257 1.072zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71a.937.937 0 11-.543-1.794c3.527-1.07 9.393-.862 13.097 1.329a.937.937 0 01-.937 1.622z" />
  </svg>
);
const MusicNoteIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
  </svg>
);
const InstallIcon = () => (
  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
    <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" />
  </svg>
);

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const u = result.user;
      onLogin({
        name: u.displayName || "Użytkownik",
        email: u.email || "",
        photo: u.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.displayName || "U")}&background=1db954&color=fff&size=128`,
      });
    } catch (err: unknown) {
      console.error(err);
      setError("Nie udało się zalogować. Spróbuj ponownie.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-[450px] flex flex-col items-center gap-8">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-2">
          <SpotifyLogo size={10} />
          <span className="text-white font-bold text-3xl tracking-tight">Spotify</span>
        </div>

        <h1 className="text-white font-extrabold text-4xl text-center leading-tight">
          Miliony piosenek.<br />Za darmo na Spotify.
        </h1>

        {/* Divider */}
        <div className="w-full flex flex-col gap-3">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 border border-[#878787] rounded-full py-3 px-6 text-white font-semibold hover:border-white hover:scale-[1.02] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed bg-transparent text-sm"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            {loading ? "Logowanie..." : "Kontynuuj przez Google"}
          </button>
        </div>

        {error && (
          <p className="text-red-400 text-sm text-center">{error}</p>
        )}

        <div className="w-full border-t border-[#292929] pt-6 text-center">
          <p className="text-[#a7a7a7] text-sm">
            Nie masz konta?{" "}
            <button
              onClick={handleGoogleLogin}
              className="text-white underline hover:text-[#1db954] transition font-semibold"
            >
              Zarejestruj się w Spotify
            </button>
          </p>
        </div>

        <p className="text-[#a7a7a7] text-xs text-center max-w-xs leading-5">
          Kontynuując, akceptujesz{" "}
          <span className="underline cursor-pointer hover:text-white">Warunki korzystania z serwisu</span>{" "}
          Spotify. Aby dowiedzieć się, jak Spotify przetwarza Twoje dane osobowe, zapoznaj się z{" "}
          <span className="underline cursor-pointer hover:text-white">Polityką prywatności</span>.
        </p>
      </div>
    </div>
  );
}

// ─── NEW PLAYLIST MODAL ───────────────────────────────────────────────────────
function NewPlaylistModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState("Moja playlista #1");

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-60 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#282828] rounded-lg p-6 w-full max-w-sm shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-white font-bold text-xl mb-5">Nadaj nazwę swojej playliście</h2>
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && name.trim()) onCreate(name.trim()); if (e.key === "Escape") onClose(); }}
          className="w-full bg-[#3e3e3e] text-white text-sm rounded px-3 py-3 outline-none border border-transparent focus:border-white placeholder-[#727272] mb-5"
          maxLength={100}
        />
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="text-white font-bold text-sm px-6 py-2 rounded-full hover:scale-105 transition"
          >
            Anuluj
          </button>
          <button
            onClick={() => { if (name.trim()) onCreate(name.trim()); }}
            disabled={!name.trim()}
            className="bg-white text-black font-bold text-sm px-6 py-2 rounded-full hover:scale-105 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Utwórz
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── INSTALL MODAL ────────────────────────────────────────────────────────────
function InstallModal({ onClose, showNotif }: { onClose: () => void; showNotif: (msg: string) => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-70 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-[#121212] border border-[#282828] rounded-2xl p-8 max-w-sm w-full flex flex-col items-center gap-5 shadow-2xl" onClick={e => e.stopPropagation()}>
        <SpotifyLogo size={12} />
        <h2 className="text-white font-bold text-2xl text-center">Pobierz aplikację Spotify</h2>
        <p className="text-[#b3b3b3] text-sm text-center leading-6">
          Tylko Punka jest dostępna — w następnym kroku dodamy nowe nuty.
        </p>
        <div className="flex flex-col gap-3 w-full mt-2">
          <button onClick={() => { showNotif("Pobieranie dla Windows"); onClose(); }}
            className="w-full bg-white text-black font-bold py-3 rounded-full hover:bg-[#f0f0f0] transition text-sm">
            Pobierz dla Windows
          </button>
          <button onClick={() => { showNotif("Pobieranie dla Mac"); onClose(); }}
            className="w-full border border-[#727272] text-white font-semibold py-3 rounded-full hover:border-white transition text-sm">
            Pobierz dla Mac
          </button>
          <button onClick={() => { showNotif("Pobieranie dla Android"); onClose(); }}
            className="w-full border border-[#727272] text-white font-semibold py-3 rounded-full hover:border-white transition text-sm">
            Pobierz dla Android
          </button>
          <button onClick={() => { showNotif("Pobieranie dla iPhone i iPad"); onClose(); }}
            className="w-full border border-[#727272] text-white font-semibold py-3 rounded-full hover:border-white transition text-sm">
            Pobierz dla iPhone i iPad
          </button>
        </div>
        <button onClick={onClose} className="text-[#b3b3b3] text-sm hover:text-white transition mt-1">Nie teraz</button>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [page, setPage] = useState<Page>("home");
  const [activePl, setActivePl] = useState<Playlist | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isLiked, setIsLiked] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<0 | 1 | 2>(0);
  const [glowSize, setGlowSize] = useState(30);
  const [searchQuery, setSearchQuery] = useState("");
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showNewPlaylist, setShowNewPlaylist] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [notification, setNotification] = useState("");

  const audioRef = useRef<HTMLAudioElement>(null);
  const animRef = useRef<number>(0);
  const glowDir = useRef(1);
  const glowVal = useRef(30);

  // Firebase auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        setUser({
          name: firebaseUser.displayName || "Użytkownik",
          email: firebaseUser.email || "",
          photo: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(firebaseUser.displayName || "U")}&background=1db954&color=fff&size=128`,
        });
      } else {
        setUser(null);
      }
      setAuthChecked(true);
    });
    return unsub;
  }, []);

  // Glow pulsing animation
  useEffect(() => {
    if (isPlaying) {
      const animate = () => {
        glowVal.current += glowDir.current * 0.8;
        if (glowVal.current > 70) glowDir.current = -1;
        if (glowVal.current < 15) glowDir.current = 1;
        setGlowSize(glowVal.current);
        animRef.current = requestAnimationFrame(animate);
      };
      animRef.current = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(animRef.current);
      glowVal.current = 30;
      setGlowSize(30);
    }
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying]);

  // Audio events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    const updateProgress = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
        setCurrentTime(audio.currentTime);
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      if (repeatMode === 2 || repeatMode === 1) {
        audio.currentTime = 0;
        audio.play();
      } else {
        setIsPlaying(false);
      }
    };
    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("loadedmetadata", updateProgress);
    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("loadedmetadata", updateProgress);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [volume, repeatMode]);

  const showNotif = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 2500);
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) { audio.pause(); } else { audio.play(); }
    setIsPlaying(p => !p);
  }, [isPlaying]);

  const formatTime = (s: number) => {
    if (!s || isNaN(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const rect = e.currentTarget.getBoundingClientRect();
    audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) audioRef.current.volume = val;
  };

  const toggleRepeat = () => {
    setRepeatMode(m => {
      const next = ((m + 1) % 3) as 0 | 1 | 2;
      const msgs = ["Powtarzanie wyłączone", "Powtarzaj wszystkie", "Powtarzaj jeden utwór"];
      showNotif(msgs[next]);
      return next;
    });
  };

  const toggleShuffle = () => {
    setIsShuffle(s => {
      showNotif(s ? "Losowanie wyłączone" : "Losowanie włączone");
      return !s;
    });
  };

  const toggleLike = () => {
    setIsLiked(l => {
      showNotif(l ? "Usunięto z polubionych" : "Dodano do polubionych");
      return !l;
    });
  };

  const createPlaylist = (name: string) => {
    const pl: Playlist = { id: Date.now().toString(), name };
    setPlaylists(p => [...p, pl]);
    setShowNewPlaylist(false);
    showNotif(`Utworzono „${name}"`);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setShowUserMenu(false);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <SpotifyLogo size={12} />
          <div className="w-6 h-6 border-2 border-[#1db954] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage onLogin={setUser} />;

  const glowColor = `rgba(29,185,84,${(glowSize / 70) * 0.7})`;
  const glowSpread = `${glowSize}px`;
  const greeting = new Date().getHours() < 12 ? "Dzień dobry" : new Date().getHours() < 18 ? "Dzień dobry" : "Dobry wieczór";

  return (
    <div className="flex h-screen bg-[#121212] text-white overflow-hidden select-none font-sans">
      <audio ref={audioRef} src={SONG.src} preload="auto" />

      {/* NOTIFICATION */}
      {notification && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-50 bg-[#1db954] text-black font-semibold px-5 py-2.5 rounded-full shadow-xl text-sm notif-anim whitespace-nowrap">
          {notification}
        </div>
      )}

      {/* NEW PLAYLIST MODAL */}
      {showNewPlaylist && (
        <NewPlaylistModal
          onClose={() => setShowNewPlaylist(false)}
          onCreate={createPlaylist}
        />
      )}

      {/* INSTALL MODAL */}
      {showInstallModal && (
        <InstallModal onClose={() => setShowInstallModal(false)} showNotif={showNotif} />
      )}

      {/* USER MENU */}
      {showUserMenu && (
        <div
          className="fixed top-14 right-4 z-50 bg-[#282828] rounded-lg shadow-2xl py-1 min-w-[200px]"
          onMouseLeave={() => setShowUserMenu(false)}
        >
          <div className="px-4 py-3 border-b border-[#3e3e3e]">
            <p className="text-white font-semibold text-sm">{user.name}</p>
            <p className="text-[#b3b3b3] text-xs">{user.email}</p>
          </div>
          {["Konto", "Profil", "Ustawienia"].map(item => (
            <button key={item} onClick={() => { showNotif(`${item} — wkrótce dostępne`); setShowUserMenu(false); }}
              className="w-full text-left px-4 py-2.5 text-sm text-[#b3b3b3] hover:text-white hover:bg-[#3e3e3e] transition">
              {item}
            </button>
          ))}
          <div className="border-t border-[#3e3e3e] mt-1">
            <button onClick={handleLogout}
              className="w-full text-left px-4 py-2.5 text-sm text-[#b3b3b3] hover:text-white hover:bg-[#3e3e3e] transition">
              Wyloguj się
            </button>
          </div>
        </div>
      )}

      {/* ── LEFT SIDEBAR ─────────────────────────────────────────────────── */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2 p-2 overflow-hidden">
        {/* Logo */}
        <div className="px-4 pt-5 pb-3 flex items-center gap-2 bg-[#000] rounded-lg">
          <SpotifyLogo />
          <span className="text-white font-bold text-2xl tracking-tight">Spotify</span>
        </div>

        {/* Nav */}
        <div className="bg-[#121212] rounded-lg px-3 py-2 flex flex-col gap-1">
          <button onClick={() => setPage("home")}
            className={`flex items-center gap-4 px-2 py-2.5 rounded-md transition-colors ${page === "home" ? "text-white" : "text-[#b3b3b3] hover:text-white"}`}>
            <HomeIcon active={page === "home"} />
            <span className="font-semibold text-sm">Strona główna</span>
          </button>
          <button onClick={() => setPage("search")}
            className={`flex items-center gap-4 px-2 py-2.5 rounded-md transition-colors ${page === "search" ? "text-white" : "text-[#b3b3b3] hover:text-white"}`}>
            <SearchIcon />
            <span className="font-semibold text-sm">Szukaj</span>
          </button>
        </div>

        {/* Library */}
        <div className="bg-[#121212] rounded-lg px-3 py-3 flex flex-col gap-2 flex-1 overflow-hidden">
          <div className="flex items-center justify-between px-2 mb-1">
            <button onClick={() => setPage("library")}
              className={`flex items-center gap-3 transition-colors ${page === "library" ? "text-white" : "text-[#b3b3b3] hover:text-white"}`}>
              <LibraryIcon />
              <span className="font-semibold text-sm">Twoja biblioteka</span>
            </button>
            <button onClick={() => setShowNewPlaylist(true)}
              className="text-[#b3b3b3] hover:text-white transition p-1 rounded-full hover:bg-[#2a2a2a]"
              title="Utwórz playlistę">
              <PlusIcon />
            </button>
          </div>

          {/* Liked songs */}
          <button onClick={() => setPage("liked")}
            className={`flex items-center gap-3 px-2 py-2 rounded-md hover:bg-[#2a2a2a] transition-colors ${page === "liked" ? "bg-[#2a2a2a]" : ""}`}>
            <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-700 to-blue-400 flex items-center justify-center flex-shrink-0">
              <HeartIcon filled />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">Polubione utwory</p>
              <p className="text-xs text-[#b3b3b3]">{isLiked ? "1 utwór" : "0 utworów"}</p>
            </div>
          </button>

          {/* Song in library */}
          <button onClick={() => { setPage("home"); togglePlay(); }}
            className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-[#2a2a2a] transition-colors group">
            <div className="w-10 h-10 rounded overflow-hidden flex-shrink-0 relative">
              <img src={SONG.cover} alt={SONG.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition flex items-center justify-center">
                <span className="opacity-0 group-hover:opacity-100 transition">
                  {isPlaying ? <PauseIcon size={4} /> : <PlayIcon size={4} />}
                </span>
              </div>
            </div>
            <div className="overflow-hidden">
              <p className={`text-sm font-semibold truncate ${isPlaying ? "text-[#1db954]" : "text-white"}`}>{SONG.title}</p>
              <p className="text-xs text-[#b3b3b3] truncate">{SONG.artist}</p>
            </div>
          </button>

          {/* User playlists */}
          <div className="overflow-y-auto flex-1 flex flex-col gap-1 pr-1">
            {playlists.map(pl => (
              <button key={pl.id} onClick={() => { setActivePl(pl); setPage("playlist"); }}
                className={`flex items-center gap-3 px-2 py-2 rounded-md hover:bg-[#2a2a2a] transition-colors ${page === "playlist" && activePl?.id === pl.id ? "bg-[#2a2a2a]" : ""}`}>
                <div className="w-10 h-10 rounded bg-[#282828] flex items-center justify-center flex-shrink-0">
                  <MusicNoteIcon />
                </div>
                <div className="overflow-hidden text-left">
                  <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                  <p className="text-xs text-[#b3b3b3]">Playlista</p>
                </div>
              </button>
            ))}
          </div>

          {/* Create playlist hint */}
          {playlists.length === 0 && (
            <div className="px-2 py-3 rounded-lg bg-[#242424] mt-1">
              <p className="text-white font-bold text-sm mb-1">Utwórz swoją pierwszą playlistę</p>
              <p className="text-[#b3b3b3] text-xs mb-3">To jest łatwe, pomożemy Ci.</p>
              <button onClick={() => setShowNewPlaylist(true)}
                className="bg-white text-black font-bold text-xs px-4 py-2 rounded-full hover:scale-105 transition">
                Utwórz playlistę
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-3 z-10 flex-shrink-0">
          <div className="flex gap-2">
            <button onClick={() => showNotif("Cofnij")}
              className="w-8 h-8 bg-black bg-opacity-60 rounded-full flex items-center justify-center text-white hover:bg-opacity-80 transition">
              <ChevronLeft />
            </button>
            <button onClick={() => showNotif("Dalej")}
              className="w-8 h-8 bg-black bg-opacity-60 rounded-full flex items-center justify-center text-white hover:bg-opacity-80 transition">
              <ChevronRight />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setShowInstallModal(true)}
              className="flex items-center gap-2 bg-black text-white text-xs font-semibold px-4 py-2 rounded-full hover:scale-105 hover:bg-[#282828] transition border border-[#727272]">
              <InstallIcon />
              Zainstaluj aplikację
            </button>
            <div className="relative">
              <button onClick={() => setShowUserMenu(m => !m)}
                className="flex items-center gap-2 bg-black rounded-full pl-1 pr-3 py-1 hover:bg-[#282828] transition">
                <img src={user.photo} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                <span className="text-sm font-semibold text-white">{user.name.split(" ")[0]}</span>
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z" /></svg>
              </button>
            </div>
          </div>
        </div>

        {/* PAGE CONTENT */}
        <div className="flex-1 overflow-y-auto relative">

          {/* ── HOME PAGE ── */}
          {page === "home" && (
            <div className="min-h-full bg-gradient-to-b from-[#1a3a1a] via-[#121212] to-[#121212] pb-8">
              <div className="px-6 pt-2 pb-6">
                <h1 className="text-3xl font-bold text-white mb-6">{greeting}, {user.name.split(" ")[0]}!</h1>

                {/* Main song card */}
                <div className="bg-[#282828] hover:bg-[#3e3e3e] transition rounded-md flex items-center gap-4 pr-4 overflow-hidden cursor-pointer mb-8 group"
                  onClick={togglePlay}>
                  <img src={SONG.cover} alt={SONG.title} className="w-20 h-20 object-cover flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-bold text-white text-lg">{SONG.title}</p>
                    <p className="text-[#b3b3b3] text-sm">{SONG.artist}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-full bg-[#1db954] flex items-center justify-center shadow-lg transition-all duration-200 ${isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"} hover:scale-110`}>
                    {isPlaying ? <PauseIcon size={5} /> : <PlayIcon size={5} />}
                  </div>
                </div>

                {/* Glow cover */}
                <div className="flex justify-center mt-4 mb-8">
                  <div className="relative flex items-center justify-center">
                    <div
                      className="absolute rounded-full"
                      style={{
                        width: `${200 + glowSize * 2}px`,
                        height: `${200 + glowSize * 2}px`,
                        background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
                        transition: "all 0.1s",
                        pointerEvents: "none",
                      }}
                    />
                    <img
                      src={SONG.cover}
                      alt={SONG.title}
                      onClick={togglePlay}
                      className="w-48 h-48 rounded-lg object-cover shadow-2xl cursor-pointer relative z-10"
                      style={{
                        boxShadow: isPlaying
                          ? `0 0 ${glowSpread} ${glowColor}, 0 0 ${glowSize * 2}px ${glowColor}`
                          : "0 8px 32px rgba(0,0,0,0.5)",
                        transition: "box-shadow 0.15s",
                      }}
                    />
                    {!isPlaying && (
                      <div className="absolute z-20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer inset-0 rounded-lg" onClick={togglePlay}>
                        <div className="w-16 h-16 bg-[#1db954] rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform">
                          <PlayIcon size={7} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-white font-bold text-xl">{SONG.title}</p>
                  <p className="text-[#b3b3b3] text-sm mt-1">{SONG.artist}</p>
                </div>
              </div>
            </div>
          )}

          {/* ── SEARCH PAGE ── */}
          {page === "search" && (
            <div className="min-h-full bg-[#121212] px-6 pt-2 pb-6">
              <div className="sticky top-0 bg-[#121212] pt-2 pb-4 z-10">
                <div className="relative max-w-sm">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-black" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                  </svg>
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Co chcesz posłuchać?"
                    className="w-full bg-white text-black placeholder-[#727272] rounded-full pl-10 pr-10 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-white"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-black">
                      <CloseIcon />
                    </button>
                  )}
                </div>
              </div>

              {searchQuery ? (
                <div>
                  <h2 className="text-xl font-bold text-white mb-4">Wyniki dla „{searchQuery}"</h2>
                  {SONG.title.toLowerCase().includes(searchQuery.toLowerCase()) || SONG.artist.toLowerCase().includes(searchQuery.toLowerCase()) ? (
                    <div onClick={togglePlay}
                      className="bg-[#282828] hover:bg-[#3e3e3e] transition rounded-lg flex items-center gap-4 p-3 cursor-pointer group mb-2">
                      <img src={SONG.cover} alt={SONG.title} className="w-16 h-16 object-cover rounded" />
                      <div className="flex-1">
                        <p className={`font-semibold ${isPlaying ? "text-[#1db954]" : "text-white"}`}>{SONG.title}</p>
                        <p className="text-[#b3b3b3] text-sm">{SONG.artist}</p>
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition">
                        {isPlaying ? <PauseIcon size={5} /> : <PlayIcon size={5} />}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[#b3b3b3] text-sm">Brak wyników dla „{searchQuery}"</p>
                  )}
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-bold text-white mb-4">Przeglądaj wszystkie kategorie</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {SEARCH_CATEGORIES.map(cat => (
                      <button key={cat.name} onClick={() => showNotif(`Kategoria: ${cat.name} — wkrótce!`)}
                        className="rounded-lg overflow-hidden aspect-[3/2] relative flex items-end p-3 hover:scale-[1.02] transition-transform"
                        style={{ backgroundColor: cat.color }}>
                        <span className="font-bold text-white text-base z-10">{cat.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── LIBRARY PAGE ── */}
          {page === "library" && (
            <div className="min-h-full bg-[#121212] px-6 pt-4 pb-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3 text-white">
                  <LibraryIcon />
                  <span className="text-xl font-bold">Twoja biblioteka</span>
                </div>
                <button onClick={() => setShowNewPlaylist(true)}
                  className="w-8 h-8 flex items-center justify-center text-[#b3b3b3] hover:text-white transition rounded-full hover:bg-[#282828]">
                  <PlusIcon />
                </button>
              </div>

              <div className="flex flex-col gap-1">
                {/* Liked */}
                <button onClick={() => setPage("liked")}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-[#282828] transition-colors cursor-pointer w-full text-left">
                  <div className="w-14 h-14 rounded bg-gradient-to-br from-purple-700 to-blue-400 flex items-center justify-center flex-shrink-0">
                    <HeartIcon filled />
                  </div>
                  <div>
                    <p className="text-white font-semibold">Polubione utwory</p>
                    <p className="text-[#b3b3b3] text-sm">Playlista · {isLiked ? "1 utwór" : "0 utworów"}</p>
                  </div>
                </button>

                {/* Song */}
                <button onClick={togglePlay}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-[#282828] transition-colors cursor-pointer w-full text-left">
                  <img src={SONG.cover} alt={SONG.title} className="w-14 h-14 rounded object-cover flex-shrink-0" />
                  <div>
                    <p className={`font-semibold ${isPlaying ? "text-[#1db954]" : "text-white"}`}>{SONG.title}</p>
                    <p className="text-[#b3b3b3] text-sm">Utwór · {SONG.artist}</p>
                  </div>
                </button>

                {/* User playlists */}
                {playlists.map(pl => (
                  <button key={pl.id} onClick={() => { setActivePl(pl); setPage("playlist"); }}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-[#282828] transition-colors cursor-pointer w-full text-left">
                    <div className="w-14 h-14 rounded bg-[#282828] border border-[#3e3e3e] flex items-center justify-center flex-shrink-0">
                      <MusicNoteIcon />
                    </div>
                    <div>
                      <p className="text-white font-semibold">{pl.name}</p>
                      <p className="text-[#b3b3b3] text-sm">Playlista · {user.name}</p>
                    </div>
                  </button>
                ))}

                {/* Create hint */}
                {playlists.length === 0 && (
                  <div className="mt-4 bg-[#242424] rounded-lg p-5">
                    <p className="text-white font-bold mb-1">Utwórz swoją pierwszą playlistę</p>
                    <p className="text-[#b3b3b3] text-sm mb-4">To jest łatwe, pomożemy Ci.</p>
                    <button onClick={() => setShowNewPlaylist(true)}
                      className="bg-white text-black font-bold text-sm px-5 py-2 rounded-full hover:scale-105 transition">
                      Utwórz playlistę
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── LIKED SONGS PAGE ── */}
          {page === "liked" && (
            <div className="min-h-full bg-gradient-to-b from-[#4a0082] via-[#1a0040] to-[#121212] pb-6">
              <div className="px-6 pt-6 pb-8 flex items-end gap-6">
                <div className="w-52 h-52 rounded bg-gradient-to-br from-purple-700 to-blue-400 flex items-center justify-center shadow-2xl flex-shrink-0">
                  <svg className="w-24 h-24 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[#b3b3b3] text-xs font-semibold uppercase mb-2">Playlista</p>
                  <h1 className="text-5xl font-black text-white mb-4">Polubione utwory</h1>
                  <p className="text-[#b3b3b3] text-sm">{user.name} · {isLiked ? "1 utwór" : "0 utworów"}</p>
                </div>
              </div>
              <div className="px-6">
                {isLiked && (
                  <button onClick={togglePlay} className="w-14 h-14 bg-[#1db954] rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-xl mb-6">
                    {isPlaying ? <PauseIcon size={6} /> : <PlayIcon size={6} />}
                  </button>
                )}
                {isLiked ? (
                  <div className="flex items-center gap-4 p-3 rounded-lg hover:bg-[#282828] transition cursor-pointer group" onClick={togglePlay}>
                    <span className="text-[#b3b3b3] text-sm w-4 text-center">1</span>
                    <img src={SONG.cover} alt={SONG.title} className="w-10 h-10 rounded object-cover" />
                    <div className="flex-1">
                      <p className={`font-semibold text-sm ${isPlaying ? "text-[#1db954]" : "text-white"}`}>{SONG.title}</p>
                      <p className="text-[#b3b3b3] text-xs">{SONG.artist}</p>
                    </div>
                    <button onClick={e => { e.stopPropagation(); toggleLike(); }} className="opacity-0 group-hover:opacity-100 transition">
                      <HeartIcon filled />
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <p className="text-white font-bold text-xl mb-2">Polubione przez Ciebie piosenki pojawią się tutaj</p>
                    <p className="text-[#b3b3b3] text-sm">Zapisuj piosenki, klikając ikonę serca.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── PLAYLIST PAGE ── */}
          {page === "playlist" && activePl && (
            <div className="min-h-full bg-gradient-to-b from-[#3e1f6b] via-[#121212] to-[#121212] pb-6">
              <div className="px-6 pt-6 pb-8 flex items-end gap-6">
                <div className="w-52 h-52 rounded bg-[#282828] flex items-center justify-center shadow-2xl flex-shrink-0">
                  <MusicNoteIcon />
                </div>
                <div>
                  <p className="text-[#b3b3b3] text-xs font-semibold uppercase mb-2">Playlista</p>
                  <h1 className="text-5xl font-black text-white mb-4 break-words max-w-md">{activePl.name}</h1>
                  <p className="text-[#b3b3b3] text-sm">{user.name} · 0 utworów</p>
                </div>
              </div>
              <div className="px-6">
                <div className="text-center py-16">
                  <p className="text-white font-bold text-lg mb-2">Znajdź coś, co chcesz odtworzyć</p>
                  <p className="text-[#b3b3b3] text-sm mb-6">Przeglądaj naszą bibliotekę i dodawaj piosenki.</p>
                  <button onClick={() => setPage("search")}
                    className="bg-white text-black font-bold px-6 py-3 rounded-full hover:scale-105 transition text-sm">
                    Znajdź piosenki
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── BOTTOM PLAYER BAR ────────────────────────────────────────────── */}
        <div className="h-[90px] bg-[#181818] border-t border-[#282828] flex items-center px-4 gap-4 flex-shrink-0">
          {/* Song info */}
          <div className="flex items-center gap-3 w-[280px] flex-shrink-0">
            <div className="relative w-14 h-14 flex-shrink-0 cursor-pointer" onClick={() => setPage("home")}>
              <div
                className="absolute inset-0 rounded"
                style={{
                  boxShadow: isPlaying ? `0 0 ${glowSpread} ${glowColor}, 0 0 ${glowSize * 2}px ${glowColor}` : "none",
                  transition: "box-shadow 0.1s",
                  borderRadius: "4px",
                }}
              />
              <img src={SONG.cover} alt={SONG.title} className="w-14 h-14 rounded object-cover relative z-10" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate cursor-pointer hover:underline" onClick={() => setPage("home")}>{SONG.title}</p>
              <p className="text-xs text-[#b3b3b3] truncate hover:text-white cursor-pointer">{SONG.artist}</p>
            </div>
            <button onClick={toggleLike} className={`ml-1 transition-colors flex-shrink-0 ${isLiked ? "text-[#1db954]" : "text-[#b3b3b3] hover:text-white"}`}>
              <HeartIcon filled={isLiked} />
            </button>
          </div>

          {/* Center controls */}
          <div className="flex-1 flex flex-col items-center gap-1.5 max-w-[500px] mx-auto">
            <div className="flex items-center gap-5">
              <button onClick={toggleShuffle} className={`transition-colors ${isShuffle ? "text-[#1db954]" : "text-[#b3b3b3] hover:text-white"}`} title="Losowanie">
                <ShuffleIcon active={isShuffle} />
                {isShuffle && <div className="w-1 h-1 bg-[#1db954] rounded-full mx-auto mt-0.5" />}
              </button>
              <button onClick={() => { if (audioRef.current) { audioRef.current.currentTime = 0; } }} className="text-[#b3b3b3] hover:text-white transition" title="Poprzedni">
                <PrevIcon />
              </button>
              <button onClick={togglePlay}
                className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-transform text-black">
                {isPlaying ? <PauseIcon size={4} /> : <PlayIcon size={4} />}
              </button>
              <button onClick={() => { if (audioRef.current) { audioRef.current.currentTime = 0; } showNotif("Następny utwór"); }} className="text-[#b3b3b3] hover:text-white transition" title="Następny">
                <NextIcon />
              </button>
              <button onClick={toggleRepeat} className={`transition-colors relative ${repeatMode > 0 ? "text-[#1db954]" : "text-[#b3b3b3] hover:text-white"}`} title="Powtarzanie">
                <RepeatIcon active={repeatMode > 0} once={repeatMode === 2} />
                {repeatMode > 0 && <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1db954]" />}
              </button>
            </div>
            <div className="flex items-center gap-2 w-full">
              <span className="text-xs text-[#b3b3b3] w-10 text-right tabular-nums">{formatTime(currentTime)}</span>
              <div className="flex-1 h-1 bg-[#535353] rounded-full cursor-pointer group relative" onClick={handleProgressClick}>
                <div className="h-full bg-[#b3b3b3] group-hover:bg-[#1db954] rounded-full transition-colors relative" style={{ width: `${progress}%` }}>
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow" />
                </div>
              </div>
              <span className="text-xs text-[#b3b3b3] w-10 tabular-nums">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-2 w-[180px] flex-shrink-0 justify-end">
            <button onClick={() => { const v = volume === 0 ? 0.8 : 0; setVolume(v); if (audioRef.current) audioRef.current.volume = v; }}
              className="text-[#b3b3b3] hover:text-white transition">
              <VolumeIcon level={volume} />
            </button>
            <div className="relative flex-1 group">
              <input type="range" min="0" max="1" step="0.01" value={volume} onChange={handleVolumeChange}
                className="w-full h-1 rounded-full cursor-pointer" />
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes notifAnim {
          0% { opacity: 0; transform: translateX(-50%) translateY(8px); }
          15% { opacity: 1; transform: translateX(-50%) translateY(0); }
          75% { opacity: 1; transform: translateX(-50%) translateY(0); }
          100% { opacity: 0; transform: translateX(-50%) translateY(-8px); }
        }
        .notif-anim { animation: notifAnim 2.5s ease forwards; }

        input[type='range'] {
          -webkit-appearance: none;
          appearance: none;
          background: #535353;
          border-radius: 9999px;
          outline: none;
          height: 4px;
        }
        input[type='range']::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 12px;
          height: 12px;
          background: white;
          border-radius: 50%;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.15s;
        }
        input[type='range']:hover::-webkit-slider-thumb { opacity: 1; }
        input[type='range']:hover { background: #1db954; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #535353; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #b3b3b3; }
      `}</style>
    </div>
  );
}
