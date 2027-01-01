import { i18n } from '../../i18n';
import { L4 } from '../../hardware/hw-sim';
import { CHAT_CHANNELS, type ChatChannelId, type CommsReplyResult } from '../../office-comms';
import type { DesktopAppContext } from './apps-it';

function applyReplyConsequence(res: CommsReplyResult, ctx: DesktopAppContext): void {
  const { career, relationships, audio, toast, clock } = ctx;
  if (res.repDelta > 0) {
    audio.play('success', 0.65);
    const repRes = career.addReputation(res.repDelta, `NusaComms reply to ${res.npcName}`);
    relationships?.adjustNpcTrust(res.npcId, res.trustDelta, res.followUpText);
    relationships?.adjustPillar('communication', 2);
    relationships?.recordNpcMemory?.(
      res.npcId,
      clock.formattedTime,
      L4(
        `Merespons pesan/telepon dengan baik (+${res.trustDelta}% trust)`,
        `Responded constructively via NusaComms (+${res.trustDelta}% trust)`,
      ),
    );
    toast(
      L4(
        `${res.npcName}: Kepercayaan +${res.trustDelta}% • +${res.repDelta} REP`,
        `${res.npcName}: Trust +${res.trustDelta}% • +${res.repDelta} REP`,
        `${res.npcName}：信頼 +${res.trustDelta}% • +${res.repDelta} REP`,
        `${res.npcName}：信任 +${res.trustDelta}% • +${res.repDelta} REP`,
      ),
      'success',
    );
    if (repRes.promoted) {
      toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
    }
  } else if (res.repDelta < 0) {
    audio.play('error', 0.6);
    career.addReputation(res.repDelta, `Dismissive NusaComms reply to ${res.npcName}`);
    relationships?.adjustNpcTrust(res.npcId, res.trustDelta, res.followUpText);
    relationships?.adjustPillar('communication', -3);
    relationships?.recordNpcMemory?.(
      res.npcId,
      clock.formattedTime,
      L4(
        `Tanggapan kurang ramah di NusaComms (${res.trustDelta}% trust)`,
        `Dismissive response in NusaComms (${res.trustDelta}% trust)`,
      ),
    );
    toast(
      L4(
        `${res.npcName} kecewa! Kepercayaan ${res.trustDelta}% • ${res.repDelta} REP`,
        `${res.npcName} upset! Trust ${res.trustDelta}% • ${res.repDelta} REP`,
      ),
      'warn',
    );
  } else {
    audio.play('click', 0.45);
  }
}

