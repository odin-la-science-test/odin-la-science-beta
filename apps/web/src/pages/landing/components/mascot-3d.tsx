import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import type * as THREE from 'three';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import atomPoster from '@/assets/landing/mascot-atom.webp';
import bacteriaPoster from '@/assets/landing/mascot-bacteria.webp';
import flaskPoster from '@/assets/landing/mascot-flask.webp';
import mushroomPoster from '@/assets/landing/mascot-mushroom.webp';

export type MascotKey = 'atom' | 'bacteria' | 'flask' | 'mushroom';

// GLTF served from /public/models/*.glb (AgDR-0062 invariant) — three.js loads
// them at runtime via GLTFLoader, so they must not be bundled through Vite (the
// explicitly-forbidden `?url` import).
const atomUrl = '/models/mascot-atom.glb';
const bacteriaUrl = '/models/mascot-bacteria.glb';
const flaskUrl = '/models/mascot-flask.glb';
const mushroomUrl = '/models/mascot-mushroom.glb';

/** Type guard: narrows a three.js {@link Object3D} to a {@link Mesh} via its `isMesh` flag. */
function isMesh(o: THREE.Object3D): o is THREE.Mesh {
  return 'isMesh' in o && o.isMesh === true;
}

const MODELS: Record<MascotKey, string> = {
  atom: atomUrl,
  bacteria: bacteriaUrl,
  flask: flaskUrl,
  mushroom: mushroomUrl,
};

const POSTERS: Record<MascotKey, string> = {
  atom: atomPoster,
  bacteria: bacteriaPoster,
  flask: flaskPoster,
  mushroom: mushroomPoster,
};

const SETTLE_EPSILON = 0.001;

// ─── Shared field renderer ───────────────────────────────────────────────────
// One WebGLRenderer + one canvas for all mascots in a field, rendered via the
// scissor technique (three.js manual "Multiple Scenes"): a single GL context is
// reused for every mascot instead of one context per mascot, staying well under
// the browser's ~8-context limit and avoiding per-context overhead. The canvas
// is pinned inside the field element, so each mascot's on-screen rect is stable
// relative to it — the render loop stays on-demand (runs only while a mascot is
// hovered or settling), unlike the manual's full-viewport variant.

interface Slot {
  id: string;
  el: HTMLElement;
  key: MascotKey;
  direction: 1 | -1;
  hovered: boolean;
  loaded: boolean;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  modelGroup: THREE.Group;
  onLoaded: () => void;
  /** Wall-clock timestamp until which the renderer must keep ticking for this slot,
   *  used to follow CSS entry/exit transforms that on-demand rAF would otherwise miss. */
  continueUntil: number;
  cleanup?: () => void;
}

interface FieldApi {
  register: (
    id: string,
    el: HTMLElement,
    key: MascotKey,
    direction: 1 | -1,
    onLoaded: () => void,
  ) => void;
  unregister: (id: string) => void;
  setHovered: (id: string, hovered: boolean) => void;
}

class MascotFieldRenderer implements FieldApi {
  private readonly fieldEl: HTMLElement;
  private readonly slots = new Map<string, Slot>();
  private readonly pending = new Map<
    string,
    { el: HTMLElement; key: MascotKey; direction: 1 | -1; onLoaded: () => void }
  >();
  private three: typeof THREE | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private loader: GLTFLoader | null = null;
  private ro: ResizeObserver | null = null;
  private frameId = 0;
  private running = false;
  private cancelled = false;
  private initStarted = false;

  constructor(fieldEl: HTMLElement) {
    this.fieldEl = fieldEl;
  }

  register(
    id: string,
    el: HTMLElement,
    key: MascotKey,
    direction: 1 | -1,
    onLoaded: () => void,
  ): void {
    if (this.three && this.renderer) {
      this.createSlot(id, el, key, direction, onLoaded);
    } else {
      this.pending.set(id, { el, key, direction, onLoaded });
    }
  }

  /** Begin loading three.js + the renderer; called when the field nears the viewport. */
  activate(): void {
    void this.init();
  }

  unregister(id: string): void {
    this.pending.delete(id);
    const slot = this.slots.get(id);
    if (!slot) return;
    slot.cleanup?.();
    slot.scene.traverse((o) => {
      if (!isMesh(o)) return;
      if (o.geometry) o.geometry.dispose();
      const material = o.material;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else if (material) material.dispose();
    });
    this.slots.delete(id);
    if (this.slots.size === 0) this.dispose();
  }

