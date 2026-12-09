async page => {
  await page.evaluate(() => {
    const id = 'visual-qa-caption-overlay';
    window.visualQaCaption = text => {
      let host = document.getElementById(id);
      if (text == null || text === '') {
        host?.remove();
        return;
      }
      if (!host) {
        host = document.createElement('div');
        host.id = id;
        host.setAttribute('aria-hidden', 'true');
        Object.assign(host.style, {
          position: 'fixed', bottom: '20px', left: '50%',
          transform: 'translateX(-50%)', zIndex: '2147483647',
          maxWidth: '90%', pointerEvents: 'none'
        });
        const bubble = document.createElement('div');
        Object.assign(bubble.style, {
          padding: '12px 20px', borderRadius: '10px',
          background: 'rgba(16, 20, 32, 0.94)', color: 'white',
          font: '600 20px/1.4 system-ui, sans-serif', textAlign: 'center',
          boxShadow: '0 4px 18px #0006', overflowWrap: 'anywhere'
        });
        host.attachShadow({mode: 'open'}).appendChild(bubble);
        document.body.appendChild(host);
      }
      host.shadowRoot.firstElementChild.textContent = String(text);
    };
  });
}
