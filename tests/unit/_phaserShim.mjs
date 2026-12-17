// Reusable Node.js test harness shim to isolate Phaser browser device checks
// (`OS.js`, `Features.js`, `Input.js`, `CanvasFeatures.js`, `CanvasPool.js`)
// when executing unit tests inside Node.js.
export function installNodePhaserTestShim() {
  const createMockContext2D = () => ({
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    fillRect: () => {},
    clearRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    stroke: () => {},
    fill: () => {},
    drawImage: () => {},
    getImageData: (_x, _y, w = 1, h = 1) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4)
    }),
    putImageData: () => {},
    createImageData: (w = 1, h = 1) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4)
    }),
    setTransform: () => {},
    resetTransform: () => {},
    save: () => {},
    restore: () => {},
    scale: () => {},
    translate: () => {},
    rotate: () => {}
  });

  if (typeof globalThis.HTMLCanvasElement === 'undefined') {
    globalThis.HTMLCanvasElement = class MockHTMLCanvasElement {
      constructor(width = 1280, height = 720) {
        this.width = width;
        this.height = height;
        this.style = {};
        this._ctx2d = createMockContext2D();
      }
      getContext(contextType) {
        if (contextType === '2d' || contextType == null) {
          return this._ctx2d;
        }
        return null;
      }
      toDataURL() {
        return '';
      }
    };
  }

  const createMockCanvas = () => new globalThis.HTMLCanvasElement(1280, 720);

  if (typeof globalThis.document === 'undefined') {
    globalThis.document = {
      documentElement: {},
      body: {},
      createElement: (tagName) => {
        if (String(tagName).toLowerCase() === 'canvas') {
          return createMockCanvas();
        }
        return {
          getContext: () => createMockContext2D(),
          style: {}
        };
      }
    };
  } else {
    if (!globalThis.document.documentElement) {
      globalThis.document.documentElement = {};
    }
    if (!globalThis.document.createElement) {
      globalThis.document.createElement = (tagName) => {
        if (String(tagName).toLowerCase() === 'canvas') {
          return createMockCanvas();
        }
        return {
          getContext: () => createMockContext2D(),
          style: {}
        };
      };
    }
  }

  if (typeof globalThis.navigator === 'undefined') {
    globalThis.navigator = {
      userAgent: 'node-test',
      maxTouchPoints: 0
    };
  }

  if (typeof globalThis.window === 'undefined') {
    globalThis.window = {
      navigator: globalThis.navigator,
      document: globalThis.document,
      HTMLCanvasElement: globalThis.HTMLCanvasElement
    };
  } else {
    if (!globalThis.window.document) {
      globalThis.window.document = globalThis.document;
    }
    if (!globalThis.window.navigator) {
      globalThis.window.navigator = globalThis.navigator;
    }
    if (!globalThis.window.HTMLCanvasElement) {
      globalThis.window.HTMLCanvasElement = globalThis.HTMLCanvasElement;
    }
  }

  if (typeof globalThis.Image === 'undefined') {
    globalThis.Image = class MockImage {
      constructor() {
        this.width = 0;
        this.height = 0;
        this.onload = null;
        this.onerror = null;
        this._src = '';
      }
      set src(value) {
        this._src = value;
      }
      get src() {
        return this._src;
      }
    };
  }
}
