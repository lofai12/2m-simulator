import { dt } from '../../desktop/desktop-i18n';
import type { VirtualFileFolder, VirtualFileItem } from '../../desktop/desktop-types';
import { i18n } from '../../i18n';
import { escapeHtml } from '../../utils/html';
import type { DesktopAppContext } from './apps-it';

const FOLDERS: VirtualFileFolder[] = [
  'IT_SOP',
  'Logs',
  'Network_Configs',
  'Tickets',
  'Security_Evidence',
];

let activeFolder: VirtualFileFolder = 'IT_SOP';
let folderHistory: VirtualFileFolder[] = [];
let selectedFileId = 'f_sop_k3';
let searchQuery = '';

function folderIconSvg(active: boolean): string {
  const stroke = active ? '#2dd4bf' : '#eab308';
  return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z"/></svg>`;
}

function fileIconSvg(kind: VirtualFileItem['kind']): string {
  const colorMap: Record<VirtualFileItem['kind'], string> = {
    doc: '#38bdf8',
    cfg: '#22c55e',
    log: '#a855f7',
    ticket: '#14b8a6',
    evidence: '#f97316',
  };
  const c = colorMap[kind];
  return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`;
}

function fileKindBadge(kind: VirtualFileItem['kind']): string {
  switch (kind) {
    case 'doc':
      return 'SOP / TXT';
    case 'cfg':
      return 'CONFIG';
    case 'log':
      return 'LOG';
    case 'ticket':
      return 'TICKET';
    case 'evidence':
      return 'SOC IOC';
  }
}

export function renderFilesApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, tickets, devices, clock, audio } = ctx;

  // Handle jump-to-file requests from Start Menu Recent Files or other apps
  if (os.pendingFileOpen) {
    if (os.pendingFileOpen.folder !== activeFolder) {
      folderHistory.push(activeFolder);
      if (folderHistory.length > 10) folderHistory.shift();
    }
    activeFolder = os.pendingFileOpen.folder;
    selectedFileId = os.pendingFileOpen.fileId;
    searchQuery = '';
    os.pendingFileOpen = null;
  }

  const folderCounts = new Map<VirtualFileFolder, number>();
  for (const folder of FOLDERS) {
    folderCounts.set(folder, os.getFilesForFolder(folder, tickets, devices, clock.formattedTime).length);
  }

  const rawFiles = os.getFilesForFolder(activeFolder, tickets, devices, clock.formattedTime);
  const q = searchQuery.trim().toLowerCase();
  const visibleFiles = q
    ? rawFiles.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          i18n.loc(f.content).toLowerCase().includes(q),
      )
    : rawFiles;

  const selectedFile =
    visibleFiles.find((f) => f.id === selectedFileId) ?? visibleFiles[0] ?? null;

  const canGoBack = folderHistory.length > 0;
  const relatedApp = selectedFile?.relatedApp;

  body.innerHTML = `
    <div class="os-fe-shell">
      <div class="os-fe-topbar">
        <div class="os-fe-nav-btns">
          <button type="button" class="os-fe-nav-btn" data-fe-back ${!canGoBack ? 'disabled' : ''} title="${dt('feBack')}" aria-label="${dt('feBack')}">←</button>
          <button type="button" class="os-fe-nav-btn" data-fe-up title="${dt('feUp')}" aria-label="${dt('feUp')}">↑</button>
        </div>
        <div class="os-fe-breadcrumbs" aria-label="Breadcrumb">
          <button type="button" class="os-fe-crumb" data-fe-crumb-root>${dt('feThisPc')}</button>
          <span class="os-fe-crumb-sep">›</span>
          <button type="button" class="os-fe-crumb" data-fe-crumb-root>${dt('feRootDrive')}</button>
          <span class="os-fe-crumb-sep">›</span>
          <span class="os-fe-crumb current">${dt(`feFolder_${activeFolder}`)}</span>
        </div>
        <input type="text" class="os-input os-fe-search" data-fe-search value="${escapeHtml(searchQuery)}" placeholder="${dt('feSearchPlaceholder')}" />
      </div>

      <div class="os-files-layout">
        <aside class="os-files-sidebar">
          <div class="hud-label">${dt('feFolders')}</div>
          ${FOLDERS.map((f) => {
            const count = folderCounts.get(f) ?? 0;
            const isAct = activeFolder === f;
            return `
              <button type="button" class="os-folder-btn ${isAct ? 'active' : ''}" data-fe-folder="${f}">
                <span class="os-folder-name">${folderIconSvg(isAct)}<span>${dt(`feFolder_${f}`)}</span></span>
                <span class="os-folder-count">${count}</span>
              </button>
            `;
          }).join('')}
        </aside>

        <div class="os-files-main">
          <div class="os-fe-list-wrap">
            ${
              visibleFiles.length > 0
                ? `
              <table class="os-table os-fe-table">
                <thead>
                  <tr>
                    <th>${dt('feColName')}</th>
                    <th>${dt('feColType')}</th>
                    <th>${dt('feColSize')}</th>
                    <th>${dt('feColModified')}</th>
                  </tr>
                </thead>
                <tbody>
                  ${visibleFiles
                    .map(
                      (f) => `
                    <tr class="${selectedFile?.id === f.id ? 'selected' : ''}" data-fe-file="${escapeHtml(f.id)}">
                      <td><span class="os-fe-file-cell">${fileIconSvg(f.kind)}<strong>${escapeHtml(f.name)}</strong></span></td>
                      <td><span class="os-pill neutral">${fileKindBadge(f.kind)}</span></td>
                      <td class="os-sub">${escapeHtml(f.size)}</td>
                      <td class="os-sub">${escapeHtml(f.modified)}</td>
                    </tr>
                  `,
                    )
                    .join('')}
                </tbody>
              </table>
            `
                : `<div class="os-sub" style="padding:18px;text-align:center;">${dt('feEmptyFolder')}</div>`
            }
          </div>

          <div class="os-card os-fe-preview-card">
            <div class="os-fe-preview-head">
              <div>
                <div class="hud-label">${dt('fePreview')}</div>
                <strong class="os-fe-preview-name">${escapeHtml(selectedFile?.name ?? '—')}</strong>
              </div>
              ${
                selectedFile && relatedApp
                  ? `<button type="button" class="btn-primary os-xs-btn" data-fe-open-app="${escapeHtml(relatedApp)}">${dt('feOpenInApp', { app: dt(`app_${relatedApp}_short`) })}</button>`
                  : ''
              }
            </div>
            <pre class="os-terminal os-fe-reader">${escapeHtml(selectedFile ? i18n.loc(selectedFile.content) : dt('feSelectHint'))}</pre>
          </div>
        </div>
      </div>

      <div class="os-fe-statusbar">
        <span>${dt('feItemsCount', { count: visibleFiles.length })}</span>
        <span>C:\\NusaOS\\${escapeHtml(activeFolder)}\\${escapeHtml(selectedFile?.name ?? '')}</span>
      </div>
    </div>
  `;

  const switchFolder = (nextFolder: VirtualFileFolder, pushHist = true) => {
    if (nextFolder === activeFolder) return;
    if (pushHist) {
      folderHistory.push(activeFolder);
      if (folderHistory.length > 10) folderHistory.shift();
    }
    activeFolder = nextFolder;
    searchQuery = '';
    const nextFiles = os.getFilesForFolder(activeFolder, tickets, devices, clock.formattedTime);
    selectedFileId = nextFiles[0]?.id ?? '';
    audio.play('click', 0.35);
    ctx.rerender();
  };

  body.querySelectorAll('[data-fe-folder]').forEach((b) => {
    b.addEventListener('click', () => {
      switchFolder((b as HTMLElement).dataset.feFolder as VirtualFileFolder, true);
    });
  });

  body.querySelector('[data-fe-back]')?.addEventListener('click', () => {
    const prev = folderHistory.pop();
    if (prev) switchFolder(prev, false);
  });

  body.querySelector('[data-fe-up]')?.addEventListener('click', () => {
    switchFolder('IT_SOP', true);
  });

  body.querySelectorAll('[data-fe-crumb-root]').forEach((b) => {
    b.addEventListener('click', () => switchFolder('IT_SOP', true));
  });

  body.querySelectorAll('[data-fe-file]').forEach((r) => {
    r.addEventListener('click', () => {
      const id = (r as HTMLElement).dataset.feFile!;
      selectedFileId = id;
      os.recordRecentFile(id);
      audio.play('click', 0.32);
      ctx.rerender();
    });
  });

  const searchEl = body.querySelector<HTMLInputElement>('[data-fe-search]');
  searchEl?.addEventListener('input', () => {
    searchQuery = searchEl.value;
    ctx.rerender();
    const restored = body.querySelector<HTMLInputElement>('[data-fe-search]');
    if (restored) {
      restored.focus();
      restored.setSelectionRange(restored.value.length, restored.value.length);
    }
  });

  body.querySelector('[data-fe-open-app]')?.addEventListener('click', () => {
    if (!selectedFile || !relatedApp) return;
    audio.play('click', 0.45);
    if (selectedFile.relatedTicketId) {
      tickets.selectedTicketId = selectedFile.relatedTicketId;
    }
    if (selectedFile.relatedIncidentId) {
      os.selectedIncidentId = selectedFile.relatedIncidentId;
    }
    ctx.openApp(relatedApp);
  });
}
