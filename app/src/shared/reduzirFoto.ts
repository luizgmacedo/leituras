/** Reduz a foto para ~600px de altura (economiza espaço no aparelho). */
export async function reduzirFoto(f: File): Promise<Blob> {
  let img: ImageBitmap | HTMLImageElement
  try {
    img = await createImageBitmap(f)
  } catch {
    // alguns formatos (ex.: HEIC) só decodificam via <img>
    try {
      img = await carregarImg(f)
    } catch {
      return f
    }
  }
  const h = Math.min(600, img.height)
  const w = Math.round((img.width / img.height) * h)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d')!.drawImage(img, 0, 0, w, h)
  return new Promise((res) => c.toBlob((b) => res(b ?? f), 'image/jpeg', 0.82))
}

function carregarImg(f: File): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(f)
    const i = new Image()
    i.onload = () => {
      URL.revokeObjectURL(url)
      res(i)
    }
    i.onerror = (e) => {
      URL.revokeObjectURL(url)
      rej(e)
    }
    i.src = url
  })
}