  setHovered(id: string, hovered: boolean): void {
    const slot = this.slots.get(id);
    if (!slot || slot.hovered === hovered) return;
    slot.hovered = hovered;
    this.requestRender();
  }

  private async init(): Promise<void> {
    if (this.initStarted) return;
    this.initStarted = true;
    const [THREE, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three/examples/jsm/libs/meshopt_decoder.module.js'),
    ]);
    if (this.cancelled) return;
    this.three = THREE;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(globalThis.window.devicePixelRatio, 1.5));
    renderer.autoClear = false;
    renderer.setClearAlpha(0);
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.zIndex = '10';
    canvas.style.pointerEvents = 'none';
    this.fieldEl.appendChild(canvas);
    this.renderer = renderer;

    const sizeToField = () => {
      const w = this.fieldEl.clientWidth || 1;
      const h = this.fieldEl.clientHeight || 1;
      renderer.setSize(w, h, false);
    };
    sizeToField();
    this.ro = new ResizeObserver(() => {
      sizeToField();
      this.requestRender();
    });
    this.ro.observe(this.fieldEl);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    this.loader = loader;

    for (const [id, p] of this.pending) this.createSlot(id, p.el, p.key, p.direction, p.onLoaded);
    this.pending.clear();
  }

  private createSlot(
    id: string,
    el: HTMLElement,
    key: MascotKey,
    direction: 1 | -1,
    onLoaded: () => void,
  ): void {
    const THREE = this.three;
    if (!THREE || !this.loader) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 3.5);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);
    const fill = new THREE.DirectionalLight(0xb4c8ff, 0.55);
    fill.position.set(-3, -1, -2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.4);
    rim.position.set(0, 2, -4);
    scene.add(rim);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    const slot: Slot = {
      id,
      el,
      key,
      direction,
      hovered: false,
      loaded: false,
      scene,
      camera,
      modelGroup,
      onLoaded,
      continueUntil: 0,
    };
    this.slots.set(id, slot);

    // Any CSS transition on this slot moves its DOM rect → the scissor + camera
    // need to follow it. On-demand rAF would only catch the moment the GLB lands
    // mid-flight, leaving the 3D paint stranded off-screen until hover re-wakes
    // it. transitionrun/end fire on every CSS transition on slot.el (entry slide
    // from translateX(±280%), hover scale, etc.) so we just extend the tick window.
    const wakeWhile = (ms: number) => {
      slot.continueUntil = Math.max(slot.continueUntil, performance.now() + ms);
      this.requestRender();
    };
    const onRun = () => wakeWhile(2000);
    const onEnd = () => wakeWhile(80);
    el.addEventListener('transitionrun', onRun);
    el.addEventListener('transitionend', onEnd);
    el.addEventListener('transitioncancel', onEnd);
    slot.cleanup = () => {
      el.removeEventListener('transitionrun', onRun);
      el.removeEventListener('transitionend', onEnd);
      el.removeEventListener('transitioncancel', onEnd);
    };

    this.loader.load(
      MODELS[key],
      (gltf) => {
        if (this.cancelled || !this.slots.has(id)) return;
        const obj = gltf.scene;
        const box = new THREE.Box3().setFromObject(obj);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        // 1.5/maxDim (down from 2/maxDim) leaves room for the hover Y-rotation
        // (±0.55 rad) without the silhouette clipping at the camera frustum.
        const scale = 1.5 / maxDim;
        obj.scale.setScalar(scale);
        obj.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
        modelGroup.add(obj);
        slot.loaded = true;
        // The entry transition (translateX 280%→0 + scale 0.7→1, up to ~860ms
        // with stagger) starts before the GLB finishes; tick continuously while
        // it plays so the scissor follows the DOM instead of freezing mid-slide.
        wakeWhile(2000);
        slot.onLoaded();
      },
      undefined,
      () => {
        // load failure — leave loaded=false; poster keeps showing
      },
    );
  }

  private requestRender(): void {
    if (this.running || this.cancelled || !this.renderer) return;
    this.running = true;
    this.frameId = requestAnimationFrame(this.animate);
  }

  private readonly animate = (): void => {
    const renderer = this.renderer;
    if (!renderer) {
      this.running = false;
      return;
    }

    const canvasRect = renderer.domElement.getBoundingClientRect();
    const canvasH = renderer.domElement.clientHeight;

    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    let active = false;
    for (const slot of this.slots.values()) {
      if (this.stepSlot(renderer, slot, canvasRect, canvasH)) active = true;
    }

    if (active) {
      this.frameId = requestAnimationFrame(this.animate);
    } else {
      this.running = false;
      this.frameId = 0;
    }
  };

  /** Advance one slot's hover animation and draw it via scissor; returns true while it still needs frames. */
  private stepSlot(
    renderer: THREE.WebGLRenderer,
    slot: Slot,
    canvasRect: DOMRect,
    canvasH: number,
  ): boolean {
    const targetY = slot.hovered ? 0.55 * slot.direction : 0;
    const targetX = slot.hovered ? -0.18 : 0;
    const targetLift = slot.hovered ? 0.1 : 0;
    const dy = targetY - slot.modelGroup.rotation.y;
    const dx = targetX - slot.modelGroup.rotation.x;
    const dl = targetLift - slot.modelGroup.position.y;
    slot.modelGroup.rotation.y += dy * 0.12;
    slot.modelGroup.rotation.x += dx * 0.12;
    slot.modelGroup.position.y += dl * 0.12;

    if (slot.loaded) {
      const r = slot.el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const x = r.left - canvasRect.left;
        const yBottom = canvasH - (r.top - canvasRect.top + r.height);
        renderer.setViewport(x, yBottom, r.width, r.height);
        renderer.setScissor(x, yBottom, r.width, r.height);
        const aspect = r.width / r.height;
        if (slot.camera.aspect !== aspect) {
          slot.camera.aspect = aspect;
          slot.camera.updateProjectionMatrix();
        }
        renderer.render(slot.scene, slot.camera);
      }
    }

    const settled =
      Math.abs(dy) < SETTLE_EPSILON &&
      Math.abs(dx) < SETTLE_EPSILON &&
      Math.abs(dl) < SETTLE_EPSILON;
    const dragging = performance.now() < slot.continueUntil;
    return !settled || slot.hovered || dragging;
  }

  dispose(): void {
    this.cancelled = true;
    if (this.frameId) cancelAnimationFrame(this.frameId);
    this.ro?.disconnect();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
    this.renderer = null;
    this.three = null;
    this.loader = null;
  }
}

