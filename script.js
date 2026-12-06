const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.nav');

menuButton.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navigation.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  });
});

// Drop an image onto any icon to replace it. Browser storage keeps the choice
// for this page on this device without changing the original files.
const iconGroups = [
  ['brand', '.brand-mark'],
  ['service', '.service-card .icon'],
  ['standard', '.standard > span'],
  ['approach', '.step-icon'],
  ['benefit', '.why-list article > span'],
  ['contact', '.contact-icon'],
];
const iconStorageKey = 'cc-advisory-icon-overrides-v2';
let savedIcons = {};
let activeIcon = null;
const iconFilePicker = document.createElement('input');
iconFilePicker.type = 'file';
iconFilePicker.accept = 'image/*';
iconFilePicker.hidden = true;
document.body.append(iconFilePicker);

try {
  savedIcons = JSON.parse(localStorage.getItem(iconStorageKey) || '{}');
} catch {
  savedIcons = {};
}

function showIconImage(target, dataUrl) {
  if (target instanceof HTMLImageElement) {
    target.src = dataUrl;
    return;
  }

  let image = target.querySelector('.drop-icon-image');
  if (!image) {
    image = document.createElement('img');
    image.className = 'drop-icon-image';
    image.alt = '';
    target.replaceChildren(image);
  }
  image.src = dataUrl;
}

function showBannerImage(target, key, dataUrl) {
  target.style.setProperty('--dropped-banner', 'url("' + dataUrl + '")');
  target.classList.add('has-custom-banner');
  target.dataset.bannerKey = key;
}

async function saveIconFile(icon, file) {
  if (!file || !file.type.startsWith('image/')) {
    alert('Please choose an image file, such as PNG, JPG, SVG or WebP.');
    return;
  }
  const key = icon.dataset.iconKey;
  try {
    const imageData = await makeIconDataUrl(file, icon.dataset.iconGroup);
    showIconImage(icon, imageData);
    savedIcons[key] = imageData;
    try {
      localStorage.setItem(iconStorageKey, JSON.stringify(savedIcons));
    } catch {
      alert('The icon is updated for this visit, but this browser cannot save the change. Open the page from a local web server to keep it after closing the browser.');
    }
  } catch {
    alert('This image could not be saved in this browser. Try a smaller image file.');
  }
}

iconFilePicker.addEventListener('change', () => {
  if (activeIcon && iconFilePicker.files[0]) saveIconFile(activeIcon, iconFilePicker.files[0]);
  activeIcon = null;
  iconFilePicker.value = '';
});

iconGroups.forEach(([group, selector]) => {
  document.querySelectorAll(selector).forEach((icon, index) => {
    const key = group + '-' + index;
    icon.dataset.iconKey = key;
    icon.dataset.iconGroup = group;
    icon.title = 'Click to choose an image, or drop an image here';
    const dropZone = group === 'benefit' ? icon.closest('article') : icon;
    dropZone.title = group === 'benefit'
      ? 'Drop an image anywhere on this row to replace its icon'
      : icon.title;

    if (savedIcons[key]) {
      showIconImage(icon, savedIcons[key]);
      if (group === 'benefit') {
        removeDarkMatte(savedIcons[key]).then((cleanedImage) => {
          if (!cleanedImage || cleanedImage === savedIcons[key]) return;
          savedIcons[key] = cleanedImage;
          showIconImage(icon, cleanedImage);
          localStorage.setItem(iconStorageKey, JSON.stringify(savedIcons));
        }).catch(() => {});
      }
    }

    icon.addEventListener('click', (event) => {
      activeIcon = icon;
      iconFilePicker.click();
      event.preventDefault();
      event.stopPropagation();
    });
    dropZone.addEventListener('dragover', (event) => {
      if ([...event.dataTransfer.types].includes('Files')) {
        event.preventDefault();
        dropZone.classList.add('icon-drop-ready');
      }
    });
    dropZone.addEventListener('dragleave', (event) => {
      if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove('icon-drop-ready');
    });
    dropZone.addEventListener('drop', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.remove('icon-drop-ready');
      const file = [...event.dataTransfer.files].find((item) => item.type.startsWith('image/'));
      await saveIconFile(icon, file);
    });
  });
});

