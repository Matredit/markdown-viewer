// Simple Dark Neutral Markdown Viewer using Showdown
(function () {
  'use strict';

  // Sample agent markdown content
  const DEFAULT_SAMPLE = `# Agent Workflow & Execution Plan

> System initialized. Worker pool ready with isolated task sandboxes.

## 1. System Architecture

\`\`\`mermaid
flowchart TD
    User([User Prompt]) --> Agent[Primary Agent]
    Agent --> Planner{Task Planner}
    
    Planner -->|Execute Tool| Sandbox[Tool Sandbox]
    Planner -->|Direct Response| Output([Final Result])
    
    Sandbox --> Results[(Execution Output)]
    Results --> Planner
\`\`\`

## 2. Interaction Sequence

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant Agent as Agent CLI
    participant LLM as Model Gateway
    participant Tool as Sandbox

    Dev->>Agent: Send task prompt
    Agent->>LLM: Stream prompt + tools
    LLM-->>Agent: Function call: run_command
    Agent->>Tool: Execute script
    Tool-->>Agent: Exit code 0 + stdout
    Agent->>LLM: Send execution output
    LLM-->>Agent: Final response
    Agent-->>Dev: Ready view
\`\`\`

## 3. Implementation Checklist

- [x] Configure Showdown with GFM tables and task lists
- [x] Style neutral dark theme with zero blue tint
- [x] Integrate Mermaid dark theme rendering
- [ ] Implement user custom snippet shortcuts

## 4. Parameter Specification

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| \`maxConcurrency\` | \`number\` | \`4\` | Max concurrent subagents |
| \`timeoutMs\` | \`number\` | \`10000\` | Process timeout limit |
| \`streamMode\` | \`boolean\` | \`true\` | Stream tokens directly |

## 5. Sample Script

\`\`\`bash
# Run local viewer
npm start
\`\`\`
`;

  // Configure Prism Autoloader path
  if (typeof window.Prism !== 'undefined' && window.Prism.plugins && window.Prism.plugins.autoloader) {
    window.Prism.plugins.autoloader.languages_path = 'vendor/prism-components/';
  }

  // Soft line breaks state (persisted in localStorage, defaults to true)
  let simpleLineBreaksEnabled = localStorage.getItem('markdown_viewer_breaks') !== 'false';

  // Initialize Marked Parser & GFM Extensions
  let markedReady = false;
  if (typeof window.marked !== 'undefined') {
    window.marked.use({
      gfm: true,
      breaks: simpleLineBreaksEnabled,
      renderer: {
        heading({ tokens, depth }) {
          const text = this.parser.parseInline(tokens);
          const slug = text.toLowerCase()
            .replace(/<[^>]*>/g, '')
            .replace(/[^\w\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-');
          return `<h${depth} id="${slug}">${text}</h${depth}>\n`;
        },
        link({ href, title, text }) {
          const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
          return `<a href="${href}"${titleAttr} target="_blank" rel="noopener noreferrer">${text}</a>`;
        },
        listitem(item) {
          const cls = item.task ? ' class="task-list-item"' : '';
          return `<li${cls}>${this.parser.parse(item.tokens)}</li>\n`;
        }
      }
    });
    markedReady = true;
  }

  // =========================================================================
  // System Theme Synchronization & Adaptive Mermaid Initialization
  // =========================================================================
  let mermaidReady = false;

  function isSystemDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function getMermaidConfig(isDark) {
    if (isDark) {
      return {
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'loose',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        themeVariables: {
          darkMode: true,
          background: '#161616',
          primaryColor: '#262626',
          primaryTextColor: '#e5e5e5',
          primaryBorderColor: '#444444',
          lineColor: '#777777',
          secondaryColor: '#202020',
          tertiaryColor: '#181818',
          mainBkg: '#222222',
          nodeBorder: '#444444',
          clusterBkg: '#1a1a1a',
          clusterBorder: '#333333',
          defaultLinkColor: '#777777',
          titleColor: '#e5e5e5',
          edgeLabelBackground: '#1e1e1e',
          actorBkg: '#222222',
          actorBorder: '#444444',
          actorTextColor: '#e5e5e5',
          signalColor: '#888888',
          signalTextColor: '#e5e5e5'
        }
      };
    } else {
      return {
        startOnLoad: false,
        theme: 'default',
        securityLevel: 'loose',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        themeVariables: {
          darkMode: false,
          background: '#ffffff',
          primaryColor: '#f4f4f5',
          primaryTextColor: '#18181b',
          primaryBorderColor: '#d4d4d8',
          lineColor: '#71717a',
          secondaryColor: '#e4e4e7',
          tertiaryColor: '#f4f4f5',
          mainBkg: '#ffffff',
          nodeBorder: '#d4d4d8',
          clusterBkg: '#f8f9fa',
          clusterBorder: '#e4e4e7',
          defaultLinkColor: '#71717a',
          titleColor: '#18181b',
          edgeLabelBackground: '#ffffff',
          actorBkg: '#ffffff',
          actorBorder: '#d4d4d8',
          actorTextColor: '#18181b',
          signalColor: '#71717a',
          signalTextColor: '#18181b'
        }
      };
    }
  }

  function applySystemTheme() {
    const isDark = isSystemDark();
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    if (typeof window.mermaid !== 'undefined') {
      try {
        window.mermaid.initialize(getMermaidConfig(isDark));
        mermaidReady = true;
      } catch (e) {
        console.error('Mermaid init error:', e);
      }
    }
  }

  // Initial theme application
  applySystemTheme();

  // Listen for OS/Browser theme changes and automatically adapt
  if (window.matchMedia) {
    const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      applySystemTheme();
      if (typeof renderMarkdown === 'function') {
        renderMarkdown();
      }
    };
    if (colorSchemeMedia.addEventListener) {
      colorSchemeMedia.addEventListener('change', handleSystemThemeChange);
    } else if (colorSchemeMedia.addListener) {
      colorSchemeMedia.addListener(handleSystemThemeChange);
    }
  }

  // DOM Elements
  const elements = {
    textarea: document.getElementById('markdown-input'),
    preview: document.getElementById('preview-content'),
    previewContainer: document.querySelector('.preview-content'),
    workspace: document.getElementById('workspace'),
    editorPane: document.getElementById('editor-pane'),
    splitDivider: document.getElementById('split-divider'),
    btnPaste: document.getElementById('btn-paste'),
    btnCopyMd: document.getElementById('btn-copy-md'),
    btnCopyHtml: document.getElementById('btn-copy-html'),
    btnGuide: document.getElementById('btn-guide'),
    btnNew: document.getElementById('btn-new'),
    btnSync: document.getElementById('btn-sync'),
    btnSample: document.getElementById('btn-sample'),
    btnBreaks: document.getElementById('btn-breaks'),
    modeBtns: document.querySelectorAll('.btn-mode'),
    statLines: document.getElementById('stat-lines'),
    statWords: document.getElementById('stat-words'),
    statChars: document.getElementById('stat-chars'),
    dropOverlay: document.getElementById('drop-overlay'),
    toastContainer: document.getElementById('toast-container'),
    zoomModal: document.getElementById('zoom-modal'),
    modalCanvas: document.getElementById('modal-canvas'),
    modalLabel: document.getElementById('zoom-label'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnZoomReset: document.getElementById('btn-zoom-reset'),
    btnDownloadSvg: document.getElementById('btn-download-svg'),
    viewport: document.getElementById('modal-viewport'),
    guideModal: document.getElementById('guide-modal'),
    btnCloseGuide: document.getElementById('btn-close-guide'),
    guideSearch: document.getElementById('guide-search')
  };

  let debounceTimer = null;
  let storageDebounceTimer = null;
  let pendingStorageContent = null;
  let renderCounter = 0;
  let currentSvg = '';
  let zoomScale = 1;
  let isPanning = false;
  let startX = 0, startY = 0, translateX = 0, translateY = 0;

  // LocalStorage debounced persistence (500ms debounce + flush on beforeunload/pagehide)
  function scheduleSaveContent(text) {
    pendingStorageContent = text;
    clearTimeout(storageDebounceTimer);
    storageDebounceTimer = setTimeout(() => {
      flushSaveContent();
    }, 500);
  }

  function flushSaveContent() {
    if (storageDebounceTimer) {
      clearTimeout(storageDebounceTimer);
      storageDebounceTimer = null;
    }
    if (pendingStorageContent !== null) {
      try {
        localStorage.setItem('markdown_viewer_content', pendingStorageContent);
      } catch (e) {
        console.warn('Failed to save to localStorage:', e);
      }
      pendingStorageContent = null;
    }
  }

  function saveContentImmediately(text) {
    if (storageDebounceTimer) {
      clearTimeout(storageDebounceTimer);
      storageDebounceTimer = null;
    }
    pendingStorageContent = null;
    try {
      if (text === null || text === undefined) {
        localStorage.removeItem('markdown_viewer_content');
      } else {
        localStorage.setItem('markdown_viewer_content', text);
      }
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  }

  // Sync scroll state (Option 2: Section & Heading Anchors)
  let syncScrollEnabled = localStorage.getItem('markdown_viewer_sync_scroll') !== 'false';
  let syncPairs = [];
  let activeScrollSource = null;
  let isSyncing = false;
  let syncRafId = null;

  // Initialize
  function init() {
    // Restore saved split width
    const savedSplit = localStorage.getItem('markdown_viewer_split_width');
    if (savedSplit && elements.editorPane) {
      elements.editorPane.style.width = savedSplit;
    }

    // Restore saved view mode
    const urlMode = new URLSearchParams(window.location.search).get('mode');
    const savedMode = urlMode || localStorage.getItem('markdown_viewer_mode') || 'split';
    setViewMode(savedMode);

    // Initial content (defaults to blank unless previously saved by user or ?sample=true)
    const urlSample = new URLSearchParams(window.location.search).get('sample');
    const savedContent = localStorage.getItem('markdown_viewer_content');
    let content = '';

    if (urlSample === 'true' || urlSample === '1') {
      content = DEFAULT_SAMPLE;
    } else if (savedContent !== null) {
      content = savedContent;
    }

    elements.textarea.value = content;
    updateStats(content);
    renderMarkdown(content);

    // Expose clean bridge for NotesManager and future refactoring
    window.MarkdownViewer = {
      getContent: () => elements.textarea.value,
      setContent: (val) => {
        elements.textarea.value = val;
        updateStats(val);
        saveContentImmediately(val);
        renderMarkdown(val);
      },
      flush: () => flushSaveContent(),
      showToast: (msg, duration, onUndo) => showToast(msg, duration, onUndo),
      render: (val) => renderMarkdown(val),
      startNewNote: () => handleNewNote(),
      handlePasteFreshDraft: () => handlePasteFreshDraft()
    };

    bindEvents();
    setupHotkeys();
    setupSyncScroll();

    updateBreaksButtonUI();

    if (new URLSearchParams(window.location.search).get('guide') === 'true') {
      openGuideModal();
    }
  }

  // Action Handlers
  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        showToast('Clipboard is empty');
        return;
      }

      const prevContent = elements.textarea.value;
      const prevActiveId = window.NotesManager ? window.NotesManager.activeNoteId : null;
      const prevActiveTitle = window.NotesManager ? window.NotesManager.activeNoteTitle : null;
      const wasDirty = window.NotesManager ? window.NotesManager.isDirty : false;

      elements.textarea.value = text;
      updateStats(text);
      saveContentImmediately(text);
      renderMarkdown(text);

      if (prevActiveId && window.NotesManager) {
        window.NotesManager.markDirty();
        showToast(`Pasted into "${prevActiveTitle}"`, null, async () => {
          elements.textarea.value = prevContent;
          updateStats(prevContent);
          saveContentImmediately(prevContent);
          renderMarkdown(prevContent);
          const note = await window.NotesManager.db.get(prevActiveId);
          if (note) {
            window.NotesManager.setActiveNote(note);
            if (wasDirty) window.NotesManager.markDirty();
          }
          showToast('Restored note');
        });
      } else {
        if (prevContent && prevContent.trim() && prevContent !== text) {
          showToast('Pasted from clipboard', null, () => {
            elements.textarea.value = prevContent;
            updateStats(prevContent);
            saveContentImmediately(prevContent);
            renderMarkdown(prevContent);
            showToast('Restored content');
          });
        } else {
          showToast('Pasted from clipboard');
        }
      }
    } catch (err) {
      showToast('Use Ctrl+V to paste');
    }
  }

  async function handlePasteFreshDraft() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        showToast('Clipboard is empty');
        return;
      }

      const prevContent = elements.textarea.value;
      const prevActiveId = window.NotesManager ? window.NotesManager.activeNoteId : null;
      const wasDirty = window.NotesManager ? window.NotesManager.isDirty : false;

      if (window.NotesManager) {
        window.NotesManager.unsetActiveNote();
      }

      elements.textarea.value = text;
      updateStats(text);
      saveContentImmediately(text);
      renderMarkdown(text);

      showToast('Pasted as fresh draft', null, async () => {
        elements.textarea.value = prevContent;
        updateStats(prevContent);
        saveContentImmediately(prevContent);
        renderMarkdown(prevContent);
        if (prevActiveId && window.NotesManager) {
          const note = await window.NotesManager.db.get(prevActiveId);
          if (note) {
            window.NotesManager.setActiveNote(note);
            if (wasDirty) window.NotesManager.markDirty();
          }
        }
        showToast('Restored previous note & content');
      });
    } catch (err) {
      showToast('Use Ctrl+V to paste');
    }
  }

  function handleNewNote() {
    const prevContent = elements.textarea.value;
    const prevActiveId = window.NotesManager ? window.NotesManager.activeNoteId : null;
    const wasDirty = window.NotesManager ? window.NotesManager.isDirty : false;

    if (!prevContent && !prevActiveId) {
      showToast('Started new note');
      return;
    }

    if (window.NotesManager) {
      window.NotesManager.unsetActiveNote();
    }
    elements.textarea.value = '';
    updateStats('');
    saveContentImmediately(null);
    renderMarkdown('');

    showToast('Started new note', null, async () => {
      elements.textarea.value = prevContent;
      updateStats(prevContent);
      saveContentImmediately(prevContent);
      renderMarkdown(prevContent);
      if (prevActiveId && window.NotesManager) {
        const note = await window.NotesManager.db.get(prevActiveId);
        if (note) {
          window.NotesManager.setActiveNote(note);
          if (wasDirty) window.NotesManager.markDirty();
        }
      }
      showToast('Restored note');
    });
  }

  function handleSample() {
    const prevContent = elements.textarea.value;
    const prevActiveId = window.NotesManager ? window.NotesManager.activeNoteId : null;
    const wasDirty = window.NotesManager ? window.NotesManager.isDirty : false;

    elements.textarea.value = DEFAULT_SAMPLE;
    updateStats(DEFAULT_SAMPLE);
    saveContentImmediately(DEFAULT_SAMPLE);
    renderMarkdown(DEFAULT_SAMPLE);

    if (window.NotesManager && prevActiveId) {
      window.NotesManager.markDirty();
    }

    showToast('Loaded sample', null, async () => {
      elements.textarea.value = prevContent;
      updateStats(prevContent);
      saveContentImmediately(prevContent);
      renderMarkdown(prevContent);
      if (prevActiveId && window.NotesManager) {
        const note = await window.NotesManager.db.get(prevActiveId);
        if (note) {
          window.NotesManager.setActiveNote(note);
          if (wasDirty) window.NotesManager.markDirty();
        }
      }
      showToast('Restored content');
    });
  }

  async function handleCopyHtml() {
    if (typeof window.marked === 'undefined') return;
    const html = convertMarkdownToHtml(elements.textarea.value);
    try {
      await navigator.clipboard.writeText(html);
      showToast('Copied HTML to clipboard');
    } catch (e) {
      showToast('Failed to copy');
    }
  }

  async function handleCopyMarkdown() {
    const md = elements.textarea.value;
    if (!md) {
      showToast('Nothing to copy');
      return;
    }
    try {
      await navigator.clipboard.writeText(md);
      showToast('Copied Markdown (Alt+C)');
    } catch (e) {
      showToast('Failed to copy');
    }
  }

  // Bind Events
  function bindEvents() {
    // Live typing with debounce (100ms render, 500ms localStorage save)
    elements.textarea.addEventListener('input', () => {
      const text = elements.textarea.value;
      updateStats(text);
      scheduleSaveContent(text);
      if (window.NotesManager) {
        window.NotesManager.markDirty();
      }

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        renderMarkdown(text);
      }, 100);
    });

    // Flush pending storage writes when closing/refreshing tab
    window.addEventListener('beforeunload', () => {
      flushSaveContent();
    });
    window.addEventListener('pagehide', () => {
      flushSaveContent();
    });

    elements.btnPaste.addEventListener('click', handlePaste);
    elements.btnCopyMd.addEventListener('click', handleCopyMarkdown);
    if (elements.btnNew) elements.btnNew.addEventListener('click', handleNewNote);
    elements.btnSample.addEventListener('click', handleSample);
    elements.btnCopyHtml.addEventListener('click', handleCopyHtml);

    if (elements.btnBreaks) {
      elements.btnBreaks.addEventListener('click', toggleSimpleLineBreaks);
    }

    // Image click to zoom
    elements.preview.addEventListener('click', (e) => {
      if (e.target.tagName === 'IMG' && !e.target.closest('.modal-content') && !e.target.closest('.mermaid-wrapper')) {
        openZoomModal(e.target.src, true);
      }
    });

    // View mode buttons
    elements.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        setViewMode(mode);
        localStorage.setItem('markdown_viewer_mode', mode);
      });
    });

    // Split pane resize
    setupSplitResize();

    // Drag and drop files
    setupDragAndDrop();

    // Zoom modal events
    setupModalEvents();
  }

  // Keyboard Shortcuts (Hotkeys)
  function setupHotkeys() {
    window.addEventListener('keydown', (e) => {
      // Don't trigger standard workspace hotkeys if any modal is open
      const hasActiveModal = elements.zoomModal.classList.contains('active') ||
        elements.guideModal.classList.contains('active') ||
        (document.getElementById('notes-modal') && document.getElementById('notes-modal').classList.contains('active')) ||
        (document.getElementById('save-modal') && document.getElementById('save-modal').classList.contains('active')) ||
        (document.getElementById('edit-note-modal') && document.getElementById('edit-note-modal').classList.contains('active'));

      if (hasActiveModal) return;

      // Check for Alt key shortcuts
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const key = e.key.toLowerCase();
        const code = e.code;

        // Paste as fresh draft: Alt+Shift+V or Shift+Alt+V
        if (e.shiftKey && (key === 'v' || code === 'KeyV')) {
          e.preventDefault();
          handlePasteFreshDraft();
          return;
        }

        // Copy Markdown: Alt+C (without shift)
        if (!e.shiftKey && (key === 'c' || code === 'KeyC')) {
          e.preventDefault();
          handleCopyMarkdown();
          return;
        }

        // Guide / Cheatsheet: Alt+/ or Alt+?
        if (key === '/' || key === '?' || code === 'Slash') {
          e.preventDefault();
          if (elements.guideModal.classList.contains('active')) {
            closeGuideModal();
          } else {
            openGuideModal();
          }
          return;
        }

        // For other keys, ignore if Shift is held down
        if (e.shiftKey) return;

        // Alt+N: New note
        if (key === 'n' || code === 'KeyN') {
          e.preventDefault();
          handleNewNote();
          return;
        }

        // Alt+1: Split mode
        if (key === '1' || code === 'Digit1') {
          e.preventDefault();
          setViewMode('split');
          localStorage.setItem('markdown_viewer_mode', 'split');
          showToast('View: Split (Alt+1)');
        }
        // Alt+2: Preview mode
        else if (key === '2' || code === 'Digit2') {
          e.preventDefault();
          setViewMode('preview');
          localStorage.setItem('markdown_viewer_mode', 'preview');
          showToast('View: Preview (Alt+2)');
        }
        // Alt+3: Editor mode
        else if (key === '3' || code === 'Digit3') {
          e.preventDefault();
          setViewMode('editor');
          localStorage.setItem('markdown_viewer_mode', 'editor');
          showToast('View: Editor (Alt+3)');
        }
        // Alt+V: Paste from clipboard
        else if (key === 'v' || code === 'KeyV') {
          e.preventDefault();
          handlePaste();
        }
        // Alt+T: Sample template
        else if (key === 't' || code === 'KeyT') {
          e.preventDefault();
          handleSample();
        }
        // Alt+H: Copy HTML
        else if (key === 'h' || code === 'KeyH') {
          e.preventDefault();
          handleCopyHtml();
        }
        // Alt+X: Toggle sync scroll
        else if (key === 'x' || code === 'KeyX') {
          e.preventDefault();
          toggleSyncScroll();
        }
        // Alt+B: Toggle soft line breaks
        else if (key === 'b' || code === 'KeyB') {
          e.preventDefault();
          toggleSimpleLineBreaks();
        }
      }
    });
  }

  // Set View Mode: 'split' | 'preview' | 'editor'
  function setViewMode(mode) {
    elements.modeBtns.forEach(b => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });

    elements.workspace.classList.remove('preview-only', 'editor-only');
    if (mode === 'preview') {
      elements.workspace.classList.add('preview-only');
      if (elements.btnSync) elements.btnSync.style.display = 'none';
    } else if (mode === 'editor') {
      elements.workspace.classList.add('editor-only');
      if (elements.btnSync) elements.btnSync.style.display = 'none';
    } else {
      if (elements.btnSync) elements.btnSync.style.display = '';
      setTimeout(buildSyncAnchors, 60);
    }
  }

  // Helper to convert markdown to HTML with LaTeX math protection & KaTeX rendering
  function convertMarkdownToHtml(markdown) {
    if (typeof window.marked === 'undefined') return '';
    if (!markdown || !markdown.trim()) return '';

    let textToParse = markdown;
    const codeBlocks = [];
    const mathItems = [];

    // 1. Protect fenced code blocks (```...``` and ~~~...~~~) from math regex scanning
    textToParse = textToParse.replace(/(^|\n)( {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\s*\3 *(?:\n|$))/g, (match, prefix, block) => {
      const idx = codeBlocks.length;
      codeBlocks.push(block);
      return `${prefix}§§CODEBLOCK_${idx}§§\n`;
    });

    // 2. Protect inline code spans (`...`) from math regex scanning
    textToParse = textToParse.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (match) => {
      const idx = codeBlocks.length;
      codeBlocks.push(match);
      return `§§CODEBLOCK_${idx}§§`;
    });

    // 3. Protect block math $$...$$
    textToParse = textToParse.replace(/\$\$([\s\S]*?)\$\$/g, (match, formula) => {
      const idx = mathItems.length;
      mathItems.push({ formula: formula.trim(), display: true });
      return `\n\n<div data-katex-block="${idx}"></div>\n\n`;
    });

    // 4. Protect inline math $...$ (strictly single-line, no \n, no inner $, no currency digits)
    textToParse = textToParse.replace(/(^|[^\\])\$([^\s$\d\n](?:[^$\n]*?[^\s$\n])?)\$/g, (match, prefix, formula) => {
      const idx = mathItems.length;
      mathItems.push({ formula: formula.trim(), display: false });
      return `${prefix}<span data-katex-inline="${idx}"></span>`;
    });

    // 5. Restore code blocks & inline code spans before Marked parses the markdown
    textToParse = textToParse.replace(/§§CODEBLOCK_(\d+)§§/g, (match, idx) => {
      return codeBlocks[Number(idx)];
    });

    let html = window.marked.parse(textToParse);

    // 3. Render math with KaTeX if available
    if (typeof window.katex !== 'undefined') {
      html = html.replace(/<div data-katex-block="(\d+)"><\/div>/g, (m, idx) => {
        const item = mathItems[Number(idx)];
        if (!item) return m;
        try {
          return window.katex.renderToString(item.formula, { displayMode: true, throwOnError: false });
        } catch (e) {
          return `<div class="katex-error">$$${item.formula}$$</div>`;
        }
      });

      html = html.replace(/<span data-katex-inline="(\d+)"><\/span>/g, (m, idx) => {
        const item = mathItems[Number(idx)];
        if (!item) return m;
        try {
          return window.katex.renderToString(item.formula, { displayMode: false, throwOnError: false });
        } catch (e) {
          return `<span class="katex-error">$${item.formula}$</span>`;
        }
      });
    } else {
      html = html.replace(/<div data-katex-block="(\d+)"><\/div>/g, (m, idx) => `$$${mathItems[Number(idx)]?.formula || ''}$$`);
      html = html.replace(/<span data-katex-inline="(\d+)"><\/span>/g, (m, idx) => `$${mathItems[Number(idx)]?.formula || ''}$`);
    }

    return html;
  }

  // Process Code Blocks (Toolbar, Language Badge, Copy & Word Wrap)
  function processCodeBlocks(container) {
    const codeElements = Array.from(container.querySelectorAll('pre > code'));

    for (const codeEl of codeElements) {
      if (codeEl.classList.contains('mermaid') || codeEl.classList.contains('language-mermaid')) {
        continue;
      }

      const preEl = codeEl.tagName.toLowerCase() === 'pre' ? codeEl : codeEl.closest('pre');
      if (!preEl || preEl.dataset.enhanced === 'true') continue;
      preEl.dataset.enhanced = 'true';

      // Detect language from class (e.g. language-tsx -> TSX)
      let lang = 'CODE';
      const langMatch = Array.from(codeEl.classList).find(c => c.startsWith('language-') || c.startsWith('lang-'));
      if (langMatch) {
        lang = langMatch.replace(/^language-|^lang-/, '').toUpperCase();
      } else if (codeEl.className) {
        const first = codeEl.className.trim().split(/\s+/)[0];
        if (first && !first.startsWith('code-')) lang = first.toUpperCase();
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'code-block-wrapper';

      const header = document.createElement('div');
      header.className = 'code-block-header';
      header.innerHTML = `
        <span class="code-lang-label">${escapeHtml(lang)}</span>
        <div class="code-actions">
          <button type="button" class="btn-code-action btn-code-wrap" title="Toggle word wrap (no horizontal scroll)">Wrap</button>
          <button type="button" class="btn-code-action btn-code-copy" title="Copy code to clipboard">Copy</button>
        </div>
      `;

      preEl.parentNode.insertBefore(wrapper, preEl);
      wrapper.appendChild(header);
      wrapper.appendChild(preEl);

      const btnWrap = header.querySelector('.btn-code-wrap');
      btnWrap.addEventListener('click', (e) => {
        e.stopPropagation();
        const isWrapped = wrapper.classList.toggle('word-wrap');
        btnWrap.classList.toggle('active', isWrapped);
        buildSyncAnchors();
      });

      const btnCopy = header.querySelector('.btn-code-copy');
      btnCopy.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(codeEl.textContent);
          btnCopy.textContent = '✓ Copied';
          btnCopy.classList.add('copied');
          setTimeout(() => {
            btnCopy.textContent = 'Copy';
            btnCopy.classList.remove('copied');
          }, 1500);
        } catch (err) {
          showToast('Failed to copy code');
        }
      });
    }
  }

  // Render Markdown using Marked + KaTeX + Prism + Mermaid
  async function renderMarkdown(markdown) {
    if (typeof window.marked === 'undefined') {
      elements.preview.innerHTML = '<p style="color:#ef4444;">Marked library not loaded.</p>';
      return;
    }

    if (!markdown || !markdown.trim()) {
      syncPairs = [];
      elements.preview.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">✍️</div>
          <div class="empty-state-title">Ready for Markdown</div>
          <div class="empty-state-desc">Paste text from your agent on the left or press <kbd>Alt+T</kbd> to load sample.</div>
        </div>
      `;
      return;
    }

    // 1. Convert markdown to HTML via Showdown with KaTeX math rendering
    const html = convertMarkdownToHtml(markdown);
    elements.preview.innerHTML = html;

    // 2. Syntax highlighting with Prism (exclude mermaid)
    if (typeof window.Prism !== 'undefined') {
      elements.preview.querySelectorAll('pre > code').forEach(code => {
        if (!code.classList.contains('mermaid') && !code.classList.contains('language-mermaid')) {
          try {
            window.Prism.highlightElement(code);
          } catch (e) {}
        }
      });
    }

    // 3. Process Code Blocks (Toolbar, Language Badge, Copy & Word Wrap)
    processCodeBlocks(elements.preview);

    // 4. Process Mermaid Diagrams
    await processMermaidDiagrams(elements.preview);

    // 5. Update sync scroll anchors
    buildSyncAnchors();
  }

  // Process Mermaid Blocks
  async function processMermaidDiagrams(container) {
    if (!mermaidReady || !window.mermaid || !window.mermaid.render) return;

    const selector = 'pre > code.mermaid, pre > code.language-mermaid, pre.mermaid';
    const elementsList = Array.from(container.querySelectorAll(selector));

    for (const codeEl of elementsList) {
      const preEl = codeEl.tagName.toLowerCase() === 'pre' ? codeEl : codeEl.closest('pre');
      if (!preEl || preEl.dataset.processed === 'true') continue;

      const rawCode = codeEl.textContent.trim();
      if (!rawCode) continue;

      preEl.dataset.processed = 'true';

      // Create diagram wrapper
      const wrapper = document.createElement('div');
      wrapper.className = 'mermaid-wrapper';

      const toolbar = document.createElement('div');
      toolbar.className = 'mermaid-toolbar';
      toolbar.innerHTML = `
        <span class="mermaid-label">Diagram</span>
        <div class="mermaid-actions">
          <button type="button" class="btn-diagram-tool btn-toggle-code" title="Toggle Code / Diagram">Code</button>
          <button type="button" class="btn-diagram-tool btn-copy-svg" title="Copy Diagram SVG">Copy SVG</button>
          <button type="button" class="btn-diagram-tool btn-zoom-diagram" title="Inspect & Zoom">Zoom</button>
        </div>
      `;

      const renderArea = document.createElement('div');
      renderArea.className = 'mermaid-render-area';

      preEl.classList.add('mermaid-raw-code');
      preEl.style.display = 'none';

      wrapper.appendChild(toolbar);
      wrapper.appendChild(renderArea);

      preEl.parentNode.insertBefore(wrapper, preEl);
      wrapper.appendChild(preEl);

      // Toggle code/diagram
      const btnToggle = toolbar.querySelector('.btn-toggle-code');
      btnToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const codeHidden = preEl.style.display === 'none';
        if (codeHidden) {
          preEl.style.display = 'block';
          renderArea.style.display = 'none';
          btnToggle.classList.add('active');
        } else {
          preEl.style.display = 'none';
          renderArea.style.display = 'flex';
          btnToggle.classList.remove('active');
        }
      });

      // Render SVG
      renderCounter++;
      const id = `mermaid-svg-${Date.now()}-${renderCounter}`;

      try {
        const res = await window.mermaid.render(id, rawCode);
        const svg = res.svg || '';
        renderArea.innerHTML = svg;

        // Copy SVG button
        const btnCopy = toolbar.querySelector('.btn-copy-svg');
        btnCopy.addEventListener('click', async (e) => {
          e.stopPropagation();
          try {
            await navigator.clipboard.writeText(svg);
            btnCopy.textContent = 'Copied!';
            setTimeout(() => { btnCopy.textContent = 'Copy SVG'; }, 1800);
          } catch (err) {
            console.error(err);
          }
        });

        // Zoom button
        const btnZoom = toolbar.querySelector('.btn-zoom-diagram');
        btnZoom.addEventListener('click', (e) => {
          e.stopPropagation();
          openZoomModal(svg);
        });

      } catch (err) {
        // Clean up temporary DOM artifacts if any
        const tempEl = document.getElementById(id) || document.getElementById('d' + id);
        if (tempEl && tempEl.parentNode) tempEl.parentNode.removeChild(tempEl);

        renderArea.innerHTML = `
          <div class="mermaid-error-notice">
            <strong>Mermaid Syntax Notice</strong>
            <div class="mermaid-error-msg">${escapeHtml(err.message || 'Syntax error')}</div>
          </div>
        `;
        preEl.style.display = 'block';
        btnToggle.classList.add('active');
      }
    }
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Modal Events (Zoom & Guide)
  function setupModalEvents() {
    // Zoom Modal
    elements.btnCloseModal.addEventListener('click', closeZoomModal);

    elements.zoomModal.addEventListener('click', (e) => {
      if (e.target === elements.zoomModal) closeZoomModal();
    });

    // Guide Modal
    elements.btnGuide?.addEventListener('click', openGuideModal);
    elements.btnCloseGuide?.addEventListener('click', closeGuideModal);

    elements.guideModal?.addEventListener('click', (e) => {
      if (e.target === elements.guideModal) closeGuideModal();
    });

    elements.guideSearch?.addEventListener('input', () => {
      filterGuide(elements.guideSearch.value);
    });

    // Copy syntax snippets in guide
    document.querySelectorAll('.btn-copy-syntax').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const text = btn.dataset.copy;
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          const orig = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = orig; }, 1400);
          showToast('Copied snippet to clipboard');
        } catch (err) {
          console.error(err);
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (elements.guideModal.classList.contains('active')) {
          closeGuideModal();
        } else if (elements.zoomModal.classList.contains('active')) {
          closeZoomModal();
        }
      } else if (elements.zoomModal.classList.contains('active')) {
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          zoomScale = Math.min(zoomScale * 1.25, 5);
          updateTransform();
        } else if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          zoomScale = Math.max(zoomScale / 1.25, 0.2);
          updateTransform();
        } else if (e.key === '0') {
          e.preventDefault();
          zoomScale = 1;
          translateX = 0;
          translateY = 0;
          updateTransform();
        }
      }
    });

    function updateTransform() {
      elements.modalCanvas.style.transform = `translate(${translateX}px, ${translateY}px) scale(${zoomScale})`;
      elements.modalLabel.textContent = `${Math.round(zoomScale * 100)}%`;
    }

    elements.btnZoomIn.addEventListener('click', () => {
      zoomScale = Math.min(zoomScale * 1.25, 5);
      updateTransform();
    });

    elements.btnZoomOut.addEventListener('click', () => {
      zoomScale = Math.max(zoomScale / 1.25, 0.2);
      updateTransform();
    });

    elements.btnZoomReset.addEventListener('click', () => {
      zoomScale = 1;
      translateX = 0;
      translateY = 0;
      updateTransform();
    });

    elements.btnDownloadSvg.addEventListener('click', () => {
      if (!currentSvg) return;
      const blob = new Blob([currentSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `diagram-${Date.now()}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });

    // Mouse drag to pan
    elements.viewport.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      isPanning = true;
      startX = e.clientX - translateX;
      startY = e.clientY - translateY;
      elements.viewport.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      if (!isPanning) return;
      translateX = e.clientX - startX;
      translateY = e.clientY - startY;
      updateTransform();
    });

    window.addEventListener('mouseup', () => {
      if (isPanning) {
        isPanning = false;
        elements.viewport.style.cursor = 'grab';
      }
    });

    // Scrollwheel to zoom
    elements.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.15 : 0.85;
      zoomScale = Math.min(Math.max(zoomScale * delta, 0.2), 5);
      updateTransform();
    }, { passive: false });
  }

  function openZoomModal(content, isImage = false) {
    if (isImage) {
      currentSvg = '';
      if (elements.btnDownloadSvg) elements.btnDownloadSvg.style.display = 'none';
      elements.modalCanvas.innerHTML = `<img src="${content}" alt="Image preview" style="max-width:none; max-height:none; user-select:none; pointer-events:none; border-radius:4px; box-shadow: 0 10px 40px rgba(0,0,0,0.6);" />`;
    } else {
      if (elements.btnDownloadSvg) elements.btnDownloadSvg.style.display = '';
      currentSvg = content;
      elements.modalCanvas.innerHTML = content;

      const svgEl = elements.modalCanvas.querySelector('svg');
      if (svgEl) {
        // Clear restrictive inline max-width so zoom modal can control sizing
        svgEl.style.maxWidth = '';
        svgEl.style.minWidth = '';

        // Ensure explicit width & height attributes from viewBox so flexbox calculates intrinsic dimensions
        let vbWidth = 0;
        let vbHeight = 0;
        if (svgEl.viewBox && svgEl.viewBox.baseVal && svgEl.viewBox.baseVal.width > 0) {
          vbWidth = svgEl.viewBox.baseVal.width;
          vbHeight = svgEl.viewBox.baseVal.height;
        } else {
          const vb = svgEl.getAttribute('viewBox');
          if (vb) {
            const parts = vb.trim().split(/[\s,]+/).map(Number);
            if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
              vbWidth = parts[2];
              vbHeight = parts[3];
            }
          }
        }
        if (vbWidth > 0 && vbHeight > 0) {
          svgEl.setAttribute('width', vbWidth);
          svgEl.setAttribute('height', vbHeight);
        }
      }
    }

    zoomScale = 1;
    translateX = 0;
    translateY = 0;
    elements.modalCanvas.style.transform = 'translate(0px, 0px) scale(1)';
    elements.modalLabel.textContent = '100%';
    elements.zoomModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeZoomModal() {
    elements.zoomModal.classList.remove('active');
    document.body.style.overflow = '';
    elements.modalCanvas.innerHTML = '';
    if (elements.btnDownloadSvg) elements.btnDownloadSvg.style.display = '';
  }

  // Guide Modal Controls
  function openGuideModal() {
    elements.guideModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    elements.guideSearch.value = '';
    filterGuide('');
    setTimeout(() => elements.guideSearch.focus(), 60);
  }

  function closeGuideModal() {
    elements.guideModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function filterGuide(query) {
    const q = (query || '').trim().toLowerCase();
    const cards = elements.guideModal.querySelectorAll('.pitfall-card, .syntax-card');
    cards.forEach(card => {
      const text = card.textContent.toLowerCase();
      const tags = (card.dataset.tags || '').toLowerCase();
      const matches = !q || text.includes(q) || tags.includes(q);
      card.style.display = matches ? 'flex' : 'none';
    });
  }

  // Split resize
  function setupSplitResize() {
    let isDragging = false;

    elements.splitDivider.addEventListener('mousedown', () => {
      isDragging = true;
      elements.splitDivider.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const containerWidth = elements.workspace.getBoundingClientRect().width;
      const newWidth = Math.max(260, Math.min(e.clientX, containerWidth - 280));
      elements.editorPane.style.width = `${newWidth}px`;
    });

    window.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        elements.splitDivider.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        localStorage.setItem('markdown_viewer_split_width', elements.editorPane.style.width);
        buildSyncAnchors();
      }
    });
  }


  // ==========================================
  // Synchronized Scrolling (Accurate Block & Line Measurement)
  // ==========================================
  function buildSyncAnchors() {
    if (!elements.textarea || !elements.previewContainer || !elements.preview) return;

    const text = elements.textarea.value;
    if (!text || !text.trim()) {
      syncPairs = [];
      return;
    }

    const lines = text.split('\n');
    const cs = window.getComputedStyle(elements.textarea);

    // 1. Measure exact line pixel positions using a hidden mirror div
    // This perfectly accounts for font metrics, paddings, and soft-wrapped lines.
    const mirror = document.createElement('div');
    mirror.style.position = 'absolute';
    mirror.style.top = '-9999px';
    mirror.style.left = '-9999px';
    mirror.style.visibility = 'hidden';
    mirror.style.pointerEvents = 'none';
    mirror.style.boxSizing = cs.boxSizing;
    mirror.style.width = elements.textarea.clientWidth + 'px';
    mirror.style.padding = cs.padding;
    mirror.style.border = cs.border;
    mirror.style.fontFamily = cs.fontFamily;
    mirror.style.fontSize = cs.fontSize;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordBreak = 'break-word';
    mirror.style.tabSize = cs.tabSize;

    let mirrorHtml = '';
    for (let i = 0; i < lines.length; i++) {
      const escaped = lines[i] ? lines[i].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '&nbsp;';
      mirrorHtml += '<span id="sync-l-' + i + '">' + escaped + '</span>\n';
    }
    mirror.innerHTML = mirrorHtml;
    document.body.appendChild(mirror);

    const paddingTop = parseFloat(cs.paddingTop) || 0;
    const lineTops = new Float32Array(lines.length);
    for (let i = 0; i < lines.length; i++) {
      const el = document.getElementById('sync-l-' + i);
      lineTops[i] = el ? Math.max(0, el.offsetTop - paddingTop) : 0;
    }
    document.body.removeChild(mirror);

    // 2. Identify rich block elements in markdown (headings, code/diagrams, tables, lists, quotes, paragraphs)
    const mdBlocks = [];
    let inCode = false;
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('```')) {
        if (!inCode) {
          mdBlocks.push({ type: 'code', line: idx, text: trimmed });
        }
        inCode = !inCode;
        return;
      }
      if (inCode) return;

      if (/^#{1,6}\s+/.test(trimmed)) {
        const level = trimmed.match(/^#{1,6}/)[0].length;
        mdBlocks.push({ type: 'heading', level, line: idx, text: trimmed.replace(/^#{1,6}\s+/, '').trim() });
      } else if (/^(?:---|\*\*\*|___)\s*$/.test(trimmed)) {
        mdBlocks.push({ type: 'hr', line: idx, text: '---' });
      } else if (/^\|.+\|\s*$/.test(trimmed)) {
        if (idx === 0 || !/^\|.+\|\s*$/.test(lines[idx - 1].trim())) {
          mdBlocks.push({ type: 'table', line: idx, text: 'table' });
        }
      } else if (/^\s*([*+-]|\d+\.)\s+/.test(line)) {
        mdBlocks.push({ type: 'li', line: idx, text: trimmed.slice(0, 40) });
      } else if (/^>\s+/.test(trimmed)) {
        if (idx === 0 || !/^>\s+/.test(lines[idx - 1].trim())) {
          mdBlocks.push({ type: 'quote', line: idx, text: trimmed.slice(0, 40) });
        }
      } else if (trimmed.length > 0 && (idx === 0 || lines[idx - 1].trim().length === 0)) {
        mdBlocks.push({ type: 'p', line: idx, text: trimmed.slice(0, 40) });
      }
    });

    // 3. Match with preview block elements
    const previewBlocks = Array.from(elements.preview.querySelectorAll(
      'h1, h2, h3, h4, h5, h6, hr, table, pre, .mermaid-wrapper, blockquote, ul > li, ol > li, p'
    )).filter(el => {
      if (el.closest('.mermaid-wrapper') && !el.classList.contains('mermaid-wrapper')) return false;
      if (el.tagName === 'P' && !el.textContent.trim()) return false;
      return true;
    });

    const maxEditor = Math.max(1, elements.textarea.scrollHeight - elements.textarea.clientHeight);
    const maxPreview = Math.max(1, elements.previewContainer.scrollHeight - elements.previewContainer.clientHeight);
    const cRect = elements.previewContainer.getBoundingClientRect();
    const cScrollTop = elements.previewContainer.scrollTop;

    const rawPairs = [
      { editorOffset: 0, previewOffset: 0 }
    ];

    let pSearchIdx = 0;
    mdBlocks.forEach((mb) => {
      const eTop = lineTops[mb.line];

      let foundIdx = -1;
      for (let pi = pSearchIdx; pi < Math.min(pSearchIdx + 6, previewBlocks.length); pi++) {
        const pEl = previewBlocks[pi];
        const pTag = pEl.tagName.toLowerCase();

        let matches = false;
        if (mb.type === 'heading' && pTag === 'h' + mb.level) matches = true;
        else if (mb.type === 'hr' && pTag === 'hr') matches = true;
        else if (mb.type === 'table' && pTag === 'table') matches = true;
        else if (mb.type === 'code' && (pTag === 'pre' || pEl.classList.contains('mermaid-wrapper'))) matches = true;
        else if (mb.type === 'li' && pTag === 'li') matches = true;
        else if (mb.type === 'quote' && pTag === 'blockquote') matches = true;
        else if (mb.type === 'p' && pTag === 'p') matches = true;

        if (matches) {
          foundIdx = pi;
          break;
        }
      }

      if (foundIdx !== -1) {
        const pEl = previewBlocks[foundIdx];
        const pRect = pEl.getBoundingClientRect();
        const pTop = Math.max(0, pRect.top - cRect.top + cScrollTop);

        rawPairs.push({
          editorOffset: Math.min(maxEditor, Math.max(0, Math.round(eTop))),
          previewOffset: Math.min(maxPreview, Math.max(0, Math.round(pTop)))
        });
        pSearchIdx = foundIdx + 1;
      }
    });

    rawPairs.push({ editorOffset: maxEditor, previewOffset: maxPreview });
    rawPairs.sort((a, b) => a.editorOffset - b.editorOffset);

    // Filter to ensure strictly monotonic non-decreasing progression
    const clean = [rawPairs[0]];
    for (let i = 1; i < rawPairs.length; i++) {
      const curr = rawPairs[i];
      const prev = clean[clean.length - 1];
      if (curr.editorOffset >= prev.editorOffset && curr.previewOffset >= prev.previewOffset) {
        if (curr.editorOffset === prev.editorOffset && curr.previewOffset === prev.previewOffset) continue;
        clean.push(curr);
      }
    }

    if (clean[clean.length - 1].editorOffset !== maxEditor || clean[clean.length - 1].previewOffset !== maxPreview) {
      clean.push({ editorOffset: maxEditor, previewOffset: maxPreview });
    }

    syncPairs = clean;
  }

  function getSyncTarget(sourcePos, sourceKey, targetKey) {
    if (!syncPairs || syncPairs.length === 0) return 0;
    if (sourcePos <= syncPairs[0][sourceKey]) return syncPairs[0][targetKey];
    const last = syncPairs[syncPairs.length - 1];
    if (sourcePos >= last[sourceKey]) return last[targetKey];

    for (let i = 0; i < syncPairs.length - 1; i++) {
      const a = syncPairs[i];
      const b = syncPairs[i + 1];
      if (sourcePos >= a[sourceKey] && sourcePos <= b[sourceKey]) {
        const span = b[sourceKey] - a[sourceKey];
        if (span <= 0) return a[targetKey];
        const ratio = (sourcePos - a[sourceKey]) / span;
        return Math.round(a[targetKey] + ratio * (b[targetKey] - a[targetKey]));
      }
    }
    return last[targetKey];
  }

  function setupSyncScroll() {
    if (!elements.textarea || !elements.previewContainer) return;

    // Track which pane is actively driven by user
    elements.textarea.addEventListener('mouseenter', () => { activeScrollSource = 'editor'; });
    elements.previewContainer.addEventListener('mouseenter', () => { activeScrollSource = 'preview'; });

    elements.textarea.addEventListener('pointerdown', () => { activeScrollSource = 'editor'; });
    elements.previewContainer.addEventListener('pointerdown', () => { activeScrollSource = 'preview'; });

    elements.textarea.addEventListener('wheel', () => { activeScrollSource = 'editor'; }, { passive: true });
    elements.previewContainer.addEventListener('wheel', () => { activeScrollSource = 'preview'; }, { passive: true });

    elements.textarea.addEventListener('touchstart', () => { activeScrollSource = 'editor'; }, { passive: true });
    elements.previewContainer.addEventListener('touchstart', () => { activeScrollSource = 'preview'; }, { passive: true });

    // Editor scroll -> syncs Preview
    elements.textarea.addEventListener('scroll', () => {
      if (!syncScrollEnabled || isSyncing || activeScrollSource === 'preview') return;
      if (syncRafId) cancelAnimationFrame(syncRafId);
      syncRafId = requestAnimationFrame(() => {
        isSyncing = true;
        const target = getSyncTarget(elements.textarea.scrollTop, 'editorOffset', 'previewOffset');
        elements.previewContainer.scrollTop = target;
        requestAnimationFrame(() => { isSyncing = false; });
      });
    }, { passive: true });

    // Preview scroll -> syncs Editor
    elements.previewContainer.addEventListener('scroll', () => {
      if (!syncScrollEnabled || isSyncing || activeScrollSource === 'editor') return;
      if (syncRafId) cancelAnimationFrame(syncRafId);
      syncRafId = requestAnimationFrame(() => {
        isSyncing = true;
        const target = getSyncTarget(elements.previewContainer.scrollTop, 'previewOffset', 'editorOffset');
        elements.textarea.scrollTop = target;
        requestAnimationFrame(() => { isSyncing = false; });
      });
    }, { passive: true });

    window.addEventListener('resize', () => {
      buildSyncAnchors();
    });

    elements.btnSync?.addEventListener('click', toggleSyncScroll);
    updateSyncButtonUI();
  }

  function toggleSyncScroll() {
    syncScrollEnabled = !syncScrollEnabled;
    localStorage.setItem('markdown_viewer_sync_scroll', syncScrollEnabled);
    updateSyncButtonUI();
    showToast(syncScrollEnabled ? 'Sync Scroll: Enabled (Alt+X)' : 'Sync Scroll: Disabled (Alt+X)');
  }

  function updateSyncButtonUI() {
    if (!elements.btnSync) return;
    if (syncScrollEnabled) {
      elements.btnSync.classList.add('active');
      elements.btnSync.title = 'Synchronized scrolling is ON in Split view (Alt+X)';
    } else {
      elements.btnSync.classList.remove('active');
      elements.btnSync.title = 'Synchronized scrolling is OFF (Alt+X)';
    }
  }

  function toggleSimpleLineBreaks() {
    simpleLineBreaksEnabled = !simpleLineBreaksEnabled;
    localStorage.setItem('markdown_viewer_breaks', simpleLineBreaksEnabled);
    if (typeof window.marked !== 'undefined') {
      window.marked.setOptions({ breaks: simpleLineBreaksEnabled });
    }
    updateBreaksButtonUI();
    showToast(simpleLineBreaksEnabled ? 'Line breaks: Soft (Alt+B)' : 'Line breaks: Strict (Alt+B)');
    renderMarkdown(elements.textarea.value);
  }

  function updateBreaksButtonUI() {
    if (!elements.btnBreaks) return;
    elements.btnBreaks.classList.toggle('active', simpleLineBreaksEnabled);
    elements.btnBreaks.title = simpleLineBreaksEnabled
      ? 'Soft line breaks enabled (convert single newlines to <br>) (Alt+B)'
      : 'Strict line breaks enabled (CommonMark standard) (Alt+B)';
  }

  // Drag and drop
  function setupDragAndDrop() {
    let counter = 0;
    window.addEventListener('dragenter', (e) => {
      e.preventDefault();
      counter++;
      elements.dropOverlay.classList.add('active');
    });

    window.addEventListener('dragleave', (e) => {
      e.preventDefault();
      counter--;
      if (counter <= 0) {
        elements.dropOverlay.classList.remove('active');
        counter = 0;
      }
    });

    window.addEventListener('dragover', (e) => e.preventDefault());

    window.addEventListener('drop', (e) => {
      e.preventDefault();
      counter = 0;
      elements.dropOverlay.classList.remove('active');

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];
        const reader = new FileReader();
        reader.onload = (evt) => {
          elements.textarea.value = evt.target.result;
          updateStats(evt.target.result);
          saveContentImmediately(evt.target.result);
          renderMarkdown(evt.target.result);
          showToast(`Opened ${file.name}`);
        };
        reader.readAsText(file);
      }
    });
  }

  // Stats
  function updateStats(text) {
    const lines = text ? text.split('\n').length : 0;
    const words = text ? (text.trim().match(/\S+/g) || []).length : 0;
    const chars = text ? text.length : 0;

    elements.statLines.textContent = lines.toLocaleString();
    elements.statWords.textContent = words.toLocaleString();
    elements.statChars.textContent = chars.toLocaleString();
  }

  // Toast
  const TOAST_DURATION_DEFAULT = 2000;
  const TOAST_DURATION_UNDO = 6000;

  function showToast(message, duration = null, onUndo = null) {
    const finalDuration = duration !== null ? duration : (onUndo ? TOAST_DURATION_UNDO : TOAST_DURATION_DEFAULT);
    const toast = document.createElement('div');
    toast.className = 'toast';

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    if (onUndo) {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = 'Undo';
      undoBtn.onclick = (e) => {
        e.stopPropagation();
        onUndo();
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      };
      toast.appendChild(undoBtn);
    }

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 200);
    }, finalDuration);
  }

  // Run on ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
