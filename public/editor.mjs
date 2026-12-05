// A real code editor, mounted over the plain textarea the compiler page has always used.
//
// The textarea stays in the DOM and stays the thing the rest of app.js talks to: every one
// of the dozen places that read `textarea.value`, write it, or listen for `input`, `keydown`,
// `keyup` and `paste` keeps working untouched, because this installs `value` as an accessor
// on the element and forwards the events Monaco receives to it.
//
// Two things matter more than the editor itself and are preserved exactly:
//
//   * Paste stays blocked, in the editor as well as on the element, and in an exam a paste
//     attempt is still reported, because app.js's own handlers still run.
//   * Keystrokes are still counted, because every key Monaco sees is forwarded.
//
// If Monaco cannot be fetched — no network, a blocked CDN, an exam hall with no internet —
// nothing happens at all and the student keeps the textarea they had. The editor is an
// improvement, never a dependency.

import { findLanguage } from '../lib/languages.mjs';

const VERSION = '0.52.2';
const BASE = `https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/${VERSION}/min/vs`;

// The editor's own name for each language the platform teaches (lib/languages.mjs).
export function monacoLanguage(name) {
  return findLanguage(name)?.editor || 'plaintext';
}

let loading = null;

// Monaco ships as AMD modules, so its own loader is used rather than an import.
function loadMonaco() {
  if (window.monaco?.editor) return Promise.resolve(window.monaco);
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${BASE}/loader.min.js`;
    script.onerror = () => reject(new Error('The editor could not be fetched.'));
    script.onload = () => {
      try {
        window.require.config({ paths: { vs: BASE } });
        window.require(['vs/editor/editor.main'], () => resolve(window.monaco), reject);
      } catch (err) {
        reject(err);
      }
    };
    document.head.appendChild(script);
  });
  // A failed load must not poison later attempts, for instance after the network returns.
  loading.catch(() => { loading = null; });
  return loading;
}

const mounted = new WeakMap();

// Replaces the element's own `value` with one backed by the editor's text. The element keeps
// its prototype accessor underneath, so removing this property restores the real textarea.
function proxyValue(textarea, editor) {
  Object.defineProperty(textarea, 'value', {
    configurable: true,
    get: () => editor.getValue(),
    set: next => {
      const text = String(next ?? '');
      if (editor.getValue() !== text) editor.setValue(text);
    }
  });
}

// Every key the editor sees is replayed on the textarea, so app.js's counters, its Enter
// handling and its Ctrl+V block all still run. A key app.js cancels is cancelled here too.
function forwardKeys(textarea, container, signal) {
  const inner = container.querySelector('textarea.inputarea');
  if (!inner) return;

  for (const type of ['keydown', 'keyup']) {
    inner.addEventListener(type, event => {
      const replay = new KeyboardEvent(type, {
        key: event.key, code: event.code, ctrlKey: event.ctrlKey, metaKey: event.metaKey,
        shiftKey: event.shiftKey, altKey: event.altKey, bubbles: false, cancelable: true
      });
      const allowed = textarea.dispatchEvent(replay);
      // app.js cancels Tab to insert spaces itself and cancels Ctrl+V to block pasting.
      // Tab is left to the editor, which indents properly; anything else it cancels is
      // cancelled here as well.
      if (!allowed && event.key !== 'Tab') event.preventDefault();
    }, { capture: true, signal });
  }

  blockInsertions(textarea, container, signal);
}

// Pasting and dropping text are blocked in the editor as firmly as they were on the
// textarea, and the textarea's own handler still runs, so an exam still records the
// attempt.
//
// These listeners go on `window`, in the capture phase, and that is the whole point of
// them. The editor does not handle pasting on its own input element, where a listener of
// ours could sit in front of it: it listens at the document, in capture, and stops the
// event there, reads the clipboard itself and inserts the text. preventDefault does not
// stop that, and neither does anything attached further down. `window` is the one place
// that runs earlier, so this is where the text is actually kept out.
//
// Each listener only acts on events inside this editor, and leaves the rest of the page
// alone — pasting into the search box, or anywhere else, still works.
function blockInsertions(textarea, container, signal) {
  // dragover too, because a drop the browser never offers cannot happen. That closes a
  // hole the plain textarea had as well: dragging text in was never blocked, and in an
  // exam dropping code in is pasting it.
  for (const type of ['paste', 'drop', 'dragover']) {
    window.addEventListener(type, event => {
      if (!container.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      if (type === 'paste') {
        // app.js decides what to say and, in an exam, records the attempt.
        textarea.dispatchEvent(new ClipboardEvent('paste', { bubbles: false, cancelable: true }));
      }
    }, { capture: true, signal });
  }
}

/**
 * Mounts the editor over a textarea. Returns the editor, or null if it could not be loaded,
 * in which case the textarea is left exactly as it was.
 */
export async function mountEditor(textarea, { language = 'python', readOnly = false } = {}) {
  if (!textarea) return null;

  // The page re-renders on every language change, so an editor left over from the previous
  // render is thrown away rather than stacked on top.
  const previous = mounted.get(textarea);
  if (previous) {
    previous.listeners.abort();
    previous.editor.dispose();
    previous.container.remove();
    delete textarea.value; // restores the real textarea's own accessor
    mounted.delete(textarea);
    textarea.style.removeProperty('display');
  }

  let monaco;
  try {
    monaco = await loadMonaco();
  } catch {
    return null; // no network, no CDN: the student keeps the textarea, and nothing is said
  }
  // The student may have navigated away while it loaded.
  if (!textarea.isConnected) return null;

  const container = document.createElement('div');
  container.className = 'monaco-host';
  container.style.cssText = 'position:absolute;inset:0;';
  const parent = textarea.parentElement;
  parent.style.position = parent.style.position || 'relative';
  parent.appendChild(container);

  const editor = monaco.editor.create(container, {
    value: textarea.value,
    language: monacoLanguage(language),
    theme: 'vs-dark',
    automaticLayout: true,
    fontSize: 13.5,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    renderWhitespace: 'selection',
    tabSize: 4,
    insertSpaces: true,
    readOnly,
    // The things a student actually wants from a real editor.
    quickSuggestions: { other: true, comments: false, strings: false },
    suggestOnTriggerCharacters: true,
    wordBasedSuggestions: 'currentDocument',
    bracketPairColorization: { enabled: true },
    autoClosingBrackets: 'languageDefined',
    formatOnType: true,
    // Nothing that would carry code in or out of the page.
    contextmenu: false,
    dragAndDrop: false,
    links: false
  });

  // Monaco's own paste command, so Ctrl+V and Shift+Insert do nothing inside the editor.
  for (const chord of [
    monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyV,
    monaco.KeyMod.Shift | monaco.KeyCode.Insert
  ]) {
    editor.addCommand(chord, () => {});
  }

  proxyValue(textarea, editor);
  textarea.style.display = 'none';
  textarea.dataset.monaco = 'on';

  // The custom line-number gutter beside the textarea would now be a second, wrong one.
  const gutter = parent.querySelector('.editor-line-numbers');
  if (gutter) gutter.style.display = 'none';

  editor.onDidChangeModelContent(() => {
    textarea.dispatchEvent(new Event('input', { bubbles: false }));
  });

  // One controller per mount, so that disposing this editor takes its window listeners
  // with it. The page rebuilds the editor on every language change, and without this each
  // one would leave three listeners behind for the life of the tab.
  const listeners = new AbortController();
  forwardKeys(textarea, container, listeners.signal);
  mounted.set(textarea, { editor, container, listeners });
  editor.focus();
  return editor;
}

// Switching language keeps the editor and changes only its colouring.
export function setEditorLanguage(textarea, language) {
  const entry = mounted.get(textarea);
  const monaco = window.monaco;
  if (entry && monaco?.editor) monaco.editor.setModelLanguage(entry.editor.getModel(), monacoLanguage(language));
}

// Which editor a textarea currently has, if any.
export function editorFor(textarea) {
  return mounted.get(textarea)?.editor || null;
}
