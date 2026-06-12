import { useEffect, useMemo, useRef, useState } from 'react';

const photoModules = import.meta.glob('/public/fotos/*.{png,jpg,jpeg,webp,gif,avif}', { eager: true });
const musicModules = import.meta.glob('/public/musicas/*.{mp3,m4a,wav,aac}', { eager: true });

const fallbackSongs = [
  { name: 'Romance suave', melody: [329.63, 392, 440, 493.88, 392] },
  { name: 'Luz do amor', melody: [261.63, 329.63, 392, 523.25, 493.88] },
];

export default function App() {
  const [playing, setPlaying] = useState(true);
  const [songIndex, setSongIndex] = useState(0);
  const photoList = useMemo(
    () =>
      Object.entries(photoModules).map(([path, value]) => ({
        src: value.default || value,
        name: path.replace('/public/fotos/', '').replace(/\/+/g, '/'),
      })),
    []
  );
  const musicList = useMemo(
    () =>
      Object.entries(musicModules).map(([path, value]) => ({
        src: value.default || value,
        name: path.replace('/public/musicas/', '').replace(/\/+/g, '/'),
      })),
    []
  );

  const songs = musicList.length > 0
    ? musicList.map((item) => ({ name: item.name, src: item.src }))
    : fallbackSongs;
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const oscRef = useRef(null);
  const gainRef = useRef(null);
  const intervalRef = useRef(null);
  const stepRef = useRef(0);

  useEffect(() => {
    if (musicList.length > 0) {
      if (audioRef.current) {
        audioRef.current.volume = 0.25;
        if (playing) {
          audioRef.current.play().catch(() => {});
        } else {
          audioRef.current.pause();
        }
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }

    if (!gainRef.current) {
      gainRef.current = audioCtxRef.current.createGain();
      gainRef.current.gain.value = 0.02;
      gainRef.current.connect(audioCtxRef.current.destination);
    }

    return () => {
      clearInterval(intervalRef.current);
      if (oscRef.current) {
        try {
          oscRef.current.stop();
        } catch {}
        oscRef.current.disconnect();
        oscRef.current = null;
      }
      if (gainRef.current) {
        gainRef.current.disconnect();
        gainRef.current = null;
      }
    };
  }, [musicList.length, playing]);

  useEffect(() => {
    if (musicList.length > 0) {
      if (!audioRef.current) return;
      if (playing) {
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
      return;
    }

    clearInterval(intervalRef.current);
    if (!playing) {
      if (oscRef.current) {
        oscRef.current.stop();
        oscRef.current.disconnect();
        oscRef.current = null;
      }
      return;
    }

    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state === 'closed') return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(songs[songIndex].melody[0], ctx.currentTime);
    gain.gain.value = 0.02;
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(gainRef.current);
    osc.start();
    oscRef.current = osc;

    stepRef.current = 0;
    intervalRef.current = setInterval(() => {
      const current = songs[songIndex].melody[stepRef.current % songs[songIndex].melody.length];
      if (oscRef.current) {
        oscRef.current.frequency.setTargetAtTime(current, ctx.currentTime, 0.05);
      }
      stepRef.current += 1;
    }, 450);

    return () => clearInterval(intervalRef.current);
  }, [musicList.length, playing, songIndex]);

  const currentSong = useMemo(() => songs[songIndex] || songs[0], [songIndex, songs]);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(null);
  const selectedPhoto = selectedPhotoIndex !== null ? photoList[selectedPhotoIndex] : null;

  useEffect(() => {
    if (selectedPhotoIndex === null) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedPhotoIndex(null);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPhotoIndex]);

  return (
    <main className="page-shell">
      <button
        className="music-fab"
        onClick={() => setPlaying((v) => !v)}
        aria-label={playing ? 'Pausar música' : 'Iniciar música'}
        title={playing ? 'Pausar música' : 'Iniciar música'}
      >
        {playing ? '⏸' : '▶'}
      </button>
      {musicList.length > 0 && <audio ref={audioRef} src={currentSong.src} loop />}
      <section className="hero-card minimal-hero">
        <div className="text-block">
          <p className="eyebrow">Para a minha Biazinha</p>
          <h1>Meu mômôzinho, Fiz com carinho pra você.</h1>
          <p className="lead">
           Eu te amo muito, Bibia. Que esse seja o nosso primeiro de muitos dia dos namorados juntos, com você a vida é melhor e mais facil.
          </p>
        </div>
      </section>

      <section className="gallery-grid" aria-label="Galeria de fotos">
        {photoList.length > 0 ? (
          photoList.map((photo, index) => (
            <button
              key={photo.src}
              type="button"
              className={`photo-card ${index === 0 ? 'large-card' : ''} ${index === 3 ? 'wide-card' : ''}`}
              onClick={() => setSelectedPhotoIndex(index)}
              aria-label={`Abrir foto ${photo.name.replace(/\.[^.]+$/, '')} em tela cheia`}
              title="Abrir em tela cheia"
            >
              <img src={photo.src} alt={photo.name.replace(/\.[^.]+$/, '')} className="photo-image" loading="lazy" decoding="async" />
              <span className="photo-label">{photo.name.replace(/\.[^.]+$/, '')}</span>
              <span className="photo-hint" aria-hidden="true">⤢</span>
            </button>
          ))
        ) : (
          <>
            <article className="photo-card large-card">Eu gosto de lembrar dos nossos momentos, meu mômôzinho</article>
            <article className="photo-card">Você é o meu amor, meu carinho e a minha paz</article>
            <article className="photo-card">Eu te amo tanto, Bia, que você ilumina cada dia meu</article>
            <article className="photo-card wide-card">Eu sempre vou escolher você, meu amor, sempre</article>
          </>
        )}
      </section>

      {selectedPhoto && (
        <div className="photo-modal" role="dialog" aria-modal="true" aria-label={`Foto ${selectedPhoto.name.replace(/\.[^.]+$/, '')}`} onClick={() => setSelectedPhotoIndex(null)}>
          <button
            type="button"
            className="modal-close"
            onClick={() => setSelectedPhotoIndex(null)}
            aria-label="Fechar foto em tela cheia"
            autoFocus
          >
            ×
          </button>
          <div className="modal-content" onClick={(event) => event.stopPropagation()}>
            <img src={selectedPhoto.src} alt={selectedPhoto.name.replace(/\.[^.]+$/, '')} className="modal-image" />
            <p className="modal-caption">{selectedPhoto.name.replace(/\.[^.]+$/, '')}</p>
          </div>
        </div>
      )}
    </main>
  );
}
