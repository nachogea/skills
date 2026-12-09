async page => {
  const install = () => {
    const id = 'visual-qa-caption-overlay';
    window.visualQaCaption = (text, opts = {}) => {
      let host = document.getElementById(id);
      if (text == null || text === '') {
        host?.remove();
        return;
      }
      if (!host) {
        host = document.createElement('div');
        host.id = id;
        host.setAttribute('aria-hidden', 'true');
        if ('popover' in host) host.popover = 'manual';
        Object.assign(host.style, {
          position: 'fixed',
          inset: 'auto',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: '2147483647',
          width: 'max-content',
          maxWidth: '90vw',
          pointerEvents: 'none',
          margin: '0',
          padding: '0',
          border: 'none',
          background: 'transparent',
          overflow: 'visible',
        });
        const bubble = document.createElement('div');
        Object.assign(bubble.style, {
          padding: '12px 20px',
          borderRadius: '10px',
          background: 'rgba(16, 20, 32, 0.94)',
          color: 'white',
          font: '600 20px/1.4 system-ui, sans-serif',
          textAlign: 'center',
          boxShadow: '0 4px 18px #0006',
          overflowWrap: 'anywhere',
        });
        host.attachShadow({ mode: 'open' }).appendChild(bubble);
        (document.body || document.documentElement).appendChild(host);
      }
      const top = opts?.position === 'top';
      host.style.top = top ? '20px' : 'auto';
      host.style.bottom = top ? 'auto' : '20px';
      host.shadowRoot.firstElementChild.textContent = String(text);
      if ('popover' in host) {
        try {
          if (host.matches(':popover-open')) host.hidePopover();
          host.showPopover();
        } catch {}
      }
    };
  };
  await page.context().addInitScript(install);
  await page.evaluate(install);
}