const MascotFieldContext = createContext<FieldApi | null>(null);

interface MascotFieldProps {
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * Positioning context + single shared WebGL canvas for the mascots it contains.
 * Lazily initialises the renderer when the field scrolls near the viewport.
 */
export function MascotField({ children, className }: MascotFieldProps) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<MascotFieldRenderer | null>(null);
  const [api, setApi] = useState<FieldApi | null>(null);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const renderer = new MascotFieldRenderer(field);
    apiRef.current = renderer;
    setApi(renderer);

    // Lazy: only spin up three.js + the GL context when the field nears the viewport.
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        renderer.activate();
      },
      { rootMargin: '200px' },
    );
    io.observe(field);

    return () => {
      io.disconnect();
      renderer.dispose();
      apiRef.current = null;
    };
  }, []);

  return (
    <div ref={fieldRef} className={className}>
      <MascotFieldContext.Provider value={api}>{children}</MascotFieldContext.Provider>
    </div>
  );
}

interface Mascot3DProps {
  readonly mascot: MascotKey;
  readonly alt: string;
  /** Hover Y-rotation sign: +1 for left-side mascots (turn right toward text), -1 for right-side. */
  readonly direction?: 1 | -1;
}

export function Mascot3D({ mascot, alt, direction = 1 }: Mascot3DProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const field = useContext(MascotFieldContext);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = slotRef.current;
    if (!field || !el) return;
    field.register(id, el, mascot, direction, () => setLoaded(true));
    return () => field.unregister(id);
  }, [field, id, mascot, direction]);

  return (
    /* eslint-disable jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions -- decorative 3D mascot (role="img") made focusable on purpose: onFocus/onBlur mirror the onMouseEnter/onMouseLeave hover animation so keyboard users get parity */
    <div
      ref={slotRef}
      className={`mascot-3d-frame ${loaded ? 'mascot-3d-loaded' : ''}`}
      role="img"
      aria-label={alt}
      tabIndex={0}
      onMouseEnter={() => field?.setHovered(id, true)}
      onMouseLeave={() => field?.setHovered(id, false)}
      onFocus={() => field?.setHovered(id, true)}
      onBlur={() => field?.setHovered(id, false)}
    >
      <img
        src={POSTERS[mascot]}
        alt=""
        aria-hidden="true"
        className="mascot-3d-poster"
        draggable={false}
        loading="lazy"
      />
    </div>
    /* eslint-enable jsx-a11y/no-noninteractive-tabindex */
  );
}
