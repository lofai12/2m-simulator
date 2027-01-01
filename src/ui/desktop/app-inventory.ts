import { i18n } from '../../i18n';
import { L4 } from '../../hardware/hw-sim';
import {
  formatIdr,
  type InventoryCategory,
  type ProcurementUrgency,
} from '../../inventory';
import { escapeHtml } from '../../utils/html';
import type { DesktopAppContext } from './apps-it';

let activeInvTab: 'stock' | 'procurement' | 'assets' | 'faulty' = 'stock';
let invCatFilter: 'all' | InventoryCategory = 'all';
let procPartId = 'ups_battery_12v';
let procQty = 1;
let procAssetTag = 'AST-FIN-02';
let procUrgency: ProcurementUrgency = 'High';
let procReason = '';
let selectedAssetTag = 'AST-FIN-02';

export function setInventoryInitialProcurementPart(partId?: string): void {
  if (partId) {
    procPartId = partId;
    activeInvTab = 'procurement';
  }
}

export function renderInventoryApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const inv = ctx.inventory;
  if (!inv) {
    body.innerHTML = `<div class="os-pad"><div class="detail-box">Inventory system unavailable.</div></div>`;
    return;
  }

  const remainingBudget = Math.max(0, inv.itBudgetIdr - inv.spentBudgetIdr);
  const outOfStockCount = inv.parts.filter((p) => p.stock - p.reserved <= 0).length;
  const readyDeliveries = inv.getPendingDeliveryCount();

  const filteredParts =
    invCatFilter === 'all' ? inv.parts : inv.parts.filter((p) => p.category === invCatFilter);

  const assetList = [...inv.assets.values()];
  const selectedAsset = inv.assets.get(selectedAssetTag) ?? assetList[0];

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-kpi-4">
        <div class="os-kpi-box">
          <div class="hud-label">${L4('SISA ANGGARAN IT', 'REMAINING IT BUDGET', 'IT残予算', '剩余IT预算')}</div>
          <div class="os-kpi-val" style="font-size:15px;color:#4ade80">${formatIdr(remainingBudget)}</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${L4('STOK HABIS', 'OUT OF STOCK', '在庫切れ', '缺货配件')}</div>
          <div class="os-kpi-val" style="color:${outOfStockCount > 0 ? '#f59e0b' : '#4ade80'}">${outOfStockCount}</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${L4('BARANG TIBA', 'DELIVERIES READY', '到着済み', '待收货')}</div>
          <div class="os-kpi-val" style="color:${readyDeliveries > 0 ? '#38bdf8' : '#94a3b8'}">${readyDeliveries}</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${L4('SWAP TIDAK PERLU', 'WASTED SWAPS', '不要交換', '误换记录')}</div>
          <div class="os-kpi-val" style="color:${inv.unnecessarySwaps > 0 ? '#f87171' : '#4ade80'}">${inv.unnecessarySwaps}</div>
        </div>
      </div>

      <div class="os-tabs">
        <button class="os-tab ${activeInvTab === 'stock' ? 'active' : ''}" data-inv-tab="stock">${L4('Stok Hardware', 'Hardware Stock', '在庫一覧', '硬件库存')}</button>
        <button class="os-tab ${activeInvTab === 'procurement' ? 'active' : ''}" data-inv-tab="procurement">${L4('Pengadaan (Finance)', 'Procurement', '購買申請', '财务采购')}${readyDeliveries > 0 ? ` (${readyDeliveries})` : ''}</button>
        <button class="os-tab ${activeInvTab === 'assets' ? 'active' : ''}" data-inv-tab="assets">${L4('Asset Management', 'Asset Registry', '資産台帳', '资产管理')}</button>
        <button class="os-tab ${activeInvTab === 'faulty' ? 'active' : ''}" data-inv-tab="faulty">${L4('Faulty & Disposal', 'Faulty / Disposal', '故障部品', '故障与报废')} (${inv.faultyLog.length})</button>
      </div>

      ${
        activeInvTab === 'stock'
          ? `
        <div class="os-toolbar">
          <select class="os-select" data-inv-cat>
            <option value="all" ${invCatFilter === 'all' ? 'selected' : ''}>${L4('Semua Kategori', 'All Categories')}</option>
            <option value="ram" ${invCatFilter === 'ram' ? 'selected' : ''}>RAM</option>
            <option value="storage" ${invCatFilter === 'storage' ? 'selected' : ''}>Storage (SSD/HDD)</option>
            <option value="psu" ${invCatFilter === 'psu' ? 'selected' : ''}>PSU</option>
            <option value="motherboard" ${invCatFilter === 'motherboard' ? 'selected' : ''}>Motherboard</option>
            <option value="cooling" ${invCatFilter === 'cooling' ? 'selected' : ''}>Cooling / Fan</option>
            <option value="cable" ${invCatFilter === 'cable' ? 'selected' : ''}>Cables / RJ45</option>
            <option value="network" ${invCatFilter === 'network' ? 'selected' : ''}>Network / SFP+</option>
            <option value="ups" ${invCatFilter === 'ups' ? 'selected' : ''}>UPS Battery</option>
            <option value="printer" ${invCatFilter === 'printer' ? 'selected' : ''}>Printer Toner</option>
          </select>
        </div>
        <div class="inv-table-wrap">
          ${filteredParts
            .map((p) => {
              const st = inv.getPartStatus(p);
              const badgeCls = st === 'available' ? 'ok' : st === 'low_stock' ? 'warn' : 'crit';
              const stLabel =
                st === 'available'
                  ? L4('TERSEDIA', 'AVAILABLE')
                  : st === 'low_stock'
                    ? L4('STOK TIPIS', 'LOW STOCK')
                    : L4('HABIS (0)', 'OUT OF STOCK');
              return `
                <div class="inv-part-row">
                  <div class="inv-part-main">
                    <div class="inv-part-title"><strong>${escapeHtml(i18n.loc(p.name))}</strong> <span class="os-pill ${badgeCls}">${stLabel}</span></div>
                    <div class="os-sub">${escapeHtml(p.model)} • ${escapeHtml(p.specs)}</div>
                    <div class="os-sub" style="color:#7dd3fc;">${L4('Kompatibilitas', 'Compat')}: ${escapeHtml(p.compatibility)} • ${escapeHtml(p.location)}</div>
                  </div>
                  <div class="inv-part-side">
                    <div class="inv-stock-num">${p.stock} <small>unit</small></div>
                    <div class="os-sub">${formatIdr(p.unitCostIdr)}</div>
                    <button type="button" class="btn-secondary os-xs-btn" data-req-part="${escapeHtml(p.id)}">${L4('Ajukan Beli', 'Procure')}</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `
          : activeInvTab === 'procurement'
            ? `
        <div class="os-split-2">
          <div class="os-card">
            <div class="hud-label">${L4('FORMULIR PENGAJUAN PENGADAAN KE FINANCE', 'FINANCE PROCUREMENT REQUEST FORM')}</div>
            <div class="proc-form">
              <label class="proc-field">
                <span>${L4('Komponen', 'Component')}</span>
                <select class="os-select" data-proc-part>
                  ${inv.parts.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === procPartId ? 'selected' : ''}>${escapeHtml(i18n.loc(p.name))} (${formatIdr(p.unitCostIdr)} • Stok: ${p.stock})</option>`).join('')}
                </select>
              </label>
              <div class="os-split-2">
                <label class="proc-field">
                  <span>${L4('Jumlah (Maks 3)', 'Quantity (Max 3)')}</span>
                  <input type="number" min="1" max="5" class="os-input" data-proc-qty value="${procQty}" />
                </label>
                <label class="proc-field">
                  <span>${L4('Urgensi', 'Urgency')}</span>
                  <select class="os-select" data-proc-urg>
                    <option value="Normal" ${procUrgency === 'Normal' ? 'selected' : ''}>Normal</option>
                    <option value="High" ${procUrgency === 'High' ? 'selected' : ''}>High</option>
                    <option value="Urgent" ${procUrgency === 'Urgent' ? 'selected' : ''}>Urgent (Express)</option>
                  </select>
                </label>
              </div>
              <label class="proc-field">
                <span>${L4('Perangkat / Nomor Aset Terkait', 'Target Device / Asset Tag')}</span>
                <select class="os-select" data-proc-asset>
                  ${assetList.map((a) => `<option value="${escapeHtml(a.assetTag)}" ${a.assetTag === procAssetTag ? 'selected' : ''}>${escapeHtml(a.assetTag)} — ${escapeHtml(i18n.loc(a.name))}</option>`).join('')}
                </select>
              </label>
              <label class="proc-field">
                <span>${L4('Alasan Kerusakan / Justifikasi Teknis', 'Fault Reason / Technical Justification')}</span>
                <input type="text" class="os-input" data-proc-reason value="${escapeHtml(procReason)}" placeholder="${L4('Contoh: PSU server APP-01 mati 0V hasil diagnosa fisik', 'e.g. APP-01 server PSU dead 0V verified physically')}" />
              </label>
              <button type="button" class="btn-primary" data-proc-submit>${L4('Kirim Pengajuan ke Finance', 'Submit Request to Finance')}</button>
            </div>
          </div>

          <div class="os-card">
            <div class="hud-label">${L4('STATUS PENGAJUAN & PENGIRIMAN', 'REQUESTS & DELIVERY TRACKER')}</div>
            <div class="inv-req-list">
              ${
                inv.requests.length === 0
                  ? `<div class="os-sub">${L4('Belum ada permintaan pengadaan hari ini.', 'No procurement requests submitted yet.')}</div>`
                  : inv.requests
                      .map((r) => {
                        const cls = r.status === 'Delivered' ? 'ok' : r.status === 'Approved - In Transit' ? 'warn' : 'crit';
                        return `
                          <div class="inv-req-card">
                            <div class="inv-part-title">
                              <strong>${escapeHtml(r.id)} • ${escapeHtml(i18n.loc(r.partName))} ×${r.qty}</strong>
                              <span class="os-pill ${cls}">${r.received ? L4('DITERIMA ✓', 'RECEIVED ✓') : escapeHtml(r.status)}</span>
                            </div>
                            <div class="os-sub">${escapeHtml(r.assetTag)} • ${formatIdr(r.estimatedCostIdr)} • ${escapeHtml(r.urgency)}</div>
                            <div class="os-sub" style="color:#cbd5e1;">${escapeHtml(i18n.loc(r.reviewerNote))}</div>
                            ${r.reason ? `<div class="os-sub" style="color:#94a3b8;">${L4('Alasan', 'Reason')}: ${escapeHtml(r.reason)}</div>` : ''}
                            <div class="os-row-btns" style="margin-top:6px;">
                              ${
                                r.status === 'Approved - In Transit'
                                  ? `<button type="button" class="btn-secondary os-xs-btn" data-proc-expedite="${escapeHtml(r.id)}">${L4('Cek Kurir Express (Tiba)', 'Expedite Delivery')}</button>`
                                  : ''
                              }
                              ${
                                r.status === 'Delivered' && !r.received
                                  ? `<button type="button" class="btn-success os-xs-btn" data-proc-receive="${escapeHtml(r.id)}">${L4('Terima ke Inventory (+Stok)', 'Receive into Inventory')}</button>`
                                  : ''
                              }
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>
        </div>
      `
            : activeInvTab === 'assets'
              ? `
        <div class="os-split-2">
          <div class="os-card">
            <div class="hud-label">${L4('DAFTAR ASET IT KANTOR', 'OFFICE IT ASSET REGISTRY')}</div>
            <div class="inv-req-list">
              ${assetList
                .map((a) => {
                  const cls = a.condition === 'Healthy' ? 'ok' : a.condition === 'Warning' ? 'warn' : 'crit';
                  return `
                    <button type="button" class="ticket-item ${a.assetTag === selectedAsset?.assetTag ? 'selected' : ''}" data-sel-asset="${escapeHtml(a.assetTag)}">
                      <div class="ticket-item-top">
                        <span class="ticket-id">${escapeHtml(a.assetTag)}</span>
                        <span class="os-pill ${cls}">${escapeHtml(a.condition)}</span>
                      </div>
                      <div class="ticket-item-title">${escapeHtml(i18n.loc(a.name))}</div>
                      <div class="ticket-item-meta">${escapeHtml(i18n.loc(a.location))}</div>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
          ${
            selectedAsset
              ? `
            <div class="os-card">
              <div class="hud-label">${escapeHtml(selectedAsset.assetTag)} • ${escapeHtml(i18n.loc(selectedAsset.name))}</div>
              <div class="os-kv-list">
                <div><span>CPU</span><strong>${escapeHtml(selectedAsset.specs.cpu)}</strong></div>
                <div><span>Motherboard</span><strong>${escapeHtml(selectedAsset.specs.motherboard)}</strong></div>
                <div><span>RAM</span><strong>${escapeHtml(selectedAsset.specs.ramSpec)} (${escapeHtml(selectedAsset.specs.ramType)})</strong></div>
                <div><span>Storage</span><strong>${escapeHtml(selectedAsset.specs.storageSpec)}</strong></div>
                <div><span>PSU</span><strong>${escapeHtml(selectedAsset.specs.psuSpec)}</strong></div>
                <div><span>Network</span><strong>${escapeHtml(selectedAsset.specs.networkSpec)}</strong></div>
              </div>
              <div class="hud-label" style="margin-top:10px;">${L4('RIWAYAT PERBAIKAN ASET', 'ASSET REPAIR HISTORY')}</div>
              <div class="timeline" style="max-height:150px;overflow-y:auto;">
                ${selectedAsset.repairHistory
                  .map((h) => `<div class="timeline-row"><span class="timeline-time">${escapeHtml(h.time)}</span><span>${escapeHtml(h.action)}${h.partsUsed ? ` [${escapeHtml(h.partsUsed)}]` : ''}</span></div>`)
                  .join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>
      `
              : `
        <div class="os-card">
          <div class="hud-label">${L4('REGISTER KOMPONEN RUSAK / RMA / E-WASTE', 'FAULTY, RETURNED & DISPOSED PARTS REGISTER')}</div>
          <div class="inv-req-list">
            ${inv.faultyLog
              .map(
                (f) => `
              <div class="inv-part-row">
                <div class="inv-part-main">
                  <div class="inv-part-title"><strong>${escapeHtml(f.partName)}</strong> <span class="os-pill ${f.disposition === 'faulty' ? 'crit' : 'neutral'}">${escapeHtml(f.disposition.toUpperCase())}</span></div>
                  <div class="os-sub">${escapeHtml(f.id)} • ${escapeHtml(f.serial)} • ${L4('Asal', 'From')}: ${escapeHtml(f.sourceAssetTag)} • ${escapeHtml(f.removedAt)}</div>
                  <div class="os-sub">${L4('Alasan', 'Reason')}: ${escapeHtml(f.reason)}</div>
                </div>
                <div class="os-row-btns">
                  <button type="button" class="btn-secondary os-xs-btn" data-flt-disp="${escapeHtml(f.id)}:returned" ${f.disposition === 'returned' ? 'disabled' : ''}>RMA Return</button>
                  <button type="button" class="btn-secondary os-xs-btn" data-flt-disp="${escapeHtml(f.id)}:disposed" ${f.disposition === 'disposed' ? 'disabled' : ''}>E-Waste</button>
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>
      `
      }
    </div>
  `;

  // Bindings
  body.querySelectorAll('[data-inv-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      ctx.audio.play('click', 0.4);
      activeInvTab = (b as HTMLElement).dataset.invTab as typeof activeInvTab;
      ctx.rerender();
    });
  });

  body.querySelector('[data-inv-cat]')?.addEventListener('change', (e) => {
    invCatFilter = (e.target as HTMLSelectElement).value as typeof invCatFilter;
    ctx.rerender();
  });

  body.querySelectorAll('[data-req-part]').forEach((b) => {
    b.addEventListener('click', () => {
      ctx.audio.play('click', 0.4);
      procPartId = (b as HTMLElement).dataset.reqPart!;
      activeInvTab = 'procurement';
      ctx.rerender();
    });
  });

  body.querySelector('[data-proc-part]')?.addEventListener('change', (e) => {
    procPartId = (e.target as HTMLSelectElement).value;
  });
  body.querySelector('[data-proc-qty]')?.addEventListener('input', (e) => {
    procQty = Math.max(1, Number((e.target as HTMLInputElement).value) || 1);
  });
  body.querySelector('[data-proc-urg]')?.addEventListener('change', (e) => {
    procUrgency = (e.target as HTMLSelectElement).value as ProcurementUrgency;
  });
  body.querySelector('[data-proc-asset]')?.addEventListener('change', (e) => {
    procAssetTag = (e.target as HTMLSelectElement).value;
  });
  body.querySelector('[data-proc-reason]')?.addEventListener('input', (e) => {
    procReason = (e.target as HTMLInputElement).value;
  });

  body.querySelector('[data-proc-submit]')?.addEventListener('click', () => {
    const res = inv.submitProcurementRequest({
      partId: procPartId,
      qty: procQty,
      assetTag: procAssetTag,
      reason: procReason || 'Hardware fault verified during IT inspection',
      urgency: procUrgency,
      officeTime: ctx.clock.formattedTime,
      currentMinute: ctx.clock.currentMinute,
    });
    ctx.audio.play(res.ok ? 'notify' : 'error', 0.65);
    ctx.toast(res.message, res.ok ? 'success' : 'error');
    if (res.ok) procReason = '';
    ctx.rerender();
  });

  body.querySelectorAll('[data-proc-expedite]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = (b as HTMLElement).dataset.procExpedite!;
      if (inv.expediteDelivery(id)) {
        ctx.audio.play('notify', 0.6);
        ctx.toast(L4(`Pesanan ${id} telah tiba di resepsionis! Klik Terima ke Inventory.`, `Order ${id} has arrived! Click Receive into Inventory.`), 'info');
        ctx.rerender();
      }
    });
  });

  body.querySelectorAll('[data-proc-receive]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = (b as HTMLElement).dataset.procReceive!;
      const res = inv.receiveDeliveredRequest(id, ctx.clock.formattedTime);
      if (res.ok) {
        ctx.audio.play('success', 0.7);
        ctx.toast(L4(`+${res.qty} ${res.partName} masuk ke stok Inventory!`, `+${res.qty} ${res.partName} added to Inventory stock!`), 'success');
        ctx.rerender();
      }
    });
  });

  body.querySelectorAll('[data-sel-asset]').forEach((b) => {
    b.addEventListener('click', () => {
      selectedAssetTag = (b as HTMLElement).dataset.selAsset!;
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-flt-disp]').forEach((b) => {
    b.addEventListener('click', () => {
      const [id, disp] = ((b as HTMLElement).dataset.fltDisp || '').split(':');
      if (id && (disp === 'returned' || disp === 'disposed')) {
        inv.setFaultyDisposition(id, disp);
        ctx.audio.play('click', 0.45);
        ctx.rerender();
      }
    });
  });
}
