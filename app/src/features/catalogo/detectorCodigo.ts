import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

// wasm servido pelo próprio app (funciona offline e sem CDN de terceiros)
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path),
  },
})

export function criarDetector() {
  return new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] })
}
