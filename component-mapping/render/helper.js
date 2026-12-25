(async () => {
  const els = [...document.querySelectorAll('.demo *, .vdemo *')].filter(e => e.tagName.toLowerCase().startsWith('sgds-'));
  await Promise.all([...new Set(els.map(e => e.tagName.toLowerCase()))].map(t => customElements.whenDefined(t)));
  for (const el of els) {
    for (const a of [...el.attributes]) {
      if (['style','slot','class','id','href','target','role','aria-label'].includes(a.name)) continue;
      if (a.name.startsWith('data-json-')) { const p = a.name.slice(10).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()); try { el[p] = JSON.parse(a.value); } catch (e) {} continue; }
      if (a.name.startsWith('data-')) continue;
      if (['value','label','placeholder','title','content','name'].includes(a.name)) { try { el[a.name] = a.value; } catch (e) {} continue; }
      const prop = a.name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      let v = a.value;
      if (v === '') v = true; else if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(v)) v = Number(v);
      try { el[prop] = v; } catch (e) {}
    }
  }
  await new Promise(r => setTimeout(r, 800));
  document.body.dataset.ready = '1';
})();
