window.__ModuleLoader__.load({
  id: 'dsh-deepseek-usage',
  factory(require) {
    const { createElement: h, useEffect, useRef, useState } = require('react');
    const whales = __WHALES__;
    const messages = {
      configure: '请在 DSH 设置的「模型」中配置 DeepSeek 官方 API Key，保存后重试。',
      network: '查询失败，请检查网络后重试。',
      format: '无法识别余额数据，请稍后重试。',
      limit: '请求过于频繁，请稍后重试。',
      unavailable: '当前账户不可用，请检查账户状态。',
    };
    const button = {
      display: 'flex', alignItems: 'center', gap: 7, padding: 4, color: 'inherit',
      background: 'transparent', border: 0, cursor: 'pointer', borderRadius: 10,
    };
    const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' };

    function Balance({ wide }) {
      const [data, setData] = useState({});
      const [busy, setBusy] = useState(true);
      const [time, setTime] = useState('');
      const dialog = useRef(null);
      const manual = useRef(null);
      useEffect(() => {
        const controller = new AbortController();
        let pending = false;
        let last = 0;
        async function refresh() {
          if (pending || controller.signal.aborted) return;
          pending = true;
          last = Date.now();
          setBusy(true);
          try {
            const send = globalThis.__DSH_TRANSPORT__?.fetch ?? globalThis.fetch.bind(globalThis);
            const url = new URL('api/dsh-deepseek-usage/balance', document.baseURI);
            const response = await send(url.href, { method: 'POST', signal: controller.signal });
            if (!response.ok) throw new Error();
            const next = await response.json();
            if (!controller.signal.aborted) {
              setData(next);
              setTime(new Date().toLocaleTimeString('zh-CN', { hour12: false }));
            }
          } catch {
            if (!controller.signal.aborted) setData({ error: 'network' });
          } finally {
            pending = false;
            if (!controller.signal.aborted) setBusy(false);
          }
        }
        manual.current = refresh;
        refresh();
        const timer = setInterval(refresh, 300000);
        const focus = () => { if (Date.now() - last >= 60000) refresh(); };
        window.addEventListener('focus', focus);
        return () => {
          clearInterval(timer);
          window.removeEventListener('focus', focus);
          controller.abort();
        };
      }, []);
      const low = data.available === false || Number(data.total) < 10;
      const mood = busy ? 'thinking' : data.error ? 'surprised' : low ? 'sleepy'
        : Number(data.total) >= 50 ? 'happy' : 'normal';
      const money = n => (data.currency === 'USD' ? '$' : '¥') + n;
      const summary = busy ? '查询中…' : data.error ? '查看状态' : money(data.total);
      const caption = 'DeepSeek 余额 · ' + summary;
      const whale = size => h('img', { src: whales[mood], width: size, height: size, alt: '',
        style: { objectFit: 'contain', flexShrink: 0, width: size, height: size } });
      const detail = (label, value) => h('div', { style: { ...row, marginTop: 10 } },
        h('span', { style: { opacity: 0.75 } }, label), h('strong', null, money(value)));
      return h('div', { style: { minWidth: 0, fontVariantNumeric: 'tabular-nums' } },
        h('button', { type: 'button', title: caption, 'aria-label': caption, style: button,
          onClick: () => dialog.current.showModal() },
          whale(28), wide && h('span', { style: { fontSize: 13, fontWeight: 600,
            color: low ? '#dc7925' : 'inherit' } }, summary)),
        h('dialog', { ref: dialog, 'aria-label': 'DeepSeek API 余额',
          onClick: e => { if (e.target === dialog.current) dialog.current.close(); },
          style: { margin: 'auto', padding: 0, width: 'min(328px, 92vw)', border: 0,
            borderRadius: 20, colorScheme: 'light dark', color: 'CanvasText', background: 'Canvas',
            boxShadow: '0 15px 70px #10254f44', fontSize: 14 } },
          h('div', { style: { padding: 20, background: 'linear-gradient(#559bff20,transparent 75%)' } },
            h('div', { style: row }, h('strong', null, 'DeepSeek API 余额'),
              h('button', { style: { ...button, fontSize: 20 }, 'aria-label': '关闭',
                onClick: () => dialog.current.close() }, '×')),
            h('div', { style: { display: 'grid', justifyItems: 'center', paddingBottom: 12,
              borderBottom: '1px solid #80808038', textAlign: 'center' }, 'aria-live': 'polite' },
              whale(122),
              busy || data.error ? h('p', null, busy ? summary : messages[data.error] || messages.network)
                : h('strong', { style: { fontSize: 30, overflowWrap: 'anywhere', maxWidth: '100%' } }, summary),
              !busy && !data.error && h('span', { style: { opacity: 0.75 } },
                data.available === false ? '账户不可用' : low ? '余额较低' : data.currency + ' · 可用余额')),
            !busy && !data.error && h('div', null, detail('充值余额', data.topped), detail('赠送余额', data.granted)),
            h('div', { style: { ...row, marginTop: 20 } },
              h('small', { style: { opacity: 0.7 } }, !busy && !data.error ? time + ' 更新 · 每 5 分钟' : '每 5 分钟自动刷新'),
              h('button', { disabled: busy, onClick: () => manual.current(),
                style: { ...button, padding: '7px 15px', color: 'white', background: '#316ada' } },
                busy ? '查询中…' : '刷新')))));
    }
    return {
      name: 'dsh-deepseek-usage', inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action', id: 'dsh-deepseek-usage', order: 80, label: 'DeepSeek 余额',
        }, Balance));
      },
    };
  },
});
