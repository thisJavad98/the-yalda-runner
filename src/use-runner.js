import { useEffect, useEffectEvent, useRef } from 'react';
import { Runner, STEP } from './runner.mjs';
import { createScene, chapterAt } from './scene.mjs';

export function useRunner({ phase, canvasRef, onCollect, onJump, onEnd, onChapter }) {
  const sceneRef = useRef(null);
  const collect = useEffectEvent((fruit, score) => {
    sceneRef.current?.burst(fruit, runnerRef.current.elapsed);
    onCollect(score);
  });
  const jumped = useEffectEvent(() => onJump());
  const ended = useEffectEvent((score) => onEnd(score));
  const chapterChanged = useEffectEvent((chapter) => onChapter(chapter));
  const runnerRef = useRef(null);

  useEffect(() => {
    runnerRef.current = new Runner({ onCollect: collect, onJump: jumped, onEnd: ended });
    return () => { runnerRef.current = null; };
  }, []);

  const onCourse = phase !== 'lobby';

  useEffect(() => {
    if (!onCourse) return;

    const canvas = canvasRef.current;
    const draw = () => scene.draw(runnerRef.current);
    const scene = createScene(canvas, draw);
    sceneRef.current = scene;
    if (!scene) return;

    const resize = () => {
      scene.resize();
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener('resize', resize);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const setMotion = () => {
      scene.setReducedMotion(motion.matches);
      draw();
    };
    motion.addEventListener('change', setMotion);
    resize();
    setMotion();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      motion.removeEventListener('change', setMotion);
      scene.destroy();
      sceneRef.current = null;
    };
  }, [canvasRef, onCourse]);

  useEffect(() => {
    if (phase !== 'playing') return;

    const current = runnerRef.current;
    let chapter = chapterAt(current.distance);
    let previous = performance.now();
    let remaining = 0;
    let frame = requestAnimationFrame(tick);

    function tick(now) {
      // Catch up through short frame drops, without making the fox skip ahead after a long stall.
      remaining += Math.min(Math.max(0, now - previous) / 1000, 0.10);
      previous = now;

      while (remaining >= STEP && !current.ended) {
        current.step(STEP);
        remaining -= STEP;
      }

      const nextChapter = chapterAt(current.distance);
      if (nextChapter !== chapter) {
        chapter = nextChapter;
        chapterChanged(chapter);
      }

      sceneRef.current?.draw(current);
      if (!current.ended) frame = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(frame);
  }, [phase]);

  return {
    reset() {
      runnerRef.current.reset();
      sceneRef.current?.clear();
    },
    jump() {
      runnerRef.current?.jump();
    },
  };
}
