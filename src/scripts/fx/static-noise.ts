const SIZE = 128;

function noiseTexture(): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const image = g.createImageData(SIZE, SIZE);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    px[i] = px[i + 1] = px[i + 2] = 195 + Math.random() * 55;
    px[i + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

const screens = document.querySelectorAll<HTMLElement>('.tv-static');
const noise = screens.length ? noiseTexture() : null;
if (noise) {
  screens.forEach((screen, i) => {
    screen.style.setProperty('--noise', `url(${noise})`);
    screen.style.setProperty('--roll-delay', `${-((i * 1.7) % 6)}s`);
    screen.style.setProperty('--snow-delay', `${-((i * 0.13) % 0.8)}s`);
  });
}