export function renderOfficeCommsApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const comms = ctx.comms;
  if (!comms) {
    body.innerHTML = `<div class="os-pad"><div class="detail-box">NusaComms unavailable.</div></div>`;
    return;
  }

  const cascade = ctx.cascade?.active && !ctx.cascade.active.resolved ? ctx.cascade.active : null;
  const unreadChat = comms.chats.filter((m) => !m.read && !m.isPlayer).length;
  const unreadEmail = comms.emails.filter((e) => !e.read).length;
  const ringingCalls = comms.calls.filter((c) => c.status === 'ringing').length;

  const cascadeBannerHtml = cascade
    ? `
      <div class="comms-cascade-banner">
        <div class="comms-cascade-head">
          <span class="badge badge-urgent">⚡ ${cascade.code} • ${L4('MASALAH BERANTAI AKTIF', 'ACTIVE CASCADING FAULT', '連鎖障害発生中', '连锁故障进行中')}</span>
          <span style="font-size:11px;color:#cbd5e1;">${i18n.loc(cascade.affectedDepartments)}</span>
        </div>
        <div class="comms-cascade-title">${i18n.loc(cascade.title)}</div>
        <div class="comms-cascade-steps">
          ${cascade.steps
            .map(
              (st) => `
            <div class="comms-cascade-step ${st.done ? 'done' : ''}">
              <span>${st.done ? '✓' : '○'}</span>
              <span>${i18n.loc(st.label)}</span>
            </div>
          `,
            )
            .join('')}
        </div>
      </div>
    `
    : '';

  let contentHtml = '';

  if (comms.activeTab === 'chat') {
    comms.markChannelRead(comms.activeChannel);
    const channelMsgs = comms.chats.filter((m) => m.channel === comms.activeChannel);
    contentHtml = `
      <div class="comms-chat-layout">
        <div class="comms-channels">
          <div class="hud-label">${L4('GRUP & CHANNEL', 'CHANNELS', 'チャンネル', '部门频道')}</div>
          ${CHAT_CHANNELS.map((ch) => {
            const count = comms.chats.filter((m) => m.channel === ch.id && !m.read && !m.isPlayer).length;
            return `
              <button type="button" class="comms-ch-btn ${comms.activeChannel === ch.id ? 'active' : ''}" data-comms-ch="${ch.id}">
                <span>${ch.name}</span>
                ${count > 0 ? `<span class="comms-badge">${count}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
        <div class="comms-feed">
          ${channelMsgs
            .map((m) => {
              const repliesHtml =
                m.replyOptions && !m.repliedOptionId
                  ? `
                  <div class="comms-reply-row">
                    ${m.replyOptions
                      .map(
                        (opt) => `
                      <button type="button" class="btn-${opt.tone === 'dismissive' ? 'secondary' : 'primary'} os-xs-btn" data-chat-reply="${m.id}" data-opt-id="${opt.id}">
                        ${i18n.loc(opt.label)}
                      </button>
                    `,
                      )
                      .join('')}
                  </div>
                `
                  : '';
              return `
                <div class="comms-msg ${m.isPlayer ? 'mine' : ''}">
                  <div class="comms-msg-head">
                    <strong>${m.senderName}</strong>
                    <span class="comms-msg-role">${i18n.loc(m.senderRole)}</span>
                    <span class="comms-msg-time">${m.timestamp}</span>
                  </div>
                  <div class="comms-msg-body">${i18n.loc(m.text)}</div>
                  ${repliesHtml}
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  } else if (comms.activeTab === 'email') {
    const selected =
      comms.emails.find((e) => e.id === comms.selectedEmailId) ?? comms.emails[0] ?? null;
    if (selected) comms.markEmailRead(selected.id);

    contentHtml = `
      <div class="comms-email-layout">
        <div class="comms-email-list">
          ${comms.emails
            .map(
              (e) => `
            <button type="button" class="comms-email-item ${selected?.id === e.id ? 'selected' : ''} ${e.read ? '' : 'unread'}" data-email-sel="${e.id}">
              <div class="comms-email-top">
                <strong>${e.fromName}</strong>
                <span>${e.timestamp}</span>
              </div>
              <div class="comms-email-subj">${i18n.loc(e.subject)}</div>
              <div class="comms-email-meta">${i18n.loc(e.department)} • ${e.tag.toUpperCase()}</div>
            </button>
          `,
            )
            .join('')}
        </div>
        <div class="comms-email-detail">
          ${
            selected
              ? `
            <div class="comms-email-head">
              <h4>${i18n.loc(selected.subject)}</h4>
              <div class="os-sub">${L4('Dari', 'From')}: <strong>${selected.fromName}</strong> &lt;${selected.fromEmail}&gt; • ${selected.timestamp}</div>
            </div>
            <div class="comms-email-body">${i18n.loc(selected.body).replace(/\n/g, '<br/>')}</div>
            ${
              selected.isPhishingSuspicious && !selected.reportedAsPhishing
                ? `
              <div class="comms-reply-row">
                <button type="button" class="btn-danger os-xs-btn" data-email-phish="${selected.id}">
                  🛡 ${L4('Tandai Phishing & Buka SIEM/IR', 'Flag Phishing & Open SIEM/IR', 'フィッシング報告→SIEMを開く', '标记钓鱼邮件并打开SIEM')}
                </button>
              </div>
            `
                : ''
            }
            ${
              selected.replyOptions && !selected.repliedOptionId
                ? `
              <div class="comms-reply-row">
                ${selected.replyOptions
                  .map(
                    (opt) => `
                  <button type="button" class="btn-primary os-xs-btn" data-email-reply="${selected.id}" data-opt-id="${opt.id}">
                    ${i18n.loc(opt.label)}
                  </button>
                `,
                  )
                  .join('')}
              </div>
            `
                : selected.repliedOptionId
                  ? `<div class="report-done">✓ ${L4('Email sudah dibalas.', 'Email replied.', '返信済み', '已回复邮件')}</div>`
                  : ''
            }
          `
              : `<div class="os-sub">${L4('Pilih email untuk dibaca.', 'Select an email to read.')}</div>`
          }
        </div>
      </div>
    `;
  } else {
    // Desk Phone & Internal Call Log
    contentHtml = `
      <div class="comms-calls-list">
        ${
          comms.calls.length === 0
            ? `<div class="detail-box">${L4('Belum ada panggilan telepon meja masuk hari ini. Telepon akan berdering otomatis jika ada staf menghubungi Ext. IT.', 'No internal desk calls yet today. The desk phone will ring when staff dial the IT extension.')}</div>`
            : comms.calls
                .map(
                  (c) => `
              <div class="comms-call-card ${c.status === 'ringing' ? 'ringing' : ''}">
                <div class="comms-msg-head">
                  <strong>📞 ${c.callerName} (Ext. ${c.extension})</strong>
                  <span class="badge ${c.status === 'ringing' ? 'badge-urgent' : 'badge-resolved'}">${c.status.toUpperCase()}</span>
                  <span class="comms-msg-time">${c.timestamp}</span>
                </div>
                <div class="comms-msg-body">${i18n.loc(c.summary)}</div>
                ${
                  c.replyOptions && !c.repliedOptionId
                    ? `
                  <div class="comms-reply-row">
                    ${c.replyOptions
                      .map(
                        (opt) => `
                      <button type="button" class="btn-${opt.tone === 'dismissive' ? 'secondary' : 'primary'} os-xs-btn" data-call-reply="${c.id}" data-opt-id="${opt.id}">
                        ${i18n.loc(opt.label)}
                      </button>
                    `,
                      )
                      .join('')}
                  </div>
                `
                    : `<div class="report-done">✓ ${L4('Panggilan ditangani & dicatat.', 'Call handled & logged.')}</div>`
                }
              </div>
            `,
                )
                .join('')
        }
      </div>
    `;
  }

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-toolbar">
        <div class="os-tab-bar">
          <button type="button" class="os-tab ${comms.activeTab === 'chat' ? 'active' : ''}" data-comms-tab="chat">
            💬 ${L4('Chat Kantor', 'Office Chat', '社内チャット', '办公群聊')} ${unreadChat > 0 ? `<span class="comms-badge">${unreadChat}</span>` : ''}
          </button>
          <button type="button" class="os-tab ${comms.activeTab === 'email' ? 'active' : ''}" data-comms-tab="email">
            ✉ ${L4('Email Internal', 'Internal Email', '社内メール', '内部邮件')} ${unreadEmail > 0 ? `<span class="comms-badge">${unreadEmail}</span>` : ''}
          </button>
          <button type="button" class="os-tab ${comms.activeTab === 'phone' ? 'active' : ''}" data-comms-tab="phone">
            📞 ${L4('Telepon Meja', 'Desk Phone', '内線電話', '座机通话')} ${ringingCalls > 0 ? `<span class="comms-badge urgent">${ringingCalls}</span>` : ''}
          </button>
        </div>
        <span class="os-sub">Ext. IT: 101 • ${ctx.clock.formattedTime}</span>
      </div>
      ${cascadeBannerHtml}
      ${contentHtml}
    </div>
  `;

  body.querySelectorAll<HTMLElement>('[data-comms-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.audio.play('click', 0.4);
      comms.activeTab = btn.dataset.commsTab as 'chat' | 'email' | 'phone';
      ctx.rerender();
    });
  });

  body.querySelectorAll<HTMLElement>('[data-comms-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.audio.play('click', 0.4);
      comms.activeChannel = btn.dataset.commsCh as ChatChannelId;
      comms.markChannelRead(comms.activeChannel);
      ctx.rerender();
    });
  });

  body.querySelectorAll<HTMLElement>('[data-email-sel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.audio.play('click', 0.4);
      comms.selectedEmailId = btn.dataset.emailSel!;
      comms.markEmailRead(comms.selectedEmailId);
      ctx.rerender();
    });
  });

  body.querySelectorAll<HTMLElement>('[data-chat-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = comms.replyToChat(btn.dataset.chatReply!, btn.dataset.optId!, ctx.clock.formattedTime);
      if (res) applyReplyConsequence(res, ctx);
      ctx.rerender();
    });
  });

  body.querySelectorAll<HTMLElement>('[data-email-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = comms.replyToEmail(btn.dataset.emailReply!, btn.dataset.optId!);
      if (res) applyReplyConsequence(res, ctx);
      ctx.rerender();
    });
  });

  body.querySelectorAll<HTMLElement>('[data-email-phish]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const eml = comms.emails.find((e) => e.id === btn.dataset.emailPhish);
      if (eml) {
        eml.reportedAsPhishing = true;
        ctx.audio.play('notify', 0.65);
        ctx.career.addReputation(2, 'Flagged phishing email in NusaComms');
        ctx.toast(L4('Email phishing ditandai! Membuka Incident Response / SIEM...', 'Phishing flagged! Opening Incident Response / SIEM...'), 'warn');
        ctx.openApp('incident_resp');
      }
    });
  });

  body.querySelectorAll<HTMLElement>('[data-call-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = comms.answerCallWithOption(btn.dataset.callReply!, btn.dataset.optId!);
      if (res) applyReplyConsequence(res, ctx);
      ctx.rerender();
    });
  });
}
