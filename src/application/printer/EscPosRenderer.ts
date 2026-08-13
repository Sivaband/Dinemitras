/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrintDocument } from './PrintDocument';

export class EscPosRenderer {
  /**
   * Translates unified PrintDocument into raw ESC/POS binary format.
   */
  static render(document: PrintDocument, paperWidth: '58mm' | '80mm'): Uint8Array {
    const buffer: number[] = [];
    const charWidth = paperWidth === '58mm' ? 32 : 48;

    // Initialize printer: ESC @ (0x1B, 0x40)
    buffer.push(0x1B, 0x40);

    for (const node of document.nodes) {
      switch (node.type) {
        case 'text': {
          // Alignment: ESC a n (0x1B, 0x61, n)
          const align = node.align || 'left';
          const alignCode = align === 'center' ? 1 : align === 'right' ? 2 : 0;
          buffer.push(0x1B, 0x61, alignCode);

          // Font sizing: GS ! n (0x1D, 0x21, n)
          const size = node.size || 'normal';
          const sizeCode = size === 'double' ? 0x11 : 0x00;
          buffer.push(0x1D, 0x21, sizeCode);

          // Bold: ESC E n (0x1B, 0x45, n)
          const bold = !!node.bold;
          buffer.push(0x1B, 0x45, bold ? 1 : 0);

          // Print line text
          const bytes = new TextEncoder().encode(node.text + '\n');
          buffer.push(...Array.from(bytes));
          break;
        }

        case 'divider': {
          // Left align, normal size, no bold for dividers
          buffer.push(0x1B, 0x61, 0x00);
          buffer.push(0x1D, 0x21, 0x00);
          buffer.push(0x1B, 0x45, 0);

          const char = node.char || '-';
          const line = char.repeat(charWidth) + '\n';
          buffer.push(...Array.from(new TextEncoder().encode(line)));
          break;
        }

        case 'columns': {
          buffer.push(0x1B, 0x61, 0x00);
          buffer.push(0x1D, 0x21, 0x00);
          buffer.push(0x1B, 0x45, 0);

          let renderedLine = '';
          const totalWidth = node.columns.reduce((sum, col) => sum + col.width, 0);
          
          let allocatedWidth = 0;
          for (let i = 0; i < node.columns.length; i++) {
            const col = node.columns[i];
            
            // Calculate character width matching the layout column weight
            let colCharWidth = Math.floor((col.width / totalWidth) * charWidth);
            if (i === node.columns.length - 1) {
              // Allocate remaining characters to the last column
              colCharWidth = charWidth - allocatedWidth;
            }
            allocatedWidth += colCharWidth;

            let text = col.text;
            if (text.length > colCharWidth) {
              text = text.substring(0, colCharWidth - 1) + '.';
            }

            const spacesNeeded = colCharWidth - text.length;
            const align = col.align || 'left';

            let colStr = '';
            if (align === 'right') {
              colStr = ' '.repeat(spacesNeeded) + text;
            } else if (align === 'center') {
              const leftSpaces = Math.floor(spacesNeeded / 2);
              const rightSpaces = spacesNeeded - leftSpaces;
              colStr = ' '.repeat(leftSpaces) + text + ' '.repeat(rightSpaces);
            } else {
              colStr = text + ' '.repeat(spacesNeeded);
            }

            renderedLine += colStr;
          }

          buffer.push(...Array.from(new TextEncoder().encode(renderedLine + '\n')));
          break;
        }

        case 'qr': {
          // Center align for QR codes
          buffer.push(0x1B, 0x61, 0x01);
          
          const bytes = new TextEncoder().encode(node.data);
          const len = bytes.length + 3;
          const lenL = len & 0xFF;
          const lenH = (len >> 8) & 0xFF;

          // 1. Select QR Model (Function 167)
          buffer.push(0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00);
          // 2. Set QR Size (Function 169) - size 6
          buffer.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x06);
          // 3. Set error correction (Function 170) - level M (0x30)
          buffer.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x44, 0x30);
          // 4. Store QR Data in symbol storage (Function 180)
          buffer.push(0x1D, 0x28, 0x6B, lenL, lenH, 0x31, 0x50, 0x30);
          buffer.push(...Array.from(bytes));
          // 5. Print QR Code (Function 181)
          buffer.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30);
          break;
        }

        case 'barcode': {
          buffer.push(0x1B, 0x61, 0x01);
          // CODE39 system (0x1D, 0x6B, 0x04), write payload, null terminate
          buffer.push(0x1D, 0x6B, 0x04);
          buffer.push(...Array.from(new TextEncoder().encode(node.data)));
          buffer.push(0x00);
          break;
        }

        case 'feed': {
          for (let k = 0; k < node.lines; k++) {
            buffer.push(0x0A);
          }
          break;
        }

        case 'cut': {
          // Feed 3 lines and execute partial cut: GS V 66 0
          buffer.push(0x1D, 0x56, 0x42, 0x00);
          break;
        }
      }
    }

    return new Uint8Array(buffer);
  }
}
