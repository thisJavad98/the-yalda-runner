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
const storySource = 'https://ich.unesco.org/en/RL/yald-chella-01877';
const publicAssets = new URL(import.meta.env.BASE_URL + 'assets/', document.baseURI);

function Icon({ name }) {
  return <svg className="icon" aria-hidden="true"><use href={iconsUrl + '#' + name} /></svg>;
}

function Fruit({ size = 28, className }) {
  return <img className={className} src={fruitUrl} width={size} height={size} alt="" />;
}

function Controls() {
  return (
    <div className="shortcuts" role="group" aria-label="کنترل‌های بازی">
      <div className="shortcuts__desktop"><kbd lang="en" dir="ltr">Space</kbd><span>پرش</span></div>
      <div className="shortcuts__desktop"><kbd lang="en" dir="ltr">Esc</kbd><span>مکث</span></div>
      <div className="shortcuts__touch"><Icon name="tap" /><span>لمس برای پرش</span></div>
    </div>
  );
}

function InfoDialog({ dialogRef, id, title, icon, children }) {
  return (
    <dialog className="dialog" ref={dialogRef} id={id} aria-labelledby={id + '-title'}>
      <div className="dialog__head">
        <h2 id={id + '-title'}><Icon name={icon} />{title}</h2>
        <form method="dialog">
          <button type="submit" className="btn btn--secondary btn--icon" aria-label="بستن پنجره"><Icon name="close" /></button>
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
      if (sound) soundRef.current?.play('collect');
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

  return (
    <>
      <header className="nav top">
        <div className="wrap top__inner">
          <a className="skip-link" href="#game">رفتن به بازی</a>
          <a className="brand" href="./" aria-label="صفحهٔ شروع یلدا بدو" onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            home();
          }}>
            <span className="brand__mark"><Fruit size={27} /></span>
            <span>یلدا بدو</span>
          </a>
          <div className="top__tools">
            <button type="button" className="btn btn--secondary help-button" aria-haspopup="dialog" aria-controls="help-dialog" onClick={() => openDialog(helpRef)}>
              <Icon name="help" /><span>راهنمای بازی</span>
            </button>
            <button type="button" className="btn btn--secondary btn--icon" aria-label="صدای بازی" aria-pressed={sound} title={sound ? 'قطع صدا' : 'روشن کردن صدا'} onClick={toggleSound}>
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
                    <img src={coverUrl} width="1536" height="1024" alt="روباه کوچکی با شال سبز در کوچه‌ای با فانوس، انار و هندوانه می‌دود." fetchPriority="high" />
                  </picture>
                  <div className="lobby__copy" data-moment="cursor-spotlight" data-moment-opts='{"rest":[0.77,0.53],"radius":530,"grid":false}'>
                    <div className="lobby__content">
                      <p className="chapter"><Icon name="spark" />بازی رانرِ شب چله</p>
                      <h1 id="game-title" data-enter-whole>یلدا <span>بدو</span></h1>
                      <p className="hero__lead">با روباه کوچولو از کوچه‌های چراغانی بگذر، از روی کوزه‌ها بپر و برای سفرهٔ یلدا انار جمع کن.</p>
                      <div className="btn-row">
                        <button ref={startRef} type="button" className="btn btn--primary btn--xl" onClick={start}>
                          <Icon name="play" />شروع بازی
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <canvas ref={canvasRef} className="scene" aria-label="مسیر بازی یلدا بدو. برای پرش، صحنه را لمس کنید." tabIndex={-1} hidden={!onCourse} inert={covered}>
                  مرورگرت نمی‌تونه صحنهٔ بازی رو نمایش بده.
                </canvas>
                {onCourse && (
                  <div className="run-controls" inert={covered}>
                    <div className="run-hud">
                      <div className="run-score" aria-label={numbers.format(score) + ' انار در این دور'}>
                        <Fruit /><strong>{numbers.format(score)}</strong><span>انار</span>
                      </div>
                      <p className="run-chapter"><Icon name="moon" />{CHAPTERS[chapter]}</p>
                      <div className="run-hud__actions">
                        <button type="button" className="btn btn--secondary btn--icon sound-toggle" aria-label="صدای بازی" aria-pressed={sound} title={sound ? 'قطع صدا' : 'روشن کردن صدا'} onClick={toggleSound}>
                          <Icon name={sound ? 'sound' : 'mute'} />
                        </button>
                        <button type="button" className="btn btn--secondary btn--icon" aria-label="مکث بازی" title="مکث بازی" onClick={() => setPhase('paused')}>
                          <Icon name="pause" />
                        </button>
                      </div>
                    </div>
                    {phase === 'playing' && (
                      <button
                        type="button"
                        className="btn btn--secondary jump-button"
                        aria-label="پرش"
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
                      {isEnd && newBest && <p className="chapter"><Icon name="spark" />رکورد تازه</p>}
                      <h2 id="panel-title">{isEnd ? 'پایان بازی' : 'مکث بازی'}</h2>
                      {isEnd && <p className="run-panel__score" role="status"><strong>{numbers.format(score)}</strong> انار جمع کردی</p>}
                      <div className="run-panel__actions">
                        <button ref={panelRef} type="button" className="btn btn--primary" onClick={isEnd ? start : resume}>
                          <Icon name={isEnd ? 'retry' : 'play'} />{isEnd ? 'بازی دوباره' : 'ادامهٔ بازی'}
                        </button>
                        <button type="button" className="btn btn--plain" onClick={home}>بازگشت به شروع</button>
                        <button type="button" className="btn btn--secondary sound-toggle" aria-pressed={sound} onClick={toggleSound}>
                          <Icon name={sound ? 'sound' : 'mute'} />{sound ? 'قطع صدا' : 'روشن کردن صدا'}
                        </button>
                      </div>
                    </section>
                  </div>
                )}
              </div>

              <div className="game-bar">
                <div className="record" aria-label={'بهترین رکورد، ' + numbers.format(record.best) + ' انار'}>
                  <span className="record__icon"><Icon name="trophy" /></span>
                  <div className="record__text">
                    <span>بهترین رکورد</span>
                    <span className="record__value"><b>{numbers.format(record.best)}</b> انار</span>
                  </div>
                </div>
                <div className="score-rule"><Fruit size={22} />هر انار، ۱ امتیاز</div>
                <Controls />
              </div>
            </div>

            <footer className="foot">
              <button type="button" className="btn btn--plain story-button" aria-haspopup="dialog" aria-controls="story-dialog" onClick={() => openDialog(storyRef)}>
                <Icon name="moon" />رسم شب چله
              </button>
              <p>{record.available ? 'رکوردت در همین مرورگر می‌مونه.' : 'رکوردت تا وقتی این صفحه بازه می‌مونه.'}</p>
            </footer>
          </div>
        </section>
      </main>

      <InfoDialog dialogRef={helpRef} id="help-dialog" title="راهنمای بازی" icon="help">
        <p>روباه خودش می‌دوه. از روی کوزه‌ها و سبدها بپر و تا می‌تونی برای سفرهٔ یلدا انار جمع کن. هرچه جلوتر بری، روباه سریع‌تر می‌دوه.</p>
        <dl className="guide">
          <div><dt>پرش</dt><dd>لمس صحنه، دکمهٔ پرش، <kbd lang="en" dir="ltr">Space</kbd> یا <kbd>↑</kbd></dd></div>
          <div><dt>مکث و ادامه</dt><dd><kbd lang="en" dir="ltr">Esc</kbd> یا دکمهٔ مکث</dd></div>
          <div><dt>امتیاز</dt><dd>هر انار یک امتیازه.</dd></div>
        </dl>
      </InfoDialog>

      <InfoDialog dialogRef={storyRef} id="story-dialog" title="رسم شب چله" icon="moon">
        <p>یلدا یا شب چله، شب آخر پاییزه. خانواده‌ها دور سفره جمع می‌شن، قصه می‌گن و شعر می‌خونن. توی خیلی از خونه‌ها دیوان حافظ هم سر سفره‌ست.</p>
        <p>چراغِ سفره نشانهٔ روشناییه و میوه‌های سرخ، مثل انار و هندوانه، یادآور گرما هستن. انارهایی که توی بازی جمع می‌کنی برای همین سفره‌ان.</p>
        <a className="m-link source" href={storySource} target="_blank" rel="noopener">ثبت یلدا در یونسکو <span aria-hidden="true">↗</span></a>
      </InfoDialog>
    </>
  );
}
