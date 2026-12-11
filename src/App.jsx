import { useEffect, useEffectEvent, useRef, useState } from 'react';
import coverUrl from '../assets/yalda-night.webp';
import mobileCoverUrl from '../assets/yalda-night-mobile.webp';
import fruitUrl from '../assets/pomegranate.svg?url';
import iconsUrl from '../assets/icons.svg?no-inline';
import { CHAPTERS } from './scene.mjs';
import { SCORE_KEY, SOUND_KEY, readRecord, readSound, saveRecord } from './records.mjs';
import { createSound } from './sound.mjs';
import { useRunner } from './use-runner.js';

const numbers = new Intl.NumberFormat('fa-IR');
const storySource = 'https://ich.unesco.org/en/Decisions/17.COM/7.b.15';
const publicAssets = new URL(import.meta.env.BASE_URL + 'assets/', document.baseURI);

function Icon({ name }) {
  return <svg className="icon" aria-hidden="true"><use href={iconsUrl + '#' + name} /></svg>;
}

function Fruit({ size = 28, className }) {
  return <img className={className} src={fruitUrl} width={size} height={size} alt="" />;
}

function Controls() {
  return (
    <div className="shortcuts" role="group" aria-label="میان‌برهای بازی">
      <div className="shortcuts__desktop"><kbd lang="en" dir="ltr">Space</kbd><span>پرش</span></div>
      <div className="shortcuts__desktop"><kbd lang="en" dir="ltr">Esc</kbd><span>مکث و ادامه</span></div>
      <div className="shortcuts__touch"><Icon name="tap" /><span>برای پرش، روی مسیر بزن</span></div>
    </div>
  );
}

function InfoDialog({ dialogRef, id, title, icon, children }) {
  return (
    <dialog className="dialog" ref={dialogRef} id={id} aria-labelledby={id + '-title'}>
      <div className="dialog__head">
        <h2 id={id + '-title'}><Icon name={icon} />{title}</h2>
        <form method="dialog">
          <button type="submit" className="btn btn--secondary btn--icon" aria-label="بستن این پنجره"><Icon name="close" /></button>
        </form>
      </div>
      {children}
    </dialog>
  );
}