document.querySelectorAll('.editable-contact').forEach((field) => {
  const contactStorageKey = 'cc-advisory-contact-details-v1';
  let savedContact = {};
  try {
    savedContact = JSON.parse(localStorage.getItem(contactStorageKey) || '{}');
  } catch {
    savedContact = {};
  }
  if (savedContact[field.dataset.contactKind]) {
    field.textContent = savedContact[field.dataset.contactKind];
  }

  const updateLink = () => {
    const line = field.closest('.contact-line');
    const value = field.textContent.trim();
    if (field.dataset.contactKind === 'phone') {
      line.href = 'tel:' + value.replace(/[^\d+]/g, '');
    } else {
      document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
        link.href = 'mailto:' + value;
      });
    }
    savedContact[field.dataset.contactKind] = value;
    try {
      localStorage.setItem(contactStorageKey, JSON.stringify(savedContact));
    } catch {}
  };
  field.title = 'Click to edit this contact detail';
  field.addEventListener('click', (event) => event.preventDefault());
  field.addEventListener('input', updateLink);
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      field.blur();
    }
  });
  updateLink();
});

const bannerGroups = [
  ['hero-banner', '.hero'],
  ['why-banner', '.why'],
  ['about-banner', '.about-contact'],
];

bannerGroups.forEach(([key, selector]) => {
  const banner = document.querySelector(selector);
  if (!banner) return;
  banner.title = 'Drop an image anywhere here to replace this banner';
  if (savedIcons[key]) showBannerImage(banner, key, savedIcons[key]);

  banner.addEventListener('dragover', (event) => {
    if ([...event.dataTransfer.types].includes('Files')) {
      event.preventDefault();
      banner.classList.add('banner-drop-ready');
    }
  });
  banner.addEventListener('dragleave', (event) => {
    if (!banner.contains(event.relatedTarget)) banner.classList.remove('banner-drop-ready');
  });
  banner.addEventListener('drop', async (event) => {
    event.preventDefault();
    banner.classList.remove('banner-drop-ready');
    const file = [...event.dataTransfer.files].find((item) => item.type.startsWith('image/'));
    if (!file) {
      alert('Please drop an image file, such as PNG, JPG, SVG or WebP.');
      return;
    }
    try {
      const imageData = await makeBannerDataUrl(file);
      showBannerImage(banner, key, imageData);
      savedIcons[key] = imageData;
      try {
        localStorage.setItem(iconStorageKey, JSON.stringify(savedIcons));
      } catch {
        alert('The banner is updated for this visit, but this browser cannot save it. Open the page from a local web server to keep it after closing the browser.');
      }
    } catch {
      alert('This banner image could not be read. Try another image file.');
    }
  });
});

async function makeIconDataUrl(file, group) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  if (group === 'benefit') removeBlackMatte(context, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

async function makeBannerDataUrl(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / bitmap.width, 1000 / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.88);
}

function removeBlackMatte(context, width, height) {
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  const corners = [
    0, (width - 1) * 4,
    ((height - 1) * width) * 4, (height * width - 1) * 4,
  ];
  const background = [0, 1, 2].map((channel) =>
    Math.round(corners.reduce((sum, i) => sum + pixels[i + channel], 0) / corners.length)
  );
  if (background.some((channel) => channel > 65)) return false;

  let changed = false;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) continue;
    const distance = Math.hypot(
      pixels[i] - background[0],
      pixels[i + 1] - background[1],
      pixels[i + 2] - background[2]
    );
    if (distance < 55) {
      pixels[i + 3] = 0;
      changed = true;
    } else if (distance < 105) {
      pixels[i + 3] = Math.round(pixels[i + 3] * ((distance - 55) / 50));
      changed = true;
    }
  }
  if (changed) context.putImageData(image, 0, 0);
  return changed;
}

async function removeDarkMatte(dataUrl) {
  const response = await fetch(dataUrl);
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  if (!removeBlackMatte(context, canvas.width, canvas.height)) return dataUrl;
  return canvas.toDataURL('image/png');
}
