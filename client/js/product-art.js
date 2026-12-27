// Lightweight illustrations for products without a photo.
const drawings = {
  keyboard: `<rect x="12" y="24" width="96" height="37" rx="7" fill="#667b9d" stroke="#415474" stroke-width="2"/>
    <rect x="16" y="27" width="88" height="29" rx="4" fill="#9fb0ca"/>
    <g fill="#e8effa" stroke="#7388a7" stroke-width=".8">
      ${[0,1,2].map(r => [0,1,2,3,4,5,6,7,8,9].map(c => `<rect x="${19+c*8.3}" y="${30+r*7}" width="6.5" height="5" rx="1"/>`).join('')).join('')}
      <rect x="36" y="51" width="42" height="4" rx="1"/>
    </g>`,
  audio: `<path d="M32 43V34a28 28 0 0 1 56 0v9" fill="none" stroke="#526783" stroke-width="8" stroke-linecap="round"/>
    <rect x="24" y="37" width="17" height="26" rx="7" fill="#7188a9" stroke="#415474" stroke-width="2"/>
    <rect x="79" y="37" width="17" height="26" rx="7" fill="#7188a9" stroke="#415474" stroke-width="2"/>
    <path d="M34 42v16m52-16v16" stroke="#cbd8e9" stroke-width="3" stroke-linecap="round"/>`,
  light: `<path d="M62 58V36L44 18" stroke="#637b9d" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M28 20 48 10 57 25 35 32Z" fill="#8298b9" stroke="#526783" stroke-width="2"/>
    <path d="M34 31 55 24" stroke="#f7cd77" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="62" cy="61" rx="24" ry="5" fill="#7288a8"/>`,
  dock: `<rect x="17" y="29" width="86" height="28" rx="8" fill="#748aa9" stroke="#475e7d" stroke-width="2"/>
    <path d="M23 34h73" stroke="#b7c8dd" stroke-width="2"/>
    <g fill="#354b68"><rect x="27" y="42" width="12" height="6" rx="2"/><rect x="45" y="42" width="12" height="6" rx="2"/><rect x="64" y="42" width="9" height="6" rx="3"/></g>
    <circle cx="91" cy="45" r="2" fill="#a7f3d0"/>`,
  mat: `<path d="m15 40 65-19 25 21-64 21Z" fill="#8094b1" stroke="#526783" stroke-width="2" stroke-linejoin="round"/>
    <path d="m21 40 58-16 20 17-58 18Z" fill="#a5b5ca" stroke="#d2deec" stroke-dasharray="3 2"/>`,
  book: `<path d="M32 18h44a7 7 0 0 1 7 7v34H34a7 7 0 0 1-7-7V25a7 7 0 0 1 5-7Z" fill="#859bb9" stroke="#526783" stroke-width="2"/>
    <path d="M34 51h49v9H34a5 5 0 0 1 0-9Z" fill="#e6edf7" stroke="#526783" stroke-width="2"/>
    <path d="M38 27h30m-30 6h22" stroke="#dce7f5" stroke-width="3" stroke-linecap="round"/>`,
  bag: `<path d="M28 28h64l-5 34H33Z" fill="#8fa4c1" stroke="#526783" stroke-width="2" stroke-linejoin="round"/>
    <path d="M44 31V23a16 16 0 0 1 32 0v8" stroke="#526783" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  box: `<rect x="25" y="22" width="70" height="38" rx="7" fill="#91a6c1" stroke="#526783" stroke-width="2"/>
    <rect x="32" y="29" width="56" height="24" rx="4" fill="#c2d0e2"/>
    <circle cx="60" cy="41" r="6" fill="#7289a8"/>`,
};

export function productArt(product = {}) {
  const category = String(product.category || '').toLowerCase();
  const name = String(product.name || '').toLowerCase();
  let kind = 'box';
  if (category.includes('keyboard') || name.includes('keyboard')) kind = 'keyboard';
  else if (category.includes('audio') || /headphone|headset|speaker/.test(name)) kind = 'audio';
  else if (category.includes('lighting') || /lamp|light/.test(name)) kind = 'light';
  else if (category.includes('dock') || /charger|hub/.test(name)) kind = 'dock';
  else if (category.includes('mat')) kind = 'mat';
  else if (category === 'books') kind = 'book';
  else if (category === 'fashion') kind = 'bag';
  return `<svg class="product-art" viewBox="0 0 120 80" aria-hidden="true">
    <ellipse cx="60" cy="66" rx="39" ry="4" fill="#64748b" opacity=".12"/>
    ${drawings[kind]}
  </svg>`;
}

export function wireProductImages(container) {
  container.querySelectorAll('img[data-art-category]').forEach((image) => {
    const fallback = () => {
      const holder = document.createElement('div');
      holder.innerHTML = productArt({ category: image.dataset.artCategory, name: image.alt });
      image.replaceWith(holder.firstElementChild);
    };
    image.addEventListener('error', fallback, { once: true });
    if (image.complete && !image.naturalWidth) fallback();
  });
}
