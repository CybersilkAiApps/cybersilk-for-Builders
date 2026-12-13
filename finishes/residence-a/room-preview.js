// Render only the active space. The unchanged source stays in memory so switching
// between finishes never applies an adjustment on top of an earlier choice.
function createRoomPreview(image, room, canvas, detail) {
  const {width, height} = canvas;
  const ctx = canvas.getContext('2d', {alpha:false});
  const scratch = document.createElement('canvas');
  scratch.width = width;
  scratch.height = height;
  const mask = scratch.getContext('2d', {willReadFrequently:true});
  mask.drawImage(image, 0, 0, width, height);
  const frame = mask.getImageData(0, 0, width, height);
  const source = frame.data.slice();
  const luminance = (data, p) => (54*data[p] + 183*data[p+1] + 19*data[p+2]) >> 8;

  // Precompute the covered pixels, including fractional coverage on edges.
  function prepare(zone) {
    mask.clearRect(0, 0, width, height);
    mask.fill(new Path2D(zone.path));
    if (zone.exclude) {
      mask.globalCompositeOperation = 'destination-out';
      mask.fill(new Path2D(zone.exclude));
      mask.globalCompositeOperation = 'source-over';
    }
    const coverage = mask.getImageData(0, 0, width, height).data;
    let count = 0;
    for (let p = 0; p < coverage.length; p += 4) {
      if (!coverage[p+3]) continue;
      if (zone.foliage && zone.foliage((p/4)%width, Math.floor(p/4/width))) {
        const r = source[p], g = source[p+1], b = source[p+2];
        // Keep leaves in front of the wall, including sunlit yellow-green edges.
        if (g-b > 26 && r-g < (g-b)*0.56 && b < 156 || g>r+6 && b<148) {
          coverage[p+3] = 0;
          continue;
        }
      }
      count++;
    }
    const pixels = new Uint32Array(count);
    const alpha = new Uint8Array(count);
    const light = new Uint8Array(count);
    for (let p = 0, i = 0; p < coverage.length; p += 4) {
      if (!coverage[p+3]) continue;
      pixels[i] = p;
      alpha[i] = coverage[p+3];
      light[i++] = luminance(source, p);
    }

    // Carpet and concrete replace the board grain but retain the cast shadows.
    let texture;
    if (zone.texture) {
      mask.clearRect(0, 0, width, height);
      mask.filter = 'blur(5px)';
      mask.drawImage(image, 0, 0, width, height);
      mask.filter = 'none';
      const soft = mask.getImageData(0, 0, width, height).data;
      const wool = zone.texture === 'wool';
      texture = new Uint8ClampedArray(count);
      let seed = 917;
      for (let i = 0; i < count; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = (seed / 4294967296 - 0.5) * (wool ? 45 : 13);
        const weight = wool ? 0.84 : 0.72;
        texture[i] = light[i] + weight * (luminance(soft, pixels[i]) - light[i]) + grain;
      }
    }

    return choice => {
      const tone = zone.tones[choice];
      const shades = texture && choice === 2 ? texture : light;
      // Map a material's calibrated midtone to the light in the original view.
      // Preserve bright direct sunlight and deep gaps between cabinet panels.
      const curve = new Uint8ClampedArray(256*3);
      if (tone) {
        const contrast = tone[3] || 1;
        for (let level = 0; level < 256; level++) {
          const t = Math.max(0, (level-zone.mid)/(255-zone.mid));
          const normal = Math.pow(Math.min(1, level/zone.mid), contrast);
          const highlight = t * (0.38*contrast + (1-0.38*contrast)*t);
          for (let c = 0; c < 3; c++) {
            curve[level*3+c] = tone[c]*normal + (255-tone[c])*highlight;
          }
        }
      }
      for (let i = 0; i < count; i++) {
        const p = pixels[i], strength = alpha[i]/255;
        for (let c = 0; c < 3; c++) {
          const base = source[p+c];
          frame.data[p+c] = tone ? base + strength*(curve[shades[i]*3+c]-base) : base;
        }
      }
    };
  }

  const surfaces = room.surfaces.map(surface => surface.zones.map(prepare));
  scratch.width = scratch.height = 0;
  const previous = [];
  const closeup = detail.getContext('2d', {alpha:false});
  return (choices, focus) => {
    let changed = false;
    choices.forEach((choice, i) => {
      if (previous[i] === choice) return;
      for (const apply of surfaces[i]) apply(choice);
      previous[i] = choice;
      changed = true;
    });
    if (changed) ctx.putImageData(frame, 0, 0);
    const [cx, cy, w] = room.surfaces[focus].detail;
    const h = w*height/width;
    const x = Math.max(0, Math.min(width-w, cx-w/2));
    const y = Math.max(0, Math.min(height-h, cy-h/2));
    closeup.drawImage(canvas, x, y, w, h, 0, 0, detail.width, detail.height);
  };
}