export function App() {
  const [phase, setPhase] = useState('lobby');
  const [score, setScore] = useState(0);
  const [record, setRecord] = useState(readRecord);
  const [newBest, setNewBest] = useState(false);
  const [sound, setSound] = useState(readSound);
  const [chapter, setChapter] = useState(0);
  const recordRef = useRef(record);
  const startBest = useRef(record.best);
  const soundRef = useRef(null);
  const canvasRef = useRef(null);
  const startRef = useRef(null);
  const panelRef = useRef(null);
  const helpRef = useRef(null);
  const storyRef = useRef(null);
  const started = useRef(false);

  function updateRecord(next) {
    recordRef.current = next;
    setRecord(next);
  }

  const runner = useRunner({
    phase,
    canvasRef,
    onCollect(total) {
      setScore(total);
      if (total > recordRef.current.best) updateRecord(saveRecord(recordRef.current, total, false));
      if (sound) soundRef.current?.play('collect', total);
    },
    onJump() {
      if (sound) soundRef.current?.play('jump');
    },
    onEnd(total) {
      updateRecord(saveRecord(recordRef.current, total, true));
      setNewBest(total > startBest.current && total === recordRef.current.best);
      setPhase('ended');
      if (sound) soundRef.current?.play('end');
    },
    onChapter: setChapter,
  });

  useEffect(() => {
    import(/* @vite-ignore */ new URL('motion/motion.js', publicAssets).href).catch(() => {
      document.documentElement.classList.add('m-enter-done');
    });
    const moments = import(/* @vite-ignore */ new URL('moments/moments.js', publicAssets).href).catch(() => null);
    const syncRecord = (event) => {
      if (event.key === SCORE_KEY || event.key === null) updateRecord(readRecord());
    };
    window.addEventListener('storage', syncRecord);
    return () => {
      window.removeEventListener('storage', syncRecord);
      soundRef.current?.destroy();
      moments.then((module) => module?.unmountAll());
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const viewport = window.visualViewport;
      const height = Math.round(viewport?.height ?? window.innerHeight);
      const offset = Math.round(viewport?.offsetTop ?? 0);
      root.style.setProperty('--app-height', `${height}px`);
      root.style.setProperty('--app-offset', `${offset}px`);
    };
    apply();
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', apply);
    viewport?.addEventListener('scroll', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      viewport?.removeEventListener('resize', apply);
      viewport?.removeEventListener('scroll', apply);
      window.removeEventListener('orientationchange', apply);
      root.style.removeProperty('--app-height');
      root.style.removeProperty('--app-offset');
    };
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    document.body.classList.add('is-playing');
    let blockScroll = false;
    const start = (event) => {
      const target = event.target;
      blockScroll = !(target instanceof Element && target.closest('button, a, input, textarea, select'));
    };
    const move = (event) => {
      if (blockScroll) event.preventDefault();
    };
    document.addEventListener('touchstart', start, { passive: true });
    document.addEventListener('touchmove', move, { passive: false });
    return () => {
      document.body.classList.remove('is-playing');
      document.removeEventListener('touchstart', start);
      document.removeEventListener('touchmove', move);
    };
  }, [phase]);

  useEffect(() => {
    if (helpRef.current.open || storyRef.current.open) return;
    if (phase === 'playing') canvasRef.current.focus({ preventScroll: true });
    else if (phase === 'paused' || phase === 'ended') panelRef.current.focus({ preventScroll: true });
    else if (started.current) startRef.current.focus({ preventScroll: true });
  }, [phase]);

  function unlockSound() {
    soundRef.current ??= createSound();
    soundRef.current.unlock();
  }

  function start() {
    started.current = true;
    startBest.current = recordRef.current.best;
    runner.reset();
    setScore(0);
    setChapter(0);
    setNewBest(false);
    if (sound) unlockSound();
    setPhase('playing');
  }

  function resume() {
    if (sound) unlockSound();
    setPhase('playing');
  }

  function home() {
    if (phase === 'playing' || phase === 'paused') {
      updateRecord(saveRecord(recordRef.current, score, true));
    }
    setPhase('lobby');
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    if (next) unlockSound();
    try {
      localStorage.setItem(SOUND_KEY, next ? 'on' : 'off');
    } catch {
      // The sound preference still applies for this session.
    }
  }

  function openDialog(dialogRef) {
    dialogRef.current.showModal();
    if (phase === 'playing') setPhase('paused');
  }

  const onKey = useEffectEvent((event) => {
    if (helpRef.current.open || storyRef.current.open || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    if (event.code === 'Escape' && (phase === 'playing' || phase === 'paused')) {
      event.preventDefault();
      if (!event.repeat) {
        if (phase === 'playing') setPhase('paused');
        else resume();
      }
    }

    if (phase !== 'playing' || !['Space', 'ArrowUp'].includes(event.code)) return;
    if (event.target.closest?.('button, a[href], input, textarea, select, [contenteditable]')) return;

    event.preventDefault();
    if (!event.repeat) runner.jump();
  });

  const pauseWhenAway = useEffectEvent(() => {
    if (phase === 'playing') setPhase('paused');
  });

  useEffect(() => {
    const keydown = (event) => onKey(event);
    const blur = () => pauseWhenAway();
    const visibility = () => { if (document.hidden) pauseWhenAway(); };
    window.addEventListener('keydown', keydown);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  const onCourse = phase !== 'lobby';
  const covered = phase === 'paused' || phase === 'ended';
  const isEnd = phase === 'ended';
  const soundAction = sound ? 'قطع صدا' : 'فعال کردن صدا';

  return (
    <>
      <header className="nav top">
        <div className="wrap top__inner">
          <a className="skip-link" href="#game">مستقیم به بازی برو</a>
          <a className="brand" href="./" aria-label="چله‌تاز، صفحهٔ شروع" onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            home();
          }}>
            <span className="brand__mark"><Fruit size={27} /></span>
            <span>چله‌تاز</span>
          </a>
          <div className="top__tools">
            <button type="button" className="btn btn--secondary help-button" aria-haspopup="dialog" aria-controls="help-dialog" onClick={() => openDialog(helpRef)}>
              <Icon name="help" /><span>روش بازی</span>
            </button>
            <button type="button" className="btn btn--secondary btn--icon" aria-label="جلوه‌های صوتی" aria-pressed={sound} title={soundAction} onClick={toggleSound}>
              <Icon name={sound ? 'sound' : 'mute'} />
            </button>
          </div>
        </div>
      </header>

      <main id="game" tabIndex={-1}>
        <section className="hero hero--film" data-enter aria-labelledby="game-title">
          <div className="wrap">
            <div className="hero-text game-frame">
                <div
                  className="stage"
                  data-state={phase}
                  onPointerDown={(event) => {
                    if (phase !== 'playing' || !event.isPrimary || event.button !== 0) return;
                    if (event.target.closest('button, a, input, textarea, select')) return;
                    runner.jump();
                  }}
                  onContextMenu={(event) => {
                    if (phase === 'playing') event.preventDefault();
                  }}
                >
                <div className="lobby" hidden={onCourse}>
                  <picture className="cover" data-enter-media>
                    <source media="(max-width: 640px)" srcSet={mobileCoverUrl} />
                    <img src={coverUrl} width="1536" height="1024" alt="روباهی با شال سبز از کنار فانوس‌ها و انارهای کوچه می‌دود." fetchPriority="high" />
                  </picture>
                  <div className="lobby__copy" data-moment="cursor-spotlight" data-moment-opts='{"rest":[0.77,0.53],"radius":530,"grid":false}'>
                    <div className="lobby__content">
                      <p className="chapter"><Icon name="spark" />بازی رکوردی شب یلدا</p>
                      <h1 id="game-title" data-enter-whole>چله‌<span>تاز</span></h1>
                      <p className="hero__lead">با روباه از روی کوزه‌ها بپر و برای سفرهٔ شب چله انار جمع کن.</p>
                      <div className="btn-row">
                        <button ref={startRef} type="button" className="btn btn--primary btn--xl" onClick={start}>
                          <Icon name="play" />بازی را شروع کن
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <canvas ref={canvasRef} className="scene" aria-label="مسیر چله‌تاز. برای پرش، روی مسیر بزن یا کلید فاصله را فشار بده." tabIndex={-1} hidden={!onCourse} inert={covered}>
                  مرورگرت نمی‌تواند مسیر بازی را نمایش دهد.
                </canvas>
                {onCourse && (
                  <div className="run-controls" inert={covered}>
                    <div className="run-hud">
                      <div className="run-score" role="group" aria-label="امتیاز این دور">
                        <Fruit /><strong>{numbers.format(score)}</strong><span>انار</span>
                      </div>
                      <p className="run-chapter"><Icon name="moon" />{CHAPTERS[chapter]}</p>
                      <div className="run-hud__actions">
                        <button type="button" className="btn btn--secondary btn--icon sound-toggle" aria-label="جلوه‌های صوتی" aria-pressed={sound} title={soundAction} onClick={toggleSound}>
                          <Icon name={sound ? 'sound' : 'mute'} />
                        </button>
                        <button type="button" className="btn btn--secondary btn--icon" aria-label="مکث" title="مکث" onClick={() => setPhase('paused')}>
                          <Icon name="pause" />
                        </button>
                      </div>
                    </div>
                    {phase === 'playing' && (
                      <button
                        type="button"
                        className="btn btn--secondary jump-button"
                        onPointerDown={(event) => {
                          if (event.button > 0) return;
                          event.stopPropagation();
                          runner.jump();
                        }}
                        onClick={(event) => {
                          event.stopPropagation();
                          runner.jump();
                        }}
                      >
                        <Icon name="up" /><span>پرش</span>
                      </button>
                    )}
                  </div>
                )}

                {covered && (
                  <div className="scrim">
                    <section className="run-panel" aria-labelledby="panel-title">
                      <Fruit size={62} className="run-panel__fruit" />
                      {isEnd && newBest && <p className="chapter"><Icon name="spark" />رکورد شخصی تازه</p>}
                      <h2 id="panel-title">{isEnd ? 'این دور تمام شد' : 'توقف موقت'}</h2>
                      {isEnd && <p className="run-panel__score" role="status"><strong>{numbers.format(score)}</strong> انار جمع کردی.</p>}
                      <div className="run-panel__actions">
                        <button ref={panelRef} type="button" className="btn btn--primary" onClick={isEnd ? start : resume}>
                          <Icon name={isEnd ? 'retry' : 'play'} />{isEnd ? 'دوباره بازی کن' : 'بازی را ادامه بده'}
                        </button>
                        <button type="button" className="btn btn--plain" onClick={home}>برگشت به صفحهٔ شروع</button>
                        <button type="button" className="btn btn--secondary sound-toggle" onClick={toggleSound}>
                          <Icon name={sound ? 'sound' : 'mute'} />{soundAction}
                        </button>
                      </div>
                    </section>
                  </div>
                )}
              </div>

              <div className="game-bar">
                <div className="record">
                  <span className="record__icon"><Icon name="trophy" /></span>
                  <div className="record__text">
                    <span>رکورد شخصی</span>
                    <span className="record__value"><b>{numbers.format(record.best)}</b> انار</span>
                  </div>
                </div>
                <div className="score-rule"><Fruit size={22} />هر انار یک امتیاز</div>
                <Controls />
              </div>
            </div>

            <footer className="foot">
              <button type="button" className="btn btn--plain story-button" aria-haspopup="dialog" aria-controls="story-dialog" onClick={() => openDialog(storyRef)}>
                <Icon name="moon" />آیین شب چله
              </button>
              <p>{record.available ? 'رکوردت در همین مرورگر ذخیره می‌شود.' : 'رکورد فعلی فقط تا زمان بستن صفحه می‌ماند.'}</p>
            </footer>
          </div>
        </section>
      </main>

      <InfoDialog dialogRef={helpRef} id="help-dialog" title="روش بازی" icon="help">
        <p>روباه خودش می‌دود و در طول مسیر سرعت می‌گیرد. از روی کوزه‌ها و سبدها بپر و انار جمع کن. اگر روباه به مانع بخورد، دور تمام می‌شود.</p>
        <dl className="guide">
          <div><dt>پرش</dt><dd>روی مسیر یا دکمهٔ پرش بزن. با صفحه‌کلید، <kbd lang="en" dir="ltr">Space</kbd> یا کلید جهت بالا را بزن.</dd></div>
          <div><dt>مکث و ادامه</dt><dd>از <kbd lang="en" dir="ltr">Esc</kbd> یا دکمه‌های روی صفحه استفاده کن.</dd></div>
          <div><dt>امتیاز</dt><dd>هر انار یک امتیاز دارد.</dd></div>
        </dl>
      </InfoDialog>

      <InfoDialog dialogRef={storyRef} id="story-dialog" title="آیین شب چله" icon="moon">
        <p>در ایران و افغانستان، خانواده‌ها در آخرین شب پاییز دور سفرهٔ یلدا جمع می‌شوند، قصه می‌گویند و شعر می‌خوانند.</p>
        <p>چراغ سفره نشانهٔ روشنایی است و میوه‌های سرخ، مثل انار و هندوانه، یادآور گرما هستند. روباه چله‌تاز هم برای همین سفره انار جمع می‌کند.</p>
        <a className="m-link source" href={storySource} target="_blank" rel="noopener">یلدا در فهرست میراث ناملموس یونسکو <span aria-hidden="true">↗</span></a>
      </InfoDialog>
    </>
  );
}
