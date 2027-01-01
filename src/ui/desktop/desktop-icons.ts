import type { DesktopAppId, DesktopAppMeta } from '../../desktop/desktop-types';

export const DESKTOP_APPS: DesktopAppMeta[] = [
  { id: 'ticketing', category: 'it', titleKey: 'app_ticketing', shortKey: 'app_ticketing_short', accent: '#14b8a6', defaultW: 860, defaultH: 540 },
  { id: 'office_comms', category: 'it', titleKey: 'app_office_comms', shortKey: 'app_office_comms_short', accent: '#38bdf8', defaultW: 860, defaultH: 550 },
  { id: 'remote', category: 'it', titleKey: 'app_remote', shortKey: 'app_remote_short', accent: '#38bdf8', defaultW: 780, defaultH: 500 },
  { id: 'network', category: 'it', titleKey: 'app_network', shortKey: 'app_network_short', accent: '#22c55e', defaultW: 800, defaultH: 520 },
  { id: 'hardware', category: 'it', titleKey: 'app_hardware', shortKey: 'app_hardware_short', accent: '#f59e0b', defaultW: 790, defaultH: 510 },
  { id: 'inventory', category: 'it', titleKey: 'app_inventory', shortKey: 'app_inventory_short', accent: '#2dd4bf', defaultW: 860, defaultH: 550 },
  { id: 'server_admin', category: 'it', titleKey: 'app_server_admin', shortKey: 'app_server_admin_short', accent: '#38bdf8', defaultW: 860, defaultH: 550 },
  { id: 'sysadmin', category: 'it', titleKey: 'app_sysadmin', shortKey: 'app_sysadmin_short', accent: '#818cf8', defaultW: 820, defaultH: 520 },
  { id: 'security_dash', category: 'cyber', titleKey: 'app_security_dash', shortKey: 'app_security_dash_short', accent: '#0ea5e9', defaultW: 820, defaultH: 520 },
  { id: 'siem', category: 'cyber', titleKey: 'app_siem', shortKey: 'app_siem_short', accent: '#a855f7', defaultW: 840, defaultH: 530 },
  { id: 'endpoint', category: 'cyber', titleKey: 'app_endpoint', shortKey: 'app_endpoint_short', accent: '#ef4444', defaultW: 780, defaultH: 500 },
  { id: 'incident_resp', category: 'cyber', titleKey: 'app_incident_resp', shortKey: 'app_incident_resp_short', accent: '#f97316', defaultW: 850, defaultH: 550 },
  { id: 'event_viewer', category: 'cyber', titleKey: 'app_event_viewer', shortKey: 'app_event_viewer_short', accent: '#06b6d4', defaultW: 860, defaultH: 550 },
  { id: 'files', category: 'system', titleKey: 'app_files', shortKey: 'app_files_short', accent: '#eab308', defaultW: 820, defaultH: 520 },
  { id: 'daily_report', category: 'it', titleKey: 'app_daily_report', shortKey: 'app_daily_report_short', accent: '#10b981', defaultW: 780, defaultH: 520 },
  { id: 'projects', category: 'it', titleKey: 'app_projects', shortKey: 'app_projects_short', accent: '#6366f1', defaultW: 880, defaultH: 560 },
  { id: 'training_lab', category: 'system', titleKey: 'app_training_lab', shortKey: 'app_training_lab_short', accent: '#2dd4bf', defaultW: 880, defaultH: 560 },
  { id: 'learning_history', category: 'system', titleKey: 'app_learning_history', shortKey: 'app_learning_history_short', accent: '#38bdf8', defaultW: 860, defaultH: 550 },
];

export function getAppMeta(id: DesktopAppId): DesktopAppMeta {
  return DESKTOP_APPS.find((a) => a.id === id) ?? DESKTOP_APPS[0];
}

export function getAppIconSvg(id: DesktopAppId, size = 22): string {
  const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"`;
  switch (id) {
    case 'ticketing':
      return `<svg ${s}><path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7z"/><path d="M9 9h6M9 13h4"/></svg>`;
    case 'office_comms':
      return `<svg ${s}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>`;
    case 'remote':
      return `<svg ${s}><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M9 10l2 2 4-4"/></svg>`;
    case 'network':
      return `<svg ${s}><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-3h14v3"/></svg>`;
    case 'hardware':
      return `<svg ${s}><rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></svg>`;
    case 'inventory':
      return `<svg ${s}><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3.3 7.3L12 12l8.7-4.7M12 12v10"/></svg>`;
    case 'server_admin':
      return `<svg ${s}><rect x="3" y="3" width="18" height="6" rx="1.5"/><rect x="3" y="11" width="18" height="6" rx="1.5"/><circle cx="7" cy="6" r="1" fill="currentColor"/><circle cx="7" cy="14" r="1" fill="currentColor"/><path d="M6 21h12M12 17v4"/></svg>`;
    case 'sysadmin':
      return `<svg ${s}><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M17 11l2 2 4-4"/></svg>`;
    case 'security_dash':
      return `<svg ${s}><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/></svg>`;
    case 'siem':
      return `<svg ${s}><path d="M3 12h4l2-6 4 12 2-6h6"/><rect x="2" y="3" width="20" height="18" rx="2" opacity="0.45"/></svg>`;
    case 'endpoint':
      return `<svg ${s}><path d="M12 2l7 3.5v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V5.5L12 2z"/><circle cx="12" cy="11" r="2.5"/></svg>`;
    case 'incident_resp':
      return `<svg ${s}><path d="M10.3 3.5L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.5a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>`;
    case 'event_viewer':
      return `<svg ${s}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6M7 17h8"/><circle cx="17" cy="13" r="1.5" fill="currentColor"/></svg>`;
    case 'files':
      return `<svg ${s}><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z"/></svg>`;
    case 'daily_report':
      return `<svg ${s}><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12l2 2 4-4"/><path d="M9 17h6"/></svg>`;
    case 'projects':
      return `<svg ${s}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M9 4v16"/><path d="M13 14h4"/><path d="M13 17h2"/></svg>`;
    case 'training_lab':
      return `<svg ${s}><path d="M9 3h6M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 17l-5-8V3"/><path d="M8.5 14h7"/></svg>`;
    case 'learning_history':
      return `<svg ${s}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 8h6M9 12h4"/></svg>`;
  }
}
