import { i18n } from '../i18n';
import type { UrgentIncidentSystem } from '../incidents';
import type { IncidentChannel, UrgentIncident } from '../types';
import { withPreservedUiState } from './ui-state';

export interface IncidentUICallbacks {
  onAssessImpact: () => void;
  onDirectStep: () => void;
  onAskSenior: () => void;
  onEscalateL2: () => void;
  onClose: () => void;
}

const isId = () => i18n.lang === 'id';
const txt = (idStr: string, enStr: string) => (isId() ? idStr : enStr);

export function formatIncidentChannel(ch: IncidentChannel): string {
  switch (ch) {
    case 'walk_in':
      return txt('KARYAWAN DATANG KE RUANG IT', 'WALK-IN AT IT SUPPORT');
    case 'office_phone':
      return txt('TELEPON KANTOR DARURAT', 'EMERGENCY OFFICE PHONE');
    case 'supervisor_call':
      return txt('PANGGILAN LANGSUNG SUPERVISOR', 'DIRECT SUPERVISOR CALL');
    case 'device_alarm':
      return txt('ALARM PERANGKAT KANTOR', 'HARDWARE DEVICE ALARM');
    case 'network_alert':
      return txt('PENGUMUMAN GANGGUAN JARINGAN', 'NETWORK OUTAGE ALERT');
  }
}

export function renderIncidentTriageUI(
  container: HTMLElement,
  incidents: UrgentIncidentSystem,
  playerAtDevice: boolean,
  cb: IncidentUICallbacks,
): void {
  withPreservedUiState(container, () => {
    const inc: UrgentIncident | null = incidents.active;
    container.className = 'modal-panel device-theme-ac task-one-screen';

    if (!inc) {
      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${txt('Panel Triage Insiden Darurat', 'Urgent Incident Triage Panel')}</div>
            <span class="modal-subtitle">${txt('TIDAK ADA INSIDEN DARURAT AKTIF', 'NO ACTIVE URGENT INCIDENT')}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          <div class="detail-box">${txt('Semua layanan kritikal kantor dalam kondisi stabil. Anda dapat kembali memantau antrean ServiceDesk Pro.', 'All critical office systems are currently stable. Return to monitoring ServiceDesk Pro.')}</div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', cb.onClose);
      return;
    }

    const countdown = incidents.formatCountdown();
    const channelText = formatIncidentChannel(inc.channel);
    const completedLogs = inc.stepLogs.slice(0, inc.stepsDone);
    const nextStepLabel =
      inc.stepsDone < inc.stepsRequired ? i18n.loc(inc.stepLabels[inc.stepsDone]) : '';

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${inc.id} • ${i18n.loc(inc.title)}</div>
          <span class="modal-subtitle">${channelText} • ${txt('TANPA TIKET (LANGSUNG TANGANI)', 'NO TICKET REQUIRED')} • ⏱ ${countdown}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="task-workspace-grid">
        <div class="task-col-main" data-scroll-key="inc-main">
          <div class="diag-grid">
            <div class="diag-card warn">
              <div class="diag-title">${txt('Pelapor & Sumber', 'Reporter & Channel')}</div>
              <div class="diag-status warn">${inc.reporterName} (${i18n.loc(inc.department)})</div>
            </div>
            <div class="diag-card fault">
              <div class="diag-title">${txt('Lokasi Target', 'Target Location')}</div>
              <div class="diag-status fault">${i18n.loc(inc.location)}</div>
            </div>
            <div class="diag-card ${inc.impactAssessed ? 'ok' : 'warn'}">
              <div class="diag-title">${txt('Analisa Dampak (Triage)', 'Impact Assessment')}</div>
              <div class="diag-status ${inc.impactAssessed ? 'ok' : 'warn'}">${inc.impactAssessed ? txt('Terdokumentasi ✓ (+4 REP)', 'Assessed ✓ (+4 REP)') : txt('Belum Dinilai', 'Not Assessed Yet')}</div>
            </div>
            <div class="diag-card ${inc.stepsDone > 0 ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Progres Penanganan Langsung', 'Direct Fix Progress')}</div>
              <div class="diag-status ${inc.stepsDone > 0 ? 'ok' : 'fault'}">${inc.stepsDone} / ${inc.stepsRequired} ${txt('Langkah', 'Steps')}</div>
            </div>
          </div>

          <div class="detail-box" style="line-height:1.45;">
            <div style="font-weight:700;color:#fbbf24;margin-bottom:4px;">${txt('Kronologi Masuk:', 'Incident Report:')}</div>
            <div>${i18n.loc(inc.summary)}</div>
            ${
              inc.impactAssessed
                ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.2);color:#38bdf8;"><strong>${txt('Hasil Triage:', 'Triage Impact:')}</strong> ${i18n.loc(inc.impact)}</div>`
                : ''
            }
          </div>
        </div>

        <div class="task-col-side">
          <div class="task-col-side-body" data-scroll-key="inc-side">
            <div class="glossary-box">
              <span class="glossary-tag">${txt('TRIAGE DARURAT', 'URGENT TRIAGE')}</span>
              <span>${i18n.loc(inc.triageHint)}</span>
            </div>
            <div class="console-log" data-scroll-key="inc-log">
              <div>[${inc.startedAt}] [${inc.id}] ${channelText} — ${inc.reporterName}</div>
              ${completedLogs.map((l) => `<div>${i18n.loc(l)}</div>`).join('')}
              ${
                !playerAtDevice && inc.stepsDone < inc.stepsRequired
                  ? `<div style="color:#fbbf24;">${txt(`Info: Anda bisa menuju ${i18n.loc(inc.location)} untuk perbaikan fisik langsung, atau melakukan triage/koordinasi dari sini.`, `Tip: Head to ${i18n.loc(inc.location)} for on-site repair, or coordinate triage/escalation right here.`)}</div>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
      <div class="task-action-dock">
        <div class="action-row">
          ${
            !inc.impactAssessed
              ? `<button class="btn-secondary" data-inc-act="assess">${txt('Triage: Analisa Dampak & Prioritas', 'Triage: Assess Impact & Priority')}</button>`
              : ''
          }
          ${
            nextStepLabel
              ? `<button class="btn-primary" data-inc-act="direct_step">${nextStepLabel}</button>`
              : ''
          }
          <button class="btn-success" data-inc-act="ask_senior">${txt('Minta Bantuan Senior (Mas Arif) [+12 REP]', 'Call Senior Tech (Mas Arif) [+12 REP]')}</button>
          <button class="btn-secondary" data-inc-act="escalate_l2">${txt('Eskalasi ke Tim Infrastruktur L2 [+8 REP]', 'Escalate to L2 Infrastructure [+8 REP]')}</button>
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', cb.onClose);
    container.querySelector('[data-inc-act="assess"]')?.addEventListener('click', cb.onAssessImpact);
    container.querySelector('[data-inc-act="direct_step"]')?.addEventListener('click', cb.onDirectStep);
    container.querySelector('[data-inc-act="ask_senior"]')?.addEventListener('click', cb.onAskSenior);
    container.querySelector('[data-inc-act="escalate_l2"]')?.addEventListener('click', cb.onEscalateL2);
  });
}
