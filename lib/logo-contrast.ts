// White or black on any solid RGB color can meet the 4.5:1 text threshold.
// Preserve approved catalog colors; invalid values get a safe default fill.
export function readableLogoColors(logo: string): { background: string; color: string } {
  const hex = /^#([a-f0-9]{3}|[a-f0-9]{6})$/i.exec(logo)?.[1]
  if (!hex) return { background: '#1e293b', color: '#ffffff' }
  const rgb = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
  const linear = [0, 2, 4].map(index => {
    const channel = Number.parseInt(rgb.slice(index, index + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  return { background: logo, color: luminance > Math.sqrt(0.0525) - 0.05 ? '#000000' : '#ffffff' }
}
